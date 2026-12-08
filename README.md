# RepoRender

[![GitHub Release](https://img.shields.io/github/v/release/emi-ran/reporender?logo=github)](https://github.com/emi-ran/reporender/releases)
[![Release](https://github.com/emi-ran/reporender/actions/workflows/release.yml/badge.svg)](https://github.com/emi-ran/reporender/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> Authentic GitHub-like Markdown preview inside VS Code, Antigravity IDE, and Open VSX-compatible editors.

**RepoRender** gives you a true GitHub preview experience before you commit or push. It renders your Markdown files side-by-side inside your editor or in your default web browser as a local mock GitHub repository page—complete with alerts, tables, syntax highlighting, and live updates.

---

## Non-Affiliation Notice

> **Notice:** RepoRender is an independent open-source project and is not affiliated with, maintained, authorized, or endorsed by GitHub, Inc. or Microsoft Corporation.

---

## Installation

### Install from VSIX Release (Recommended)

1. Download the latest `reporender-<version>.vsix` asset from the [GitHub Releases](https://github.com/emi-ran/reporender/releases) page.
2. In **VS Code** or **Antigravity IDE**:
   - Open the Extensions view (<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>X</kbd> or <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>X</kbd>).
   - Click the `...` menu (Views and More Actions) at the top of the Extensions sidebar.
   - Select **Install from VSIX...**.
   - Pick the downloaded `.vsix` file.
3. Alternatively, install from terminal:
   ```bash
   code --install-extension reporender-<version>.vsix
   ```

---

## How to Use

### 1. In-Editor Side-by-Side Preview

1. Open any Markdown (`.md`) document.
2. Click **Preview Markdown** (`$(preview)`) in the bottom-right status bar, OR click the preview icon in the editor title tab.
3. RepoRender opens the rendered preview in a split tab beside your source.
4. Toggle between Dark and Light mode anytime using the sun/moon button in the top-right toolbar.

### 2. Mock GitHub Browser View

1. Click the **Open in Browser** (`$(globe)`) icon in the preview toolbar, or run `RepoRender: Open in Browser` from the Command Palette (<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> / <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd>).
2. RepoRender launches a lightweight, loopback-only local server (`127.0.0.1`) and opens your system browser with a GitHub repository interface layout (tabs, branch selector, README card).
3. Changes in your editor stream live to the browser page via Server-Sent Events (SSE) while preserving your scroll position.

---

## Updates & Limitations

### Update Checking

RepoRender checks GitHub Releases for newer stable versions once every 24 hours upon editor startup (can be disabled via `reporender.checkForUpdates`). You can also manually trigger a check at any time by running **RepoRender: Check for Updates** from the Command Palette.

When a newer version is available, RepoRender displays an informational notification with a **Download Update** button linking directly to the official release download page.

### Automatic Update Limitations

When installed manually via a `.vsix` package, VS Code does not support silent, in-place automatic upgrades. Silent background updates are only possible when an extension is published to and installed from an official registry such as the Visual Studio Marketplace or Open VSX Registry. Until registry publication is active, updating simply involves downloading the new `.vsix` from GitHub Releases and installing it over the old version.

---

## Features

- **GitHub Flavored Markdown (GFM):** Tables with alternating rows, task lists with checkboxes, strikethrough, autolinks, blockquotes, deterministic GitHub heading permalink links, and emoji-aware heading slugs.
- **GitHub Callout Alerts:** Native visual support for all 5 GitHub callout alert types:
  - `[!NOTE]`
  - `[!TIP]`
  - `[!IMPORTANT]`
  - `[!WARNING]`
  - `[!CAUTION]`
- **Raw Safe HTML:** Seamlessly renders standard README elements such as `<p align="center">`, `<div align="center">`, `<details>`, `<summary>`, `<kbd>`, `<br/>`, `<table>`, and badge images without displaying unparsed raw tags.
- **Syntax Highlighting:** Fenced code blocks highlighted with GitHub-aligned dark and light code themes, plus copy buttons in both the editor and browser previews.
- **Dark & Light Themes:** Persists your theme selection across sessions and preview windows.
- **Browser Repository Mock:** Local loopback HTTP preview presenting your README within a mock GitHub repository frame.
- **Live Updating with Stable Scroll:** Debounced live rendering keeps your scroll position intact while typing.
- **Safe Relative Resources & Links:** Resolves relative images and workspace documents safely with traversal protection. Linked Markdown files open as previews; in the browser preview other text files open as read-only source. Linked files are never executed.

---

## Privacy & Security

- **Local rendering, no telemetry:** Markdown rendering stays on your machine. No analytics or tracking. Optional update checks contact only GitHub Releases once per 24 hours and can be disabled with `reporender.checkForUpdates`.
- **Strict Content Security Policy (CSP):** Both the webview preview and browser mock enforce rigorous CSP with unique nonces, disallowing unauthorized external scripts or evaluations.
- **HTML Sanitization:** Content is sanitized using a dedicated allowlist tailored for GitHub READMEs. `<script>`, `<iframe>`, `object`, and inline event attributes like `onclick` are stripped.
- **Path Traversal Protection:** Relative links and resource paths are strictly validated to stay within the document or workspace boundary. Attempts to access files outside the workspace are rejected.
- **Loopback Binding:** The browser mock server listens strictly on `127.0.0.1` and uses randomized session identifiers.

---

## Commands

| Command | Command ID | Description |
| :--- | :--- | :--- |
| `RepoRender: Open Preview` | `reporender.openPreview` | Opens GitHub-style preview beside active Markdown file |
| `RepoRender: Open in Browser` | `reporender.openInBrowser` | Opens local mock repository preview in default browser |
| `RepoRender: Toggle Theme` | `reporender.toggleTheme` | Switches preview between dark and light themes |
| `RepoRender: Check for Updates` | `reporender.checkForUpdates` | Checks GitHub Releases for new RepoRender versions |

---

## Configuration Settings

Configure RepoRender in your VS Code `settings.json`:

```json
{
  "reporender.defaultTheme": "dark",
  "reporender.liveUpdate": true,
  "reporender.updateDelay": 150,
  "reporender.browserMock": true,
  "reporender.checkForUpdates": true
}
```

| Setting | Type | Default | Description |
| :--- | :---: | :---: | :--- |
| `reporender.defaultTheme` | `"dark"` \| `"light"` | `"dark"` | Default preview theme (`dark` or `light`) |
| `reporender.liveUpdate` | `boolean` | `true` | Live-update preview while typing |
| `reporender.updateDelay` | `number` | `150` | Debounce delay for typing updates (milliseconds) |
| `reporender.browserMock` | `boolean` | `true` | Display GitHub repository frame in browser preview |
| `reporender.checkForUpdates` | `boolean` | `true` | Check for updates at startup (at most once every 24h) |

---

## Release Workflow

Releases are automated using GitHub Actions (`.github/workflows/release.yml`):

1. A release is triggered whenever a tag matching `v*` (e.g. `v0.1.0`) is pushed to GitHub.
2. The workflow verifies that the tag matches the version in `package.json`.
3. Runs `npm ci`, static typecheck/lint (`npm run lint`), extension compilation (`npm run compile`), and automated test suite (`npm run test:all`).
4. Packages a lean VSIX with zero bundled `node_modules` (`npm run package`).
5. Publishes a GitHub Release on [emi-ran/reporender](https://github.com/emi-ran/reporender) and attaches the generated `.vsix` file. The release text comes from `.github/release-notes.md`; update it before tagging.

---

## Developer Quick Start

### Prerequisites
- Node.js 18+ (tested on Node 20 & 24)
- npm 9+

### Setup and Build

```bash
# Clone the repository
git clone https://github.com/emi-ran/reporender.git
cd reporender

# Install dependencies
npm install

# Compile the extension bundle
npm run compile

# Run typecheck and lint
npm run lint

# Run unit and integration tests
npm run test:all

# Package lean VSIX distribution
npm run package
```

### Debugging with F5

1. Open this repository in VS Code or Antigravity IDE.
2. Press <kbd>F5</kbd> to launch the **Extension Development Host**.
3. In the new window, open `fixtures/github-demo.md`.
4. Click `Preview Markdown` in the status bar or title bar to verify live rendering.

---

## Known Differences from GitHub

- GitHub applies internal server-side sanitization rules; slight variations in math layout or complex nested HTML tables may occur.
- User mentions (`@username`) and issue references (`#123`) require repository API integration and are rendered as plain text unless explicitly linked.
