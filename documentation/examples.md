# Copyable examples

Try the [interactive configuration playground](../configuration.html) to toggle
viewer options and copy the resulting React configuration.

## Iframe embed

Use the hosted `embed.html` page without installing React or the viewer. Pass
the model URL as the `modelUrl` query parameter, URL-encoded as a single value:

```html
<iframe
  src="https://micropasts.github.io/glb-viewer/embed.html?modelUrl=https%3A%2F%2Fexample.org%2Fmodels%2Fobject.glb"
  title="3D model viewer"
  width="100%"
  height="600"
  allow="fullscreen; clipboard-write"
  allowfullscreen
></iframe>
```

In JavaScript, use `encodeURIComponent(modelUrl)` when constructing the iframe
URL, especially for model URLs with their own query parameters. Relative model
URLs resolve against the embed page, not the parent page. Only HTTP(S) URLs are
accepted. The model and any external glTF resources must be accessible to the
viewer and allow cross-origin requests (CORS). An HTTPS embed also requires
HTTPS model resources to avoid mixed-content blocking.

The embed fills the iframe and uses compact controls, including measurement,
calibration, rendering settings, export, fullscreen, and animation playback
when available. Measurements depend on the model's scale; use calibration when
its physical dimensions are not known. Model loading errors appear in the
viewer. The iframe needs an explicit height; fullscreen and clipboard access
also depend on browser and host-page permissions.

All examples assume a wrapping element with a real height. React examples also
import the bundled stylesheet once:

```jsx
import { ModelViewer } from '@micropasts/glb-model-viewer';
import '@micropasts/glb-model-viewer/style.css';
```

## Minimal

```jsx
<div style={{ height: 600 }}>
  <ModelViewer modelUrl="/models/object.glb" />
</div>
```

## Mobile augmented reality

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  knownMaxDimensionMm={240}
  enableAR
/>
```

The AR action appears on every viewer with `enableAR`, but only becomes active
when the browser supports immersive WebXR hit testing. Serve the page over
HTTPS (or localhost). Calibrated models use real-world metres; uncalibrated
models are labelled as unverified native scale.

## Catalog object with physical scale

```jsx
<div style={{ height: 'min(75vh, 760px)' }}>
  <ModelViewer
    modelUrl="/models/sphinx.glb"
    title="Sphinx of Hatshepsut"
    subtitle="Photogrammetry scan"
    knownMaxDimensionMm={520}
    fileName="hatshepsut-sphinx"
    fileSize="32.2 MB"
    initialTheme="light"
  />
</div>
```

## Clean embed

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  knownMaxDimensionMm={220}
  showHeader={false}
  showBottomToolbar={false}
  showScaleBar={false}
  showTelemetry={false}
  showParadata={false}
  enableMeasure={false}
  enableCalibrate={false}
  enableExport={false}
  enableFullscreen={false}
  showControlsToggle={false}
/>
```

## Controlled playlist

```jsx
const models = [
  { id: 'one', label: 'First object', modelUrl: '/models/one.glb', knownMaxDimensionMm: 120 },
  { id: 'two', label: 'Second object', modelUrl: '/models/two.glb', knownMaxDimensionMm: 310 },
];

function ObjectPlaylist() {
  const [model, setModel] = React.useState(models[0]);
  return (
    <div style={{ height: 720 }}>
      <ModelViewer
        {...model}
        title={model.label}
        playlist={models}
        showFilmstrip
        onSelectModel={setModel}
      />
    </div>
  );
}
```

## Branded colours and CSS

```jsx
<ModelViewer
  className="brand-viewer"
  style={{ border: '1px solid #155e75' }}
  modelUrl="/models/object.glb"
  logo={{
    src: '/museum-logo.svg',
    alt: 'Museum collection',
    href: '/',
    width: 96,
    height: 32,
  }}
  theme={{
    accent: '#0ea5e9',
    accentContrast: '#082f49',
    focus: '#38bdf8',
    surface: '#082f49',
    surfaceStrong: '#164e63',
    text: '#ecfeff',
    textMuted: '#a5f3fc',
    border: '#155e75',
  }}
/>
```

```css
.brand-viewer {
  border-radius: 12px;
}
```

## Paradata loaded from JSON

```jsx
const [record, setRecord] = React.useState(null);

React.useEffect(() => {
  fetch('/api/objects/EA74/paradata')
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then(setRecord);
}, []);

return <ModelViewer modelUrl="/models/scarab.glb" paradata={record} />;
```

## Custom annotation card

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  defaultAnnotations={annotations}
  renderAnnotationBody={(annotation) => (
    <article>
      <p>{annotation.body.summary}</p>
      <p>{annotation.body.tags.map((tag) => `#${tag}`).join(' ')}</p>
    </article>
  )}
/>
```

## Local decoders for offline deployment

```jsx
<ModelViewer
  modelUrl="/models/compressed.glb"
  dracoDecoderPath="/decoders/draco/"
  ktx2TranscoderPath="/decoders/basis/"
/>
```

Decoder paths are directory URLs ending in `/`, not filesystem paths.

## Capture application events

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  onLoad={(stats) => analytics.track('model_loaded', stats)}
  onCalibrate={(result) => saveCalibration(result)}
  onError={(error) => {
    console.error('Unable to load model', error);
    showErrorToast();
  }}
/>
```

## Internationalisation (11 languages & RTL)

```jsx
function LocalizedViewer() {
  const [locale, setLocale] = React.useState('fr');
  return (
    <div style={{ height: 640 }}>
      <ModelViewer
        modelUrl="/models/object.glb"
        title="Scarabée (EA74)"
        locale={locale}
        onLocaleChange={setLocale}
      />
    </div>
  );
}
```

Use `locale="ar"` for automatic RTL layout (`dir="rtl"`), pass `messages` for
per-instance string overrides, or register new languages via `registerLocale`.
See [Internationalisation](./internationalisation.md) for full details.

## Vertex colour modes and custom data

Use `vertexColorMode` and `vertexColorRamp` to configure **Vertex** view for
diagnostic elevation or curvature inspection, or pass `vertexColors` for custom
per-vertex visualisations (such as wear, confidence, or deviation maps):

```jsx
<ModelViewer
  modelUrl="/models/scarab.glb"
  vertexColorMode="curvature"
  vertexColorRamp={['#1d4ed8', '#06b6d4', '#22c55e', '#facc15', '#ef4444']}
/>
```

```jsx
<ModelViewer
  modelUrl="/models/scarab.glb"
  vertexColorRamp={['#0f172a', '#22d3ee', '#facc15']}
  vertexColors={({ geometry, vertexCount, bounds }) => {
    const pos = geometry.attributes.position;
    const minZ = bounds?.min.z ?? -1;
    const span = Math.max((bounds?.max.z ?? 1) - minZ, 1e-6);
    const scalars = new Float32Array(vertexCount);
    for (let i = 0; i < vertexCount; i++) {
      scalars[i] = (pos.getZ(i) - minZ) / span;
    }
    return scalars;
  }}
/>
```

In Shadow DOM HTML embeds, use `vertex-color-mode` and `vertex-color-ramp`:

```html
<glb-model-viewer
  model-url="/models/scarab.glb"
  vertex-color-mode="elevation"
  vertex-color-ramp="#1d4ed8, #06b6d4, #22c55e, #facc15, #ef4444"
></glb-model-viewer>
```

## Shadow DOM

```html
<script type="module">
  import '@micropasts/glb-model-viewer/web-component';
</script>

<glb-model-viewer
  model-url="/models/object.glb"
  title="Museum object"
  known-max-dimension-mm="240"
  locale="cy"
  show-scale-bar
  style="display:block;width:100%;height:700px;--gmv-accent:#f97316"
></glb-model-viewer>
```

See the live [React example](../react.html) ([source](../examples/react.jsx)),
the [Bootstrap 5 integration](../bootstrap.html), the
[full-controls Shadow DOM page](../examples/shadow-dom.html), and the
[few-controls Shadow DOM page](../examples/shadow-dom-minimal.html).
