import '../src/web-component.js';

const viewer = document.querySelector('glb-model-viewer');

viewer.addEventListener('viewer-load', ({ detail }) => {
    console.info('Shadow DOM model loaded', detail);
});
