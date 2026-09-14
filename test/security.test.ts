import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as path from 'path';
import { MarkdownRenderer } from '../src/renderer/markdownRenderer';
import { isSafePath, resolveSafeFilePath, resolveSafeTarget } from '../src/renderer/resourceResolver';

describe('Security and Sanitization', () => {
  const renderer = new MarkdownRenderer();

  it('strips <script> tags completely', () => {
    const malicious = '# Title\n<script>alert("pwned")</script>\n<script src="evil.js"></script>';
    const html = renderer.render(malicious);

    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /alert/i);
    assert.doesNotMatch(html, /evil\.js/i);
  });

  it('strips inline event handler attributes like onclick and onerror', () => {
    const malicious = '<img src="valid.png" onerror="alert(1)" onclick="steal()"><a href="https://example.com" onmouseover="attack()">Link</a>';
    const html = renderer.render(malicious);

    assert.doesNotMatch(html, /onerror/i);
    assert.doesNotMatch(html, /onclick/i);
    assert.doesNotMatch(html, /onmouseover/i);
    assert.doesNotMatch(html, /steal/i);
  });

  it('blocks javascript: and vbscript: URL schemes in links and images', () => {
    const malicious = '[Click me](javascript:alert(1))\n<a href="javascript:void(0)">Test</a>\n<img src="javascript:alert(2)">';
    const html = renderer.render(malicious);

    assert.doesNotMatch(html, /href="javascript:/i);
    assert.doesNotMatch(html, /src="javascript:/i);
  });

  it('rejects path traversal attempts in isSafePath', () => {
    const root = path.resolve('/workspace/project');

    // Attempting to step outside root
    assert.equal(isSafePath('/workspace/project/../../etc/passwd', root), false);
    assert.equal(isSafePath('/workspace/other/file.png', root), false);
    assert.equal(isSafePath('C:\\Windows\\System32\\calc.exe', root), false);
    assert.equal(isSafePath('/workspace/project\0/evil', root), false);

    // Valid paths within root
    assert.equal(isSafePath(path.resolve(root, 'docs/readme.md'), root), true);
    assert.equal(isSafePath(path.resolve(root, 'assets/logo.png'), root), true);
    assert.equal(isSafePath(root, root), true);
  });

  it('safely resolves files within root and blocks traversal via resolveSafeFilePath', () => {
    const root = path.resolve('/workspace/project');

    assert.equal(resolveSafeFilePath('../../secret.txt', root), null);
    assert.equal(resolveSafeFilePath('../../../Windows/win.ini', root), null);

    const safe = resolveSafeFilePath('images/badge.svg', root);
    assert.ok(safe);
    assert.equal(safe, path.resolve(root, 'images/badge.svg'));
  });

  it('safely validates relative link targets with resolveSafeTarget', () => {
    const root = path.resolve('/workspace/project');
    const docDir = path.resolve(root, 'docs');

    // Safe relative link within workspace
    const safeSub = resolveSafeTarget('guide.md', docDir, root);
    assert.equal(safeSub, path.resolve(docDir, 'guide.md'));

    const safeParent = resolveSafeTarget('../README.md', docDir, root);
    assert.equal(safeParent, path.resolve(root, 'README.md'));

    // Link with hash fragment or query string
    const safeWithHash = resolveSafeTarget('guide.md#installation', docDir, root);
    assert.equal(safeWithHash, path.resolve(docDir, 'guide.md'));

    const safeWithQuery = resolveSafeTarget('assets/logo.png?v=2#top', docDir, root);
    assert.equal(safeWithQuery, path.resolve(docDir, 'assets/logo.png'));

    // Traversal outside root directory rejected
    assert.equal(resolveSafeTarget('../../outside.txt', docDir, root), null);
    assert.equal(resolveSafeTarget('../../../../Windows/System32/cmd.exe', docDir, root), null);
    assert.equal(resolveSafeTarget('C:\\Windows\\win.ini', docDir, root), null);
    assert.equal(resolveSafeTarget('sub/file.md\0evil', docDir, root), null);
    assert.equal(resolveSafeTarget('', docDir, root), null);
  });
});
