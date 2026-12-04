# Getting started

## Choose an integration

| Environment | Entry point | Styles |
| --- | --- | --- |
| React/Vite/Next-compatible client component | `@micropasts/glb-model-viewer` | Import `@micropasts/glb-model-viewer/style.css` |
| Static site or non-React host | `@micropasts/glb-model-viewer/web-component` | Embedded in the shadow root |

## Install

```bash
npm install @micropasts/glb-model-viewer react react-dom three
```

## React

```jsx
import { ModelViewer } from '@micropasts/glb-model-viewer';
import '@micropasts/glb-model-viewer/style.css';

export function Artifact() {
  return (
    <div style={{ height: 640, width: '100%' }}>
      <ModelViewer
        modelUrl="/models/artifact.glb"
        title="Bronze object"
        knownMaxDimensionMm={240}
        initialTheme="dark"
      />
    </div>
  );
}
```

Serve the model from the same origin or enable CORS for cross-origin assets.
Draco and KTX2 decoder paths can be configured with `dracoDecoderPath` and
`ktx2TranscoderPath`.

## No framework

Import the Shadow DOM entry once, then use the custom element:

```html
<script type="module">
  import '@micropasts/glb-model-viewer/web-component';
</script>

<glb-model-viewer
  model-url="/models/artifact.glb"
  title="Bronze object"
  known-max-dimension-mm="240"
  initial-theme="dark"
  style="height:640px"
></glb-model-viewer>
```

No external stylesheet is required for the web-component entry.

## Parent sizing

The viewer fills its parent. Give that parent both a nonzero width and height:

```css
.viewer-host {
  width: 100%;
  height: min(75vh, 760px);
}
```

## Asset and decoder URLs

Serve the app and model over HTTP(S). Models, external buffers, textures and
decoder files on another origin need appropriate CORS headers. Paths configured
with `dracoDecoderPath` and `ktx2TranscoderPath` are directory URLs and should
end with `/`.

## Production checklist

1. Confirm the model returns the expected binary or glTF JSON response.
2. Configure a physical dimension or accept unscaled display.
3. Self-host decoders when the deployment must work offline.
4. Test WebGL, memory and download size on the lowest-spec intended device.
5. Add `onError` during integration so failed assets are visible to your app.
6. Review the [Accessibility guide](./accessibility.md) and test keyboard, zoom,
   reflow, contrast, and custom overlays in the host page.

## Next steps

- See [Configuration](./configuration.md) for every `ModelViewer` prop.
- See [Examples](./examples.md) for copyable integration patterns.
- See [Accessibility](./accessibility.md) for keyboard, screen-reader, focus,
  touch target, contrast, and AR guidance.
- See [Data shapes](./data-shapes.md) for playlist, annotation and paradata JSON.
- See [Shadow DOM](./shadow-dom.md) for attribute and event details.
