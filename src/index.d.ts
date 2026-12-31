import * as React from 'react';
import * as THREE from 'three';

export interface MeshStats {
    triangles: number;
    vertices: number;
    meshes: number;
    rawSize: THREE.Vector3;
}

export interface CalibrationResult {
    scaleFactor: number;
    targetMm: number;
}

export type MeasureUnit = 'mm' | 'cm' | 'in';
export type AnnotationCategory = 'note' | 'damage' | 'iconography' | 'inscription' | 'manufacture';
export type Vector3Tuple = [number, number, number];
export type ProjectionMode = 'perspective' | 'orthographic';
export type VertexColorMode = 'auto' | 'embedded' | 'texture' | 'elevation' | 'curvature';
export type VertexColorData = Float32Array | number[] | THREE.BufferAttribute;
export interface VertexColorMeshContext {
    mesh: THREE.Mesh;
    name: string;
    index: number;
    geometry: THREE.BufferGeometry;
    vertexCount: number;
    bounds: THREE.Box3 | null;
}
export type VertexColorProvider = (context: VertexColorMeshContext) => VertexColorData | null | undefined;
export type VertexColorsInput = VertexColorData | Record<string, VertexColorData> | VertexColorProvider;
export type StateSetter<T> = React.Dispatch<React.SetStateAction<T>>;

export type BuiltinViewerLocale =
    | 'en'
    | 'fr'
    | 'de'
    | 'es'
    | 'it'
    | 'cy'
    | 'ar'
    | 'nl'
    | 'pt'
    | 'el'
    | 'ja';

export type ViewerLocale = BuiltinViewerLocale | (string & {});

export type ViewerDirection = 'ltr' | 'rtl';

export interface ViewerLocaleInfo {
    code: string;
    label: string;
    nativeLabel: string;
    dir: ViewerDirection;
}

export type ViewerMessages = Record<string, string>;
export type ViewerMessageKey = string;
export type ViewerTranslateFn = (
    key: ViewerMessageKey,
    params?: Record<string, string | number>,
) => string;

export interface ViewerI18nContextValue {
    locale: ViewerLocale;
    dir: ViewerDirection;
    locales: ViewerLocaleInfo[];
    messages: ViewerMessages;
    t: ViewerTranslateFn;
    setLocale: (next: ViewerLocale) => void;
}

export interface ViewerI18nProviderProps {
    locale?: ViewerLocale;
    messages?: Partial<ViewerMessages>;
    onLocaleChange?: (next: ViewerLocale) => void;
    children?: React.ReactNode;
}

export interface ViewerTheme {
    accent?: string;
    accentContrast?: string;
    focus?: string;
    surface?: string;
    surfaceSubtle?: string;
    surfaceStrong?: string;
    text?: string;
    textMuted?: string;
    border?: string;
    danger?: string;
    success?: string;
}

export interface ViewerLogo {
    src: string;
    alt?: string;
    href?: string;
    width?: React.CSSProperties['width'];
    height?: React.CSSProperties['height'];
}

export interface ParadataField {
    label: string;
    value: string | number | boolean;
}

export interface ParadataTextureMap {
    name: string;
    statuses?: string[];
    notes?: string;
}

export interface ParadataAcquisitionChunk {
    chunk: string;
    exposure?: string | number | null;
    opticsAndFocus?: string | number | null;
    rotationalSteps?: string | number | null;
    images?: string | number | null;
}

export interface ParadataDerivedAsset {
    asset: string;
    mesh?: string | null;
    alignment?: string | null;
    tiePoints?: string | number | null;
    vertices?: string | number | null;
    faces?: string | number | null;
    filename?: string | null;
    downloadUrl?: string | null;
    format?: string | null;
    size?: string | number | null;
}

export interface Paradata {
    title?: string;
    recordId?: string;
    objectMetadata?: ParadataField[];
    processingSummary?: { fields?: ParadataField[]; ratings?: ParadataField[] };
    textureMaps?: ParadataTextureMap[];
    assessment?: ParadataField[];
    labNotes?: string;
    captureTolerances?: ParadataField[];
    acquisitionChunks?: ParadataAcquisitionChunk[];
    derivedAssets?: { software?: string; assets?: ParadataDerivedAsset[] };
    extraSections?: Array<{ title: string; fields?: ParadataField[]; notes?: string }>;
}

export interface ParadataDrawerProps {
    id?: string;
    isOpen: boolean;
    onClose: () => void;
    paradata: Paradata | null;
}

export interface AnnotationTarget {
    position: Vector3Tuple;
    normal?: Vector3Tuple | null;
    meshName?: string | null;
}

export interface AnnotationCamera {
    position: Vector3Tuple;
    target: Vector3Tuple;
    projection?: ProjectionMode;
}

export interface AnnotationBody {
    title: string;
    summary: string;
    category: AnnotationCategory;
    tags: string[];
    author: string | null;
    createdAt: string | null;
}

export interface Annotation {
    id: string;
    target: AnnotationTarget;
    camera: AnnotationCamera | null;
    body: AnnotationBody;
    style: { color: string };
}

export interface NativeAnnotationInput {
    id?: string;
    target: AnnotationTarget;
    camera?: AnnotationCamera | null;
    body?: Partial<AnnotationBody>;
    style?: { color?: string };
}

export interface W3CAnnotationInput {
    '@context'?: string | string[];
    type: 'Annotation';
    id?: string;
    label?: string;
    body?: string | Record<string, unknown> | Array<string | Record<string, unknown>>;
    target: { selector: Record<string, unknown> | Record<string, unknown>[]; [key: string]: unknown };
    [key: string]: unknown;
}

export type AnnotationInput = NativeAnnotationInput | W3CAnnotationInput;
export type AnnotationMutation = (annotation: Annotation) => AnnotationInput | void | Promise<AnnotationInput | void>;

export interface PlaylistModel extends Pick<ModelViewerProps,
    'modelUrl' | 'title' | 'subtitle' | 'badge' | 'fileName' | 'fileSize' |
    'knownMaxDimensionMm' | 'defaultUnitScale' | 'sanityRangeMm' |
    'annotations' | 'defaultAnnotations' | 'paradata'> {
    label?: string;
    id?: string;
}

export interface ModelViewerProps {
    modelUrl: string;
    playlist?: PlaylistModel[];
    showFilmstrip?: boolean;
    onSelectModel?: ((model: PlaylistModel) => void) | null;
    title?: string;
    subtitle?: string;
    badge?: string;
    logo?: ViewerLogo | null;
    fileName?: string;
    fileSize?: string | null;
    backUrl?: string | null;
    knownMaxDimensionMm?: number | null;
    defaultUnitScale?: number | null;
    sanityRangeMm?: [number, number];
    initialBackground?: string;
    initialTheme?: 'light' | 'dark';
    className?: string;
    style?: React.CSSProperties;
    theme?: ViewerTheme;

    // Optional Component & Tool Toggles
    showHeader?: boolean;
    showBottomToolbar?: boolean;
    showScaleBar?: boolean;
    showReferenceObjects?: boolean;
    showAnimationTimeline?: boolean;
    showThemeToggle?: boolean;
    showLocaleToggle?: boolean;
    showTelemetry?: boolean;
    showParadata?: boolean;
    showControlsToggle?: boolean;
    desktopRailControls?: boolean;
    collapsibleTitleCard?: boolean;
    initialTitleCardCollapsed?: boolean;
    titleCardCollapsed?: boolean;
    onTitleCardCollapsedChange?: ((collapsed: boolean) => void) | null;
    enableTextureFilters?: boolean;
    paradata?: Paradata | null;
    enableMeasure?: boolean;
    enableCalibrate?: boolean;
    enableExport?: boolean;
    enableFullscreen?: boolean;
    enableAR?: boolean;
    enableDeepLink?: boolean;
    annotations?: AnnotationInput[];
    defaultAnnotations?: AnnotationInput[];
    selectedAnnotationId?: string | null;
    showAnnotations?: boolean;
    showAnnotationTour?: boolean;
    enableAnnotationCreate?: boolean;
    enableAnnotationEdit?: boolean;
    enableAnnotationDelete?: boolean;
    onSelectAnnotation?: ((annotation: Annotation | null) => void) | null;
    onCreateAnnotation?: AnnotationMutation | null;
    onUpdateAnnotation?: AnnotationMutation | null;
    onDeleteAnnotation?: ((id: string) => void | Promise<void>) | null;
    renderAnnotationBody?: ((annotation: Annotation) => React.ReactNode) | null;

    // Internationalization
    initialLocale?: ViewerLocale;
    locale?: ViewerLocale;
    messages?: Partial<ViewerMessages>;
    onLocaleChange?: ((locale: ViewerLocale) => void) | null;

    dracoDecoderPath?: string;
    ktx2TranscoderPath?: string;
    vertexColorMode?: VertexColorMode;
    vertexColorRamp?: string[];
    vertexColors?: VertexColorsInput | null;
    onLoad?: ((stats: MeshStats) => void) | null;
    onError?: ((error: unknown) => void) | null;
    onCalibrate?: ((result: CalibrationResult) => void) | null;
    children?: React.ReactNode;
}

export declare const ModelViewer: React.FC<ModelViewerProps>;
export interface TopBarProps {
    title: string;
    subtitle?: string;
    badge?: string;
    logo?: ViewerLogo | null;
    backUrl?: string | null;
    isUnscaled: boolean;
    scaleSource: string;
    calibrationMode: boolean;
    measureMode: boolean;
    annotationMode: boolean;
    inspectOpen: boolean;
    paradata?: Paradata | null;
    paradataOpen?: boolean;
    paradataControlsId?: string;
    telemetryControlsId?: string;
    showParadata?: boolean;
    showHeader?: boolean;
    collapsibleTitleCard?: boolean;
    titleCardCollapsed?: boolean;
    onToggleTitleCard?: () => void;
    enableCalibrate?: boolean;
    enableMeasure?: boolean;
    enableAnnotationCreate?: boolean;
    enableDeepLink?: boolean;
    enableExport?: boolean;
    showTelemetry?: boolean;
    showThemeToggle?: boolean;
    showLocaleToggle?: boolean;
    enableFullscreen?: boolean;
    enableAR?: boolean;
    arSupported?: boolean;
    arActive?: boolean;
    downloadMenuOpen: boolean;
    setDownloadMenuOpen: StateSetter<boolean>;
    loading: boolean;
    error: unknown;
    exporting: boolean;
    recordingVideo: boolean;
    isFullscreen: boolean;
    theme: 'light' | 'dark';
    onToggleTheme: () => void;
    onToggleCalibrate: () => void;
    onToggleMeasure: () => void;
    onToggleAnnotate: () => void;
    onCopyShareLink: () => void;
    onDownloadOriginal: () => void;
    onExportMesh: (format: 'obj' | 'stl') => void;
    onScreenshot: () => void;
    onRecordTurntable: () => void;
    onToggleParadata?: () => void;
    onToggleInspect: () => void;
    onToggleFullscreen: () => void;
    onToggleAR?: () => void;
}

export interface BottomToolbarProps {
    shadingMode: 'pbr' | 'relief' | 'sculpt' | 'normals' | 'vertex';
    setShadingMode: StateSetter<BottomToolbarProps['shadingMode']>;
    wireframe: boolean;
    setWireframe: StateSetter<boolean>;
    clipEnabled: boolean;
    setClipEnabled: StateSetter<boolean>;
    showGrid: boolean;
    setShowGrid: StateSetter<boolean>;
    showBBox: boolean;
    setShowBBox: StateSetter<boolean>;
    autoRotate: boolean;
    setAutoRotate: StateSetter<boolean>;
    projectionMode: ProjectionMode;
    switchProjection: (mode: ProjectionMode) => void;
    setCameraView: (view: 'iso' | 'front' | 'top' | 'side') => void;
    lightAngle: number;
    setLightAngle: StateSetter<number>;
    exposure: number;
    setExposure: StateSetter<number>;
    envIntensity: number;
    setEnvIntensity: StateSetter<number>;
    bgColor: string;
    setBgColor: StateSetter<string>;
}

export interface TelemetryDrawerProps {
    id?: string;
    isOpen: boolean;
    onClose: () => void;
    formattedDims: string;
    isUnscaled: boolean;
    scaleSource: string;
    stats: MeshStats;
    fileName?: string | null;
    fileSize?: string | null;
    measurements: Array<{ id: string; rawDistance: number }>;
    onClearMeasurements: () => void;
    formatDistanceFn: (distance: number, compact: boolean) => string;
}

export interface ScaleBarOverlayProps {
    pixelsPerMm: number;
    isUnscaled: boolean;
    measureUnit?: MeasureUnit;
    allowReferenceToggle?: boolean;
}

export interface AnimationTimelineProps {
    animations: Array<{ name: string }>;
    activeClipIndex: number;
    onSelectClip: (index: number) => void;
    isPlaying: boolean;
    onTogglePlay: () => void;
    currentTime: number;
    duration: number;
    onScrub: (time: number) => void;
    playbackSpeed: number;
    onChangeSpeed: (speed: number) => void;
}

export interface ProjectedPin {
    id: string;
    screenX: number;
    screenY: number;
    visible: boolean;
    occluded: boolean;
}

export interface AnnotationDraft {
    target: AnnotationTarget;
    camera: AnnotationCamera | null;
    body: Pick<AnnotationBody, 'title' | 'summary' | 'category' | 'tags' | 'createdAt'>;
}

export interface AnnotationOverlayProps {
    annotations?: Annotation[];
    projectedPins?: ProjectedPin[];
    selectedId?: string | null;
    onSelect?: (annotation: Annotation | null) => void;
    draftAnchor?: Pick<AnnotationDraft, 'target' | 'camera'> | null;
    onCancelDraft?: () => void;
    onSaveDraft?: (draft: AnnotationDraft) => void | Promise<void>;
    canCreate?: boolean;
    canEdit?: boolean;
    canDelete?: boolean;
    onUpdate?: (annotation: Annotation) => void | Promise<void>;
    onDelete?: (id: string) => void | Promise<void>;
    renderAnnotationBody?: ((annotation: Annotation) => React.ReactNode) | null;
    showTourBar?: boolean;
}

export declare const TopBar: React.FC<TopBarProps>;
export declare const BottomToolbar: React.FC<BottomToolbarProps>;
export declare const TelemetryDrawer: React.FC<TelemetryDrawerProps>;
export declare const ParadataDrawer: React.FC<ParadataDrawerProps>;
export declare const ScaleBarOverlay: React.FC<ScaleBarOverlayProps>;
export declare const AnimationTimeline: React.FC<AnimationTimelineProps>;
export declare const AnnotationOverlay: React.FC<AnnotationOverlayProps>;
export declare const ThemeToggle: React.FC<{ theme: 'light' | 'dark'; onToggleTheme: () => void }>;
export declare function normalizeAnnotation(raw: unknown, index?: number): Annotation | null;
export declare function normalizeAnnotationList(list: unknown): Annotation[];
export declare function toW3CWebAnnotations(annotations: AnnotationInput[], modelResourceId?: string): W3CAnnotationInput[];
export declare function encodeAnnotationsHash(annotations: AnnotationInput[]): string;
export declare function decodeAnnotationsHash(hashString: string): Annotation[] | null;
export declare function formatDistance(
    rawDistance: number,
    options: {
        isUnscaled: boolean;
        customScaleFactor: number | null;
        measureUnit: 'mm' | 'cm' | 'in';
        compact?: boolean;
    }
): string;

export declare const BUILTIN_VIEWER_LOCALES: readonly BuiltinViewerLocale[];
export declare const VIEWER_LOCALE_STORAGE_KEY: string;
export declare const ViewerI18nProvider: React.FC<ViewerI18nProviderProps>;
export declare function useViewerI18n(): ViewerI18nContextValue;
export declare function registerLocale(
    code: string,
    messages?: Partial<ViewerMessages>,
    options?: { label?: string; nativeLabel?: string; dir?: ViewerDirection },
): void;
export declare function getRegisteredLocales(): ViewerLocaleInfo[];
export declare function normalizeLocaleCode(raw?: string | null): string | null;
export declare function detectBrowserLocale(): ViewerLocale;
export declare function getLocaleInfo(locale: ViewerLocale): ViewerLocaleInfo;
export declare function getLocaleDirection(locale: ViewerLocale): ViewerDirection;
export declare function resolveMessages(
    locale: ViewerLocale,
    overrides?: Partial<ViewerMessages>,
): ViewerMessages;
export declare function formatMessage(
    template: string,
    params?: Record<string, string | number>,
): string;

export default ModelViewer;