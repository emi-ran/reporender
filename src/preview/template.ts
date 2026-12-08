import * as vscode from 'vscode';
import * as crypto from 'crypto';

export interface WebviewTemplateOptions {
  webview: vscode.Webview;
  extensionUri: vscode.Uri;
  renderedHtml: string;
  theme: 'dark' | 'light';
  title: string;
}

export function getNonce(): string {
  return crypto.randomBytes(16).toString('base64');
}

export function generateWebviewHtml(options: WebviewTemplateOptions): string {
  const { webview, extensionUri, renderedHtml, theme, title } = options;
  const nonce = getNonce();

  const previewCssUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'preview.css'));
  const previewJsUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'preview.js'));

  const copyJsUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'copy.js'));

  // SVG icons
  const SUN_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5.657-8.157a.75.75 0 0 1 0 1.06l-.707.708a.75.75 0 0 1-1.06-1.061l.707-.707a.75.75 0 0 1 1.06 0Zm-9.193 9.192a.75.75 0 0 1 0 1.061l-.707.707a.75.75 0 0 1-1.06-1.06l.707-.708a.75.75 0 0 1 1.06 0ZM8 0a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1A.75.75 0 0 1 8 0Zm0 13.5a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1a.75.75 0 0 1 .75-.75Zm7.25-6.25a.75.75 0 0 1 0 1.5h-1a.75.75 0 0 1 0-1.5h1ZM2.5 8a.75.75 0 0 1-.75.75h-1a.75.75 0 0 1 0-1.5h1A.75.75 0 0 1 2.5 8Zm10.45 4.793a.75.75 0 0 1 1.06 0l.707.707a.75.75 0 0 1-1.06 1.06l-.707-.707a.75.75 0 0 1 0-1.06ZM3.81 3.103a.75.75 0 0 1 1.06 0l.708.708a.75.75 0 0 1-1.06 1.06l-.708-.707a.75.75 0 0 1 0-1.061Z"></path></svg>';
  const MOON_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M9.598 1.591a.749.749 0 0 1 .785-.175 7.001 7.001 0 1 1-8.913 8.914.75.75 0 0 1 .803-.984 5.5 5.5 0 0 0 7.042-7.043.75.75 0 0 1 .283-.712Z"></path></svg>';
  const GLOBE_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 0 0 2.203 4.908c.139-.817.382-1.928.797-3.088A15.35 15.35 0 0 1 4.195 8c0-.623.111-1.23.305-1.82a15.35 15.35 0 0 1-.797-3.088A6.5 6.5 0 0 0 1.5 8Zm4.512 0c0 .548.06 1.077.169 1.58.46 2.115 1.258 3.595 1.819 4.385.561-.79 1.359-2.27 1.819-4.385.109-.503.169-1.032.169-1.58 0-.548-.06-1.077-.169-1.58-.46-2.115-1.258-3.595-1.819-4.385-.561.79-1.359 2.27-1.819 4.385A9.458 9.458 0 0 0 6.012 8ZM8 1.535c-.328.47-.736 1.21-1.12 2.28a13.9 13.9 0 0 0-.568 2.685H9.688a13.9 13.9 0 0 0-.568-2.685c-.384-1.07-.792-1.81-1.12-2.28Zm3.493 8.285c.415 1.16.658 2.271.797 3.088A6.5 6.5 0 0 0 14.5 8a6.5 6.5 0 0 0-2.203-4.908c-.139.817-.382 1.928-.797 3.088.194.59.305 1.197.305 1.82 0 .623-.111 1.23-.305 1.82Z"></path></svg>';

  const themeIcon = theme === 'dark' ? SUN_ICON : MOON_ICON;
  const themeTitle = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return `<!DOCTYPE html>
<html lang="en" data-theme="${theme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https: http: data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; font-src ${webview.cspSource};">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="${previewCssUri}">
</head>
<body>
  <div class="preview-toolbar" role="toolbar" aria-label="Preview tools">
    <button id="btn-toggle-theme" class="toolbar-btn" type="button" title="${themeTitle}" aria-label="${themeTitle}">
      ${themeIcon}
    </button>
    <button id="btn-open-browser" class="toolbar-btn" type="button" title="Open in Browser" aria-label="Open in Browser">
      ${GLOBE_ICON}
    </button>
  </div>
  <div id="preview-content" class="markdown-body">
    ${renderedHtml}
  </div>
  <script nonce="${nonce}" src="${copyJsUri}"></script>
  <script nonce="${nonce}" src="${previewJsUri}"></script>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
