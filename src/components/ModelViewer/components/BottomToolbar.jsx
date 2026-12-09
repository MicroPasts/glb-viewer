import { useId, useState } from 'react';
import AccessibleTooltip from './AccessibleTooltip';
import { useRovingToolbar } from '../hooks/useRovingToolbar';
import { BG_PRESETS } from '../utils/threeHelpers';
import { useViewerI18n } from '../../../i18n';

const SHADING_MODES = [
    { id: 'pbr', labelKey: 'toolbar.shadingPbr' },
    { id: 'relief', labelKey: 'toolbar.shadingRelief' },
    { id: 'sculpt', labelKey: 'toolbar.shadingSculpt' },
    { id: 'normals', labelKey: 'toolbar.shadingNormals' },
    { id: 'vertex', labelKey: 'toolbar.shadingVertex' },
];

const CAMERA_VIEWS = [
    { id: 'iso', labelKey: 'toolbar.viewIso' },
    { id: 'front', labelKey: 'toolbar.viewFront' },
    { id: 'top', labelKey: 'toolbar.viewTop' },
    { id: 'side', labelKey: 'toolbar.viewSide' },
];

function OverlayToggle({ active, onClick, ariaLabel, controlId, children, shortcut, activeClass }) {
    const isActiveStyles = activeClass || 'bg-amber-500/20 text-amber-800 border-amber-500/50 dark:text-amber-300 dark:border-amber-500/40';
    return (
        <button
            type="button"
            data-viewer-control={controlId}
            aria-pressed={active}
            aria-label={ariaLabel}
            aria-keyshortcuts={shortcut}
            onClick={onClick}
            className={`px-2 py-1.5 rounded-lg font-medium border transition ${
                active
                    ? isActiveStyles
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300/80 dark:bg-slate-800/50 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-700/60'
            }`}
        >
            {children}
        </button>
    );
}

function ToolbarSlider({
    label,
    ariaLabel,
    controlId,
    value,
    onChange,
    min,
    max,
    step,
    valueText,
}) {
    return (
        <label className="flex items-center gap-1">
            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{label}</span>
            <input
                type="range"
                data-viewer-control={controlId}
                aria-label={ariaLabel}
                aria-valuetext={valueText}
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(event) => onChange(parseFloat(event.target.value))}
                className="w-11 accent-amber-500 cursor-pointer h-1 bg-slate-300 dark:bg-slate-800 rounded"
            />
        </label>
    );
}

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
    const { t } = useViewerI18n();
    const panelId = useId();
    const [activePanel, setActivePanel] = useState(null);
    const handleToolbarKeyDown = useRovingToolbar();

    const pillWellClass =
        'gmv-toolbar-group flex items-center gap-1 bg-slate-100/80 border-slate-200/80 dark:bg-slate-950/60 dark:border-slate-800/60 p-1 rounded-xl border';

    const compactTools = [
        ...(showPlaylist ? [{
            id: 'playlist',
            label: t('toolbar.playlist'),
            icon: <><rect x="3" y="5" width="14" height="14" rx="2" /><path d="m17 9 4 3-4 3z" /></>,
        }] : []),
        {
            id: 'material',
            label: t('toolbar.appearance'),
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 0v18M3 12h18" />,
        },
        {
            id: 'overlays',
            label: t('toolbar.overlays'),
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />,
        },
        {
            id: 'camera',
            label: t('toolbar.camera'),
            icon: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7h3l2-2h6l2 2h3v12H4z" /><circle cx="12" cy="13" r="3" /></>,
        },
        {
            id: 'lighting',
            label: t('toolbar.lighting'),
            icon: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3h6l-1 4h-4zM10 7l-2 14h8L14 7" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m5 11 3 1m8 0 3-1M7 17h10" /></>,
        },
    ];
    if (textureFilters) {
        compactTools.splice(4, 0, {
            id: 'texture',
            label: t('toolbar.texture'),
            icon: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 5h16v14H4zM4 9h16M9 5v14m6-14v14" />,
        });
    }

    return (
        <nav
            aria-label={t('toolbar.navAria')}
            className={`gmv-bottom-toolbar pointer-events-auto max-w-6xl w-full mx-auto bg-white/90 text-slate-800 border-slate-200/90 dark:bg-slate-900/90 dark:text-slate-300 dark:border-slate-800/80 border rounded-xl p-1.5 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-xs ${activePanel ? 'gmv-compact-panel-open' : ''}`}
        >
            <div className="gmv-compact-tool-rail" role="toolbar"
                aria-label={t('toolbar.compactRailAria')} aria-orientation="vertical"
                onKeyDown={handleToolbarKeyDown}
                onTouchMove={(event) => event.stopPropagation()}>
                {compactTools.map((tool) => (
                    <AccessibleTooltip key={tool.id} content={tool.label} placement="right">
                        <button
                            type="button"
                            aria-label={tool.id === 'playlist'
                                ? (playlistExpanded ? t('toolbar.hidePlaylistAria') : t('toolbar.showPlaylistAria'))
                                : (activePanel === tool.id
                                    ? t('toolbar.closeToolAria', { tool: tool.label.toLowerCase() })
                                    : t('toolbar.openToolAria', { tool: tool.label.toLowerCase() }))}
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
            <div id={`${panelId}-material`} role="group" aria-label={t('toolbar.shadingGroupAria')}
                aria-describedby={`${panelId}-material-description`}
                data-compact-panel="material"
                className={`${pillWellClass} gmv-toolbar-section gmv-toolbar-material ${activePanel === 'material' ? 'gmv-section-active' : ''}`}>
                {SHADING_MODES.map((mode) => {
                    const modeLabel = t(mode.labelKey);
                    return (
                    <button
                        type="button"
                        key={mode.id}
                        data-viewer-control={`shading-${mode.id}`}
                        aria-label={t('toolbar.shadingModeAria', { mode: modeLabel })}
                        aria-pressed={shadingMode === mode.id}
                        onClick={() => setShadingMode(mode.id)}
                        className={`px-2 py-1 rounded-lg font-medium transition ${
                            shadingMode === mode.id
                                ? 'bg-amber-500 text-slate-950 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50'
                        }`}
                    >
                        {modeLabel}
                    </button>
                    );
                })}
                <span id={`${panelId}-material-description`} className="gmv-sr-only">
                    {t('toolbar.shadingDescription')}
                </span>
            </div>

            {/* Viewport Overlays */}
            <div id={`${panelId}-overlays`} role="group" aria-label={t('toolbar.overlaysGroupAria')}
                aria-describedby={`${panelId}-overlay-description`}
                data-compact-panel="overlays"
                className={`gmv-toolbar-group gmv-toolbar-options gmv-toolbar-section flex items-center gap-1 ${activePanel === 'overlays' ? 'gmv-section-active' : ''}`}>
                <OverlayToggle controlId="overlay-wireframe" active={wireframe} onClick={() => setWireframe((prev) => !prev)}
                    ariaLabel={t('toolbar.toggleOverlayAria', { label: t('toolbar.wireframeLabel') })}>{t('toolbar.wire')}</OverlayToggle>
                <OverlayToggle controlId="overlay-slice" active={clipEnabled} onClick={() => setClipEnabled((prev) => !prev)}
                    ariaLabel={t('toolbar.toggleOverlayAria', { label: t('toolbar.sliceLabel') })}
                    activeClass="bg-sky-500/20 text-sky-800 border-sky-500/50 dark:text-sky-300 dark:border-sky-500/40">{t('toolbar.slice')}</OverlayToggle>
                <OverlayToggle controlId="overlay-grid" active={showGrid} onClick={() => setShowGrid((prev) => !prev)}
                    ariaLabel={t('toolbar.toggleOverlayAria', { label: t('toolbar.gridLabel') })} shortcut="G">{t('toolbar.grid')}</OverlayToggle>
                <OverlayToggle controlId="overlay-bounds" active={showBBox} onClick={() => setShowBBox((prev) => !prev)}
                    ariaLabel={t('toolbar.toggleOverlayAria', { label: t('toolbar.boundsLabel') })}>{t('toolbar.bounds')}</OverlayToggle>
                <OverlayToggle controlId="overlay-rotate" active={autoRotate} onClick={() => setAutoRotate((prev) => !prev)}
                    ariaLabel={t('toolbar.toggleOverlayAria', { label: t('toolbar.rotateLabel') })} shortcut="R">{t('toolbar.rotate')}</OverlayToggle>
                <span id={`${panelId}-overlay-description`} className="gmv-sr-only">
                    {t('toolbar.overlaysDescription')}
                </span>
            </div>

            {/* Projection & Camera Presets */}
            <div id={`${panelId}-camera`} role="group" aria-label={t('toolbar.cameraGroupAria')}
                aria-describedby={`${panelId}-camera-description`}
                data-compact-panel="camera"
                className={`${pillWellClass} gmv-toolbar-section gmv-toolbar-camera ${activePanel === 'camera' ? 'gmv-section-active' : ''}`}>
                <button
                    type="button"
                    data-viewer-control="camera-projection"
                    aria-pressed={projectionMode === 'orthographic'}
                    aria-keyshortcuts="P"
                    aria-label={projectionMode === 'perspective' ? t('toolbar.switchToOrthoAria') : t('toolbar.switchToPerspAria')}
                    onClick={() =>
                        switchProjection(projectionMode === 'perspective' ? 'orthographic' : 'perspective')
                    }
                    className={`px-2 py-1 rounded-lg font-mono text-[11px] uppercase transition ${
                        projectionMode === 'orthographic'
                            ? 'bg-sky-500 text-slate-950 font-bold'
                            : 'bg-slate-200/80 text-slate-700 hover:bg-slate-300/80 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                >
                    {projectionMode === 'orthographic' ? t('toolbar.ortho') : t('toolbar.persp')}
                </button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-800 mx-0.5" />
                {CAMERA_VIEWS.map((view) => {
                    const viewLabel = t(view.labelKey);
                    return (
                    <button
                        type="button"
                        key={view.id}
                        data-viewer-control={`camera-${view.id}`}
                        aria-label={t('toolbar.cameraPresetAria', { view: viewLabel })}
                        onClick={() => setCameraView(view.id)}
                        className="px-2 py-1 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        {viewLabel}
                    </button>
                    );
                })}
                <span id={`${panelId}-camera-description`} className="gmv-sr-only">
                    {t('toolbar.cameraDescription')}
                </span>
            </div>

            {/* Lighting & Background */}
            <div id={`${panelId}-lighting`} role="group" aria-label={t('toolbar.lightingGroupAria')}
                data-compact-panel="lighting"
                className={`gmv-toolbar-lighting gmv-toolbar-section flex items-center gap-2.5 bg-slate-100/80 border-slate-200/80 dark:bg-slate-950/60 dark:border-slate-800/60 px-2.5 py-1.5 rounded-xl border ${activePanel === 'lighting' ? 'gmv-section-active' : ''}`}>
                <ToolbarSlider controlId="lighting-angle" label={t('toolbar.light')} ariaLabel={t('toolbar.lightAria')}
                    value={lightAngle} onChange={setLightAngle} min="0" max="360" step="5"
                    valueText={t('toolbar.lightValueText', { angle: lightAngle })} />
                <ToolbarSlider controlId="lighting-env" label={t('toolbar.env')} ariaLabel={t('toolbar.envAria')}
                    value={envIntensity} onChange={setEnvIntensity} min="0" max="2.5" step="0.1"
                    valueText={t('toolbar.envValueText', { value: envIntensity.toFixed(1) })} />
                <ToolbarSlider controlId="lighting-exposure" label={t('toolbar.exp')} ariaLabel={t('toolbar.expAria')}
                    value={exposure} onChange={setExposure} min="0.2" max="3.0" step="0.1"
                    valueText={t('toolbar.expValueText', { value: exposure.toFixed(1) })} />

                <div role="group" aria-label={t('toolbar.bgColorGroupAria')} className="flex items-center gap-1">
                    {BG_PRESETS.map((preset) => (
                        <button
                            type="button"
                            key={preset.hex}
                            aria-label={t('toolbar.bgPresetAria', { name: preset.name })}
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
                        aria-label={t('toolbar.customBgAria')}
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="w-4 h-4 rounded cursor-pointer bg-transparent border-0"
                    />
                </div>
            </div>
            {textureFilters && (
                <div id={`${panelId}-texture`} role="region" aria-label={t('toolbar.textureDrawerAria')}
                    data-compact-panel="texture"
                    className={`gmv-toolbar-texture gmv-toolbar-section ${activePanel === 'texture' ? 'gmv-section-active' : ''}`}>
                    {textureFilters}
                </div>
            )}
        </nav>
    );
}