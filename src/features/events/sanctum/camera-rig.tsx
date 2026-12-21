"use client";

import { useFrame, useThree } from "@react-three/fiber";
import type { MutableRefObject } from "react";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { PylonPlacementSpec } from "@/features/events/sanctum/geometry-corridor";
import type { ResolvedRenderMode } from "@/lib/experience-capabilities";

export interface SanctumCameraRigProps {
  mode: Exclude<ResolvedRenderMode, "fallback">;
  reducedMotion: boolean;
  corridorDepth: number;
  zoomLevel: number;
  orbitDeltaRef: MutableRefObject<{ yaw: number; pitch: number }>;
  pylons: readonly PylonPlacementSpec[];
  activeYearIndex: number | null;
  resetSignal: number;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Spatial Sanctum corridor camera rig driven directly by horizontal drag/swipe scrub,
 * pinch/focused-wheel zoom, exhibit tap/waypoint focus, and keyboard navigation.
 * Damps smoothly to rest under frameloop="demand" so passive scrolling never traps input.
 */
export function SanctumCameraRig({
  mode,
  reducedMotion,
  corridorDepth,
  zoomLevel,
  orbitDeltaRef,
  pylons,
  activeYearIndex,
  resetSignal,
}: SanctumCameraRigProps) {
  const { camera, size, invalidate } = useThree();
  const compact = mode === "compact";

  const { eyeCurve, lookCurve } = useMemo(() => {
    if (compact) {
      return {
        eyeCurve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.42, 13.8),
          new THREE.Vector3(0, 0.38, 7.6),
          new THREE.Vector3(-0.3, 0.36, 1.2),
          new THREE.Vector3(0.3, 0.36, -5.2),
          new THREE.Vector3(0, 0.4, -10.8),
        ]),
        lookCurve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, -0.35, -18.5),
          new THREE.Vector3(0, -0.34, -18.5),
          new THREE.Vector3(0, -0.32, -18.5),
          new THREE.Vector3(0, -0.32, -18.5),
          new THREE.Vector3(0, -0.36, -18.5),
        ]),
      };
    }

    return {
      eyeCurve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.34, 14.2),
        new THREE.Vector3(0.32, 0.36, 8.6),
        new THREE.Vector3(-0.72, 0.42, 2.2),
        new THREE.Vector3(0.72, 0.44, -4.4),
        new THREE.Vector3(0.0, 0.46, -10.2),
      ]),
      lookCurve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.36, -18.5),
        new THREE.Vector3(-0.14, -0.34, -18.5),
        new THREE.Vector3(0.18, -0.32, -18.5),
        new THREE.Vector3(-0.16, -0.32, -18.5),
        new THREE.Vector3(0, -0.34, -18.5),
      ]),
    };
  }, [compact]);

  const smoothDepthRef = useRef(0);
  const currentEye = useRef(new THREE.Vector3(0, 0.34, 14.2));
  const currentLook = useRef(new THREE.Vector3(0, -0.36, -18.5));
  const desiredEye = useRef(new THREE.Vector3());
  const desiredLook = useRef(new THREE.Vector3());
  const viewOffset = useRef(new THREE.Vector3());
  const prevReset = useRef(resetSignal);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (prevReset.current === resetSignal) return;
    prevReset.current = resetSignal;
    orbitDeltaRef.current.yaw = 0;
    orbitDeltaRef.current.pitch = 0;
    smoothDepthRef.current = 0;
    invalidate();
  }, [invalidate, orbitDeltaRef, resetSignal]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const depthTarget = THREE.MathUtils.clamp(corridorDepth, 0, 1);
    const depthAlpha = !mountedRef.current || reducedMotion ? 1 : 1 - Math.exp(-dt * 8.5);
    smoothDepthRef.current = THREE.MathUtils.lerp(smoothDepthRef.current, depthTarget, depthAlpha);

    const activePylon = activeYearIndex !== null ? pylons[activeYearIndex] : undefined;
    if (activePylon) {
      desiredEye.current.set(...activePylon.focusCameraPos);
      desiredLook.current.set(...activePylon.focusLookAt);
    } else {
      eyeCurve.getPoint(smoothDepthRef.current, desiredEye.current);
      lookCurve.getPoint(smoothDepthRef.current, desiredLook.current);
    }

    const aspect = size.width / Math.max(size.height, 1);
    const aspectScale = activePylon
      ? Math.max(1, Math.min(1.62, 1.32 / aspect))
      : Math.max(1, Math.min(1.36, 1.32 / aspect));
    const zoomScale = aspectScale / THREE.MathUtils.clamp(zoomLevel, 0.72, 1.38);

    viewOffset.current.copy(desiredEye.current).sub(desiredLook.current).multiplyScalar(zoomScale);
    const yawTotal = orbitDeltaRef.current.yaw;
    if (Math.abs(yawTotal) > 0.0001) {
      viewOffset.current.applyAxisAngle(UP_AXIS, yawTotal * 0.42);
    }
    desiredEye.current.copy(desiredLook.current).add(viewOffset.current);
    desiredLook.current.y += orbitDeltaRef.current.pitch * 1.1;

    const damping =
      !mountedRef.current || reducedMotion ? 1 : 1 - Math.exp(-dt * (activePylon ? 6.5 : 7.5));
    mountedRef.current = true;
    currentEye.current.lerp(desiredEye.current, damping);
    currentLook.current.lerp(desiredLook.current, damping);

    camera.position.copy(currentEye.current);
    camera.lookAt(currentLook.current);

    if (
      Math.abs(smoothDepthRef.current - depthTarget) > 0.0015 ||
      currentEye.current.distanceTo(desiredEye.current) > 0.004 ||
      currentLook.current.distanceTo(desiredLook.current) > 0.004
    ) {
      invalidate();
    } else {
      smoothDepthRef.current = depthTarget;
      currentEye.current.copy(desiredEye.current);
      currentLook.current.copy(desiredLook.current);
      camera.position.copy(currentEye.current);
      camera.lookAt(currentLook.current);
    }
  });

  return null;
}
