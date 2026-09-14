import * as crypto from 'crypto';

export interface BrowserPageData {
  owner: string;
  repo: string;
  branch: string;
  fileName: string;
  relativePath: string;
  renderedHtml: string;
  theme: 'dark' | 'light';
  sessionId: string;
}

export function generateBrowserPage(data: BrowserPageData): string {
  const { owner, repo, branch, fileName, relativePath, renderedHtml, theme, sessionId } = data;
  const nonce = crypto.randomBytes(16).toString('base64');

  return `<!DOCTYPE html>
<html lang="en" data-theme="${theme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' https: http: data:; style-src 'self' 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; font-src 'self';">
  <title>${escapeHtml(repo)}/${escapeHtml(fileName)} at ${escapeHtml(branch)} · Local GitHub Preview</title>
  <link rel="stylesheet" href="/${sessionId}/media/preview.css">
  <link rel="stylesheet" href="/${sessionId}/media/browser.css">
</head>
<body>
  <header class="repo-header">
    <div class="top-bar">
      <div class="top-bar-left">
        <svg height="32" aria-hidden="true" viewBox="0 0 16 16" width="32" fill="currentColor">
          <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"></path>
        </svg>
        <span class="local-preview-badge">Local Preview</span>
      </div>
      <div style="display: flex; align-items: center; gap: 12px;">
        <div class="live-indicator">
          <span class="live-dot"></span>
          <span>Live updates active</span>
        </div>
        <button id="browser-theme-toggle" class="toolbar-btn" type="button" title="Toggle Theme" aria-label="Toggle Theme">
          <svg id="theme-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
            <path d="M8 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5.657-8.157a.75.75 0 0 1 0 1.06l-.707.708a.75.75 0 0 1-1.06-1.061l.707-.707a.75.75 0 0 1 1.06 0Zm-9.193 9.192a.75.75 0 0 1 0 1.061l-.707.707a.75.75 0 0 1-1.06-1.06l.707-.708a.75.75 0 0 1 1.06 0ZM8 0a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1A.75.75 0 0 1 8 0Zm0 13.5a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1a.75.75 0 0 1 .75-.75Zm7.25-6.25a.75.75 0 0 1 0 1.5h-1a.75.75 0 0 1 0-1.5h1ZM2.5 8a.75.75 0 0 1-.75.75h-1a.75.75 0 0 1 0-1.5h1A.75.75 0 0 1 2.5 8Zm10.45 4.793a.75.75 0 0 1 1.06 0l.707.707a.75.75 0 0 1-1.06 1.06l-.707-.707a.75.75 0 0 1 0-1.06ZM3.81 3.103a.75.75 0 0 1 1.06 0l.708.708a.75.75 0 0 1-1.06 1.06l-.708-.707a.75.75 0 0 1 0-1.061Z"></path>
          </svg>
        </button>
      </div>
    </div>

    <div class="repo-title-row">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
        <path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"></path>
      </svg>
      <span class="repo-owner">${escapeHtml(owner)}</span>
      <span class="repo-divider">/</span>
      <span class="repo-name">${escapeHtml(repo)}</span>
      <span class="repo-visibility">Public</span>
    </div>

    <nav class="repo-nav-tabs">
      <span class="repo-tab active">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z"></path></svg>
        Code
      </span>
      <span class="repo-tab">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"></path><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"></path></svg>
        Issues
      </span>
      <span class="repo-tab">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.5 5.396V2.5a.75.75 0 0 1 1.5 0v5a.75.75 0 0 1-.75.75h-5a.75.75 0 0 1 0-1.5h3.043L6.116 4.677a.75.75 0 0 1 1.061-1.06Z"></path></svg>
        Pull requests
      </span>
      <span class="repo-tab">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm4.879-2.773 4.264 2.559a.25.25 0 0 1 0 .428l-4.264 2.559A.25.25 0 0 1 6 10.559V5.442a.25.25 0 0 1 .379-.215Z"></path></svg>
        Actions
      </span>
    </nav>
  </header>

  <main class="repo-container">
    <div class="repo-file-controls">
      <div class="branch-select">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
          <path d="M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25Z"></path>
        </svg>
        <span>${escapeHtml(branch)}</span>
      </div>
      <div class="file-path">${escapeHtml(relativePath || fileName)}</div>
    </div>

    <div class="readme-card">
      <div class="readme-card-header">
        <div class="readme-card-title">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="currentColor">
            <path d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.244a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.244a2.25 2.25 0 0 0-1.756.843l-.25.3a.75.75 0 0 1-1.152 0l-.25-.3A2.25 2.25 0 0 0 4.997 13H.75a.75.75 0 0 1-.75-.75Zm9.756 10.25H14.5V2.5h-3.494c-.626 0-1.22.24-1.666.671A2.247 2.247 0 0 0 8.75 4.75v7.247c.32-.08.654-.122.996-.122ZM7.25 11.997V4.75c0-.61-.24-1.196-.671-1.629A2.247 2.247 0 0 0 4.997 2.5H1.5v9.5h3.497c.342 0 .676.042.996.122Z"></path>
          </svg>
          <span>${escapeHtml(fileName)}</span>
        </div>
        <div class="readme-card-actions">
          <span class="card-action-btn">Raw</span>
          <span class="card-action-btn">Blame</span>
        </div>
      </div>
      <div id="readme-body" class="markdown-body">
        ${renderedHtml}
      </div>
    </div>
  </main>

  <script nonce="${nonce}">
    (function() {
      const savedTheme = localStorage.getItem('reporender-browser-theme');
      if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
      }

      const toggleBtn = document.getElementById('browser-theme-toggle');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', cur);
          localStorage.setItem('reporender-browser-theme', cur);
        });
      }

      const copyIcon = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"></path><path fill="currentColor" d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"></path></svg>';
      const addCopyButtons = (root) => {
        root.querySelectorAll('pre').forEach((pre) => {
          if (pre.querySelector('.code-copy-button')) return;
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'code-copy-button';
          button.setAttribute('aria-label', 'Copy code to clipboard');
          button.title = 'Copy code to clipboard';
          button.innerHTML = copyIcon;
          button.addEventListener('click', async () => {
            await navigator.clipboard.writeText(pre.querySelector('code')?.textContent || '');
            button.title = 'Copied!';
            setTimeout(() => { button.title = 'Copy code to clipboard'; }, 1500);
          });
          pre.appendChild(button);
        });
      };
      addCopyButtons(document);

      // Connect to SSE for real-time live preview
      const evtSource = new EventSource('/${sessionId}/events');
      evtSource.onmessage = function(e) {
        try {
          const data = JSON.parse(e.data);
          if (data && data.html) {
            const body = document.getElementById('readme-body');
            if (body) {
              const scrollY = window.scrollY;
              body.innerHTML = data.html;
              addCopyButtons(body);
              window.scrollTo(0, scrollY);
            }
          }
        } catch (err) {
          console.error('Failed to parse update', err);
        }
      };
    })();
  </script>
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
