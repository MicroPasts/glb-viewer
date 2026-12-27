import { useId, useRef, useCallback } from 'react';
import { useClickOutside } from '../hooks/useClickOutside';
import ThemeToggle from './ThemeToggle';
import AccessibleTooltip from './AccessibleTooltip';
import { useRovingToolbar } from '../hooks/useRovingToolbar';
import { useViewerI18n } from '../../../i18n';

const ACTION_BUTTON_CLASS =
    'flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-xl border backdrop-blur-md transition-all shadow-xl';

const ICONS = {
    calibrate: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />,
    measure: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />,
    annotate: <><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></>,
    link: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />,
    paradata: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />,
    telemetry: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />,
    fullscreen: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />,
    exitFullscreen: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 9L4 4m0 0h5m-5 0v5m6 6l5 5m0 0h-5m5 0v-5M15 9l5-5m0 0v5m0-5h-5M9 15l-5 5m0 0h5m-5 0v-5" />,
    ar: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3zm0 0v18M3.5 7.5 12 12l8.5-4.5" />,
};

function ToolbarAction({
    visible = true,
    tooltip,
    placement = 'right',
    active = false,
    activeClass = 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/20',
    inactiveClass,
    label,
    labelClass = 'hidden sm:inline',
    icon,
    iconClass = 'w-4 h-4',
    className = '',
    ...buttonProps
}) {
    if (!visible) return null;
    return (
        <AccessibleTooltip content={tooltip} placement={placement}>
            <button type="button" {...buttonProps}
                className={`${ACTION_BUTTON_CLASS} ${className} ${active ? activeClass : inactiveClass}`}>
                <svg aria-hidden="true" className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {icon}
                </svg>
                {label && <span className={labelClass}>{label}</span>}
            </button>
        </AccessibleTooltip>
    );
}

export default function TopBar({
    title,
    subtitle,
    badge,
    logo = null,
    backUrl,
    isUnscaled,
    scaleSource,
    calibrationMode,
    measureMode,
    annotationMode,
    inspectOpen,
    paradata = null,
    paradataOpen = false,
    paradataControlsId,
    telemetryControlsId,
    showHeader = true,
    collapsibleTitleCard = false,
    titleCardCollapsed = false,
    onToggleTitleCard = null,
    enableCalibrate = true,
    enableMeasure = true,
    enableAnnotationCreate = false,
    enableDeepLink = true,
    enableExport = true,
    showParadata = true,
    showTelemetry = true,
    showThemeToggle = true,
    showLocaleToggle = false,
    enableFullscreen = true,
    enableAR = false,
    arSupported = false,
    arActive = false,
    downloadMenuOpen,
    setDownloadMenuOpen,
    loading,
    error,
    exporting,
    recordingVideo,
    isFullscreen,
    theme,
    onToggleTheme,
    onToggleCalibrate,
    onToggleMeasure,
    onToggleAnnotate,
    onCopyShareLink,
    onDownloadOriginal,
    onExportMesh,
    onScreenshot,
    onRecordTurntable,
    onToggleParadata,
    onToggleInspect,
    onToggleFullscreen,
    onToggleAR,
}) {
    const { t, locale, locales, setLocale } = useViewerI18n();
    const exportMenuRef = useRef(null);
    const exportButtonRef = useRef(null);
    const exportMenuId = useId();
    const titleDetailsId = useId();
    const handleToolbarKeyDown = useRovingToolbar();
    const closeMenu = useCallback(() => setDownloadMenuOpen(false), [setDownloadMenuOpen]);
    useClickOutside(exportMenuRef, downloadMenuOpen, closeMenu);

    const isTitleCardCollapsed = Boolean(collapsibleTitleCard && titleCardCollapsed);
    const hasParadata = Boolean(paradata && showParadata);

    const hasAnyTool =
        enableCalibrate ||
        enableMeasure ||
        enableAnnotationCreate ||
        enableDeepLink ||
        enableExport ||
        hasParadata ||
        showTelemetry ||
        showThemeToggle ||
        showLocaleToggle ||
        enableFullscreen ||
        enableAR;

    if (!showHeader && !hasAnyTool) return null;

    const pillBtnInactive =
        'bg-white/90 text-slate-700 border-slate-200/90 hover:bg-slate-100 dark:bg-slate-900/85 dark:text-slate-200 dark:border-slate-800/80 dark:hover:bg-slate-800';
    const simpleActions = [
        {
            key: 'calibrate', visible: enableCalibrate, tooltip: t('topbar.calibrateTooltip'),
            'aria-pressed': calibrationMode, 'aria-label': t('topbar.calibrateAria'),
            'aria-keyshortcuts': 'C', onClick: onToggleCalibrate, active: calibrationMode,
            activeClass: 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-emerald-500/20',
            label: t('topbar.calibrate'), labelClass: 'hidden md:inline', icon: ICONS.calibrate,
        },
        {
            key: 'measure', visible: enableMeasure, tooltip: t('topbar.measureTooltip'),
            'aria-pressed': measureMode, 'aria-label': t('topbar.measureAria'),
            'aria-keyshortcuts': 'M', onClick: onToggleMeasure, active: measureMode,
            label: t('topbar.measure'), icon: ICONS.measure,
        },
        {
            key: 'annotate', visible: enableAnnotationCreate, tooltip: t('topbar.annotateTooltip'),
            'aria-pressed': annotationMode, 'aria-label': t('topbar.annotateAria'),
            onClick: onToggleAnnotate, active: annotationMode, label: t('topbar.annotate'), icon: ICONS.annotate,
        },
        {
            key: 'share', visible: enableDeepLink, tooltip: t('topbar.shareTooltip'),
            'aria-label': t('topbar.shareAria'), onClick: onCopyShareLink,
            icon: ICONS.link,
        },
    ];
    const trailingActions = [
        {
            key: 'paradata', visible: hasParadata, tooltip: t('topbar.paradataTooltip'),
            'aria-pressed': paradataOpen, 'aria-expanded': paradataOpen,
            'aria-label': t('topbar.paradataAria'), 'aria-controls': paradataOpen ? paradataControlsId : undefined,
            onClick: onToggleParadata, active: paradataOpen, label: t('topbar.paradata'), icon: ICONS.paradata,
        },
        {
            key: 'telemetry', visible: showTelemetry, tooltip: t('topbar.telemetryTooltip'),
            'aria-pressed': inspectOpen, 'aria-expanded': inspectOpen,
            'aria-label': t('topbar.telemetryAria'), 'aria-controls': inspectOpen ? telemetryControlsId : undefined,
            onClick: onToggleInspect, active: inspectOpen, label: t('topbar.telemetry'), icon: ICONS.telemetry,
        },
        {
            key: 'fullscreen', visible: enableFullscreen,
            tooltip: isFullscreen ? t('topbar.exitFullscreen') : t('topbar.enterFullscreen'),
            'aria-pressed': isFullscreen,
            'aria-label': isFullscreen ? t('topbar.exitFullscreen') : t('topbar.enterFullscreen'),
            onClick: onToggleFullscreen,
            icon: isFullscreen ? ICONS.exitFullscreen : ICONS.fullscreen,
            iconClass: `w-4 h-4 ${isFullscreen ? 'text-amber-500 dark:text-amber-400' : ''}`,
        },
        {
            key: 'ar', visible: enableAR,
            tooltip: arSupported || arActive
                ? (arActive ? t('viewer.exitAr') : t('topbar.arPlaceTooltip'))
                : t('topbar.arRequiresWebxr'),
            'aria-disabled': !arSupported && !arActive, 'aria-pressed': arActive,
            'aria-label': arActive
                ? t('topbar.arExitAria')
                : arSupported
                  ? t('topbar.arViewAria')
                  : t('topbar.arUnavailableAria'),
            onClick: (event) => {
                if (!arSupported && !arActive) {
                    event.preventDefault();
                    return;
                }
                onToggleAR?.();
            },
            active: arActive, activeClass: 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-emerald-500/20',
            label: arActive ? t('viewer.exitAr') : t('topbar.ar'), icon: ICONS.ar,
            className: 'disabled:opacity-45 disabled:cursor-not-allowed',
        },
    ];

    return (
        <div className="gmv-topbar flex flex-wrap items-start justify-between gap-2 w-full">
            {/* Top Left Bar: Back Link, Model Title & Scale Status */}
            {showHeader && (
                <header
                    className={`gmv-title-card pointer-events-auto flex items-center gap-3 bg-white/90 text-slate-800 border-slate-200/90 dark:bg-slate-900/85 dark:text-slate-100 dark:border-slate-800/80 backdrop-blur-md border rounded-md px-3 py-2 shadow-lg max-w-full sm:max-w-md lg:max-w-lg ${
                        collapsibleTitleCard ? 'gmv-title-card-collapsible' : ''
                    } ${isTitleCardCollapsed ? 'gmv-title-card-collapsed' : ''}`}
                >
                    {backUrl && (
                        <a
                            href={backUrl}
                            aria-label={t('topbar.goBack')}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300/80 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:text-slate-300 dark:hover:text-white border dark:border-slate-700/70 transition shrink-0"
                        >
                            <svg aria-hidden="true" className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                        </a>
                    )}
                    {logo?.src && !isTitleCardCollapsed && (
                        logo.href ? (
                            <a href={logo.href} className="gmv-brand-logo-link shrink-0"
                                aria-label={logo.alt || t('topbar.viewerBrand')}>
                                <img src={logo.src} alt={logo.alt || ''}
                                    className="gmv-brand-logo"
                                    style={{ width: logo.width, height: logo.height }} />
                            </a>
                        ) : (
                            <img src={logo.src} alt={logo.alt || ''}
                                className="gmv-brand-logo shrink-0"
                                style={{ width: logo.width, height: logo.height }} />
                        )
                    )}
                    <div className="gmv-title-card-body min-w-0 flex-1">
                        <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 flex-wrap">
                            <span className="gmv-title-text truncate">{title}</span>
                            <span
                                id={titleDetailsId}
                                hidden={isTitleCardCollapsed}
                                className="gmv-title-card-badges inline-flex items-center gap-2 flex-wrap"
                            >
                                {badge && (
                                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400 border dark:border-amber-500/20 shrink-0">
                                        {badge}
                                    </span>
                                )}
                                {isUnscaled ? (
                                    enableCalibrate ? (
                                        <button
                                            type="button"
                                            onClick={onToggleCalibrate}
                                            aria-label={t('topbar.unscaledCalibrateAria')}
                                            className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-red-500/15 text-red-700 border-red-500/30 hover:bg-red-500/25 dark:text-red-300 border transition shrink-0"
                                        >
                                            {t('topbar.unscaledCalibrate')}
                                        </button>
                                    ) : (
                                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-red-500/15 text-red-700 border-red-500/30 dark:text-red-300 border shrink-0">
                                            {t('topbar.unscaled')}
                                        </span>
                                    )
                                ) : (
                                    <span
                                        aria-label={t('topbar.scaledAria', { source: scaleSource })}
                                        className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400 border dark:border-emerald-500/20 shrink-0"
                                    >
                                        {t('topbar.scaled', { source: scaleSource })}
                                    </span>
                                )}
                            </span>
                        </h1>
                        {subtitle && (
                            <p
                                hidden={isTitleCardCollapsed}
                                className="gmv-title-card-subtitle text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate"
                            >
                                {subtitle}
                            </p>
                        )}
                    </div>
                    {collapsibleTitleCard && (
                        <AccessibleTooltip
                            content={isTitleCardCollapsed ? t('topbar.expandTitleCard') : t('topbar.collapseTitleCard')}
                            placement="bottom"
                        >
                            <button
                                type="button"
                                aria-expanded={!isTitleCardCollapsed}
                                aria-controls={titleDetailsId}
                                aria-label={isTitleCardCollapsed ? t('topbar.expandTitleCardAria') : t('topbar.collapseTitleCardAria')}
                                onClick={() => onToggleTitleCard?.()}
                                className="gmv-title-card-toggle"
                            >
                                <svg
                                    aria-hidden="true"
                                    className={`w-4 h-4 transition-transform ${isTitleCardCollapsed ? '' : 'rotate-180'}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                                </svg>
                            </button>
                        </AccessibleTooltip>
                    )}
                </header>
            )}

            {/* Top Right Actions */}
            {hasAnyTool && (
                <div
                    role="toolbar"
                    aria-label={t('topbar.actionRailAria')}
                    onKeyDown={handleToolbarKeyDown}
                    onTouchMove={(event) => event.stopPropagation()}
                    className={`gmv-top-actions pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end ml-auto ${downloadMenuOpen ? 'gmv-export-open' : ''}`}
                >
                    {simpleActions.map(({ key, ...action }) =>
                        <ToolbarAction key={key} {...action} inactiveClass={pillBtnInactive} />
                    )}

                    {/* Export & Download Dropdown */}
                    {enableExport && (
                        <div ref={exportMenuRef} className="relative" onKeyDown={(event) => {
                            if (event.key === 'Escape' && downloadMenuOpen) {
                                event.stopPropagation();
                                closeMenu();
                                exportButtonRef.current?.focus();
                            }
                        }}>
                            <AccessibleTooltip content={recordingVideo ? t('topbar.exportRecording') : exporting ? t('topbar.exporting') : t('topbar.exportTooltip')} placement="right"><button
                                ref={exportButtonRef}
                                type="button"
                                aria-expanded={downloadMenuOpen}
                                aria-controls={downloadMenuOpen ? exportMenuId : undefined}
                                title={recordingVideo
                                    ? t('topbar.exportRecording')
                                    : exporting
                                      ? t('topbar.exporting')
                                      : t('topbar.exportTooltip')}
                                aria-label={recordingVideo
                                    ? t('topbar.exportRecording')
                                    : exporting
                                      ? t('topbar.exporting')
                                      : t('topbar.export')}
                                onClick={() => setDownloadMenuOpen((prev) => !prev)}
                                disabled={loading || Boolean(error) || exporting || recordingVideo}
                                className={`gmv-export-action flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-xl border disabled:opacity-50 backdrop-blur-md transition-all shadow-xl ${pillBtnInactive}`}
                            >
                                <svg aria-hidden="true" className="w-4 h-4 text-amber-500 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                <span>{recordingVideo ? t('topbar.recording360') : exporting ? t('topbar.exportingLabel') : t('topbar.export')}</span>
                            </button></AccessibleTooltip>

                            {downloadMenuOpen && (
                                <div
                                    id={exportMenuId}
                                    role="region"
                                    aria-label={t('topbar.exportFormatsAria')}
                                    className="absolute right-0 mt-2 w-60 bg-white/95 text-slate-800 border-slate-200 dark:bg-slate-900/95 dark:text-slate-200 dark:border-slate-800 backdrop-blur-xl border rounded-xl shadow-2xl py-1.5 z-30 text-xs"
                                >
                                    <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                        {t('topbar.exportGeometryHeading')}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onDownloadOriginal}
                                        className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                                    >
                                        <span>{t('topbar.exportOriginalGlb')}</span>
                                        <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">.GLB</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onExportMesh('obj')}
                                        className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                                    >
                                        <span>{t('topbar.exportWavefront')}</span>
                                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">.OBJ</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onExportMesh('stl')}
                                        className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                                    >
                                        <span>{t('topbar.exportPrintReady')}</span>
                                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">.STL</span>
                                    </button>
                                    <div role="separator" className="my-1 border-t border-slate-200 dark:border-slate-800" />
                                    <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                        {t('topbar.exportMediaHeading')}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onScreenshot}
                                        className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                                    >
                                        <span>{t('topbar.exportSnapshot')}</span>
                                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">.PNG</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onRecordTurntable}
                                        className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                                    >
                                        <span>{t('topbar.exportTurntable')}</span>
                                        <span className="text-[10px] font-mono text-sky-600 dark:text-sky-400">.WEBM</span>
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Locale Selector */}
                    {showLocaleToggle && locales.length > 1 && (
                        <div
                            title={t('topbar.selectLanguage')}
                            className={`gmv-locale-selector flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-xl border backdrop-blur-md transition-all shadow-xl ${pillBtnInactive}`}
                        >
                            <svg aria-hidden="true" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                            </svg>
                            <select
                                aria-label={t('topbar.selectLanguage')}
                                value={locale}
                                onChange={(e) => setLocale(e.target.value)}
                                className="bg-transparent text-xs font-mono font-semibold uppercase tracking-wider focus:outline-hidden cursor-pointer"
                            >
                                {locales.map((item) => (
                                    <option
                                        key={item.code}
                                        value={item.code}
                                        title={`${item.nativeLabel} (${item.label})`}
                                        className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                                    >
                                        {item.code.toUpperCase()}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Theme Toggle (Light / Dark) */}
                    {showThemeToggle && <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />}

                    {trailingActions.map(({ key, ...action }) =>
                        <ToolbarAction key={key} {...action} inactiveClass={pillBtnInactive} />
                    )}
                </div>
            )}
        </div>
    );
}