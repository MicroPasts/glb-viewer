import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { buildDocsSite, renderMarkdownToHtml } from '../scripts/build-docs.js';

test('renderMarkdownToHtml produces heading anchors, code headers, and responsive tables', () => {
    const md = [
        '# Sample Guide',
        '',
        'Intro paragraph with `inline` code and [a guide](./configuration.md).',
        '',
        '## Getting Started',
        '',
        '```jsx',
        '<ModelViewer modelUrl="/a.glb" locale="fr" />',
        '```',
        '',
        '| Prop | Default |',
        '| --- | --- |',
        '| `locale` | `undefined` |',
    ].join('\n');

    const result = renderMarkdownToHtml(md);
    assert.equal(result.title, 'Sample Guide');
    assert.equal(result.headings.length, 1);
    assert.equal(result.headings[0].id, 'getting-started');
    assert.match(result.html, /<a href="\.\/configuration\.html">a guide<\/a>/);
    assert.match(result.html, /<span class="code-lang">jsx<\/span>/);
    assert.match(result.html, /data-copy-code/);
    assert.match(result.html, /<div class="table-wrap" tabindex="0"><table>/);
    assert.match(result.html, /<th scope="col">Prop<\/th>/);
});

test('buildDocsSite generates multi-page docs, search index, CSS, JS, and pagination', () => {
    const tempOut = mkdtempSync(join(tmpdir(), 'gmv-docs-test-'));
    try {
        const result = buildDocsSite({
            outputRoot: tempOut,
            outputDir: join(tempOut, 'documentation'),
            exampleOutputDir: join(tempOut, 'examples'),
        });

        assert.ok(result.pageCount >= 11);
        assert.ok(result.searchEntries > 20);
        assert.ok(existsSync(join(tempOut, 'documentation', 'index.html')));
        assert.ok(existsSync(join(tempOut, 'documentation', 'internationalisation.html')));
        assert.ok(existsSync(join(tempOut, 'documentation', 'docs.css')));
        assert.ok(existsSync(join(tempOut, 'documentation', 'docs.js')));
        assert.ok(existsSync(join(tempOut, 'documentation', 'search-index.json')));

        const indexHtml = readFileSync(join(tempOut, 'documentation', 'index.html'), 'utf8');
        assert.match(indexHtml, /id="docs-search-input"/);
        assert.match(indexHtml, /id="docs-theme-toggle"/);
        assert.match(indexHtml, /class="section-cards"/);
        assert.match(indexHtml, /Bootstrap 5 Integration/);

        const i18nHtml = readFileSync(join(tempOut, 'documentation', 'internationalisation.html'), 'utf8');
        assert.match(i18nHtml, /class="toc"/);
        assert.match(i18nHtml, /class="pager"/);

        const searchIndex = JSON.parse(readFileSync(join(tempOut, 'documentation', 'search-index.json'), 'utf8'));
        assert.ok(searchIndex.some((entry) => entry.href.includes('internationalisation.html')));
    } finally {
        rmSync(tempOut, { recursive: true, force: true });
    }
});
