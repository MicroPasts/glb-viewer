import React from 'react';
import { createRoot } from 'react-dom/client';
import { ModelViewer } from '@micropasts/glb-model-viewer';
import '@micropasts/glb-model-viewer/style.css';

function App() {
    return (
        <main style={{ width: '100vw', height: '100vh' }}>
            <ModelViewer
                modelUrl="/models/artifact.glb"
                title="Calibrated artifact"
                knownMaxDimensionMm={240}
                initialTheme="dark"
                theme={{ accent: '#38bdf8', accentContrast: '#082f49' }}
                enableAR
            />
        </main>
    );
}

createRoot(document.querySelector('#root')).render(<App />);
