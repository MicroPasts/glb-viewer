import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ModelViewer, getRegisteredLocales } from '../src/index.js';
import './configuration.css';

function ReactExampleApp() {
    const [locale, setLocale] = useState('en');
    const locales = getRegisteredLocales();

    return (
        <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr', height: '100vh', background: 'var(--bg)' }}>
            <header className="config-topbar">
                <div className="config-topbar-left">
                    <a className="config-brand" href="./index.html">
                        <img src="./logos/MP_SOCIALMEDIA.webp" alt="" width={38} height={38} className="config-brand-logo" />
                        <span className="config-brand-title">
                            <span>glb<span>viewer</span></span>
                            <small>MICROPASTS</small>
                        </span>
                    </a>
                    <span className="config-brand-badge"><i aria-hidden="true" />React Example</span>
                </div>
                <nav className="config-nav" aria-label="Example navigation">
                    <select
                        aria-label="Host locale sync"
                        value={locale}
                        onChange={(e) => setLocale(e.target.value)}
                        className="config-nav-btn"
                        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
                    >
                        {locales.map((item) => (
                            <option key={item.code} value={item.code}>
                                {item.code.toUpperCase()}
                            </option>
                        ))}
                    </select>
                    <a className="config-nav-btn" href="./index.html">Playground</a>
                    <a className="config-nav-btn" href="./configuration.html">Configurator</a>
                    <a className="config-nav-btn" href="./bootstrap.html">Bootstrap 5</a>
                    <a className="config-nav-btn" href="./shadow-dom.html">Shadow DOM</a>
                    <a className="config-nav-btn" href="./examples/react.jsx">Source (.jsx)</a>
                    <a className="config-nav-btn config-nav-btn-primary" href="./documentation/index.html">Docs</a>
                </nav>
            </header>

            <main style={{ minHeight: 0, width: '100%', height: '100%' }}>
                <ModelViewer
                    modelUrl="./models/scarab.glb"
                    title="Scarab Sculpture (EA74)"
                    subtitle="Diorite • British Museum"
                    knownMaxDimensionMm={1535}
                    initialTheme="dark"
                    locale={locale}
                    onLocaleChange={setLocale}
                    theme={{ accent: '#38bdf8', accentContrast: '#082f49' }}
                    enableAR
                />
            </main>
        </div>
    );
}

createRoot(document.querySelector('#root')).render(
    <React.StrictMode>
        <ReactExampleApp />
    </React.StrictMode>,
);
