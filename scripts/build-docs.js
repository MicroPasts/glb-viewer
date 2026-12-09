import {
    cpSync,
    existsSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DEFAULT_ROOT = resolve(__dirname, '..');

export const NAVIGATION_ORDER = [
    'index.md',
    'getting-started.md',
    'accessibility.md',
    'examples.md',
    'configuration.md',
    'data-shapes.md',
    'theming.md',
    'internationalisation.md',
    'shadow-dom.md',
    'components.md',
    'troubleshooting.md',
];

export function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

export function stripInlineMarkdown(text) {
    return String(text)
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/_([^_]+)_/g, '$1')
        .replace(/\\\|/g, '|')
        .trim();
}

export function headingAnchorId(text) {
    return stripInlineMarkdown(text)
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-');
}

function splitTableRow(line) {
    const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
    const cells = [];
    let current = '';
    let inCode = false;
    for (let i = 0; i < trimmed.length; i += 1) {
        const ch = trimmed[i];
        if (ch === '\\' && trimmed[i + 1] === '|') {
            current += '|';
            i += 1;
            continue;
        }
        if (ch === '`') inCode = !inCode;
        if (ch === '|' && !inCode) {
            cells.push(current.trim());
            current = '';
        } else {
            current += ch;
        }
    }
    cells.push(current.trim());
    return cells;
}

function rewriteHref(rawHref) {
    const href = rawHref.trim();
    if (/^https?:\/\//i.test(href)) {
        return { href, external: true };
    }
    const [pathPart, hashPart] = href.split('#');
    let rewritten = pathPart;
    if (rewritten.endsWith('.md')) {
        rewritten = `${rewritten.slice(0, -3)}.html`;
    } else if (rewritten.startsWith('../examples/shadow-dom')) {
        rewritten = rewritten.replace('../examples/shadow-dom', '../shadow-dom');
    } else if (rewritten.startsWith('../examples/bootstrap')) {
        rewritten = '../bootstrap.html';
    }
    return {
        href: hashPart ? `${rewritten}#${hashPart}` : rewritten,
        external: false,
    };
}

export function renderInline(text) {
    const codePlaceholders = [];
    let work = String(text).replace(/`([^`]+)`/g, (_, code) => {
        const idx = codePlaceholders.length;
        codePlaceholders.push(`<code>${escapeHtml(code)}</code>`);
        return `\u0000CODE${idx}\u0000`;
    });

    work = escapeHtml(work);

    // Inline markdown images
    work = work.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, rawSrc) => (
        `<img src="${escapeHtml(rawSrc.trim())}" alt="${alt}" loading="lazy" />`
    ));

    // Markdown links
    work = work.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, rawHref) => {
        const { href, external } = rewriteHref(rawHref);
        const attrs = external ? ' target="_blank" rel="noreferrer"' : '';
        return `<a href="${escapeHtml(href)}"${attrs}>${label}</a>`;
    });

    // Bold & italic
    work = work.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    work = work.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');

    work = work.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codePlaceholders[Number(idx)]);
    return work;
}

function renderNestedList(items) {
    let html = '';
    const stack = [];

    for (const item of items) {
        const tag = item.ordered ? 'ol' : 'ul';
        while (stack.length > 0 && item.indent < stack[stack.length - 1].indent) {
            html += `</li></${stack.pop().tag}>`;
        }
        if (stack.length === 0 || item.indent > stack[stack.length - 1].indent) {
            html += `<${tag}><li>${renderInline(item.content)}`;
            stack.push({ indent: item.indent, tag });
        } else {
            html += `</li><li>${renderInline(item.content)}`;
        }
    }

    while (stack.length > 0) {
        html += `</li></${stack.pop().tag}>`;
    }
    return html;
}

export function renderMarkdownToHtml(markdown) {
    const lines = markdown.replaceAll('\r\n', '\n').split('\n');
    const out = [];
    const headings = [];
    const usedIds = new Set();
    let title = 'Documentation';
    let titleConsumed = false;

    const uniqueId = (rawText) => {
        const base = headingAnchorId(rawText) || 'section';
        let id = base;
        let n = 2;
        while (usedIds.has(id)) {
            id = `${base}-${n++}`;
        }
        usedIds.add(id);
        return id;
    };

    let i = 0;
    while (i < lines.length) {
        const line = lines[i];

        if (!line.trim()) {
            i += 1;
            continue;
        }

        // First H1 becomes the page title (rendered by the shell)
        const h1Match = line.match(/^#\s+(.+)$/);
        if (h1Match && !titleConsumed) {
            title = stripInlineMarkdown(h1Match[1]);
            titleConsumed = true;
            i += 1;
            continue;
        }

        // Standalone image figure
        const imgMatch = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (imgMatch) {
            const alt = escapeHtml(imgMatch[1]);
            const src = escapeHtml(imgMatch[2].trim());
            out.push(
                `<figure class="doc-figure"><img src="${src}" alt="${alt}" loading="lazy" />${
                    alt ? `<figcaption>${alt}</figcaption>` : ''
                }</figure>`,
            );
            i += 1;
            continue;
        }

        // Horizontal rule
        if (/^\s*---+\s*$/.test(line)) {
            out.push('<hr />');
            i += 1;
            continue;
        }

        // Fenced code block
        const fenceMatch = line.match(/^(\s*)(`{3,}|~{3,})([\w-]*)\s*$/);
        if (fenceMatch) {
            const fenceChar = fenceMatch[2][0];
            const lang = fenceMatch[3] || 'text';
            const codeLines = [];
            i += 1;
            while (i < lines.length && !new RegExp(`^\\s*${fenceChar}{3,}\\s*$`).test(lines[i])) {
                codeLines.push(lines[i]);
                i += 1;
            }
            i += 1;
            const rawCode = codeLines.join('\n');
            out.push(
                `<div class="code-block">`
                    + `<div class="code-header">`
                    + `<span class="code-lang">${escapeHtml(lang)}</span>`
                    + `<button type="button" class="copy-btn" data-copy-code aria-label="Copy ${escapeHtml(lang)} code snippet">Copy</button>`
                    + `</div>`
                    + `<pre tabindex="0"><code class="language-${escapeHtml(lang)}">${escapeHtml(rawCode)}</code></pre>`
                    + `</div>`,
            );
            continue;
        }

        // Headings (## to ####)
        const headingMatch = line.match(/^(#{2,4})\s+(.+)$/);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const rawText = headingMatch[2].trim();
            const id = uniqueId(rawText);
            const plainText = stripInlineMarkdown(rawText);
            headings.push({ level, id, text: plainText });
            out.push(
                `<h${level} id="${id}">`
                    + `${renderInline(rawText)}`
                    + `<a class="heading-anchor" href="#${id}" aria-label="Link to ${escapeHtml(plainText)}">#</a>`
                    + `</h${level}>`,
            );
            i += 1;
            continue;
        }

        // GFM Table
        if (
            line.includes('|')
            && i + 1 < lines.length
            && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])
        ) {
            const headerCells = splitTableRow(line);
            i += 2;
            const bodyRows = [];
            while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
                bodyRows.push(splitTableRow(lines[i]));
                i += 1;
            }
            const thead = `<thead><tr>${headerCells.map((c) => `<th scope="col">${renderInline(c)}</th>`).join('')}</tr></thead>`;
            const tbody = `<tbody>${bodyRows
                .map((row) => `<tr>${row.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
                .join('')}</tbody>`;
            out.push(`<div class="table-wrap" tabindex="0"><table>${thead}${tbody}</table></div>`);
            continue;
        }

        // Blockquote
        if (/^\s*>\s?/.test(line)) {
            const quoteLines = [];
            while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
                quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
                i += 1;
            }
            out.push(`<blockquote><p>${renderInline(quoteLines.join(' '))}</p></blockquote>`);
            continue;
        }

        // Nested bullet or ordered list
        if (/^(\s*)([-*]|\d+\.)\s+/.test(line)) {
            const listItems = [];
            while (i < lines.length && /^(\s*)([-*]|\d+\.)\s+/.test(lines[i])) {
                const m = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
                const indent = m[1].length;
                const ordered = /\d+\./.test(m[2]);
                let content = m[3];
                i += 1;
                while (
                    i < lines.length
                    && lines[i].trim()
                    && !/^(\s*)([-*]|\d+\.)\s+/.test(lines[i])
                    && !/^(#{1,6})\s+/.test(lines[i])
                    && !/^(\s*)(`{3,}|~{3,})/.test(lines[i])
                ) {
                    content += ` ${lines[i].trim()}`;
                    i += 1;
                }
                listItems.push({ indent, ordered, content });
            }
            out.push(renderNestedList(listItems));
            continue;
        }

        // Paragraph
        const paraLines = [];
        while (
            i < lines.length
            && lines[i].trim()
            && !/^(#{1,6})\s+/.test(lines[i])
            && !/^(\s*)(`{3,}|~{3,})/.test(lines[i])
            && !/^\s*---+\s*$/.test(lines[i])
            && !/^\s*>\s?/.test(lines[i])
            && !/^(\s*)([-*]|\d+\.)\s+/.test(lines[i])
        ) {
            paraLines.push(lines[i].trim());
            i += 1;
        }
        if (paraLines.length > 0) {
            out.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
        }
    }

    const firstParagraph = markdown
        .replace(/^#\s+.+$/m, '')
        .split(/\n{2,}/)
        .map((block) => block.trim())
        .find((block) => block && !block.startsWith('#') && !block.startsWith('```') && !block.startsWith('|') && !block.startsWith('- '));

    return {
        title,
        summary: stripInlineMarkdown(firstParagraph || title).slice(0, 180),
        html: out.join('\n'),
        headings,
    };
}

function buildDocsCss() {
    return `/* GLB Model Viewer Documentation Styles (aligned with ChronoManifest Docs) */
:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-alt: #f1f5f9;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --text: #0f172a;
  --text-muted: #475569;
  --accent: #b45309;
  --accent-hover: #92400e;
  --accent-soft: rgba(245, 158, 11, 0.14);
  --code-bg: #0f172a;
  --code-text: #e2e8f0;
  --inline-code-bg: #e2e8f0;
  --inline-code-text: #1e293b;
}

html.dark {
  --bg: #020617;
  --surface: #0f172a;
  --surface-alt: #1e293b;
  --border: #1e293b;
  --border-strong: #334155;
  --text: #f8fafc;
  --text-muted: #94a3b8;
  --accent: #fbbf24;
  --accent-hover: #f59e0b;
  --accent-soft: rgba(245, 158, 11, 0.16);
  --code-bg: #020617;
  --code-text: #e2e8f0;
  --inline-code-bg: #1e293b;
  --inline-code-text: #e2e8f0;
}

* {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Inter, sans-serif;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
}

:is(a, button, input, pre, .table-wrap):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  z-index: 100;
  background: var(--accent);
  color: #0f172a;
  padding: 0.6rem 1rem;
  font-size: 0.875rem;
  font-weight: 700;
  text-decoration: none;
  border-radius: 0 0 8px 0;
}
.skip-link:focus {
  left: 0;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Top bar */
.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  min-height: 60px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  padding: 0.55rem 1.25rem;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: blur(10px);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-width: 0;
  flex: 0 1 auto;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  min-width: 0;
  text-decoration: none;
  color: var(--text);
  font-weight: 700;
  font-size: 0.95rem;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  color: #0f172a;
  font-weight: 800;
  font-size: 0.78rem;
  flex-shrink: 0;
}

.brand-badge {
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  border: 1px solid color-mix(in srgb, var(--accent) 35%, transparent);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
}

.search-input {
  width: 220px;
  min-height: 34px;
  padding: 0.35rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
  color: var(--text);
  font-size: 0.82rem;
}

.search-results {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: 340px;
  max-width: calc(100vw - 2rem);
  max-height: 360px;
  overflow-y: auto;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  box-shadow: 0 18px 40px rgba(2, 6, 23, 0.25);
  padding: 0.4rem;
  display: none;
  z-index: 60;
}
.search-results.open {
  display: block;
}

.search-item {
  display: block;
  padding: 0.55rem 0.7rem;
  border-radius: 8px;
  text-decoration: none;
  color: var(--text);
}
.search-item:hover,
.search-item:focus-visible {
  background: var(--accent-soft);
}
.search-item-title {
  font-size: 0.82rem;
  font-weight: 600;
}
.search-item-meta {
  font-size: 0.73rem;
  color: var(--text-muted);
  margin-top: 0.15rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 34px;
  padding: 0.35rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.btn:hover {
  background: var(--surface-alt);
}
.btn-primary {
  background: #f59e0b;
  border-color: #f59e0b;
  color: #0f172a;
}
.btn-primary:hover {
  background: #d97706;
  border-color: #d97706;
}

.menu-toggle {
  display: none;
}

/* Main 3-column docs grid */
.layout {
  max-width: 1440px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 270px minmax(0, 1fr) 230px;
  gap: 2rem;
  padding: 1.5rem 1.25rem 4rem;
}

.sidebar {
  position: sticky;
  top: 84px;
  align-self: start;
  max-height: calc(100vh - 104px);
  overflow-y: auto;
  padding-right: 0.5rem;
}

.sidebar-label {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin: 1rem 0 0.55rem 0.65rem;
}
.sidebar-label:first-child {
  margin-top: 0;
}

.nav-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.nav-link {
  display: block;
  padding: 0.48rem 0.7rem;
  border-radius: 8px;
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--text-muted);
  text-decoration: none;
  border: 1px solid transparent;
  transition: background-color 120ms ease, color 120ms ease;
}
.nav-link:hover {
  color: var(--text);
  background: var(--surface-alt);
}
.nav-link[aria-current="page"] {
  color: var(--accent);
  background: var(--accent-soft);
  border-color: color-mix(in srgb, var(--accent) 30%, transparent);
  font-weight: 600;
}

/* Article prose */
.content {
  min-width: 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 2rem 2.25rem;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}

.page-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--accent);
  margin-bottom: 0.5rem;
}

.content h1 {
  margin: 0 0 1rem;
  font-size: 1.9rem;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.content h2 {
  margin: 2rem 0 0.85rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
  font-size: 1.35rem;
  line-height: 1.3;
  scroll-margin-top: 84px;
}

.content h3 {
  margin: 1.6rem 0 0.6rem;
  font-size: 1.08rem;
  line-height: 1.35;
  scroll-margin-top: 84px;
}

.content h4 {
  margin: 1.25rem 0 0.45rem;
  font-size: 0.95rem;
  scroll-margin-top: 84px;
}

.heading-anchor {
  margin-left: 0.45rem;
  color: var(--text-muted);
  text-decoration: none;
  opacity: 0.35;
  font-weight: 400;
}
.content :is(h2, h3, h4):hover .heading-anchor,
.heading-anchor:focus-visible {
  opacity: 1;
  color: var(--accent);
}

.content p {
  margin: 0.75rem 0;
  font-size: 0.94rem;
}

.content a {
  color: var(--accent);
  text-underline-offset: 3px;
}

.content ul,
.content ol {
  margin: 0.75rem 0;
  padding-left: 1.4rem;
  font-size: 0.93rem;
}

.content li {
  margin: 0.35rem 0;
}

.content code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.84em;
  background: var(--inline-code-bg);
  color: var(--inline-code-text);
  padding: 0.14rem 0.38rem;
  border-radius: 5px;
}

.content hr {
  border: none;
  border-top: 1px solid var(--border);
  margin: 1.75rem 0;
}

.content blockquote {
  margin: 1rem 0;
  padding: 0.75rem 1rem;
  border-left: 3px solid var(--accent);
  background: var(--accent-soft);
  border-radius: 0 10px 10px 0;
}

.doc-figure {
  margin: 1.25rem 0 1.75rem;
  padding: 0.65rem;
  border-radius: 14px;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
}

.doc-figure img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 9px;
}

.doc-figure figcaption {
  margin-top: 0.6rem;
  font-size: 0.78rem;
  color: var(--text-muted);
  text-align: center;
}

/* Code blocks */
.code-block {
  margin: 1rem 0 1.25rem;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  background: var(--code-bg);
}

.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.85rem;
  background: #1e293b;
  border-bottom: 1px solid #334155;
}

.code-lang {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #cbd5e1;
}

.copy-btn {
  min-height: 26px;
  padding: 0.2rem 0.6rem;
  border-radius: 6px;
  border: 1px solid #475569;
  background: #0f172a;
  color: #f8fafc;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
}
.copy-btn:hover {
  background: #334155;
}

.code-block pre {
  margin: 0;
  padding: 1rem;
  overflow-x: auto;
  font-size: 0.82rem;
  line-height: 1.55;
  color: var(--code-text);
}
.code-block pre code {
  background: transparent;
  color: inherit;
  padding: 0;
  font-size: inherit;
}

/* Tables */
.table-wrap {
  margin: 1rem 0 1.35rem;
  overflow-x: auto;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
}

.table-wrap table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

.table-wrap th,
.table-wrap td {
  text-align: left;
  padding: 0.65rem 0.85rem;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}

.table-wrap th {
  background: var(--surface-alt);
  font-weight: 700;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}

.table-wrap tr:last-child td {
  border-bottom: none;
}

/* Quick links grid on Overview */
.section-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 0.85rem;
  margin: 1.5rem 0 2rem;
}

.section-card {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.95rem 1.05rem;
  border-radius: 12px;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
  text-decoration: none;
  color: var(--text);
  transition: border-color 140ms ease, transform 140ms ease;
}
.section-card:hover {
  border-color: var(--accent);
  transform: translateY(-1px);
}
.section-card-title {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--text);
}
.section-card-desc {
  font-size: 0.77rem;
  color: var(--text-muted);
  line-height: 1.45;
}

/* Pagination */
.pager {
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid var(--border);
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.pager-link {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.85rem 1rem;
  border-radius: 12px;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
  text-decoration: none;
  color: var(--text);
}
.pager-link:hover {
  border-color: var(--accent);
}
.pager-link.next {
  text-align: right;
  grid-column: 2;
}
.pager-dir {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}
.pager-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--accent);
}

/* Right TOC */
.toc {
  position: sticky;
  top: 84px;
  align-self: start;
  max-height: calc(100vh - 104px);
  overflow-y: auto;
}

.toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-left: 1px solid var(--border);
}

.toc-item a {
  display: block;
  padding: 0.3rem 0 0.3rem 0.85rem;
  font-size: 0.78rem;
  color: var(--text-muted);
  text-decoration: none;
}
.toc-item a:hover {
  color: var(--accent);
}
.toc-item.depth-3 a {
  padding-left: 1.4rem;
}
.toc-item.depth-4 a {
  padding-left: 1.95rem;
}

.docs-footer {
  margin-top: 2rem;
  font-size: 0.76rem;
  color: var(--text-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

@media (max-width: 1180px) {
  .layout {
    grid-template-columns: 240px minmax(0, 1fr);
  }
  .toc {
    display: none;
  }
}

@media (max-width: 860px) {
  .topbar {
    padding: 0.55rem 0.85rem;
    gap: 0.5rem;
  }
  .topbar-left {
    width: 100%;
    justify-content: flex-start;
  }
  .topbar-right {
    width: 100%;
    gap: 0.45rem;
    padding-top: 0.45rem;
    border-top: 1px solid var(--border);
  }
  .menu-toggle {
    display: inline-flex;
  }
  .brand-badge {
    display: none;
  }
  .search-wrap {
    flex: 1 1 auto;
    min-width: 0;
  }
  .search-input {
    width: 100%;
    min-width: 0;
  }
  .search-results {
    left: 0;
    right: 0;
    width: 100%;
    max-width: none;
  }
  .btn {
    padding: 0.32rem 0.6rem;
    font-size: 0.76rem;
  }
  .layout {
    grid-template-columns: 1fr;
    padding: 1rem;
  }
  .sidebar {
    position: fixed;
    top: 106px;
    left: 0;
    bottom: 0;
    width: 280px;
    max-width: 84vw;
    max-height: none;
    background: var(--surface);
    border-right: 1px solid var(--border-strong);
    padding: 1rem;
    transform: translateX(-100%);
    transition: transform 180ms ease;
    z-index: 50;
  }
  .sidebar.open {
    transform: translateX(0);
    box-shadow: 0 20px 50px rgba(2, 6, 23, 0.35);
  }
  .content {
    padding: 1.35rem 1.15rem;
  }
  .pager {
    grid-template-columns: 1fr;
  }
  .pager-link.next {
    grid-column: 1;
    text-align: left;
  }
}
`;
}

function buildDocsJs() {
    return `/* GLB Model Viewer Documentation Client Enhancements (Theme sync, Copy buttons, Instant Search, Mobile Nav) */
(function () {
  var THEME_KEY = 'glb-model-viewer:docs-theme';
  var liveRegion = document.getElementById('docs-live-status');

  function announce(msg) {
    if (!liveRegion) return;
    liveRegion.textContent = '';
    window.setTimeout(function () {
      liveRegion.textContent = msg;
    }, 20);
  }

  var themeBtn = document.getElementById('docs-theme-toggle');
  function applyTheme(theme) {
    var isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(isDark));
      themeBtn.textContent = isDark ? 'Light' : 'Dark';
      themeBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch (_) {}
  }

  var savedTheme = 'dark';
  try {
    var stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') savedTheme = stored;
  } catch (_) {}
  applyTheme(savedTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
      announce('Switched documentation to ' + next + ' theme.');
    });
  }

  // Mobile sidebar drawer
  var menuBtn = document.getElementById('docs-menu-toggle');
  var sidebar = document.getElementById('docs-sidebar');
  var topbar = document.querySelector('.topbar');
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', function () {
      if (topbar) {
        sidebar.style.top = topbar.offsetHeight + 'px';
      }
      var open = sidebar.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
      }
    });
  }

  // Copy buttons for fenced code snippets
  document.querySelectorAll('[data-copy-code]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var block = btn.closest('.code-block');
      var codeEl = block && block.querySelector('pre code');
      if (!codeEl || !navigator.clipboard) return;
      navigator.clipboard.writeText(codeEl.textContent || '').then(function () {
        btn.textContent = 'Copied';
        announce('Code snippet copied to clipboard.');
        window.setTimeout(function () {
          btn.textContent = 'Copy';
        }, 1600);
      });
    });
  });

  // Client-side search powered by ./search-index.json
  var searchInput = document.getElementById('docs-search-input');
  var searchResults = document.getElementById('docs-search-results');
  var searchIndex = null;

  function loadIndex() {
    if (searchIndex) return Promise.resolve(searchIndex);
    return fetch('./search-index.json')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        searchIndex = Array.isArray(data) ? data : [];
        return searchIndex;
      })
      .catch(function () {
        searchIndex = [];
        return [];
      });
  }

  function renderResults(query, items) {
    if (!searchResults) return;
    var q = query.trim().toLowerCase();
    if (!q) {
      searchResults.classList.remove('open');
      searchResults.innerHTML = '';
      return;
    }
    var matches = items.filter(function (entry) {
      return (
        entry.title.toLowerCase().indexOf(q) !== -1 ||
        entry.pageTitle.toLowerCase().indexOf(q) !== -1 ||
        entry.excerpt.toLowerCase().indexOf(q) !== -1
      );
    }).slice(0, 8);

    if (matches.length === 0) {
      searchResults.innerHTML = '<div class="search-item"><div class="search-item-title">No matching sections</div><div class="search-item-meta">Try another keyword such as locale, Shadow DOM, paradata, or props.</div></div>';
    } else {
      searchResults.innerHTML = matches.map(function (m) {
        return '<a class="search-item" href="' + m.href + '">' +
          '<div class="search-item-title">' + m.title + '</div>' +
          '<div class="search-item-meta">' + m.pageTitle + '</div>' +
          '</a>';
      }).join('');
    }
    searchResults.classList.add('open');
  }

  if (searchInput && searchResults) {
    searchInput.addEventListener('input', function () {
      var val = searchInput.value;
      loadIndex().then(function (items) {
        renderResults(val, items);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== searchInput && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        e.preventDefault();
        searchInput.focus();
      } else if (e.key === 'Escape' && searchResults.classList.contains('open')) {
        searchResults.classList.remove('open');
      }
    });

    document.addEventListener('click', function (e) {
      if (!searchResults.contains(e.target) && e.target !== searchInput) {
        searchResults.classList.remove('open');
      }
    });
  }
})();
`;
}

function renderPageHtml({ page, pages, pageIndex, htmlBody, headings }) {
    const prevPage = pageIndex > 0 ? pages[pageIndex - 1] : null;
    const nextPage = pageIndex < pages.length - 1 ? pages[pageIndex + 1] : null;

    const navHtml = pages
        .map(
            (p) => `<li><a class="nav-link" href="./${p.htmlFile}"${
                p.htmlFile === page.htmlFile ? ' aria-current="page"' : ''
            }>${escapeHtml(p.navTitle)}</a></li>`,
        )
        .join('\n');

    const examplesNavHtml = [
        ['../index.html', 'Live 3D Playground'],
        ['../configuration.html', 'Configuration Playground'],
        ['../react.html', 'React Example'],
        ['../bootstrap.html', 'Bootstrap 5 Integration'],
        ['../shadow-dom.html', 'Shadow DOM (Full)'],
        ['../shadow-dom-minimal.html', 'Shadow DOM (Minimal)'],
    ]
        .map(([href, label]) => `<li><a class="nav-link" href="${href}">${escapeHtml(label)}</a></li>`)
        .join('\n');

    const tocHtml = headings.length > 0
        ? `<aside class="toc" aria-label="On this page">`
            + `<div class="sidebar-label">On This Page</div>`
            + `<ul class="toc-list">${headings
                .map((h) => `<li class="toc-item depth-${h.level}"><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`)
                .join('')}</ul>`
            + `</aside>`
        : '';

    const overviewCardsHtml = page.isHome
        ? `<div class="section-cards" aria-label="Documentation sections">${pages
            .slice(1)
            .map(
                (p) => `<a class="section-card" href="./${p.htmlFile}">`
                    + `<span class="section-card-title">${escapeHtml(p.navTitle)}</span>`
                    + `<span class="section-card-desc">${escapeHtml(p.summary)}</span>`
                    + `</a>`,
            )
            .join('')}</div>`
        : '';

    const pagerHtml = prevPage || nextPage
        ? `<nav class="pager" aria-label="Pagination">`
            + (prevPage
                ? `<a class="pager-link prev" href="./${prevPage.htmlFile}"><span class="pager-dir">← Previous</span><span class="pager-title">${escapeHtml(prevPage.navTitle)}</span></a>`
                : '')
            + (nextPage
                ? `<a class="pager-link next" href="./${nextPage.htmlFile}"><span class="pager-dir">Next →</span><span class="pager-title">${escapeHtml(nextPage.navTitle)}</span></a>`
                : '')
            + `</nav>`
        : '';

    const fullTitle = page.isHome
        ? 'GLB Model Viewer — Documentation'
        : `${page.navTitle} — GLB Model Viewer Docs`;

    return `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${escapeHtml(page.summary || 'GLB Model Viewer documentation')}" />
    <link rel="stylesheet" href="./docs.css" />
    <script>
      (function () {
        try {
          var t = localStorage.getItem('glb-model-viewer:docs-theme');
          if (t === 'light') document.documentElement.classList.remove('dark');
        } catch (e) {}
      })();
    </script>
  </head>
  <body>
    <a class="skip-link" href="#main-content">Skip to documentation content</a>
    <div id="docs-live-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></div>

    <header class="topbar">
      <div class="topbar-left">
        <button
          id="docs-menu-toggle"
          type="button"
          class="btn menu-toggle"
          aria-expanded="false"
          aria-controls="docs-sidebar"
          aria-label="Toggle documentation navigation"
        >
          Menu
        </button>
        <a class="brand" href="./index.html">
          <span class="brand-mark" aria-hidden="true">3D</span>
          <span>GLB Model Viewer</span>
          <span class="brand-badge">Docs</span>
        </a>
      </div>

      <div class="topbar-right">
        <div class="search-wrap">
          <label class="sr-only" for="docs-search-input">Search documentation</label>
          <input
            id="docs-search-input"
            type="search"
            class="search-input"
            placeholder="Search docs (press /)…"
            autocomplete="off"
          />
          <div id="docs-search-results" class="search-results" role="region" aria-label="Search results"></div>
        </div>
        <button id="docs-theme-toggle" type="button" class="btn" aria-pressed="true">Light</button>
        <a class="btn" href="../configuration.html">Configurator</a>
        <a class="btn btn-primary" href="../index.html">Launch Live Demo</a>
      </div>
    </header>

    <div class="layout">
      <nav id="docs-sidebar" class="sidebar" aria-label="Documentation sections">
        <div class="sidebar-label">Guide</div>
        <ul class="nav-list">
          ${navHtml}
        </ul>
        <div class="sidebar-label">Interactive Examples</div>
        <ul class="nav-list">
          ${examplesNavHtml}
        </ul>
      </nav>

      <main id="main-content" class="content">
        <div class="page-eyebrow">${page.isHome ? 'Documentation' : 'GLB Model Viewer Guide'}</div>
        <h1>${escapeHtml(page.pageTitle)}</h1>
        ${overviewCardsHtml}
        ${htmlBody}
        ${pagerHtml}
        <footer class="docs-footer">
          <span><code>@micropasts/glb-model-viewer</code> · Documentation &amp; Examples</span>
          <a href="../configuration.html">Open Interactive Configurator →</a>
        </footer>
      </main>

      ${tocHtml}
    </div>

    <script src="./docs.js"></script>
  </body>
</html>
`;
}

export function buildDocsSite(options = {}) {
    const rootDir = options.rootDir || DEFAULT_ROOT;
    const sourceDir = options.sourceDir || join(rootDir, 'documentation');
    const examplesDir = options.examplesDir || join(rootDir, 'examples');
    const outputRoot = options.outputRoot || join(rootDir, 'docs');
    const outputDir = options.outputDir || join(outputRoot, 'documentation');
    const exampleOutputDir = options.exampleOutputDir || join(outputRoot, 'examples');

    mkdirSync(outputRoot, { recursive: true });
    rmSync(outputDir, { recursive: true, force: true });
    rmSync(exampleOutputDir, { recursive: true, force: true });
    mkdirSync(outputDir, { recursive: true });
    mkdirSync(exampleOutputDir, { recursive: true });

    if (existsSync(join(examplesDir, 'react.jsx'))) {
        cpSync(join(examplesDir, 'react.jsx'), join(exampleOutputDir, 'react.jsx'));
    }

    const availableFiles = readdirSync(sourceDir).filter((name) => name.endsWith('.md'));
    const orderedFiles = [
        ...NAVIGATION_ORDER.filter((file) => availableFiles.includes(file)),
        ...availableFiles.filter((file) => !NAVIGATION_ORDER.includes(file)).sort(),
    ];

    const parsedPages = orderedFiles.map((file) => {
        const markdown = readFileSync(join(sourceDir, file), 'utf8');
        const rendered = renderMarkdownToHtml(markdown);
        const navTitle = file === 'index.md'
            ? 'Overview'
            : file.replace(/\.md$/, '').replaceAll('-', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
        return {
            sourceFile: file,
            htmlFile: file.replace(/\.md$/, '.html'),
            navTitle,
            pageTitle: rendered.title,
            summary: rendered.summary,
            htmlBody: rendered.html,
            headings: rendered.headings,
            isHome: file === 'index.md',
        };
    });

    const searchIndex = [];

    parsedPages.forEach((page, pageIndex) => {
        const html = renderPageHtml({
            page,
            pages: parsedPages,
            pageIndex,
            htmlBody: page.htmlBody,
            headings: page.headings,
        });
        writeFileSync(join(outputDir, page.htmlFile), html, 'utf8');

        searchIndex.push({
            title: page.navTitle,
            pageTitle: page.pageTitle,
            href: `./${page.htmlFile}`,
            excerpt: page.summary,
        });
        for (const h of page.headings) {
            searchIndex.push({
                title: h.text,
                pageTitle: page.navTitle,
                href: `./${page.htmlFile}#${h.id}`,
                excerpt: page.summary,
            });
        }
    });

    writeFileSync(join(outputDir, 'docs.css'), buildDocsCss(), 'utf8');
    writeFileSync(join(outputDir, 'docs.js'), buildDocsJs(), 'utf8');
    writeFileSync(join(outputDir, 'search-index.json'), JSON.stringify(searchIndex, null, 2), 'utf8');

    return {
        outputDir,
        pageCount: parsedPages.length,
        pages: parsedPages.map((p) => ({ htmlFile: p.htmlFile, navTitle: p.navTitle })),
        searchEntries: searchIndex.length,
    };
}

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
    const result = buildDocsSite();
    console.log(
        `Built ${result.pageCount} documentation pages (${result.searchEntries} search entries) in ${result.outputDir}`,
    );
}
