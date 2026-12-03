import type { ModelViewerProps } from './index.js';

export class GlbModelViewerElement extends HTMLElement {
    props: ModelViewerProps;
    styles: string;
}

export function defineGlbModelViewer(): void;
