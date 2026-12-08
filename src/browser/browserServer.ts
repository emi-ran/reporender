import * as http from 'http';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import type * as vscode from 'vscode';
import { MarkdownRenderer } from '../renderer/markdownRenderer';
import { isMarkdownPath, isSafePath, ResourceResolver, safeDecode } from '../renderer/resourceResolver';
import { generateBrowserPage } from './browserTemplate';
import { renderFileView } from './fileView';

function getWorkspaceFolder(uri: any): { uri: { fsPath: string } } | undefined {
  try {
    // Dynamically require vscode inside VS Code extension host; returns undefined during standalone unit testing
    const vs = require('vscode');
    return vs.workspace.getWorkspaceFolder(uri);
  } catch {
    return undefined;
  }
}

interface DocumentSession {
  id: string;
  document: vscode.TextDocument;
  sseClients: Set<http.ServerResponse>;
  updateTimer: NodeJS.Timeout | null;
}

export class BrowserPreviewServer {
  private server: http.Server | null = null;
  private port: number = 0;
  private readonly context: vscode.ExtensionContext;
  private readonly renderer: MarkdownRenderer;
  private sessionsById: Map<string, DocumentSession> = new Map();
  private sessionsByDocUri: Map<string, DocumentSession> = new Map();
  private liveUpdateOverride?: boolean;
  private updateDelayOverride?: number;

  constructor(
    context: vscode.ExtensionContext,
    renderer: MarkdownRenderer,
    options?: { liveUpdate?: boolean; updateDelay?: number }
  ) {
    this.context = context;
    this.renderer = renderer;
    if (options?.liveUpdate !== undefined) {
      this.liveUpdateOverride = options.liveUpdate;
    }
    if (options?.updateDelay !== undefined) {
      this.updateDelayOverride = options.updateDelay;
    }
  }

  public async start(): Promise<number> {
    if (this.server) {
      return this.port;
    }

    return new Promise((resolve, reject) => {
      this.server = http.createServer((req, res) => this.handleRequest(req, res));

      // Strictly bind to loopback 127.0.0.1
      this.server.listen(0, '127.0.0.1', () => {
        const address = this.server?.address();
        if (address && typeof address === 'object') {
          this.port = address.port;
          resolve(this.port);
        } else {
          reject(new Error('Failed to obtain server address'));
        }
      });

      this.server.on('error', (err) => {
        reject(err);
      });
    });
  }

  public getSessionUrl(document: vscode.TextDocument): string {
    const docKey = document.uri.toString();
    let session = this.sessionsByDocUri.get(docKey);
    if (!session) {
      const sessionId = crypto.randomBytes(16).toString('hex');
      session = {
        id: sessionId,
        document,
        sseClients: new Set(),
        updateTimer: null
      };
      this.sessionsByDocUri.set(docKey, session);
      this.sessionsById.set(sessionId, session);
    } else {
      session.document = document;
    }

    return `http://127.0.0.1:${this.port}/${session.id}/`;
  }

  public getSessionId(document: vscode.TextDocument): string | undefined {
    return this.sessionsByDocUri.get(document.uri.toString())?.id;
  }

  public setLiveUpdate(enabled: boolean | undefined): void {
    this.liveUpdateOverride = enabled;
  }

  public setUpdateDelay(delay: number | undefined): void {
    this.updateDelayOverride = delay;
  }

  public scheduleUpdate(document: vscode.TextDocument): void {
    if (!this.isLiveUpdateEnabled()) {
      return;
    }

    const session = this.sessionsByDocUri.get(document.uri.toString());
    if (!session) {
      return;
    }

    session.document = document;
    const delay = this.getUpdateDelay();

    if (session.updateTimer) {
      clearTimeout(session.updateTimer);
    }

    if (delay <= 0) {
      session.updateTimer = null;
      this.broadcastUpdate(session);
    } else {
      session.updateTimer = setTimeout(() => {
        session.updateTimer = null;
        this.broadcastUpdate(session);
      }, delay);
    }
  }

  public updateDocument(document: vscode.TextDocument, isLiveChange: boolean = false): void {
    if (isLiveChange) {
      this.scheduleUpdate(document);
      return;
    }

    const session = this.sessionsByDocUri.get(document.uri.toString());
    if (!session) {
      return;
    }

    session.document = document;
    if (session.updateTimer) {
      clearTimeout(session.updateTimer);
      session.updateTimer = null;
    }

    this.broadcastUpdate(session);
  }

  private broadcastUpdate(session: DocumentSession): void {
    if (session.sseClients.size === 0) {
      return;
    }

    const renderedHtml = this.renderDocument(session);
    const title = path.basename(session.document.fileName);

    const payload = `data: ${JSON.stringify({ html: renderedHtml, title })}\n\n`;
    for (const client of session.sseClients) {
      try {
        client.write(payload);
      } catch {
        session.sseClients.delete(client);
      }
    }
  }

  private isLiveUpdateEnabled(): boolean {
    if (this.liveUpdateOverride !== undefined) {
      return this.liveUpdateOverride;
    }
    try {
      const vs = require('vscode');
      if (vs?.workspace?.getConfiguration) {
        return vs.workspace.getConfiguration('reporender').get('liveUpdate', true) ?? true;
      }
    } catch {}
    return true;
  }

  private getUpdateDelay(): number {
    if (this.updateDelayOverride !== undefined) {
      return this.updateDelayOverride;
    }
    try {
      const vs = require('vscode');
      if (vs?.workspace?.getConfiguration) {
        return vs.workspace.getConfiguration('reporender').get('updateDelay', 150) ?? 150;
      }
    } catch {}
    return 150;
  }

  private handleRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
    const rawUrl = req.url || '/';
    const parsedUrl = new URL(rawUrl, `http://127.0.0.1:${this.port}`);
    const pathname = parsedUrl.pathname;

    const firstSlash = pathname.indexOf('/', 1);
    const sessionId = firstSlash === -1 ? pathname.slice(1) : pathname.slice(1, firstSlash);

    if (!sessionId) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    const session = this.sessionsById.get(sessionId);
    if (!session) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    const subPath = firstSlash === -1 ? '/' : pathname.slice(firstSlash);

    // Root route: /${sessionId}/ or /${sessionId}/index.html
    if (subPath === '' || subPath === '/' || subPath === '/index.html') {
      this.handleIndex(session, res);
      return;
    }

    // SSE events: /${sessionId}/events
    if (subPath === '/events') {
      this.handleSse(session, req, res);
      return;
    }

    // Extension media: /${sessionId}/media/*
    if (subPath.startsWith('/media/')) {
      const mediaFile = subPath.slice('/media/'.length);
      this.handleMediaFile(mediaFile, res);
      return;
    }

    // Linked files: /view/* renders Markdown, /files/* shows images and read-only source
    const fileRoute = subPath.match(/^\/(files|view)\/(.*)$/);
    if (fileRoute) {
      let relativeFile: string;
      try {
        relativeFile = decodeURIComponent(fileRoute[2]);
      } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        res.end('Bad Request');
        return;
      }
      if (fileRoute[1] === 'view') {
        this.handleLinkedMarkdown(session, relativeFile, res);
      } else {
        this.handleWorkspaceFile(session, relativeFile, res);
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }

  private handleIndex(session: DocumentSession, res: http.ServerResponse): void {
    this.sendPage(session, session.document.fileName, this.renderDocument(session), true, res);
  }

  private handleLinkedMarkdown(session: DocumentSession, relativeFile: string, res: http.ServerResponse): void {
    const target = this.resolveWorkspaceFile(session, relativeFile, res);
    if (!target) {
      return;
    }
    if (!isMarkdownPath(target)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    const resolver = this.createResolver(session, path.dirname(target));
    const renderedHtml = this.renderer.render(fs.readFileSync(target, 'utf8'), { resolver });
    this.sendPage(session, target, renderedHtml, false, res);
  }

  private sendPage(
    session: DocumentSession,
    filePath: string,
    renderedHtml: string,
    live: boolean,
    res: http.ServerResponse
  ): void {
    const repoInfo = this.getRepoInfo(session.document, filePath);
    const savedTheme = this.context.globalState?.get<'dark' | 'light'>?.('reporender.theme', 'dark') ?? 'dark';

    const html = generateBrowserPage({
      owner: repoInfo.owner,
      repo: repoInfo.repo,
      branch: repoInfo.branch,
      fileName: path.basename(filePath),
      relativePath: repoInfo.relativePath,
      renderedHtml,
      theme: savedTheme,
      sessionId: session.id,
      live
    });

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache'
    });
    res.end(html);
  }

  private handleSse(session: DocumentSession, req: http.IncomingMessage, res: http.ServerResponse): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    });
    res.write('\n');

    session.sseClients.add(res);

    req.on('close', () => {
      session.sseClients.delete(res);
    });
  }

  private handleMediaFile(filename: string, res: http.ServerResponse): void {
    let decoded: string;
    try {
      decoded = decodeURIComponent(filename);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('Bad Request');
      return;
    }

    const mediaRoot = path.join(this.context.extensionPath, 'media');
    const safeTarget = path.resolve(mediaRoot, decoded);

    if (!isSafePath(safeTarget, mediaRoot) || !fs.existsSync(safeTarget) || !fs.statSync(safeTarget).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    const mimeType = this.getMimeType(safeTarget);
    res.writeHead(200, { 'Content-Type': mimeType });
    fs.createReadStream(safeTarget).pipe(res);
  }

  private resolveWorkspaceFile(session: DocumentSession, relativeFile: string, res: http.ServerResponse): string | null {
    const docDir = path.dirname(session.document.uri.fsPath);
    const workspaceFolder = getWorkspaceFolder(session.document.uri);
    const rootDir = workspaceFolder ? workspaceFolder.uri.fsPath : docDir;

    // Reject path traversal
    const safeTarget = path.resolve(docDir, relativeFile);
    if (!isSafePath(safeTarget, rootDir) && !isSafePath(safeTarget, docDir)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden: Access outside root denied');
      return null;
    }

    if (!fs.existsSync(safeTarget) || !fs.statSync(safeTarget).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return null;
    }

    return safeTarget;
  }

  private handleWorkspaceFile(session: DocumentSession, relativeFile: string, res: http.ServerResponse): void {
    const target = this.resolveWorkspaceFile(session, relativeFile, res);
    if (!target) {
      return;
    }

    // Only images are served as-is. HTML, JS and the rest are shown as escaped source and never run.
    const mimeType = this.getMimeType(target);
    if (!mimeType.startsWith('image/')) {
      this.sendPage(session, target, renderFileView(target), false, res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': mimeType,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    });
    fs.createReadStream(target).pipe(res);
  }

  private renderDocument(session: DocumentSession): string {
    const resolver = this.createResolver(session, path.dirname(session.document.uri.fsPath));
    return this.renderer.render(session.document.getText(), { resolver });
  }

  private createResolver(session: DocumentSession, baseDir: string): ResourceResolver {
    const docDir = path.dirname(session.document.uri.fsPath);
    // Server routes are relative to the previewed document, links are relative to their own file.
    // Encode the full reference so ../ stays data for server-side root validation.
    const toRoute = (route: 'files' | 'view', reference: string) => {
      const decoded = safeDecode(reference);
      const relative = baseDir === docDir ? decoded : path.relative(docDir, path.resolve(baseDir, decoded)).replace(/\\/g, '/');
      return `/${session.id}/${route}/${encodeURIComponent(relative)}`;
    };

    return {
      resolveImage: (src: string) => toRoute('files', src.split(/[?#]/)[0]),
      resolveLink: (href: string) => {
        const [, target, hash = ''] = href.match(/^([^?#]*)(?:\?[^#]*)?(#.*)?$/) ?? [];
        if (!target) {
          return href;
        }
        return toRoute(isMarkdownPath(safeDecode(target)) ? 'view' : 'files', target) + hash;
      }
    };
  }

  private getRepoInfo(document: vscode.TextDocument, filePath: string): { owner: string; repo: string; branch: string; relativePath: string } {
    const workspaceFolder = getWorkspaceFolder(document.uri);
    const docPath = document.uri.fsPath;
    const docDir = path.dirname(docPath);
    const rootDir = workspaceFolder ? workspaceFolder.uri.fsPath : docDir;

    const repoName = workspaceFolder ? path.basename(workspaceFolder.uri.fsPath) : path.basename(docDir);
    const relativePath = path.relative(rootDir, filePath).replace(/\\/g, '/');

    // Attempt to read branch from git HEAD safely without executing commands
    let branch = 'main';
    try {
      const gitHeadPath = path.join(rootDir, '.git', 'HEAD');
      if (fs.existsSync(gitHeadPath)) {
        const headContent = fs.readFileSync(gitHeadPath, 'utf8').trim();
        const refPrefix = 'ref: refs/heads/';
        if (headContent.startsWith(refPrefix)) {
          branch = headContent.slice(refPrefix.length).trim();
        }
      }
    } catch {
      // Graceful fallback
    }

    return {
      owner: 'local',
      repo: repoName || 'repository',
      branch,
      relativePath
    };
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    switch (ext) {
      case '.css': return 'text/css';
      case '.js': return 'application/javascript';
      case '.png': return 'image/png';
      case '.jpg':
      case '.jpeg': return 'image/jpeg';
      case '.gif': return 'image/gif';
      case '.svg': return 'image/svg+xml';
      case '.webp': return 'image/webp';
      case '.ico': return 'image/x-icon';
      case '.json': return 'application/json';
      case '.md': return 'text/markdown';
      case '.html': return 'text/html';
      default: return 'application/octet-stream';
    }
  }

  public dispose(): void {
    for (const session of this.sessionsById.values()) {
      if (session.updateTimer) {
        clearTimeout(session.updateTimer);
        session.updateTimer = null;
      }
      for (const client of session.sseClients) {
        try {
          client.end();
        } catch {}
      }
      session.sseClients.clear();
    }
    this.sessionsById.clear();
    this.sessionsByDocUri.clear();

    if (this.server) {
      try {
        this.server.close();
      } catch {}
      this.server = null;
    }
  }
}
