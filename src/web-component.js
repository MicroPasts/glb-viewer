import React from 'react';
import { createRoot } from 'react-dom/client';
import ModelViewer from './components/ModelViewer/index.jsx';
import styles from './style.css?inline';
export {
    BUILTIN_VIEWER_LOCALES,
    VIEWER_LOCALE_STORAGE_KEY,
    registerLocale,
    getRegisteredLocales,
    normalizeLocaleCode,
    detectBrowserLocale,
    getLocaleInfo,
    getLocaleDirection,
} from './i18n/index.js';

const HTMLElementBase = globalThis.HTMLElement || class {};

const BOOLEAN_ATTRIBUTES = [
    'show-header', 'show-bottom-toolbar', 'show-scale-bar', 'show-reference-objects',
    'show-animation-timeline', 'show-theme-toggle', 'show-locale-toggle', 'show-telemetry', 'show-paradata',
    'show-controls-toggle', 'enable-texture-filters', 'enable-measure', 'enable-calibrate',
    'enable-export', 'enable-fullscreen', 'enable-ar', 'enable-deep-link', 'show-annotations',
    'show-annotation-tour', 'enable-annotation-create', 'enable-annotation-edit',
    'enable-annotation-delete', 'show-filmstrip', 'desktop-rail-controls',
    'collapsible-title-card', 'initial-title-card-collapsed', 'title-card-collapsed',
];

const STRING_ATTRIBUTES = {
    'model-url': 'modelUrl',
    title: 'title',
    subtitle: 'subtitle',
    badge: 'badge',
    'logo-src': null,
    'logo-alt': null,
    'logo-href': null,
    'file-name': 'fileName',
    'file-size': 'fileSize',
    'back-url': 'backUrl',
    'initial-background': 'initialBackground',
    'initial-theme': 'initialTheme',
    'initial-locale': 'initialLocale',
    locale: 'locale',
    'draco-decoder-path': 'dracoDecoderPath',
    'ktx2-transcoder-path': 'ktx2TranscoderPath',
    'vertex-color-mode': 'vertexColorMode',
};

const camelCase = (value) => value.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

const booleanAttributeValue = (element, name) => {
    if (!element.hasAttribute(name)) return undefined;
    return element.getAttribute(name)?.toLowerCase() !== 'false';
};

export function attributesToViewerProps(element) {
    const props = {};
    Object.entries(STRING_ATTRIBUTES).forEach(([attribute, prop]) => {
        if (prop && element.hasAttribute(attribute)) props[prop] = element.getAttribute(attribute);
    });
    if (element.hasAttribute('logo-src')) {
        props.logo = {
            src: element.getAttribute('logo-src'),
            ...(element.hasAttribute('logo-alt') && { alt: element.getAttribute('logo-alt') }),
            ...(element.hasAttribute('logo-href') && { href: element.getAttribute('logo-href') }),
        };
    }
    BOOLEAN_ATTRIBUTES.forEach((attribute) => {
        const value = booleanAttributeValue(element, attribute);
        if (value !== undefined) {
            props[attribute === 'enable-ar' ? 'enableAR' : camelCase(attribute)] = value;
        }
    });
    if (element.hasAttribute('known-max-dimension-mm')) {
        const value = Number(element.getAttribute('known-max-dimension-mm'));
        if (Number.isFinite(value)) props.knownMaxDimensionMm = value;
    }
    if (element.hasAttribute('default-unit-scale')) {
        const value = Number(element.getAttribute('default-unit-scale'));
        if (Number.isFinite(value)) props.defaultUnitScale = value;
    }
    if (element.hasAttribute('vertex-color-ramp')) {
        const raw = (element.getAttribute('vertex-color-ramp') || '').trim();
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    props.vertexColorRamp = parsed.map((stop) => String(stop));
                }
            } catch {
                const stops = raw.split(',').map((stop) => stop.trim()).filter(Boolean);
                if (stops.length > 0) props.vertexColorRamp = stops;
            }
        }
    }
    if (element.hasAttribute('messages')) {
        try {
            const parsed = JSON.parse(element.getAttribute('messages') || '');
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
                props.messages = parsed;
            }
        } catch {
            // Ignore malformed JSON in messages attribute
        }
    }
    return props;
}

export class GlbModelViewerElement extends HTMLElementBase {
    static get observedAttributes() {
        return [...Object.keys(STRING_ATTRIBUTES), ...BOOLEAN_ATTRIBUTES,
            'known-max-dimension-mm', 'default-unit-scale', 'vertex-color-ramp', 'messages'];
    }

    constructor() {
        super();
        this.viewerProps = {};
        this.customCss = '';
        this.shadow = this.attachShadow({ mode: 'open' });
        this.baseStyleElement = document.createElement('style');
        this.baseStyleElement.textContent = `${styles}\n:host{display:block;width:100%;height:100%;}`;
        this.customStyleElement = document.createElement('style');
        this.mountElement = document.createElement('div');
        this.mountElement.setAttribute('part', 'container');
        this.mountElement.style.cssText = 'width:100%;height:100%;';
        this.shadow.append(this.baseStyleElement, this.customStyleElement, this.mountElement);
        this.reactRoot = null;
    }

    connectedCallback() {
        this.reactRoot ||= createRoot(this.mountElement);
        this.renderViewer();
    }

    disconnectedCallback() {
        this.reactRoot?.unmount();
        this.reactRoot = null;
    }

    attributeChangedCallback() {
        if (this.isConnected) this.renderViewer();
    }

    set props(value) {
        this.viewerProps = value && typeof value === 'object' ? { ...value } : {};
        if (this.isConnected) this.renderViewer();
    }

    get props() {
        return { ...this.viewerProps };
    }

    set styles(value) {
        this.customCss = String(value || '');
        this.customStyleElement.textContent = this.customCss;
    }

    get styles() {
        return this.customCss;
    }

    set locale(value) {
        this.viewerProps = { ...this.viewerProps, locale: value };
        if (this.isConnected) this.renderViewer();
    }

    get locale() {
        return this.viewerProps.locale ?? this.getAttribute('locale') ?? undefined;
    }

    set messages(value) {
        this.viewerProps = { ...this.viewerProps, messages: value };
        if (this.isConnected) this.renderViewer();
    }

    get messages() {
        return this.viewerProps.messages;
    }

    renderViewer() {
        if (!this.reactRoot) return;
        const attributeProps = attributesToViewerProps(this);
        const mergedMessages = attributeProps.messages || this.viewerProps.messages
            ? { ...(attributeProps.messages ?? {}), ...(this.viewerProps.messages ?? {}) }
            : undefined;
        const props = {
            ...attributeProps,
            ...this.viewerProps,
            ...(mergedMessages ? { messages: mergedMessages } : {}),
            onLoad: (stats) => {
                this.dispatchEvent(new CustomEvent('viewer-load', { detail: stats, bubbles: true, composed: true }));
                this.viewerProps.onLoad?.(stats);
            },
            onError: (error) => {
                this.dispatchEvent(new CustomEvent('viewer-error', { detail: error, bubbles: true, composed: true }));
                this.viewerProps.onError?.(error);
            },
            onCalibrate: (result) => {
                this.dispatchEvent(new CustomEvent('viewer-calibrate', { detail: result, bubbles: true, composed: true }));
                this.viewerProps.onCalibrate?.(result);
            },
            onSelectModel: (model) => {
                this.dispatchEvent(new CustomEvent('viewer-select-model', {
                    detail: model, bubbles: true, composed: true,
                }));
                this.viewerProps.onSelectModel?.(model);
            },
            onLocaleChange: (nextLocale) => {
                this.dispatchEvent(new CustomEvent('viewer-locale-change', {
                    detail: nextLocale, bubbles: true, composed: true,
                }));
                this.viewerProps.onLocaleChange?.(nextLocale);
            },
            onTitleCardCollapsedChange: (collapsed) => {
                this.dispatchEvent(new CustomEvent('viewer-title-card-change', {
                    detail: collapsed, bubbles: true, composed: true,
                }));
                this.viewerProps.onTitleCardCollapsedChange?.(collapsed);
            },
        };
        this.reactRoot.render(props.modelUrl ? React.createElement(ModelViewer, props) : null);
    }
}

export function defineGlbModelViewer() {
    if (typeof customElements !== 'undefined' && !customElements.get('glb-model-viewer')) {
        customElements.define('glb-model-viewer', GlbModelViewerElement);
    }
}

defineGlbModelViewer();
