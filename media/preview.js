(function() {
  // Acquire VS Code API safely
  // @ts-ignore
  const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;

  // Icons for theme toggle
  const SUN_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-1.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm5.657-8.157a.75.75 0 0 1 0 1.06l-.707.708a.75.75 0 0 1-1.06-1.061l.707-.707a.75.75 0 0 1 1.06 0Zm-9.193 9.192a.75.75 0 0 1 0 1.061l-.707.707a.75.75 0 0 1-1.06-1.06l.707-.708a.75.75 0 0 1 1.06 0ZM8 0a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1A.75.75 0 0 1 8 0Zm0 13.5a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1a.75.75 0 0 1 .75-.75Zm7.25-6.25a.75.75 0 0 1 0 1.5h-1a.75.75 0 0 1 0-1.5h1ZM2.5 8a.75.75 0 0 1-.75.75h-1a.75.75 0 0 1 0-1.5h1A.75.75 0 0 1 2.5 8Zm10.45 4.793a.75.75 0 0 1 1.06 0l.707.707a.75.75 0 0 1-1.06 1.06l-.707-.707a.75.75 0 0 1 0-1.06ZM3.81 3.103a.75.75 0 0 1 1.06 0l.708.708a.75.75 0 0 1-1.06 1.06l-.708-.707a.75.75 0 0 1 0-1.061Z"></path></svg>';
  const MOON_ICON = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M9.598 1.591a.749.749 0 0 1 .785-.175 7.001 7.001 0 1 1-8.913 8.914.75.75 0 0 1 .803-.984 5.5 5.5 0 0 0 7.042-7.043.75.75 0 0 1 .283-.712Z"></path></svg>';

  const themeBtn = document.getElementById('btn-toggle-theme');
  const browserBtn = document.getElementById('btn-open-browser');
  const contentEl = document.getElementById('preview-content');

  function updateThemeButton(theme) {
    if (!themeBtn) return;
    if (theme === 'dark') {
      themeBtn.innerHTML = SUN_ICON;
      themeBtn.title = 'Switch to light theme';
      themeBtn.setAttribute('aria-label', 'Switch to light theme');
    } else {
      themeBtn.innerHTML = MOON_ICON;
      themeBtn.title = 'Switch to dark theme';
      themeBtn.setAttribute('aria-label', 'Switch to dark theme');
    }
  }

  // Restore scroll position
  const state = vscode ? vscode.getState() : null;
  if (state && typeof state.scrollY === 'number') {
    window.scrollTo(0, state.scrollY);
  }

  // Save scroll position with debouncing
  let scrollTimeout = null;
  window.addEventListener('scroll', () => {
    if (scrollTimeout) clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      if (vscode) {
        vscode.setState({ scrollY: window.scrollY });
      }
    }, 100);
  });

  // Theme toggle button click
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      if (vscode) {
        vscode.postMessage({ command: 'toggleTheme' });
      }
    });
  }

  // Open in browser button click
  if (browserBtn) {
    browserBtn.addEventListener('click', () => {
      if (vscode) {
        vscode.postMessage({ command: 'openInBrowser' });
      }
    });
  }

  // Handle incoming messages from extension
  window.addEventListener('message', (event) => {
    const message = event.data;
    if (!message) return;

    switch (message.command) {
      case 'setTheme': {
        const theme = message.theme || 'dark';
        document.documentElement.setAttribute('data-theme', theme);
        updateThemeButton(theme);
        break;
      }
      case 'updateContent': {
        if (contentEl && typeof message.html === 'string') {
          const currentScroll = window.scrollY;
          contentEl.innerHTML = message.html;
          window.reporenderAddCopyButtons(contentEl);
          // Maintain scroll position after content update
          window.scrollTo(0, currentScroll);
        }
        break;
      }
    }
  });

  // Handle anchor and link clicks
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest('a');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href) return;

    if (href.startsWith('#')) {
      e.preventDefault();
      let targetId = href.slice(1);
      try {
        targetId = decodeURIComponent(targetId);
      } catch {
        // keep the raw fragment
      }
      const targetEl = document.getElementById(targetId) || document.getElementsByName(targetId)[0];
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (!href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('mailto:')) {
      // Relative file navigation
      if (vscode) {
        e.preventDefault();
        vscode.postMessage({ command: 'openResource', href });
      }
    }
  });

  if (contentEl) {
    window.reporenderAddCopyButtons(contentEl);
  }

  // Initial theme button state
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  updateThemeButton(currentTheme);
})();
