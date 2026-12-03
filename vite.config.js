import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

const browserTarget = ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'];

export default defineConfig(({ command, mode }) => {
    const sharedCss = {
        postcss: resolve(import.meta.dirname, 'postcss.config.js'),
    };

    if (command === 'serve') {
        return {
            root: resolve(import.meta.dirname, 'demo'),
            publicDir: resolve(import.meta.dirname, 'demo/public'),
            plugins: [react()],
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
                        'examples/configuration': resolve(import.meta.dirname, 'demo/configuration.html'),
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