# Accessibility Audit

Audit date: 2026-12-04

Remediation status: All items covered by the repeatable accessibility suite have been addressed on
2026-12-04. Run `npm run test:a11y`; the current baseline is 15 passing checks. The original findings
remain below as an audit history.

## Scope

Reviewed viewer components, styles, event handlers, canvas and overlay wrappers, and tests. The audit covered tooltips, ARIA semantics, keyboard and focus behavior, live regions, contrast, and target sizing.

## Critical

No critical issues found.

## Major

| Finding | Location | Standard | Impact |
| --- | --- | --- | --- |
| Tooltips are native `title`-only. There is no `role="tooltip"`, `aria-describedby`, focus handling, Escape dismissal, hover persistence, or trigger/tooltip relationship. | `src/components/ModelViewer/components/TopBar.jsx:89`, `src/components/ModelViewer/components/BottomToolbar.jsx:114`, `src/components/ModelViewer/components/AnimationTimeline.jsx:31`, `src/components/ModelViewer/components/ThemeToggle.jsx:10`, `src/components/ModelViewer/components/ScaleBarOverlay.jsx:253` | WCAG 1.4.13 Content on Hover or Focus | Keyboard users cannot reveal, hover over, or dismiss tooltip content. This affects nearly every icon action. |
| The 3D application is focusable but explicitly has no visible focus indication. Rendered focus produced no outline or replacement. | `src/components/ModelViewer/index.jsx:1854`, `ModelViewer` viewport | WCAG 2.4.7 Focus Visible; WCAG 2.4.11 Focus Not Obscured (Minimum) | Keyboard users cannot locate the current 3D interaction surface. |
| Focus is not restored after closing Telemetry, annotation cards, annotation drafts/edits, or active calibration/measurement banners. | `src/components/ModelViewer/components/TelemetryDrawer.jsx:25`, `src/components/ModelViewer/components/AnnotationOverlay.jsx:262`, `src/components/ModelViewer/components/AnnotationOverlay.jsx:414`, `src/components/ModelViewer/components/ToolBanners.jsx:61` | WCAG 2.4.3 Focus Order | Closing a panel can drop focus to the document body and break logical navigation. Paradata is the exception and restores focus correctly. |
| `role="toolbar"` is used without toolbar keyboard navigation. Arrow keys do not move between controls, and every button remains a separate Tab stop. The visually vertical model action rail does not expose a matching orientation. | `src/components/ModelViewer/components/TopBar.jsx:152`, `src/components/ModelViewer/components/BottomToolbar.jsx:102` | WCAG 2.1.1 Keyboard; WCAG 4.1.2 Name, Role, Value; WAI-ARIA Toolbar Pattern | Rendered verification showed ArrowDown leaving focus unchanged instead of moving between tools. |
| The default accent `#f59e0b` has only 2.15:1 contrast against white. Some secondary light-mode metadata uses `text-slate-400`, which is approximately 2.56:1 against white. | `src/style.css:11`, `src/style.css:53`, `src/style.css:76`, `src/components/ModelViewer/components/AnnotationOverlay.jsx:39`, `src/components/ModelViewer/components/ScaleBarOverlay.jsx:228` | WCAG 1.4.3 Contrast (Minimum); WCAG 1.4.11 Non-text Contrast | Accent text, focus rings, small metadata, and photoscale details can fall below 4.5:1 text or 3:1 non-text requirements. |
| Several desktop controls render below the 24×24 CSS-pixel minimum. Rendered examples included range tracks at 44×4, texture sliders at 170×16, unit buttons at 24×17.3, cancel at 51×18, and reset at 113×16.7. | `src/components/ModelViewer/components/BottomToolbar.jsx:282`, `src/components/ModelViewer/components/TextureFilters.jsx:16`, `src/components/ModelViewer/components/ToolBanners.jsx:87`, `src/components/ModelViewer/components/ToolBanners.jsx:61` | WCAG 2.5.8 Target Size (Minimum) | Small controls are difficult to operate on touch and motor-impaired input. |
| Several selected or active states are represented primarily by color. This includes shading, overlays, measurement units, and playback speed. | `src/components/ModelViewer/components/BottomToolbar.jsx:137`, `src/components/ModelViewer/components/ToolBanners.jsx:87`, `src/components/ModelViewer/components/AnimationTimeline.jsx:84` | WCAG 1.4.1 Use of Color | Color-deficient and monochrome users cannot reliably distinguish state. ARIA state helps screen-reader users but not sighted users who cannot perceive the color difference. |
| The unsupported AR action is natively `disabled`, so its explanatory title is unavailable to keyboard focus. | `src/components/ModelViewer/components/TopBar.jsx:398` | WCAG 1.4.13 Content on Hover or Focus; WCAG 2.1.1 Keyboard; WCAG 4.1.2 Name, Role, Value | Keyboard users cannot discover why AR is unavailable. A focusable `aria-disabled` control with a proper tooltip or description is needed. |

## Minor

| Finding | Location | Standard | Issue |
| --- | --- | --- | --- |
| Conditional targets do not exist while closed, despite persistent `aria-controls` references for Export, Telemetry, and Paradata. | `src/components/ModelViewer/components/TopBar.jsx:247`, `src/components/ModelViewer/components/TopBar.jsx:335`, `src/components/ModelViewer/components/TopBar.jsx:358` | WAI-ARIA 1.2 `aria-controls` | Some accessibility APIs cannot resolve the controlled element until it mounts. Keep a hidden target present or omit `aria-controls` while absent. |
| Export sets `aria-haspopup="true"` but exposes a `role="group"` rather than a menu or dialog. | `src/components/ModelViewer/components/TopBar.jsx:248`, `src/components/ModelViewer/components/TopBar.jsx:272` | WAI-ARIA popup semantics | Popup type and controlled content role do not match. Use disclosure semantics or implement menu/menuitem keyboard behavior. |
| Form controls suppress native outlines and rely on border-color changes for focus. The accent border can remain below 3:1 in light mode. | `src/components/ModelViewer/components/AnnotationOverlay.jsx:16`, `src/components/ModelViewer/components/ToolBanners.jsx:50`, `src/components/ModelViewer/components/AnimationTimeline.jsx:51` | WCAG 2.4.7 Focus Visible; WCAG 1.4.11 Non-text Contrast | Focus remains technically present but is weak and inconsistent. |
| Range controls expose native numeric values but not readable unit/value text. | `src/components/ModelViewer/components/BottomToolbar.jsx:272`, `src/components/ModelViewer/components/ToolBanners.jsx:152` | WCAG 4.1.2 Name, Role, Value | Screen readers announce bare numbers instead of values such as “45 degrees,” “100 percent,” or “1.2 exposure.” Use `aria-valuetext`. |
| Frequently changing loading text is wrapped in `aria-live="polite"` while a native progressbar is also present. | `src/components/ModelViewer/index.jsx:1864` | WCAG 4.1.3 Status Messages | Progress changes may be announced repeatedly during slower downloads. Limit separate live announcements to start/completion and let the progressbar convey value. |
| The annotation pin container has `aria-label` on a generic `div` without a landmark or group role. | `src/components/ModelViewer/components/AnnotationOverlay.jsx:214` | ARIA naming rules | The container name may be ignored even though individual pin names remain available. |
| “Generating preview…” lacks a live status role; only the error state has one. | `src/components/ModelViewer/components/PlaylistFilmstrip.jsx:21` | WCAG 4.1.3 Status Messages | Thumbnail generation state is not announced consistently. |
| `aria-keyshortcuts="W"` is advertised for Wire, but the keyboard hook does not implement `W`. | `src/components/ModelViewer/components/BottomToolbar.jsx:165`, `src/components/ModelViewer/hooks/useViewerHotkeys.js:65` | WCAG 4.1.2 Name, Role, Value | The accessibility API promises a keyboard action that does not exist. |
| Tests cover names and Paradata focus but not tooltips, toolbar arrow navigation, focus return, target sizing, contrast, or live-region behavior. | `tests/components.test.jsx`, `tests/tailwind.test.js` | Testing coverage | Accessibility regressions in these areas can pass the current suite. |

## Confirmed Good

- Controls use native buttons, inputs, selects, and links.
- Rendered controls had accessible names.
- Decorative SVGs are hidden from assistive technology.
- Keyboard orbit shortcuts are restricted to the focused viewport.
- Paradata implements focus trapping and focus restoration.
- Loading/error regions, pressed/expanded states, and most named groups are present.
- Rendered compact rails contained no unnamed controls or visible decorative SVGs.

## Suggested Remediation Order

1. Replace title-only tooltips with an accessible `role="tooltip"` component.
2. Add visible focus styling to the 3D viewport and all form controls.
3. Implement focus return for Telemetry and annotation/tool panels.
4. Implement WAI-ARIA toolbar keyboard navigation or change the toolbar roles to ordinary groups.
5. Increase target sizes and contrast, especially sliders and compact text buttons.
6. Add `aria-valuetext`, repair popup semantics, and reduce noisy live-region updates.
7. Add automated tests for tooltip/focus behavior, target dimensions, and contrast tokens.
