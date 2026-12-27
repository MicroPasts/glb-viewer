import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import ModelViewer from '../src/components/ModelViewer';

const mocks = vi.hoisted(() => ({ loads: [], renderers: [], controls: [] }));

vi.mock('three', async (importOriginal) => {
    const actual = await importOriginal();
    return {
        ...actual,
        WebGLRenderer: class {
            constructor({ canvas } = {}) {
                this.domElement = canvas || document.createElement('canvas');
                mocks.renderers.push(this);
            }
            shadowMap = {};
            extensions = { has: () => false };
            capabilities = { maxTextureSize: 8192 };
            xr = { enabled: false, setReferenceSpaceType: vi.fn() };
            setPixelRatio = vi.fn();
            setSize = vi.fn();
            setAnimationLoop = vi.fn();
            render = vi.fn();
            dispose = vi.fn();
            forceContextLoss = vi.fn();
        },
        PMREMGenerator: class {
            fromScene() { return { texture: new actual.Texture(), dispose: vi.fn() }; }
            dispose() {}
        },
        Clock: class { getDelta() { return 0; } },
    };
});

vi.mock('three/examples/jsm/controls/OrbitControls.js', async () => {
    const { Vector3 } = await import('three');
    return {
        OrbitControls: class {
            constructor() { mocks.controls.push(this); }
            target = new Vector3();
            update = vi.fn();
            dispose = vi.fn();
        },
    };
});

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
    GLTFLoader: class {
        setDRACOLoader() { return this; }
        setKTX2Loader() { return this; }
        load(url, onLoad, onProgress, onError) { mocks.loads.push({ url, onLoad, onProgress, onError }); }
    },
}));

beforeEach(() => {
    mocks.loads.length = 0;
    mocks.renderers.length = 0;
    mocks.controls.length = 0;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {},
    });
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

function model() {
    const scene = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 2, 1);
    const material = new THREE.MeshStandardMaterial({ map: new THREE.Texture({ width: 64, height: 64 }) });
    scene.add(new THREE.Mesh(geometry, material));
    return { scene, animations: [], geometry, material };
}

it('opts into desktop rails and follows compact viewport changes without remounting', async () => {
    let onChange;
    const mediaQuery = {
        matches: false,
        addEventListener: vi.fn((type, listener) => { onChange = listener; }),
        removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery));
    const { container, rerender, unmount } = render(<ModelViewer modelUrl="/first.glb" />);
    const root = container.querySelector('.gmv-root');
    expect(root.classList.contains('gmv-compact-layout')).toBe(false);
    act(() => onChange({ matches: true }));
    expect(root.classList.contains('gmv-compact-layout')).toBe(true);
    act(() => onChange({ matches: false }));
    expect(root.classList.contains('gmv-compact-layout')).toBe(false);

    rerender(<ModelViewer modelUrl="/first.glb" desktopRailControls />);
    expect(root.classList.contains('gmv-compact-layout')).toBe(true);
    expect(root.classList.contains('gmv-desktop-rail')).toBe(true);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Open camera tools' }));
    expect(screen.getByRole('button', { name: 'Close camera tools' }).getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Open appearance tools' }));
    expect(screen.getByRole('button', { name: 'Open camera tools' }).getAttribute('aria-expanded')).toBe('false');
    rerender(<ModelViewer modelUrl="/first.glb" />);
    expect(root.classList.contains('gmv-compact-layout')).toBe(false);
    expect(root.classList.contains('gmv-desktop-rail')).toBe(false);
    expect(screen.getByRole('button', { name: 'Close appearance tools' })).toBeTruthy();
    unmount();
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', onChange);
});

it('provides desktop title-card sizing and controllable collapse/expand mode with desktopRailControls', async () => {
    const user = userEvent.setup();
    const onTitleCardCollapsedChange = vi.fn();
    const { container, rerender } = render(
        <ModelViewer
            modelUrl="/first.glb"
            title="Sphinx of Hatshepsut"
            subtitle="Indurated Limestone"
            badge="GLB"
            desktopRailControls
            onTitleCardCollapsedChange={onTitleCardCollapsedChange}
        />
    );
    const root = container.querySelector('.gmv-root');
    const header = container.querySelector('.gmv-title-card');
    expect(root.classList.contains('gmv-desktop-rail')).toBe(true);
    expect(header.classList.contains('gmv-title-card-collapsible')).toBe(true);
    expect(header.classList.contains('gmv-title-card-collapsed')).toBe(false);
    expect(screen.getByText('Indurated Limestone').hidden).toBe(false);

    const collapseBtn = screen.getByRole('button', { name: 'Collapse model title card' });
    expect(collapseBtn.getAttribute('aria-expanded')).toBe('true');
    await user.click(collapseBtn);
    expect(onTitleCardCollapsedChange).toHaveBeenCalledWith(true);
    expect(header.classList.contains('gmv-title-card-collapsed')).toBe(true);
    expect(screen.getByText('Indurated Limestone').hidden).toBe(true);

    const expandBtn = screen.getByRole('button', { name: 'Expand model title card' });
    expect(expandBtn.getAttribute('aria-expanded')).toBe('false');
    await user.click(expandBtn);
    expect(onTitleCardCollapsedChange).toHaveBeenCalledWith(false);
    expect(header.classList.contains('gmv-title-card-collapsed')).toBe(false);

    rerender(
        <ModelViewer
            modelUrl="/first.glb"
            title="Sphinx of Hatshepsut"
            subtitle="Indurated Limestone"
            desktopRailControls
            collapsibleTitleCard={false}
        />
    );
    expect(screen.queryByRole('button', { name: /model title card/i })).toBeNull();
    expect(header.classList.contains('gmv-title-card-collapsed')).toBe(false);

    rerender(
        <ModelViewer
            modelUrl="/first.glb"
            title="Sphinx of Hatshepsut"
            subtitle="Indurated Limestone"
            titleCardCollapsed={true}
            onTitleCardCollapsedChange={onTitleCardCollapsedChange}
        />
    );
    expect(container.querySelector('.gmv-title-card').classList.contains('gmv-title-card-collapsed')).toBe(true);
    expect(screen.getByRole('button', { name: 'Expand model title card' }).getAttribute('aria-expanded')).toBe('false');
});

it('keeps an open filmstrip open for the next model in the sequence under desktopRailControls', async () => {
    const user = userEvent.setup();
    const playlist = [
        { modelUrl: '/seq-1.glb', title: 'First Model' },
        { modelUrl: '/seq-2.glb', title: 'Second Model' },
        { modelUrl: '/seq-3.glb', title: 'Third Model' },
    ];

    function StatefulPlaylistHost({ remountOnChange = false }) {
        const [activeUrl, setActiveUrl] = React.useState(playlist[0].modelUrl);
        return (
            <ModelViewer
                key={remountOnChange ? activeUrl : 'shared'}
                modelUrl={activeUrl}
                desktopRailControls
                showFilmstrip
                playlist={playlist}
                onSelectModel={(next) => setActiveUrl(next.modelUrl)}
            />
        );
    }

    // 1. Same mounted instance: open filmstrip -> advance to next model -> stays open
    const { unmount } = render(<StatefulPlaylistHost remountOnChange={false} />);
    const railToggle = screen.getByRole('button', { name: 'Show model playlist' });
    expect(railToggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(railToggle);
    expect(screen.getByRole('button', { name: 'Hide model playlist' }).getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Second Model' }));
    expect(screen.getByRole('button', { name: 'Hide model playlist' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('navigation', { name: 'Model playlist' }).hidden).toBe(false);
    unmount();

    // 2. Remounted instance (e.g. keyed by model): open filmstrip -> advance -> stays open across remount
    render(<StatefulPlaylistHost remountOnChange={true} />);
    const remountToggle = screen.getByRole('button', { name: 'Show model playlist' });
    expect(remountToggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(remountToggle);
    expect(screen.getByRole('button', { name: 'Hide model playlist' }).getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Second Model' }));
    expect(screen.getByRole('button', { name: 'Hide model playlist' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('navigation', { name: 'Model playlist' }).hidden).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Third Model' }));
    expect(screen.getByRole('button', { name: 'Hide model playlist' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('navigation', { name: 'Model playlist' }).hidden).toBe(false);
});

it('starts the playlist collapsed with desktop rails and retains its toggle without a bottom toolbar', () => {
    const playlist = [{ modelUrl: '/first.glb', title: 'First' }];
    const { container } = render(<ModelViewer modelUrl="/first.glb" desktopRailControls
        showFilmstrip showBottomToolbar={false} playlist={playlist} onSelectModel={vi.fn()} />);
    expect(container.querySelector('.gmv-root').classList.contains('gmv-playlist-rail')).toBe(false);
    expect(screen.getByRole('button', { name: 'Show playlist' }).getAttribute('aria-expanded')).toBe('false');
});

it('retains the renderer, controls, open filter panel, and settings while replacing only the model', async () => {
    const first = model();
    const second = model();
    const disposeGeometry = vi.spyOn(first.geometry, 'dispose');
    const disposeMaterial = vi.spyOn(first.material, 'dispose');
    const { rerender, unmount } = render(<ModelViewer modelUrl="/first.glb" enableDeepLink={false} />);
    act(() => mocks.loads[0].onLoad(first));
    const canvas = screen.getByRole('application').querySelector('canvas');
    const toolbar = screen.getByRole('navigation', { name: 'Viewport rendering and camera controls' });
    const group = first.scene.parent;
    await userEvent.click(screen.getByText('Texture filters'));
    const sharpness = screen.getByRole('slider', { name: 'Texture sharpness' });
    fireEvent.change(sharpness, { target: { value: '1.2' } });
    fireEvent.change(screen.getByRole('slider', { name: 'Tone mapping exposure' }), { target: { value: '1.4' } });

    rerender(<ModelViewer modelUrl="/second.glb" enableDeepLink={false} />);
    expect(mocks.renderers).toHaveLength(2); // Main canvas and orientation gizmo.
    expect(mocks.controls).toHaveLength(1);
    expect(screen.getByRole('application').querySelector('canvas')).toBe(canvas);
    expect(screen.getByRole('navigation', { name: 'Viewport rendering and camera controls' })).toBe(toolbar);
    expect(screen.getByRole('slider', { name: 'Texture sharpness' })).toBe(sharpness);
    expect(sharpness.value).toBe('1.2');
    expect(sharpness.closest('details').open).toBe(true);
    expect(disposeGeometry).not.toHaveBeenCalled();
    expect(first.scene.parent).toBe(group);
    expect(screen.getByRole('application').getAttribute('aria-busy')).toBe('true');

    await userEvent.click(screen.getByRole('button', { name: 'Shading mode: Normals', exact: true }));
    const normals = first.scene.children[0].material;
    const disposeNormals = vi.spyOn(normals, 'dispose');
    act(() => mocks.loads[1].onLoad(second));
    expect(first.scene.parent).toBeNull();
    expect(second.scene.parent).toBe(group);
    expect(disposeGeometry).toHaveBeenCalledTimes(1);
    expect(disposeMaterial).toHaveBeenCalledTimes(1);
    expect(disposeNormals).not.toHaveBeenCalled();
    expect(second.scene.children[0].material).toBe(normals);
    expect(mocks.renderers[0].toneMappingExposure).toBe(1.4);
    expect(mocks.renderers[0].dispose).not.toHaveBeenCalled();
    unmount();
    expect(mocks.renderers[0].dispose).toHaveBeenCalledTimes(1);
    expect(mocks.controls[0].dispose).toHaveBeenCalledTimes(1);
});

it('ignores superseded loads and preserves the previous model after an error until a successful retry', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onLoad = vi.fn();
    const onError = vi.fn();
    const first = model();
    const stale = model();
    const recovered = model();
    const disposeStale = vi.spyOn(stale.geometry, 'dispose');
    const { rerender } = render(<ModelViewer modelUrl="/initial.glb" onLoad={onLoad} onError={onError} />);
    act(() => mocks.loads[0].onLoad(first));
    const group = first.scene.parent;
    rerender(<ModelViewer modelUrl="/slow.glb" onLoad={onLoad} onError={onError} />);
    rerender(<ModelViewer modelUrl="/fast.glb" onLoad={onLoad} onError={onError} />);
    act(() => mocks.loads[1].onLoad(stale));
    expect(disposeStale).toHaveBeenCalledTimes(1);
    expect(first.scene.parent).toBe(group);
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('progressbar', { name: 'Loading 3D geometry' })).toBeTruthy();

    act(() => mocks.loads[2].onError(new Error('offline')));
    expect(screen.getByRole('alert').textContent).toContain('3D Asset Load Error');
    expect(first.scene.parent).toBe(group);
    expect(onError).toHaveBeenCalledTimes(1);
    rerender(<ModelViewer modelUrl="/recovered.glb" onLoad={onLoad} onError={onError} />);
    act(() => mocks.loads[3].onLoad(recovered));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(recovered.scene.parent).toBe(group);
    expect(first.scene.parent).toBeNull();
    expect(onLoad).toHaveBeenCalledTimes(2);
    expect(mocks.renderers).toHaveLength(2);
});
