"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { SceneLifecycleProps } from "@/components/ui/ImmersiveStageHost";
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
  manualYaw: number;
  zoomLevel: number;
  onSelectTrack: (idx: number | null) => void;
  onSelectEvent: (idx: number, slug: string) => void;
  onHoverTrack: (idx: number | null) => void;
}

interface InnerTopologyStageProps {
  mode: Exclude<ResolvedRenderMode, "standard">;
  paused: boolean;
  reducedMotion: boolean;
  resetSignal: number;
  tracks: readonly TopologyTrackSummary[];
  activeTrackIndex: number | null;
  activeSlug: string | null;
  hoveredTrackIndex: number | null;
  manualYaw: number;
  zoomLevel: number;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectTrack: (idx: number | null) => void;
  onSelectEvent: (idx: number, slug: string) => void;
  onHoverTrack: (idx: number | null) => void;
  onMetricsSample: SceneLifecycleProps["onMetricsSample"];
  onInitialized: () => void;
  initStartMs: number;
  invalidateRef: MutableRefObject<(() => void) | null>;
}

function ClusterLabel({
  label,
  eventCount,
  position,
  selected,
}: {
  label: string;
  eventCount: number;
  position: [number, number, number];
  selected: boolean;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = selected ? "rgba(26, 18, 10, 0.96)" : "rgba(13, 14, 19, 0.94)";
      ctx.fillRect(0, 0, 640, 128);
      ctx.strokeStyle = selected ? "rgba(255, 152, 26, 0.9)" : "rgba(94, 98, 114, 0.72)";
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, 638, 126);
      ctx.fillStyle = selected ? "#ff981a" : "#ea7c00";
      ctx.fillRect(0, 0, 640, 6);
      ctx.fillStyle = selected ? "#ffd08a" : "#f4f4f7";
      ctx.font = '600 40px "Plus Jakarta Sans", "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label.toUpperCase(), 320, 48, 590);
      ctx.fillStyle = selected ? "#ff981a" : "#c2c4ce";
      ctx.font = '600 24px "Plus Jakarta Sans", "Space Grotesk", system-ui, sans-serif';
      const unit = eventCount === 1 ? "EVENT" : "EVENTS";
      ctx.fillText(`${String(eventCount).padStart(2, "0")} ${unit}`, 320, 92);
    }
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    return result;
  }, [eventCount, label, selected]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={position} scale={[1.28, 0.256, 1]} raycast={() => {}}>
      <spriteMaterial map={texture} transparent toneMapped={false} depthTest={false} />
    </sprite>
  );
}

function TopologyStage({
  mode,
  paused,
  reducedMotion,
  resetSignal,
  tracks,
  activeTrackIndex,
  activeSlug,
  hoveredTrackIndex,
  manualYaw,
  zoomLevel,
  pointerRef,
  orbitDeltaRef,
  onSelectTrack,
  onSelectEvent,
  onHoverTrack,
  onMetricsSample,
  onInitialized,
  initStartMs,
  invalidateRef,
}: InnerTopologyStageProps) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);
  useEffect(() => {
    invalidate();
  }, [
    activeTrackIndex,
    activeSlug,
    hoveredTrackIndex,
    manualYaw,
    zoomLevel,
    paused,
    resetSignal,
    invalidate,
  ]);
  const stemsMeshRef = useRef<THREE.InstancedMesh>(null);
  const beaconsMeshRef = useRef<THREE.InstancedMesh>(null);
  const tempMatrixRef = useRef(new THREE.Matrix4());
  const tempPosRef = useRef(new THREE.Vector3());
  const tempQuatRef = useRef(new THREE.Quaternion());
  const tempScaleRef = useRef(new THREE.Vector3());
  const tempColorRef = useRef(new THREE.Color());
  const shaderClockRef = useRef(0);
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
      metalness: 0.25,
      roughness: 0.24,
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
          bumpScale: 0.006,
          emissive: "#000000",
          emissiveIntensity: 0,
          envMapIntensity: 1.22,
        }),
    );

    const collarMats = constellation.clusters.map(
      () =>
        new THREE.MeshStandardMaterial({
          color: HERITAGE_PALETTE.amberCoreHex,
          metalness: 0.65,
          roughness: 0.28,
          emissive: HERITAGE_PALETTE.amberCoreHex,
          emissiveIntensity: 0.48,
          envMapIntensity: 1.15,
        }),
    );

    const conduitMats = constellation.clusters.map(() => createConduitBusMaterial(0.45));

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
    return () => {
      studioEnv.dispose();
    };
  }, [studioEnv]);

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
      tempColorRef.current.setHex(0xea7c00);
      beaconsMeshRef.current?.setColorAt(idx, tempColorRef.current);
    });
    stemsMeshRef.current.instanceMatrix.needsUpdate = true;
    beaconsMeshRef.current.instanceMatrix.needsUpdate = true;
    if (beaconsMeshRef.current.instanceColor) {
      beaconsMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [constellation]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const motionEnabled = !paused && !reducedMotion;
    if (motionEnabled) {
      shaderClockRef.current += dt;
    }

    const activeFocus = hoveredTrackIndex ?? activeTrackIndex;

    constellation.clusters.forEach((cluster, idx) => {
      const dMat = materials.daisMats[idx];
      const cMat = materials.collarMats[idx];
      const conduitMat = materials.conduitMats[idx];
      if (!dMat || !cMat || !conduitMat) return;

      const isSelected = activeTrackIndex === idx;
      const isHovered = hoveredTrackIndex === idx;
      const isAnyFilterActive = activeTrackIndex !== null;

      const targetMix = isSelected ? 1.0 : isHovered ? 0.85 : isAnyFilterActive ? 0.16 : 0.52;
      const daisEmissive = isSelected ? 0.2 : isHovered ? 0.12 : 0;

      dMat.emissive.setHex(daisEmissive > 0 ? 0xea7c00 : 0x000000);
      dMat.emissiveIntensity = THREE.MathUtils.lerp(dMat.emissiveIntensity, daisEmissive, 0.14);

      const collarEmissive = isSelected ? 1.35 : isHovered ? 1.05 : isAnyFilterActive ? 0.22 : 0.48;
      cMat.emissiveIntensity = THREE.MathUtils.lerp(cMat.emissiveIntensity, collarEmissive, 0.14);

      setUniformNumber(conduitMat, "uTime", shaderClockRef.current);
      const currHighlight = getUniformNumber(conduitMat, "uHighlight");
      setUniformNumber(
        conduitMat,
        "uHighlight",
        THREE.MathUtils.lerp(currHighlight, targetMix, 0.12),
      );
    });

    if (beaconsMeshRef.current) {
      const t = shaderClockRef.current;
      constellation.nodes.forEach((node, idx) => {
        const isMatched = activeFocus === null || activeFocus === node.trackIndex;
        const bob = motionEnabled ? Math.sin(t * 2.1 + idx * 0.55) * (isMatched ? 0.032 : 0.01) : 0;
        const spin = motionEnabled ? t * (isMatched ? 0.6 : 0.18) + idx * 0.35 : idx * 0.35;
        const selected = node.slug === activeSlug;
        const s = selected ? 1.57 : isMatched ? 1.08 : 0.76;

        tempPosRef.current.set(node.beaconOrigin.x, node.beaconOrigin.y + bob, node.beaconOrigin.z);
        tempQuatRef.current.setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin);
        tempScaleRef.current.set(s, s, s);
        tempMatrixRef.current.compose(
          tempPosRef.current,
          tempQuatRef.current,
          tempScaleRef.current,
        );
        beaconsMeshRef.current?.setMatrixAt(idx, tempMatrixRef.current);

        tempColorRef.current.setHex(
          selected
            ? 0xffdfbd
            : activeTrackIndex === node.trackIndex
              ? 0xff981a
              : hoveredTrackIndex === node.trackIndex
                ? 0xff981a
                : isMatched
                  ? 0xea7c00
                  : 0x3b3e49,
        );
        beaconsMeshRef.current?.setColorAt(idx, tempColorRef.current);
      });
      beaconsMeshRef.current.instanceMatrix.needsUpdate = true;
      if (beaconsMeshRef.current.instanceColor) {
        beaconsMeshRef.current.instanceColor.needsUpdate = true;
      }
    }

    const frameMs = Math.max(rawDelta * 1000, 0.5);
    frameDurationsRef.current.push(frameMs);
    if (frameDurationsRef.current.length > 90) {
      frameDurationsRef.current.shift();
    }

    sampleCounterRef.current += 1;
    if (sampleCounterRef.current === 2 || sampleCounterRef.current % 36 === 0) {
      const sampled = sampleWebGLMetrics(
        gl,
        frameDurationsRef.current,
        initStartMs,
        initRecordedRef.current,
      );
      initRecordedRef.current = sampled.initializationMs;
      if (sampleCounterRef.current === 2) onInitialized();
      onMetricsSample(sampled.metrics);
    }
  });

  return (
    <>
      <primitive object={studioEnv.texture} attach="environment" />
      <color attach="background" args={["#050507"]} />
      <fog attach="fog" args={["#050507", 9.0, 18.0]} />

      <ambientLight intensity={0.78} color="#e6e4e2" />
      <directionalLight position={[4.5, 7.8, 5.2]} intensity={2.45} color="#fff2e2" />
      <directionalLight position={[-5.2, 4.4, -4.4]} intensity={1.45} color="#d9dce1" />
      <pointLight
        position={[0, 1.45, 0]}
        intensity={1.25}
        distance={7.5}
        decay={2}
        color="#ea7c00"
      />

      <TopologyCameraRig
        mode={mode}
        paused={paused}
        reducedMotion={reducedMotion}
        resetSignal={resetSignal}
        clusters={constellation.clusters}
        activeTrackIndex={activeTrackIndex}
        activeEvent={constellation.nodes.find((node) => node.slug === activeSlug)?.beaconOrigin}
        manualYaw={manualYaw}
        zoomLevel={zoomLevel}
        pointerRef={pointerRef}
        orbitDeltaRef={orbitDeltaRef}
      />

      {/* Calibrated ground shader + soft contact shadow */}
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

      {/* Base circular platform & central Chapter coordination core */}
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

      {/* 4 data-connected cluster pedestals + signal conduits */}
      {constellation.clusters.map((cluster, idx) => {
        const dMat = materials.daisMats[idx];
        const cMat = materials.collarMats[idx];
        const conduitMat = materials.conduitMats[idx];
        if (!dMat || !cMat || !conduitMat) return null;

        const [hx, hy, hz] = cluster.hubPosition;
        return (
          <group key={cluster.track.id}>
            <ClusterLabel
              label={cluster.track.shortLabel}
              eventCount={cluster.track.eventCount}
              position={
                hz < 0
                  ? [hx, hy + 1.32, hz - cluster.daisRadius * 0.65]
                  : [hx, hy + 0.22, hz + cluster.daisRadius + 0.28]
              }
              selected={activeTrackIndex === idx}
            />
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

      {/* 25 instanced event stems & faceted beacons rendered cleanly in 2 draw calls */}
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
          if (tIdx !== undefined) {
            onHoverTrack(tIdx);
          }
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
  paused,
  resetSignal,
  tracks,
  activeTrackIndex,
  activeSlug,
  hoveredTrackIndex,
  manualYaw,
  zoomLevel,
  onSelectTrack,
  onSelectEvent,
  onHoverTrack,
  onContextLost,
  onRenderError,
  onMetricsSample,
}: TopologySceneProps) {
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
  const invalidateRef = useRef<(() => void) | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInViewport(entries[0].isIntersecting);
      },
      { threshold: 0.02 },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const activeLoop = inViewport && tabVisible;
  const frameloopMode = !initialized
    ? "always"
    : activeLoop
      ? paused || reducedMotion
        ? "demand"
        : "always"
      : "never";

  const pointerRef = useRef({ x: 0, y: 0 });
  const orbitDeltaRef = useRef({ yaw: 0, pitch: 0 });
  const dragStateRef = useRef<{
    active: boolean;
    pointerType: string;
    lastX: number;
    lastY: number;
  }>({
    active: false,
    pointerType: "mouse",
    lastX: 0,
    lastY: 0,
  });
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const contextHandlerRef = useRef<((e: Event) => void) | null>(null);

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
      className="h-full w-full select-none touch-pan-y touch-pinch-zoom"
      onPointerDown={(e) => {
        dragStateRef.current = {
          active: true,
          pointerType: e.pointerType,
          lastX: e.clientX,
          lastY: e.clientY,
        };
        const canvas = e.currentTarget.querySelector("canvas");
        if (e.pointerType !== "touch" && canvas && !canvas.hasPointerCapture(e.pointerId)) {
          canvas.setPointerCapture(e.pointerId);
        }
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        }
        if (dragStateRef.current.active) {
          const dx = e.clientX - dragStateRef.current.lastX;
          const dy = e.clientY - dragStateRef.current.lastY;
          if (Math.hypot(dx, dy) < 5) return;
          dragStateRef.current.lastX = e.clientX;
          dragStateRef.current.lastY = e.clientY;
          if (dragStateRef.current.pointerType === "touch" && Math.abs(dy) >= Math.abs(dx)) {
            return;
          }
          orbitDeltaRef.current.yaw = THREE.MathUtils.clamp(
            orbitDeltaRef.current.yaw - dx * 0.006,
            -1.4,
            1.4,
          );
          if (dragStateRef.current.pointerType !== "touch") {
            orbitDeltaRef.current.pitch = THREE.MathUtils.clamp(
              orbitDeltaRef.current.pitch - dy * 0.004,
              -0.35,
              0.35,
            );
          }
          invalidateRef.current?.();
        }
      }}
      onPointerUp={(e) => {
        const canvas = e.currentTarget.querySelector("canvas");
        if (canvas?.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
        dragStateRef.current.active = false;
      }}
      onPointerLeave={() => {
        if (dragStateRef.current.active) return;
        dragStateRef.current.active = false;
        pointerRef.current = { x: 0, y: 0 };
      }}
      onPointerCancel={(e) => {
        const canvas = e.currentTarget.querySelector("canvas");
        if (canvas?.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
        dragStateRef.current.active = false;
      }}
    >
      <Canvas
        dpr={dpr}
        frameloop={frameloopMode}
        camera={{ fov: 36, near: 0.1, far: 45, position: [0.0, 6.85, 7.9] }}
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
          paused={paused}
          reducedMotion={reducedMotion}
          resetSignal={resetSignal}
          tracks={tracks}
          activeTrackIndex={activeTrackIndex}
          activeSlug={activeSlug}
          hoveredTrackIndex={hoveredTrackIndex}
          manualYaw={manualYaw}
          zoomLevel={zoomLevel}
          pointerRef={pointerRef}
          orbitDeltaRef={orbitDeltaRef}
          onSelectTrack={onSelectTrack}
          onSelectEvent={onSelectEvent}
          onHoverTrack={onHoverTrack}
          onMetricsSample={onMetricsSample}
          onInitialized={() => setInitialized(true)}
          initStartMs={initStartMs}
          invalidateRef={invalidateRef}
        />
      </Canvas>
    </div>
  );
}
