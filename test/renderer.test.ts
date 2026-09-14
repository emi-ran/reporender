import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MarkdownRenderer } from '../src/renderer/markdownRenderer';

describe('MarkdownRenderer', () => {
  const renderer = new MarkdownRenderer();

  it('renders headings and creates deterministic GitHub anchor slugs with duplicate handling', () => {
    const md = '# Hello World\n## Hello World\n### Special & Chars!';
    const html = renderer.render(md);

    assert.match(html, /<h1 id="hello-world">Hello World<\/h1><a id="user-content-hello-world" class="anchor"/);
    assert.match(html, /<h2 id="hello-world-1">Hello World<\/h2><a id="user-content-hello-world-1" class="anchor"/);
    assert.match(html, /<h3 id="special-chars">Special &amp; Chars!<\/h3><a id="user-content-special-chars" class="anchor"/);
  });

  it('renders bold, italic, strikethrough, and inline code', () => {
    const md = '**bold text** *italic text* ~~strike text~~ `inline code`';
    const html = renderer.render(md);

    assert.match(html, /<strong>bold text<\/strong>/);
    assert.match(html, /<em>italic text<\/em>/);
    assert.match(html, /<s>strike text<\/s>/);
    assert.match(html, /<code>inline code<\/code>/);
  });

  it('renders GFM task lists with disabled checkboxes', () => {
    const md = '- [x] Finished item\n- [ ] Pending item';
    const html = renderer.render(md);

    assert.match(html, /class="contains-task-list"/);
    assert.match(html, /<input[^>]*checked/);
    assert.match(html, /<input[^>]*disabled/);
    assert.match(html, /Finished item/);
    assert.match(html, /Pending item/);
  });

  it('renders GFM tables', () => {
    const md = '| Col 1 | Col 2 |\n| :--- | :---: |\n| Val A | Val B |';
    const html = renderer.render(md);

    assert.match(html, /<table>/);
    assert.match(html, /<thead>/);
    assert.match(html, /<th[^>]*>Col 1<\/th>/);
    assert.match(html, /<tbody>/);
    assert.match(html, /<td[^>]*>Val A<\/td>/);
  });

  it('renders fenced code blocks with syntax highlighting classes', () => {
    const md = '```javascript\nconst x = 42;\n```';
    const html = renderer.render(md);

    assert.match(html, /<pre><code class="hljs language-javascript">/);
    assert.match(html, /class="hljs-keyword"/);
    assert.match(html, /class="hljs-number"/);
  });

  it('renders all 5 GitHub Alerts: NOTE, TIP, IMPORTANT, WARNING, CAUTION with no marker exposure and no duplicated content', () => {
    const md = `
> [!NOTE]
> Note content

> [!TIP]
> Tip content

> [!IMPORTANT]
> Important content

> [!WARNING]
> Warning content

> [!CAUTION]
> Caution content
`;
    const html = renderer.render(md);

    assert.match(html, /class="markdown-alert markdown-alert-note"/);
    assert.match(html, /class="markdown-alert-title">.*Note<\/p>/);
    assert.equal((html.match(/Note content/g) || []).length, 1);

    assert.match(html, /class="markdown-alert markdown-alert-tip"/);
    assert.match(html, /class="markdown-alert-title">.*Tip<\/p>/);
    assert.equal((html.match(/Tip content/g) || []).length, 1);

    assert.match(html, /class="markdown-alert markdown-alert-important"/);
    assert.match(html, /class="markdown-alert-title">.*Important<\/p>/);
    assert.equal((html.match(/Important content/g) || []).length, 1);

    assert.match(html, /class="markdown-alert markdown-alert-warning"/);
    assert.match(html, /class="markdown-alert-title">.*Warning<\/p>/);
    assert.equal((html.match(/Warning content/g) || []).length, 1);

    assert.match(html, /class="markdown-alert markdown-alert-caution"/);
    assert.match(html, /class="markdown-alert-title">.*Caution<\/p>/);
    assert.equal((html.match(/Caution content/g) || []).length, 1);

    assert.doesNotMatch(html, /\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/);
  });

  it('renders multiline alert with no blank separator without marker exposure or content duplication', () => {
    const md = `> [!NOTE]
> Immediate line 1
> Immediate line 2`;
    const html = renderer.render(md);

    assert.match(html, /class="markdown-alert markdown-alert-note"/);
    assert.doesNotMatch(html, /\[!NOTE\]/);
    assert.equal((html.match(/Immediate line 1/g) || []).length, 1);
    assert.equal((html.match(/Immediate line 2/g) || []).length, 1);
  });

  it('renders multi-paragraph alert body correctly', () => {
    const md = `> [!IMPORTANT]
> Paragraph 1 line 1
> Paragraph 1 line 2
>
> Paragraph 2 content`;
    const html = renderer.render(md);

    assert.match(html, /class="markdown-alert markdown-alert-important"/);
    assert.doesNotMatch(html, /\[!IMPORTANT\]/);
    assert.equal((html.match(/Paragraph 1 line 1/g) || []).length, 1);
    assert.equal((html.match(/Paragraph 2 content/g) || []).length, 1);
  });

  it('renders same-line alert content without exposing marker', () => {
    const html = renderer.render('> [!NOTE] 🇹🇷 **Device Compatibility & Community Testing Notice**\n>\n> Content');

    assert.match(html, /markdown-alert markdown-alert-note/);
    assert.doesNotMatch(html, /\[!NOTE\]/);
    assert.match(html, /Device Compatibility/);
    assert.match(html, /Content/);
  });

  it('keeps lower-case marker as plain blockquote and does not render as alert', () => {
    const html = renderer.render('> [!note]\n> Lowercase note content\n>\n> [!tip] same line');

    assert.doesNotMatch(html, /markdown-alert/);
    assert.match(html, /<blockquote>/);
    assert.match(html, /\[!note\]/);
    assert.match(html, /\[!tip\]/);
    assert.match(html, /Lowercase note content/);
  });

  it('renders raw safe HTML: details, summary, kbd, br, p align=center, div align=center', () => {
    const md = `
<p align="center">
  <img src="https://img.shields.io/badge/Test-Pass-green" alt="badge">
</p>
<div align="center">
  <br>
  <kbd>Ctrl</kbd> + <kbd>C</kbd>
</div>
<details>
  <summary>More Info</summary>
  <p>Expanded details text</p>
</details>
`;
    const html = renderer.render(md);

    assert.match(html, /<p align="center">/);
    assert.match(html, /<div align="center">/);
    assert.match(html, /<br \/>|<br>/);
    assert.match(html, /<kbd>Ctrl<\/kbd>/);
    assert.match(html, /<details>/);
    assert.match(html, /<summary>More Info<\/summary>/);
    assert.match(html, /Expanded details text/);
  });

  it('uses ResourceResolver for relative images and links', () => {
    const md = '![Screenshot](./assets/screen.png)\n[Guide](./docs/guide.md)';
    const html = renderer.render(md, {
      resolver: {
        resolveImage: (src) => `https://resolved.local/${src}`,
        resolveLink: (href) => `https://resolved.local/${href}`
      }
    });

    assert.match(html, /src="https:\/\/resolved\.local\/\.\/assets\/screen\.png"/);
    assert.match(html, /href="https:\/\/resolved\.local\/\.\/docs\/guide\.md"/);
  });
});
