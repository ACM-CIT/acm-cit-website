"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { SceneLifecycleProps } from "@/components/ui/ImmersiveStageHost";
import { useCanvasGestures } from "@/components/ui/useCanvasGestures";
import { type SiteTheme, useSiteTheme } from "@/components/ui/useSiteTheme";
import type { TopologyTrackSummary } from "@/features/events/event-taxonomy";
import { TopologyCameraRig } from "@/features/events/topology/camera-rig";
import { buildTopologyConstellation } from "@/features/events/topology/geometry-topology";
import {
  createConduitBusMaterial,
  createTopologyFloorMaterial,
} from "@/features/events/topology/shaders";
import type { ResolvedRenderMode } from "@/lib/experience-capabilities";
import {
  HERITAGE_PALETTE,
  createBrushedMicroMaps,
  createNeutralStudioEnvironment,
  createRadialShadowMap,
  getUniformNumber,
  sampleWebGLMetrics,
  setUniformNumber,
} from "@/lib/three-studio";

export interface TopologySceneProps extends SceneLifecycleProps {
  tracks: readonly TopologyTrackSummary[];
  activeTrackIndex: number | null;
  activeSlug: string | null;
  hoveredTrackIndex: number | null;
  zoomLevel: number;
  onZoomChange: (nextZoom: number) => void;
  onResetView: () => void;
  onSelectTrack: (idx: number | null) => void;
  onSelectEvent: (idx: number, slug: string) => void;
  onHoverTrack: (idx: number | null) => void;
}

interface InnerTopologyStageProps {
  mode: Exclude<ResolvedRenderMode, "fallback">;
  theme: SiteTheme;
  reducedMotion: boolean;
  resetSignal: number;
  tracks: readonly TopologyTrackSummary[];
  activeTrackIndex: number | null;
  activeSlug: string | null;
  hoveredTrackIndex: number | null;
  zoomLevel: number;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  pinRefs: MutableRefObject<(HTMLButtonElement | null)[]>;
  stageSizeRef: MutableRefObject<{ width: number; height: number }>;
  onSelectTrack: (idx: number | null) => void;
  onSelectEvent: (idx: number, slug: string) => void;
  onHoverTrack: (idx: number | null) => void;
  onMetricsSample: SceneLifecycleProps["onMetricsSample"];
  onInitialized: () => void;
  initStartMs: number;
  invalidateRef: MutableRefObject<(() => void) | null>;
}

/**
 * Subtle Black & Amber-compatible metallic differentiation so all 4 programme clusters
 * read unmistakably distinct at a glance in both Daylight and Obsidian themes.
 */
const CLUSTER_ACCENTS = [
  { dark: 0xff981a, light: 0xd97706, collarDark: "#ff981a", collarLight: "#c2410c" }, // Hackathons
  { dark: 0xea7c00, light: 0xb45309, collarDark: "#ea7c00", collarLight: "#9a3412" }, // Contests
  { dark: 0x94a3b8, light: 0x475569, collarDark: "#94a3b8", collarLight: "#475569" }, // Workshops
  { dark: 0xf59e0b, light: 0xa16207, collarDark: "#f59e0b", collarLight: "#a16207" }, // Speakers
] as const;

function TopologyStage({
  mode,
  theme,
  reducedMotion,
  resetSignal,
  tracks,
  activeTrackIndex,
  activeSlug,
  hoveredTrackIndex,
  zoomLevel,
  orbitDeltaRef,
  pinRefs,
  stageSizeRef,
  onSelectTrack,
  onSelectEvent,
  onHoverTrack,
  onMetricsSample,
  onInitialized,
  initStartMs,
  invalidateRef,
}: InnerTopologyStageProps) {
  const { gl, camera, invalidate } = useThree();
  const isLight = theme === "light";

  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);

  useEffect(() => {
    invalidate();
  }, [activeTrackIndex, activeSlug, hoveredTrackIndex, zoomLevel, resetSignal, theme, invalidate]);

  const stemsMeshRef = useRef<THREE.InstancedMesh>(null);
  const beaconsMeshRef = useRef<THREE.InstancedMesh>(null);
  const tempMatrixRef = useRef(new THREE.Matrix4());
  const tempPosRef = useRef(new THREE.Vector3());
  const tempQuatRef = useRef(new THREE.Quaternion());
  const tempScaleRef = useRef(new THREE.Vector3());
  const tempColorRef = useRef(new THREE.Color());
  const projVecRef = useRef(new THREE.Vector3());
  const yAxisRef = useRef(new THREE.Vector3(0, 1, 0));
  const sampleCounterRef = useRef(0);
  const frameDurationsRef = useRef<number[]>([]);
  const initRecordedRef = useRef<number | null>(null);

  const constellation = useMemo(() => buildTopologyConstellation(tracks), [tracks]);

  const materials = useMemo(() => {
    const microMaps = createBrushedMicroMaps(2026_0412, 2);
    const shadowMap = createRadialShadowMap(128);
    const floorMat = createTopologyFloorMaterial();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowMap,
      color: "#000000",
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const basePlinthMat = new THREE.MeshStandardMaterial({
      color: HERITAGE_PALETTE.obsidianHex,
      metalness: 0.34,
      roughness: 1.0,
      roughnessMap: microMaps.roughnessMap,
      bumpMap: microMaps.bumpMap,
      bumpScale: 0.008,
      envMapIntensity: 1.15,
    });
    const centralHubMat = new THREE.MeshStandardMaterial({
      color: HERITAGE_PALETTE.carbonHex,
      metalness: 0.48,
      roughness: 1.0,
      roughnessMap: microMaps.roughnessMap,
      bumpMap: microMaps.bumpMap,
      bumpScale: 0.006,
      envMapIntensity: 1.25,
    });
    const centralCollarMat = new THREE.MeshStandardMaterial({
      color: HERITAGE_PALETTE.amberCoreHex,
      metalness: 0.68,
      roughness: 0.28,
      emissive: HERITAGE_PALETTE.amberCoreHex,
      emissiveIntensity: 0.62,
      envMapIntensity: 1.1,
    });
    const bezelMat = new THREE.MeshStandardMaterial({
      color: "#7c8191",
      metalness: 0.86,
      roughness: 0.28,
      envMapIntensity: 1.5,
    });
    const coreBeaconMat = new THREE.MeshPhysicalMaterial({
      color: HERITAGE_PALETTE.amberSignalHex,
      metalness: 0.25,
      roughness: 0.16,
      clearcoat: 1.0,
      emissive: HERITAGE_PALETTE.amberCoreHex,
      emissiveIntensity: 0.85,
      envMapIntensity: 1.4,
    });
    const stemMat = new THREE.MeshStandardMaterial({
      color: "#6b6f7e",
      metalness: 0.8,
      roughness: 0.36,
      envMapIntensity: 1.25,
    });
    const beaconMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      metalness: 0.24,
      roughness: 0.22,
      envMapIntensity: 1.3,
    });

    const daisMats = constellation.clusters.map(
      () =>
        new THREE.MeshStandardMaterial({
          color: HERITAGE_PALETTE.carbonHex,
          metalness: 0.42,
          roughness: 1.0,
          roughnessMap: microMaps.roughnessMap,
          bumpMap: microMaps.bumpMap,
          bumpScale: 0.002,
          emissive: "#000000",
          emissiveIntensity: 0,
          envMapIntensity: 1.22,
        }),
    );

    const collarMats = constellation.clusters.map((_, idx) => {
      const accent = CLUSTER_ACCENTS[idx % CLUSTER_ACCENTS.length]!;
      return new THREE.MeshStandardMaterial({
        color: accent.collarDark,
        metalness: 0.65,
        roughness: 0.28,
        emissive: accent.collarDark,
        emissiveIntensity: 0.48,
        envMapIntensity: 1.15,
      });
    });

    const conduitMats = constellation.clusters.map(() => createConduitBusMaterial(0.45));

    const applyTheme = (light: boolean) => {
      const floorAmber = floorMat.uniforms["uAmber"]?.value as THREE.Color | undefined;
      const floorLine = floorMat.uniforms["uLine"]?.value as THREE.Color | undefined;
      floorAmber?.set(light ? "#b45309" : HERITAGE_PALETTE.amberCoreHex);
      floorLine?.set(light ? "#9a9184" : "#2a2c35");

      shadowMat.color.set(light ? "#4d4133" : "#000000");
      shadowMat.opacity = light ? 0.24 : 0.85;

      basePlinthMat.color.set(light ? "#d8d0c2" : HERITAGE_PALETTE.obsidianHex);
      basePlinthMat.metalness = light ? 0.1 : 0.34;
      basePlinthMat.envMapIntensity = light ? 0.8 : 1.15;

      centralHubMat.color.set(light ? "#2a303c" : HERITAGE_PALETTE.carbonHex);
      centralCollarMat.color.set(light ? "#b45309" : HERITAGE_PALETTE.amberCoreHex);
      centralCollarMat.emissive.set(light ? "#b45309" : HERITAGE_PALETTE.amberCoreHex);
      centralCollarMat.emissiveIntensity = light ? 0.32 : 0.62;

      bezelMat.color.set(light ? "#555d6e" : "#7c8191");
      stemMat.color.set(light ? "#525866" : "#6b6f7e");
      coreBeaconMat.color.set(light ? "#c2410c" : HERITAGE_PALETTE.amberSignalHex);
      coreBeaconMat.emissive.set(light ? "#b45309" : HERITAGE_PALETTE.amberCoreHex);
      coreBeaconMat.emissiveIntensity = light ? 0.45 : 0.85;

      daisMats.forEach((mat) => {
        mat.color.set(light ? "#363e4d" : HERITAGE_PALETTE.carbonHex);
        mat.metalness = light ? 0.36 : 0.42;
        mat.envMapIntensity = light ? 1.15 : 1.22;
      });

      collarMats.forEach((mat, idx) => {
        const accent = CLUSTER_ACCENTS[idx % CLUSTER_ACCENTS.length]!;
        const col = light ? accent.collarLight : accent.collarDark;
        mat.color.set(col);
        mat.emissive.set(col);
      });

      conduitMats.forEach((cMat, idx) => {
        const accent = CLUSTER_ACCENTS[idx % CLUSTER_ACCENTS.length]!;
        const base = cMat.uniforms["uBaseColor"]?.value as THREE.Color | undefined;
        const amber = cMat.uniforms["uAmberColor"]?.value as THREE.Color | undefined;
        const signal = cMat.uniforms["uSignalColor"]?.value as THREE.Color | undefined;
        base?.set(light ? "#8a7f70" : "#2b1c12");
        amber?.set(light ? accent.collarLight : HERITAGE_PALETTE.amberCoreHex);
        signal?.set(light ? "#ea7c00" : HERITAGE_PALETTE.amberSignalHex);
      });
    };

    return {
      microMaps,
      shadowMap,
      floorMat,
      shadowMat,
      basePlinthMat,
      centralHubMat,
      centralCollarMat,
      bezelMat,
      coreBeaconMat,
      stemMat,
      beaconMat,
      daisMats,
      collarMats,
      conduitMats,
      applyTheme,
      dispose: () => {
        microMaps.dispose();
        shadowMap.dispose();
        floorMat.dispose();
        shadowMat.dispose();
        basePlinthMat.dispose();
        centralHubMat.dispose();
        centralCollarMat.dispose();
        bezelMat.dispose();
        coreBeaconMat.dispose();
        stemMat.dispose();
        beaconMat.dispose();
        for (const m of daisMats) m.dispose();
        for (const m of collarMats) m.dispose();
        for (const m of conduitMats) m.dispose();
      },
    };
  }, [constellation]);

  const studioEnv = useMemo(() => createNeutralStudioEnvironment(gl, 1.25), [gl]);

  useEffect(() => {
    materials.applyTheme(isLight);
    invalidate();
  }, [invalidate, isLight, materials]);

  useEffect(() => () => studioEnv.dispose(), [studioEnv]);
  useEffect(() => {
    return () => {
      constellation.dispose();
      materials.dispose();
    };
  }, [constellation, materials]);

  useEffect(() => {
    if (!stemsMeshRef.current || !beaconsMeshRef.current) return;
    constellation.nodes.forEach((node, idx) => {
      stemsMeshRef.current?.setMatrixAt(idx, node.stemMatrix);
      beaconsMeshRef.current?.setMatrixAt(idx, node.beaconMatrix);
      const accent = CLUSTER_ACCENTS[node.trackIndex % CLUSTER_ACCENTS.length]!;
      tempColorRef.current.setHex(isLight ? accent.light : accent.dark);
      beaconsMeshRef.current?.setColorAt(idx, tempColorRef.current);
    });
    stemsMeshRef.current.instanceMatrix.needsUpdate = true;
    beaconsMeshRef.current.instanceMatrix.needsUpdate = true;
    if (beaconsMeshRef.current.instanceColor) {
      beaconsMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [constellation, isLight]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);
    const activeFocus = hoveredTrackIndex ?? activeTrackIndex;
    let stillAnimating = false;

    constellation.clusters.forEach((_, idx) => {
      const dMat = materials.daisMats[idx];
      const cMat = materials.collarMats[idx];
      const conduitMat = materials.conduitMats[idx];
      if (!dMat || !cMat || !conduitMat) return;

      const isSelected = activeTrackIndex === idx;
      const isHovered = hoveredTrackIndex === idx;
      const isAnyFilterActive = activeTrackIndex !== null;

      const targetMix = isSelected ? 1.0 : isHovered ? 0.85 : isAnyFilterActive ? 0.16 : 0.52;
      const daisEmissive = isSelected ? (isLight ? 0.18 : 0.24) : isHovered ? 0.12 : 0;

      const nextDaisEm = THREE.MathUtils.lerp(dMat.emissiveIntensity, daisEmissive, lerpRate);
      if (Math.abs(nextDaisEm - daisEmissive) > 0.005) stillAnimating = true;
      dMat.emissive.setHex(
        daisEmissive > 0 || nextDaisEm > 0.01 ? (isLight ? 0xc2410c : 0xea7c00) : 0x000000,
      );
      dMat.emissiveIntensity =
        Math.abs(nextDaisEm - daisEmissive) <= 0.005 ? daisEmissive : nextDaisEm;

      const collarEmissive = isSelected
        ? isLight
          ? 0.95
          : 1.35
        : isHovered
          ? 0.85
          : isAnyFilterActive
            ? 0.16
            : isLight
              ? 0.28
              : 0.48;
      const nextCollarEm = THREE.MathUtils.lerp(cMat.emissiveIntensity, collarEmissive, lerpRate);
      if (Math.abs(nextCollarEm - collarEmissive) > 0.006) stillAnimating = true;
      cMat.emissiveIntensity =
        Math.abs(nextCollarEm - collarEmissive) <= 0.006 ? collarEmissive : nextCollarEm;

      setUniformNumber(conduitMat, "uTime", 0.35 + (activeTrackIndex ?? 0) * 0.25);
      const currHighlight = getUniformNumber(conduitMat, "uHighlight");
      const nextHighlight = THREE.MathUtils.lerp(currHighlight, targetMix, lerpRate);
      if (Math.abs(nextHighlight - targetMix) > 0.006) stillAnimating = true;
      setUniformNumber(
        conduitMat,
        "uHighlight",
        Math.abs(nextHighlight - targetMix) <= 0.006 ? targetMix : nextHighlight,
      );
    });

    if (beaconsMeshRef.current) {
      constellation.nodes.forEach((node, idx) => {
        const isMatched = activeFocus === null || activeFocus === node.trackIndex;
        const selected = node.slug === activeSlug;
        const s = selected ? 1.6 : isMatched ? 1.12 : 0.72;
        const accent = CLUSTER_ACCENTS[node.trackIndex % CLUSTER_ACCENTS.length]!;

        tempPosRef.current.set(node.beaconOrigin.x, node.beaconOrigin.y, node.beaconOrigin.z);
        tempQuatRef.current.setFromAxisAngle(
          yAxisRef.current,
          idx * 0.35 + orbitDeltaRef.current.yaw * 0.5,
        );
        tempScaleRef.current.set(s, s, s);
        tempMatrixRef.current.compose(
          tempPosRef.current,
          tempQuatRef.current,
          tempScaleRef.current,
        );
        beaconsMeshRef.current?.setMatrixAt(idx, tempMatrixRef.current);

        tempColorRef.current.setHex(
          selected
            ? isLight
              ? 0xffb74d
              : 0xfff3e0
            : activeTrackIndex === node.trackIndex || hoveredTrackIndex === node.trackIndex
              ? isLight
                ? 0xd97706
                : 0xff981a
              : isMatched
                ? isLight
                  ? accent.light
                  : accent.dark
                : isLight
                  ? 0x94a3b8
                  : 0x3b3e49,
        );
        beaconsMeshRef.current?.setColorAt(idx, tempColorRef.current);
      });
      beaconsMeshRef.current.instanceMatrix.needsUpdate = true;
      if (beaconsMeshRef.current.instanceColor) {
        beaconsMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    // Project crisp screen-space HTML cluster pins (zero per-frame React re-renders)
    const w = stageSizeRef.current.width;
    const h = stageSizeRef.current.height;
    if (w > 0 && h > 0) {
      constellation.clusters.forEach((cluster, idx) => {
        const el = pinRefs.current[idx];
        if (!el) return;
        const [hx, hy, hz] = cluster.hubPosition;
        const zOffset = hz < 0 ? -cluster.daisRadius * 0.52 : cluster.daisRadius * 0.88;
        projVecRef.current.set(hx * 1.04, hy + (hz < 0 ? 0.86 : 0.22), hz + zOffset);
        projVecRef.current.project(camera);
        const rawX = (projVecRef.current.x * 0.5 + 0.5) * w;
        const rawY = (-projVecRef.current.y * 0.5 + 0.5) * h;
        const padX = Math.min(72, w * 0.22);
        const clampedX = THREE.MathUtils.clamp(rawX, padX, Math.max(padX, w - padX));
        const clampedY = THREE.MathUtils.clamp(rawY, 22, Math.max(22, h - 22));
        el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = projVecRef.current.z <= 1 ? "1" : "0";
      });
    }

    const frameMs = Math.max(rawDelta * 1000, 0.5);
    frameDurationsRef.current.push(frameMs);
    if (frameDurationsRef.current.length > 90) frameDurationsRef.current.shift();

    sampleCounterRef.current += 1;
    if (sampleCounterRef.current === 2 || sampleCounterRef.current % 16 === 0) {
      const sampled = sampleWebGLMetrics(
        gl,
        frameDurationsRef.current,
        initStartMs,
        initRecordedRef.current,
      );
      if (initRecordedRef.current === null) onInitialized();
      initRecordedRef.current = sampled.initializationMs;
      onMetricsSample(sampled.metrics);
    }

    if (stillAnimating) invalidate();
  });

  return (
    <>
      <primitive object={studioEnv.texture} attach="environment" />
      <color attach="background" args={[isLight ? "#ece5d8" : "#050507"]} />
      <fog attach="fog" args={[isLight ? "#ece5d8" : "#050507", isLight ? 10.5 : 9.0, 19.5]} />

      <hemisphereLight
        args={[
          isLight ? "#fffdf9" : "#d8dee9",
          isLight ? "#c6b7a2" : "#09090d",
          isLight ? 1.25 : 0.45,
        ]}
      />
      <ambientLight intensity={isLight ? 0.58 : 0.72} color={isLight ? "#faf5ec" : "#e6e4e2"} />
      <directionalLight
        position={[4.5, 7.8, 5.2]}
        intensity={isLight ? 2.5 : 2.45}
        color={isLight ? "#fff6ea" : "#fff2e2"}
      />
      <directionalLight
        position={[-5.2, 4.4, -4.4]}
        intensity={isLight ? 1.7 : 1.45}
        color={isLight ? "#d6e0ec" : "#d9dce1"}
      />
      <pointLight
        position={[0, 1.45, 0]}
        intensity={isLight ? 0.55 : 1.25}
        distance={7.5}
        decay={2}
        color={isLight ? "#c2410c" : "#ea7c00"}
      />

      <TopologyCameraRig
        mode={mode}
        reducedMotion={reducedMotion}
        resetSignal={resetSignal}
        clusters={constellation.clusters}
        activeTrackIndex={activeTrackIndex}
        activeEvent={constellation.nodes.find((node) => node.slug === activeSlug)?.beaconOrigin}
        zoomLevel={zoomLevel}
        orbitDeltaRef={orbitDeltaRef}
      />

      <mesh
        geometry={constellation.floorDiscGeo}
        material={materials.floorMat}
        position={[0, -0.21, 0]}
      />
      <mesh
        geometry={constellation.shadowDiscGeo}
        material={materials.shadowMat}
        position={[0, -0.205, 0]}
      />

      <mesh
        geometry={constellation.basePlinthGeo}
        material={materials.basePlinthMat}
        position={[0, -0.14, 0]}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          onSelectTrack(null);
        }}
      />
      <mesh
        geometry={constellation.centralHubGeo}
        material={materials.centralHubMat}
        position={[0, 0.04, 0]}
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          onSelectTrack(null);
        }}
      />
      <mesh
        geometry={constellation.centralCollarGeo}
        material={materials.centralCollarMat}
        position={[0, 0.185, 0]}
      />
      <mesh
        geometry={constellation.centralBezelGeo}
        material={materials.bezelMat}
        position={[0, 0.186, 0]}
      />
      <mesh
        geometry={constellation.coreStemGeo}
        material={materials.bezelMat}
        position={[0, 0.34, 0]}
      />
      <mesh
        geometry={constellation.coreGemGeo}
        material={materials.coreBeaconMat}
        position={[0, 0.56, 0]}
      />

      {constellation.clusters.map((cluster, idx) => {
        const dMat = materials.daisMats[idx];
        const cMat = materials.collarMats[idx];
        const conduitMat = materials.conduitMats[idx];
        if (!dMat || !cMat || !conduitMat) return null;

        const [hx, hy, hz] = cluster.hubPosition;
        return (
          <group key={cluster.track.id}>
            <mesh geometry={cluster.conduitGeometry} material={conduitMat} />
            <mesh
              geometry={cluster.daisGeometry}
              name={"programme-" + cluster.track.id}
              material={dMat}
              position={[hx, hy - 0.06, hz]}
              onClick={(e) => {
                if (e.delta > 5) return;
                e.stopPropagation();
                onSelectTrack(cluster.trackIndex);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverTrack(cluster.trackIndex);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                onHoverTrack(null);
              }}
            />
            <mesh
              geometry={cluster.collarGeometry}
              material={cMat}
              position={[hx, hy + 0.015, hz]}
            />
            <mesh
              geometry={cluster.bezelGeometry}
              material={materials.bezelMat}
              position={[hx, hy + 0.016, hz]}
            />
          </group>
        );
      })}

      <instancedMesh
        ref={stemsMeshRef}
        args={[constellation.stemGeo, materials.stemMat, constellation.nodes.length]}
      />
      <instancedMesh
        ref={beaconsMeshRef}
        name="event-beacons"
        args={[constellation.beaconGeo, materials.beaconMat, constellation.nodes.length]}
        onClick={(e) => {
          if (e.delta > 5 || e.instanceId === undefined) return;
          e.stopPropagation();
          const node = constellation.nodes[e.instanceId];
          if (node) onSelectEvent(node.trackIndex, node.slug);
        }}
        onPointerOver={(e) => {
          if (e.instanceId === undefined) return;
          e.stopPropagation();
          const tIdx = constellation.nodes[e.instanceId]?.trackIndex;
          if (tIdx !== undefined) onHoverTrack(tIdx);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHoverTrack(null);
        }}
      />
    </>
  );
}

export default function TopologyScene({
  mode,
  resetSignal,
  tracks,
  activeTrackIndex,
  activeSlug,
  hoveredTrackIndex,
  zoomLevel,
  onZoomChange,
  onResetView,
  onSelectTrack,
  onSelectEvent,
  onHoverTrack,
  onContextLost,
  onRenderError,
  onMetricsSample,
}: TopologySceneProps) {
  const theme = useSiteTheme();
  const [initStartMs] = useState(() =>
    typeof performance !== "undefined" ? performance.now() : 0,
  );
  const reducedMotion = useSyncExternalStore(
    useCallback((onChange: () => void) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    }, []),
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasAreaRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stageSizeRef = useRef({ width: 0, height: 0 });
  const invalidateRef = useRef<(() => void) | null>(null);
  const orbitDeltaRef = useRef({ yaw: 0, pitch: 0 });
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const contextHandlerRef = useRef<((e: Event) => void) | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const node = canvasAreaRef.current;
    if (!node) return;
    const syncSize = () => {
      stageSizeRef.current.width = node.clientWidth;
      stageSizeRef.current.height = node.clientHeight;
      invalidateRef.current?.();
    };
    syncSize();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(syncSize);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.cursor = hoveredTrackIndex !== null ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredTrackIndex]);

  useEffect(() => {
    return () => {
      if (canvasElRef.current && contextHandlerRef.current) {
        canvasElRef.current.removeEventListener("webglcontextlost", contextHandlerRef.current);
      }
    };
  }, []);

  const gestures = useCanvasGestures({
    containerRef,
    zoomRange: [0.72, activeTrackIndex !== null ? 1.45 : 1.35],
    zoomStep: 0.12,
    onYawChange: (dyaw) => {
      orbitDeltaRef.current.yaw = THREE.MathUtils.clamp(
        orbitDeltaRef.current.yaw + dyaw,
        -1.5,
        1.5,
      );
    },
    onPitchChange: (dpitch) => {
      orbitDeltaRef.current.pitch = THREE.MathUtils.clamp(
        orbitDeltaRef.current.pitch + dpitch,
        -0.36,
        0.36,
      );
    },
    onZoomChange,
    onReset: onResetView,
    onInteract: () => invalidateRef.current?.(),
  });

  useEffect(() => {
    gestures.syncZoom(zoomLevel);
  }, [gestures, zoomLevel]);

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.toneMapping = THREE.NeutralToneMapping;
      gl.toneMappingExposure = 1.08;
      gl.outputColorSpace = THREE.SRGBColorSpace;

      const el = gl.domElement;
      canvasElRef.current = el;
      const onLost = (ev: Event) => {
        ev.preventDefault();
        onContextLost();
      };
      contextHandlerRef.current = onLost;
      el.addEventListener("webglcontextlost", onLost);
    },
    [onContextLost],
  );

  const dpr: [number, number] = mode === "compact" ? [1, 1.35] : [1, 1.75];

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Interactive programme topology map. Drag to orbit, pinch or use plus and minus keys to zoom, use arrow keys to rotate, click or tap a cluster pin to filter, or double-click to reset."
      className="stage-interactive-shell"
      {...gestures.handlers}
    >
      <div ref={canvasAreaRef} className="stage-canvas-area">
        <Canvas
          dpr={dpr}
          frameloop={initialized ? "demand" : "always"}
          camera={{ fov: 36, near: 0.1, far: 45, position: [0.0, 5.75, 6.35] }}
          gl={{
            antialias: mode === "full",
            powerPreference: "high-performance",
            toneMapping: THREE.NeutralToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={handleCreated}
          onError={() => onRenderError()}
        >
          <TopologyStage
            mode={mode}
            theme={theme}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
            tracks={tracks}
            activeTrackIndex={activeTrackIndex}
            activeSlug={activeSlug}
            hoveredTrackIndex={hoveredTrackIndex}
            zoomLevel={zoomLevel}
            orbitDeltaRef={orbitDeltaRef}
            pinRefs={pinRefs}
            stageSizeRef={stageSizeRef}
            onSelectTrack={onSelectTrack}
            onSelectEvent={onSelectEvent}
            onHoverTrack={onHoverTrack}
            onMetricsSample={onMetricsSample}
            onInitialized={() => setInitialized(true)}
            initStartMs={initStartMs}
            invalidateRef={invalidateRef}
          />
        </Canvas>

        <div
          className="topology-pin-layer"
          role="group"
          aria-label="Interactive programme cluster pins"
        >
          {tracks.map((track, idx) => (
            <button
              key={track.id}
              ref={(el) => {
                pinRefs.current[idx] = el;
              }}
              type="button"
              className="topology-pin-label"
              aria-pressed={activeTrackIndex === idx}
              data-track-pin={track.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectTrack(activeTrackIndex === idx ? null : track.index);
              }}
              onMouseEnter={() => onHoverTrack(track.index)}
              onMouseLeave={() => onHoverTrack(null)}
            >
              <span>{track.shortLabel}</span>
              <span className="topology-pin-count">{track.eventCount}</span>
            </button>
          ))}
        </div>
      </div>

      <p className="stage-gesture-hint" aria-hidden="true">
        Drag to orbit · Tap a cluster · Pinch to zoom
      </p>
    </div>
  );
}
