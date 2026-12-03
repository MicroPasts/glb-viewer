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

export default function DemoApp() {
    const [activeId, setActiveId] = useState(DEMO_MODELS[0].id);
    const [paradataRecord, setParadataRecord] = useState(null);
    const [paradataError, setParadataError] = useState(false);
    const [demoTheme, setDemoTheme] = useState(() =>
        sessionStorage.getItem('glb-demo-theme') === 'light' ? 'light' : 'dark'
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

    return (
        <main className="demo-page">
          <div className="demo-shell">
            <div className="demo-heading-row">
              <div>
                <h1 className="demo-title">Try the GLB Model Viewer</h1>
                <p className="demo-intro">
                  Explore the bundled 3D models, inspect calibrated measurements,
                  annotations, texture filters, mobile augmented reality, paradata, and export tools.
                  This playground has every viewer feature enabled.
                </p>
                <div className="demo-actions">
                  <button
                    type="button"
                    className="demo-action"
                    aria-pressed={demoTheme === 'dark'}
                    onClick={() => setDemoTheme((theme) => theme === 'dark' ? 'light' : 'dark')}
                  >
                    {demoTheme === 'dark' ? 'Light demo' : 'Dark demo'}
                  </button>
                  <a
                    className="demo-action"
                    href="https://github.com/MicroPasts/glb-viewer"
                    aria-label="View GLB viewer source on GitHub"
                  >
                    GitHub
                  </a>
                  <a className="demo-action" href="./documentation/index.html">
                    Documentation
                  </a>
                  <a className="demo-action" href="./shadow-dom.html">
                    Shadow DOM
                  </a>
                  <a className="demo-action" href="./shadow-dom-minimal.html">
                    Few controls
                  </a>
                  <a className="demo-action" href="./configuration.html">
                    Configure viewer
                  </a>
                </div>
              </div>

              <div className="demo-samples">
                <div className="demo-sample-group" role="group" aria-label="Sample models">
                  <span className="demo-group-label">Models</span>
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
              </div>
            </div>

            {current.paradataUrl && paradataError && (
                <div role="alert" className="demo-alert">
                    Failed to load the paradata record. See the browser console for details.
                </div>
            )}
            <div className="demo-viewer-frame">
              <ModelViewer
                key={`${current.id}-${demoTheme}`}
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

            <section className="demo-more" aria-labelledby="demo-more-title">
              <h2 id="demo-more-title">Explore more examples</h2>
              <p className="demo-note">
                Browse focused React and Shadow DOM integrations, the complete prop reference,
                theming options, and copyable payload examples.
              </p>
              <nav className="demo-links" aria-label="Viewer examples">
                <a href="./documentation/index.html">Documentation home</a>
                <a href="./documentation/examples.html">Examples gallery</a>
                <a href="./documentation/configuration.html">Configuration reference</a>
                <a href="./configuration.html">Interactive configuration</a>
                <a href="./examples/react.jsx">React source example</a>
                <a href="./shadow-dom.html">Shadow DOM example</a>
                <a href="./shadow-dom-minimal.html">Few-controls Shadow DOM</a>
              </nav>
            </section>
          </div>
        </main>
    );
}
