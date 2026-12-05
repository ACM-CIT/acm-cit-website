"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface MonumentCameraRigProps {
  paused: boolean;
  reducedMotion: boolean;
  resetSignal: number;
  activeCenterY: number | null;
  manualYaw: number;
  zoomLevel: number;
  pointerNdcRef: MutableRefObject<{ x: number; y: number }>;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
}

export const MONUMENT_CAMERA_FOV = 34;
export const MONUMENT_DESKTOP_RADIUS = 10.65;
export const MONUMENT_COMPACT_RADIUS = 11.45;
export const MONUMENT_DEFAULT_AZIMUTH = 0.68;
export const MONUMENT_DEFAULT_POLAR = 1.23;
export const MONUMENT_OVERVIEW_LOOK_Y = -0.1;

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
  const aspectScale = Math.max(1, 0.92 / (viewportWidth / Math.max(viewportHeight, 1)));
  const radius =
    (baseRadius * aspectScale) /
    THREE.MathUtils.clamp(zoomLevel, 0.7, activeCenterY === null ? 1.15 : 1.33);
  const clampedPolar = THREE.MathUtils.clamp(polar, 0.86, 1.52);
  const focusY = activeCenterY !== null ? activeCenterY * 0.36 + 0.04 : MONUMENT_OVERVIEW_LOOK_Y;
  const sinPhi = Math.sin(clampedPolar);
  return {
    position: [
      Math.sin(azimuth) * sinPhi * radius,
      Math.cos(clampedPolar) * radius + focusY * 0.5,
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
 * Framed architectural camera controller supporting:
 * - responsive distance so the entire stepped pedestal, spire, and gimbals stay inside frame
 * - subtle pointer parallax, deliberate pointer drag-to-orbit, and explicit keyboard rotate/zoom
 * - vertical center tracking when the visitor selects a specific academic year band
 * - deterministic snap-back on Reset view
 */
export function MonumentCameraRig({
  paused,
  reducedMotion,
  resetSignal,
  activeCenterY,
  manualYaw,
  zoomLevel,
  pointerNdcRef,
  orbitDeltaRef,
}: MonumentCameraRigProps) {
  const { camera, size } = useThree();
  const targetLook = useRef(new THREE.Vector3(0, MONUMENT_OVERVIEW_LOOK_Y, 0));
  const currentPos = useRef(new THREE.Vector3(...MONUMENT_INITIAL_CAMERA));
  const desiredPos = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());
  const clockAngle = useRef(0);
  const prevReset = useRef(resetSignal);

  useEffect(() => {
    if (prevReset.current === resetSignal) return;
    prevReset.current = resetSignal;
    orbitDeltaRef.current.yaw = 0;
    orbitDeltaRef.current.pitch = 0;
    clockAngle.current = 0;
  }, [orbitDeltaRef, resetSignal]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const motionEnabled = !paused && !reducedMotion;
    if (motionEnabled) {
      clockAngle.current += dt * 0.085;
    }

    const pointerX = motionEnabled ? pointerNdcRef.current.x * 0.09 : 0;
    const pointerY = motionEnabled ? pointerNdcRef.current.y * 0.05 : 0;

    const pose = computeMonumentOrbitPose({
      viewportWidth: size.width,
      viewportHeight: size.height,
      activeCenterY,
      zoomLevel,
      azimuth:
        MONUMENT_DEFAULT_AZIMUTH +
        clockAngle.current * 0.32 +
        orbitDeltaRef.current.yaw +
        manualYaw +
        pointerX,
      polar: MONUMENT_DEFAULT_POLAR + orbitDeltaRef.current.pitch - pointerY,
    });

    desiredLook.current.set(...pose.target);
    desiredPos.current.set(...pose.position);

    const alpha = paused || reducedMotion ? 1 : 1 - Math.exp(-5.5 * dt);
    currentPos.current.lerp(desiredPos.current, alpha);
    targetLook.current.lerp(desiredLook.current, alpha);

    camera.position.copy(currentPos.current);
    camera.lookAt(targetLook.current);
  });

  return null;
}
