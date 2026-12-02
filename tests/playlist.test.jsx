import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as THREE from 'three';
import PlaylistFilmstrip from '../src/components/ModelViewer/components/PlaylistFilmstrip';
import { getModelThumbnail } from '../src/components/ModelViewer/utils/modelThumbnails';

const mocks = vi.hoisted(() => ({
    load: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    contextLoss: vi.fn(),
}));
vi.mock('three', async (importOriginal) => ({
    ...await importOriginal(),
    WebGLRenderer: class {
        domElement = { toDataURL: () => 'data:image/png;base64,cHJldmlldw==' };
        extensions = { has: () => false };
        capabilities = {};
        setSize() {}
        setPixelRatio() {}
        render = mocks.render;
        dispose = mocks.dispose;
        forceContextLoss = mocks.contextLoss;
    },
    PMREMGenerator: class {
        fromScene() { return { texture: null, dispose() {} }; }
        dispose() {}
    },
}));
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
    GLTFLoader: class {
        setDRACOLoader() { return this; }
        setKTX2Loader() { return this; }
        loadAsync = mocks.load;
    },
}));

afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

function loadedModel() {
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial()));
    return { scene, scenes: [scene] };
}

it('generates selectable previews and highlights the controlled active model', async () => {
    mocks.load.mockImplementation(async () => loadedModel());
    const playlist = [{ modelUrl: '/select-a.glb', title: 'First' }, { modelUrl: '/select-b.glb', title: 'Second' }];
    const onSelectModel = vi.fn();
    const { rerender } = render(<PlaylistFilmstrip playlist={playlist}
        modelUrl={playlist[0].modelUrl} onSelectModel={onSelectModel} />);
    await waitFor(() => expect(screen.getAllByAltText('')).toHaveLength(2));
    expect(screen.getByRole('button', { name: 'First' }).getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Second' }));
    expect(onSelectModel).toHaveBeenCalledWith(playlist[1]);
    rerender(<PlaylistFilmstrip playlist={playlist} modelUrl={playlist[1].modelUrl} onSelectModel={onSelectModel} />);
    expect(screen.getByRole('button', { name: 'Second' }).getAttribute('aria-pressed')).toBe('true');
    expect(mocks.load).toHaveBeenCalledTimes(2);
});

it('collapses and restores the playlist without regenerating previews or changing selection', async () => {
    mocks.load.mockImplementation(async () => loadedModel());
    const playlist = [{ modelUrl: '/collapse-a.glb', title: 'First' }, { modelUrl: '/collapse-b.glb', title: 'Second' }];
    const onSelectModel = vi.fn();
    const { rerender } = render(<PlaylistFilmstrip playlist={playlist}
        modelUrl={playlist[0].modelUrl} onSelectModel={onSelectModel} />);
    await waitFor(() => expect(screen.getAllByAltText('')).toHaveLength(2));
    const user = userEvent.setup();
    const nav = screen.getByRole('navigation', { name: 'Model playlist' });
    const preview = screen.getAllByAltText('')[0];
    await user.click(screen.getByRole('button', { name: 'Hide playlist' }));
    const toggle = screen.getByRole('button', { name: 'Show playlist' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe(nav.id);
    expect(document.activeElement).toBe(toggle);
    expect(screen.queryByRole('navigation', { name: 'Model playlist' })).toBeNull();
    rerender(<PlaylistFilmstrip playlist={playlist} modelUrl={playlist[1].modelUrl} onSelectModel={onSelectModel} />);
    expect(screen.getByRole('button', { name: 'Show playlist' })).toBe(toggle);
    await user.keyboard('{Enter}');
    expect(screen.getByRole('navigation', { name: 'Model playlist' })).toBe(nav);
    expect(screen.getAllByAltText('')[0]).toBe(preview);
    expect(screen.getByRole('button', { name: 'Second' }).getAttribute('aria-pressed')).toBe('true');
    expect(mocks.load).toHaveBeenCalledTimes(2);
    expect(onSelectModel).not.toHaveBeenCalled();
});

it('deduplicates requests, serializes rendering, and persists previews across module reloads', async () => {
    let finish;
    mocks.load.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }))
        .mockImplementation(async () => loadedModel());
    const first = getModelThumbnail('/cache-a.glb');
    const duplicate = getModelThumbnail('/cache-a.glb');
    const second = getModelThumbnail('/cache-b.glb');
    expect(first).toBe(duplicate);
    await waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(1));
    finish(loadedModel());
    const [image] = await Promise.all([first, second]);
    expect(image).toMatch(/^data:image\/png;base64,/);
    expect(mocks.dispose).toHaveBeenCalledTimes(2);
    expect(mocks.contextLoss).toHaveBeenCalledTimes(2);
    expect(localStorage.length).toBe(2);
    vi.resetModules();
    const { getModelThumbnail: getAfterReload } = await import('../src/components/ModelViewer/utils/modelThumbnails');
    expect(await getAfterReload('/cache-a.glb')).toBe(image);
    expect(mocks.load).toHaveBeenCalledTimes(2);
});

it('reports failed previews, continues the queue, and allows retry without selecting a model', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.load.mockRejectedValueOnce(new Error('offline')).mockImplementation(async () => loadedModel());
    const onSelectModel = vi.fn();
    render(<PlaylistFilmstrip playlist={[{ modelUrl: '/retry.glb', title: 'Retry model' },
        { modelUrl: '/healthy.glb', title: 'Healthy model' }]}
        modelUrl="/retry.glb" onSelectModel={onSelectModel} />);
    expect((await screen.findByRole('status')).textContent).toContain('Preview unavailable');
    await userEvent.click(screen.getByRole('button', { name: 'Retry preview' }));
    await waitFor(() => expect(screen.getAllByAltText('')).toHaveLength(2));
    expect(onSelectModel).not.toHaveBeenCalled();
    expect(mocks.contextLoss).toHaveBeenCalledTimes(3);
});

it('still displays a preview when persistent storage is unavailable and logs the limitation', async () => {
    mocks.load.mockImplementation(async () => loadedModel());
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Quota exceeded'); });
    expect(await getModelThumbnail('/quota.glb')).toMatch(/^data:image\/png;base64,/);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('Could not persist'), expect.any(Error));
    await getModelThumbnail('/quota.glb');
    expect(mocks.load).toHaveBeenCalledTimes(1);
});
