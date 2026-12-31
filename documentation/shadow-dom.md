# Shadow DOM web component

The web-component entry renders the normal React viewer inside an open shadow
root and embeds its stylesheet. It is suitable for a CMS, static page, or
non-React host.

```html
<script type="module">
  import '@micropasts/glb-model-viewer/web-component';
</script>

<glb-model-viewer
  model-url="/models/artifact.glb"
  title="Artifact"
  subtitle="Museum scan"
  badge="GLB"
  logo-src="/museum-logo.svg"
  logo-alt="Museum collection"
  logo-href="/"
  known-max-dimension-mm="240"
  initial-theme="dark"
  show-scale-bar
  enable-measure
  enable-ar
  style="display:block;width:100%;height:640px"
></glb-model-viewer>
```

React, React DOM and Three.js remain peer dependencies when consumed from a
package build.

## All supported attributes

String and numeric attributes:

| Attribute | React prop |
| --- | --- |
| `model-url` | `modelUrl` |
| `title`, `subtitle`, `badge` | Heading values |
| `logo-src`, `logo-alt`, `logo-href` | `logo` image, alternative text and link |
| `file-name`, `file-size` | `fileName`, `fileSize` |
| `back-url` | `backUrl` |
| `known-max-dimension-mm` | `knownMaxDimensionMm` |
| `default-unit-scale` | `defaultUnitScale` |
| `initial-background` | `initialBackground` |
| `initial-theme` | `initialTheme` |
| `locale`, `initial-locale` | `locale`, `initialLocale` |
| `messages` | JSON object merged into `messages` overrides |
| `draco-decoder-path` | `dracoDecoderPath` |
| `ktx2-transcoder-path` | `ktx2TranscoderPath` |
| `vertex-color-mode` | `vertexColorMode` (`auto`, `embedded`, `texture`, `elevation`, `curvature`) |
| `vertex-color-ramp` | `vertexColorRamp` (comma-separated CSS colours or JSON string array) |

Boolean attributes:

| Attributes | React props |
| --- | --- |
| `show-header`, `show-bottom-toolbar`, `show-scale-bar` | Display controls |
| `show-reference-objects`, `show-animation-timeline` | Supplemental controls |
| `show-theme-toggle`, `show-locale-toggle`, `show-telemetry`, `show-paradata` | Header panels and language selector |
| `show-controls-toggle`, `show-filmstrip` | Clean view and playlist |
| `desktop-rail-controls` | Compact rails and expandable rendering panels on desktop |
| `collapsible-title-card`, `initial-title-card-collapsed`, `title-card-collapsed` | Title card collapse/expand mode and state |
| `enable-texture-filters`, `enable-measure`, `enable-calibrate` | Inspection tools |
| `enable-export`, `enable-fullscreen`, `enable-ar`, `enable-deep-link` | Distribution and mobile AR tools |
| `show-annotations`, `show-annotation-tour` | Annotation display |
| `enable-annotation-create`, `enable-annotation-edit`, `enable-annotation-delete` | Annotation mutation |

A boolean attribute is enabled by presence. Use an explicit string value of
`false` to disable it:

```html
<glb-model-viewer show-scale-bar="false"></glb-model-viewer>
```

`desktop-rail-controls` is the web-component equivalent of
`desktopRailControls`. Title card collapse/expand can be configured with
`collapsible-title-card`, `initial-title-card-collapsed`, and
`title-card-collapsed` (and listens for `viewer-title-card-change`). The title card supports the `badge` attribute. For
independent logo width and height, assign a complete `logo` object through the
element's `props` property:

```js
viewer.props = {
  logo: {
    src: '/museum-logo.svg',
    alt: 'Museum collection',
    width: 96,
    height: 32,
  },
};
```

## Complex props and callbacks

Playlists, paradata, annotations, custom `vertexColors`, theme objects,
children-like custom UI and callbacks cannot be represented as HTML attributes.
Assign them through the `props` property:

```js
const viewer = document.querySelector('glb-model-viewer');

viewer.props = {
  playlist: models,
  annotations,
  paradata: record,
  vertexColorMode: 'curvature',
  vertexColorRamp: ['#1d4ed8', '#06b6d4', '#22c55e', '#facc15', '#ef4444'],
  vertexColors: ({ vertexCount }) => new Float32Array(vertexCount).fill(0.5),
  className: 'catalog-viewer',
  theme: {
    accent: '#38bdf8',
    accentContrast: '#082f49',
    surface: '#082f49',
  },
  onSelectModel(model) {
    viewer.props = {
      ...viewer.props,
      modelUrl: model.modelUrl,
      title: model.title,
      paradata: model.paradata ?? null,
    };
  },
};
```

Attribute props and JavaScript props are merged, with `viewer.props` winning.

## Events

Events are composed and bubble from the custom element:

```js
viewer.addEventListener('viewer-load', (event) => {
  console.log(event.detail.triangles);
});

viewer.addEventListener('viewer-error', (event) => {
  reportFailure(event.detail);
});

viewer.addEventListener('viewer-calibrate', (event) => {
  saveScale(event.detail);
});

viewer.addEventListener('viewer-select-model', (event) => {
  console.log(event.detail);
});

viewer.addEventListener('viewer-locale-change', (event) => {
  console.log('Locale switched to:', event.detail);
});

viewer.addEventListener('viewer-title-card-change', (event) => {
  console.log('Title card collapsed:', event.detail);
});
```

You can also set the active locale or translation overrides directly on the
element (for example, to synchronize with `chrono-manifest`):

```js
viewer.locale = 'ar';
viewer.messages = { 'topbar.export': 'تصدير مخصص' };
```

## Shadow-root styling

Custom properties inherit into the shadow root:

```css
glb-model-viewer {
  --gmv-accent: #38bdf8;
  --gmv-accent-contrast: #082f49;
  --gmv-surface: #082f49;
}
```

Two CSS parts are exposed:

```css
glb-model-viewer::part(container) { border-radius: 12px; }
glb-model-viewer::part(viewer) { border: 1px solid #155e75; }
```

For rules requiring selectors inside the viewer:

```js
viewer.styles = `
  .gmv-root .gmv-top-actions {
    border-radius: 2px;
  }
`;
```

The `styles` string is appended inside the shadow root after the viewer
stylesheet.
