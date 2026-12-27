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
    return `/* GLB Model Viewer Documentation Styles (aligned with MicroPasts Linked Art Toolkit) */
@import url('https://fonts.bunny.net/css?family=inter:400,500,600,700|jetbrains-mono:400,500,600,700|plus-jakarta-sans:400,500,600,700,800&display=swap');

:root {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-alt: #f1f5f9;
  --tint: #eef2ff;
  --tint-border: #e0e7ff;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --text: #0f172a;
  --body: #475569;
  --text-muted: #64748b;
  --accent: #4338ca;
  --accent-hover: #312e81;
  --accent-dot: #818cf8;
  --accent-soft: #eef2ff;
  --warm: #94621e;
  --focus: #b27b32;
  --footer-bg: #2c1f6d;
  --footer-border: #554790;
  --footer-text: #f1f5f9;
  --footer-muted: #ddd9ef;
  --footer-label: #cbc5e8;
  --code-bg: #0f172a;
  --code-header: #1e293b;
  --code-border: #334155;
  --code-text: #e2e8f0;
  --inline-code-bg: #eef2ff;
  --inline-code-text: #312e81;
  color-scheme: light;
}

html.dark {
  --bg: #020617;
  --surface: #0f172a;
  --surface-alt: #1e293b;
  --tint: #11172e;
  --tint-border: #1e293b;
  --border: #1e293b;
  --border-strong: #334155;
  --text: #f1f5f9;
  --body: #cbd5e1;
  --text-muted: #a7b5ca;
  --accent: #a5b4fc;
  --accent-hover: #c7d2fe;
  --accent-dot: #818cf8;
  --accent-soft: rgba(165, 180, 252, 0.14);
  --warm: #f0c77e;
  --focus: #b27b32;
  --footer-bg: #110e2a;
  --footer-border: #2a2356;
  --footer-text: #f1f5f9;
  --footer-muted: #ddd9ef;
  --footer-label: #cbc5e8;
  --code-bg: #020617;
  --code-header: #0f172a;
  --code-border: #1e293b;
  --code-text: #e2e8f0;
  --inline-code-bg: #1e293b;
  --inline-code-text: #f0c77e;
  color-scheme: dark;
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
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  line-height: 1.7;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  scroll-behavior: smooth;
  -webkit-font-smoothing: antialiased;
  transition: background-color 200ms ease, color 200ms ease;
}

:is(a, button, input, pre, .table-wrap):focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  z-index: 100;
  background: #4338ca;
  color: #ffffff;
  padding: 0.65rem 1rem;
  font-size: 0.85rem;
  font-weight: 700;
  text-decoration: none;
  border-radius: 0 0 4px 0;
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
  min-height: 76px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.25rem;
  padding: 0.7rem max(1.25rem, calc((100% - 1400px) / 2));
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 1rem;
  min-width: 0;
  flex: 0 1 auto;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  min-width: 0;
  text-decoration: none;
  color: var(--text);
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-weight: 800;
  font-size: 1.15rem;
  line-height: 0.9;
  letter-spacing: -0.055em;
  white-space: nowrap;
}

.brand-logo {
  display: block;
  width: 38px;
  height: 38px;
  border-radius: 5px;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid var(--border);
}

.brand-title {
  display: flex;
  flex-direction: column;
}

.brand-title > span > span {
  font-weight: 500;
}

.brand-title small {
  display: block;
  margin-top: 5px;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.56rem;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.brand-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.65rem;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg);
  color: var(--body);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
}

.brand-badge i {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent-dot);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
}

.search-input {
  width: 230px;
  min-height: 36px;
  padding: 0.4rem 0.75rem;
  border-radius: 3px;
  border: 1px solid var(--border-strong);
  background: var(--bg);
  color: var(--text);
  font-size: 0.8rem;
}

.search-input::placeholder {
  color: var(--text-muted);
}

.search-results {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: 360px;
  max-width: calc(100vw - 2rem);
  max-height: 360px;
  overflow-y: auto;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
  padding: 0.35rem;
  display: none;
  z-index: 60;
}
.search-results.open {
  display: block;
}

.search-item {
  display: block;
  padding: 0.55rem 0.7rem;
  border-radius: 3px;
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
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.68rem;
  color: var(--text-muted);
  margin-top: 0.18rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 36px;
  padding: 0.4rem 0.85rem;
  border-radius: 3px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: 0.78rem;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  flex-shrink: 0;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}
.btn:hover {
  background: var(--surface-alt);
  border-color: var(--accent);
  color: var(--warm);
}
.btn-primary {
  background: #4338ca;
  border-color: #4338ca;
  color: #ffffff;
}
.btn-primary:hover {
  background: #312e81;
  border-color: #312e81;
  color: #ffffff;
}

.menu-toggle {
  display: none;
}

/* Main 3-column docs grid */
.layout {
  max-width: 1400px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr) 220px;
  gap: 2.25rem;
  padding: 2.25rem 1.25rem 4.5rem;
}

.sidebar {
  position: sticky;
  top: 96px;
  align-self: start;
  max-height: calc(100vh - 116px);
  overflow-y: auto;
  padding-right: 0.5rem;
}

.sidebar-label {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  margin: 1.35rem 0 0.55rem 0.7rem;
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
  gap: 0.18rem;
}

.nav-link {
  display: block;
  padding: 0.48rem 0.75rem;
  border-radius: 3px;
  font-size: 0.84rem;
  font-weight: 500;
  color: var(--body);
  text-decoration: none;
  border-left: 2px solid transparent;
  transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
}
.nav-link:hover {
  color: var(--warm);
  background: var(--surface-alt);
}
.nav-link[aria-current="page"] {
  color: var(--accent);
  background: var(--accent-soft);
  border-left-color: var(--accent);
  font-weight: 700;
}

/* Article prose */
.content {
  min-width: 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 2.35rem 2.6rem;
}

.page-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--accent);
  margin-bottom: 0.9rem;
}

.page-eyebrow::before {
  content: '';
  display: inline-block;
  width: 24px;
  height: 1px;
  background: var(--accent);
}

.content h1,
.content h2,
.content h3,
.content h4 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  color: var(--text);
}

.content h1 {
  margin: 0 0 1.15rem;
  font-size: clamp(1.85rem, 3vw, 2.35rem);
  line-height: 1.15;
  letter-spacing: -0.045em;
  font-weight: 700;
}

.content h2 {
  margin: 2.25rem 0 0.85rem;
  padding-top: 1.35rem;
  border-top: 1px solid var(--border);
  font-size: 1.4rem;
  line-height: 1.25;
  letter-spacing: -0.035em;
  scroll-margin-top: 96px;
}

.content h3 {
  margin: 1.65rem 0 0.6rem;
  font-size: 1.08rem;
  line-height: 1.35;
  letter-spacing: -0.02em;
  scroll-margin-top: 96px;
}

.content h4 {
  margin: 1.25rem 0 0.45rem;
  font-size: 0.95rem;
  scroll-margin-top: 96px;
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
  margin: 0.8rem 0;
  font-size: 0.93rem;
  color: var(--body);
}

.content a {
  color: var(--accent);
  font-weight: 600;
  text-underline-offset: 3px;
}
.content a:hover {
  color: var(--warm);
}

.content ul,
.content ol {
  margin: 0.8rem 0;
  padding-left: 1.4rem;
  font-size: 0.92rem;
  color: var(--body);
}

.content li {
  margin: 0.4rem 0;
}

.content strong {
  color: var(--text);
}

.content code {
  font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.82em;
  background: var(--inline-code-bg);
  color: var(--inline-code-text);
  padding: 0.14rem 0.38rem;
  border-radius: 3px;
}

.content hr {
  border: none;
  border-top: 1px solid var(--border);
  margin: 1.9rem 0;
}

.content blockquote {
  margin: 1.15rem 0;
  padding: 0.85rem 1.1rem;
  border-left: 3px solid var(--accent);
  background: var(--tint);
  border-radius: 0 4px 4px 0;
}
.content blockquote p {
  margin: 0;
  color: var(--text);
}

.doc-figure {
  margin: 1.35rem 0 1.85rem;
  padding: 0.75rem;
  border-radius: 4px;
  border: 1px solid var(--tint-border);
  background: var(--tint);
}

.doc-figure img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 3px;
  border: 1px solid var(--border);
}

.doc-figure figcaption {
  margin-top: 0.65rem;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.72rem;
  letter-spacing: 0.03em;
  color: var(--text-muted);
  text-align: center;
}

/* Code blocks */
.code-block {
  margin: 1.1rem 0 1.35rem;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--code-border);
  background: var(--code-bg);
}

.code-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.48rem 0.9rem;
  background: var(--code-header);
  border-bottom: 1px solid var(--code-border);
}

.code-lang {
  font-family: 'JetBrains Mono', ui-monospace, Menlo, monospace;
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #a5b4fc;
}

.copy-btn {
  min-height: 26px;
  padding: 0.2rem 0.65rem;
  border-radius: 3px;
  border: 1px solid #475569;
  background: transparent;
  color: #f1f5f9;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.68rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.copy-btn:hover {
  background: #334155;
  border-color: #a5b4fc;
}

.code-block pre {
  margin: 0;
  padding: 1.05rem;
  overflow-x: auto;
  font-size: 0.81rem;
  line-height: 1.6;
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
  margin: 1.1rem 0 1.45rem;
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 4px;
}

.table-wrap table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}

.table-wrap th,
.table-wrap td {
  text-align: left;
  padding: 0.7rem 0.9rem;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}

.table-wrap th {
  background: var(--tint);
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-weight: 700;
  font-size: 0.69rem;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--accent);
}

.table-wrap td {
  color: var(--body);
}

.table-wrap tr:last-child td {
  border-bottom: none;
}

/* Quick links grid on Overview */
.section-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 0.9rem;
  margin: 1.65rem 0 2.15rem;
}

.section-card {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 1.15rem 1.2rem;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--bg);
  text-decoration: none;
  color: var(--text);
  transition: border-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
}
.section-card:hover {
  border-color: var(--accent);
  transform: translateY(-2px);
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.07);
}
.section-card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.64rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.section-card-meta span:first-child {
  color: var(--accent);
}
.section-card-title {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 0.98rem;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--text);
}
.section-card-desc {
  font-size: 0.79rem;
  color: var(--body);
  line-height: 1.55;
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
  gap: 0.25rem;
  padding: 0.9rem 1.05rem;
  border-radius: 4px;
  border: 1px solid var(--border);
  background: var(--bg);
  text-decoration: none;
  color: var(--text);
  transition: border-color 140ms ease, transform 140ms ease;
}
.pager-link:hover {
  border-color: var(--accent);
  transform: translateY(-1px);
}
.pager-link.next {
  text-align: right;
  grid-column: 2;
}
.pager-dir {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--warm);
}
.pager-title {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 0.94rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text);
}

/* Right TOC */
.toc {
  position: sticky;
  top: 96px;
  align-self: start;
  max-height: calc(100vh - 116px);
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
  padding: 0.32rem 0 0.32rem 0.85rem;
  font-size: 0.78rem;
  color: var(--text-muted);
  text-decoration: none;
}
.toc-item a:hover {
  color: var(--warm);
}
.toc-item.depth-3 a {
  padding-left: 1.4rem;
}
.toc-item.depth-4 a {
  padding-left: 1.95rem;
}

.docs-footer {
  margin-top: 2rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--border);
  font-size: 0.78rem;
  color: var(--text-muted);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

/* Site Footer (MicroPasts Linked Art Toolkit style) */
.site-footer {
  background: var(--footer-bg);
  color: var(--footer-text);
  margin-top: 2rem;
}

.site-footer-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 3rem 1.25rem 0;
}

.site-footer-top {
  display: grid;
  grid-template-columns: 1.4fr 1.5fr 1fr 1fr 1.2fr;
  gap: 2rem;
  padding-bottom: 2.75rem;
}

.site-footer-brand {
  color: #ffffff;
  align-self: start;
}

.site-footer-brand small {
  color: var(--footer-label);
}

.site-footer-lead,
.site-footer-col p {
  margin: 0;
  color: var(--footer-muted);
  font-size: 0.8rem;
  line-height: 1.8;
}

.site-footer-col {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.site-footer-col > span {
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.64rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--footer-label);
  margin-bottom: 0.35rem;
}

.site-footer-col a {
  color: var(--footer-text);
  text-decoration: none;
  font-size: 0.8rem;
}

.site-footer-col a:hover {
  color: #f0c77e;
}

.site-footer-bottom {
  border-top: 1px solid var(--footer-border);
  padding: 1.25rem 0 1.45rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  font-family: 'JetBrains Mono', ui-monospace, monospace;
  font-size: 0.64rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--footer-label);
}

.site-footer-bottom a {
  color: var(--footer-text);
  text-decoration: none;
}

.site-footer-bottom a:hover {
  color: #f0c77e;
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
    min-height: auto;
    padding: 0.65rem 0.9rem;
    gap: 0.55rem;
  }
  .topbar-left {
    width: 100%;
    justify-content: flex-start;
  }
  .topbar-right {
    width: 100%;
    gap: 0.45rem;
    padding-top: 0.55rem;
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
    padding: 0.35rem 0.65rem;
    font-size: 0.76rem;
  }
  .layout {
    grid-template-columns: 1fr;
    padding: 1.25rem 0.9rem 3rem;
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
    box-shadow: 0 20px 50px rgba(2, 6, 23, 0.25);
  }
  .content {
    padding: 1.45rem 1.2rem;
  }
  .pager {
    grid-template-columns: 1fr;
  }
  .pager-link.next {
    grid-column: 1;
    text-align: left;
  }
  .site-footer-top {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .site-footer-top {
    grid-template-columns: 1fr;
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

  var savedTheme = 'light';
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
                (p, idx) => `<a class="section-card" href="./${p.htmlFile}">`
                    + `<span class="section-card-meta"><span>GUIDE</span><span>${String(idx + 1).padStart(2, '0')} / ${String(pages.length - 1).padStart(2, '0')}</span></span>`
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
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#f8fafc" />
    <title>${escapeHtml(fullTitle)}</title>
    <meta name="description" content="${escapeHtml(page.summary || 'GLB Model Viewer documentation')}" />
    <link rel="stylesheet" href="./docs.css" />
    <script>
      (function () {
        try {
          var t = localStorage.getItem('glb-model-viewer:docs-theme');
          if (t === 'dark') document.documentElement.classList.add('dark');
        } catch (e) {}
      })();
    </script>
  </head>
  <body id="top">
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
          <img src="../logos/MP_SOCIALMEDIA.webp" alt="" width="38" height="38" class="brand-logo" />
          <span class="brand-title">
            <span>glb<span>viewer</span></span>
            <small>MICROPASTS DOCS</small>
          </span>
        </a>
        <span class="brand-badge"><i aria-hidden="true"></i>Documentation</span>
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
        <button id="docs-theme-toggle" type="button" class="btn" aria-pressed="false">Dark</button>
        <a class="btn" href="../configuration.html">Configurator</a>
        <a class="btn btn-primary" href="../index.html">Launch Live Demo →</a>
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

    <footer class="site-footer">
      <div class="site-footer-inner">
        <div class="site-footer-top">
          <a class="brand site-footer-brand" href="../index.html">
            <img src="../logos/MP_SOCIALMEDIA.webp" alt="" width="38" height="38" class="brand-logo" />
            <span class="brand-title">
              <span>micro<span>pasts</span></span>
              <small>GLB MODEL VIEWER</small>
            </span>
          </a>
          <p class="site-footer-lead">Open, browser-first 3D artifact inspection for museums, archaeology, and cultural heritage collections.</p>
          <div class="site-footer-col">
            <span>Explore</span>
            <a href="../index.html">Live 3D Playground</a>
            <a href="../configuration.html">Configurator</a>
            <a href="./index.html">Documentation</a>
          </div>
          <div class="site-footer-col">
            <span>Elsewhere</span>
            <a href="https://github.com/MicroPasts/glb-viewer" target="_blank" rel="noreferrer">GitHub ↗</a>
            <a href="https://www.npmjs.com/package/@micropasts/glb-model-viewer" target="_blank" rel="noreferrer">npm ↗</a>
            <a href="https://micropasts.org/" target="_blank" rel="noreferrer">MicroPasts ↗</a>
          </div>
          <div class="site-footer-col">
            <span>The Details</span>
            <p>Open source · MIT<br />React 18/19 &amp; Shadow DOM<br />Three.js · WebXR · W3C 3D</p>
          </div>
        </div>
        <div class="site-footer-bottom">
          <span>© MICROPASTS &nbsp; / &nbsp; MADE FOR OPEN CULTURAL HERITAGE</span>
          <a href="#top">BACK TO TOP ↑</a>
        </div>
      </div>
    </footer>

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
