import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DEFAULT_DRACO_PATH, DEFAULT_KTX2_PATH, disposeObjectTree, isIOSLikeDevice } from './threeHelpers';

const thumbnails = new Map();
let queue = Promise.resolve();

export async function renderModelThumbnail(modelUrl, { dracoDecoderPath, ktx2TranscoderPath }) {
    if (isIOSLikeDevice()) return null;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    const draco = new DRACOLoader().setDecoderPath(dracoDecoderPath);
    const ktx2 = new KTX2Loader().setTranscoderPath(ktx2TranscoderPath);
    let gltf;
    let environment;
    try {
        renderer.setSize(160, 112);
        renderer.setPixelRatio(1);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        ktx2.detectSupport(renderer);
        const loader = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx2);
        gltf = await loader.loadAsync(modelUrl);
        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#090d16');
        const room = new RoomEnvironment();
        const pmrem = new THREE.PMREMGenerator(renderer);
        try {
            environment = pmrem.fromScene(room);
        } finally {
            room.dispose();
            pmrem.dispose();
        }
        scene.environment = environment.texture;
        scene.add(new THREE.AmbientLight(0xffffff, 0.6));
        scene.add(gltf.scene);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        if (box.isEmpty()) throw new Error('Model has no visible bounds');
        const center = box.getCenter(new THREE.Vector3());
        const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
        if (!Number.isFinite(radius) || radius <= 0) throw new Error('Model has invalid bounds');
        const camera = new THREE.PerspectiveCamera(45, 160 / 112, radius / 100, radius * 100);
        const distance = radius / Math.sin(THREE.MathUtils.degToRad(22.5)) * 1.15;
        camera.position.copy(center).add(new THREE.Vector3(0.45, 0.3, 0.85).normalize().multiplyScalar(distance));
        camera.lookAt(center);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
    } finally {
        gltf?.scenes.forEach(disposeObjectTree);
        environment?.dispose();
        draco.dispose();
        ktx2.dispose();
        renderer.dispose();
    }
}

export function getModelThumbnail(modelUrl, {
    dracoDecoderPath = DEFAULT_DRACO_PATH,
    ktx2TranscoderPath = DEFAULT_KTX2_PATH,
} = {}) {
    const url = new URL(modelUrl, document.baseURI).href;
    const key = `gmv-thumbnail-v1:${JSON.stringify([url, dracoDecoderPath, ktx2TranscoderPath])}`;
    if (thumbnails.has(key)) return thumbnails.get(key);

    const job = queue.then(async () => {
        try {
            const cached = window.localStorage.getItem(key);
            if (cached?.startsWith('data:image/png;base64,')) return cached;
        } catch (error) {
            console.warn('Could not read the model thumbnail cache:', error);
        }
        const thumbnail = await renderModelThumbnail(url, { dracoDecoderPath, ktx2TranscoderPath });
        if (!thumbnail) return null;
        try {
            window.localStorage.setItem(key, thumbnail);
        } catch (error) {
            console.warn('Could not persist the model thumbnail; cached for this page only:', error);
        }
        return thumbnail;
    });
    thumbnails.set(key, job);
    queue = job.catch(() => {
        // Failed jobs must not block other models, and may be retried.
        thumbnails.delete(key);
    });
    return job;
}
