import * as THREE from 'three';

export const DEFAULT_VERTEX_COLOR_RAMP = ['#1d4ed8', '#06b6d4', '#22c55e', '#facc15', '#ef4444'];
export const VALID_VERTEX_COLOR_MODES = ['auto', 'embedded', 'texture', 'elevation', 'curvature'];

const MAX_TEXTURE_SAMPLE_DIM = 2048;

export function normalizeVertexColorMode(mode) {
    if (typeof mode !== 'string') return 'auto';
    const normalized = mode.trim().toLowerCase();
    return VALID_VERTEX_COLOR_MODES.includes(normalized) ? normalized : 'auto';
}

export function parseColorRamp(ramp) {
    const rawStops = Array.isArray(ramp) && ramp.length > 0 ? ramp : DEFAULT_VERTEX_COLOR_RAMP;
    const parsed = [];
    for (const stop of rawStops) {
        if (stop && stop.isColor) {
            parsed.push(stop.clone());
        } else if (typeof stop === 'string' || typeof stop === 'number') {
            try {
                parsed.push(new THREE.Color(stop));
            } catch {
                // Skip invalid stop
            }
        }
    }
    if (parsed.length === 0) {
        return DEFAULT_VERTEX_COLOR_RAMP.map((hex) => new THREE.Color(hex));
    }
    return parsed;
}

export function sampleColorRamp(t, parsedRamp, target = new THREE.Color()) {
    const clamped = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0.5;
    if (parsedRamp.length === 1) {
        return target.copy(parsedRamp[0]);
    }
    const scaled = clamped * (parsedRamp.length - 1);
    const low = Math.floor(scaled);
    const high = Math.min(parsedRamp.length - 1, low + 1);
    const frac = scaled - low;
    return target.copy(parsedRamp[low]).lerp(parsedRamp[high], frac);
}

function wrapCoord(value, wrapping) {
    if (wrapping === THREE.RepeatWrapping) {
        return ((value % 1) + 1) % 1;
    }
    if (wrapping === THREE.MirroredRepeatWrapping) {
        const mod = ((value % 2) + 2) % 2;
        return mod > 1 ? 2 - mod : mod;
    }
    return Math.min(1, Math.max(0, value));
}

export function extractTexturePixels(texture, cache) {
    if (!texture || !texture.image) return null;
    if (cache?.has(texture)) return cache.get(texture);

    const image = texture.image;
    let result = null;

    // DataTexture or raw RGBA/RGB buffer (not GPU-compressed)
    if (
        !texture.isCompressedTexture &&
        image.data &&
        Number.isFinite(image.width) &&
        Number.isFinite(image.height) &&
        image.width > 0 &&
        image.height > 0
    ) {
        const pixelCount = image.width * image.height;
        const channels = Math.round(image.data.length / pixelCount);
        if (channels === 3 || channels === 4) {
            const isFloat = image.data instanceof Float32Array;
            result = {
                data: image.data,
                width: image.width,
                height: image.height,
                channels,
                scale: isFloat ? 1 : 1 / 255,
            };
        }
    } else if (typeof document !== 'undefined') {
        const srcWidth = image.naturalWidth || image.videoWidth || image.width || 0;
        const srcHeight = image.naturalHeight || image.videoHeight || image.height || 0;
        if (srcWidth > 0 && srcHeight > 0) {
            try {
                const factor = Math.min(1, MAX_TEXTURE_SAMPLE_DIM / Math.max(srcWidth, srcHeight));
                const width = Math.max(1, Math.round(srcWidth * factor));
                const height = Math.max(1, Math.round(srcHeight * factor));
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (ctx && typeof ctx.drawImage === 'function' && typeof ctx.getImageData === 'function') {
                    ctx.drawImage(image, 0, 0, width, height);
                    const imageData = ctx.getImageData(0, 0, width, height);
                    if (imageData?.data) {
                        result = {
                            data: imageData.data,
                            width,
                            height,
                            channels: 4,
                            scale: 1 / 255,
                        };
                    }
                }
            } catch {
                // Cross-origin or unreadable canvas image; gracefully fall back
                result = null;
            }
        }
    }

    cache?.set(texture, result);
    return result;
}

function getVertexMaterialIndices(geometry, materialCount) {
    const vertexCount = geometry.attributes.position.count;
    const indices = new Uint16Array(vertexCount);
    const groups = geometry.groups;
    if (!groups || groups.length === 0 || materialCount <= 1) return indices;

    const indexAttr = geometry.index;
    for (const group of groups) {
        const matIndex = Math.min(Math.max(0, group.materialIndex ?? 0), materialCount - 1);
        const start = Math.max(0, group.start);
        const end = group.count === Infinity
            ? (indexAttr ? indexAttr.count : vertexCount)
            : Math.min(start + group.count, indexAttr ? indexAttr.count : vertexCount);
        if (indexAttr) {
            for (let i = start; i < end; i++) {
                indices[indexAttr.getX(i)] = matIndex;
            }
        } else {
            for (let i = start; i < end; i++) {
                indices[i] = matIndex;
            }
        }
    }
    return indices;
}

export function sampleVertexColorsFromTexture(mesh, originalMaterial, texturePixelCache) {
    const geometry = mesh?.geometry;
    const posAttr = geometry?.attributes?.position;
    if (!posAttr || posAttr.count === 0) return null;

    const mats = Array.isArray(originalMaterial)
        ? originalMaterial
        : originalMaterial
            ? [originalMaterial]
            : [];
    if (mats.length === 0) return null;

    const uvAttr = geometry.attributes.uv;
    const matEntries = mats.map((mat) => {
        const map = mat?.map || null;
        const pixels = uvAttr && map ? extractTexturePixels(map, texturePixelCache) : null;
        if (map && map.matrixAutoUpdate) map.updateMatrix();
        return {
            mat,
            map,
            pixels,
            isSRGB: map?.colorSpace === THREE.SRGBColorSpace,
            tint: mat?.color?.isColor ? mat.color : null,
        };
    });

    const hasSampleableTexture = matEntries.some((entry) => entry.pixels !== null);
    const hasUntexturedColor = !hasSampleableTexture && matEntries.some((entry) => !entry.map && entry.tint !== null);
    if (!hasSampleableTexture && !hasUntexturedColor) return null;

    const vertexCount = posAttr.count;
    const colors = new Float32Array(vertexCount * 3);
    const matIndices = mats.length > 1 ? getVertexMaterialIndices(geometry, mats.length) : null;
    const uvVec = new THREE.Vector2();
    const tmpColor = new THREE.Color();

    for (let i = 0; i < vertexCount; i++) {
        const entry = matEntries[matIndices ? matIndices[i] : 0] || matEntries[0];
        if (entry.pixels && uvAttr && entry.map) {
            uvVec.set(uvAttr.getX(i), uvAttr.getY(i));
            uvVec.applyMatrix3(entry.map.matrix);
            const u = wrapCoord(uvVec.x, entry.map.wrapS);
            const v = wrapCoord(uvVec.y, entry.map.wrapT);
            const px = Math.min(entry.pixels.width - 1, Math.max(0, Math.round(u * (entry.pixels.width - 1))));
            const pyRaw = entry.map.flipY ? 1 - v : v;
            const py = Math.min(entry.pixels.height - 1, Math.max(0, Math.round(pyRaw * (entry.pixels.height - 1))));
            const offset = (py * entry.pixels.width + px) * entry.pixels.channels;
            const r = entry.pixels.data[offset] * entry.pixels.scale;
            const g = entry.pixels.data[offset + 1] * entry.pixels.scale;
            const b = entry.pixels.data[offset + 2] * entry.pixels.scale;
            if (entry.isSRGB) {
                tmpColor.setRGB(r, g, b, THREE.SRGBColorSpace);
            } else {
                tmpColor.setRGB(r, g, b);
            }
            if (entry.tint) tmpColor.multiply(entry.tint);
        } else if (entry.tint) {
            tmpColor.copy(entry.tint);
        } else {
            tmpColor.setHex(0xcccccc);
        }

        const c3 = i * 3;
        colors[c3] = tmpColor.r;
        colors[c3 + 1] = tmpColor.g;
        colors[c3 + 2] = tmpColor.b;
    }

    return new THREE.BufferAttribute(colors, 3);
}

export function computeElevationVertexColors(mesh, modelBounds, ramp) {
    const geometry = mesh?.geometry;
    const posAttr = geometry?.attributes?.position;
    if (!posAttr || posAttr.count === 0) return null;

    mesh.updateWorldMatrix(true, false);
    const parsedRamp = parseColorRamp(ramp);
    const vertexCount = posAttr.count;
    const worldY = new Float32Array(vertexCount);
    const pt = new THREE.Vector3();

    let localMinY = Infinity;
    let localMaxY = -Infinity;
    for (let i = 0; i < vertexCount; i++) {
        pt.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
        worldY[i] = pt.y;
        if (pt.y < localMinY) localMinY = pt.y;
        if (pt.y > localMaxY) localMaxY = pt.y;
    }

    const useModelBounds = modelBounds && !modelBounds.isEmpty() && modelBounds.max.y > modelBounds.min.y;
    const minY = useModelBounds ? modelBounds.min.y : localMinY;
    const maxY = useModelBounds ? modelBounds.max.y : localMaxY;
    const span = maxY - minY;

    const colors = new Float32Array(vertexCount * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < vertexCount; i++) {
        const t = span > 1e-6 ? (worldY[i] - minY) / span : 0.5;
        sampleColorRamp(t, parsedRamp, tmpColor);
        const c3 = i * 3;
        colors[c3] = tmpColor.r;
        colors[c3 + 1] = tmpColor.g;
        colors[c3 + 2] = tmpColor.b;
    }

    return new THREE.BufferAttribute(colors, 3);
}

export function computeCurvatureVertexColors(mesh, ramp) {
    const geometry = mesh?.geometry;
    const posAttr = geometry?.attributes?.position;
    if (!posAttr || posAttr.count === 0) return null;

    if (!geometry.attributes.normal && typeof geometry.computeVertexNormals === 'function') {
        geometry.computeVertexNormals();
    }
    const normAttr = geometry.attributes.normal;
    if (!normAttr) return null;

    const vertexCount = posAttr.count;
    const parsedRamp = parseColorRamp(ramp);
    const indexAttr = geometry.index;

    // Weld vertices by position when unindexed so curvature crosses triangle boundaries
    let canonOf = null;
    let uniqueCount = vertexCount;
    if (!indexAttr) {
        geometry.computeBoundingBox();
        const diag = geometry.boundingBox
            ? geometry.boundingBox.getSize(new THREE.Vector3()).length()
            : 1;
        const invEps = 1 / Math.max(diag * 1e-5, 1e-7);
        const keyToId = new Map();
        canonOf = new Uint32Array(vertexCount);
        let nextId = 0;
        for (let i = 0; i < vertexCount; i++) {
            const key = `${Math.round(posAttr.getX(i) * invEps)},${Math.round(posAttr.getY(i) * invEps)},${Math.round(posAttr.getZ(i) * invEps)}`;
            let id = keyToId.get(key);
            if (id === undefined) {
                id = nextId++;
                keyToId.set(key, id);
            }
            canonOf[i] = id;
        }
        uniqueCount = nextId;
    }

    const sumX = new Float64Array(uniqueCount);
    const sumY = new Float64Array(uniqueCount);
    const sumZ = new Float64Array(uniqueCount);
    const avgNormX = new Float64Array(uniqueCount);
    const avgNormY = new Float64Array(uniqueCount);
    const avgNormZ = new Float64Array(uniqueCount);
    const deg = new Uint32Array(uniqueCount);

    for (let i = 0; i < vertexCount; i++) {
        const c = canonOf ? canonOf[i] : i;
        avgNormX[c] += normAttr.getX(i);
        avgNormY[c] += normAttr.getY(i);
        avgNormZ[c] += normAttr.getZ(i);
    }

    let edgeLenSum = 0;
    let edgeCount = 0;
    const addEdge = (i1, i2) => {
        const c1 = canonOf ? canonOf[i1] : i1;
        const c2 = canonOf ? canonOf[i2] : i2;
        if (c1 === c2) return;
        const x1 = posAttr.getX(i1);
        const y1 = posAttr.getY(i1);
        const z1 = posAttr.getZ(i1);
        const x2 = posAttr.getX(i2);
        const y2 = posAttr.getY(i2);
        const z2 = posAttr.getZ(i2);

        sumX[c1] += x2;
        sumY[c1] += y2;
        sumZ[c1] += z2;
        deg[c1] += 1;

        sumX[c2] += x1;
        sumY[c2] += y1;
        sumZ[c2] += z1;
        deg[c2] += 1;

        edgeLenSum += Math.hypot(x2 - x1, y2 - y1, z2 - z1);
        edgeCount += 1;
    };

    const triIndexCount = indexAttr ? indexAttr.count : vertexCount;
    for (let i = 0; i + 2 < triIndexCount; i += 3) {
        const a = indexAttr ? indexAttr.getX(i) : i;
        const b = indexAttr ? indexAttr.getX(i + 1) : i + 1;
        const c = indexAttr ? indexAttr.getX(i + 2) : i + 2;
        addEdge(a, b);
        addEdge(b, c);
        addEdge(c, a);
    }

    const meanEdge = edgeCount > 0 ? edgeLenSum / edgeCount : 1;
    const invScale = meanEdge > 1e-7 ? 1 / meanEdge : 1;
    const sensitivity = 3.5;

    const colors = new Float32Array(vertexCount * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < vertexCount; i++) {
        const c = canonOf ? canonOf[i] : i;
        let t = 0.5;
        if (deg[c] > 0) {
            const nx = avgNormX[c];
            const ny = avgNormY[c];
            const nz = avgNormZ[c];
            const nLen = Math.hypot(nx, ny, nz);
            if (nLen > 1e-7) {
                const lx = sumX[c] / deg[c] - posAttr.getX(i);
                const ly = sumY[c] / deg[c] - posAttr.getY(i);
                const lz = sumZ[c] / deg[c] - posAttr.getZ(i);
                // Convex ridges have neighbors displaced behind the outward normal (negative dot -> positive curvature)
                const signedCurv = -((lx * nx + ly * ny + lz * nz) / nLen) * invScale;
                t = 0.5 + 0.5 * Math.tanh(signedCurv * sensitivity);
            }
        }
        sampleColorRamp(t, parsedRamp, tmpColor);
        const c3 = i * 3;
        colors[c3] = tmpColor.r;
        colors[c3 + 1] = tmpColor.g;
        colors[c3 + 2] = tmpColor.b;
    }

    return new THREE.BufferAttribute(colors, 3);
}

export function normalizeCustomVertexColors(input, vertexCount, ramp) {
    if (!input || vertexCount <= 0) return null;
    if (input.isBufferAttribute) {
        return input.count === vertexCount && (input.itemSize === 3 || input.itemSize === 4) ? input : null;
    }

    const isArrayLike = Array.isArray(input) || ArrayBuffer.isView(input);
    if (!isArrayLike) return null;

    if (input.length === vertexCount * 3) {
        const arr = input instanceof Float32Array ? input : Float32Array.from(input);
        return new THREE.BufferAttribute(arr, 3);
    }
    if (input.length === vertexCount * 4) {
        const arr = input instanceof Float32Array ? input : Float32Array.from(input);
        return new THREE.BufferAttribute(arr, 4);
    }
    if (input.length === vertexCount) {
        const parsedRamp = parseColorRamp(ramp);
        const colors = new Float32Array(vertexCount * 3);
        const tmpColor = new THREE.Color();
        for (let i = 0; i < vertexCount; i++) {
            sampleColorRamp(Number(input[i]), parsedRamp, tmpColor);
            const c3 = i * 3;
            colors[c3] = tmpColor.r;
            colors[c3 + 1] = tmpColor.g;
            colors[c3 + 2] = tmpColor.b;
        }
        return new THREE.BufferAttribute(colors, 3);
    }
    return null;
}

export function resolveMeshVertexColors({
    mesh,
    meshIndex = 0,
    originalMaterial = null,
    originalColorAttribute = null,
    modelBounds = null,
    vertexColorMode = 'auto',
    vertexColors = null,
    vertexColorRamp = undefined,
    texturePixelCache = null,
}) {
    const geometry = mesh?.geometry;
    const posAttr = geometry?.attributes?.position;
    if (!posAttr || posAttr.count === 0) return null;

    const vertexCount = posAttr.count;

    // 1. Custom vertexColors prop takes priority when supplied for this mesh
    if (vertexColors) {
        let customRaw = null;
        if (typeof vertexColors === 'function') {
            customRaw = vertexColors({
                mesh,
                name: mesh.name || '',
                index: meshIndex,
                geometry,
                vertexCount,
                bounds: modelBounds,
            });
        } else if (Array.isArray(vertexColors) || ArrayBuffer.isView(vertexColors) || vertexColors.isBufferAttribute) {
            customRaw = vertexColors;
        } else if (typeof vertexColors === 'object') {
            customRaw = (mesh.name && vertexColors[mesh.name]) ?? vertexColors[String(meshIndex)] ?? null;
        }
        const customAttr = normalizeCustomVertexColors(customRaw, vertexCount, vertexColorRamp);
        if (customAttr) return customAttr;
    }

    const mode = normalizeVertexColorMode(vertexColorMode);

    if (mode === 'embedded') {
        return originalColorAttribute || null;
    }
    if (mode === 'elevation') {
        return computeElevationVertexColors(mesh, modelBounds, vertexColorRamp);
    }
    if (mode === 'curvature') {
        return computeCurvatureVertexColors(mesh, vertexColorRamp);
    }
    if (mode === 'texture') {
        return sampleVertexColorsFromTexture(mesh, originalMaterial, texturePixelCache);
    }

    // 'auto': preserve native COLOR_0 when present; otherwise bake from texture / base color
    if (originalColorAttribute) {
        return originalColorAttribute;
    }
    return sampleVertexColorsFromTexture(mesh, originalMaterial, texturePixelCache);
}
