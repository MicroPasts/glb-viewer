import { useId, useState } from 'react';
import AccessibleTooltip from './AccessibleTooltip';
import { useRovingToolbar } from '../hooks/useRovingToolbar';
import { BG_PRESETS } from '../utils/threeHelpers';

const SHADING_MODES = [
    { id: 'pbr', label: 'PBR' },
    { id: 'relief', label: 'Relief' },
    { id: 'sculpt', label: 'Clay' },
    { id: 'normals', label: 'Normals' },
    { id: 'vertex', label: 'Vertex' },
];

const CAMERA_VIEWS = [
    { id: 'iso', label: 'Iso' },
    { id: 'front', label: 'Front' },
    { id: 'top', label: 'Top' },
    { id: 'side', label: 'Side' },
];

export default function BottomToolbar({
    shadingMode,
    setShadingMode,
    wireframe,
    setWireframe,
    clipEnabled,
    setClipEnabled,
    showGrid,
    setShowGrid,
    showBBox,
    setShowBBox,
    autoRotate,
    setAutoRotate,
    projectionMode,
    switchProjection,
    setCameraView,
    lightAngle,
    setLightAngle,
    exposure,
    setExposure,
    envIntensity,
    setEnvIntensity,
    bgColor,
    setBgColor,
    textureFilters = null,
    showPlaylist = false,
    playlistId,
    playlistExpanded = false,
    onTogglePlaylist,
}) {
    const panelId = useId();
    const [activePanel, setActivePanel] = useState(null);
    const handleToolbarKeyDown = useRovingToolbar();

    const pillWellClass =
        'gmv-toolbar-group flex items-center gap-1 bg-slate-100/80 border-slate-200/80 dark:bg-slate-950/60 dark:border-slate-800/60 p-1 rounded-xl border';

    const overlayBtnClass = (isActive, activeStyles = 'bg-amber-500/20 text-amber-800 border-amber-500/50 dark:text-amber-300 dark:border-amber-500/40') =>
        `px-2 py-1.5 rounded-lg font-medium border transition ${
            isActive
                ? activeStyles
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300/80 dark:bg-slate-800/50 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-700/60'
        }`;

    const compactTools = [
        ...(showPlaylist ? [{
            id: 'playlist',
            label: 'Playlist',
            icon: <><rect x="3" y="5" width="14" height="14" rx="2" /><path d="m17 9 4 3-4 3z" /></>,
        }] : []),
        {
            id: 'material',
            label: 'Appearance',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 0v18M3 12h18" />,
        },
        {
            id: 'overlays',
            label: 'Overlays',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />,
        },
        {
            id: 'camera',
            label: 'Camera',
            icon: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7h3l2-2h6l2 2h3v12H4z" /><circle cx="12" cy="13" r="3" /></>,
        },
        {
            id: 'lighting',
            label: 'Lighting',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6L7 7m10 10l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M16 12a4 4 0 11-8 0 4 4 0 018 0z" />,
        },
    ];
    if (textureFilters) {
        compactTools.splice(4, 0, {
            id: 'texture',
            label: 'Texture',
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 5h16v14H4zM4 9h16M9 5v14m6-14v14" />,
        });
    }

    return (
        <nav
            aria-label="Viewport rendering and camera controls"
            className={`gmv-bottom-toolbar pointer-events-auto max-w-6xl w-full mx-auto bg-white/90 text-slate-800 border-slate-200/90 dark:bg-slate-900/90 dark:text-slate-300 dark:border-slate-800/80 border rounded-xl p-1.5 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-xs ${activePanel ? 'gmv-compact-panel-open' : ''}`}
        >
            <div className="gmv-compact-tool-rail" role="toolbar"
                aria-label="Compact viewport tool rail" aria-orientation="vertical"
                onKeyDown={handleToolbarKeyDown}
                onTouchMove={(event) => event.stopPropagation()}>
                {compactTools.map((tool) => (
                    <AccessibleTooltip key={tool.id} content={tool.label} placement="right">
                        <button
                            type="button"
                            aria-label={tool.id === 'playlist'
                                ? `${playlistExpanded ? 'Hide' : 'Show'} model playlist`
                                : `${activePanel === tool.id ? 'Close' : 'Open'} ${tool.label.toLowerCase()} tools`}
                            aria-expanded={tool.id === 'playlist' ? playlistExpanded : activePanel === tool.id}
                            aria-controls={tool.id === 'playlist' ? playlistId : `${panelId}-${tool.id}`}
                            onClick={() => {
                                if (tool.id === 'playlist') {
                                    onTogglePlaylist?.();
                                    return;
                                }
                                setActivePanel((current) => current === tool.id ? null : tool.id);
                            }}
                        >
                            <svg aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                {tool.icon}
                            </svg>
                            <span>{tool.label}</span>
                        </button>
                    </AccessibleTooltip>
                ))}
            </div>

            {/* Shading Modes */}
            <div id={`${panelId}-material`} role="group" aria-label="Shading mode"
                aria-describedby={`${panelId}-material-description`}
                data-compact-panel="material"
                className={`${pillWellClass} gmv-toolbar-section gmv-toolbar-material ${activePanel === 'material' ? 'gmv-section-active' : ''}`}>
                {SHADING_MODES.map((mode) => (
                    <button
                        type="button"
                        key={mode.id}
                        aria-label={`Shading mode: ${mode.label}`}
                        aria-pressed={shadingMode === mode.id}
                        onClick={() => setShadingMode(mode.id)}
                        className={`px-2 py-1 rounded-lg font-medium transition ${
                            shadingMode === mode.id
                                ? 'bg-amber-500 text-slate-950 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50'
                        }`}
                    >
                        {mode.label}
                    </button>
                ))}
                <span id={`${panelId}-material-description`} className="gmv-sr-only">
                    Choose one rendering material for the loaded model.
                </span>
            </div>

            {/* Viewport Overlays */}
            <div id={`${panelId}-overlays`} role="group" aria-label="Viewport overlays"
                aria-describedby={`${panelId}-overlay-description`}
                data-compact-panel="overlays"
                className={`gmv-toolbar-group gmv-toolbar-options gmv-toolbar-section flex items-center gap-1 ${activePanel === 'overlays' ? 'gmv-section-active' : ''}`}>
                <button
                    type="button"
                    aria-pressed={wireframe}
                    aria-label="Toggle wireframe overlay"
                    onClick={() => setWireframe((prev) => !prev)}
                    className={overlayBtnClass(wireframe)}
                >
                    Wire
                </button>

                <button
                    type="button"
                    aria-pressed={clipEnabled}
                    aria-label="Toggle cross-section slicing"
                    onClick={() => setClipEnabled((prev) => !prev)}
                    className={overlayBtnClass(
                        clipEnabled,
                        'bg-sky-500/20 text-sky-800 border-sky-500/50 dark:text-sky-300 dark:border-sky-500/40'
                    )}
                >
                    Slice
                </button>

                <button
                    type="button"
                    aria-pressed={showGrid}
                    aria-label="Toggle scale grid"
                    aria-keyshortcuts="G"
                    onClick={() => setShowGrid((prev) => !prev)}
                    className={overlayBtnClass(showGrid)}
                >
                    Grid
                </button>

                <button
                    type="button"
                    aria-pressed={showBBox}
                    aria-label="Toggle model bounds"
                    onClick={() => setShowBBox((prev) => !prev)}
                    className={overlayBtnClass(showBBox)}
                >
                    Bounds
                </button>

                <button
                    type="button"
                    aria-pressed={autoRotate}
                    aria-label="Toggle automatic rotation"
                    aria-keyshortcuts="R"
                    onClick={() => setAutoRotate((prev) => !prev)}
                    className={overlayBtnClass(autoRotate)}
                >
                    Rotate
                </button>
                <span id={`${panelId}-overlay-description`} className="gmv-sr-only">
                    Toggle independent model inspection overlays.
                </span>
            </div>

            {/* Projection & Camera Presets */}
            <div id={`${panelId}-camera`} role="group" aria-label="Camera projection and preset angles"
                aria-describedby={`${panelId}-camera-description`}
                data-compact-panel="camera"
                className={`${pillWellClass} gmv-toolbar-section gmv-toolbar-camera ${activePanel === 'camera' ? 'gmv-section-active' : ''}`}>
                <button
                    type="button"
                    aria-pressed={projectionMode === 'orthographic'}
                    aria-keyshortcuts="P"
                    aria-label={`Switch to ${projectionMode === 'perspective' ? 'orthographic' : 'perspective'} projection`}
                    onClick={() =>
                        switchProjection(projectionMode === 'perspective' ? 'orthographic' : 'perspective')
                    }
                    className={`px-2 py-1 rounded-lg font-mono text-[11px] uppercase transition ${
                        projectionMode === 'orthographic'
                            ? 'bg-sky-500 text-slate-950 font-bold'
                            : 'bg-slate-200/80 text-slate-700 hover:bg-slate-300/80 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                >
                    {projectionMode === 'orthographic' ? 'Ortho' : 'Persp'}
                </button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-800 mx-0.5" />
                {CAMERA_VIEWS.map((view) => (
                    <button
                        type="button"
                        key={view.id}
                        aria-label={`Camera preset: ${view.label} view`}
                        onClick={() => setCameraView(view.id)}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        {view.label}
                    </button>
                ))}
                <span id={`${panelId}-camera-description`} className="gmv-sr-only">
                    Switch projection or move the camera to a preset viewing direction.
                </span>
            </div>

            {/* Lighting & Background */}
            <div id={`${panelId}-lighting`} role="group" aria-label="Lighting and background"
                data-compact-panel="lighting"
                className={`gmv-toolbar-lighting gmv-toolbar-section flex items-center gap-2.5 bg-slate-100/80 border-slate-200/80 dark:bg-slate-950/60 dark:border-slate-800/60 px-2.5 py-1.5 rounded-xl border ${activePanel === 'lighting' ? 'gmv-section-active' : ''}`}>
                <label className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Light</span>
                    <input
                        type="range"
                        aria-label="Raking light angle in degrees"
                        aria-valuetext={`${lightAngle} degrees`}
                        min="0"
                        max="360"
                        step="5"
                        value={lightAngle}
                        onChange={(e) => setLightAngle(parseFloat(e.target.value))}
                        className="w-11 accent-amber-500 cursor-pointer h-1 bg-slate-300 dark:bg-slate-800 rounded"
                    />
                </label>

                <label className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Env</span>
                    <input
                        type="range"
                        aria-label="Studio environment intensity"
                        aria-valuetext={`${envIntensity.toFixed(1)} intensity`}
                        min="0"
                        max="2.5"
                        step="0.1"
                        value={envIntensity}
                        onChange={(e) => setEnvIntensity(parseFloat(e.target.value))}
                        className="w-11 accent-amber-500 cursor-pointer h-1 bg-slate-300 dark:bg-slate-800 rounded"
                    />
                </label>

                <label className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">Exp</span>
                    <input
                        type="range"
                        aria-label="Tone mapping exposure"
                        aria-valuetext={`${exposure.toFixed(1)} exposure`}
                        min="0.2"
                        max="3.0"
                        step="0.1"
                        value={exposure}
                        onChange={(e) => setExposure(parseFloat(e.target.value))}
                        className="w-11 accent-amber-500 cursor-pointer h-1 bg-slate-300 dark:bg-slate-800 rounded"
                    />
                </label>

                <div role="group" aria-label="Background color" className="flex items-center gap-1">
                    {BG_PRESETS.map((preset) => (
                        <button
                            type="button"
                            key={preset.hex}
                            aria-label={`Set background color to ${preset.name}`}
                            aria-pressed={bgColor === preset.hex}
                            onClick={() => setBgColor(preset.hex)}
                            style={{ backgroundColor: preset.hex }}
                            className={`w-3.5 h-3.5 rounded-full border transition ${
                                bgColor === preset.hex
                                    ? 'border-amber-500 dark:border-amber-400 scale-110'
                                    : 'border-slate-400 dark:border-slate-600 hover:scale-105'
                            }`}
                        />
                    ))}
                    <input
                        type="color"
                        aria-label="Custom background color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="w-4 h-4 rounded cursor-pointer bg-transparent border-0"
                    />
                </div>
            </div>
            {textureFilters && (
                <div id={`${panelId}-texture`} role="region" aria-label="Texture filter drawer"
                    data-compact-panel="texture"
                    className={`gmv-toolbar-texture gmv-toolbar-section ${activePanel === 'texture' ? 'gmv-section-active' : ''}`}>
                    {textureFilters}
                </div>
            )}
        </nav>
    );
}