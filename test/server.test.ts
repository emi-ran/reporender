import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import * as http from 'http';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { BrowserPreviewServer } from '../src/browser/browserServer';
import { MarkdownRenderer } from '../src/renderer/markdownRenderer';

function listenToSse(url: string, onMessage: (msg: string) => void): Promise<{ close: () => void }> {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        const text = chunk.toString();
        if (text.includes('data:')) {
          onMessage(text);
        }
      });
      resolve({
        close: () => {
          req.destroy();
        }
      });
    });
  });
}

describe('BrowserPreviewServer', () => {
  let server: BrowserPreviewServer;
  let port: number;
  const renderer = new MarkdownRenderer();

  // Minimal mock ExtensionContext
  const mockContext: any = {
    extensionPath: path.resolve(__dirname, '../../'),
    globalState: {
      get: (_key: string, defVal: any) => defVal,
      update: () => Promise.resolve()
    }
  };

  before(async () => {
    server = new BrowserPreviewServer(mockContext, renderer);
    port = await server.start();
  });

  after(() => {
    server.dispose();
  });

  it('binds to loopback 127.0.0.1 with ephemeral port', () => {
    assert.ok(port > 0);
  });

  it('serves browser mock HTML with strict Content-Security-Policy and script nonce', async () => {
    const mockDoc: any = {
      uri: { fsPath: path.resolve(__dirname, '../../fixtures/github-demo.md'), toString: () => 'fixture' },
      fileName: 'github-demo.md',
      getText: () => '# Demo CSP'
    };

    const sessionUrl = server.getSessionUrl(mockDoc);
    const res = await fetch(sessionUrl);
    assert.equal(res.status, 200);
    const html = await res.text();

    // Check CSP meta tag
    assert.match(html, /<meta http-equiv="Content-Security-Policy"/i);
    assert.match(html, /default-src 'none'/);
    assert.match(html, /img-src 'self' https: http: data:/);
    assert.match(html, /connect-src 'self'/);

    // Extract nonce from CSP and verify script tag has matching nonce
    const cspMatch = html.match(/script-src 'nonce-([A-Za-z0-9+/=]+)'/);
    assert.ok(cspMatch, 'CSP header should contain script nonce');
    const nonce = cspMatch[1];
    assert.ok(html.includes(`<script nonce="${nonce}">`), 'HTML must include script with matching nonce');
  });

  it('rejects requests without valid session prefix', async () => {
    const res = await fetch(`http://127.0.0.1:${port}/invalid/index.html`);
    assert.equal(res.status, 404);
  });

  it('serves extension media files safely', async () => {
    const mockDoc: any = {
      uri: { fsPath: path.resolve(__dirname, '../../fixtures/github-demo.md'), toString: () => 'fixture' },
      fileName: 'github-demo.md',
      getText: () => '# Demo'
    };

    const sessionUrl = server.getSessionUrl(mockDoc);
    const sessionId = sessionUrl.split('/')[3];

    const mediaRes = await fetch(`http://127.0.0.1:${port}/${sessionId}/media/preview.css`);
    assert.equal(mediaRes.status, 200);
    const cssText = await mediaRes.text();
    assert.match(cssText, /markdown-body/);
  });

  it('blocks path traversal over HTTP /files/ endpoint', async () => {
    const mockDoc: any = {
      uri: { fsPath: path.resolve(__dirname, '../../fixtures/github-demo.md'), toString: () => 'fixture' },
      fileName: 'github-demo.md',
      getText: () => '# Demo'
    };

    const sessionUrl = server.getSessionUrl(mockDoc);
    const sessionId = sessionUrl.split('/')[3];

    // Attempt traversal outside fixture folder
    const attackRes = await fetch(`http://127.0.0.1:${port}/${sessionId}/files/..%2F..%2Fpackage.json`);
    assert.ok(attackRes.status === 403 || attackRes.status === 404);
  });

  it('renders linked Markdown files and shows other linked files as escaped source', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reporender-'));
    fs.writeFileSync(path.join(dir, 'README.tr.md'), '# Merhaba\n[geri](./README.md)');
    fs.writeFileSync(path.join(dir, 'page.html'), '<script>alert(1)</script>');
    const doc: any = {
      uri: { fsPath: path.join(dir, 'README.md'), toString: () => 'file:///linked/README.md' },
      fileName: 'README.md',
      getText: () => '[Türkçe](README.tr.md) [page](page.html)'
    };

    const sessionUrl = server.getSessionUrl(doc);
    const origin = new URL(sessionUrl).origin;
    const index = await (await fetch(sessionUrl)).text();
    const [viewHref, htmlHref] = [...index.matchAll(/href="(\/[0-9a-f]+\/(?:view|files)\/[^"]+)"/g)].map((m) => m[1]);

    const linked = await (await fetch(origin + viewHref)).text();
    assert.match(linked, /Merhaba/);
    assert.doesNotMatch(linked, /new EventSource/);

    const source = await (await fetch(origin + htmlHref)).text();
    assert.match(source, /class="file-view"/);
    assert.doesNotMatch(source, /<script>alert/);
    assert.ok(source.includes(`class="repo-name" href="${new URL(sessionUrl).pathname}"`));

    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('blocks path traversal over HTTP /media/ endpoint', async () => {
    const mockDoc: any = {
      uri: { fsPath: path.resolve(__dirname, '../../fixtures/github-demo.md'), toString: () => 'fixture' },
      fileName: 'github-demo.md',
      getText: () => '# Demo'
    };

    const sessionUrl = server.getSessionUrl(mockDoc);
    const sessionId = sessionUrl.split('/')[3];

    const attackRes = await fetch(`http://127.0.0.1:${port}/${sessionId}/media/..%2F..%2Fpackage.json`);
    assert.equal(attackRes.status, 404);
  });

  it('isolates multiple documents into distinct sessions without tab collision', async () => {
    const docA: any = {
      uri: { fsPath: path.resolve(__dirname, '../../fixtures/doc-a.md'), toString: () => 'file:///doc-a.md' },
      fileName: 'doc-a.md',
      getText: () => '# Document Alpha'
    };

    const docB: any = {
      uri: { fsPath: path.resolve(__dirname, '../../fixtures/doc-b.md'), toString: () => 'file:///doc-b.md' },
      fileName: 'doc-b.md',
      getText: () => '# Document Beta'
    };

    const urlA = server.getSessionUrl(docA);
    const urlB = server.getSessionUrl(docB);

    assert.notEqual(urlA, urlB);
    const idA = urlA.split('/')[3];
    const idB = urlB.split('/')[3];
    assert.notEqual(idA, idB);

    // Initial fetch renders respective documents
    const resA = await fetch(urlA);
    const htmlA = await resA.text();
    assert.match(htmlA, /Document Alpha/);
    assert.doesNotMatch(htmlA, /Document Beta/);

    const resB = await fetch(urlB);
    const htmlB = await resB.text();
    assert.match(htmlB, /Document Beta/);
    assert.doesNotMatch(htmlB, /Document Alpha/);

    // Track SSE updates per session
    const messagesA: string[] = [];
    const messagesB: string[] = [];

    const subA = await listenToSse(`http://127.0.0.1:${port}/${idA}/events`, (msg) => messagesA.push(msg));
    const subB = await listenToSse(`http://127.0.0.1:${port}/${idB}/events`, (msg) => messagesB.push(msg));

    // Update docA only
    const docAUpdated: any = {
      ...docA,
      getText: () => '# Document Alpha Revised'
    };
    server.updateDocument(docAUpdated);

    await new Promise((r) => setTimeout(r, 50));

    // Session A client received revised content
    assert.ok(messagesA.some((m) => m.includes('Document Alpha Revised')));
    // Session B client received nothing
    assert.equal(messagesB.length, 0);

    // Refreshing tab A retains revised docA; tab B retains docB
    const refreshA = await (await fetch(urlA)).text();
    assert.match(refreshA, /Document Alpha Revised/);

    const refreshB = await (await fetch(urlB)).text();
    assert.match(refreshB, /Document Beta/);
    assert.doesNotMatch(refreshB, /Document Alpha/);

    subA.close();
    subB.close();
  });

  it('respects reporender.liveUpdate disabled setting and enables on save', async () => {
    const doc: any = {
      uri: { fsPath: path.resolve(__dirname, '../../fixtures/live.md'), toString: () => 'file:///live.md' },
      fileName: 'live.md',
      getText: () => '# Live Initial'
    };

    const sessionUrl = server.getSessionUrl(doc);
    const sessionId = sessionUrl.split('/')[3];

    // Disable live updates
    server.setLiveUpdate(false);
    server.setUpdateDelay(10);

    const messages: string[] = [];
    const sub = await listenToSse(`http://127.0.0.1:${port}/${sessionId}/events`, (msg) => messages.push(msg));

    // Simulate typing edit via scheduleUpdate
    const docEditing: any = {
      ...doc,
      getText: () => '# Live In-Progress Typing'
    };
    server.scheduleUpdate(docEditing);

    await new Promise((r) => setTimeout(r, 50));
    // When liveUpdate is false, live typing scheduleUpdate produces no SSE broadcast
    assert.equal(messages.length, 0);

    // Simulate explicit save via updateDocument
    server.updateDocument(docEditing);
    await new Promise((r) => setTimeout(r, 50));
    assert.ok(messages.some((m) => m.includes('Live In-Progress Typing')));

    // Re-enable live updates and verify scheduleUpdate pushes after delay
    server.setLiveUpdate(true);
    const docLiveAgain: any = {
      ...doc,
      getText: () => '# Live Update Working'
    };
    server.scheduleUpdate(docLiveAgain);

    await new Promise((r) => setTimeout(r, 50));
    assert.ok(messages.some((m) => m.includes('Live Update Working')));

    sub.close();
  });
});
