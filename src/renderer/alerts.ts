import type MarkdownIt from 'markdown-it';

export type AlertType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

const ALERT_CONFIG: Record<AlertType, { title: string; icon: string }> = {
  note: {
    title: 'Note',
    icon: '<svg class="octicon octicon-info" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8Zm8-6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM6.5 7.75A.75.75 0 0 1 7.25 7h1a.75.75 0 0 1 .75.75v2.75h.25a.75.75 0 0 1 0 1.5h-2a.75.75 0 0 1 0-1.5h.25v-2h-.25a.75.75 0 0 1-.75-.75ZM8 6a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>'
  },
  tip: {
    title: 'Tip',
    icon: '<svg class="octicon octicon-light-bulb" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1.5c-2.363 0-4 1.69-4 3.75 0 .761.233 1.574.812 2.394.353.5.77 1.058.914 1.428.146.374.223.77.254 1.178H6a.75.75 0 0 0 0 1.5h4a.75.75 0 0 0 0-1.5h-.02c.031-.408.108-.804.254-1.178.144-.37.561-.928.914-1.428.58-.82.812-1.633.812-2.394 0-2.06-1.637-3.75-4-3.75Zm-1.25 10.75a.75.75 0 0 1 .75-.75h1a.75.75 0 0 1 0 1.5h-1a.75.75 0 0 1-.75-.75Zm.5 2.25a.75.75 0 0 1 .75-.75h.5a.75.75 0 0 1 0 1.5h-.5a.75.75 0 0 1-.75-.75Z"></path></svg>'
  },
  important: {
    title: 'Important',
    icon: '<svg class="octicon octicon-report" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H9.06l-2.573 2.573A1.458 1.458 0 0 1 4 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .25.25.25.25.25h3a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.749.749 0 0 1 .53-.22h5.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm6.25 2.5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5a.75.75 0 0 1 .75-.75Zm0 7a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z"></path></svg>'
  },
  warning: {
    title: 'Warning',
    icon: '<svg class="octicon octicon-alert" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M6.457 1.047c.659-1.234 2.427-1.234 3.086 0l6.082 11.378A1.75 1.75 0 0 1 14.082 15H1.918a1.75 1.75 0 0 1-1.543-2.575Zm1.763.707a.25.25 0 0 0-.44 0L1.698 13.132a.25.25 0 0 0 .22.368h12.164a.25.25 0 0 0 .22-.368Zm.53 3.996v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0ZM9 11a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"></path></svg>'
  },
  caution: {
    title: 'Caution',
    icon: '<svg class="octicon octicon-stop" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.47.047A1.75 1.75 0 0 1 5.707 0h4.586c.464 0 .909.184 1.237.513l4.957 4.957c.328.328.513.773.513 1.237v4.586a1.75 1.75 0 0 1-.513 1.237l-4.957 4.957a1.75 1.75 0 0 1-1.237.513H5.707a1.75 1.75 0 0 1-1.237-.513L.513 12.53A1.75 1.75 0 0 1 0 11.293V6.707c0-.464.184-.909.513-1.237ZM5.707 1.5a.25.25 0 0 0-.177.073L1.573 5.53a.25.25 0 0 0-.073.177v4.586c0 .066.026.13.073.177l3.957 3.957c.047.047.111.073.177.073h4.586a.25.25 0 0 0 .177-.073l3.957-3.957a.25.25 0 0 0 .073-.177V5.707a.25.25 0 0 0-.073-.177L9.463 1.573A.25.25 0 0 0 9.283 1.5ZM8 4.75a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4.75Zm1 7.25a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z"></path></svg>'
  }
};

// GitHub documents marker-only first lines. RepoRender also accepts same-line text,
// common in existing READMEs, and removes marker instead of exposing it to readers.
const ALERT_REGEX = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+|\r?\n)?([\s\S]*)$/;

export function githubAlertsPlugin(md: MarkdownIt): void {
  // Run after MarkdownIt's inline pass. This lets replacement content be parsed once,
  // avoiding duplicate inline tokens while supporting emoji and formatted same-line text.
  md.core.ruler.after('inline', 'github_alerts', (state) => {
    const tokens = state.tokens;
    let i = 0;

    while (i < tokens.length) {
      if (tokens[i].type === 'blockquote_open') {
        const bqOpenIdx = i;
        let bqCloseIdx = -1;
        let depth = 1;

        for (let j = i + 1; j < tokens.length; j++) {
          if (tokens[j].type === 'blockquote_open') depth++;
          else if (tokens[j].type === 'blockquote_close') {
            depth--;
            if (depth === 0) {
              bqCloseIdx = j;
              break;
            }
          }
        }

        if (bqCloseIdx !== -1 && i + 2 < bqCloseIdx) {
          const firstParaOpen = tokens[i + 1];
          const firstInline = tokens[i + 2];

          if (
            firstParaOpen.type === 'paragraph_open' &&
            firstInline.type === 'inline' &&
            firstInline.content
          ) {
            const match = firstInline.content.match(ALERT_REGEX);
            if (match) {
              const type = match[1].toLowerCase() as AlertType;
              const remainder = match[2];
              const hasContent = remainder.trim().length > 0 || bqCloseIdx > i + 4;

              if (hasContent) {
                const config = ALERT_CONFIG[type];

                // Convert blockquote to alert div
                tokens[bqOpenIdx].type = 'html_block';
                tokens[bqOpenIdx].content = `<div class="markdown-alert markdown-alert-${type}">\n<p class="markdown-alert-title">${config.icon}${config.title}</p>\n`;

                tokens[bqCloseIdx].type = 'html_block';
                tokens[bqCloseIdx].content = '</div>\n';

                if (remainder.length > 0) {
                  // Reparse replacement after removing the marker.
                  firstInline.content = remainder;
                  firstInline.children = [];
                  state.md.inline.parse(remainder, state.md, state.env, firstInline.children);
                } else {
                  // Entire first paragraph was just the alert header
                  // Remove paragraph_open, inline, paragraph_close
                  tokens.splice(i + 1, 3);
                  i = bqOpenIdx;
                  continue;
                }
              }
            }
          }
        }
      }
      i++;
    }
    return true;
  });
}
