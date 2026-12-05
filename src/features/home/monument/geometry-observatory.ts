import * as THREE from "three";
import type { MonumentStratumSummary } from "@/features/home/types";

export interface SpireStratumLayout {
  index: number;
  summary: MonumentStratumSummary;
  baseY: number;
  centerY: number;
  topY: number;
  height: number;
  radius: number;
  twistRad: number;
  stratumGeometry: THREE.BufferGeometry;
  seamGeometry: THREE.BufferGeometry;
  seamY: number;
}

export interface MonumentObservatoryBundle {
  plinthLowerGeo: THREE.BufferGeometry;
  plinthUpperGeo: THREE.BufferGeometry;
  datumRingGeo: THREE.BufferGeometry;
  azimuthPinGeo: THREE.BufferGeometry;
  azimuthPinMatrices: THREE.Matrix4[];
  floorDiscGeo: THREE.BufferGeometry;
  shadowDiscGeo: THREE.BufferGeometry;
  crownSocketGeo: THREE.BufferGeometry;
  zenithPrismGeo: THREE.BufferGeometry;
  outerRingGeo: THREE.BufferGeometry;
  innerRingGeo: THREE.BufferGeometry;
  cardinalLugGeo: THREE.BufferGeometry;
  outerLugMatrices: THREE.Matrix4[];
  innerLugMatrices: THREE.Matrix4[];
  strataLayout: SpireStratumLayout[];
  crownBaseY: number;
  apexY: number;
  dispose: () => void;
}

function createPolygonShape(sides: number, radius: number, angleOffset = Math.PI / 6): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < sides; i += 1) {
    const theta = angleOffset + (i / sides) * Math.PI * 2;
    const x = Math.cos(theta) * radius;
    const y = Math.sin(theta) * radius;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return shape;
}

function createChamferedPrism(
  sides: number,
  radius: number,
  height: number,
  bevelSize: number,
): THREE.BufferGeometry {
  const coreHeight = Math.max(height - bevelSize * 2, 0.02);
  const shape = createPolygonShape(sides, Math.max(radius - bevelSize, 0.08));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: coreHeight,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createRingCardinalLugs(radius: number): THREE.Matrix4[] {
  const matrices: THREE.Matrix4[] = [];
  for (let i = 0; i < 4; i += 1) {
    const theta = (i / 4) * Math.PI * 2;
    const pos = new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius, 0);
    const quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), theta);
    matrices.push(new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(1, 1, 1)));
  }
  return matrices;
}

/**
 * Generates the grounded Computational Monument geometry bundle:
 * stepped octagonal podium, 25 meridian dial azimuth ticks matching totalEvents,
 * 7 ascending hexagonal basalt strata with recessed amber collars,
 * dual closed concentric satin-titanium gimbal rings elevated clear of the base,
 * and a collet-mounted zenith prism finial.
 */
export function buildMonumentObservatory(
  strata: readonly MonumentStratumSummary[],
  totalEventCount: number,
): MonumentObservatoryBundle {
  const plinthLowerGeo = createChamferedPrism(8, 2.08, 0.17, 0.032);
  const plinthUpperGeo = createChamferedPrism(8, 1.66, 0.13, 0.026);

  const datumRingGeo = new THREE.RingGeometry(1.16, 1.52, 96);
  datumRingGeo.rotateX(-Math.PI / 2);

  const pinCount = Math.max(totalEventCount, 1);
  const azimuthPinGeo = new THREE.BoxGeometry(0.024, 0.028, 0.14);
  const azimuthPinMatrices: THREE.Matrix4[] = [];
  const pinRadius = 1.78;
  for (let i = 0; i < pinCount; i += 1) {
    const angle = (i / pinCount) * Math.PI * 2 - Math.PI / 2;
    const isMajorQuarter = i % 6 === 0;
    const x = Math.cos(angle) * pinRadius;
    const z = Math.sin(angle) * pinRadius;
    const pos = new THREE.Vector3(x, -1.43, z);
    const rot = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      -angle + Math.PI / 2,
    );
    const scale = new THREE.Vector3(
      isMajorQuarter ? 1.4 : 1,
      isMajorQuarter ? 1.3 : 1,
      isMajorQuarter ? 1.3 : 1,
    );
    azimuthPinMatrices.push(new THREE.Matrix4().compose(pos, rot, scale));
  }

  const floorDiscGeo = new THREE.CircleGeometry(4.4, 64);
  floorDiscGeo.rotateX(-Math.PI / 2);

  const shadowDiscGeo = new THREE.PlaneGeometry(5.2, 5.2);
  shadowDiscGeo.rotateX(-Math.PI / 2);

  const strataCount = Math.max(strata.length, 1);
  const maxEvents = Math.max(...strata.map((s) => s.eventCount), 1);
  const strataLayout: SpireStratumLayout[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [
    plinthLowerGeo,
    plinthUpperGeo,
    datumRingGeo,
    azimuthPinGeo,
    floorDiscGeo,
    shadowDiscGeo,
  ];

  let currentBaseY = -1.28;
  const seamHeight = 0.028;
  const seamGap = 0.008;

  for (let i = 0; i < strata.length; i += 1) {
    const item = strata[i];
    if (!item) continue;

    const progress = strataCount > 1 ? i / (strataCount - 1) : 0;
    const weightRatio = item.eventCount / maxEvents;

    const radius = 1.0 - progress * 0.35 + weightRatio * 0.09;
    const height = 0.16 + weightRatio * 0.28 + (i === strata.length - 1 ? 0.045 : 0);

    const stratumGeometry = createChamferedPrism(6, radius, height, 0.038);
    const seamGeometry = createChamferedPrism(6, radius + 0.028, seamHeight, 0.007);
    disposableGeos.push(stratumGeometry, seamGeometry);

    const seamY = currentBaseY + seamHeight * 0.5;
    const stratumBaseY = currentBaseY + seamHeight + seamGap;
    const centerY = stratumBaseY + height * 0.5;
    const topY = stratumBaseY + height;
    const twistRad = (i - 3) * 0.055;

    strataLayout.push({
      index: i,
      summary: item,
      baseY: stratumBaseY,
      centerY,
      topY,
      height,
      radius,
      twistRad,
      stratumGeometry,
      seamGeometry,
      seamY,
    });

    currentBaseY = topY + seamGap;
  }

  const crownBaseY = currentBaseY;
  const topRadius = strataLayout[strataLayout.length - 1]?.radius ?? 0.45;
  const crownSocketGeo = createChamferedPrism(6, topRadius * 0.72, 0.08, 0.014);
  const zenithPrismGeo = new THREE.CylinderGeometry(0.01, topRadius * 0.4, 0.34, 6);
  zenithPrismGeo.computeVertexNormals();

  // Closed concentric satin-titanium transit rings elevated cleanly above the stepped podium
  const outerRingGeo = new THREE.TorusGeometry(1.56, 0.022, 14, 96);
  const innerRingGeo = new THREE.TorusGeometry(1.16, 0.017, 14, 84);
  const cardinalLugGeo = new THREE.BoxGeometry(0.068, 0.038, 0.058);

  const outerLugMatrices = createRingCardinalLugs(1.56);
  const innerLugMatrices = createRingCardinalLugs(1.16);

  disposableGeos.push(crownSocketGeo, zenithPrismGeo, outerRingGeo, innerRingGeo, cardinalLugGeo);

  return {
    plinthLowerGeo,
    plinthUpperGeo,
    datumRingGeo,
    azimuthPinGeo,
    azimuthPinMatrices,
    floorDiscGeo,
    shadowDiscGeo,
    crownSocketGeo,
    zenithPrismGeo,
    outerRingGeo,
    innerRingGeo,
    cardinalLugGeo,
    outerLugMatrices,
    innerLugMatrices,
    strataLayout,
    crownBaseY,
    apexY: crownBaseY + 0.42,
    dispose: () => {
      for (const geo of disposableGeos) {
        geo.dispose();
      }
    },
  };
}
