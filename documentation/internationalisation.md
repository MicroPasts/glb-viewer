# Internationalisation (i18n)

The viewer ships with 11 built-in languages matching `chrono-manifest`, full
right-to-left (RTL) layout support for Arabic, runtime custom locale
registration, and per-instance string overrides.

## Built-in locales

| Code | Language | Native label | Direction |
| --- | --- | --- | --- |
| `en` | English | English | `ltr` |
| `fr` | French | Français | `ltr` |
| `de` | German | Deutsch | `ltr` |
| `es` | Spanish | Español | `ltr` |
| `it` | Italian | Italiano | `ltr` |
| `cy` | Welsh | Cymraeg | `ltr` |
| `ar` | Arabic | العربية | `rtl` |
| `nl` | Dutch | Nederlands | `ltr` |
| `pt` | Portuguese | Português | `ltr` |
| `el` | Greek | Ελληνικά | `ltr` |
| `ja` | Japanese | 日本語 | `ltr` |

BCP-47 regional tags such as `fr-CA`, `cy-GB`, or `ar-EG` automatically match
their registered base language. When `locale` is Arabic (`ar`) or another RTL
locale, the viewer root sets `dir="rtl"`, `lang="ar"`, and
`data-viewer-locale="ar"`.

## React usage

### Controlled locale

```jsx
import React from 'react';
import { ModelViewer } from '@micropasts/glb-model-viewer';
import '@micropasts/glb-model-viewer/style.css';

export function LocalizedViewer() {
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

### Uncontrolled initial locale and overrides

Pass `initialLocale` to choose the starting language while letting the built-in
top-bar selector manage changes (persisted under `glb-model-viewer:locale` in
`localStorage`). Pass `messages` to override individual UI strings for a single
viewer instance:

```jsx
<ModelViewer
  modelUrl="/models/object.glb"
  initialLocale="cy"
  messages={{
    'topbar.export': 'Lawrlwytho',
    'topbar.measure': 'Mesur pellter',
  }}
/>
```

Set `showLocaleToggle={false}` when your host application already provides its
own language selector.

## Registering a custom locale

Partial dictionaries automatically fall back to English (`en`) for any omitted
keys:

```js
import { registerLocale } from '@micropasts/glb-model-viewer';

registerLocale(
  'ja',
  {
    'topbar.measure': '計測',
    'topbar.calibrate': '校正',
    'topbar.export': 'エクスポート',
  },
  { label: 'Japanese', nativeLabel: '日本語', dir: 'ltr' },
);
```

## Shadow DOM web component & `chrono-manifest` sync

The `<glb-model-viewer>` custom element supports `locale`, `initial-locale`,
`show-locale-toggle`, and JSON `messages` attributes, direct `el.locale` and
`el.messages` properties, and dispatches a bubbling, composed
`viewer-locale-change` event:

```html
<script type="module">
  import '@micropasts/glb-model-viewer/web-component';

  const viewer = document.querySelector('glb-model-viewer');

  // Push host locale (e.g. from chrono-manifest) into the 3D viewer
  viewer.locale = 'ar';

  // Optional two-way sync when show-locale-toggle is enabled
  viewer.addEventListener('viewer-locale-change', (event) => {
    console.log('Viewer locale changed to:', event.detail);
  });
</script>

<glb-model-viewer
  model-url="/models/object.glb"
  locale="fr"
  show-locale-toggle="false"
  style="display:block;width:100%;height:640px"
></glb-model-viewer>
```

See the [interactive configuration playground](../configuration.html) to switch
between all 11 languages live and copy the generated JSX.
