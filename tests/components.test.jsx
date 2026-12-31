import React, { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AnnotationOverlay from '../src/components/ModelViewer/components/AnnotationOverlay';
import ScaleBarOverlay from '../src/components/ModelViewer/components/ScaleBarOverlay';
import ToolBanners from '../src/components/ModelViewer/components/ToolBanners';
import TopBar from '../src/components/ModelViewer/components/TopBar';
import ParadataDrawer, { ParadataDrawer as NamedParadataDrawer } from '../src/components/ModelViewer/components/ParadataDrawer';
import { ParadataDrawer as PublicParadataDrawer } from '../src/index.js';
import { useViewerHotkeys } from '../src/components/ModelViewer/hooks/useViewerHotkeys';
import { calculateScaleBar, scaleNeedsUpdate } from '../src/components/ModelViewer/utils/scaleBar';
import { projectedPinsChanged } from '../src/components/ModelViewer/utils/projectedPins';
import ViewerControls from '../src/components/ModelViewer/components/ViewerControls';
import BottomToolbar from '../src/components/ModelViewer/components/BottomToolbar';
import TextureFilters from '../src/components/ModelViewer/components/TextureFilters';
import { attributesToViewerProps } from '../src/web-component.js';
import { DEFAULT_TEXTURE_FILTERS, createTextureFilterUniforms, installTextureFilters } from '../src/components/ModelViewer/utils/textureFilters';
import {
    Box3,
    BufferAttribute,
    BufferGeometry,
    Color,
    DataTexture,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    RGBAFormat,
    SRGBColorSpace,
    Texture,
    UnsignedByteType,
    Vector3,
} from 'three';
import { isIOSLikeDevice } from '../src/components/ModelViewer/utils/threeHelpers';
import {
    computeCurvatureVertexColors,
    computeElevationVertexColors,
    resolveMeshVertexColors,
    sampleVertexColorsFromTexture,
} from '../src/components/ModelViewer/utils/vertexColors';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

it('detects iPhone and touch-enabled iPadOS for constrained rendering', () => {
    expect(isIOSLikeDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', platform: 'iPhone', maxTouchPoints: 5 })).toBe(true);
    expect(isIOSLikeDevice({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true);
    expect(isIOSLikeDevice({ userAgent: 'Mozilla/5.0 (X11; Linux)', platform: 'Linux x86_64', maxTouchPoints: 0 })).toBe(false);
});

const annotation = (id, title) => ({
    id,
    target: { position: [0, 0, 0] },
    camera: null,
    body: { title, summary: '', category: 'note', tags: [] },
});
const pin = (id) => ({ id, screenX: 30, screenY: 40, visible: true, occluded: false });

function ControlsHarness() {
    const [visible, setVisible] = useState(true);
    return <ViewerControls visible={visible} onToggle={() => setVisible((value) => !value)}>
        <button>Viewer tool</button>
        <input aria-label="Unsaved annotation" defaultValue="Keep this draft" />
    </ViewerControls>;
}

it('maps web-component attributes to viewer props', () => {
    const element = document.createElement('div');
    element.setAttribute('model-url', '/models/example.glb');
    element.setAttribute('known-max-dimension-mm', '240');
    element.setAttribute('show-scale-bar', 'false');
    element.setAttribute('show-filmstrip', '');
    element.setAttribute('enable-ar', '');
    element.setAttribute('desktop-rail-controls', '');
    element.setAttribute('collapsible-title-card', '');
    element.setAttribute('initial-title-card-collapsed', '');
    element.setAttribute('logo-src', '/brand.svg');
    element.setAttribute('logo-alt', 'Museum');
    element.setAttribute('logo-href', '/');
    expect(attributesToViewerProps(element)).toEqual({
        modelUrl: '/models/example.glb',
        knownMaxDimensionMm: 240,
        showScaleBar: false,
        showFilmstrip: true,
        enableAR: true,
        desktopRailControls: true,
        collapsibleTitleCard: true,
        initialTitleCardCollapsed: true,
        logo: { src: '/brand.svg', alt: 'Museum', href: '/' },
    });
    element.setAttribute('desktop-rail-controls', 'false');
    element.setAttribute('collapsible-title-card', 'false');
    element.setAttribute('vertex-color-mode', 'elevation');
    element.setAttribute('vertex-color-ramp', '#0000ff, #00ff00, #ff0000');
    const mapped = attributesToViewerProps(element);
    expect(mapped.desktopRailControls).toBe(false);
    expect(mapped.collapsibleTitleCard).toBe(false);
    expect(mapped.vertexColorMode).toBe('elevation');
    expect(mapped.vertexColorRamp).toEqual(['#0000ff', '#00ff00', '#ff0000']);
    element.setAttribute('vertex-color-ramp', '["#111111","#ffffff"]');
    expect(attributesToViewerProps(element).vertexColorRamp).toEqual(['#111111', '#ffffff']);
});

it('hides the entire HUD but retains a keyboard-accessible restore button and existing state', async () => {
    render(<ControlsHarness />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Hide all controls' }));
    expect(screen.queryByRole('button', { name: 'Viewer tool' })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    const restore = screen.getByRole('button', { name: 'Show all controls' });
    expect(document.activeElement).toBe(restore);
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Viewer tool' })).toBeTruthy();
    expect(screen.getByLabelText('Unsaved annotation').value).toBe('Keep this draft');
});

it('opens and closes the compact viewer tools without remounting control state', async () => {
    render(<ControlsHarness />);
    const user = userEvent.setup();
    const controls = screen.getByRole('button', { name: 'Viewer tool' }).closest('.gmv-controls');
    screen.getByLabelText('Unsaved annotation').focus();
    await user.click(screen.getByRole('button', { name: 'Open viewer tools panel' }));
    expect(controls.classList.contains('gmv-controls-mobile-open')).toBe(true);
    expect(screen.getByLabelText('Unsaved annotation').value).toBe('Keep this draft');
    await user.click(screen.getByRole('button', { name: 'Close viewer tools panel' }));
    expect(controls.classList.contains('gmv-controls-mobile-open')).toBe(false);
    expect(screen.getByLabelText('Unsaved annotation')).toBeTruthy();
});

it('switches compact rendering drawers without losing selected values', async () => {
    const { rerender, container } = render(
        <BottomToolbar
            shadingMode="pbr" setShadingMode={vi.fn()}
            wireframe={false} setWireframe={vi.fn()}
            clipEnabled={false} setClipEnabled={vi.fn()}
            showGrid={false} setShowGrid={vi.fn()}
            showBBox={false} setShowBBox={vi.fn()}
            autoRotate={false} setAutoRotate={vi.fn()}
            projectionMode="perspective" switchProjection={vi.fn()} setCameraView={vi.fn()}
            lightAngle={45} setLightAngle={vi.fn()}
            exposure={1} setExposure={vi.fn()}
            envIntensity={0.8} setEnvIntensity={vi.fn()}
            bgColor="#090d16" setBgColor={vi.fn()}
            showPlaylist playlistId="model-playlist"
        />
    );
    const rail = screen.getByRole('toolbar', { name: 'Compact viewport tool rail' });
    expect(rail.getAttribute('aria-orientation')).toBe('vertical');
    screen.getAllByRole('button', { hidden: true }).filter((button) =>
        button.closest('.gmv-compact-tool-rail')
    ).forEach((button) => {
        expect(button.getAttribute('aria-label')).toBeTruthy();
        if (button.getAttribute('aria-controls')) {
            const targetId = button.getAttribute('aria-controls');
            expect(targetId === 'model-playlist' || container.querySelector(`[id="${targetId}"]`)).toBeTruthy();
        }
    });
    expect(screen.getByRole('button', { name: 'Show model playlist' }).getAttribute('aria-controls')).toBe('model-playlist');
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Open appearance tools' }));
    expect(screen.getByRole('button', { name: 'Shading mode: PBR' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Close appearance tools' }).getAttribute('aria-expanded')).toBe('true');

    await user.click(screen.getByRole('button', { name: 'Open camera tools' }));
    expect(screen.getByRole('button', { name: 'Close camera tools' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Open appearance tools' }).getAttribute('aria-expanded')).toBe('false');
    rerender(
        <BottomToolbar
            shadingMode="relief" setShadingMode={vi.fn()}
            wireframe={false} setWireframe={vi.fn()}
            clipEnabled={false} setClipEnabled={vi.fn()}
            showGrid={false} setShowGrid={vi.fn()}
            showBBox={false} setShowBBox={vi.fn()}
            autoRotate={false} setAutoRotate={vi.fn()}
            projectionMode="perspective" switchProjection={vi.fn()} setCameraView={vi.fn()}
            lightAngle={45} setLightAngle={vi.fn()}
            exposure={1} setExposure={vi.fn()}
            envIntensity={0.8} setEnvIntensity={vi.fn()}
            bgColor="#090d16" setBgColor={vi.fn()}
        />
    );
    expect(screen.getByRole('button', { name: 'Shading mode: Relief' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'Close camera tools' })).toBeTruthy();
});

it('adjusts texture filters and resets all three without affecting other viewer settings', async () => {
    function FiltersHarness() {
        const [filters, setFilters] = useState({ ...DEFAULT_TEXTURE_FILTERS });
        return <TextureFilters filters={filters} onChange={setFilters} />;
    }
    render(<FiltersHarness />);
    await userEvent.click(screen.getByText('Texture filters'));
    fireEvent.change(screen.getByRole('slider', { name: 'Texture sharpness' }), { target: { value: '1.5' } });
    fireEvent.change(screen.getByRole('slider', { name: 'Texture contrast' }), { target: { value: '1.25' } });
    fireEvent.change(screen.getByRole('slider', { name: 'Texture saturation' }), { target: { value: '0' } });
    expect(screen.getByRole('slider', { name: 'Texture sharpness' }).value).toBe('1.5');
    expect(screen.getByRole('slider', { name: 'Texture contrast' }).value).toBe('1.25');
    expect(screen.getByRole('slider', { name: 'Texture saturation' }).value).toBe('0');
    await userEvent.click(screen.getByRole('button', { name: 'Reset texture filters' }));
    expect(screen.getByRole('slider', { name: 'Texture sharpness' }).value).toBe('0');
    expect(screen.getByRole('slider', { name: 'Texture contrast' }).value).toBe('1');
    expect(screen.getByRole('slider', { name: 'Texture saturation' }).value).toBe('1');
});

it('adds texture filtering without replacing an existing material hook or modifying the source image', () => {
    const texture = new Texture({ width: 512, height: 256 });
    const material = new MeshStandardMaterial({ map: texture });
    const originalHook = vi.fn();
    material.onBeforeCompile = originalHook;
    material.customProgramCacheKey = () => 'original-shader';
    const uniforms = createTextureFilterUniforms();
    expect(installTextureFilters(material, uniforms)).toBe(true);
    const shader = { uniforms: {}, fragmentShader: '#include <map_fragment>' };
    const renderer = {};
    material.onBeforeCompile(shader, renderer);
    expect(originalHook).toHaveBeenCalledWith(shader, renderer);
    expect(material.customProgramCacheKey()).toBe('original-shader:gmv-texture-filters-v1');
    expect(shader.uniforms.gmvTexelSize.value.toArray()).toEqual([1 / 512, 1 / 256]);
    uniforms.gmvSharpness.value = 1.5;
    expect(shader.uniforms.gmvSharpness.value).toBe(1.5);
    expect(material.map).toBe(texture);
    expect(texture.version).toBe(0);
    const untextured = new MeshStandardMaterial();
    const originalCompile = untextured.onBeforeCompile;
    expect(installTextureFilters(untextured, uniforms)).toBe(false);
    expect(untextured.onBeforeCompile).toBe(originalCompile);
});

describe('annotations', () => {
    it('matches reordered pins by id rather than position', async () => {
        const onSelect = vi.fn();
        render(<AnnotationOverlay annotations={[annotation('b', 'Second'), annotation('a', 'First')]}
            projectedPins={[pin('a'), pin('b')]} onSelect={onSelect} />);
        await userEvent.click(screen.getByRole('button', { name: 'Annotation 2: First' }));
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    });

    it('updates projected pins when ids change even if coordinates do not', () => {
        expect(projectedPinsChanged([pin('b')], [pin('a')])).toBe(true);
        expect(projectedPinsChanged([pin('a')], [pin('a')])).toBe(false);
    });

    it('retains the creation form and reports failures before a successful retry', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const onSaveDraft = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce();
        render(<AnnotationOverlay canCreate draftAnchor={{ target: { position: [0, 0, 0] }, camera: null }}
            onSaveDraft={onSaveDraft} />);
        const user = userEvent.setup();
        await user.type(screen.getByLabelText('Title'), 'Test');
        expect(screen.getByLabelText('Category')).toBeTruthy();
        expect(screen.getByLabelText('Description')).toBeTruthy();
        await user.click(screen.getByRole('button', { name: 'Save Annotation' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Could not save');
        expect(screen.getByLabelText('Title').value).toBe('Test');
        await user.click(screen.getByRole('button', { name: 'Save Annotation' }));
        await waitFor(() => expect(onSaveDraft).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    });

    it('reports update and delete failures without losing data', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const onUpdate = vi.fn().mockRejectedValue(new Error('offline'));
        const onDelete = vi.fn().mockRejectedValue(new Error('offline'));
        render(<AnnotationOverlay annotations={[annotation('a', 'First')]} selectedId="a"
            canEdit canDelete onUpdate={onUpdate} onDelete={onDelete} />);
        const user = userEvent.setup();
        await user.click(screen.getByRole('button', { name: 'Edit' }));
        await user.click(screen.getByRole('button', { name: 'Save Changes' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Could not save');
        expect(screen.getByLabelText('Title').value).toBe('First');
        await user.click(screen.getByRole('button', { name: 'Cancel annotation edit' }));
        await user.click(screen.getByRole('button', { name: 'Delete' }));
        expect((await screen.findByRole('alert')).textContent).toContain('Could not delete');
        expect(onDelete).toHaveBeenCalledWith('a');
    });
});

describe('scale bar', () => {
    it('computes metric and imperial steps and rejects invalid scales', () => {
        expect(calculateScaleBar(1, 'mm')).toEqual({ widthPx: 100, label: '100 mm' });
        expect(calculateScaleBar(1, 'cm')).toEqual({ widthPx: 100, label: '10 cm' });
        expect(calculateScaleBar(1, 'in')).toEqual({ widthPx: 101.6, label: '4 in' });
        expect(calculateScaleBar(0.01, 'mm')).toEqual({ widthPx: 50, label: '5 m' });
        expect(calculateScaleBar(1e-310, 'mm').label).toBe('5 m');
        expect(calculateScaleBar(1e-100, 'mm').label).toBe('5 m');
        expect(calculateScaleBar(0.38, 'in').label).toBe('1 ft');
        for (const value of [0, -1, NaN, Infinity]) expect(calculateScaleBar(value)).toBeNull();
    });

    it('hides invalid scales and shows a zoom message at extreme scales', () => {
        const { rerender } = render(<ScaleBarOverlay pixelsPerMm={0} isUnscaled={false} />);
        expect(screen.queryByRole('region')).toBeNull();
        rerender(<ScaleBarOverlay pixelsPerMm={0.00001} isUnscaled={false} />);
        expect(screen.getByText('Zoom for scale')).toBeTruthy();
    });

    it('updates scale at small relative changes even at distant zoom levels', () => {
        expect(scaleNeedsUpdate(0, 0.001)).toBe(true);
        expect(scaleNeedsUpdate(0.001, 0.0010005)).toBe(false);
        expect(scaleNeedsUpdate(0.001, 0.001002)).toBe(true);
    });
});

it('does not offer calibration when disabled', () => {
    render(<ToolBanners measureMode isUnscaled enableCalibrate={false} measurementsCount={0} />);
    expect(screen.queryByRole('button', { name: 'Calibrate Scale' })).toBeNull();
});

function HotkeyHarness({ onNudge, label = 'viewport', onCalibrate = vi.fn() }) {
    const ref = useRef(null);
    const [mode, setMode] = useState(false);
    useViewerHotkeys({
        viewportRef: ref, enableMeasure: true, enableCalibrate: false,
        pendingPoint: null, setPendingPoint: vi.fn(), measureMode: mode, setMeasureMode: setMode,
        calibPoints: [], setCalibPoints: vi.fn(), calibrationMode: false,
        setCalibrationMode: onCalibrate, setDownloadMenuOpen: vi.fn(), projectionMode: 'perspective',
        switchProjection: vi.fn(), setShowGrid: vi.fn(), setAutoRotate: vi.fn(),
        setCameraView: vi.fn(), nudgeCamera: onNudge,
    });
    return <><div ref={ref} tabIndex={0} aria-label={label} /><select aria-label={`${label} other`}><option>one</option></select></>;
}

it('only handles shortcuts on the focused viewport and respects disabled tools', () => {
    const onNudge = vi.fn();
    const otherNudge = vi.fn();
    const onCalibrate = vi.fn();
    render(<><HotkeyHarness onNudge={onNudge} onCalibrate={onCalibrate} />
        <HotkeyHarness label="second viewport" onNudge={otherNudge} /></>);
    fireEvent.keyDown(screen.getByLabelText('viewport other'), { key: 'ArrowDown' });
    expect(onNudge).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByLabelText('viewport'), { key: 'ArrowDown' });
    expect(onNudge).toHaveBeenCalledWith('rotateDown');
    expect(otherNudge).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByLabelText('viewport'), { key: 'c' });
    expect(onCalibrate).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByLabelText('viewport'), { key: 'ArrowDown', ctrlKey: true });
    expect(onNudge).toHaveBeenCalledTimes(1);
});

function ExportHarness() {
    const [open, setOpen] = useState(false);
    return <TopBar showHeader={false} enableCalibrate={false} enableMeasure={false}
        enableAnnotationCreate={false} enableDeepLink={false} showTelemetry={false}
        showThemeToggle={false} enableFullscreen={false} enableExport downloadMenuOpen={open}
        setDownloadMenuOpen={setOpen} loading={false} error={null} exporting={false} recordingVideo={false} />;
}

it('shows an AR action only when enabled and reports its active state', async () => {
    const onToggleAR = vi.fn();
    const props = {
        showHeader: false,
        enableCalibrate: false,
        enableMeasure: false,
        enableAnnotationCreate: false,
        enableDeepLink: false,
        enableExport: false,
        showTelemetry: false,
        showThemeToggle: false,
        enableFullscreen: false,
    };
    const { rerender } = render(<TopBar {...props} />);
    expect(screen.queryByRole('button', { name: /augmented reality/i })).toBeNull();

    rerender(<TopBar {...props} enableAR onToggleAR={onToggleAR} />);
    const unavailableAR = screen.getByRole('button', { name: 'Augmented reality unavailable on this device' });
    expect(unavailableAR.disabled).toBe(false);
    expect(unavailableAR.getAttribute('aria-disabled')).toBe('true');

    rerender(<TopBar {...props} enableAR arSupported onToggleAR={onToggleAR} />);
    const enter = screen.getByRole('button', { name: 'View model in augmented reality' });
    expect(enter.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(enter);
    expect(onToggleAR).toHaveBeenCalledTimes(1);

    rerender(<TopBar {...props} enableAR arSupported arActive onToggleAR={onToggleAR} />);
    expect(screen.getByRole('button', { name: 'Exit augmented reality' }).getAttribute('aria-pressed')).toBe('true');
});

it('renders an accessible linked brand logo with independent dimensions and a badge', () => {
    render(<TopBar title="Object" badge="Collection" showHeader
        logo={{ src: '/brand.svg', alt: 'Museum', href: '/collection', width: 96, height: 32 }}
        enableCalibrate={false} enableMeasure={false} enableAnnotationCreate={false}
        enableDeepLink={false} enableExport={false} showTelemetry={false}
        showThemeToggle={false} enableFullscreen={false} />);
    const logoLink = screen.getByRole('link', { name: 'Museum' });
    expect(logoLink.getAttribute('href')).toBe('/collection');
    expect(screen.getByAltText('Museum').getAttribute('width')).toBeNull();
    expect(screen.getByAltText('Museum').style.width).toBe('96px');
    expect(screen.getByAltText('Museum').style.height).toBe('32px');
    expect(screen.getByText('Collection')).toBeTruthy();
});

it('supports collapsing and expanding the title card with accessible state', async () => {
    function CollapsibleTitleHarness() {
        const [collapsed, setCollapsed] = useState(false);
        return (
            <TopBar
                title="Object"
                subtitle="Museum scan"
                badge="GLB"
                showHeader
                collapsibleTitleCard
                titleCardCollapsed={collapsed}
                onToggleTitleCard={() => setCollapsed((prev) => !prev)}
                isUnscaled={false}
                scaleSource="catalog"
                enableCalibrate={false}
                enableMeasure={false}
                enableAnnotationCreate={false}
                enableDeepLink={false}
                enableExport={false}
                showTelemetry={false}
                showThemeToggle={false}
                enableFullscreen={false}
            />
        );
    }
    const user = userEvent.setup();
    const { container } = render(<CollapsibleTitleHarness />);
    const toggle = screen.getByRole('button', { name: 'Collapse model title card' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const controlledId = toggle.getAttribute('aria-controls');
    expect(container.querySelector(`#${CSS.escape(controlledId)}`)?.hidden).toBe(false);
    expect(screen.getByText('Museum scan').hidden).toBe(false);

    await user.click(toggle);
    const expand = screen.getByRole('button', { name: 'Expand model title card' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector(`#${CSS.escape(controlledId)}`)?.hidden).toBe(true);
    expect(screen.getByText('Museum scan').hidden).toBe(true);
});

it('uses ordinary buttons for export and returns focus on Escape', async () => {
    render(<ExportHarness />);
    const user = userEvent.setup();
    const trigger = screen.getByRole('button', { name: 'Export' });
    await user.click(trigger);
    const item = screen.getByRole('button', { name: /Original GLB/ });
    item.focus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Export formats' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
});

function ParadataHarness({ paradata, showParadata = true }) {
    const [open, setOpen] = useState(false);
    return (
        <div>
            <TopBar showHeader={false} enableCalibrate={false} enableMeasure={false}
                enableAnnotationCreate={false} enableDeepLink={false} enableExport={false}
                showTelemetry={false} showThemeToggle={false} enableFullscreen={false}
                paradata={paradata} showParadata={showParadata} paradataOpen={open}
                onToggleParadata={() => setOpen(true)} />
            {showParadata && paradata && (
                <ParadataDrawer paradata={paradata} isOpen={open} onClose={() => setOpen(false)} />
            )}
        </div>
    );
}

it('shows paradata only when provided and enabled, with accessible dialog controls', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<ParadataHarness paradata={null} />);
    expect(screen.queryByRole('button', { name: 'Toggle paradata record' })).toBeNull();
    const record = {
        recordId: 'TEST-1',
        objectMetadata: [{ label: 'Material', value: 'Stone' }],
        textureMaps: [{ name: 'Albedo', statuses: ['MEASURED'], notes: 'Unmodified' }],
        derivedAssets: { assets: [{ asset: 'Mesh', filename: 'mesh.glb', downloadUrl: '/mesh.glb' }] },
    };
    rerender(<ParadataHarness paradata={record} showParadata={false} />);
    expect(screen.queryByRole('button', { name: 'Toggle paradata record' })).toBeNull();
    rerender(<ParadataHarness paradata={record} />);
    const trigger = screen.getByRole('button', { name: 'Toggle paradata record' });
    await user.click(trigger);
    expect(screen.getByRole('dialog', { name: /TEST-1/ })).toBeTruthy();
    expect(screen.getByText('Stone')).toBeTruthy();
    expect(screen.getByText('MEASURED')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'mesh.glb' }).getAttribute('href')).toBe('/mesh.glb');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close paradata record' }));
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'mesh.glb' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close paradata record' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Close paradata record' }));
    expect(screen.queryByRole('dialog')).toBeNull();
});

it('exports the paradata drawer by name from the package', () => {
    expect(PublicParadataDrawer).toBe(ParadataDrawer);
    expect(NamedParadataDrawer).toBe(ParadataDrawer);
});

it('handles Tab when the paradata drawer has no focusable elements', () => {
    render(<ParadataDrawer isOpen paradata={{ recordId: 'TEST' }} onClose={() => {}} />);
    const dialog = screen.getByRole('dialog');
    screen.getByRole('button', { name: 'Close paradata record' }).disabled = true;
    expect(dialog.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).toHaveLength(0);
    const empty = new Proxy([], {
        get(target, property, receiver) {
            if (property === '0' || property === '-1') throw new Error('Empty focus list was indexed');
            return Reflect.get(target, property, receiver);
        },
    });
    vi.spyOn(dialog, 'querySelectorAll').mockReturnValue(empty);
    expect(fireEvent.keyDown(dialog, { key: 'Tab' })).toBe(true);
    expect(fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true })).toBe(true);
});

describe('vertexColors utility', () => {
    it('samples per-vertex colours from a glTF flipY=false texture and falls back to untextured base color', () => {
        // 2x2 RGBA texture: (0,0)=red, (1,0)=green, (0,1)=blue, (1,1)=white
        const pixels = new Uint8Array([
            255, 0, 0, 255,
            0, 255, 0, 255,
            0, 0, 255, 255,
            255, 255, 255, 255,
        ]);
        const tex = new DataTexture(pixels, 2, 2, RGBAFormat, UnsignedByteType);
        tex.flipY = false;
        tex.colorSpace = SRGBColorSpace;

        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array([
            0, 0, 0,
            1, 0, 0,
            0, 1, 0,
            1, 1, 0,
        ]), 3));
        geo.setAttribute('uv', new BufferAttribute(new Float32Array([
            0, 0,
            1, 0,
            0, 1,
            1, 1,
        ]), 2));
        const mat = new MeshBasicMaterial({ map: tex });
        const mesh = new Mesh(geo, mat);

        const attr = sampleVertexColorsFromTexture(mesh, mat, new Map());
        expect(attr).toBeInstanceOf(BufferAttribute);
        expect(attr.count).toBe(4);
        // Vertex 0 at UV (0,0) -> red
        expect(attr.getX(0)).toBeCloseTo(1, 2);
        expect(attr.getY(0)).toBeCloseTo(0, 2);
        expect(attr.getZ(0)).toBeCloseTo(0, 2);
        // Vertex 1 at UV (1,0) -> green
        expect(attr.getX(1)).toBeCloseTo(0, 2);
        expect(attr.getY(1)).toBeCloseTo(1, 2);
        // Vertex 2 at UV (0,1) -> blue
        expect(attr.getZ(2)).toBeCloseTo(1, 2);

        // Untextured material falls back to material.color
        const untexturedMat = new MeshStandardMaterial({ color: 0x00ff00 });
        const fallbackAttr = sampleVertexColorsFromTexture(mesh, untexturedMat, new Map());
        expect(fallbackAttr.getY(0)).toBeGreaterThan(0.9);
        expect(fallbackAttr.getX(0)).toBeCloseTo(0, 3);
    });

    it('computes elevation and curvature diagnostic false-colour ramps', () => {
        const geo = new BufferGeometry();
        // 5-vertex pyramid: apex at center (0, 1, 0) surrounded by 4 base corners at y=0
        geo.setAttribute('position', new BufferAttribute(new Float32Array([
            0, 1, 0,
            -1, 0, -1,
            1, 0, -1,
            1, 0, 1,
            -1, 0, 1,
        ]), 3));
        // Standard CCW winding from +Y so vertex normals point outward (+Y)
        geo.setIndex([
            0, 2, 1,
            0, 3, 2,
            0, 4, 3,
            0, 1, 4,
        ]);
        const mesh = new Mesh(geo, new MeshStandardMaterial());
        const ramp = ['#0000ff', '#ff0000'];

        const elev = computeElevationVertexColors(mesh, new Box3(new Vector3(-1, 0, -1), new Vector3(1, 1, 1)), ramp);
        // Apex at y=1 -> red, base at y=0 -> blue
        expect(elev.getX(0)).toBeCloseTo(1, 2);
        expect(elev.getZ(0)).toBeCloseTo(0, 2);
        expect(elev.getX(1)).toBeCloseTo(0, 2);
        expect(elev.getZ(1)).toBeCloseTo(1, 2);

        // Convex apex vs concave pit have opposite signed curvature
        const convexCurv = computeCurvatureVertexColors(mesh, ramp);
        const pitGeo = geo.clone();
        pitGeo.attributes.position.setY(0, -1);
        pitGeo.deleteAttribute('normal');
        const pitMesh = new Mesh(pitGeo, new MeshStandardMaterial());
        const concaveCurv = computeCurvatureVertexColors(pitMesh, ramp);
        // Convex apex should be warmer (higher red / lower blue) than concave pit
        expect(convexCurv.getX(0)).toBeGreaterThan(concaveCurv.getX(0));
        expect(concaveCurv.getZ(0)).toBeGreaterThan(convexCurv.getZ(0));

        // Unindexed mesh welds shared vertices so curvature still differentiates the apex
        const nonIndexedMesh = new Mesh(geo.toNonIndexed(), new MeshStandardMaterial());
        const unindexedCurv = computeCurvatureVertexColors(nonIndexedMesh, ramp);
        expect(unindexedCurv.count).toBe(nonIndexedMesh.geometry.attributes.position.count);
        expect(unindexedCurv.getX(0)).toBeGreaterThan(0.5);
    });

    it('resolves custom RGB, scalar ramp, per-mesh map, and callback vertex colours', () => {
        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0]), 3));
        const mesh = new Mesh(geo, new MeshStandardMaterial());
        mesh.name = 'artifact';

        const scalarAttr = resolveMeshVertexColors({
            mesh,
            vertexColors: [0, 1],
            vertexColorRamp: ['#0000ff', '#ff0000'],
        });
        expect(scalarAttr.getZ(0)).toBeCloseTo(1, 2);
        expect(scalarAttr.getX(1)).toBeCloseTo(1, 2);

        const mappedAttr = resolveMeshVertexColors({
            mesh,
            vertexColors: { artifact: new Float32Array([0.2, 0.4, 0.6, 0.8, 0.1, 0.3]) },
        });
        expect(mappedAttr.getX(0)).toBeCloseTo(0.2, 4);
        expect(mappedAttr.getZ(1)).toBeCloseTo(0.3, 4);

        const embedded = new BufferAttribute(new Float32Array([1, 1, 0, 0, 1, 1]), 3);
        const fallthrough = resolveMeshVertexColors({
            mesh,
            originalColorAttribute: embedded,
            vertexColors: ({ name }) => (name === 'other' ? [0, 0] : null),
        });
        expect(fallthrough).toBe(embedded);
        expect(new Color().setRGB(fallthrough.getX(0), fallthrough.getY(0), fallthrough.getZ(0)).getHex()).toBe(0xffff00);
    });
});
