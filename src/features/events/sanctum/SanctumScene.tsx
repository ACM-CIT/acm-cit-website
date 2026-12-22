"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { SceneLifecycleProps } from "@/components/ui/ImmersiveStageHost";
import { useCanvasGestures } from "@/components/ui/useCanvasGestures";
import type { ChronicleYearChapter } from "@/features/events/event-taxonomy";
import { SanctumCameraRig } from "@/features/events/sanctum/camera-rig";
import {
  buildSanctumWorldGeometries,
  type SanctumWorldGeometries,
} from "@/features/events/sanctum/geometry-corridor";
import {
  createPlaqueTexture,
  createSanctuaryHeaderTexture,
} from "@/features/events/sanctum/plaque-textures";
import {
  createEnergyFilamentMaterial,
  createHorizonGlowMaterial,
  createObsidianFloorShaderMaterial,
  createVolumetricShaftMaterial,
} from "@/features/events/sanctum/shaders";
import type { EventMedia } from "@/lib/archive-preview";
import type { ResolvedRenderMode } from "@/lib/experience-capabilities";
import {
  type BrushedMicroMaps,
  HERITAGE_PALETTE,
  createBrushedMicroMaps,
  createNeutralStudioEnvironment,
  getUniformNumber,
  sampleWebGLMetrics,
  setUniformNumber,
} from "@/lib/three-studio";

interface WorldRuntimeAssets {
  world: SanctumWorldGeometries;
  microMaps: BrushedMicroMaps;
  sanctuaryHeaderTex: THREE.CanvasTexture;
  volumetricMat: THREE.ShaderMaterial;
  horizonMat: THREE.ShaderMaterial;
  floorMat: THREE.ShaderMaterial;
  coreFilamentMat: THREE.ShaderMaterial;
  bridgeMat: THREE.ShaderMaterial;
  pylonResources: {
    plaque: ReturnType<typeof createPlaqueTexture>;
    seamMat: THREE.ShaderMaterial;
  }[];
  photoResources: (ExhibitPhotoResource | null)[];
  archStone: THREE.MeshPhysicalMaterial;
  pylonBody: THREE.MeshPhysicalMaterial;
  chromeRing: THREE.MeshPhysicalMaterial;
  smokedLens: THREE.MeshPhysicalMaterial;
  amberSlit: THREE.MeshBasicMaterial;
  dispose: () => void;
}

interface ExhibitPhotoResource {
  material: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function createTypographicExhibitPlate(chapter: ChronicleYearChapter): ExhibitPhotoResource {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create the Spatial Sanctum plate canvas.");

  ctx.fillStyle = "#111216";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#ea7c00";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.strokeStyle = "#363945";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.fillStyle = "#ff981a";
  ctx.font = "600 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`BAY ${chapter.bayCode} · ARCHIVE RECORD`, 384, 152);

  ctx.fillStyle = "#f4f4f7";
  ctx.font = "700 58px sans-serif";
  ctx.fillText(chapter.academicYear, 384, 232);

  ctx.fillStyle = "#d4d4d8";
  ctx.font = "500 28px sans-serif";
  ctx.fillText(chapter.featuredEvent.title, 384, 308, 640);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "500 22px sans-serif";
  ctx.fillText(
    `${chapter.eventCount} documented ${chapter.eventCount === 1 ? "event" : "events"}`,
    384,
    368,
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  return {
    material,
    dispose: () => {
      material.dispose();
      texture.dispose();
    },
  };
}

function createExhibitPhoto(src: string, onLoaded: () => void): ExhibitPhotoResource {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create the Spatial Sanctum archive photo canvas.");

  ctx.fillStyle = "#111216";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#ff981a";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  const image = new Image();
  let disposed = false;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  image.onload = () => {
    if (disposed) return;
    const scale = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    ctx.fillStyle = "#111216";
    ctx.fillRect(6, 6, canvas.width - 12, canvas.height - 12);
    ctx.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    texture.needsUpdate = true;
    onLoaded();
  };
  image.onerror = () => {
    if (!disposed) console.error("Could not load Spatial Sanctum archive image:", src);
  };
  image.src = src;

  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  return {
    material,
    dispose: () => {
      disposed = true;
      image.onload = null;
      image.onerror = null;
      image.src = "";
      material.dispose();
      texture.dispose();
    },
  };
}

function createWorldRuntimeAssets(
  chapters: readonly ChronicleYearChapter[],
  media: EventMedia,
  mode: Exclude<ResolvedRenderMode, "fallback">,
  onTextureReady: () => void,
): WorldRuntimeAssets {
  const world = buildSanctumWorldGeometries(chapters, mode);
  const microMaps = createBrushedMicroMaps(65644_2008, 4);
  const firstYear = chapters[0]?.academicYear.slice(0, 4) ?? "2019";
  const lastYear = chapters.at(-1)?.academicYear.slice(-4) ?? "2026";
  const sanctuaryHeaderTex = createSanctuaryHeaderTexture(`${firstYear}\u2013${lastYear}`);

  const volumetricMat = createVolumetricShaftMaterial();
  const horizonMat = createHorizonGlowMaterial();
  const floorMat = createObsidianFloorShaderMaterial();
  const coreFilamentMat = createEnergyFilamentMaterial(0.58);
  const bridgeMat = createEnergyFilamentMaterial(1.0);

  const pylonResources = chapters.map((chapter) => ({
    plaque: createPlaqueTexture(chapter),
    seamMat: createEnergyFilamentMaterial(0.26),
  }));
  const photoResources = chapters.map((chapter) => {
    const mediaList = chapter.eventTitles.flatMap(({ slug }) => media[slug] ?? []);
    const chosen =
      mediaList.find((image) => image.mediaKind === "photograph") ??
      mediaList.find((image) => image.mediaKind === "poster" || image.mediaKind === "graphic");
    return chosen
      ? createExhibitPhoto(chosen.src, onTextureReady)
      : createTypographicExhibitPlate(chapter);
  });

  const archStone = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#222633"),
    metalness: 0.34,
    roughness: 1.0,
    roughnessMap: microMaps.roughnessMap,
    bumpMap: microMaps.bumpMap,
    bumpScale: 0.012,
    clearcoat: 0.22,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.65,
  });

  const pylonBody = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#2d3242"),
    metalness: 0.38,
    roughness: 1.0,
    roughnessMap: microMaps.roughnessMap,
    bumpMap: microMaps.bumpMap,
    bumpScale: 0.01,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.72,
  });

  const chromeRing = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#787f91"),
    metalness: 0.86,
    roughness: 0.28,
    clearcoat: 0.32,
    envMapIntensity: 1.55,
  });

  const smokedLens = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#0e0e12"),
    metalness: 0.06,
    roughness: 0.16,
    transparent: true,
    opacity: 0.48,
    clearcoat: 0.6,
  });

  const amberSlit = new THREE.MeshBasicMaterial({
    color: "#ea7c00",
    transparent: true,
    opacity: 0.78,
  });

  return {
    world,
    microMaps,
    sanctuaryHeaderTex,
    volumetricMat,
    horizonMat,
    floorMat,
    coreFilamentMat,
    bridgeMat,
    pylonResources,
    photoResources,
    archStone,
    pylonBody,
    chromeRing,
    smokedLens,
    amberSlit,
    dispose: () => {
      world.dispose();
      microMaps.dispose();
      sanctuaryHeaderTex.dispose();
      volumetricMat.dispose();
      horizonMat.dispose();
      floorMat.dispose();
      coreFilamentMat.dispose();
      bridgeMat.dispose();
      pylonResources.forEach((r) => {
        r.plaque.dispose();
        r.seamMat.dispose();
      });
      photoResources.forEach((resource) => resource?.dispose());
      archStone.dispose();
      pylonBody.dispose();
      chromeRing.dispose();
      smokedLens.dispose();
      amberSlit.dispose();
    },
  };
}

interface SanctumWorldProps extends SceneLifecycleProps {
  chapters: readonly ChronicleYearChapter[];
  media: EventMedia;
  reducedMotion: boolean;
  activeYearIndex: number | null;
  hoveredYearIndex: number | null;
  corridorDepth: number;
  zoomLevel: number;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  invalidateRef: MutableRefObject<(() => void) | null>;
  onSelectYear: (index: number) => void;
  onHoverYear: (index: number | null) => void;
  onMetricsSample: SceneLifecycleProps["onMetricsSample"];
  onInitialized: () => void;
}

function SanctumWorld({
  chapters,
  media,
  mode,
  reducedMotion,
  resetSignal,
  activeYearIndex,
  hoveredYearIndex,
  corridorDepth,
  zoomLevel,
  orbitDeltaRef,
  invalidateRef,
  onSelectYear,
  onHoverYear,
  onContextLost,
  onRenderError,
  onMetricsSample,
  onInitialized,
}: SanctumWorldProps) {
  const { gl, invalidate } = useThree();
  const [assets, setAssets] = useState<WorldRuntimeAssets | null>(null);
  const assetsRef = useRef<WorldRuntimeAssets | null>(null);
  const [envTex, setEnvTex] = useState<THREE.Texture | null>(null);

  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const bridgeRef = useRef<THREE.Mesh>(null);
  const pylonGroupRefs = useRef<(THREE.Group | null)[]>([]);

  const frameDurationsRef = useRef<number[]>([]);
  const initRecordedRef = useRef<number | null>(null);
  const initStartRef = useRef(0);
  const sampleCounterRef = useRef(0);
  const compact = mode === "compact";

  useEffect(() => {
    if (initStartRef.current === 0) initStartRef.current = performance.now();
    const dom = gl.domElement;
    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLost();
    };
    dom.addEventListener("webglcontextlost", handleLost, false);
    return () => dom.removeEventListener("webglcontextlost", handleLost, false);
  }, [gl, onContextLost]);

  useEffect(() => {
    let env: ReturnType<typeof createNeutralStudioEnvironment> | null = null;
    const raf = window.requestAnimationFrame(() => {
      env = createNeutralStudioEnvironment(gl, 1.2);
      setEnvTex(env.texture);
      invalidate();
    });
    return () => {
      window.cancelAnimationFrame(raf);
      setEnvTex(null);
      env?.dispose();
    };
  }, [gl, invalidate]);

  useEffect(() => {
    const built = createWorldRuntimeAssets(chapters, media, mode, () => invalidate());
    assetsRef.current = built;
    const tid = window.setTimeout(() => {
      setAssets(built);
      invalidate();
    }, 0);
    return () => {
      window.clearTimeout(tid);
      assetsRef.current = null;
      built.dispose();
    };
  }, [chapters, invalidate, media, mode]);

  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);

  useEffect(() => {
    const rt = assetsRef.current;
    if (!rt) return;
    rt.pylonResources.forEach((res, idx) => {
      res.plaque.redraw(idx === activeYearIndex || idx === hoveredYearIndex);
    });
    invalidate();
  }, [activeYearIndex, hoveredYearIndex, invalidate]);

  useEffect(() => {
    invalidate();
  }, [corridorDepth, invalidate, resetSignal, zoomLevel]);

  useFrame(({ camera, scene }, rawDelta) => {
    const rt = assetsRef.current;
    if (!rt || rt !== assets) return;

    const dt = Math.min(rawDelta, 0.05);
    const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-dt * 8.5);
    let stillAnimating = false;
    const phase = 0.4 + corridorDepth * 2.4;

    setUniformNumber(rt.volumetricMat, "uTime", phase);
    setUniformNumber(rt.floorMat, "uTime", phase);
    setUniformNumber(rt.coreFilamentMat, "uTime", phase);
    setUniformNumber(rt.coreFilamentMat, "uFocusMix", activeYearIndex !== null ? 0.94 : 0.58);
    setUniformNumber(rt.bridgeMat, "uTime", phase * 1.4);

    if (outerRingRef.current) {
      const targetZ = corridorDepth * 1.1 + (activeYearIndex ?? 0) * 0.25;
      const next = THREE.MathUtils.lerp(outerRingRef.current.rotation.z, targetZ, lerpRate);
      if (Math.abs(next - targetZ) > 0.004) stillAnimating = true;
      outerRingRef.current.rotation.z = next;
      outerRingRef.current.rotation.x = 0.14;
    }
    if (innerRingRef.current) {
      const targetZ = -corridorDepth * 1.5 - (activeYearIndex ?? 0) * 0.35;
      const next = THREE.MathUtils.lerp(innerRingRef.current.rotation.z, targetZ, lerpRate);
      if (Math.abs(next - targetZ) > 0.004) stillAnimating = true;
      innerRingRef.current.rotation.z = next;
      innerRingRef.current.rotation.y = 0.18;
    }

    rt.pylonResources.forEach((res, idx) => {
      const selected = idx === activeYearIndex;
      const hovered = idx === hoveredYearIndex;
      const targetMix = selected ? 1.0 : hovered ? 0.72 : 0.26;
      const currentMix = getUniformNumber(res.seamMat, "uFocusMix");
      const nextMix = THREE.MathUtils.lerp(currentMix, targetMix, lerpRate);
      if (Math.abs(nextMix - targetMix) > 0.006) stillAnimating = true;
      setUniformNumber(res.seamMat, "uTime", phase + idx * 0.5);
      setUniformNumber(
        res.seamMat,
        "uFocusMix",
        Math.abs(nextMix - targetMix) <= 0.006 ? targetMix : nextMix,
      );

      const group = pylonGroupRefs.current[idx];
      const spec = rt.world.pylons[idx];
      if (group && spec) {
        const liftY = selected ? -1.66 : hovered ? -1.74 : -1.8;
        const nextY = THREE.MathUtils.lerp(group.position.y, liftY, lerpRate);
        if (Math.abs(nextY - liftY) > 0.003) stillAnimating = true;
        group.position.y = Math.abs(nextY - liftY) <= 0.003 ? liftY : nextY;
      }
    });

    if (bridgeRef.current) {
      const targetPylon = activeYearIndex !== null ? rt.world.pylons[activeYearIndex] : undefined;
      if (targetPylon) {
        bridgeRef.current.visible = true;
        const dx = targetPylon.position[0];
        const dz = targetPylon.position[2] - -18.5;
        const len = Math.sqrt(dx * dx + dz * dz);
        bridgeRef.current.position.set(dx * 0.5, -1.792, -18.5 + dz * 0.5);
        bridgeRef.current.scale.set(1, len, 1);
        bridgeRef.current.rotation.set(Math.PI / 2, 0, -Math.atan2(dx, dz));
      } else {
        bridgeRef.current.visible = false;
      }
    }

    try {
      gl.render(scene, camera);
    } catch {
      onRenderError();
      return;
    }
    if (gl.getContext().isContextLost() || gl.info.render.calls === 0) return;

    frameDurationsRef.current.push(Math.max(rawDelta * 1000, 0.5));
    if (frameDurationsRef.current.length > 90) frameDurationsRef.current.shift();
    sampleCounterRef.current += 1;
    if (initRecordedRef.current === null || sampleCounterRef.current % 12 === 0) {
      const sampled = sampleWebGLMetrics(
        gl,
        frameDurationsRef.current,
        initStartRef.current,
        initRecordedRef.current,
      );
      if (initRecordedRef.current === null) {
        initRecordedRef.current = sampled.initializationMs;
        onInitialized();
      }
      onMetricsSample(sampled.metrics);
    }

    if (stillAnimating) invalidate();
  }, 1);

  return (
    <>
      <color attach="background" args={["#040406"]} />
      <fogExp2 attach="fog" args={["#040406", compact ? 0.015 : 0.013]} />
      <hemisphereLight args={["#757d96", "#0e0f15", 1.15]} />
      <directionalLight position={[4.5, 9, 8]} intensity={2.75} color="#fff4e8" />
      <directionalLight position={[-4.5, 6, -3]} intensity={2.15} color="#f4eeea" />
      <pointLight
        position={[0, 1.4, -18.5]}
        intensity={activeYearIndex !== null ? 4.5 : 3.4}
        distance={28}
        decay={1.5}
        color={HERITAGE_PALETTE.amberCoreHex}
      />
      <pointLight
        position={[0, 2.6, 8.5]}
        intensity={2.3}
        distance={22}
        decay={1.7}
        color="#f5ede4"
      />
      <pointLight
        position={[0, 3.2, -3.5]}
        intensity={2.1}
        distance={24}
        decay={1.7}
        color="#eae4dc"
      />
      {activeYearIndex !== null && assets?.world.pylons[activeYearIndex] ? (
        <pointLight
          position={[
            assets.world.pylons[activeYearIndex].position[0] * 0.4,
            1.4,
            assets.world.pylons[activeYearIndex].position[2] + 3.2,
          ]}
          intensity={3.9}
          distance={12}
          decay={1.8}
          color="#ff981a"
        />
      ) : null}
      {envTex ? <primitive object={envTex} attach="environment" /> : null}

      {assets ? (
        <>
          <SanctumCameraRig
            mode={mode}
            reducedMotion={reducedMotion}
            corridorDepth={corridorDepth}
            zoomLevel={zoomLevel}
            orbitDeltaRef={orbitDeltaRef}
            pylons={assets.world.pylons}
            activeYearIndex={activeYearIndex}
            resetSignal={resetSignal}
          />

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, -10]}>
            <planeGeometry args={[240, 240]} />
            <primitive object={assets.floorMat} attach="material" />
          </mesh>

          <mesh position={[0, 1.2, -26.5]}>
            <planeGeometry args={[28, 16]} />
            <primitive object={assets.horizonMat} attach="material" />
          </mesh>

          {assets.world.bays.map((bay, idx) => (
            <group key={bay.z} position={[0, 0, bay.z]}>
              <mesh geometry={assets.world.ribGeometry} material={assets.archStone} />
              <mesh
                geometry={assets.world.gantryBeamGeometry}
                material={assets.archStone}
                position={[0, bay.height * 0.78, 0]}
              />
              <mesh
                geometry={assets.world.slitGeometry}
                material={assets.amberSlit}
                position={[-bay.width + 0.08, -0.7, 0]}
              />
              <mesh
                geometry={assets.world.slitGeometry}
                material={assets.amberSlit}
                position={[bay.width - 0.08, -0.7, 0]}
              />
              {idx % 2 === 1 ? (
                <mesh position={[0, 1.9, 0]} rotation={[0.14, 0, 0]}>
                  <planeGeometry args={[bay.width * 1.15, 7.6]} />
                  <primitive object={assets.volumetricMat} attach="material" />
                </mesh>
              ) : null}
            </group>
          ))}

          <mesh position={[0, 3.05, -1.8]}>
            <planeGeometry args={[compact ? 3.8 : 4.8, compact ? 0.68 : 0.85]} />
            <meshBasicMaterial map={assets.sanctuaryHeaderTex} transparent toneMapped={false} />
          </mesh>

          <group position={[0, -1.8, -18.5]}>
            <mesh geometry={assets.world.plinthDaisGeometry} material={assets.archStone} />
            <group position={[0, 2.55, 0]}>
              <mesh
                ref={outerRingRef}
                geometry={assets.world.chronicleOuterRing}
                material={assets.chromeRing}
              />
              <mesh
                ref={innerRingRef}
                geometry={assets.world.chronicleInnerRing}
                material={assets.chromeRing}
              />
              <mesh geometry={assets.world.coreWaveguideGeometry} material={assets.smokedLens} />
              <mesh geometry={assets.world.coreFilamentGeometry}>
                <primitive object={assets.coreFilamentMat} attach="material" />
              </mesh>
            </group>
          </group>

          <mesh ref={bridgeRef} visible={false}>
            <cylinderGeometry args={[0.016, 0.016, 1, 8]} />
            <meshBasicMaterial color="#b45309" transparent opacity={0.55} />
          </mesh>

          {assets.world.pylons.map((pylon, idx) => {
            const res = assets.pylonResources[idx];
            const photo = assets.photoResources[idx];
            return (
              <group
                key={pylon.chapter.academicYear}
                ref={(el) => {
                  pylonGroupRefs.current[idx] = el;
                }}
                position={pylon.position}
                rotation={[0, pylon.rotationY, 0]}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverYear(idx);
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverYear(null);
                }}
                onClick={(e) => {
                  if (e.delta > 5) return;
                  e.stopPropagation();
                  onSelectYear(idx);
                }}
              >
                <mesh
                  geometry={assets.world.pylonBodyGeometry}
                  name={"exhibit-" + pylon.chapter.academicYear}
                  material={assets.pylonBody}
                />
                <mesh
                  geometry={assets.world.pylonSpineGeometry}
                  position={[0, 1.45, -0.02]}
                  material={res?.seamMat}
                  raycast={() => {}}
                />
                {photo ? (
                  <mesh
                    geometry={assets.world.pylonPhotoGeometry}
                    position={[0, 1.9, 0.185]}
                    raycast={() => {}}
                  >
                    <primitive object={photo.material} attach="material" />
                  </mesh>
                ) : null}
                <mesh
                  geometry={assets.world.pylonPlaqueGeometry}
                  position={[0, 0.78, 0.185]}
                  raycast={() => {}}
                >
                  <meshBasicMaterial map={res?.plaque.texture} toneMapped={false} />
                </mesh>
              </group>
            );
          })}
        </>
      ) : null}
    </>
  );
}

export interface SanctumSceneProps extends SceneLifecycleProps {
  chapters: readonly ChronicleYearChapter[];
  media: EventMedia;
  activeYearIndex: number | null;
  hoveredYearIndex: number | null;
  corridorDepth: number;
  zoomLevel: number;
  onScrubCorridor: (deltaDepth: number) => void;
  onZoomChange: (nextZoom: number) => void;
  onResetView: () => void;
  onSelectYear: (index: number) => void;
  onHoverYear: (index: number | null) => void;
}

export default function SanctumScene({
  chapters,
  media,
  mode,
  resetSignal,
  activeYearIndex,
  hoveredYearIndex,
  corridorDepth,
  zoomLevel,
  onScrubCorridor,
  onZoomChange,
  onResetView,
  onSelectYear,
  onHoverYear,
  onContextLost,
  onRenderError,
  onMetricsSample,
}: SanctumSceneProps) {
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
  const orbitDeltaRef = useRef({ yaw: 0, pitch: 0 });
  const invalidateRef = useRef<(() => void) | null>(null);
  const [initialized, setInitialized] = useState(false);

  const gestures = useCanvasGestures({
    containerRef,
    zoomRange: [0.72, 1.38],
    zoomStep: 0.12,
    onHorizontalSwipe: (dx, pointerType) => {
      const scale = pointerType === "keyboard" ? 0.0034 : 0.0028;
      onScrubCorridor(-dx * scale);
    },
    onPitchChange: (dpitch) => {
      orbitDeltaRef.current.pitch = THREE.MathUtils.clamp(
        orbitDeltaRef.current.pitch + dpitch,
        -0.28,
        0.28,
      );
    },
    onZoomChange,
    onReset: onResetView,
    onInteract: () => invalidateRef.current?.(),
  });

  useEffect(() => {
    gestures.syncZoom(zoomLevel);
  }, [gestures, zoomLevel]);

  useEffect(() => {
    document.body.style.cursor = hoveredYearIndex !== null ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredYearIndex]);

  const maxDpr = mode === "compact" ? 1.5 : 2;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label="Interactive Spatial Sanctum exhibition corridor. Swipe or drag horizontally to move through time, tap an exhibit to inspect, pinch or use plus and minus keys to zoom, or double-click to return to overview."
      className="stage-interactive-shell"
      {...gestures.handlers}
    >
      <Canvas
        dpr={[1, maxDpr]}
        frameloop={initialized ? "demand" : "always"}
        onCreated={({ gl }) => {
          gl.debug.onShaderError = () => onRenderError();
        }}
        camera={{
          fov: mode === "compact" ? 46 : 42,
          near: 0.1,
          far: 90,
          position: [0, 0.34, 14.2],
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <SanctumWorld
          chapters={chapters}
          media={media}
          mode={mode}
          reducedMotion={reducedMotion}
          resetSignal={resetSignal}
          activeYearIndex={activeYearIndex}
          hoveredYearIndex={hoveredYearIndex}
          corridorDepth={corridorDepth}
          zoomLevel={zoomLevel}
          orbitDeltaRef={orbitDeltaRef}
          invalidateRef={invalidateRef}
          onSelectYear={onSelectYear}
          onHoverYear={onHoverYear}
          onContextLost={onContextLost}
          onRenderError={onRenderError}
          onMetricsSample={onMetricsSample}
          onInitialized={() => setInitialized(true)}
        />
      </Canvas>
    </div>
  );
}
