"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { PylonPlacementSpec } from "@/features/events/sanctum/geometry-corridor";
import type { ResolvedRenderMode } from "@/lib/experience-capabilities";

export interface SanctumCameraRigProps {
  mode: Exclude<ResolvedRenderMode, "standard">;
  corridorDepth: number;
  manualYaw: number;
  zoomLevel: number;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  pylons: readonly PylonPlacementSpec[];
  activeYearIndex: number | null;
  paused: boolean;
  resetSignal: number;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Deliberate corridor camera rig controlled exclusively by explicit waypoints,
 * corridor depth controls, pointer drag, and rotate/zoom actions.
 * Passive page scroll never mutates corridor depth or zoom.
 */
export function SanctumCameraRig({
  mode,
  corridorDepth,
  manualYaw,
  zoomLevel,
  pointerRef,
  orbitDeltaRef,
  pylons,
  activeYearIndex,
  paused,
  resetSignal,
}: SanctumCameraRigProps) {
  const { camera } = useThree();
  const compact = mode === "compact";

  const { eyeCurve, lookCurve } = useMemo(() => {
    if (compact) {
      return {
        eyeCurve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.56, 16.4),
          new THREE.Vector3(0, 0.5, 9.6),
          new THREE.Vector3(-0.35, 0.46, 2.5),
          new THREE.Vector3(0.35, 0.44, -4.5),
          new THREE.Vector3(0, 0.46, -10.5),
        ]),
        lookCurve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, -0.52, -18.5),
          new THREE.Vector3(0, -0.5, -18.5),
          new THREE.Vector3(0, -0.45, -18.5),
          new THREE.Vector3(0, -0.42, -18.5),
          new THREE.Vector3(0, -0.52, -18.5),
        ]),
      };
    }

    return {
      eyeCurve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.38, 16.0),
        new THREE.Vector3(0.35, 0.4, 10.0),
        new THREE.Vector3(-0.85, 0.5, 3.2),
        new THREE.Vector3(0.85, 0.52, -3.8),
        new THREE.Vector3(0.0, 0.54, -9.6),
      ]),
      lookCurve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.54, -18.5),
        new THREE.Vector3(-0.18, -0.5, -18.5),
        new THREE.Vector3(0.24, -0.46, -18.5),
        new THREE.Vector3(-0.2, -0.44, -18.5),
        new THREE.Vector3(0, -0.48, -18.5),
      ]),
    };
  }, [compact]);

  const smoothDepthRef = useRef(0);
  const currentEye = useRef(new THREE.Vector3(0, 0.2, 16.2));
  const currentLook = useRef(new THREE.Vector3(0, 0.25, -18.5));
  const desiredEye = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());
  const viewOffset = useRef(new THREE.Vector3());
  const prevReset = useRef(resetSignal);

  useEffect(() => {
    if (prevReset.current === resetSignal) return;
    prevReset.current = resetSignal;
    const startEye = eyeCurve.getPoint(0);
    const startLook = lookCurve.getPoint(0);
    orbitDeltaRef.current.yaw = 0;
    orbitDeltaRef.current.pitch = 0;
    camera.position.copy(startEye);
    camera.lookAt(startLook);
    currentEye.current.copy(startEye);
    currentLook.current.copy(startLook);
    smoothDepthRef.current = 0;
  }, [camera, eyeCurve, lookCurve, orbitDeltaRef, resetSignal]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const depthTarget = THREE.MathUtils.clamp(corridorDepth, 0, 1);
    smoothDepthRef.current = paused
      ? depthTarget
      : THREE.MathUtils.lerp(smoothDepthRef.current, depthTarget, 1 - Math.exp(-dt * 7));

    const activePylon = activeYearIndex !== null ? pylons[activeYearIndex] : undefined;

    if (activePylon) {
      desiredEye.current.set(...activePylon.focusCameraPos);
      desiredLook.current.set(...activePylon.focusLookAt);
      if (!paused) {
        desiredEye.current.x += pointerRef.current.x * 0.16;
        desiredEye.current.y += pointerRef.current.y * 0.1;
      }
    } else {
      eyeCurve.getPoint(smoothDepthRef.current, desiredEye.current);
      lookCurve.getPoint(smoothDepthRef.current, desiredLook.current);
      if (!paused) {
        desiredEye.current.x += pointerRef.current.x * (compact ? 0.16 : 0.42);
        desiredEye.current.y += pointerRef.current.y * (compact ? 0.1 : 0.22);
      }
    }

    const yawTotal = manualYaw + orbitDeltaRef.current.yaw;
    const zoomScale = (activePylon ? 1.18 : 1) / THREE.MathUtils.clamp(zoomLevel, 0.7, 1.27);
    viewOffset.current.copy(desiredEye.current).sub(desiredLook.current).multiplyScalar(zoomScale);
    if (Math.abs(yawTotal) > 0.0001) {
      viewOffset.current.applyAxisAngle(UP_AXIS, yawTotal * 0.42);
    }
    desiredEye.current.copy(desiredLook.current).add(viewOffset.current);
    desiredLook.current.y += orbitDeltaRef.current.pitch * 1.4;

    const damping = paused ? 1 : 1 - Math.exp(-dt * (activePylon ? 4.8 : 5.6));
    currentEye.current.lerp(desiredEye.current, damping);
    currentLook.current.lerp(desiredLook.current, damping);

    camera.position.copy(currentEye.current);
    camera.lookAt(currentLook.current);
  });

  return null;
}
