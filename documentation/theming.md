# Themes and custom CSS

## React theme object

Semantic theme values are applied as CSS custom properties:

```jsx
<ModelViewer
  modelUrl="/models/artifact.glb"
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

Available tokens are `accent`, `accentContrast`, `focus`, `surface`,
`surfaceSubtle`, `surfaceStrong`, `text`, `textMuted`, `border`, `danger`, and
`success`.

## CSS custom properties

The same values can be set by a host stylesheet:

```css
.museum-viewer {
  --gmv-accent: #0ea5e9;
  --gmv-accent-contrast: #082f49;
  --gmv-surface: #082f49;
  --gmv-text: #ecfeff;
  --gmv-border: #155e75;
}
```

```jsx
<ModelViewer className="museum-viewer" modelUrl="/models/artifact.glb" />
```

For one-off rules, pass `style`, or target a custom class under `.gmv-root`.

## Shadow DOM

Custom properties inherit through a shadow boundary. For rule-based styling,
the web component exposes:

- `::part(container)` for the React mount container.
- `::part(viewer)` for the `.gmv-root` viewport.
- `viewer.styles = '...'` for styles appended inside the shadow root.
