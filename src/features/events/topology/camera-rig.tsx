"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { TopologyClusterSpec } from "@/features/events/topology/geometry-topology";
import type { ResolvedRenderMode } from "@/lib/experience-capabilities";

export interface TopologyCameraRigProps {
  mode: Exclude<ResolvedRenderMode, "standard">;
  paused: boolean;
  reducedMotion: boolean;
  resetSignal: number;
  clusters: readonly TopologyClusterSpec[];
  activeTrackIndex: number | null;
  activeEvent?: THREE.Vector3;
  manualYaw: number;
  zoomLevel: number;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
}

const DEFAULT_POS = new THREE.Vector3(0.0, 5.55, 6.45);
const DEFAULT_TARGET = new THREE.Vector3(0.0, -0.05, 0.12);
const UP_AXIS = new THREE.Vector3(0, 1, 0);

export function TopologyCameraRig({
  mode,
  paused,
  reducedMotion,
  resetSignal,
  clusters,
  activeTrackIndex,
  activeEvent,
  manualYaw,
  zoomLevel,
  pointerRef,
  orbitDeltaRef,
}: TopologyCameraRigProps) {
  const { camera, size } = useThree();
  const currentPos = useRef(DEFAULT_POS.clone());
  const currentTarget = useRef(DEFAULT_TARGET.clone());
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const tempOffset = useRef(new THREE.Vector3());
  const driftPhase = useRef(0);
  const prevReset = useRef(resetSignal);

  const sectorPositions = useMemo(
    () =>
      clusters.map((cluster) => ({
        cam: new THREE.Vector3(...cluster.focusCamPos),
        target: new THREE.Vector3(...cluster.focusTarget),
      })),
    [clusters],
  );

  useEffect(() => {
    if (prevReset.current === resetSignal) return;
    prevReset.current = resetSignal;
    orbitDeltaRef.current.yaw = 0;
    orbitDeltaRef.current.pitch = 0;
    driftPhase.current = 0;
  }, [orbitDeltaRef, resetSignal]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const motionEnabled = !paused && !reducedMotion;
    if (motionEnabled) {
      driftPhase.current += dt * 0.2;
    }

    const activeCluster =
      activeTrackIndex !== null ? (sectorPositions[activeTrackIndex] ?? null) : null;
    const isNarrow = mode === "compact" || size.width < 640;
    const baseZoomScale = isNarrow ? 1.3 : 1;
    const aspectScale = Math.max(1, 1.18 / (size.width / Math.max(size.height, 1)));
    const zoomScale =
      (baseZoomScale * aspectScale) /
      THREE.MathUtils.clamp(zoomLevel, 0.7, activeCluster ? 1.36 : 1.15);

    if (activeCluster) {
      desiredPos.current.copy(activeCluster.cam);
      desiredTarget.current.copy(activeCluster.target);
      if (activeEvent) desiredTarget.current.lerp(activeEvent, 0.4);
    } else {
      desiredPos.current.copy(DEFAULT_POS);
      desiredTarget.current.copy(DEFAULT_TARGET);
    }

    // Apply explicit rotate/zoom, pointer drag orbit, and subtle breathing sway
    const swayYaw = motionEnabled ? Math.sin(driftPhase.current) * 0.06 : 0;
    const pointerYaw = motionEnabled ? pointerRef.current.x * 0.08 : 0;
    const pointerPitch = motionEnabled ? pointerRef.current.y * 0.04 : 0;

    const totalYaw = orbitDeltaRef.current.yaw + manualYaw + swayYaw + pointerYaw;
    tempOffset.current
      .copy(desiredPos.current)
      .sub(desiredTarget.current)
      .multiplyScalar(zoomScale * (activeCluster ? 1.36 : 1));
    tempOffset.current.applyAxisAngle(UP_AXIS, totalYaw);
    tempOffset.current.y = THREE.MathUtils.clamp(
      tempOffset.current.y + (orbitDeltaRef.current.pitch - pointerPitch) * 2.1,
      1.5,
      11.2,
    );

    // Keep the selected event and neighbouring clusters in view at the default zoom.
    if (activeCluster) desiredTarget.current.lerp(DEFAULT_TARGET, 0.38);
    desiredPos.current.copy(desiredTarget.current).add(tempOffset.current);

    const alpha = paused || reducedMotion ? 1 : 1 - Math.exp(-5.0 * dt);
    currentPos.current.lerp(desiredPos.current, alpha);
    currentTarget.current.lerp(desiredTarget.current, alpha);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentTarget.current);
  });

  return null;
}
