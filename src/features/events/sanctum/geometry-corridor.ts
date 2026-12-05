import * as THREE from "three";
import type { ChronicleYearChapter } from "@/features/events/event-taxonomy";
import type { ResolvedRenderMode } from "@/lib/experience-capabilities";

export interface SanctuaryBaySpec {
  z: number;
  width: number;
  height: number;
}

export interface PylonPlacementSpec {
  index: number;
  chapter: ChronicleYearChapter;
  position: [number, number, number];
  rotationY: number;
  side: "left" | "right";
  focusCameraPos: [number, number, number];
  focusLookAt: [number, number, number];
}

export interface SanctumWorldGeometries {
  ribGeometry: THREE.ExtrudeGeometry;
  ribEdgeGeometry: THREE.EdgesGeometry;
  gantryBeamGeometry: THREE.BoxGeometry;
  slitGeometry: THREE.BoxGeometry;
  plinthDaisGeometry: THREE.LatheGeometry;
  chronicleOuterRing: THREE.ExtrudeGeometry;
  chronicleInnerRing: THREE.ExtrudeGeometry;
  coreWaveguideGeometry: THREE.CylinderGeometry;
  coreFilamentGeometry: THREE.CylinderGeometry;
  pylonBodyGeometry: THREE.ExtrudeGeometry;
  pylonEdgeGeometry: THREE.EdgesGeometry;
  pylonSpineGeometry: THREE.BoxGeometry;
  pylonPlaqueGeometry: THREE.PlaneGeometry;
  pylonPhotoGeometry: THREE.PlaneGeometry;
  bays: readonly SanctuaryBaySpec[];
  pylons: readonly PylonPlacementSpec[];
  dispose: () => void;
}

function createArchRibShape(halfWidth: number, height: number, thickness: number): THREE.Shape {
  const s = new THREE.Shape();
  const baseOuterX = halfWidth + thickness;
  const baseInnerX = halfWidth;
  const topY = height;
  const shoulderY = height * 0.68;

  s.moveTo(-baseOuterX, -1.8);
  s.lineTo(-baseOuterX, shoulderY);
  s.lineTo(-halfWidth * 0.62, topY + thickness * 0.65);
  s.lineTo(halfWidth * 0.62, topY + thickness * 0.65);
  s.lineTo(baseOuterX, shoulderY);
  s.lineTo(baseOuterX, -1.8);
  s.lineTo(baseInnerX, -1.8);
  s.lineTo(baseInnerX, shoulderY - 0.35);
  s.lineTo(halfWidth * 0.56, topY - thickness * 0.32);
  s.lineTo(-halfWidth * 0.56, topY - thickness * 0.32);
  s.lineTo(-baseInnerX, shoulderY - 0.35);
  s.lineTo(-baseInnerX, -1.8);
  s.closePath();
  return s;
}

function createChronicleRingShape(outerR: number, innerR: number): THREE.Shape {
  const shape = new THREE.Shape();
  const seg = 48;
  for (let i = 0; i <= seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const hole = new THREE.Path();
  for (let i = 0; i <= seg; i += 1) {
    const a = -(i / seg) * Math.PI * 2;
    const x = Math.cos(a) * innerR;
    const y = Math.sin(a) * innerR;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  shape.holes.push(hole);
  return shape;
}

function createMonolithBladeShape(width: number, height: number): THREE.Shape {
  const hw = width * 0.5;
  const topChamfer = width * 0.14;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(-hw * 0.94, height - topChamfer);
  s.lineTo(-hw + topChamfer, height);
  s.lineTo(hw - topChamfer, height);
  s.lineTo(hw * 0.94, height - topChamfer);
  s.lineTo(hw, 0);
  s.closePath();
  return s;
}

export function buildSanctumWorldGeometries(
  chapters: readonly ChronicleYearChapter[],
  mode: Exclude<ResolvedRenderMode, "standard">,
): SanctumWorldGeometries {
  const compact = mode === "compact";
  const bayHalfW = compact ? 3.8 : 5.4;
  const bayH = compact ? 5.6 : 6.4;

  const ribShape = createArchRibShape(bayHalfW, bayH, 0.56);
  const ribGeometry = new THREE.ExtrudeGeometry(ribShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: compact ? 1 : 2,
    curveSegments: 8,
  });
  ribGeometry.translate(0, 0, -0.21);
  const ribEdgeGeometry = new THREE.EdgesGeometry(ribGeometry, 24);

  const gantryBeamGeometry = new THREE.BoxGeometry(bayHalfW * 1.4, 0.12, 0.18);
  const slitGeometry = new THREE.BoxGeometry(0.06, 2.2, 0.08);

  const daisPoints = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(2.65, 0),
    new THREE.Vector2(2.65, 0.14),
    new THREE.Vector2(2.15, 0.2),
    new THREE.Vector2(2.15, 0.34),
    new THREE.Vector2(1.42, 0.42),
    new THREE.Vector2(1.42, 0.54),
    new THREE.Vector2(0.01, 0.54),
  ];
  const plinthDaisGeometry = new THREE.LatheGeometry(daisPoints, compact ? 28 : 48);

  const chronicleOuterRing = new THREE.ExtrudeGeometry(createChronicleRingShape(2.15, 1.84), {
    depth: 0.18,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: compact ? 1 : 2,
  });
  chronicleOuterRing.translate(0, 0, -0.09);

  const chronicleInnerRing = new THREE.ExtrudeGeometry(createChronicleRingShape(1.52, 1.24), {
    depth: 0.14,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: compact ? 1 : 2,
  });
  chronicleInnerRing.translate(0, 0, -0.07);

  const coreWaveguideGeometry = new THREE.CylinderGeometry(0.32, 0.32, 3.6, compact ? 18 : 30);
  const coreFilamentGeometry = new THREE.CylinderGeometry(0.09, 0.09, 3.55, compact ? 14 : 22);

  const pylonW = compact ? 1.28 : 1.46;
  const pylonH = compact ? 2.5 : 2.75;
  const pylonBodyGeometry = new THREE.ExtrudeGeometry(createMonolithBladeShape(pylonW, pylonH), {
    depth: 0.28,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: compact ? 1 : 2,
  });
  pylonBodyGeometry.translate(0, 0, -0.14);
  const pylonEdgeGeometry = new THREE.EdgesGeometry(pylonBodyGeometry, 24);
  const pylonSpineGeometry = new THREE.BoxGeometry(0.055, pylonH - 0.35, 0.32);
  const pylonPlaqueGeometry = new THREE.PlaneGeometry(pylonW * 0.84, pylonW * 0.69);
  const pylonPhotoGeometry = new THREE.PlaneGeometry(pylonW * 0.82, pylonW * 0.55);

  const bayZs = [12.5, 8.2, 3.9, -0.4, -4.7, -9.0, -13.3];
  const bays: SanctuaryBaySpec[] = bayZs.map((z) => ({ z, width: bayHalfW, height: bayH }));

  const zPositions = [5.8, 2.0, -1.8, -5.6, -9.4, -13.2, -17.0];
  const pylons: PylonPlacementSpec[] = chapters.map((chapter, index) => {
    const isLeft = index % 2 === 0;
    const xBase = compact ? 1.85 : index >= 5 ? 2.4 : 2.55;
    const px = isLeft ? -xBase : xBase;
    const pz = zPositions[index] ?? -14 - index * 2;
    const rotY = isLeft ? 0.34 : -0.34;

    const distZ = compact ? 4.9 : 2.95;
    const focusCamX = isLeft ? 0.22 : -0.22;
    const focusCamZ = pz + distZ;

    return {
      index,
      chapter,
      position: [px, -1.8, pz],
      rotationY: rotY,
      side: isLeft ? "left" : "right",
      focusCameraPos: [focusCamX, compact ? 0.35 : 0.14, focusCamZ],
      focusLookAt: [px * 0.45, compact ? -0.35 : -0.28, pz - 1.35],
    };
  });

  return {
    ribGeometry,
    ribEdgeGeometry,
    gantryBeamGeometry,
    slitGeometry,
    plinthDaisGeometry,
    chronicleOuterRing,
    chronicleInnerRing,
    coreWaveguideGeometry,
    coreFilamentGeometry,
    pylonBodyGeometry,
    pylonEdgeGeometry,
    pylonSpineGeometry,
    pylonPlaqueGeometry,
    pylonPhotoGeometry,
    bays,
    pylons,
    dispose: () => {
      ribGeometry.dispose();
      ribEdgeGeometry.dispose();
      gantryBeamGeometry.dispose();
      slitGeometry.dispose();
      plinthDaisGeometry.dispose();
      chronicleOuterRing.dispose();
      chronicleInnerRing.dispose();
      coreWaveguideGeometry.dispose();
      coreFilamentGeometry.dispose();
      pylonBodyGeometry.dispose();
      pylonEdgeGeometry.dispose();
      pylonSpineGeometry.dispose();
      pylonPlaqueGeometry.dispose();
      pylonPhotoGeometry.dispose();
    },
  };
}
