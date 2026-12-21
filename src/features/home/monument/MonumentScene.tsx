"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { createTimeline } from "animejs/timeline";
import "animejs/adapters/three";
import type { MutableRefObject } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import type { SceneLifecycleProps } from "@/components/ui/ImmersiveStageHost";
import { useCanvasGestures } from "@/components/ui/useCanvasGestures";
import { type SiteTheme, useSiteTheme } from "@/components/ui/useSiteTheme";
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
  onZoomChange: (nextZoom: number) => void;
  onResetView: () => void;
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
  theme: SiteTheme;
  reducedMotion: boolean;
  resetSignal: number;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  calloutAnchorRef: MutableRefObject<HTMLDivElement | null>;
  stageSizeRef: MutableRefObject<{ width: number; height: number }>;
  onSelectYear: (index: number) => void;
  onHoverYear: (index: number | null) => void;
  onMetricsSample: SceneLifecycleProps["onMetricsSample"];
  onInitialized: () => void;
  initStartMs: number;
  invalidateRef: MutableRefObject<(() => void) | null>;
}

function MonumentStage({
  strata,
  totalEventCount,
  activeYearIndex,
  hoveredYearIndex,
  manualYaw,
  zoomLevel,
  theme,
  reducedMotion,
  resetSignal,
  orbitDeltaRef,
  calloutAnchorRef,
  stageSizeRef,
  onSelectYear,
  onHoverYear,
  onMetricsSample,
  onInitialized,
  initStartMs,
  invalidateRef,
}: InnerStageProps) {
  const { gl, camera, invalidate } = useThree();
  useEffect(() => {
    invalidateRef.current = invalidate;
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);

  const outerArcRef = useRef<THREE.Group>(null);
  const innerArcRef = useRef<THREE.Group>(null);
  const prismRef = useRef<THREE.Mesh>(null);
  const stratumGroups = useRef<(THREE.Group | null)[]>([]);
  const assemblyPlayed = useRef(false);
  const azimuthPinsRef = useRef<THREE.InstancedMesh>(null);
  const outerStopsRef = useRef<THREE.InstancedMesh>(null);
  const innerStopsRef = useRef<THREE.InstancedMesh>(null);
  const projVecRef = useRef(new THREE.Vector3());

  const frameDurationsRef = useRef<number[]>([]);
  const initRecordedRef = useRef<number | null>(null);
  const sampleCounterRef = useRef(0);
  const isLight = theme === "light";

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
    materials.applyTheme(theme);
    invalidate();
  }, [invalidate, materials, theme]);

  useEffect(() => () => studioEnv.dispose(), [studioEnv]);
  useEffect(() => {
    return () => {
      observatory.dispose();
      materials.dispose();
    };
  }, [materials, observatory]);

  useEffect(() => {
    if (assemblyPlayed.current || reducedMotion || activeYearIndex !== null) return;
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
          rotateY: { from: distanceFromCentre * 3.0, to: 0 },
          duration: 540,
          ease: "outCubic",
        },
        index * 30,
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
  }, [activeYearIndex, invalidate, reducedMotion]);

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
  }, [activeYearIndex, hoveredYearIndex, manualYaw, zoomLevel, resetSignal, invalidate]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    let stillAnimating = false;

    // Subtle coupling between user orbit & meridian rings so manipulation feels mechanically alive
    if (outerArcRef.current) {
      const targetOuter = 0.24 + orbitDeltaRef.current.yaw * 0.42;
      const next = THREE.MathUtils.lerp(outerArcRef.current.rotation.z, targetOuter, 0.14);
      if (Math.abs(next - targetOuter) > 0.002) stillAnimating = true;
      outerArcRef.current.rotation.z = next;
    }
    if (innerArcRef.current) {
      const targetInner = -0.3 - orbitDeltaRef.current.yaw * 0.65;
      const next = THREE.MathUtils.lerp(innerArcRef.current.rotation.z, targetInner, 0.14);
      if (Math.abs(next - targetInner) > 0.002) stillAnimating = true;
      innerArcRef.current.rotation.z = next;
    }
    if (prismRef.current) {
      const targetPrism = orbitDeltaRef.current.yaw * 1.1;
      const next = THREE.MathUtils.lerp(prismRef.current.rotation.y, targetPrism, 0.12);
      if (Math.abs(next - targetPrism) > 0.002) stillAnimating = true;
      prismRef.current.rotation.y = next;
    }

    const baseSeam = isLight ? 0.26 : 0.42;
    const hoverSeam = isLight ? 0.92 : 1.25;
    const selectSeam = isLight ? 1.38 : 1.85;
    const lerpRate = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);

    observatory.strataLayout.forEach((_, idx) => {
      const sMat = materials.stratumMats[idx];
      const seamMat = materials.seamMats[idx];
      if (!sMat || !seamMat) return;

      const isSelected = activeYearIndex === idx;
      const isHovered = hoveredYearIndex === idx;

      const targetEmissive = isSelected ? (isLight ? 0.18 : 0.28) : isHovered ? 0.12 : 0;
      const nextEm = THREE.MathUtils.lerp(sMat.emissiveIntensity, targetEmissive, lerpRate);
      if (Math.abs(nextEm - targetEmissive) > 0.004) stillAnimating = true;
      sMat.emissive.setHex(
        targetEmissive > 0 || nextEm > 0.01 ? (isLight ? 0xc2410c : 0xea7c00) : 0x000000,
      );
      sMat.emissiveIntensity = Math.abs(nextEm - targetEmissive) <= 0.004 ? targetEmissive : nextEm;

      const targetSeam = isSelected ? selectSeam : isHovered ? hoverSeam : baseSeam;
      const nextSeam = THREE.MathUtils.lerp(seamMat.emissiveIntensity, targetSeam, lerpRate);
      if (Math.abs(nextSeam - targetSeam) > 0.006) stillAnimating = true;
      seamMat.emissiveIntensity = Math.abs(nextSeam - targetSeam) <= 0.006 ? targetSeam : nextSeam;
    });

    // Imperatively project active/hovered stratum label into crisp screen-space HTML
    const anchorEl = calloutAnchorRef.current;
    if (anchorEl) {
      if (calloutStratum) {
        const w = stageSizeRef.current.width;
        const h = stageSizeRef.current.height;
        if (w > 0 && h > 0) {
          projVecRef.current.set(calloutStratum.radius + 1.15, calloutStratum.centerY + 0.08, 0.12);
          projVecRef.current.project(camera);
          const rawX = (projVecRef.current.x * 0.5 + 0.5) * w;
          const rawY = (-projVecRef.current.y * 0.5 + 0.5) * h;
          const clampedX = THREE.MathUtils.clamp(rawX, 92, Math.max(92, w - 92));
          const clampedY = THREE.MathUtils.clamp(rawY, 26, Math.max(26, h - 52));
          anchorEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%)`;
          anchorEl.style.opacity = "1";
        }
      } else {
        anchorEl.style.opacity = "0";
      }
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
      <fog attach="fog" args={[isLight ? "#ece5d8" : "#050507", isLight ? 12.5 : 11.5, 24]} />

      <hemisphereLight
        args={[
          isLight ? "#fffdf9" : "#d8dee9",
          isLight ? "#c6b7a2" : "#09090d",
          isLight ? 1.25 : 0.45,
        ]}
      />
      <ambientLight intensity={isLight ? 0.52 : 0.5} color={isLight ? "#faf5ec" : "#f2efec"} />
      <directionalLight
        position={[4.8, 7.8, 5.4]}
        intensity={isLight ? 2.55 : 2.65}
        color={isLight ? "#fff6ea" : "#fff2e2"}
      />
      <directionalLight
        position={[-4.8, 6.2, -5.6]}
        intensity={isLight ? 1.9 : 2.35}
        color={isLight ? "#d6e0ec" : "#e6ecf5"}
      />
      <pointLight
        position={[0, -0.3, 2.3]}
        intensity={isLight ? 0.55 : 1.2}
        distance={8.0}
        decay={2}
        color={isLight ? "#c2410c" : "#ea7c00"}
      />
      <pointLight
        position={[0, observatory.apexY + 0.45, 0.2]}
        intensity={isLight ? 0.48 : 0.95}
        distance={6.0}
        decay={2}
        color={isLight ? "#d97706" : "#ff981a"}
      />

      <MonumentCameraRig
        reducedMotion={reducedMotion}
        resetSignal={resetSignal}
        activeCenterY={activeStratum?.centerY ?? null}
        manualYaw={manualYaw}
        zoomLevel={zoomLevel}
        orbitDeltaRef={orbitDeltaRef}
      />

      <group position={[0, 0.04, 0]}>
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

        <instancedMesh
          ref={azimuthPinsRef}
          args={[
            observatory.azimuthPinGeo,
            materials.azimuthPinMat,
            observatory.azimuthPinMatrices.length,
          ]}
        />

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
  resetSignal,
  strata,
  totalEventCount,
  activeYearIndex,
  hoveredYearIndex,
  manualYaw,
  zoomLevel,
  onZoomChange,
  onResetView,
  onSelectYear,
  onHoverYear,
  onContextLost,
  onRenderError,
  onMetricsSample,
}: MonumentSceneProps) {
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
  const calloutAnchorRef = useRef<HTMLDivElement | null>(null);
  const stageSizeRef = useRef({ width: 0, height: 0 });
  const invalidateRef = useRef<(() => void) | null>(null);
  const orbitDeltaRef = useRef({ yaw: 0, pitch: 0 });
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const contextHandlerRef = useRef<((e: Event) => void) | null>(null);
  const [initialized, setInitialized] = useState(false);

  const calloutSummary =
    (hoveredYearIndex !== null ? strata[hoveredYearIndex] : null) ??
    (activeYearIndex !== null ? strata[activeYearIndex] : null);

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

  const gestures = useCanvasGestures({
    containerRef,
    zoomRange: [0.72, activeYearIndex === null ? 1.38 : 1.45],
    zoomStep: 0.12,
    onYawChange: (dyaw) => {
      orbitDeltaRef.current.yaw = THREE.MathUtils.clamp(
        orbitDeltaRef.current.yaw + dyaw,
        -1.6,
        1.6,
      );
    },
    onPitchChange: (dpitch) => {
      orbitDeltaRef.current.pitch = THREE.MathUtils.clamp(
        orbitDeltaRef.current.pitch + dpitch,
        -0.4,
        0.3,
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
      tabIndex={0}
      role="region"
      aria-label="Interactive academic-year Monument. Drag to orbit, pinch or use plus and minus keys to zoom, use arrow keys to rotate, or double-click to reset."
      className="stage-interactive-shell"
      data-hovering={hoveredYearIndex !== null ? "true" : "false"}
      {...gestures.handlers}
    >
      <div ref={canvasAreaRef} className="stage-canvas-area">
        <Canvas
          dpr={dpr}
          frameloop={initialized ? "demand" : "always"}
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
            toneMappingExposure: 1.14,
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
            theme={theme}
            reducedMotion={reducedMotion}
            resetSignal={resetSignal}
            orbitDeltaRef={orbitDeltaRef}
            calloutAnchorRef={calloutAnchorRef}
            stageSizeRef={stageSizeRef}
            onSelectYear={onSelectYear}
            onHoverYear={onHoverYear}
            onMetricsSample={onMetricsSample}
            onInitialized={() => setInitialized(true)}
            initStartMs={initStartMs}
            invalidateRef={invalidateRef}
          />
        </Canvas>

        <div
          ref={calloutAnchorRef}
          aria-hidden="true"
          className="stage-html-label"
          style={{ opacity: calloutSummary ? 1 : 0 }}
        >
          {calloutSummary ? (
            <>
              <span className="stage-html-label-year">{calloutSummary.shortLabel}</span>
              <span className="stage-html-label-count">
                {String(calloutSummary.eventCount).padStart(2, "0")}{" "}
                {calloutSummary.eventCount === 1 ? "session" : "sessions"}
              </span>
            </>
          ) : null}
        </div>
      </div>

      <p className="stage-gesture-hint" aria-hidden="true">
        Drag to orbit · Pinch to zoom · Tap a year
      </p>
    </div>
  );
}
