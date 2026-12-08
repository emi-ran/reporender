import * as vscode from 'vscode';
import * as path from 'path';
import { MarkdownRenderer } from '../renderer/markdownRenderer';
import { isMarkdownPath, ResourceResolver, resolveSafeTarget, safeDecode } from '../renderer/resourceResolver';
import { generateWebviewHtml } from './template';

export class PreviewPanel {
  public static readonly viewType = 'reporender.preview';
  private static readonly panels = new Map<string, PreviewPanel>();

  private readonly panel: vscode.WebviewPanel;
  private readonly extensionUri: vscode.Uri;
  private document: vscode.TextDocument;
  private readonly renderer: MarkdownRenderer;
  private disposables: vscode.Disposable[] = [];
  private updateTimer: NodeJS.Timeout | null = null;
  private readonly context: vscode.ExtensionContext;
  private currentTheme: 'dark' | 'light';

  public static createOrShow(
    context: vscode.ExtensionContext,
    document: vscode.TextDocument,
    renderer: MarkdownRenderer
  ): PreviewPanel {
    const key = document.uri.toString();
    const existing = PreviewPanel.panels.get(key);

    if (existing) {
      existing.panel.reveal(vscode.ViewColumn.Beside);
      existing.update();
      return existing;
    }

    const docDir = path.dirname(document.uri.fsPath);
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
    const localRoots = [
      context.extensionUri,
      vscode.Uri.file(docDir)
    ];
    if (workspaceFolder) {
      localRoots.push(workspaceFolder.uri);
    }

    const title = `Preview ${path.basename(document.fileName)}`;
    const panel = vscode.window.createWebviewPanel(
      PreviewPanel.viewType,
      title,
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: localRoots
      }
    );

    const instance = new PreviewPanel(context, panel, document, renderer);
    PreviewPanel.panels.set(key, instance);
    return instance;
  }

  public static getPanel(documentUri: vscode.Uri): PreviewPanel | undefined {
    return PreviewPanel.panels.get(documentUri.toString());
  }

  public static getAllPanels(): PreviewPanel[] {
    return Array.from(PreviewPanel.panels.values());
  }

  private constructor(
    context: vscode.ExtensionContext,
    panel: vscode.WebviewPanel,
    document: vscode.TextDocument,
    renderer: MarkdownRenderer
  ) {
    this.context = context;
    this.panel = panel;
    this.extensionUri = context.extensionUri;
    this.document = document;
    this.renderer = renderer;

    const savedTheme = context.globalState.get<'dark' | 'light'>('reporender.theme');
    const defaultTheme = vscode.workspace.getConfiguration('reporender').get<'dark' | 'light'>('defaultTheme', 'dark');
    this.currentTheme = savedTheme || defaultTheme;

    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);

    this.panel.webview.onDidReceiveMessage(
      (message) => {
        switch (message.command) {
          case 'toggleTheme':
            this.toggleTheme();
            break;
          case 'openInBrowser':
            vscode.commands.executeCommand('reporender.openInBrowser');
            break;
          case 'openResource':
            this.handleOpenResource(message.href);
            break;
        }
      },
      null,
      this.disposables
    );

    this.update();
  }

  public getDocument(): vscode.TextDocument {
    return this.document;
  }

  public getTheme(): 'dark' | 'light' {
    return this.currentTheme;
  }

  public toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    this.context.globalState.update('reporender.theme', this.currentTheme);

    // Update all active preview panels
    for (const p of PreviewPanel.panels.values()) {
      p.setWebviewTheme(this.currentTheme);
    }
  }

  public setWebviewTheme(theme: 'dark' | 'light'): void {
    this.currentTheme = theme;
    this.panel.webview.postMessage({ command: 'setTheme', theme });
  }

  public scheduleUpdate(): void {
    const config = vscode.workspace.getConfiguration('reporender');
    const liveUpdate = config.get<boolean>('liveUpdate', true);
    if (!liveUpdate) return;

    const delay = config.get<number>('updateDelay', 150);

    if (this.updateTimer) {
      clearTimeout(this.updateTimer);
    }
    this.updateTimer = setTimeout(() => {
      this.updateContentOnly();
    }, delay);
  }

  public update(): void {
    this.panel.title = `Preview ${path.basename(this.document.fileName)}`;
    const renderedHtml = this.renderCurrentDocument();
    this.panel.webview.html = generateWebviewHtml({
      webview: this.panel.webview,
      extensionUri: this.extensionUri,
      renderedHtml,
      theme: this.currentTheme,
      title: this.panel.title
    });
  }

  public updateContentOnly(): void {
    const renderedHtml = this.renderCurrentDocument();
    this.panel.webview.postMessage({
      command: 'updateContent',
      html: renderedHtml
    });
  }

  private renderCurrentDocument(): string {
    const docDir = path.dirname(this.document.uri.fsPath);
    const resolver: ResourceResolver = {
      resolveImage: (src: string) => {
        try {
          const absolute = path.resolve(docDir, safeDecode(src));
          const fileUri = vscode.Uri.file(absolute);
          return this.panel.webview.asWebviewUri(fileUri).toString();
        } catch {
          return src;
        }
      },
      resolveLink: (href: string) => href
    };

    return this.renderer.render(this.document.getText(), { resolver });
  }

  private handleOpenResource(href: string): void {
    try {
      const docDir = path.dirname(this.document.uri.fsPath);
      const workspaceFolder = vscode.workspace.getWorkspaceFolder(this.document.uri);
      const rootDir = workspaceFolder ? workspaceFolder.uri.fsPath : docDir;

      const targetPath = resolveSafeTarget(href, docDir, rootDir);
      if (!targetPath) {
        vscode.window.showWarningMessage('RepoRender: Blocked opening link outside workspace.');
        return;
      }

      const targetUri = vscode.Uri.file(targetPath);

      if (isMarkdownPath(targetPath)) {
        vscode.workspace.openTextDocument(targetUri).then((doc) => {
          vscode.window.showTextDocument(doc, vscode.ViewColumn.One).then(() => {
            PreviewPanel.createOrShow(this.context, doc, this.renderer);
          });
        });
      } else {
        vscode.commands.executeCommand('vscode.open', targetUri);
      }
    } catch (err) {
      vscode.window.showErrorMessage(`Failed to open link: ${href}`);
    }
  }

  public dispose(): void {
    const key = this.document.uri.toString();
    PreviewPanel.panels.delete(key);

    if (this.updateTimer) {
      clearTimeout(this.updateTimer);
      this.updateTimer = null;
    }

    this.panel.dispose();

    while (this.disposables.length) {
      const d = this.disposables.pop();
      if (d) d.dispose();
    }
  }
}
