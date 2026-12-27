import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ModelViewer, { getRegisteredLocales } from '../src/index.js';
import './configuration.css';

const DEFAULT_OPTIONS = {
    showHeader: true, showBottomToolbar: true, showScaleBar: true,
    showReferenceObjects: true, showAnimationTimeline: true, showThemeToggle: true,
    showLocaleToggle: true,
    showTelemetry: true, showParadata: false, showControlsToggle: true, desktopRailControls: false,
    collapsibleTitleCard: false, initialTitleCardCollapsed: false,
    showFilmstrip: false, enableTextureFilters: true, enableMeasure: true,
    enableCalibrate: true, enableExport: true, enableFullscreen: true, enableAR: false,
    enableDeepLink: true, showAnnotations: true, showAnnotationTour: true,
    enableAnnotationCreate: false, enableAnnotationEdit: false, enableAnnotationDelete: false,
};

const OPTION_GROUPS = [
    ['Information', [
        ['showHeader', 'Title card'], ['showScaleBar', 'Physical scale bar'],
        ['showReferenceObjects', 'Reference objects'], ['showTelemetry', 'Telemetry'],
        ['showParadata', 'Paradata action'], ['showAnimationTimeline', 'Animation timeline'],
    ]],
    ['Viewport tools', [
        ['showBottomToolbar', 'Rendering toolbar'], ['enableTextureFilters', 'Texture filters'],
        ['enableMeasure', 'Measurement'], ['enableCalibrate', 'Calibration'],
        ['enableExport', 'Export and capture'], ['enableFullscreen', 'Fullscreen'],
        ['enableAR', 'Augmented reality (supported devices)'],
    ]],
    ['Navigation and appearance', [
        ['showControlsToggle', 'Hide/show all controls'], ['showThemeToggle', 'Light/dark theme'],
        ['showLocaleToggle', 'Language selector'], ['desktopRailControls', 'Compact rails on desktop'],
        ['collapsibleTitleCard', 'Collapsible title card'], ['initialTitleCardCollapsed', 'Start title card collapsed'],
        ['enableDeepLink', 'Shareable view links'], ['showFilmstrip', 'Model playlist'],
    ]],
    ['Annotations', [
        ['showAnnotations', 'Show annotation pins'], ['showAnnotationTour', 'Guided tour'],
        ['enableAnnotationCreate', 'Create'], ['enableAnnotationEdit', 'Edit'],
        ['enableAnnotationDelete', 'Delete'],
    ]],
];

const MODELS = [
    {
        id: 'hatshepsut', label: 'Hatshepsut (Scan)', modelUrl: './models/hatshepsut.glb',
        title: 'Head and Shoulders of a Sphinx of Hatshepsut',
        subtitle: 'Photogrammetry GLB scan', knownMaxDimensionMm: 520,
    },
    {
        id: 'aa', label: "Animated statue of A'a", modelUrl: './models/aa.glb',
        title: "Animated statue of A'a", subtitle: 'Animation timeline example',
        knownMaxDimensionMm: 1170,
    },
    {
        id: 'scarab', label: 'Scarab (Scan)', modelUrl: './models/scarab.glb',
        title: 'Scarab sculpture (EA74)', subtitle: 'Diorite • British Museum',
        knownMaxDimensionMm: 1535, paradataUrl: './data/scarab.json',
    },
];

function Playground() {
    const [options, setOptions] = useState(DEFAULT_OPTIONS);
    const [theme, setTheme] = useState('light');
    const [locale, setLocale] = useState('en');
    const locales = useMemo(() => getRegisteredLocales(), []);
    const [accent, setAccent] = useState('#f59e0b');
    const [initialBackground, setInitialBackground] = useState('#090d16');
    const [badge, setBadge] = useState('GLB');
    const [showLogo, setShowLogo] = useState(true);
    const [logoSrc, setLogoSrc] = useState('./logos/MP_SOCIALMEDIA.webp');
    const [logoAlt, setLogoAlt] = useState('MicroPasts');
    const [logoHref, setLogoHref] = useState('https://micropasts.org/');
    const [logoWidth, setLogoWidth] = useState(36);
    const [logoHeight, setLogoHeight] = useState(36);
    const [activeId, setActiveId] = useState(MODELS[0].id);
    const [paradata, setParadata] = useState(null);
    const current = MODELS.find((model) => model.id === activeId) || MODELS[0];

    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
    }, [theme]);

    useEffect(() => {
        const controller = new AbortController();
        setParadata(null);
        if (!current.paradataUrl || !options.showParadata) return () => controller.abort();
        fetch(current.paradataUrl, { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .then((data) => !controller.signal.aborted && setParadata(data))
            .catch((error) => {
                if (!controller.signal.aborted) console.error('Could not load paradata', error);
            });
        return () => controller.abort();
    }, [current.paradataUrl, options.showParadata]);

    const code = useMemo(() => {
        const playlistModels = MODELS.map(({ paradataUrl, ...model }) => model);
        const lines = [];
        if (options.showFilmstrip) {
            lines.push(`const models = ${JSON.stringify(playlistModels, null, 2)};`);
            lines.push('');
            lines.push('function PlaylistExample() {');
            lines.push(`  const [current, setCurrent] = React.useState(models.find((model) => model.id === '${current.id}'));`);
            lines.push('  return (');
        }
        const indent = options.showFilmstrip ? '    ' : '';
        lines.push(
            `${indent}<ModelViewer`,
            `${indent}  modelUrl={${options.showFilmstrip ? 'current.modelUrl' : `"${current.modelUrl}"`}}`,
            `${indent}  title={${options.showFilmstrip ? 'current.title' : `"${current.title}"`}}`,
            `${indent}  badge={${JSON.stringify(badge)}}`,
            `${indent}  knownMaxDimensionMm={${options.showFilmstrip ? 'current.knownMaxDimensionMm' : current.knownMaxDimensionMm}}`,
            `${indent}  initialTheme="${theme}"`,
            `${indent}  locale="${locale}"`,
            `${indent}  initialBackground="${initialBackground}"`,
            `${indent}  theme={{ accent: '${accent}' }}`,
        );
        if (showLogo) {
            lines.push(`${indent}  logo={{`);
            lines.push(`${indent}    src: '${logoSrc}',`);
            lines.push(`${indent}    alt: '${logoAlt.replaceAll("'", "\\'")}',`);
            if (logoHref) lines.push(`${indent}    href: '${logoHref}',`);
            lines.push(`${indent}    width: ${logoWidth},`);
            lines.push(`${indent}    height: ${logoHeight},`);
            lines.push(`${indent}  }}`);
        }
        Object.entries(options).forEach(([name, enabled]) => {
            if (name === 'showFilmstrip') return;
            const defaultValue = name === 'collapsibleTitleCard'
                ? Boolean(options.desktopRailControls || options.initialTitleCardCollapsed)
                : DEFAULT_OPTIONS[name];
            if (defaultValue !== enabled) {
                lines.push(`${indent}  ${name}={${enabled}}`);
            }
        });
        if (options.showFilmstrip) {
            lines.push(`${indent}  playlist={models}`);
            lines.push(`${indent}  showFilmstrip`);
            lines.push(`${indent}  onSelectModel={setCurrent}`);
        }
        lines.push(`${indent}/>`);
        if (options.showFilmstrip) {
            lines.push('  );');
            lines.push('}');
        }
        return lines.join('\n');
    }, [accent, badge, current, initialBackground, locale, logoAlt, logoHref, logoHeight, logoSrc, logoWidth, options, showLogo, theme]);

    return (
        <main className="config-page">
            <header className="config-topbar">
                <div className="config-topbar-left">
                    <a className="config-brand" href="./index.html">
                        <img src="./logos/MP_SOCIALMEDIA.webp" alt="" width={38} height={38} className="config-brand-logo" />
                        <span className="config-brand-title">
                            <span>glb<span>viewer</span></span>
                            <small>MICROPASTS</small>
                        </span>
                    </a>
                    <span className="config-brand-badge"><i aria-hidden="true" />Configurator</span>
                </div>
                <nav className="config-nav" aria-label="Example navigation">
                    <a className="config-nav-btn" href="./index.html">Playground</a>
                    <a className="config-nav-btn" href="./bootstrap.html">Bootstrap 5</a>
                    <a className="config-nav-btn" href="./shadow-dom.html">Shadow DOM</a>
                    <a className="config-nav-btn config-nav-btn-primary" href="./documentation/index.html">Documentation</a>
                </nav>
            </header>

            <header className="config-header">
                <div>
                    <p className="config-eyebrow">Interactive example</p>
                    <h1>Configuration playground</h1>
                    <p>Toggle controls to explore which capabilities can be included for a collection workflow.</p>
                </div>
                <div className="config-models" role="group" aria-label="Sample model">
                    {MODELS.map((model) => (
                        <button type="button" key={model.id} aria-pressed={activeId === model.id}
                            onClick={() => setActiveId(model.id)}>{model.label}</button>
                    ))}
                </div>
            </header>

            <div className="config-layout">
                <aside className="config-options" aria-label="Viewer configuration">
                    <div className="config-appearance">
                        <label>Theme
                            <select value={theme} onChange={(event) => setTheme(event.target.value)}>
                                <option value="dark">Dark</option><option value="light">Light</option>
                            </select>
                        </label>
                        <label>Language
                            <select value={locale} onChange={(event) => setLocale(event.target.value)}>
                                {locales.map((item) => (
                                    <option key={item.code} value={item.code}>
                                        {item.nativeLabel} ({item.code.toUpperCase()})
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label>Accent
                            <input type="color" value={accent} onChange={(event) => setAccent(event.target.value)} />
                        </label>
                        <label>Background
                            <input type="color" value={initialBackground}
                                onChange={(event) => setInitialBackground(event.target.value)} />
                        </label>
                    </div>
                    <div className="config-appearance">
                        <label>Badge
                            <input type="text" value={badge}
                                onChange={(event) => setBadge(event.target.value)} />
                        </label>
                    </div>
                    <fieldset className="config-branding">
                        <legend>Branding</legend>
                        <label className="config-check">
                            <input type="checkbox" checked={showLogo}
                                onChange={(event) => setShowLogo(event.target.checked)} />
                            <span>Show logo</span>
                        </label>
                        <label>Image URL
                            <input type="text" value={logoSrc} disabled={!showLogo}
                                onChange={(event) => setLogoSrc(event.target.value)} />
                        </label>
                        <label>Alt text
                            <input type="text" value={logoAlt} disabled={!showLogo}
                                onChange={(event) => setLogoAlt(event.target.value)} />
                        </label>
                        <label>Link URL
                            <input type="url" value={logoHref} disabled={!showLogo}
                                onChange={(event) => setLogoHref(event.target.value)} />
                        </label>
                        <label>Width
                            <input type="range" min="20" max="72" step="2" value={logoWidth}
                                disabled={!showLogo}
                                onChange={(event) => setLogoWidth(Number(event.target.value))} />
                            <output>{logoWidth}px</output>
                        </label>
                        <label>Height
                            <input type="range" min="20" max="72" step="2" value={logoHeight}
                                disabled={!showLogo}
                                onChange={(event) => setLogoHeight(Number(event.target.value))} />
                            <output>{logoHeight}px</output>
                        </label>
                    </fieldset>
                    {OPTION_GROUPS.map(([title, entries]) => (
                        <fieldset key={title}>
                            <legend>{title}</legend>
                            {entries.map(([name, label]) => (
                                <label className="config-check" key={name}>
                                    <input type="checkbox" checked={options[name]}
                                        onChange={(event) => {
                                            const checked = event.target.checked;
                                            setOptions((value) => ({
                                                ...value,
                                                [name]: checked,
                                                ...(name === 'desktopRailControls' ? { collapsibleTitleCard: checked } : {}),
                                                ...(name === 'initialTitleCardCollapsed' && checked ? { collapsibleTitleCard: true } : {}),
                                                ...(name === 'collapsibleTitleCard' && !checked ? { initialTitleCardCollapsed: false } : {}),
                                            }));
                                        }} />
                                    <span>{label}</span>
                                </label>
                            ))}
                        </fieldset>
                    ))}
                    <button type="button" className="config-reset" onClick={() => {
                        setOptions(DEFAULT_OPTIONS); setTheme('light'); setLocale('en'); setAccent('#f59e0b');
                        setInitialBackground('#090d16');
                        setBadge('GLB');
                        setShowLogo(true); setLogoSrc('./logos/MP_SOCIALMEDIA.webp');
                        setLogoAlt('MicroPasts'); setLogoHref('https://micropasts.org/');
                        setLogoWidth(36); setLogoHeight(36);
                    }}>Reset configuration</button>
                </aside>

                <section className="config-output" aria-labelledby="viewer-preview-title">
                    <h2 id="viewer-preview-title">Live viewer</h2>
                    <div className="config-viewer">
                        <ModelViewer {...current} {...options} initialTheme={theme} locale={locale}
                            onLocaleChange={setLocale} badge={badge}
                            initialBackground={initialBackground}
                            theme={{ accent }} playlist={MODELS} paradata={paradata}
                            logo={showLogo ? {
                                src: logoSrc,
                                alt: logoAlt,
                                href: logoHref || undefined,
                                width: logoWidth,
                                height: logoHeight,
                            } : null}
                            onSelectModel={(model) => setActiveId(model.id)} />
                    </div>
                    <div className="config-code">
                        <div>
                            <h2>React configuration</h2>
                            <button type="button" onClick={async (event) => {
                                const button = event.currentTarget;
                                await navigator.clipboard.writeText(code);
                                button.textContent = 'Copied';
                                window.setTimeout(() => { button.textContent = 'Copy'; }, 1500);
                            }}>Copy</button>
                        </div>
                        <pre><code>{code}</code></pre>
                    </div>
                </section>
            </div>
        </main>
    );
}

createRoot(document.querySelector('#root')).render(
    <React.StrictMode><Playground /></React.StrictMode>
);
