import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { readFile } from 'node:fs/promises';

const browserTarget = ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'];
const repositoryRoot = import.meta.dirname;

function documentationPlugin() {
    return {
        name: 'serve-generated-documentation',
        configureServer(server) {
            server.middlewares.use(async (request, response, next) => {
                const pathname = new URL(request.url || '/', 'http://localhost').pathname;
                if (!pathname.startsWith('/documentation/') || pathname.includes('..')) {
                    next();
                    return;
                }

                const relativePath = pathname.slice('/documentation/'.length) || 'index.html';
                const filePath = resolve(repositoryRoot, 'docs/documentation', relativePath);
                const documentationRoot = resolve(repositoryRoot, 'docs/documentation');
                if (!filePath.startsWith(`${documentationRoot}/`)) {
                    next();
                    return;
                }

                try {
                    const content = await readFile(filePath);
                    const contentType = filePath.endsWith('.css')
                        ? 'text/css; charset=utf-8'
                        : filePath.endsWith('.js')
                            ? 'application/javascript; charset=utf-8'
                            : filePath.endsWith('.json')
                                ? 'application/json; charset=utf-8'
                                : 'text/html; charset=utf-8';
                    response.statusCode = 200;
                    response.setHeader('Content-Type', contentType);
                    response.end(content);
                } catch (error) {
                    if (error.code === 'ENOENT') {
                        response.statusCode = 404;
                        response.end('Documentation not found. Run npm run build:docs.');
                        return;
                    }
                    next(error);
                }
            });
        },
    };
}

export default defineConfig(({ command, mode }) => {
    const sharedCss = {
        postcss: resolve(import.meta.dirname, 'postcss.config.js'),
    };

    if (command === 'serve') {
        return {
            root: resolve(import.meta.dirname, 'demo'),
            publicDir: resolve(import.meta.dirname, 'demo/public'),
            plugins: [react(), documentationPlugin()],
            css: sharedCss,
            server: {
                open: true,
            },
        };
    }

    if (mode === 'pages') {
        return {
            root: resolve(import.meta.dirname, 'demo'),
            publicDir: resolve(import.meta.dirname, 'demo/public'),
            base: './',
            plugins: [react()],
            css: sharedCss,
            build: {
                target: browserTarget,
                outDir: resolve(import.meta.dirname, 'docs'),
                emptyOutDir: true,
                rolldownOptions: {
                    input: {
                        index: resolve(import.meta.dirname, 'demo/index.html'),
                        embed: resolve(import.meta.dirname, 'demo/embed.html'),
                        'examples/configuration': resolve(import.meta.dirname, 'demo/configuration.html'),
                        'examples/react': resolve(import.meta.dirname, 'demo/react.html'),
                        'examples/bootstrap': resolve(import.meta.dirname, 'demo/bootstrap.html'),
                        'examples/shadow-dom': resolve(import.meta.dirname, 'demo/shadow-dom.html'),
                        'examples/shadow-dom-minimal': resolve(import.meta.dirname, 'demo/shadow-dom-minimal.html'),
                    },
                },
            },
        };
    }

    return {
        plugins: [react()],
        css: sharedCss,
        build: {
            target: browserTarget,
            lib: {
                entry: {
                    'glb-model-viewer': resolve(import.meta.dirname, 'src/index.js'),
                    'web-component': resolve(import.meta.dirname, 'src/web-component.js'),
                },
                fileName: (_, entryName) => `${entryName}.js`,
                formats: ['es'],
            },
            rolldownOptions: {
                external: [
                    'react',
                    'react-dom',
                    'react-dom/client',
                    'react/jsx-runtime',
                    'three',
                    /^three\/examples\/jsm\/.*/,
                    'three-mesh-bvh',
                ],
            },
            cssCodeSplit: false,
        },
    };
});