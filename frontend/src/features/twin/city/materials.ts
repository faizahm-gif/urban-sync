import * as THREE from 'three';

/**
 * Building facade material: a MeshStandardMaterial with procedural windows
 * computed in object space, so every instanced building gets a correctly
 * scaled storey grid without textures. A small fraction of windows is lit.
 */
export function createFacadeMaterial(opts: { windows: boolean; litFraction?: number; intensity?: number }) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.05, color: 0xffffff });
  const uniforms = {
    uFloorH: { value: 0.32 },
    uWinW: { value: 0.36 },
    uLit: { value: 1 - (opts.litFraction ?? 0.2) },
    uWinIntensity: { value: opts.windows ? (opts.intensity ?? 0.9) : 0 },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vScaled;
        varying vec3 vObjN;
        varying vec3 vBase;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vBase = instanceMatrix[3].xyz;
        #else
          vec3 sc = vec3(1.0);
          vBase = vec3(0.0);
        #endif
        vScaled = position * sc;
        vObjN = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vScaled;
        varying vec3 vObjN;
        varying vec3 vBase;
        uniform float uFloorH;
        uniform float uWinW;
        uniform float uLit;
        uniform float uWinIntensity;
        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          float isWall = 1.0 - step(0.5, abs(vObjN.y));
          // Ground contact darkening: cheap ambient-occlusion cue.
          diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.9, vScaled.y));
          if (uWinIntensity > 0.0 && isWall > 0.5 && vScaled.y > 0.12) {
            vec2 facePos = abs(vObjN.x) > 0.5 ? vec2(vScaled.z, vScaled.y - 0.12) : vec2(vScaled.x, vScaled.y - 0.12);
            vec2 cell = vec2(facePos.x / uWinW, facePos.y / uFloorH);
            vec2 f = fract(cell);
            vec2 id = floor(cell);
            float win = step(0.24, f.x) * step(f.x, 0.76) * step(0.32, f.y) * step(f.y, 0.8);
            float h = hash12(id + vBase.xz * 1.37 + vObjN.xz * 7.1);
            float lit = step(uLit, h);
            vec3 tint = mix(vec3(1.0, 0.74, 0.46), vec3(0.72, 0.86, 1.0), step(0.8, fract(h * 9.7)));
            vec3 detailGlow = win * lit * tint * (0.45 + 0.55 * fract(h * 17.3));
            // Anti-aliasing: when a storey is smaller than ~2 px, blend to the
            // average facade glow instead of sampling sub-pixel windows (which
            // would shimmer like noise from a distance).
            vec2 fw = fwidth(cell);
            float detail = 1.0 - smoothstep(0.25, 0.7, max(fw.x, fw.y));
            vec3 avgGlow = vec3(1.0, 0.8, 0.58) * 0.25 * (1.0 - uLit) * 0.72;
            diffuseColor.rgb *= 1.0 - mix(0.11, win * 0.45, detail);
            totalEmissiveRadiance += mix(avgGlow, detailGlow, detail) * uWinIntensity;
          }
        }`,
      );
  };
  // Distinct cache key so three does not reuse a program across variants.
  mat.customProgramCacheKey = () => `facade-${opts.windows ? 1 : 0}`;
  return mat;
}

/** Soft radial disc used for streetlight pools and risk overlays. */
export function createRadialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
