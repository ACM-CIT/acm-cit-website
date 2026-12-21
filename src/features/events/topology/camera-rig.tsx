"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { TopologyClusterSpec } from "@/features/events/topology/geometry-topology";
import type { ResolvedRenderMode } from "@/lib/experience-capabilities";

export interface TopologyCameraRigProps {
  mode: Exclude<ResolvedRenderMode, "fallback">;
  reducedMotion: boolean;
  resetSignal: number;
  clusters: readonly TopologyClusterSpec[];
  activeTrackIndex: number | null;
  activeEvent?: THREE.Vector3;
  zoomLevel: number;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
}

const DEFAULT_POS = new THREE.Vector3(0.0, 5.75, 6.35);
const DEFAULT_TARGET = new THREE.Vector3(0.0, -0.05, 0.1);
const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Direct-manipulation Topology camera rig:
 * - Tighter occupancy now that miniature 3D sprites are replaced by crisp projected HTML pins
 * - Smooth damped transitions settling to idle under frameloop="demand"
 * - Gentle focus zoom keeping neighboring clusters visible in context
 */
export function TopologyCameraRig({
  mode,
  reducedMotion,
  resetSignal,
  clusters,
  activeTrackIndex,
  activeEvent,
  zoomLevel,
  orbitDeltaRef,
}: TopologyCameraRigProps) {
  const { camera, size, invalidate } = useThree();
  const currentPos = useRef(DEFAULT_POS.clone());
  const currentTarget = useRef(DEFAULT_TARGET.clone());
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const tempOffset = useRef(new THREE.Vector3());
  const prevReset = useRef(resetSignal);
  const mountedRef = useRef(false);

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
    invalidate();
  }, [invalidate, orbitDeltaRef, resetSignal]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const activeCluster =
      activeTrackIndex !== null ? (sectorPositions[activeTrackIndex] ?? null) : null;
    const isNarrow = mode === "compact" || size.width < 640;
    const aspect = size.width / Math.max(size.height, 1);
    const baseZoomScale = isNarrow ? 1.18 : 1;
    const aspectScale = Math.max(1, 1.2 / aspect);
    const zoomScale =
      (baseZoomScale * aspectScale) /
      THREE.MathUtils.clamp(zoomLevel, 0.72, activeCluster ? 1.45 : 1.35);

    if (activeCluster) {
      desiredPos.current.copy(activeCluster.cam);
      desiredTarget.current.copy(activeCluster.target);
      if (activeEvent) desiredTarget.current.lerp(activeEvent, 0.36);
    } else {
      desiredPos.current.copy(DEFAULT_POS);
      desiredTarget.current.copy(DEFAULT_TARGET);
    }

    const totalYaw = orbitDeltaRef.current.yaw;
    tempOffset.current
      .copy(desiredPos.current)
      .sub(desiredTarget.current)
      .multiplyScalar(zoomScale * (activeCluster ? 1.48 : 1));
    tempOffset.current.applyAxisAngle(UP_AXIS, totalYaw);
    tempOffset.current.y = THREE.MathUtils.clamp(
      tempOffset.current.y + orbitDeltaRef.current.pitch * 2.2,
      1.6,
      11.5,
    );

    if (activeCluster) desiredTarget.current.lerp(DEFAULT_TARGET, 0.55);
    desiredPos.current.copy(desiredTarget.current).add(tempOffset.current);

    const alpha = !mountedRef.current || reducedMotion ? 1 : 1 - Math.exp(-8.0 * dt);
    mountedRef.current = true;
    currentPos.current.lerp(desiredPos.current, alpha);
    currentTarget.current.lerp(desiredTarget.current, alpha);

    camera.position.copy(currentPos.current);
    camera.lookAt(currentTarget.current);

    if (
      currentPos.current.distanceTo(desiredPos.current) > 0.0025 ||
      currentTarget.current.distanceTo(desiredTarget.current) > 0.0025
    ) {
      invalidate();
    } else {
      currentPos.current.copy(desiredPos.current);
      currentTarget.current.copy(desiredTarget.current);
      camera.position.copy(currentPos.current);
      camera.lookAt(currentTarget.current);
    }
  });

  return null;
}
