# Configuration reference

`ModelViewer` accepts the public `ModelViewerProps` contract exported from the
package. The only required prop is `modelUrl`.

## Complete viewer props

### Model, presentation, and scale

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelUrl` | `string` | Required | URL/path of the GLB or glTF asset. |
| `title` | `string` | `"3D Model"` | Header title. |
| `subtitle` | `string` | `""` | Secondary description. |
| `badge` | `string` | `"GLB"` | Format badge beside the title. Use an empty string to hide it. |
| `logo` | `ViewerLogo \| null` | `null` | Brand image in the title card; supports `src`, `alt`, `href`, and independently configurable CSS-sized `width` and `height`. |
| `fileName` | `string` | `"model"` | Base name for exported files. |
| `fileSize` | `string \| null` | `null` | Human-readable source size shown in Telemetry. |
| `backUrl` | `string \| null` | `null` | Adds a back-navigation button. |
| `knownMaxDimensionMm` | `number \| null` | `null` | Longest real-world dimension in millimetres; takes precedence for scale. |
| `defaultUnitScale` | `number \| null` | `1000` | Converts raw model units to millimetres; glTF metres use `1000`. |
| `sanityRangeMm` | `[number, number]` | `[0.5, 5000]` | Range considered plausible for automatic unit scaling. |
| `initialBackground` | `string` | `"#090d16"` | Initial WebGL background colour. |
| `initialTheme` | `"light" \| "dark"` | `"dark"` | Initial HUD theme. |
| `locale` | `ViewerLocale` | `undefined` | Controlled UI language (`en`, `fr`, `de`, `es`, `it`, `cy`, `ar`, `nl`, `pt`, `el`, or a custom registered code). |
| `initialLocale` | `ViewerLocale` | `undefined` | Uncontrolled initial language (falls back to `localStorage` / browser language / `en`). |
| `messages` | `Partial<ViewerMessages>` | `undefined` | Per-instance UI translation overrides. |
| `onLocaleChange` | `(locale: ViewerLocale) => void` | `null` | Called when the user switches language in the toolbar. |
| `className` | `string` | `""` | Additional classes on the root `.gmv-root`. |
| `style` | `React.CSSProperties` | `undefined` | Inline root styles, including CSS custom properties. |
| `theme` | `ViewerTheme` | `undefined` | Semantic colour-token overrides; see [Themes](./theming.md). |
| `children` | `React.ReactNode` | `null` | Custom overlays rendered inside the viewer root. |

Copyable baseline:

```jsx
<div style={{ width: '100%', height: 650 }}>
  <ModelViewer
    modelUrl="/models/object.glb"
    title="Bronze object"
    subtitle="Late Roman • Copper alloy"
    badge="GLB"
    logo={{ src: '/brand.svg', alt: 'Museum', href: '/', width: 96, height: 32 }}
    fileName="bronze-object"
    fileSize="84.2 MB"
    backUrl="/collection/objects/123"
    knownMaxDimensionMm={318}
    defaultUnitScale={1000}
    sanityRangeMm={[0.5, 5000]}
    initialBackground="#111827"
    initialTheme="dark"
    className="museum-viewer"
    style={{ borderRadius: 8 }}
    theme={{ accent: '#38bdf8', accentContrast: '#082f49' }}
  >
    <div style={{ position: 'absolute', left: 16, bottom: 16 }}>
      Collection 123
    </div>
  </ModelViewer>
</div>
```

### Features and controls

Every flag below accepts a boolean. Most default to `true`; the exceptions are
the desktop rail, playlist and annotation mutation controls.

| Prop | Default | Controls |
| --- | --- | --- |
| `showHeader` | `true` | Title, badge and scale-status card. |
| `showBottomToolbar` | `true` | Shading, overlays, camera and lighting. |
| `showScaleBar` | `true` | Zebra photoscale and reference comparison. |
| `showReferenceObjects` | `true` | AA cell, ball, can and A4-sheet comparison. |
| `showAnimationTimeline` | `true` | Timeline when the asset has clips. |
| `showThemeToggle` | `true` | Light/dark action. |
| `showLocaleToggle` | `true` | Language selector dropdown in the top bar. |
| `showTelemetry` | `true` | Statistics and recorded measurements drawer. |
| `showParadata` | `true` | Paradata action when a record is supplied. |
| `showControlsToggle` | `true` | Hide all / Show all action. |
| `desktopRailControls` | `false` | Compact icon rails and expandable rendering panels on desktop; keeps a full-sized title card with collapse/expand enabled by default. |
| `collapsibleTitleCard` | `desktopRailControls` | Shows a collapse/expand toggle button on the title card (`true` by default when `desktopRailControls` is enabled; pass `false` to disable or `true` to enable in standard desktop layout). |
| `initialTitleCardCollapsed` | `false` | Starts the title card collapsed when collapsible (uncontrolled). |
| `titleCardCollapsed` | `undefined` | Controlled collapsed state for the title card; pair with `onTitleCardCollapsedChange`. |
| `enableTextureFilters` | `true` | PBR sharpness, contrast and saturation. |
| `enableMeasure` | `true` | Surface point-to-point measurement. |
| `enableCalibrate` | `true` | Interactive two-point calibration. |
| `enableExport` | `true` | GLB, OBJ, STL, PNG and WebM export actions. |
| `enableFullscreen` | `true` | Fullscreen action. |
| `enableAR` | `false` | WebXR surface-placement action. The control is visible but disabled with an explanation on unsupported devices. |
| `enableDeepLink` | `true` | View and annotation URL-hash restoration. |
| `showFilmstrip` | `false` | Playlist thumbnail strip. |
| `showAnnotations` | `true` | Spatial pins and cards. |
| `showAnnotationTour` | `true` | Guided annotation stepper. |
| `enableAnnotationCreate` | `false` | Pin placement and save form. |
| `enableAnnotationEdit` | `false` | Annotation editing. |
| `enableAnnotationDelete` | `false` | Annotation deletion. |

The interactive configuration playground exposes the badge, language selector,
logo width and height, `initialBackground`, `desktopRailControls`,
`collapsibleTitleCard`, and `initialTitleCardCollapsed` options
and generates copyable JSX containing the selected values. See
[Internationalisation](./internationalisation.md) for all 11 built-in languages,
RTL layout, custom locales, and `chrono-manifest` synchronization.

For controlled title-card state, pass `titleCardCollapsed` together with
`onTitleCardCollapsedChange={(collapsed) => setCollapsed(collapsed)}`.

Minimal inspection embed:

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  knownMaxDimensionMm={318}
  showHeader={false}
  showBottomToolbar={false}
  showScaleBar={false}
  showReferenceObjects={false}
  showAnimationTimeline={false}
  showThemeToggle={false}
  showTelemetry={false}
  showParadata={false}
  enableTextureFilters={false}
  enableMeasure={false}
  enableCalibrate={false}
  enableExport={false}
  enableFullscreen={false}
  enableDeepLink={false}
  showControlsToggle={false}
/>
```

Feature flags hide or disable UI. For editable annotations, `onCreateAnnotation`,
`onUpdateAnnotation`, and `onDeleteAnnotation` still need to persist the changes.

### Playlist

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `playlist` | `PlaylistModel[]` | `[]` | Selectable model metadata. |
| `showFilmstrip` | `boolean` | `false` | Shows thumbnail selection. |
| `onSelectModel` | `(model) => void` | `null` | Called with the original entry. |

`PlaylistModel` can carry `modelUrl`, `id`, `label`, `title`, `subtitle`,
`badge`, `fileName`, `fileSize`, `knownMaxDimensionMm`, `defaultUnitScale`,
`sanityRangeMm`, `annotations`, `defaultAnnotations`, and `paradata`.

```jsx
const models = [
  { id: 'sphinx', label: 'Sphinx', modelUrl: '/models/sphinx.glb', knownMaxDimensionMm: 520 },
  { id: 'scarab', label: 'Scarab', modelUrl: '/models/scarab.glb', knownMaxDimensionMm: 1535 },
];

function PlaylistExample() {
  const [selected, setSelected] = React.useState(models[0]);
  return (
    <ModelViewer
      {...selected}
      playlist={models}
      showFilmstrip
      onSelectModel={setSelected}
    />
  );
}
```

Thumbnails are generated once, cached in browser storage, and retained across
filmstrip collapse or model switches. When `desktopRailControls` is enabled, the
filmstrip starts collapsed, and once opened it stays open as you move to the
next model in the playlist sequence.

### Annotations

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `annotations` | `AnnotationInput[]` | `undefined` | Controlled native or W3C annotation list. |
| `defaultAnnotations` | `AnnotationInput[]` | `[]` | Uncontrolled initial list. |
| `selectedAnnotationId` | `string \| null` | `undefined` | Controlled selected pin ID. |
| `onSelectAnnotation` | `(annotation \| null) => void` | `null` | Selection callback. |
| `onCreateAnnotation` | mutation callback | `null` | Persists a new annotation. |
| `onUpdateAnnotation` | mutation callback | `null` | Persists an edited annotation. |
| `onDeleteAnnotation` | `(id) => void \| Promise<void>` | `null` | Deletes a persisted annotation. |
| `renderAnnotationBody` | `(annotation) => ReactNode` | `null` | Custom detail-card body. |

Controlled example:

```jsx
const [annotations, setAnnotations] = React.useState(initialAnnotations);
const [selectedId, setSelectedId] = React.useState(null);

<ModelViewer
  modelUrl="/models/object.glb"
  annotations={annotations}
  selectedAnnotationId={selectedId}
  enableAnnotationCreate
  enableAnnotationEdit
  enableAnnotationDelete
  onSelectAnnotation={(annotation) => setSelectedId(annotation?.id ?? null)}
  onCreateAnnotation={async (draft) => {
    const saved = await api.createAnnotation(draft);
    setAnnotations((items) => [...items, saved]);
    return saved;
  }}
  onUpdateAnnotation={async (updated) => {
    const saved = await api.updateAnnotation(updated);
    setAnnotations((items) => items.map((item) => item.id === saved.id ? saved : item));
    return saved;
  }}
  onDeleteAnnotation={async (id) => {
    await api.deleteAnnotation(id);
    setAnnotations((items) => items.filter((item) => item.id !== id));
  }}
/>
```

Native input shape:

```js
{
  id: 'rim-damage',
  target: {
    position: [12.4, 8.1, 3.2],
    normal: [0, 1, 0],
    meshName: 'Rim'
  },
  camera: {
    position: [20, 15, 30],
    target: [12, 8, 3],
    projection: 'perspective'
  },
  body: {
    title: 'Abrasion on rim',
    summary: 'Visible around the upper edge.',
    category: 'damage',
    tags: ['abrasion'],
    author: 'Curator',
    createdAt: '2026-01-12T10:00:00Z'
  },
  style: { color: '#ef4444' }
}
```

W3C/IIIF 3D inputs are normalized through `normalizeAnnotation` and
`normalizeAnnotationList`; `toW3CWebAnnotations` performs the reverse export.

### Vertex colour view

When the user switches the bottom toolbar to **Vertex** view, `ModelViewer`
renders per-vertex colours with `DoubleSide` visibility and restores each
mesh's original `COLOR_0` attribute when switching back to other shading modes
or exporting `.obj` / `.stl` geometry.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `vertexColorMode` | `'auto' \| 'embedded' \| 'texture' \| 'elevation' \| 'curvature'` | `'auto'` | Strategy used to populate vertex colours in Vertex view. |
| `vertexColorRamp` | `string[]` | `['#1d4ed8', '#06b6d4', '#22c55e', '#facc15', '#ef4444']` | CSS colour stops interpolated for `elevation`, `curvature`, and scalar `[0..1]` custom `vertexColors`. |
| `vertexColors` | `VertexColorsInput \| null` | `null` | Custom RGB/RGBA values, scalar `[0..1]` values, per-mesh map, or provider callback. Takes priority over `vertexColorMode` when returning a non-null result. |

Supported `vertexColorMode` values:

| Mode | Behaviour |
| --- | --- |
| `'auto'` | Uses embedded `COLOR_0` when present; otherwise lazily samples per-vertex colours from `material.map` + `uv` (or untextured `material.color`). |
| `'embedded'` | Uses only embedded `COLOR_0` attributes (falls back to neutral gray when absent). |
| `'texture'` | Lazily bakes per-vertex colours from `material.map` + `uv` (respecting glTF `flipY: false`, UV transforms, wrapping, sRGB→linear conversion, and material tint). |
| `'elevation'` | Maps world-space vertical height (`Y`) across the model's full bounding box through `vertexColorRamp`. |
| `'curvature'` | Maps scale-invariant signed discrete Laplacian curvature (concave grooves → flat → convex ridges) through `vertexColorRamp`, supporting both indexed and unindexed meshes. |

```jsx
<ModelViewer
  modelUrl="/models/scarab.glb"
  vertexColorMode="curvature"
  vertexColorRamp={['#1d4ed8', '#06b6d4', '#22c55e', '#facc15', '#ef4444']}
/>
```

See [Data shapes](./data-shapes.md#vertex-colour-inputs) for the `vertexColors`
array, map, and callback shapes.

### Metadata, loaders, and callbacks

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `paradata` | `Paradata \| null` | `null` | Metadata/processing record. Not fetched automatically. |
| `dracoDecoderPath` | `string` | gstatic 1.5.7 URL | Directory URL for Draco JS/WASM decoders. |
| `ktx2TranscoderPath` | `string` | gstatic Basis URL | Directory URL for KTX2 transcoder files. |
| `onLoad` | `(stats) => void` | `null` | Successful geometry load. |
| `onError` | `(error) => void` | `null` | Fetch or parsing failure. |
| `onCalibrate` | `(result) => void` | `null` | Manual two-point calibration result. |

```jsx
<ModelViewer
  modelUrl="/models/compressed.glb"
  dracoDecoderPath="/decoders/draco/"
  ktx2TranscoderPath="/decoders/basis/"
  onLoad={({ triangles, vertices, meshes, rawSize }) => {
    console.log({ triangles, vertices, meshes, rawSize });
  }}
  onError={(error) => reportError(error)}
  onCalibrate={({ scaleFactor, targetMm }) => {
    saveCalibration({ scaleFactor, targetMm });
  }}
/>
```

See [Data shapes](./data-shapes.md) for a complete paradata example and
[Components and helpers](./components.md) for the standalone HUD APIs.
