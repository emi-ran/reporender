import * as fs from 'fs';
import * as path from 'path';
import hljs from 'highlight.js';

const MAX_PREVIEW_BYTES = 1024 * 1024;

/** GitHub-like read-only source view. File content is only ever emitted as escaped text. */
export function renderFileView(filePath: string): string {
  const buffer = fs.statSync(filePath).size > MAX_PREVIEW_BYTES ? null : fs.readFileSync(filePath);
  if (!buffer || buffer.includes(0)) {
    return '<div class="file-view-empty">This file cannot be previewed.</div>';
  }

  const text = buffer.toString('utf8').replace(/\r\n/g, '\n').replace(/\n$/, '');
  const language = path.extname(filePath).slice(1).toLowerCase();
  const code = language && hljs.getLanguage(language)
    ? hljs.highlight(text, { language, ignoreIllegals: true }).value
    : text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const numbers = text.split('\n').map((_line, index) => index + 1).join('\n');

  return `<div class="file-view"><div class="line-numbers" aria-hidden="true">${numbers}</div><pre><code class="hljs">${code}</code></pre></div>`;
}
