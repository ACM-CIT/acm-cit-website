import * as THREE from "three";
import type { StageMetrics } from "@/lib/experience-capabilities";

/**
 * Calibrated Black & Amber palette tuned for NeutralToneMapping and strict institutional contrast:
 * neutral architectural dark mineral/metal tones + incandescent ember amber (#ea7c00 / #ff981a).
 */
export const HERITAGE_PALETTE = {
  obsidianHex: "#0e0f13",
  carbonHex: "#1c1e25",
  graphiteHex: "#2e313b",
  amberDeepHex: "#9a3412",
  amberCoreHex: "#ea7c00",
  amberSignalHex: "#ff981a",
  edgeIdleHex: "#4b4e5a",
  edgeActiveHex: "#ff981a",
} as const;

export interface BrushedMicroMaps {
  roughnessMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
  dispose: () => void;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Synthesizes calibrated brushed stone/metal micro-surface maps (`roughness = 1.0` scalar multiplier). */
export function createBrushedMicroMaps(seed = 2008_65644, repeat = 3): BrushedMicroMaps {
  const size = 256;
  const roughData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  const rand = mulberry32(seed);

  const rowStreaks = new Float32Array(size);
  for (let y = 0; y < size; y += 1) {
    rowStreaks[y] = (rand() - 0.5) * 0.16 + Math.sin(y * 0.52) * 0.05;
  }

  for (let y = 0; y < size; y += 1) {
    const streak = rowStreaks[y] ?? 0;
    for (let x = 0; x < size; x += 1) {
      const fine = (rand() - 0.5) * 0.1;
      const machinedWave = Math.sin(x * 0.12 + y * 0.025) * 0.04;
      const roughByte = Math.round(
        THREE.MathUtils.clamp(0.54 + streak * 0.14 + fine * 0.1 + machinedWave, 0.44, 0.68) * 255,
      );
      const bumpByte = Math.round(
        THREE.MathUtils.clamp(0.5 + streak * 0.18 + fine * 0.16, 0.3, 0.7) * 255,
      );
      const idx = (y * size + x) * 4;

      roughData[idx] = roughByte;
      roughData[idx + 1] = roughByte;
      roughData[idx + 2] = roughByte;
      roughData[idx + 3] = 255;

      bumpData[idx] = bumpByte;
      bumpData[idx + 1] = bumpByte;
      bumpData[idx + 2] = bumpByte;
      bumpData[idx + 3] = 255;
    }
  }

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);
  roughnessMap.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);
  bumpMap.needsUpdate = true;

  return {
    roughnessMap,
    bumpMap,
    dispose: () => {
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/** Soft radial floor contact AO shadow texture (sRGB darkening quad, zero edge seam). */
export function createRadialShadowMap(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x / (size - 1)) * 2 - 1;
      const dy = (y / (size - 1)) * 2 - 1;
      const r = Math.sqrt(dx * dx + dy * dy);
      const falloff = THREE.MathUtils.clamp(1 - r, 0, 1);
      const alpha = Math.round(Math.pow(falloff, 2.35) * 215);
      const idx = (y * size + x) * 4;
      data[idx] = 0;
      data[idx + 1] = 0;
      data[idx + 2] = 0;
      data[idx + 3] = alpha;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Procedural monochromatic studio PMREM softbox dome creating crisp rim/chamfer separation
 * across dark basalt and anodized titanium with zero blue tint or front washout.
 */
export function createNeutralStudioEnvironment(
  gl: THREE.WebGLRenderer,
  peakIntensity = 1.28,
): { texture: THREE.Texture; dispose: () => void } {
  const pmremGenerator = new THREE.PMREMGenerator(gl);
  pmremGenerator.compileEquirectangularShader();

  const studioScene = new THREE.Scene();
  studioScene.background = new THREE.Color("#090a0d");

  const panelGeo = new THREE.PlaneGeometry(1, 1);
  const overheadMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#f6f6f8").multiplyScalar(peakIntensity),
  });
  const overhead = new THREE.Mesh(panelGeo, overheadMat);
  overhead.position.set(0, 8.6, 1.8);
  overhead.rotation.x = Math.PI / 2;
  overhead.scale.set(12, 3.6, 1);
  studioScene.add(overhead);

  const keyMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#e8eaef").multiplyScalar(peakIntensity * 0.9),
  });
  const keyPanel = new THREE.Mesh(panelGeo, keyMat);
  keyPanel.position.set(8.6, 3.6, 5.2);
  keyPanel.lookAt(0, 0, 0);
  keyPanel.scale.set(5.2, 9.2, 1);
  studioScene.add(keyPanel);

  const rimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#dadde6").multiplyScalar(peakIntensity * 0.96),
  });
  const rimPanel = new THREE.Mesh(panelGeo, rimMat);
  rimPanel.position.set(-8.2, 2.8, -5.2);
  rimPanel.lookAt(0, 0, 0);
  rimPanel.scale.set(4.5, 9.6, 1);
  studioScene.add(rimPanel);

  const groundMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#25272e"),
  });
  const groundPanel = new THREE.Mesh(panelGeo, groundMat);
  groundPanel.position.set(0, -6.8, 1.4);
  groundPanel.lookAt(0, 0, 0);
  groundPanel.scale.set(9.5, 5.2, 1);
  studioScene.add(groundPanel);

  const renderTarget = pmremGenerator.fromScene(studioScene, 0.044);

  panelGeo.dispose();
  overheadMat.dispose();
  keyMat.dispose();
  rimMat.dispose();
  groundMat.dispose();
  pmremGenerator.dispose();

  return {
    texture: renderTarget.texture,
    dispose: () => {
      renderTarget.dispose();
    },
  };
}

export function setUniformNumber(mat: THREE.ShaderMaterial, key: string, value: number): void {
  const uniform = mat.uniforms[key];
  if (uniform) uniform.value = value;
}

export function getUniformNumber(mat: THREE.ShaderMaterial, key: string): number {
  const uniform = mat.uniforms[key];
  return typeof uniform?.value === "number" ? uniform.value : 0;
}

/** Collects frame timing percentiles and GL resource counts from an active WebGL renderer. */
export function sampleWebGLMetrics(
  gl: THREE.WebGLRenderer,
  frameDurations: number[],
  initStartMs: number,
  initialRecordedMs: number | null,
): { initializationMs: number; metrics: StageMetrics } {
  const now = performance.now();
  const initializationMs = initialRecordedMs ?? Number(Math.max(now - initStartMs, 0.1).toFixed(2));
  const sorted = [...frameDurations].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 16.6;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 16.6;

  let adapter = "unknown";
  try {
    const ctx = gl.getContext();
    const dbg = ctx.getExtension("WEBGL_debug_renderer_info");
    if (dbg) adapter = String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
  } catch {
    adapter = "unavailable";
  }

  return {
    initializationMs,
    metrics: {
      backend: gl.capabilities.isWebGL2 ? "webgl2" : "webgl1",
      adapter,
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      p50FrameMs: Number(p50.toFixed(2)),
      p95FrameMs: Number(p95.toFixed(2)),
      initializationMs,
    },
  };
}
