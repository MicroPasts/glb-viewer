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
    const current = DEMO_MODELS.find((m) => m.id === activeId) || DEMO_MODELS[0];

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
        <div style={{ width: '100%', height: '100dvh', minHeight: 1 }}>
            {current.paradataUrl && paradataError && (
                <div role="alert" style={{ position: 'absolute', top: 0, left: 0, zIndex: 100, background: 'white', color: 'black', padding: 8 }}>
                    Failed to load the paradata record. See the browser console for details.
                </div>
            )}
            <ModelViewer
                modelUrl={current.modelUrl}
                title={current.title}
                subtitle={current.subtitle}
                badge={current.badge}
                fileName={current.fileName}
                fileSize={current.fileSize}
                knownMaxDimensionMm={current.knownMaxDimensionMm}
                paradata={paradataRecord?.modelId === current.id ? paradataRecord.data : null}
                initialTheme="dark"
                defaultAnnotations={current.defaultAnnotations}
                enableAnnotationCreate={true}
                enableAnnotationEdit={true}
                enableAnnotationDelete={true}
                playlist={DEMO_MODELS}
                showFilmstrip
                onSelectModel={(model) => handleSelectModel(model.id)}
            />
        </div>
    );
}
