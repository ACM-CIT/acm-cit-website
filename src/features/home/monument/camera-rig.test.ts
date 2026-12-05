import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { computeMonumentOrbitPose, MONUMENT_CAMERA_FOV } from "@/features/home/monument/camera-rig";
import { buildMonumentObservatory } from "@/features/home/monument/geometry-observatory";
import type { MonumentStratumSummary } from "@/features/home/types";

const SAMPLE_STRATA: MonumentStratumSummary[] = [
  { academicYear: "2019-2020", shortLabel: "2019-20", eventCount: 5, eventSlugs: [] },
  { academicYear: "2020-2021", shortLabel: "2020-21", eventCount: 4, eventSlugs: [] },
  { academicYear: "2021-2022", shortLabel: "2021-22", eventCount: 2, eventSlugs: [] },
  { academicYear: "2022-2023", shortLabel: "2022-23", eventCount: 2, eventSlugs: [] },
  { academicYear: "2023-2024", shortLabel: "2023-24", eventCount: 2, eventSlugs: [] },
  { academicYear: "2024-2025", shortLabel: "2024-25", eventCount: 4, eventSlugs: [] },
  { academicYear: "2025-2026", shortLabel: "2025-26", eventCount: 3, eventSlugs: [] },
];

function measureProjectedBounds(viewportWidth: number, viewportHeight: number, azimuthDelta = 0) {
  const observatory = buildMonumentObservatory(SAMPLE_STRATA, 25);
  try {
    const aspect = viewportWidth / viewportHeight;
    const camera = new THREE.PerspectiveCamera(MONUMENT_CAMERA_FOV, aspect, 0.1, 45);
    const pose = computeMonumentOrbitPose({
      viewportWidth,
      viewportHeight,
      azimuth: 0.68 + azimuthDelta,
    });
    camera.position.set(...pose.position);
    camera.lookAt(...pose.target);
    camera.updateMatrixWorld(true);

    const groupOffset = new THREE.Vector3(0, 0.04, 0);
    const checkGeometry = (
      geo: THREE.BufferGeometry,
      localPos: THREE.Vector3,
      rotation?: THREE.Euler,
    ) => {
      const posAttr = geo.getAttribute("position");
      const v = new THREE.Vector3();
      const quat = rotation ? new THREE.Quaternion().setFromEuler(rotation) : null;
      let maxAbsX = 0;
      let maxAbsY = 0;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let i = 0; i < posAttr.count; i += 1) {
        v.fromBufferAttribute(posAttr, i);
        if (quat) v.applyQuaternion(quat);
        v.add(localPos).add(groupOffset);
        v.project(camera);
        maxAbsX = Math.max(maxAbsX, Math.abs(v.x));
        maxAbsY = Math.max(maxAbsY, Math.abs(v.y));
        minZ = Math.min(minZ, v.z);
        maxZ = Math.max(maxZ, v.z);
      }
      return { maxAbsX, maxAbsY, minZ, maxZ };
    };

    const parts = [
      checkGeometry(observatory.plinthLowerGeo, new THREE.Vector3(0, -1.52, 0)),
      checkGeometry(observatory.plinthUpperGeo, new THREE.Vector3(0, -1.36, 0)),
      checkGeometry(
        observatory.crownSocketGeo,
        new THREE.Vector3(0, observatory.crownBaseY + 0.04, 0),
      ),
      checkGeometry(
        observatory.zenithPrismGeo,
        new THREE.Vector3(0, observatory.crownBaseY + 0.25, 0),
      ),
      checkGeometry(
        observatory.outerRingGeo,
        new THREE.Vector3(0, 0.28, 0),
        new THREE.Euler(0.42, 0.34, 0),
      ),
      checkGeometry(
        observatory.innerRingGeo,
        new THREE.Vector3(0, 0.28, 0),
        new THREE.Euler(-0.58, -0.42, 0.16),
      ),
    ];

    return {
      maxAbsX: Math.max(...parts.map((p) => p.maxAbsX)),
      maxAbsY: Math.max(...parts.map((p) => p.maxAbsY)),
      minZ: Math.min(...parts.map((p) => p.minZ)),
      maxZ: Math.max(...parts.map((p) => p.maxZ)),
    };
  } finally {
    observatory.dispose();
  }
}

describe("Monument default camera framing", () => {
  it("frames the entire stepped base, strata, zenith prism, and gimbal rings inside the viewport without clipping", () => {
    for (const [width, height] of [
      [720, 455], // desktop 1.58 stage
      [512, 384], // tablet 4:3 stage
      [320, 240], // mobile 4:3 stage
    ] as const) {
      for (const yaw of [0, 0.45, -0.45]) {
        const bounds = measureProjectedBounds(width, height, yaw);
        expect(bounds.maxAbsX, `${width}x${height} yaw=${yaw} X`).toBeLessThanOrEqual(0.84);
        expect(bounds.maxAbsY, `${width}x${height} yaw=${yaw} Y`).toBeLessThanOrEqual(0.84);
        expect(bounds.minZ).toBeGreaterThan(-1);
        expect(bounds.maxZ).toBeLessThan(1);
      }
    }
  });
});
