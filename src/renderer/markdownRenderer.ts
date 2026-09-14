import MarkdownIt from 'markdown-it';
import taskLists from 'markdown-it-task-lists';
import hljs from 'highlight.js';
import sanitizeHtml from 'sanitize-html';
import { githubAlertsPlugin } from './alerts';
import { isAnchorUri, isExternalUri, ResourceResolver } from './resourceResolver';

export interface RenderOptions {
  resolver?: ResourceResolver;
}

export class MarkdownRenderer {
  private md: MarkdownIt;

  constructor() {
    this.md = new MarkdownIt({
      html: true,
      linkify: true,
      typographer: false,
      highlight: (str: string, lang: string) => {
        if (lang && hljs.getLanguage(lang)) {
          try {
            return `<pre><code class="hljs language-${lang}">${hljs.highlight(str, { language: lang, ignoreIllegals: true }).value}</code></pre>`;
          } catch {
            // fallback below
          }
        }
        return `<pre><code class="hljs">${this.md.utils.escapeHtml(str)}</code></pre>`;
      }
    });

    this.md.use(taskLists, { enabled: true, label: true, labelAfter: true });
    this.md.use(githubAlertsPlugin);

    this.configureHeadingAnchors();
  }

  private configureHeadingAnchors(): void {
    // Custom heading slug generator matching GitHub style
    this.md.core.ruler.after('block', 'github_heading_ids', (state) => {
      const slugCounts = new Map<string, number>();

      for (let i = 0; i < state.tokens.length; i++) {
        const token = state.tokens[i];
        if (token.type === 'heading_open') {
          const inlineToken = state.tokens[i + 1];
          const rawText = inlineToken && inlineToken.type === 'inline' ? inlineToken.content : '';
          const baseSlug = this.slugify(rawText);

          let slug = baseSlug;
          const count = slugCounts.get(baseSlug) || 0;
          if (count > 0) {
            slug = `${baseSlug}-${count}`;
          }
          slugCounts.set(baseSlug, count + 1);

          token.attrSet('id', slug);
        }
      }
      return true;
    });
  }

  public slugify(text: string): string {
    return text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/-$/g, '') || 'heading';
  }

  public render(markdown: string, options?: RenderOptions): string {
    const rawHtml = this.md.render(markdown);
    return this.sanitize(rawHtml, options?.resolver);
  }

  private sanitize(html: string, resolver?: ResourceResolver): string {
    return this.addHeadingAnchors(sanitizeHtml(html, {
      allowedTags: [
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'blockquote', 'p', 'a', 'ul', 'ol',
        'nl', 'li', 'b', 'i', 'strong', 'em', 'strike', 's', 'del',
        'code', 'hr', 'br', 'div', 'span', 'pre',
        'table', 'thead', 'caption', 'tbody', 'tfoot', 'tr', 'th', 'td',
        'img', 'picture', 'source',
        'details', 'summary', 'kbd', 'sub', 'sup',
        'svg', 'path', 'g', 'circle', 'line', 'polyline', 'polygon', 'rect',
        'input'
      ],
      allowedAttributes: {
        '*': ['class', 'id', 'dir', 'style', 'title', 'align', 'aria-hidden', 'aria-label', 'tabindex'],
        'a': ['href', 'name', 'target', 'rel'],
        'img': ['src', 'alt', 'width', 'height', 'loading'],
        'table': ['width', 'border', 'cellspacing', 'cellpadding'],
        'th': ['colspan', 'rowspan', 'align', 'valign', 'width'],
        'td': ['colspan', 'rowspan', 'align', 'valign', 'width'],
        'details': ['open'],
        'svg': ['viewbox', 'width', 'height', 'fill', 'version'],
        'path': ['d', 'fill', 'fill-rule', 'clip-rule'],
        'input': ['type', 'checked', 'disabled']
      },
      allowedSchemes: ['http', 'https', 'mailto', 'data', 'vscode-webview-resource', 'vscode-resource'],
      allowedSchemesByTag: {
        img: ['http', 'https', 'data', 'vscode-webview-resource', 'vscode-resource']
      },
      allowProtocolRelative: true,
      transformTags: {
        'img': (tagName, attribs) => {
          if (attribs.src && resolver && !isExternalUri(attribs.src)) {
            attribs.src = resolver.resolveImage(attribs.src);
          }
          return { tagName, attribs };
        },
        'a': (tagName, attribs) => {
          if (attribs.href && resolver && !isExternalUri(attribs.href) && !isAnchorUri(attribs.href)) {
            attribs.href = resolver.resolveLink(attribs.href);
          }
          return { tagName, attribs };
        },
        'input': (tagName, attribs) => {
          // Only allow disabled checkboxes for GFM task lists
          if (attribs.type === 'checkbox') {
            attribs.disabled = 'disabled';
            return { tagName, attribs };
          }
          return { tagName: 'span', attribs: {} };
        }
      }
    }));
  }

  private addHeadingAnchors(html: string): string {
    return html.replace(/<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/g, (_match, level: string, attributes: string, content: string) => {
      const idMatch = attributes.match(/\bid="([^"]+)"/);
      const visibleText = content.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&');
      const slug = idMatch?.[1] || this.slugify(visibleText);
      const anchorId = `user-content-${slug}`;
      const label = escapeHtml(`Permalink: ${visibleText}`);
      const anchor = `<a id="${anchorId}" class="anchor" aria-label="${label}" href="#${slug}"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m7.775 3.275 1.25-1.25a3.5 3.5 0 1 1 4.95 4.95l-2.5 2.5a3.5 3.5 0 0 1-4.95 0 .751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018 1.998 1.998 0 0 0 2.83 0l2.5-2.5a2.002 2.002 0 0 0-2.83-2.83l-1.25 1.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042Zm-4.69 9.64a1.998 1.998 0 0 0 2.83 0l1.25-1.25a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042l-1.25 1.25a3.5 3.5 0 1 1-4.95-4.95l2.5-2.5a3.5 3.5 0 0 1 4.95 0 .751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018 1.998 1.998 0 0 0-2.83 0l-2.5 2.5a1.998 1.998 0 0 0 0 2.83Z"></path></svg></a>`;
      return `<div class="markdown-heading"><h${level}${attributes}>${content}</h${level}>${anchor}</div>`;
    });
  }
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
