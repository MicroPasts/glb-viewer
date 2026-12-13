import '../src/web-component.js';

export function renderEmbed(container, pageUrl) {
    const url = new URL(pageUrl);
    const modelUrl = url.searchParams.get('modelUrl')?.trim();
    let resolvedUrl;

    if (modelUrl) {
        try {
            resolvedUrl = new URL(modelUrl, url);
        } catch {
            // Report malformed URLs alongside unsupported protocols below.
        }
    }

    if (!resolvedUrl || !['http:', 'https:'].includes(resolvedUrl.protocol)) {
        const error = document.createElement('p');
        error.className = 'embed-error';
        error.setAttribute('role', 'alert');
        error.textContent = 'Provide a valid HTTP(S) model URL in the modelUrl query parameter.';
        container.replaceChildren(error);
        return;
    }

    const viewer = document.createElement('glb-model-viewer');
    viewer.setAttribute('model-url', resolvedUrl.href);
    viewer.setAttribute('desktop-rail-controls', 'true');
    container.replaceChildren(viewer);
}

renderEmbed(document.getElementById('embed'), window.location.href);
