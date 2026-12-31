# Data shapes

## `PlaylistModel`

Each playlist entry selects a model and may replace its display metadata,
scale, annotations and paradata.

```js
const model = {
  id: 'scarab',
  label: 'Scarab',
  modelUrl: '/models/scarab.glb',
  title: 'Scarab sculpture (EA74)',
  subtitle: 'Diorite • British Museum',
  badge: 'GLB',
  fileName: 'scarab.glb',
  fileSize: '48.5 MB',
  knownMaxDimensionMm: 1535,
  annotations: [],
  paradata: record,
};
```

## Native annotation

```js
const annotation = {
  id: 'mark-1',
  target: {
    position: [1.5, 2.1, -0.4],
    normal: [0.2, 0.9, 0.1],
    meshName: 'Object',
  },
  camera: {
    position: [5, 4, 8],
    target: [1.5, 2.1, -0.4],
    projection: 'perspective',
  },
  body: {
    title: 'Tool mark',
    summary: 'Fine incised line near the base.',
    category: 'manufacture',
    tags: ['tool mark', 'incision'],
    author: 'Conservator',
    createdAt: '2026-01-18T12:00:00Z',
  },
  style: { color: '#f59e0b' },
};
```

Supported categories are `note`, `damage`, `iconography`, `inscription`, and
`manufacture`.

## Paradata

```js
const record = {
  title: 'Object processing record',
  recordId: 'OBJECT-001',
  objectMetadata: [
    { label: 'Collection', value: 'Example Museum' },
    { label: 'Material', value: 'Stone' },
    { label: 'Height', value: '318 mm' },
  ],
  processingSummary: {
    fields: [
      { label: 'Software', value: 'RealityCapture' },
      { label: 'Capture date', value: '2026-01-18' },
    ],
    ratings: [
      { label: 'Surface complexity', value: 'Medium' },
    ],
  },
  textureMaps: [
    {
      name: 'Base colour',
      statuses: ['MEASURED'],
      notes: 'Unmodified embedded JPEG.',
    },
  ],
  assessment: [
    { label: 'Condition', value: 'Stable' },
  ],
  labNotes: 'Captured on a turntable with a calibrated scale.',
  captureTolerances: [
    { label: 'Accuracy', value: 'Not independently assessed' },
  ],
  acquisitionChunks: [
    {
      chunk: 'Turntable pass 1',
      exposure: '1/125',
      opticsAndFocus: '50 mm, f/8',
      rotationalSteps: 72,
      images: 72,
    },
  ],
  derivedAssets: {
    software: 'RealityCapture',
    assets: [
      {
        asset: 'Web model',
        mesh: 'Decimated mesh',
        alignment: 'Complete',
        tiePoints: 120000,
        vertices: 800000,
        faces: 1600000,
        filename: 'object.glb',
        format: 'GLB',
        size: '82 MB',
        downloadUrl: '/models/object.glb',
      },
    ],
  },
  extraSections: [
    {
      title: 'Conservation note',
      fields: [{ label: 'Handler', value: 'Conservation team' }],
      notes: 'No intervention during imaging.',
    },
  ],
};
```

All sections are optional. Validate external `downloadUrl` values as trusted
links before placing them in this data structure.

## Callback payloads

```ts
type MeshStats = {
  triangles: number;
  vertices: number;
  meshes: number;
  rawSize: { x: number; y: number; z: number };
};

type CalibrationResult = {
  scaleFactor: number;
  targetMm: number;
};
```

## Mutation callbacks

Create/update callbacks receive a normalized `Annotation`. They may return an
`AnnotationInput`, return nothing, or return a promise. If a returned annotation
does not retain the original ID during update, the result is rejected.

## Vertex colour inputs

The `vertexColors` prop accepts raw vertex colour buffers, normalized `[0..1]`
scalar arrays (mapped through `vertexColorRamp`), per-mesh dictionaries, or a
callback invoked lazily per mesh when **Vertex** view is active:

```ts
type VertexColorMode = 'auto' | 'embedded' | 'texture' | 'elevation' | 'curvature';

type VertexColorData = Float32Array | number[] | THREE.BufferAttribute;

interface VertexColorMeshContext {
  mesh: THREE.Mesh;
  name: string;
  index: number;
  geometry: THREE.BufferGeometry;
  vertexCount: number;
  bounds: THREE.Box3 | null;
}

type VertexColorProvider = (
  context: VertexColorMeshContext
) => VertexColorData | null | undefined;

type VertexColorsInput =
  | VertexColorData
  | Record<string, VertexColorData>
  | VertexColorProvider;
```

Accepted array lengths for a mesh with `vertexCount` vertices:

- `vertexCount * 3`: linear RGB triplets (`[r, g, b, ...]`, values in `0..1`).
- `vertexCount * 4`: linear RGBA quads (`[r, g, b, a, ...]`, values in `0..1`).
- `vertexCount`: scalar values clamped to `[0, 1]` and interpolated across `vertexColorRamp`.
- `THREE.BufferAttribute`: `itemSize` of `3` or `4` matching `vertexCount`.

For multi-mesh models, pass a `Record<string, VertexColorData>` keyed by
`mesh.name` (or string mesh index `'0'`, `'1'`, ...) or a provider function. If
a provider returns `null` or `undefined` for a mesh, that mesh falls back to
`vertexColorMode`.
