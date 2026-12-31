import React from 'react';
import {
    AnnotationOverlay,
    BUILTIN_VIEWER_LOCALES,
    ModelViewer,
    ParadataDrawer,
    ScaleBarOverlay,
    ViewerI18nProvider,
    getLocaleDirection,
    normalizeAnnotation,
    registerLocale,
    type Annotation,
    type Paradata,
    type VertexColorMode,
    type ViewerLocale,
} from '../src/index.js';
import type { GlbModelViewerElement } from '../src/web-component.js';

const annotation: Annotation = {
    id: 'one',
    target: { position: [1, 2, 3] },
    camera: null,
    body: { title: 'Title', summary: '', category: 'note', tags: [], author: null, createdAt: null },
    style: { color: '#ffffff' },
};

<ModelViewer modelUrl="model.glb" annotations={[annotation]} enableAnnotationEdit
    onUpdateAnnotation={(updated) => ({ ...updated, body: { ...updated.body, title: 'Updated' } })} />;
<AnnotationOverlay annotations={[annotation]} onSelect={(selected) => selected?.id} />;
<ScaleBarOverlay pixelsPerMm={1} isUnscaled={false} measureUnit="cm" />;
normalizeAnnotation(annotation);

const paradata: Paradata = {
    recordId: 'example',
    objectMetadata: [{ label: 'Material', value: 'Stone' }],
    derivedAssets: { assets: [{ asset: 'Mesh', faces: 1200, filename: 'mesh.glb' }] },
};
<ModelViewer modelUrl="model.glb" paradata={paradata} showParadata />;
<ModelViewer modelUrl="model.glb" showControlsToggle enableTextureFilters enableAR desktopRailControls
    collapsibleTitleCard initialTitleCardCollapsed titleCardCollapsed={false}
    onTitleCardCollapsedChange={(collapsed: boolean) => collapsed} />;
const vcMode: VertexColorMode = 'curvature';
<ModelViewer
    modelUrl="model.glb"
    vertexColorMode={vcMode}
    vertexColorRamp={['#1d4ed8', '#ef4444']}
    vertexColors={({ vertexCount }) => new Float32Array(vertexCount)}
/>;
<ModelViewer modelUrl="model.glb" className="museum-viewer"
    style={{ width: '100%' }} theme={{ accent: '#0ea5e9', text: '#ecfeff' }}
    logo={{ src: '/brand.svg', alt: 'Museum', href: '/', width: 96, height: 32 }} />;
<ModelViewer modelUrl="model.glb" playlist={[{ modelUrl: 'other.glb', title: 'Other', knownMaxDimensionMm: 520 }]}
    showFilmstrip onSelectModel={(model) => model.knownMaxDimensionMm} />;
const activeLocale: ViewerLocale = BUILTIN_VIEWER_LOCALES[0];
registerLocale('ja', { 'topbar.export': 'エクスポート' }, { label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' });
const dir = getLocaleDirection(activeLocale);
<ViewerI18nProvider locale={activeLocale} onLocaleChange={(next) => next}>
    <ModelViewer
        modelUrl="model.glb"
        locale={activeLocale}
        initialLocale="fr"
        showLocaleToggle={dir === 'ltr'}
        messages={{ 'topbar.export': 'Download' }}
        onLocaleChange={(next) => next}
    />
</ViewerI18nProvider>;
declare const viewerEl: GlbModelViewerElement;
viewerEl.locale = 'ar';
viewerEl.messages = { 'topbar.measure': 'Measure' };
<ParadataDrawer isOpen paradata={paradata} onClose={() => {}} />;
// @ts-expect-error Field values must be scalar.
const invalidParadata: Paradata = { objectMetadata: [{ label: 'Bad', value: {} }] };

// @ts-expect-error Invalid measurement units are rejected.
<ScaleBarOverlay pixelsPerMm={1} isUnscaled={false} measureUnit="yards" />;
// @ts-expect-error Invalid vertexColorMode is rejected.
<ModelViewer modelUrl="model.glb" vertexColorMode="rainbow" />;
// @ts-expect-error A model URL is required.
<ModelViewer />;
