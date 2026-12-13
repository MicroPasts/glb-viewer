import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('../src/web-component.js', () => ({}));

let renderEmbed;

beforeEach(async () => {
    document.body.innerHTML = '<main id="embed"></main>';
    if (!renderEmbed) ({ renderEmbed } = await import('../demo/embed.js'));
});

it('passes an encoded model URL, including its query string, to the viewer', () => {
    const container = document.getElementById('embed');
    const model = 'https://models.example/object.gltf?token=a%2Bb&version=2';
    renderEmbed(container, `https://viewer.example/glb-viewer/embed.html?modelUrl=${encodeURIComponent(model)}`);
    const viewer = container.querySelector('glb-model-viewer');
    expect(viewer.getAttribute('model-url')).toBe(model);
    expect(viewer.getAttribute('desktop-rail-controls')).toBe('true');
});

it('resolves relative URLs against the embed page', () => {
    const container = document.getElementById('embed');
    renderEmbed(container, 'https://viewer.example/glb-viewer/embed.html?modelUrl=.%2Fmodels%2Fobject.glb');
    expect(container.querySelector('glb-model-viewer').getAttribute('model-url'))
        .toBe('https://viewer.example/glb-viewer/models/object.glb');
});

it.each([
    'https://viewer.example/embed.html',
    'https://viewer.example/embed.html?modelUrl=%20',
    'https://viewer.example/embed.html?modelUrl=javascript%3Aalert(1)',
    'https://viewer.example/embed.html?modelUrl=http%3A%2F%2F%5B',
])('shows an error instead of mounting a viewer for an invalid model URL', (url) => {
    const container = document.getElementById('embed');
    renderEmbed(container, url);
    expect(container.querySelector('[role="alert"]').textContent).toContain('modelUrl');
    expect(container.querySelector('glb-model-viewer')).toBeNull();
});
