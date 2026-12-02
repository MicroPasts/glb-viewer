import { ShaderChunk, Vector2 } from 'three';

export const DEFAULT_TEXTURE_FILTERS = Object.freeze({ sharpness: 0, contrast: 1, saturation: 1 });

export function createTextureFilterUniforms() {
    return {
        gmvSharpness: { value: 0 },
        gmvContrast: { value: 1 },
        gmvSaturation: { value: 1 },
    };
}

export function installTextureFilters(material, uniforms) {
    if (!material.map) return false;
    const { width, height } = material.map.image || {};
    if (!(width > 0 && height > 0)) {
        console.warn('Texture filters require a base-color texture with known dimensions:', material.name);
        return false;
    }
    const previousCompile = material.onBeforeCompile;
    const previousCacheKey = material.customProgramCacheKey.bind(material);
    // Capture the original key before replacing onBeforeCompile: Three's default key uses its source.
    const cacheKey = previousCacheKey();
    const mapFragment = ShaderChunk.map_fragment.replace(
        'diffuseColor *= sampledDiffuseColor;',
        `
        if (gmvSharpness > 0.0) {
            vec3 neighbors =
                texture2D(map, vMapUv + vec2(gmvTexelSize.x, 0.0)).rgb +
                texture2D(map, vMapUv - vec2(gmvTexelSize.x, 0.0)).rgb +
                texture2D(map, vMapUv + vec2(0.0, gmvTexelSize.y)).rgb +
                texture2D(map, vMapUv - vec2(0.0, gmvTexelSize.y)).rgb;
            sampledDiffuseColor.rgb = clamp(
                sampledDiffuseColor.rgb + gmvSharpness * (sampledDiffuseColor.rgb - neighbors * 0.25),
                0.0, 1.0);
        }
        if (gmvContrast != 1.0) {
            sampledDiffuseColor.rgb = clamp((sampledDiffuseColor.rgb - 0.18) * gmvContrast + 0.18, 0.0, 1.0);
        }
        if (gmvSaturation != 1.0) {
            float luminance = dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            sampledDiffuseColor.rgb = clamp(mix(vec3(luminance), sampledDiffuseColor.rgb, gmvSaturation), 0.0, 1.0);
        }
        diffuseColor *= sampledDiffuseColor;
        `
    );
    material.onBeforeCompile = function (shader, renderer) {
        previousCompile.call(this, shader, renderer);
        Object.assign(shader.uniforms, uniforms, {
            gmvTexelSize: { value: new Vector2(1 / width, 1 / height) },
        });
        shader.fragmentShader = `
            uniform float gmvSharpness;
            uniform float gmvContrast;
            uniform float gmvSaturation;
            uniform vec2 gmvTexelSize;
        ` + shader.fragmentShader.replace('#include <map_fragment>', mapFragment);
    };
    material.customProgramCacheKey = () => `${cacheKey}:gmv-texture-filters-v1`;
    material.needsUpdate = true;
    return true;
}
