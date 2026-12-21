import * as THREE from "three";
import {
  type BrushedMicroMaps,
  HERITAGE_PALETTE,
  createBrushedMicroMaps,
  createRadialShadowMap,
} from "@/lib/three-studio";

export type MonumentTheme = "light" | "dark";

export interface MonumentMaterialBundle {
  microMaps: BrushedMicroMaps;
  shadowTexture: THREE.DataTexture;
  floorAlphaTexture: THREE.DataTexture;
  datumDialTexture: THREE.CanvasTexture | null;
  floorMat: THREE.MeshStandardMaterial;
  shadowMat: THREE.MeshBasicMaterial;
  plinthMat: THREE.MeshStandardMaterial;
  datumRingMat: THREE.MeshStandardMaterial;
  azimuthPinMat: THREE.MeshStandardMaterial;
  crownSocketMat: THREE.MeshStandardMaterial;
  zenithPrismMat: THREE.MeshPhysicalMaterial;
  titaniumArcMat: THREE.MeshStandardMaterial;
  arcStopMat: THREE.MeshStandardMaterial;
  stratumMats: THREE.MeshPhysicalMaterial[];
  seamMats: THREE.MeshStandardMaterial[];
  applyTheme: (theme: MonumentTheme) => void;
  dispose: () => void;
}

function createDatumDialTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const c = size / 2;
  ctx.fillStyle = "#1c1f28";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "#ea7c00";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, 488, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 152, 26, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, 412, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = major ? 426 : 444;
    const r1 = 474;
    ctx.strokeStyle = major ? "#ff981a" : "rgba(244, 244, 247, 0.42)";
    ctx.lineWidth = major ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }

  const labels = ["2019", "05", "10", "15", "20", "25", "2026", "65644"];
  ctx.fillStyle = "#ffca85";
  ctx.font = "600 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  labels.forEach((lbl, idx) => {
    const a = (idx / labels.length) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(c + Math.cos(a) * 448, c + Math.sin(a) * 448);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillText(lbl, 0, 0);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createFloorAlphaMap(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (x / (size - 1)) * 2 - 1;
      const dy = (y / (size - 1)) * 2 - 1;
      const r = Math.sqrt(dx * dx + dy * dy);
      const t = THREE.MathUtils.clamp((1 - r) / 0.72, 0, 1);
      const val = Math.round(t * t * (3 - 2 * t) * 255);
      const idx = (y * size + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Dual-theme calibrated Monument PBR materials built for NeutralToneMapping:
 * - Light mode: daylight architectural studio (slate/limestone strata, warm amber bronze seams, soft contact shadow)
 * - Dark mode: preserved Black & Amber obsidian basalt identity
 */
export function createMonumentMaterials(strataCount: number): MonumentMaterialBundle {
  const microMaps = createBrushedMicroMaps(2008_65644, 2);
  const shadowTexture = createRadialShadowMap(128);
  const floorAlphaTexture = createFloorAlphaMap(128);
  const datumDialTexture = createDatumDialTexture();

  const floorMat = new THREE.MeshStandardMaterial({
    color: "#0b0c10",
    metalness: 0.22,
    roughness: 0.72,
    alphaMap: floorAlphaTexture,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    envMapIntensity: 0.75,
  });

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    color: "#000000",
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const plinthMat = new THREE.MeshStandardMaterial({
    color: "#15171e",
    metalness: 0.3,
    roughness: 1.0,
    roughnessMap: microMaps.roughnessMap,
    bumpMap: microMaps.bumpMap,
    bumpScale: 0.004,
    envMapIntensity: 1.22,
  });

  const datumRingMat = new THREE.MeshStandardMaterial({
    color: datumDialTexture ? "#ffffff" : HERITAGE_PALETTE.amberCoreHex,
    map: datumDialTexture ?? undefined,
    metalness: 0.5,
    roughness: 0.34,
    emissive: HERITAGE_PALETTE.amberDeepHex,
    emissiveIntensity: datumDialTexture ? 0.38 : 0.48,
    envMapIntensity: 1.25,
  });

  const azimuthPinMat = new THREE.MeshStandardMaterial({
    color: HERITAGE_PALETTE.amberSignalHex,
    metalness: 0.68,
    roughness: 0.32,
    emissive: HERITAGE_PALETTE.amberDeepHex,
    emissiveIntensity: 0.42,
    envMapIntensity: 1.15,
  });

  const crownSocketMat = new THREE.MeshStandardMaterial({
    color: "#697080",
    metalness: 0.84,
    roughness: 1.0,
    roughnessMap: microMaps.roughnessMap,
    bumpMap: microMaps.bumpMap,
    bumpScale: 0.004,
    envMapIntensity: 1.35,
  });

  const zenithPrismMat = new THREE.MeshPhysicalMaterial({
    color: HERITAGE_PALETTE.amberCoreHex,
    metalness: 0.24,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    emissive: HERITAGE_PALETTE.amberCoreHex,
    emissiveIntensity: 0.68,
    envMapIntensity: 1.4,
  });

  const titaniumArcMat = new THREE.MeshStandardMaterial({
    color: "#7c8191",
    metalness: 0.86,
    roughness: 1.0,
    roughnessMap: microMaps.roughnessMap,
    bumpMap: microMaps.bumpMap,
    bumpScale: 0.004,
    envMapIntensity: 1.55,
  });

  const arcStopMat = new THREE.MeshStandardMaterial({
    color: HERITAGE_PALETTE.amberCoreHex,
    metalness: 0.72,
    roughness: 0.3,
    emissive: HERITAGE_PALETTE.amberDeepHex,
    emissiveIntensity: 0.48,
    envMapIntensity: 1.2,
  });

  const safeCount = Math.max(strataCount, 1);
  const stratumMats: THREE.MeshPhysicalMaterial[] = [];
  const seamMats: THREE.MeshStandardMaterial[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const baseHex = i % 2 === 0 ? "#252935" : "#343947";
    stratumMats.push(
      new THREE.MeshPhysicalMaterial({
        color: baseHex,
        metalness: 0.44,
        roughness: 1.0,
        roughnessMap: microMaps.roughnessMap,
        bumpMap: microMaps.bumpMap,
        bumpScale: 0.006,
        clearcoat: 0.32,
        clearcoatRoughness: 0.26,
        emissive: "#000000",
        emissiveIntensity: 0,
        envMapIntensity: 1.56,
      }),
    );

    seamMats.push(
      new THREE.MeshStandardMaterial({
        color: HERITAGE_PALETTE.amberCoreHex,
        metalness: 0.68,
        roughness: 0.24,
        emissive: HERITAGE_PALETTE.amberCoreHex,
        emissiveIntensity: 0.52,
        envMapIntensity: 1.25,
      }),
    );
  }

  const applyTheme = (theme: MonumentTheme) => {
    const isLight = theme === "light";
    floorMat.color.set(isLight ? "#dfd7c9" : "#0b0c10");
    floorMat.metalness = isLight ? 0.04 : 0.22;
    floorMat.roughness = isLight ? 0.92 : 0.72;
    floorMat.opacity = isLight ? 0.46 : 0.9;
    floorMat.envMapIntensity = isLight ? 0.55 : 0.75;

    shadowMat.color.set(isLight ? "#4d4133" : "#000000");
    shadowMat.opacity = isLight ? 0.26 : 0.9;

    plinthMat.color.set(isLight ? "#363c49" : "#15171e");
    plinthMat.metalness = isLight ? 0.34 : 0.3;
    plinthMat.envMapIntensity = isLight ? 1.15 : 1.22;

    datumRingMat.emissiveIntensity = isLight
      ? datumDialTexture
        ? 0.14
        : 0.24
      : datumDialTexture
        ? 0.38
        : 0.48;

    azimuthPinMat.color.set(isLight ? "#c2410c" : HERITAGE_PALETTE.amberSignalHex);
    azimuthPinMat.emissive.set(isLight ? "#9a3412" : HERITAGE_PALETTE.amberDeepHex);
    azimuthPinMat.emissiveIntensity = isLight ? 0.22 : 0.42;

    crownSocketMat.color.set(isLight ? "#525866" : "#697080");
    titaniumArcMat.color.set(isLight ? "#5a6272" : "#7c8191");
    titaniumArcMat.envMapIntensity = isLight ? 1.38 : 1.55;

    arcStopMat.color.set(isLight ? "#b45309" : HERITAGE_PALETTE.amberCoreHex);
    arcStopMat.emissiveIntensity = isLight ? 0.22 : 0.48;

    zenithPrismMat.color.set(isLight ? "#c2410c" : HERITAGE_PALETTE.amberCoreHex);
    zenithPrismMat.emissive.set(isLight ? "#b45309" : HERITAGE_PALETTE.amberCoreHex);
    zenithPrismMat.emissiveIntensity = isLight ? 0.42 : 0.68;

    stratumMats.forEach((mat, i) => {
      mat.color.set(
        isLight ? (i % 2 === 0 ? "#313744" : "#495163") : i % 2 === 0 ? "#252935" : "#343947",
      );
      mat.metalness = isLight ? 0.38 : 0.44;
      mat.clearcoat = isLight ? 0.24 : 0.32;
      mat.envMapIntensity = isLight ? 1.3 : 1.56;
    });

    seamMats.forEach((mat) => {
      mat.color.set(isLight ? "#c2410c" : HERITAGE_PALETTE.amberCoreHex);
      mat.emissive.set(isLight ? "#b45309" : HERITAGE_PALETTE.amberCoreHex);
    });
  };

  return {
    microMaps,
    shadowTexture,
    floorAlphaTexture,
    datumDialTexture,
    floorMat,
    shadowMat,
    plinthMat,
    datumRingMat,
    azimuthPinMat,
    crownSocketMat,
    zenithPrismMat,
    titaniumArcMat,
    arcStopMat,
    stratumMats,
    seamMats,
    applyTheme,
    dispose: () => {
      microMaps.dispose();
      shadowTexture.dispose();
      floorAlphaTexture.dispose();
      datumDialTexture?.dispose();
      floorMat.dispose();
      shadowMat.dispose();
      plinthMat.dispose();
      datumRingMat.dispose();
      azimuthPinMat.dispose();
      crownSocketMat.dispose();
      zenithPrismMat.dispose();
      titaniumArcMat.dispose();
      arcStopMat.dispose();
      for (const m of stratumMats) m.dispose();
      for (const m of seamMats) m.dispose();
    },
  };
}
