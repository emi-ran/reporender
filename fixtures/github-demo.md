<p align="center">
  <img src="./sample-badge.svg" alt="Local Passing Badge">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License">
  <img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg" alt="PRs Welcome">
  <img src="https://img.shields.io/badge/Platform-VS%20Code%20%7C%20Antigravity-orange.svg" alt="Platform">
</p>

<h1 align="center">RepoRender Demo Fixture</h1>

<p align="center">
  A full-fidelity GitHub Markdown preview showcase demonstrating GFM elements, alerts, tables, code highlighting, and raw safe HTML.
</p>

---

## Table of Contents

- [Typography & Formatting](#typography--formatting)
- [GitHub Alerts](#github-alerts)
- [GFM Task Lists](#gfm-task-lists)
- [Tables](#tables)
- [Code Highlighting](#code-highlighting)
- [Blockquotes](#blockquotes)
- [Details & Collapsible Content](#details--collapsible-content)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Images & Links](#images--links)

---

## Typography & Formatting

Standard GitHub Flavored Markdown supports **bold text**, *italic text*, ***bold italic text***, and ~~strikethrough text~~.

You can also use inline `const greeting = "Hello GitHub!";` code.

---

## GitHub Alerts

GitHub-style callout alert boxes are supported across both light and dark themes:

> [!NOTE]
> Highlights useful information users should take into account even when skimming.

> [!TIP]
> Helpful advice or shortcuts to ensure better results and productivity.

> [!IMPORTANT]
> Key information users must understand to succeed with the workflow.

> [!WARNING]
> Urgent advisory demanding immediate attention due to possible risks.

> [!CAUTION]
> Advises about potential negative consequences or destructive operations.

---

## GFM Task Lists

- [x] Implement Markdown parser with GFM support
- [x] Configure syntax highlighting for fenced code blocks
- [x] Add GitHub callout alert boxes
- [x] Build dark and light preview themes with floating toolbar
- [x] Provide local loopback mock GitHub browser preview
- [ ] Star the repository on GitHub

---

## Tables

| Feature | Support | Performance | Details |
| :--- | :---: | :---: | :--- |
| **GFM Tables** | Full | Instant | Responsive scrolling container |
| **Syntax Highlighting** | Full | Instant | Powered by Highlight.js |
| **GitHub Alerts** | Full | Instant | Exact Octicon icons and border styling |
| **Local Mock Browser** | Full | Instant | Server-Sent Events live reload |

---

## Code Highlighting

```typescript
import { MarkdownRenderer } from './renderer/markdownRenderer';

// Initialize renderer
const renderer = new MarkdownRenderer();
const markdown = '# Hello World\n> [!NOTE]\n> Production ready!';
const html = renderer.render(markdown);

console.log('Rendered output:', html);
```

```python
def fibonacci(n: int) -> int:
    """Calculate the nth Fibonacci number."""
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

print([fibonacci(i) for i in range(10)])
```

---

## Blockquotes

> "Simplicity is prerequisite for reliability."
> — Edsger W. Dijkstra

Nested blockquotes:

> First level quote
>> Nested second level quote

---

## Details & Collapsible Content

<details>
<summary><b>Click to expand advanced configuration options</b></summary>

Here is hidden content that renders cleanly when opened.

- Setting 1: `reporender.defaultTheme`: `"dark"` | `"light"`
- Setting 2: `reporender.liveUpdate`: `true` | `false`
- Setting 3: `reporender.updateDelay`: `150` (milliseconds)

</details>

---

## Keyboard Shortcuts

Press <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>P</kbd> to open Command Palette, then type `RepoRender: Open Preview`.

Press <kbd>Alt</kbd> + <kbd>F4</kbd> or <kbd>Cmd</kbd> + <kbd>W</kbd> to close.

---

## Images & Links

- Relative local badge:
  ![Local Badge](./sample-badge.svg)

- Remote badge link:
  [![GitHub](https://img.shields.io/badge/GitHub-RepoRender-181717?logo=github)](https://github.com/reporender/reporender)

- Anchor link test:
  [Jump back to Table of Contents](#table-of-contents)
