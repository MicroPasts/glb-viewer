# Troubleshooting and deployment

## Fetch and CORS failures

Pass `onError` while integrating:

```jsx
<ModelViewer
  modelUrl="https://assets.example/object.glb"
  onError={(error) => {
    console.error('Model load failed', error);
  }}
/>
```

Check the Network and Console panels for redirects, authentication responses,
HTML error pages, mixed-content errors, blocked textures and missing external
glTF buffers. Serve the app over HTTP(S), not `file://`.

For cross-origin assets, configure `Access-Control-Allow-Origin` on every model,
buffer and texture response. Canvas screenshots and video capture can fail if a
cross-origin texture taints the canvas.

## Draco and KTX2

The default CDN decoder directories are:

```text
https://www.gstatic.com/draco/versioned/decoders/1.5.7/
https://www.gstatic.com/basis-universal/versioned/2021-04-15-ba1c3e4/
```

For self-hosting:

```sh
mkdir -p public/decoders/draco public/decoders/basis
cp node_modules/three/examples/jsm/libs/draco/draco_decoder.js \
   node_modules/three/examples/jsm/libs/draco/draco_wasm_wrapper.js \
   node_modules/three/examples/jsm/libs/draco/draco_decoder.wasm \
   public/decoders/draco/
cp node_modules/three/examples/jsm/libs/basis/basis_transcoder.js \
   node_modules/three/examples/jsm/libs/basis/basis_transcoder.wasm \
   public/decoders/basis/
```

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  dracoDecoderPath="/decoders/draco/"
  ktx2TranscoderPath="/decoders/basis/"
/>
```

These paths are public directory URLs ending in `/`. Serve WASM with
`application/wasm` where possible and allow workers/WebAssembly in CSP.

## Blank viewer or no WebGL

- Give the host width and height greater than zero.
- Confirm WebGL and hardware acceleration are available.
- Inspect Console for renderer initialization or context-loss errors.
- Avoid mounting many simultaneous viewers; each viewer owns WebGL resources.
- Unmount viewers that are no longer visible.

`onError` covers model-loading failures, not every possible WebGL or
context-loss event.

On iPhone/iPad and iPadOS browsers, the viewer automatically uses a
constrained rendering profile: one WebGL context, 1× pixel ratio, antialiasing
disabled, a 4-megapixel backing-store cap, 30fps non-XR rendering, no separate
WebGL orientation-gizmo renderer, and no WebGL playlist-thumbnail generation.
This trades some reflection/thumbnail fidelity for stability on devices with
strict WebGL context and memory limits. A temporary context interruption is
handled as a paused/restored state rather than repeatedly recreating the
renderer.

## Physical scale appears wrong

The preferred source is a known physical maximum dimension:

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  knownMaxDimensionMm={318}
/>
```

Without it, `defaultUnitScale` is applied and checked against
`sanityRangeMm`. Set `defaultUnitScale={null}` to require manual calibration.
Perspective scale varies with depth; orthographic projection gives a more
consistent apparent pixels-per-unit relationship.

## Controlled annotations do not update

When `annotations` is provided, the viewer is controlled. Update the array from
the create/update/delete callbacks in the host. Creation callbacks can return
the saved annotation; update callbacks must preserve its ID.

```jsx
onUpdateAnnotation={async (updated) => {
  const saved = await api.save(updated);
  setAnnotations((items) =>
    items.map((item) => item.id === saved.id ? saved : item)
  );
  return saved;
}}
```

## Playlist shows thumbnails but metadata stays unchanged

The playlist is controlled. On selection, update the active model and all
metadata that belongs to it:

```jsx
onSelectModel={(model) => {
  setActive({
    modelUrl: model.modelUrl,
    title: model.title,
    knownMaxDimensionMm: model.knownMaxDimensionMm,
    paradata: model.paradata ?? null,
  });
}}
```

## Unlit scans, Vertex view, and high-poly wireframes

- **Missing vertex normals on photogrammetry scans**: If a GLB mesh is exported without `NORMAL` attributes (common for unlit scans), `ModelViewer` automatically runs `computeVertexNormals()` on load so **Clay**, **Relief**, **Normals**, and `vertexColorMode="curvature"` render smoothly without re-exporting the asset.
- **Vertex view shows neutral gray**: In the default `vertexColorMode="auto"`, **Vertex** view displays embedded `COLOR_0` attributes or lazily samples `material.map` + `uv` on CPU. Sampling falls back to neutral gray if the asset has no `COLOR_0` and uses a cross-origin texture without CORS headers or a GPU-compressed KTX2 texture whose pixels are not CPU-readable. Pass `vertexColorMode="elevation"`, `vertexColorMode="curvature"`, or custom `vertexColors` for diagnostic colouring on those assets.
- **Wireframe visibility on dense meshes**: Enabling **Wire** renders a contrasting semi-transparent cyan wireframe overlay on top of the active shaded surface (with `polygonOffset` to avoid z-fighting) so topology remains legible on high-poly photogrammetry scans.

## Export or recording is unavailable

PNG and WebM export require a canvas that is not tainted by blocked
cross-origin textures. WebM additionally requires a browser with
`captureStream` and `MediaRecorder` support for `video/webm`.

## AR action is disabled

`enableAR` exposes the action, but immersive WebXR must be supported before it
becomes active. Serve the page over HTTPS or localhost, allow camera permission,
and use a browser/device with immersive AR hit testing. The action remains
focusable with an explanatory tooltip when unsupported.

Models with `knownMaxDimensionMm` or an active calibration use verified
real-world scale in AR. Unscaled models use native glTF units and display an
explicit unverified-scale message.

## Accessibility checks fail

Run:

```sh
npm run test:a11y
```

Use the [Accessibility guide](./accessibility.md) for custom controls and host
overlays. Do not replace the viewer's focus outlines with `outline: none`
without an equivalent visible indicator.

## Keyboard and mouse controls

| Input | Action |
| --- | --- |
| Double-click a surface | Focus camera on that point |
| Double-click the background | Reset to fit view |
| Arrow keys | Orbit |
| Shift + arrow keys | Pan |
| `+` / `-` | Zoom |
| `M` | Measurement |
| `C` | Calibration |
| `P` | Projection |
| `G` | Scale grid |
| `R` | Auto-rotate |
| `F` | Reset camera |
| Escape | Cancel active point, menu or dialog |
