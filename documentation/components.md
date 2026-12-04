# Components and helpers

The main package exports the full viewer plus controlled HUD components and
annotation utilities. Standalone HUD components do not create a Three.js
renderer; the host supplies state and event handlers.

```jsx
import {
  ModelViewer,
  TopBar,
  BottomToolbar,
  TelemetryDrawer,
  ParadataDrawer,
  ScaleBarOverlay,
  AnimationTimeline,
  AnnotationOverlay,
  ThemeToggle,
  formatDistance,
  normalizeAnnotation,
  normalizeAnnotationList,
  toW3CWebAnnotations,
  encodeAnnotationsHash,
  decodeAnnotationsHash,
} from '@micropasts/glb-model-viewer';
import '@micropasts/glb-model-viewer/style.css';
```

Render standalone HUD components under `.gmv-root`; add `.dark` for dark mode.

## `ScaleBarOverlay`

```jsx
<div className="gmv-root dark">
  <ScaleBarOverlay
    pixelsPerMm={1.2}
    isUnscaled={false}
    measureUnit="cm"
    allowReferenceToggle
  />
</div>
```

| Prop | Type | Default |
| --- | --- | --- |
| `pixelsPerMm` | `number` | Required |
| `isUnscaled` | `boolean` | Required |
| `measureUnit` | `"mm" \| "cm" \| "in"` | `"mm"` |
| `allowReferenceToggle` | `boolean` | `true` |

## `AnnotationOverlay`

| Props | Type | Default |
| --- | --- | --- |
| `annotations` | `Annotation[]` | `[]` |
| `projectedPins` | `ProjectedPin[]` | `[]` |
| `selectedId` | `string \| null` | `null` |
| `onSelect` | `(annotation \| null) => void` | `undefined` |
| `draftAnchor` | draft target/camera or `null` | `null` |
| `onCancelDraft` | `() => void` | `undefined` |
| `onSaveDraft` | `(draft) => void \| Promise<void>` | `undefined` |
| `canCreate`, `canEdit`, `canDelete` | booleans | `false` |
| `onUpdate`, `onDelete` | callback(s) | `undefined` |
| `renderAnnotationBody` | callback | `null` |
| `showTourBar` | boolean | `true` |

## `TelemetryDrawer`

| Props | Purpose |
| --- | --- |
| `id` | Optional controlled ID for `aria-controls` wiring. |
| `isOpen`, `onClose` | Visibility and close handler. |
| `formattedDims` | Display-ready bounding-box dimensions. |
| `isUnscaled`, `scaleSource` | Calibration status. |
| `stats` | `MeshStats`. |
| `fileName`, `fileSize` | Optional asset metadata. |
| `measurements` | `{ id, rawDistance }[]`. |
| `onClearMeasurements` | Clears host measurement state. |
| `formatDistanceFn` | Formats raw distances. |

## `ParadataDrawer`

```jsx
<ParadataDrawer isOpen={open} onClose={() => setOpen(false)} paradata={record} />
```

`ParadataDrawer` accepts an optional `id` for disclosure relationships. Closing
the dialog restores focus to the element that opened it.

## `AnimationTimeline`

Required props are `animations`, `activeClipIndex`, `onSelectClip`, `isPlaying`,
`onTogglePlay`, `currentTime`, `duration`, `onScrub`, `playbackSpeed`, and
`onChangeSpeed`. The host owns the Three.js animation mixer.

## `ThemeToggle`

```jsx
<ThemeToggle theme={theme} onToggleTheme={() => setTheme(toggleTheme(theme))} />
```

## `BottomToolbar`

The host supplies React state and setters:

- `shadingMode`, `setShadingMode`
- `wireframe`, `setWireframe`
- `clipEnabled`, `setClipEnabled`
- `showGrid`, `setShowGrid`
- `showBBox`, `setShowBBox`
- `autoRotate`, `setAutoRotate`
- `projectionMode`, `switchProjection`, `setCameraView`
- `lightAngle`, `setLightAngle`
- `envIntensity`, `setEnvIntensity`
- `exposure`, `setExposure`
- `bgColor`, `setBgColor`
- Optional `textureFilters`, `showPlaylist`, `playlistId`,
  `playlistExpanded`, and `onTogglePlaylist` props for compact texture and
  playlist drawers

## `TopBar`

`TopBar` is a fully controlled toolbar. Supply its active-state booleans,
feature flags, export statuses, and all corresponding `onToggle`, sharing and
export callbacks. See `TopBarProps` in the package declarations for the exact
TypeScript signatures.

For AR, pass `enableAR`, capability state `arSupported`, active state
`arActive`, and `onToggleAR`. Keep the button mounted on unsupported devices so
its `aria-disabled` explanation remains keyboard-discoverable.

## Accessibility behavior

See the [Accessibility guide](./accessibility.md). Standalone components retain
the same named regions, native controls, tooltips, pressed/expanded state, and
minimum target behavior as the full viewer. Hosts must preserve focus movement
and callbacks when composing them.

## Annotation helpers

```js
const normalized = normalizeAnnotation(w3cAnnotation);
const list = normalizeAnnotationList(rawAnnotations);
const webAnnotations = toW3CWebAnnotations(list, '/models/object.glb');
const hash = encodeAnnotationsHash(list);
const restored = decodeAnnotationsHash(window.location.hash);
```

## Distance helper

```js
const label = formatDistance(rawDistance, {
  isUnscaled: false,
  customScaleFactor: 1.25,
  measureUnit: 'mm',
  compact: true,
});
```
