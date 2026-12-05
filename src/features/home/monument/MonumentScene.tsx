"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createTimeline } from "animejs/timeline";
import "animejs/adapters/three";
import type { MutableRefObject } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { SceneLifecycleProps } from "@/components/ui/ImmersiveStageHost";
import {
  MONUMENT_CAMERA_FOV,
  MONUMENT_INITIAL_CAMERA,
  MonumentCameraRig,
} from "@/features/home/monument/camera-rig";
import { buildMonumentObservatory } from "@/features/home/monument/geometry-observatory";
import { createMonumentMaterials } from "@/features/home/monument/materials";
import type { MonumentStratumSummary } from "@/features/home/types";
import { createNeutralStudioEnvironment, sampleWebGLMetrics } from "@/lib/three-studio";

export interface MonumentSceneProps extends SceneLifecycleProps {
  strata: readonly MonumentStratumSummary[];
  totalEventCount: number;
  activeYearIndex: number | null;
  hoveredYearIndex: number | null;
  manualYaw: number;
  zoomLevel: number;
  onSelectYear: (index: number) => void;
  onHoverYear: (index: number | null) => void;
}

interface InnerStageProps {
  strata: readonly MonumentStratumSummary[];
  totalEventCount: number;
  activeYearIndex: number | null;
  hoveredYearIndex: number | null;
  manualYaw: number;
  zoomLevel: number;
  paused: boolean;
  reducedMotion: boolean;
  resetSignal: number;
  pointerNdcRef: MutableRefObject<{ x: number; y: number }>;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectYear: (index: number) => void;
  onHoverYear: (index: number | null) => void;
  onMetricsSample: SceneLifecycleProps["onMetricsSample"];
  onInitialized: () => void;
  initStartMs: number;
  invalidateRef: MutableRefObject<(() => void) | null>;
}

function ActiveStratumCallout({
  shortLabel,
  eventCount,
  y,
  radius,
}: {
  shortLabel: string;
  eventCount: number;
  y: number;
  radius: number;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 448;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "rgba(11, 12, 16, 0.94)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#ff981a";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
      ctx.fillStyle = "#ff981a";
      ctx.font = "600 32px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const unit = eventCount === 1 ? "SESSION" : "SESSIONS";
      ctx.fillText(`${shortLabel}  ·  ${String(eventCount).padStart(2, "0")} ${unit}`, 224, 48);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [shortLabel, eventCount]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite position={[radius + 0.72, y, 0.12]} scale={[1.18, 0.255, 1]} raycast={() => {}}>
      <spriteMaterial map={texture} transparent toneMapped={false} />
    </sprite>
  );
}

function MonumentStage({
  strata,
  totalEventCount,
  activeYearIndex,
  hoveredYearIndex,
  manualYaw,
  zoomLevel,
  paused,
  reducedMotion,
  resetSignal,
  pointerNdcRef,
  orbitDeltaRef,
  onSelectYear,
  onHoverYear,
  onMetricsSample,
  onInitialized,
  initStartMs,
  invalidateRef,
}: InnerStageProps) {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);
  const outerArcRef = useRef<THREE.Group>(null);
  const stratumGroups = useRef<(THREE.Group | null)[]>([]);
  const assemblyPlayed = useRef(false);
  const innerArcRef = useRef<THREE.Group>(null);
  const prismRef = useRef<THREE.Mesh>(null);
  const azimuthPinsRef = useRef<THREE.InstancedMesh>(null);
  const outerStopsRef = useRef<THREE.InstancedMesh>(null);
  const innerStopsRef = useRef<THREE.InstancedMesh>(null);

  const frameDurationsRef = useRef<number[]>([]);
  const initRecordedRef = useRef<number | null>(null);
  const sampleCounterRef = useRef(0);

  const observatory = useMemo(
    () => buildMonumentObservatory(strata, totalEventCount),
    [strata, totalEventCount],
  );
  const materials = useMemo(
    () => createMonumentMaterials(observatory.strataLayout.length),
    [observatory.strataLayout.length],
  );

  const studioEnv = useMemo(() => createNeutralStudioEnvironment(gl, 1.28), [gl]);

  useEffect(() => {
    return () => {
      studioEnv.dispose();
    };
  }, [studioEnv]);

  useEffect(() => {
    return () => {
      observatory.dispose();
      materials.dispose();
    };
  }, [materials, observatory]);

  useEffect(() => {
    if (assemblyPlayed.current || paused || reducedMotion || activeYearIndex !== null) return;
    const groups = stratumGroups.current.filter((group) => group !== null);
    if (!groups.length) return;
    assemblyPlayed.current = true;
    const assembly = createTimeline({ autoplay: false, onUpdate: () => invalidate() });
    groups.forEach((group, index) => {
      const distanceFromCentre = index - (groups.length - 1) / 2;
      assembly.add(
        group,
        {
          y: { from: distanceFromCentre * 0.13, to: 0 },
          rotateY: { from: distanceFromCentre * 3.2, to: 0 },
          duration: 570,
          ease: "outCubic",
        },
        index * 32,
      );
    });
    assembly.play();
    return () => {
      assembly.cancel();
      for (const group of groups) {
        group.position.y = 0;
        group.rotation.y = 0;
      }
      invalidate();
    };
  }, [activeYearIndex, invalidate, paused, reducedMotion]);

  useEffect(() => {
    if (azimuthPinsRef.current) {
      observatory.azimuthPinMatrices.forEach((matrix, idx) => {
        azimuthPinsRef.current?.setMatrixAt(idx, matrix);
      });
      azimuthPinsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (outerStopsRef.current) {
      observatory.outerLugMatrices.forEach((matrix, idx) => {
        outerStopsRef.current?.setMatrixAt(idx, matrix);
      });
      outerStopsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (innerStopsRef.current) {
      observatory.innerLugMatrices.forEach((matrix, idx) => {
        innerStopsRef.current?.setMatrixAt(idx, matrix);
      });
      innerStopsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [observatory]);

  const activeStratum =
    activeYearIndex !== null ? (observatory.strataLayout[activeYearIndex] ?? null) : null;
  const calloutStratum =
    (hoveredYearIndex !== null ? observatory.strataLayout[hoveredYearIndex] : null) ??
    activeStratum;

  useEffect(() => {
    invalidate();
  }, [activeYearIndex, hoveredYearIndex, manualYaw, zoomLevel, paused, resetSignal, invalidate]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const motionEnabled = !paused && !reducedMotion;

    if (motionEnabled) {
      if (outerArcRef.current) {
        outerArcRef.current.rotation.z += dt * 0.085;
      }
      if (innerArcRef.current) {
        innerArcRef.current.rotation.z -= dt * 0.12;
      }
      if (prismRef.current) {
        prismRef.current.rotation.y += dt * 0.35;
      }
    }

    const pulse = motionEnabled ? 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 1.9) : 0.4;

    observatory.strataLayout.forEach((_, idx) => {
      const sMat = materials.stratumMats[idx];
      const seamMat = materials.seamMats[idx];
      if (!sMat || !seamMat) return;

      const isSelected = activeYearIndex === idx;
      const isHovered = hoveredYearIndex === idx;

      const targetEmissive = isSelected ? 0.28 : isHovered ? 0.16 : 0;
      sMat.emissive.setHex(targetEmissive > 0 ? 0xea7c00 : 0x000000);
      sMat.emissiveIntensity = THREE.MathUtils.lerp(sMat.emissiveIntensity, targetEmissive, 0.18);

      const targetSeam = isSelected ? 1.85 + pulse * 0.24 : isHovered ? 1.25 : 0.38;
      seamMat.emissiveIntensity = THREE.MathUtils.lerp(seamMat.emissiveIntensity, targetSeam, 0.18);
    });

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
      if (initRecordedRef.current === null) onInitialized();
      initRecordedRef.current = sampled.initializationMs;
      onMetricsSample(sampled.metrics);
    }
  });

  return (
    <>
      <primitive object={studioEnv.texture} attach="environment" />
      <fog attach="fog" args={["#050507", 11.5, 23]} />

      {/* Grounded 3-point neutral architectural studio rig with crisp rim separation */}
      <ambientLight intensity={0.56} color="#f2efec" />
      <directionalLight position={[4.8, 7.6, 5.4]} intensity={2.65} color="#fff2e2" />
      <directionalLight position={[-4.8, 6.2, -5.6]} intensity={2.35} color="#e6ecf5" />
      <pointLight
        position={[0, -0.3, 2.3]}
        intensity={1.2}
        distance={8.0}
        decay={2}
        color="#ea7c00"
      />
      <pointLight
        position={[0, observatory.apexY + 0.45, 0.2]}
        intensity={0.95}
        distance={6.0}
        decay={2}
        color="#ff981a"
      />

      <MonumentCameraRig
        paused={paused}
        reducedMotion={reducedMotion}
        resetSignal={resetSignal}
        activeCenterY={activeStratum?.centerY ?? null}
        manualYaw={manualYaw}
        zoomLevel={zoomLevel}
        pointerNdcRef={pointerNdcRef}
        orbitDeltaRef={orbitDeltaRef}
      />

      <group position={[0, 0.04, 0]}>
        {/* Architectural floor + soft baked contact shadow */}
        <mesh
          geometry={observatory.floorDiscGeo}
          material={materials.floorMat}
          position={[0, -1.62, 0]}
        />
        <mesh
          geometry={observatory.shadowDiscGeo}
          material={materials.shadowMat}
          position={[0, -1.615, 0]}
        />

        {/* Stepped octagonal meridian plinth + flush azimuth dial ring */}
        <mesh
          geometry={observatory.plinthLowerGeo}
          material={materials.plinthMat}
          position={[0, -1.52, 0]}
        />
        <mesh
          geometry={observatory.plinthUpperGeo}
          material={materials.plinthMat}
          position={[0, -1.36, 0]}
        />
        <mesh
          geometry={observatory.datumRingGeo}
          material={materials.datumRingMat}
          position={[0, -1.288, 0]}
        />

        {/* 25 instanced perimeter meridian pins matching total documented events */}
        <instancedMesh
          ref={azimuthPinsRef}
          args={[
            observatory.azimuthPinGeo,
            materials.azimuthPinMat,
            observatory.azimuthPinMatrices.length,
          ]}
        />

        {/* 7 chronologically ascending hexagonal basalt strata + precision amber datum collars */}
        {observatory.strataLayout.map((layer) => {
          const stratumMat = materials.stratumMats[layer.index];
          const seamMat = materials.seamMats[layer.index];
          if (!stratumMat || !seamMat) return null;

          return (
            <group
              key={layer.summary.academicYear}
              ref={(group) => {
                stratumGroups.current[layer.index] = group;
              }}
            >
              <mesh
                geometry={layer.seamGeometry}
                material={seamMat}
                position={[0, layer.seamY, 0]}
                rotation={[0, layer.twistRad, 0]}
                onClick={(event) => {
                  if (event.delta > 5) return;
                  event.stopPropagation();
                  onSelectYear(layer.index);
                }}
                onPointerOver={(event) => {
                  event.stopPropagation();
                  onHoverYear(layer.index);
                }}
                onPointerOut={(event) => {
                  event.stopPropagation();
                  onHoverYear(null);
                }}
              />
              <mesh
                geometry={layer.stratumGeometry}
                name={"year-" + layer.summary.academicYear}
                material={stratumMat}
                position={[0, layer.centerY, 0]}
                rotation={[0, layer.twistRad, 0]}
                onClick={(event) => {
                  if (event.delta > 5) return;
                  event.stopPropagation();
                  onSelectYear(layer.index);
                }}
                onPointerOver={(event) => {
                  event.stopPropagation();
                  onHoverYear(layer.index);
                }}
                onPointerOut={(event) => {
                  event.stopPropagation();
                  onHoverYear(null);
                }}
              />
            </group>
          );
        })}

        {calloutStratum ? (
          <ActiveStratumCallout
            shortLabel={calloutStratum.summary.shortLabel}
            eventCount={calloutStratum.summary.eventCount}
            y={calloutStratum.centerY}
            radius={calloutStratum.radius}
          />
        ) : null}

        {/* Machined satin titanium collet socket & polar zenith meridian prism finial */}
        <mesh
          geometry={observatory.crownSocketGeo}
          material={materials.crownSocketMat}
          position={[0, observatory.crownBaseY + 0.04, 0]}
        />
        <mesh
          ref={prismRef}
          geometry={observatory.zenithPrismGeo}
          material={materials.zenithPrismMat}
          position={[0, observatory.crownBaseY + 0.25, 0]}
        />

        {/* Dual closed inclined satin titanium meridian rings elevated cleanly clear of podium */}
        <group position={[0, 0.28, 0]} rotation={[0.42, 0.34, 0]}>
          <group ref={outerArcRef}>
            <mesh geometry={observatory.outerRingGeo} material={materials.titaniumArcMat} />
            <instancedMesh
              ref={outerStopsRef}
              args={[
                observatory.cardinalLugGeo,
                materials.arcStopMat,
                observatory.outerLugMatrices.length,
              ]}
            />
          </group>
        </group>

        <group position={[0, 0.28, 0]} rotation={[-0.58, -0.42, 0.16]}>
          <group ref={innerArcRef}>
            <mesh geometry={observatory.innerRingGeo} material={materials.titaniumArcMat} />
            <instancedMesh
              ref={innerStopsRef}
              args={[
                observatory.cardinalLugGeo,
                materials.arcStopMat,
                observatory.innerLugMatrices.length,
              ]}
            />
          </group>
        </group>
      </group>
    </>
  );
}

export default function MonumentScene({
  mode,
  paused,
  resetSignal,
  strata,
  totalEventCount,
  activeYearIndex,
  hoveredYearIndex,
  manualYaw,
  zoomLevel,
  onSelectYear,
  onHoverYear,
  onContextLost,
  onRenderError,
  onMetricsSample,
}: MonumentSceneProps) {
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

  const pointerNdcRef = useRef({ x: 0, y: 0 });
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
    document.body.style.cursor = hoveredYearIndex !== null ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredYearIndex]);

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
      gl.setClearAlpha(0);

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
          pointerNdcRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerNdcRef.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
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
              -0.38,
              0.28,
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
        pointerNdcRef.current = { x: 0, y: 0 };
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
        camera={{
          fov: MONUMENT_CAMERA_FOV,
          near: 0.1,
          far: 45,
          position: MONUMENT_INITIAL_CAMERA,
        }}
        gl={{
          alpha: true,
          antialias: mode === "full",
          powerPreference: "high-performance",
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: 1.16,
        }}
        onCreated={handleCreated}
        onError={() => onRenderError()}
      >
        <MonumentStage
          strata={strata}
          totalEventCount={totalEventCount}
          activeYearIndex={activeYearIndex}
          hoveredYearIndex={hoveredYearIndex}
          manualYaw={manualYaw}
          zoomLevel={zoomLevel}
          paused={paused}
          reducedMotion={reducedMotion}
          resetSignal={resetSignal}
          pointerNdcRef={pointerNdcRef}
          orbitDeltaRef={orbitDeltaRef}
          onSelectYear={onSelectYear}
          onHoverYear={onHoverYear}
          onMetricsSample={onMetricsSample}
          onInitialized={() => setInitialized(true)}
          initStartMs={initStartMs}
          invalidateRef={invalidateRef}
        />
      </Canvas>
    </div>
  );
}
