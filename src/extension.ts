import * as vscode from 'vscode';
import { MarkdownRenderer } from './renderer/markdownRenderer';
import { PreviewPanel } from './preview/PreviewPanel';
import { BrowserPreviewServer } from './browser/browserServer';
import { checkForUpdates } from './utils/updater';

let browserServer: BrowserPreviewServer | null = null;
let statusBarItem: vscode.StatusBarItem | null = null;

export function activate(context: vscode.ExtensionContext): void {
  const renderer = new MarkdownRenderer();
  browserServer = new BrowserPreviewServer(context, renderer);

  // Status bar button in the bottom-right
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = 'reporender.openPreview';
  statusBarItem.text = '$(preview) Preview Markdown';
  statusBarItem.tooltip = 'RepoRender: Open GitHub-like Preview';
  context.subscriptions.push(statusBarItem);

  const updateStatusBar = (editor?: vscode.TextEditor): void => {
    if (!statusBarItem) return;
    if (editor && editor.document.languageId === 'markdown') {
      statusBarItem.show();
    } else {
      statusBarItem.hide();
    }
  };

  updateStatusBar(vscode.window.activeTextEditor);

  // Track active editor for status bar visibility
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      updateStatusBar(editor);
    })
  );

  // Command: Open Preview
  const openPreviewCommand = vscode.commands.registerCommand('reporender.openPreview', () => {
    const editor = getTargetEditor();
    if (!editor) {
      vscode.window.showWarningMessage('RepoRender: Open a Markdown file to preview.');
      return;
    }
    PreviewPanel.createOrShow(context, editor.document, renderer);
  });
  context.subscriptions.push(openPreviewCommand);

  // Command: Open in Browser
  const openInBrowserCommand = vscode.commands.registerCommand('reporender.openInBrowser', async () => {
    const editor = getTargetEditor();
    if (!editor || !browserServer) {
      vscode.window.showWarningMessage('RepoRender: Open a Markdown file first.');
      return;
    }

    try {
      await browserServer.start();
      const url = browserServer.getSessionUrl(editor.document);
      await vscode.env.openExternal(vscode.Uri.parse(url));
    } catch (err: any) {
      vscode.window.showErrorMessage(`RepoRender: Failed to start browser server: ${err?.message || err}`);
    }
  });
  context.subscriptions.push(openInBrowserCommand);

  // Command: Toggle Theme
  const toggleThemeCommand = vscode.commands.registerCommand('reporender.toggleTheme', () => {
    const panels = PreviewPanel.getAllPanels();
    if (panels.length > 0) {
      panels[0].toggleTheme();
    } else {
      const current = context.globalState.get<'dark' | 'light'>('reporender.theme', 'dark');
      const next = current === 'dark' ? 'light' : 'dark';
      context.globalState.update('reporender.theme', next);
      vscode.window.showInformationMessage(`RepoRender: Default preview theme set to ${next}`);
    }
  });
  context.subscriptions.push(toggleThemeCommand);

  // Command: Check for Updates
  const checkForUpdatesCommand = vscode.commands.registerCommand('reporender.checkForUpdates', () => {
    checkForUpdates(context, true);
  });
  context.subscriptions.push(checkForUpdatesCommand);

  // Opt-in background update check on activation (throttled once every 24h)
  checkForUpdates(context, false);

  // Handle document changes for live update
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document.languageId !== 'markdown') return;

      const panel = PreviewPanel.getPanel(event.document.uri);
      if (panel) {
        panel.scheduleUpdate();
      }

      if (browserServer) {
        browserServer.scheduleUpdate(event.document);
      }
    })
  );

  // Handle document save
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.languageId !== 'markdown') return;

      const panel = PreviewPanel.getPanel(document.uri);
      if (panel) {
        panel.update();
      }

      if (browserServer) {
        browserServer.updateDocument(document);
      }
    })
  );
}

function getTargetEditor(): vscode.TextEditor | undefined {
  const active = vscode.window.activeTextEditor;
  if (active && active.document.languageId === 'markdown') {
    return active;
  }

  // Fallback: look for visible markdown editor
  return vscode.window.visibleTextEditors.find((ed) => ed.document.languageId === 'markdown');
}

export function deactivate(): void {
  if (browserServer) {
    browserServer.dispose();
    browserServer = null;
  }
}
