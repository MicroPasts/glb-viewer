import {
    cpSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(root, 'documentation');
const examplesDir = join(root, 'examples');
const outputRoot = join(root, 'docs');
const outputDir = join(outputRoot, 'documentation');
const exampleOutputDir = join(outputRoot, 'examples');

const escapeHtml = (value) => value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const renderInline = (value) => escapeHtml(value)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
        const rewritten = href.endsWith('.md')
            ? `${href.slice(0, -3)}.html`
            : href.replace('../examples/shadow-dom', '../shadow-dom');
        return `<a href="${rewritten}">${label}</a>`;
    });

function splitTableRow(line) {
    const cells = [];
    let cell = '';
    let inCode = false;
    for (let index = 1; index < line.length - 1; index += 1) {
        const character = line[index];
        if (character === '\\' && line[index + 1] === '|') {
            cell += '|';
            index += 1;
            continue;
        }
        if (character === '`') inCode = !inCode;
        if (character === '|' && !inCode) {
            cells.push(cell.trim());
            cell = '';
        } else {
            cell += character;
        }
    }
    cells.push(cell.trim());
    return cells;
}

function renderMarkdown(markdown) {
    const lines = markdown.replaceAll('\r\n', '\n').split('\n');
    const html = [];
    let index = 0;
    let paragraph = [];
    let listType = null;

    const flushParagraph = () => {
        if (paragraph.length) {
            html.push(`<p>${renderInline(paragraph.join(' '))}</p>`);
            paragraph = [];
        }
    };
    const closeList = () => {
        if (listType) {
            html.push(`</${listType}>`);
            listType = null;
        }
    };

    while (index < lines.length) {
        const line = lines[index];
        if (!line.trim()) {
            flushParagraph();
            closeList();
            index += 1;
            continue;
        }
        if (line.startsWith('```')) {
            flushParagraph();
            closeList();
            const language = line.slice(3).trim();
            const code = [];
            index += 1;
            while (index < lines.length && !lines[index].startsWith('```')) {
                code.push(lines[index]);
                index += 1;
            }
            html.push(`<div class="code-block"><button type="button" class="copy-code" aria-label="Copy code sample">Copy</button><pre><code${language ? ` class="language-${escapeHtml(language)}"` : ''}>${escapeHtml(code.join('\n'))}</code></pre></div>`);
            index += 1;
            continue;
        }
        const heading = line.match(/^(#{1,6})\s+(.+)$/);
        if (heading) {
            flushParagraph();
            closeList();
            const level = heading[1].length;
            html.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
            index += 1;
            continue;
        }
        const list = line.match(/^\s*[-*]\s+(.+)$/);
        if (list) {
            flushParagraph();
            if (listType !== 'ul') {
                closeList();
                html.push('<ul>');
                listType = 'ul';
            }
            html.push(`<li>${renderInline(list[1])}</li>`);
            index += 1;
            continue;
        }
        if (line.startsWith('|')) {
            flushParagraph();
            closeList();
            const rows = [];
            while (index < lines.length && lines[index].startsWith('|')) {
                rows.push(splitTableRow(lines[index]));
                index += 1;
            }
            if (rows.length >= 2 && rows[1].every((cell) => /^:?-+:?$/.test(cell))) rows.splice(1, 1);
            const [head, ...body] = rows;
            html.push('<div class="table-scroll"><table>');
            if (head) html.push(`<thead><tr>${head.map((cell) => `<th>${renderInline(cell)}</th>`).join('')}</tr></thead>`);
            html.push(`<tbody>${body.map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
            continue;
        }
        paragraph.push(line.trim());
        index += 1;
    }
    flushParagraph();
    closeList();
    return html.join('\n');
}

function pageTemplate(title, content, activeFile) {
    const navigationOrder = [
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
    const links = navigationOrder
        .filter((file) => readFileSync(join(sourceDir, file), 'utf8'))
        .map((file) => {
            const label = file === 'index.md'
                ? 'Overview'
                : file.replace('.md', '').replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
            const htmlFile = `${file.slice(0, -3)}.html`;
            return `<a href="./${htmlFile}"${file === activeFile ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a>`;
        })
        .join('\n');
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} — GLB Model Viewer</title>
  <link rel="stylesheet" href="./documentation.css">
</head>
<body>
  <header><a class="brand" href="../index.html">GLB Model Viewer</a><a href="../index.html">Open demo ↗</a></header>
  <div class="layout">
    <nav aria-label="Documentation">${links}</nav>
    <main>${content}</main>
  </div>
  <script>
    document.querySelectorAll('.copy-code').forEach((button) => {
      button.addEventListener('click', async () => {
        const code = button.nextElementSibling?.textContent || '';
        try {
          await navigator.clipboard.writeText(code);
          button.textContent = 'Copied';
        } catch {
          button.textContent = 'Select to copy';
        }
        window.setTimeout(() => { button.textContent = 'Copy'; }, 1800);
      });
    });
  </script>
</body>
</html>
`;
}

mkdirSync(outputRoot, { recursive: true });
rmSync(outputDir, { recursive: true, force: true });
rmSync(exampleOutputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });
mkdirSync(exampleOutputDir, { recursive: true });
cpSync(join(examplesDir, 'react.jsx'), join(exampleOutputDir, 'react.jsx'));

for (const file of readdirSync(sourceDir).filter((name) => name.endsWith('.md')).sort()) {
    const markdown = readFileSync(join(sourceDir, file), 'utf8');
    const title = markdown.match(/^#\s+(.+)$/m)?.[1] || 'Documentation';
    const content = renderMarkdown(markdown);
    writeFileSync(join(outputDir, file.replace('.md', '.html')), pageTemplate(title, content, file));
}

const stylesheet = readFileSync(join(root, 'scripts', 'documentation.css'), 'utf8');
writeFileSync(join(outputDir, 'documentation.css'), stylesheet);

console.log(`Built ${readdirSync(outputDir).filter((file) => file.endsWith('.html')).length} documentation pages in ${outputDir}`);
