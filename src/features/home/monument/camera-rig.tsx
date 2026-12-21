"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface MonumentCameraRigProps {
  reducedMotion: boolean;
  resetSignal: number;
  activeCenterY: number | null;
  manualYaw: number;
  zoomLevel: number;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  onSettled?: () => void;
}

export const MONUMENT_CAMERA_FOV = 34;
export const MONUMENT_DESKTOP_RADIUS = 10.35;
export const MONUMENT_COMPACT_RADIUS = 10.75;
export const MONUMENT_DEFAULT_AZIMUTH = 0.68;
export const MONUMENT_DEFAULT_POLAR = 1.24;
export const MONUMENT_OVERVIEW_LOOK_Y = 0.04;

export function computeMonumentOrbitPose({
  viewportWidth,
  viewportHeight,
  activeCenterY = null,
  zoomLevel = 1,
  azimuth = MONUMENT_DEFAULT_AZIMUTH,
  polar = MONUMENT_DEFAULT_POLAR,
}: {
  viewportWidth: number;
  viewportHeight: number;
  activeCenterY?: number | null;
  zoomLevel?: number;
  azimuth?: number;
  polar?: number;
}): { position: [number, number, number]; target: [number, number, number] } {
  const isCompactViewport = viewportWidth < 640;
  const baseRadius = isCompactViewport ? MONUMENT_COMPACT_RADIUS : MONUMENT_DESKTOP_RADIUS;
  const aspect = viewportWidth / Math.max(viewportHeight, 1);
  const aspectScale = Math.max(1, 0.96 / aspect);
  const radius =
    (baseRadius * aspectScale) /
    THREE.MathUtils.clamp(zoomLevel, 0.72, activeCenterY === null ? 1.38 : 1.45);
  const clampedPolar = THREE.MathUtils.clamp(polar, 0.84, 1.5);
  const focusY = activeCenterY !== null ? activeCenterY * 0.34 + 0.04 : MONUMENT_OVERVIEW_LOOK_Y;
  const sinPhi = Math.sin(clampedPolar);
  return {
    position: [
      Math.sin(azimuth) * sinPhi * radius,
      Math.cos(clampedPolar) * radius + focusY * 0.48,
      Math.cos(azimuth) * sinPhi * radius,
    ],
    target: [0, focusY, 0],
  };
}

export const MONUMENT_INITIAL_CAMERA = computeMonumentOrbitPose({
  viewportWidth: 1440,
  viewportHeight: 900,
}).position;

/**
 * Direct-manipulation architectural camera controller:
 * - Tighter occupancy across desktop, tablet, and 360px mobile viewports
 * - Zero continuous idle autoplay; damps smoothly to rest under frameloop="demand"
 * - Vertical tracking when an academic year stratum is selected
 * - Deterministic reset on double-click or keyboard 0/R
 */
export function MonumentCameraRig({
  reducedMotion,
  resetSignal,
  activeCenterY,
  manualYaw,
  zoomLevel,
  orbitDeltaRef,
  onSettled,
}: MonumentCameraRigProps) {
  const { camera, size, invalidate } = useThree();
  const targetLook = useRef(new THREE.Vector3(0, MONUMENT_OVERVIEW_LOOK_Y, 0));
  const currentPos = useRef(new THREE.Vector3(...MONUMENT_INITIAL_CAMERA));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());
  const prevReset = useRef(resetSignal);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (prevReset.current === resetSignal) return;
    prevReset.current = resetSignal;
    orbitDeltaRef.current.yaw = 0;
    orbitDeltaRef.current.pitch = 0;
    invalidate();
  }, [invalidate, orbitDeltaRef, resetSignal]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const pose = computeMonumentOrbitPose({
      viewportWidth: size.width,
      viewportHeight: size.height,
      activeCenterY,
      zoomLevel,
      azimuth: MONUMENT_DEFAULT_AZIMUTH + orbitDeltaRef.current.yaw + manualYaw,
      polar: MONUMENT_DEFAULT_POLAR + orbitDeltaRef.current.pitch,
    });

    desiredLook.current.set(...pose.target);
    desiredPos.current.set(...pose.position);

    const alpha = !mountedRef.current || reducedMotion ? 1 : 1 - Math.exp(-8.5 * dt);
    mountedRef.current = true;
    currentPos.current.lerp(desiredPos.current, alpha);
    targetLook.current.lerp(desiredLook.current, alpha);

    camera.position.copy(currentPos.current);
    camera.lookAt(targetLook.current);

    const posErr = currentPos.current.distanceTo(desiredPos.current);
    const lookErr = targetLook.current.distanceTo(desiredLook.current);
    if (posErr > 0.0025 || lookErr > 0.0025) {
      invalidate();
    } else {
      currentPos.current.copy(desiredPos.current);
      targetLook.current.copy(desiredLook.current);
      camera.position.copy(currentPos.current);
      camera.lookAt(targetLook.current);
      onSettled?.();
    }
  });

  return null;
}
