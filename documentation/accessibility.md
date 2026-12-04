# Accessibility

The viewer is designed to be operable with keyboard, pointer, touch, and
assistive technology. This section describes the public guarantees and the
integration responsibilities that remain with the host application.

## Keyboard operation

Focus the 3D viewport to use:

| Input | Action |
| --- | --- |
| Arrow keys | Orbit |
| Shift + arrow keys | Pan |
| `+` / `-` | Zoom |
| `M` | Toggle measurement |
| `C` | Toggle calibration |
| `P` | Toggle projection |
| `G` | Toggle scale grid |
| `R` | Toggle auto-rotation |
| `F` | Fit to view |
| Escape | Cancel the active point, menu, or dialog |

Toolbar buttons support normal Tab activation plus arrow, Home, and End
navigation. Focus indicators remain visible at compact and desktop sizes.
Dialogs return focus to the control that opened them.

## Screen-reader behavior

- Interactive controls use native buttons, inputs, selects, links, and
  disclosure elements.
- Toggle and disclosure state is exposed with `aria-pressed` and
  `aria-expanded`.
- Compact rails, drawers, measurement controls, AR placement, telemetry, and
  animation playback have named groups or regions.
- Loading and error states use status/progress/alert semantics.
- Shading and projection changes are announced without announcing every orbit
  or drag update.
- Decorative SVGs, the orientation gizmo, and projected measurement badges
  are hidden from assistive technology where their information is exposed
  elsewhere.
- Tooltips appear on hover or focus, remain hoverable, and dismiss with Escape.
  Their `role="tooltip"` is connected to the trigger with `aria-describedby`.

## Pointer and touch

Compact rails support vertical touch scrolling with momentum and are contained
so rail scrolling does not control the model. The compact rail layout is also
used on coarse-pointer touch devices up to 1366px wide, including iPad portrait
and landscape. Interactive targets are at least
24×24 CSS pixels. Sliders include readable `aria-valuetext` values with units.

## Contrast and theming

The supplied `theme` accent affects active buttons, icons, focus indicators,
sliders, photoscale elements, and AR placement. Light mode derives a darker
readable accent for text and focus contrast while retaining the selected
background accent. Test custom themes against the host surfaces:

- Normal text: 4.5:1 minimum.
- Large text: 3:1 minimum.
- UI boundaries, focus indicators, and selected-state indicators: 3:1 minimum.

Do not communicate active state only through color. The viewer also exposes ARIA
state and text labels, and custom integrations should preserve those cues.

## AR accessibility

`enableAR` shows the AR action even on unsupported devices, using
`aria-disabled` and an explanatory tooltip so keyboard users can discover why
it is unavailable. During an AR session, the normal HUD is hidden and the
placement panel announces surface detection, placement, scale certainty, and
the Exit action.

WebXR remains dependent on HTTPS/localhost, camera permission, a compatible
browser/device, and hit testing. There is no USDZ fallback.

## Host integration responsibilities

- Give the viewer a nonzero, responsive height.
- Do not remove the viewport focus indicator in host styles.
- Supply meaningful titles and annotation content.
- Keep additional overlays outside the viewer's keyboard focus path unless
  they are interactive.
- Provide equivalent information for custom `children` overlays.
- Preserve CORS and loading/error feedback.
- Test your application with keyboard-only use, zoom, reflow, light/dark modes,
  and the supported mobile browsers.

## Automated regression test

Run:

```sh
npm run test:a11y
```

The suite covers accessible names and native controls, ARIA states and control
relationships, decorative icons, toolbar navigation, tooltip focus/Escape
behavior, viewport focus visibility, target sizing, slider value text, live
regions, disabled-state discoverability, and contrast tokens. The audit history
is recorded in the repository at `audits/accessibility-audit-2026-12-04.md`.
