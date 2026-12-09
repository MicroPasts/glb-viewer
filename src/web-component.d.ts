import type {
    BuiltinViewerLocale,
    ModelViewerProps,
    ViewerDirection,
    ViewerLocale,
    ViewerLocaleInfo,
    ViewerMessages,
} from './index.js';

export class GlbModelViewerElement extends HTMLElement {
    props: ModelViewerProps;
    styles: string;
    locale?: ViewerLocale;
    messages?: Partial<ViewerMessages>;
}

export function defineGlbModelViewer(): void;

export declare const BUILTIN_VIEWER_LOCALES: readonly BuiltinViewerLocale[];
export declare const VIEWER_LOCALE_STORAGE_KEY: string;
export declare function registerLocale(
    code: string,
    messages?: Partial<ViewerMessages>,
    options?: { label?: string; nativeLabel?: string; dir?: ViewerDirection },
): void;
export declare function getRegisteredLocales(): ViewerLocaleInfo[];
export declare function normalizeLocaleCode(raw?: string | null): string | null;
export declare function detectBrowserLocale(): ViewerLocale;
export declare function getLocaleInfo(locale: ViewerLocale): ViewerLocaleInfo;
export declare function getLocaleDirection(locale: ViewerLocale): ViewerDirection;
