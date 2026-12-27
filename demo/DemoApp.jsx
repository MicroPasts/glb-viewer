import React, { useEffect, useState } from 'react';
import ModelViewer from '../src/index.js';

const DEMO_MODELS = [
    {
        id: 'hatshepsut',
        label: 'Hatshepsut (Scan)',
        modelUrl: './models/hatshepsut.glb',
        title: 'Head & Shoulders of a Sphinx of Hatshepsut',
        subtitle: 'Indurated Limestone • Photogrammetry GLB Scan',
        badge: 'GLB',
        fileName: 'hatshepsut.glb',
        fileSize: '32.2 MB',
        knownMaxDimensionMm: 520,
    },
    {
        id: 'aa',
        label: "Animated statue of A'a",
        modelUrl: './models/aa.glb',
        title: "Animated statue of A'a",
        subtitle: 'glTF Keyframe Animation Demo',
        badge: 'GLB • ANIM',
        fileName: 'aa.glb',
        fileSize: '29.2 MB',
        knownMaxDimensionMm: 1170,
    },
    {
        id: 'caryatid',
        label: 'Caryatid (Scan)',
        modelUrl: './models/caryatid.glb',
        title: 'Caryatid (Scan)',
        subtitle: 'Guerilla scan',
        badge: 'GLB',
        fileName: 'caryatid.glb',
        fileSize: '46.5 MB',
        knownMaxDimensionMm: 2280,
    },
    {
        id: 'scarab',
        label: 'Scarab (Scan)',
        modelUrl: './models/scarab.glb',
        title: 'Scarab sculpture (EA74)',
        subtitle: 'Diorite • British Museum',
        badge: 'GLB',
        fileName: 'scarab.glb',
        fileSize: '48.5 MB',
        knownMaxDimensionMm: 1535,
        paradataUrl: `${import.meta.env.BASE_URL}data/scarab.json`,
    },
];

const DEMO_LOCALES = [
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
    { code: 'es', name: 'Español' },
    { code: 'it', name: 'Italiano' },
    { code: 'cy', name: 'Cymraeg' },
    { code: 'ar', name: 'العربية (RTL)' },
    { code: 'nl', name: 'Nederlands' },
    { code: 'pt', name: 'Português' },
    { code: 'el', name: 'Ελληνικά' },
    { code: 'ja', name: '日本語' },
];

const CAPABILITIES = [
    {
        tag: '11 Languages + RTL',
        title: 'Internationalisation Built In',
        description:
            'Ships with English, French, German, Spanish, Italian, Welsh, Arabic (automatic RTL), Dutch, Portuguese, Greek, and Japanese, plus custom locale registration and ChronoManifest sync.',
        href: './documentation/internationalisation.html',
        linkLabel: 'i18n guide',
        icon: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
            />
        ),
    },
    {
        tag: 'Metric Precision',
        title: 'Calibrated Scale & Measurements',
        description:
            'Auto-scale from catalog dimensions, run 2-point interactive calibration, take BVH-accelerated surface measurements (mm, cm, in), and compare against real-world silhouettes.',
        href: './documentation/configuration.html',
        linkLabel: 'Scale & props',
        icon: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
            />
        ),
    },
    {
        tag: 'Surface Analysis',
        title: 'Diagnostic Shading & Slicing',
        description:
            'Inspect faint inscriptions with Relief curvature, Clay matcap, Normals, Vertex colours, Wireframe, X/Y/Z cross-section slicing, and non-destructive PBR texture filters.',
        href: './documentation/examples.html',
        linkLabel: 'Explore examples',
        icon: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 0v18M3 12h18"
            />
        ),
    },
    {
        tag: 'W3C / IIIF 3D',
        title: 'Spatial Annotations & Paradata',
        description:
            'Drop surface-occluded 3D pins, run guided camera tours, export W3C Web Annotations, and present structured photogrammetry capture & processing paradata records.',
        href: './documentation/data-shapes.html',
        linkLabel: 'Data shapes',
        icon: (
            <>
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
            </>
        ),
    },
    {
        tag: 'Zero CSS Collisions',
        title: 'React & Shadow DOM Element',
        description:
            'Use directly as a React 18/19 component or drop <glb-model-viewer> into Bootstrap 5, WordPress, Drupal, or static HTML with encapsulated Shadow DOM styles and CustomEvents.',
        href: './documentation/shadow-dom.html',
        linkLabel: 'Shadow DOM docs',
        icon: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
            />
        ),
    },
    {
        tag: 'Export & Mobile AR',
        title: 'Mesh Exports, Video & WebXR',
        description:
            'Download original GLB, convert in-browser to OBJ or 3D-print-ready STL, capture PNG snapshots, record 5-second 360° WebM turntables, and place calibrated objects in AR.',
        href: './documentation/accessibility.html',
        linkLabel: 'Accessibility & AR',
        icon: (
            <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3zm0 0v18M3.5 7.5 12 12l8.5-4.5"
            />
        ),
    },
];

const EXAMPLE_CARDS = [
    {
        title: 'Configuration Playground',
        badge: 'Interactive',
        description: 'Toggle every feature flag, theme token, logo, and language live and copy the generated JSX.',
        href: './configuration.html',
    },
    {
        title: 'React Integration',
        badge: 'React 18/19',
        description: 'Focused React page with controlled locale state and calibrated scarab model.',
        href: './react.html',
    },
    {
        title: 'Bootstrap 5 Integration',
        badge: 'Shadow DOM',
        description: 'Bootstrap 5.3 navbar, live locale/accent controls, and CustomEvent log with zero CSS collision.',
        href: './bootstrap.html',
    },
    {
        title: 'Shadow DOM (Full)',
        badge: 'Web Component',
        description: 'Self-contained <glb-model-viewer> with annotations, playlist filmstrip, AR, and host locale sync.',
        href: './shadow-dom.html',
    },
    {
        title: 'Shadow DOM (Minimal)',
        badge: 'Clean Embed',
        description: 'Distraction-free gallery embed with only measurement and fullscreen enabled.',
        href: './shadow-dom-minimal.html',
    },
    {
        title: 'Full Documentation',
        badge: '11 Guides',
        description: 'Searchable multi-page guide covering props, theming, i18n, paradata, and troubleshooting.',
        href: './documentation/index.html',
    },
];

export default function DemoApp() {
    const [activeId, setActiveId] = useState(DEMO_MODELS[0].id);
    const [locale, setLocale] = useState('en');
    const [copiedInstall, setCopiedInstall] = useState(false);
    const [paradataRecord, setParadataRecord] = useState(null);
    const [paradataError, setParadataError] = useState(false);
    const [demoTheme, setDemoTheme] = useState(() =>
        sessionStorage.getItem('glb-demo-theme') === 'dark' ? 'dark' : 'light'
    );
    const current = DEMO_MODELS.find((m) => m.id === activeId) || DEMO_MODELS[0];

    useEffect(() => {
        document.documentElement.classList.toggle('dark', demoTheme === 'dark');
        sessionStorage.setItem('glb-demo-theme', demoTheme);
    }, [demoTheme]);

    useEffect(() => {
        const controller = new AbortController();
        setParadataRecord(null);
        setParadataError(false);

        if (!current.paradataUrl) {
            return undefined;
        }

        fetch(new URL(current.paradataUrl, document.baseURI), { signal: controller.signal })
            .then((response) => {
                if (!response.ok) {
                    throw new Error(`Paradata request failed: ${response.status} ${response.statusText}`);
                }
                return response.json();
            })
            .then((data) => {
                if (!controller.signal.aborted) {
                    if (!data || typeof data !== 'object' || Array.isArray(data)) {
                        throw new Error('Paradata must be a JSON object');
                    }
                    setParadataRecord({ modelId: current.id, data });
                }
            })
            .catch((err) => {
                if (!controller.signal.aborted) {
                    console.error('Failed to load paradata:', err);
                    setParadataError(true);
                }
            });

        return () => {
            controller.abort();
        };
    }, [current.id, current.paradataUrl]);

    const handleSelectModel = (id) => {
        if (window.location.hash.startsWith('#view=')) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        setActiveId(id);
    };

    const handleCopyInstall = async () => {
        try {
            await navigator.clipboard?.writeText('npm install @micropasts/glb-model-viewer');
            setCopiedInstall(true);
            window.setTimeout(() => setCopiedInstall(false), 1800);
        } catch {
            // Clipboard unavailable
        }
    };

    return (
        <div id="top" className="demo-page">
            {/* Sticky Editorial Topbar */}
            <header className="demo-topbar">
                <div className="demo-topbar-inner">
                    <div className="demo-brand-group">
                        <a
                            className="demo-mp-logo-link"
                            href="https://micropasts.org/"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="MicroPasts"
                            title="Visit MicroPasts"
                        >
                            <img
                                src="./logos/MP_SOCIALMEDIA.webp"
                                alt="MicroPasts"
                                width={40}
                                height={40}
                                className="demo-mp-logo"
                            />
                        </a>
                        <a className="demo-brand" href="./index.html">
                            <span>glb<span>viewer</span></span>
                            <small>MICROPASTS 3D</small>
                        </a>
                        <a
                            className="demo-brand-badge"
                            href="https://micropasts.org/"
                            target="_blank"
                            rel="noreferrer"
                        >
                            <i aria-hidden="true" />
                            micropasts.org
                        </a>
                    </div>

                    <nav className="demo-topbar-nav" aria-label="Primary navigation">
                        <a className="demo-nav-btn" href="./configuration.html">Configurator</a>
                        <a className="demo-nav-btn" href="./documentation/index.html">Docs</a>
                        <a
                            className="demo-nav-btn"
                            href="https://github.com/MicroPasts/glb-viewer"
                            aria-label="View GLB viewer source on GitHub"
                        >
                            GitHub
                        </a>
                        <button
                            type="button"
                            className="demo-nav-btn"
                            aria-pressed={demoTheme === 'dark'}
                            onClick={() => setDemoTheme((theme) => (theme === 'dark' ? 'light' : 'dark'))}
                        >
                            {demoTheme === 'dark' ? 'Light' : 'Dark'}
                        </button>
                    </nav>
                </div>
            </header>

            <main className="demo-shell">
                {/* Striking Hero Section */}
                <section className="demo-hero" aria-labelledby="demo-hero-title">
                    <div className="demo-hero-eyebrow">
                        Open-Source Cultural Heritage 3D Viewer · React &amp; Shadow DOM
                    </div>
                    <h1 id="demo-hero-title" className="demo-title">
                        High-precision <span className="demo-title-accent">3D artifact inspection</span> for the web<span className="demo-period">.</span>
                    </h1>
                    <p className="demo-intro">
                        A lightweight, open licensed, Three.js GLB/glTF viewer built for museums, archaeology, and digital collections —
                        with AR, calibrated physical measurements, 11-language internationalisation (including RTL Arabic),
                        diagnostic shaders, W3C spatial annotations, paradata records, and multi-format exports.
                    </p>

                    <div className="demo-cta-row">
                        <a className="demo-cta-primary" href="./configuration.html">
                            Configure Your Viewer →
                        </a>
                        <a className="demo-cta-secondary" href="./documentation/index.html">
                            Read Documentation
                        </a>
                        <div className="demo-install-pill">
                            <code>npm install @micropasts/glb-model-viewer</code>
                            <button
                                type="button"
                                className="demo-copy-btn"
                                onClick={handleCopyInstall}
                                aria-label="Copy npm install command"
                            >
                                {copiedInstall ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>

                    <div className="demo-highlights" aria-label="Key highlights">
                        <span>11 Built-In Languages + RTL</span>
                        <span>BVH Surface Measurements</span>
                        <span>Shadow DOM Custom Element</span>
                        <span>Draco &amp; KTX2 Ready</span>
                    </div>
                </section>

                {/* Live Interactive 3D Showcase */}
                <section className="demo-stage-section" aria-label="Interactive 3D viewer demo">
                    <div className="demo-stage-bar">
                        <div className="demo-sample-group" role="group" aria-label="Sample models">
                            <span className="demo-group-label">Sample Artifact</span>
                            {DEMO_MODELS.map((model) => (
                                <button
                                    type="button"
                                    key={model.id}
                                    className="demo-sample"
                                    aria-label={`Load sample ${model.label}`}
                                    aria-pressed={model.id === activeId}
                                    onClick={() => handleSelectModel(model.id)}
                                >
                                    {model.label}
                                </button>
                            ))}
                        </div>

                        <div className="demo-locale-bar">
                            <label htmlFor="demo-locale-select" className="demo-group-label">
                                Language
                            </label>
                            <select
                                id="demo-locale-select"
                                value={locale}
                                onChange={(e) => setLocale(e.target.value)}
                                className="demo-locale-select"
                                aria-label="Switch demo viewer language"
                            >
                                {DEMO_LOCALES.map((loc) => (
                                    <option key={loc.code} value={loc.code}>
                                        {loc.code.toUpperCase()} — {loc.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {current.paradataUrl && paradataError && (
                        <div role="alert" className="demo-alert">
                            Failed to load the paradata record. See the browser console for details.
                        </div>
                    )}

                    <div className="demo-viewer-frame">
                        <ModelViewer
                            modelUrl={current.modelUrl}
                            title={current.title}
                            subtitle={current.subtitle}
                            badge={current.badge}
                            logo={{
                                src: './logos/MP_SOCIALMEDIA.webp',
                                alt: 'MicroPasts',
                                href: 'https://micropasts.org/',
                                width: 36,
                                height: 36,
                            }}
                            fileName={current.fileName}
                            fileSize={current.fileSize}
                            knownMaxDimensionMm={current.knownMaxDimensionMm}
                            paradata={paradataRecord?.modelId === current.id ? paradataRecord.data : null}
                            initialTheme={demoTheme}
                            locale={locale}
                            onLocaleChange={setLocale}
                            defaultAnnotations={current.defaultAnnotations}
                            enableAnnotationCreate={true}
                            enableAnnotationEdit={true}
                            enableAnnotationDelete={true}
                            enableAR
                            playlist={DEMO_MODELS}
                            showFilmstrip
                            onSelectModel={(model) => handleSelectModel(model.id)}
                        />
                    </div>
                </section>

                {/* Capabilities Overview */}
                <section className="demo-section" aria-labelledby="demo-capabilities-title">
                    <div className="demo-section-header">
                        <span className="demo-section-eyebrow">Capabilities</span>
                        <h2 id="demo-capabilities-title">Engineered for heritage collections &amp; research</h2>
                        <p className="demo-note">
                            Every tool is modular — enable the full analytical suite or ship a clean, minimal embed.
                        </p>
                    </div>

                    <div className="demo-cap-grid">
                        {CAPABILITIES.map((cap) => (
                            <article key={cap.title} className="demo-cap-card">
                                <div className="demo-cap-top">
                                    <span className="demo-cap-icon" aria-hidden="true">
                                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            {cap.icon}
                                        </svg>
                                    </span>
                                    <span className="demo-cap-tag">{cap.tag}</span>
                                </div>
                                <h3>{cap.title}</h3>
                                <p>{cap.description}</p>
                                <a className="demo-cap-link" href={cap.href}>
                                    {cap.linkLabel} →
                                </a>
                            </article>
                        ))}
                    </div>
                </section>

                {/* Integration Examples Gallery */}
                <section className="demo-section" aria-labelledby="demo-more-title">
                    <div className="demo-section-header">
                        <span className="demo-section-eyebrow">Examples &amp; Guides</span>
                        <h2 id="demo-more-title">Explore focused integrations</h2>
                        <p className="demo-note">
                            Test React, Bootstrap 5, and Shadow DOM setups or build a custom configuration in seconds.
                        </p>
                    </div>

                    <nav className="demo-example-grid" aria-label="Viewer examples">
                        {EXAMPLE_CARDS.map((card) => (
                            <a key={card.title} className="demo-example-card" href={card.href}>
                                <div className="demo-example-card-top">
                                    <span className="demo-example-title">{card.title}</span>
                                    <span className="demo-example-badge">{card.badge}</span>
                                </div>
                                <span className="demo-example-desc">{card.description}</span>
                            </a>
                        ))}
                    </nav>
                </section>

                {/* Bottom Call to Action */}
                <section className="demo-cta-band" aria-labelledby="demo-cta-title">
                    <div>
                        <h2 id="demo-cta-title">Ready to publish your 3D models?</h2>
                        <p>
                            Start with the interactive configurator to generate drop-in React or Shadow DOM code,
                            or dive into the searchable documentation.
                        </p>
                    </div>
                    <div className="demo-cta-band-actions">
                        <a className="demo-cta-primary" href="./configuration.html">
                            Open Configurator →
                        </a>
                        <a className="demo-cta-secondary" href="./documentation/getting-started.html">
                            Getting Started
                        </a>
                    </div>
                </section>
            </main>

            <footer className="demo-footer">
                <div className="demo-footer-inner">
                    <div className="demo-footer-top">
                        <a className="demo-footer-brand" href="#top">
                            <img src="./logos/MP_SOCIALMEDIA.webp" alt="" width={40} height={40} />
                            <span>
                                micro<span>pasts</span>
                                <small>GLB MODEL VIEWER</small>
                            </span>
                        </a>
                        <p className="demo-footer-lead">
                            Open, browser-first 3D tools for richer, more connected cultural heritage collections.
                        </p>
                        <div className="demo-footer-col">
                            <span>Explore</span>
                            <a href="./configuration.html">Configurator</a>
                            <a href="./documentation/index.html">Documentation</a>
                            <a href="./shadow-dom.html">Shadow DOM</a>
                        </div>
                        <div className="demo-footer-col">
                            <span>Elsewhere</span>
                            <a href="https://github.com/MicroPasts/glb-viewer" target="_blank" rel="noreferrer">GitHub ↗</a>
                            <a href="https://www.npmjs.com/package/@micropasts/glb-model-viewer" target="_blank" rel="noreferrer">npm ↗</a>
                            <a href="https://micropasts.org/" target="_blank" rel="noreferrer">MicroPasts ↗</a>
                        </div>
                        <div className="demo-footer-col">
                            <span>The Details</span>
                            <p>Open source · MIT<br />React 18/19 &amp; Shadow DOM<br />Three.js · WebXR · W3C 3D</p>
                        </div>
                    </div>
                    <div className="demo-footer-bottom">
                        <span>© MICROPASTS &nbsp; / &nbsp; MADE FOR OPEN CULTURAL HERITAGE</span>
                        <a href="#top">BACK TO TOP ↑</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
