import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ModelViewer } from '@micropasts/glb-model-viewer';
import '@micropasts/glb-model-viewer/style.css';

function App() {
    const [locale, setLocale] = useState('en');

    return (
        <main style={{ width: '100vw', height: '100vh' }}>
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
    );
}

createRoot(document.querySelector('#root')).render(<App />);
