import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('three', async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        WebGLRenderer: class {
            constructor({ canvas } = {}) {
                this.domElement = canvas || document.createElement('canvas');
            }
            shadowMap = {};
            extensions = { has: () => false };
            capabilities = { maxTextureSize: 8192 };
            xr = { enabled: false, setReferenceSpaceType: vi.fn() };
            setPixelRatio = vi.fn();
            setSize = vi.fn();
            setAnimationLoop = vi.fn();
            render = vi.fn();
            dispose = vi.fn();
            forceContextLoss = vi.fn();
        },
        PMREMGenerator: class {
            fromScene() { return { texture: new actual.Texture(), dispose: vi.fn() }; }
            dispose() {}
        },
        Clock: class { getDelta() { return 0; } },
    };
});

vi.mock('three/examples/jsm/controls/OrbitControls.js', async () => {
    const { Vector3 } = await import('three');
    return {
        OrbitControls: class {
            target = new Vector3();
            update = vi.fn();
            dispose = vi.fn();
        },
    };
});

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
    GLTFLoader: class {
        setDRACOLoader() { return this; }
        setKTX2Loader() { return this; }
        load() {}
    },
}));

import {
    BUILTIN_VIEWER_LOCALES,
    VIEWER_LOCALE_STORAGE_KEY,
    ViewerI18nProvider,
    detectBrowserLocale,
    formatMessage,
    getLocaleDirection,
    getLocaleInfo,
    getRegisteredLocales,
    normalizeLocaleCode,
    registerLocale,
    resolveMessages,
    TopBar,
    BottomToolbar,
    TelemetryDrawer,
    ParadataDrawer,
} from '../src/index.js';
import { en } from '../src/i18n/locales/en.js';
import { fr } from '../src/i18n/locales/fr.js';
import { de } from '../src/i18n/locales/de.js';
import { es } from '../src/i18n/locales/es.js';
import { it as itLocale } from '../src/i18n/locales/it.js';
import { cy } from '../src/i18n/locales/cy.js';
import { ar } from '../src/i18n/locales/ar.js';
import { nl } from '../src/i18n/locales/nl.js';
import { pt } from '../src/i18n/locales/pt.js';
import { el } from '../src/i18n/locales/el.js';
import { ja } from '../src/i18n/locales/ja.js';
import {
    attributesToViewerProps,
    defineGlbModelViewer,
    GlbModelViewerElement,
} from '../src/web-component.js';

const ALL_DICTIONARIES = {
    en,
    fr,
    de,
    es,
    it: itLocale,
    cy,
    ar,
    nl,
    pt,
    el,
    ja,
};

function extractPlaceholders(str) {
    return Array.from(String(str).matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort();
}

beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {},
    });
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});

afterEach(() => {
    cleanup();
    window.localStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('i18n core utilities and 11 built-in locales', () => {
    it('registers all 11 built-in locales matching chrono-manifest', () => {
        expect(BUILTIN_VIEWER_LOCALES).toEqual(['en', 'fr', 'de', 'es', 'it', 'cy', 'ar', 'nl', 'pt', 'el', 'ja']);
        const registeredCodes = getRegisteredLocales().map((l) => l.code);
        for (const code of BUILTIN_VIEWER_LOCALES) {
            expect(registeredCodes).toContain(code);
        }
    });

    it('provides complete translations and matching placeholders for all 11 languages', () => {
        const enKeys = Object.keys(en).sort();
        expect(enKeys.length).toBeGreaterThan(150);

        for (const [code, dict] of Object.entries(ALL_DICTIONARIES)) {
            const keys = Object.keys(dict).sort();
            expect(keys, `Missing or extra keys in locale "${code}"`).toEqual(enKeys);

            for (const key of enKeys) {
                expect(dict[key], `Empty translation for ${code}.${key}`).toBeTruthy();
                expect(
                    extractPlaceholders(dict[key]),
                    `Placeholder mismatch for ${code}.${key}`,
                ).toEqual(extractPlaceholders(en[key]));
            }
        }
    });

    it('normalizes BCP-47 tags and sets RTL direction for Arabic', () => {
        expect(normalizeLocaleCode('fr-CA')).toBe('fr');
        expect(normalizeLocaleCode('cy_GB')).toBe('cy');
        expect(normalizeLocaleCode('AR-eg')).toBe('ar');
        expect(normalizeLocaleCode('el-GR')).toBe('el');
        expect(normalizeLocaleCode('ja-JP')).toBe('ja');
        expect(normalizeLocaleCode('xx-YY')).toBeNull();

        expect(getLocaleDirection('ar')).toBe('rtl');
        expect(getLocaleDirection('en')).toBe('ltr');
        expect(getLocaleDirection('cy')).toBe('ltr');
        expect(getLocaleInfo('ar').nativeLabel).toBe('العربية');
        expect(getLocaleInfo('cy').nativeLabel).toBe('Cymraeg');
        expect(getLocaleInfo('ja').nativeLabel).toBe('日本語');
    });

    it('supports custom locale registration and per-instance message overrides', () => {
        registerLocale(
            'xx',
            { 'topbar.export': 'エクスポート' },
            { label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' },
        );
        expect(normalizeLocaleCode('xx-JP')).toBe('xx');
        const resolved = resolveMessages('xx', { 'topbar.measure': 'カスタム計測' });
        expect(resolved['topbar.export']).toBe('エクスポート');
        expect(resolved['topbar.measure']).toBe('カスタム計測');
        // Fallback to English for omitted keys
        expect(resolved['topbar.calibrate']).toBe(en['topbar.calibrate']);
    });

    it('formats placeholders and preserves unknown placeholders', () => {
        expect(formatMessage('Calibrated to {mm} mm', { mm: 42 })).toBe('Calibrated to 42 mm');
        expect(formatMessage('Hello {name} {missing}', { name: 'Ada' })).toBe('Hello Ada {missing}');
    });

    it('detects saved locale from localStorage', () => {
        window.localStorage.setItem(VIEWER_LOCALE_STORAGE_KEY, 'de');
        expect(detectBrowserLocale()).toBe('de');
    });
});

describe('i18n HUD component rendering', () => {
    it('renders TopBar in French and triggers onLocaleChange via the language selector', async () => {
        const onLocaleChange = vi.fn();
        render(
            <ViewerI18nProvider locale="fr" onLocaleChange={onLocaleChange}>
                <TopBar
                    title="Scarabée"
                    isUnscaled={false}
                    scaleSource="metadata"
                    calibrationMode={false}
                    measureMode={false}
                    annotationMode={false}
                    inspectOpen={false}
                    downloadMenuOpen={false}
                    setDownloadMenuOpen={() => {}}
                    loading={false}
                    error={null}
                    exporting={false}
                    recordingVideo={false}
                    isFullscreen={false}
                    theme="dark"
                    showLocaleToggle
                    onToggleTheme={() => {}}
                    onToggleCalibrate={() => {}}
                    onToggleMeasure={() => {}}
                    onToggleAnnotate={() => {}}
                    onCopyShareLink={() => {}}
                    onDownloadOriginal={() => {}}
                    onExportMesh={() => {}}
                    onScreenshot={() => {}}
                    onRecordTurntable={() => {}}
                    onToggleInspect={() => {}}
                    onToggleFullscreen={() => {}}
                />
            </ViewerI18nProvider>,
        );

        expect(screen.getByRole('button', { name: fr['topbar.measureAria'] })).toBeTruthy();
        expect(screen.getByText(fr['topbar.export'])).toBeTruthy();

        const select = screen.getByRole('combobox', { name: fr['topbar.selectLanguage'] });
        expect(select.value).toBe('fr');
        const optionLabels = Array.from(select.querySelectorAll('option')).map((opt) => opt.textContent);
        expect(optionLabels.slice(0, 10)).toEqual(['EN', 'FR', 'DE', 'ES', 'IT', 'CY', 'AR', 'NL', 'PT', 'EL']);

        await userEvent.selectOptions(select, 'cy');
        expect(onLocaleChange).toHaveBeenCalledWith('cy');
    });

    it('renders BottomToolbar, TelemetryDrawer, and ParadataDrawer in Arabic and Welsh', () => {
        const { rerender } = render(
            <ViewerI18nProvider locale="ar">
                <BottomToolbar
                    shadingMode="pbr"
                    setShadingMode={() => {}}
                    wireframe={false}
                    setWireframe={() => {}}
                    clipEnabled={false}
                    setClipEnabled={() => {}}
                    showGrid={false}
                    setShowGrid={() => {}}
                    showBBox={false}
                    setShowBBox={() => {}}
                    autoRotate={false}
                    setAutoRotate={() => {}}
                    projectionMode="perspective"
                    switchProjection={() => {}}
                    setCameraView={() => {}}
                    lightAngle={45}
                    setLightAngle={() => {}}
                    exposure={1}
                    setExposure={() => {}}
                    envIntensity={0.8}
                    setEnvIntensity={() => {}}
                    bgColor="#090d16"
                    setBgColor={() => {}}
                />
                <TelemetryDrawer
                    isOpen
                    onClose={() => {}}
                    formattedDims="10 × 10 × 10 mm"
                    isUnscaled={false}
                    scaleSource="metadata"
                    stats={{ triangles: 100, vertices: 50, meshes: 1 }}
                    measurements={[]}
                    onClearMeasurements={() => {}}
                    formatDistanceFn={() => '10 mm'}
                />
                <ParadataDrawer
                    isOpen
                    onClose={() => {}}
                    paradata={{ recordId: 'REC-1', assessment: [{ label: 'Verified', value: true }] }}
                />
            </ViewerI18nProvider>,
        );

        expect(screen.getByRole('navigation', { name: ar['toolbar.navAria'] })).toBeTruthy();
        expect(screen.getByText(ar['telemetry.heading'])).toBeTruthy();
        expect(screen.getByText(ar['paradata.yes'])).toBeTruthy();

        rerender(
            <ViewerI18nProvider locale="cy">
                <TelemetryDrawer
                    isOpen
                    onClose={() => {}}
                    formattedDims="10 × 10 × 10 mm"
                    isUnscaled={false}
                    scaleSource="metadata"
                    stats={{ triangles: 100, vertices: 50, meshes: 1 }}
                    measurements={[]}
                    onClearMeasurements={() => {}}
                    formatDistanceFn={() => '10 mm'}
                />
            </ViewerI18nProvider>,
        );

        expect(screen.getByText(cy['telemetry.heading'])).toBeTruthy();
    });
});

describe('web component locale interoperability for chrono-manifest', () => {
    it('parses locale, initial-locale, show-locale-toggle, and JSON messages attributes', () => {
        const el = document.createElement('div');
        el.setAttribute('model-url', '/artifact.glb');
        el.setAttribute('locale', 'fr');
        el.setAttribute('initial-locale', 'de');
        el.setAttribute('show-locale-toggle', 'false');
        el.setAttribute('messages', JSON.stringify({ 'topbar.export': 'Télécharger' }));

        const props = attributesToViewerProps(el);
        expect(props.locale).toBe('fr');
        expect(props.initialLocale).toBe('de');
        expect(props.showLocaleToggle).toBe(false);
        expect(props.messages).toEqual({ 'topbar.export': 'Télécharger' });
    });

    it('exposes observed locale attributes and el.locale property on GlbModelViewerElement', () => {
        defineGlbModelViewer();
        expect(GlbModelViewerElement.observedAttributes).toContain('locale');
        expect(GlbModelViewerElement.observedAttributes).toContain('initial-locale');
        expect(GlbModelViewerElement.observedAttributes).toContain('show-locale-toggle');
        expect(GlbModelViewerElement.observedAttributes).toContain('messages');

        const el = document.createElement('glb-model-viewer');
        el.locale = 'ar';
        expect(el.locale).toBe('ar');
        expect(el.props.locale).toBe('ar');

        el.messages = { 'topbar.export': 'Custom Export' };
        expect(el.messages).toEqual({ 'topbar.export': 'Custom Export' });
    });

    it('re-renders shadow DOM with dir=rtl when locale changes and dispatches viewer-locale-change', async () => {
        defineGlbModelViewer();
        const el = document.createElement('glb-model-viewer');
        el.setAttribute('model-url', '/artifact.glb');
        el.setAttribute('locale', 'fr');
        el.setAttribute('show-locale-toggle', 'true');

        const events = [];
        el.addEventListener('viewer-locale-change', (e) => events.push(e.detail));
        document.body.appendChild(el);

        try {
            await waitFor(() => {
                const root = el.shadowRoot?.querySelector('[data-viewer-locale]');
                expect(root?.getAttribute('data-viewer-locale')).toBe('fr');
                expect(root?.getAttribute('dir')).toBe('ltr');
            });

            // Host (e.g. chrono-manifest) switches locale to Arabic via property
            el.locale = 'ar';
            await waitFor(() => {
                const root = el.shadowRoot?.querySelector('[data-viewer-locale]');
                expect(root?.getAttribute('data-viewer-locale')).toBe('ar');
                expect(root?.getAttribute('dir')).toBe('rtl');
                expect(root?.getAttribute('lang')).toBe('ar');
            });

            // User switches locale inside the viewer's language selector -> emits viewer-locale-change
            const select = el.shadowRoot?.querySelector('select[aria-label]');
            expect(select).toBeTruthy();
            fireEvent.change(select, { target: { value: 'es' } });

            await waitFor(() => {
                expect(events).toContain('es');
            });
        } finally {
            el.remove();
        }
    });
});
