import * as THREE from "three";
import type { TopologyTrackSummary } from "@/features/events/event-taxonomy";

export interface TopologyNodePlacement {
  slug: string;
  trackIndex: number;
  stemMatrix: THREE.Matrix4;
  beaconMatrix: THREE.Matrix4;
  beaconOrigin: THREE.Vector3;
}

export interface TopologyClusterSpec {
  trackIndex: number;
  track: TopologyTrackSummary;
  hubPosition: [number, number, number];
  daisRadius: number;
  daisGeometry: THREE.BufferGeometry;
  bezelGeometry: THREE.BufferGeometry;
  collarGeometry: THREE.BufferGeometry;
  conduitGeometry: THREE.TubeGeometry;
  focusCamPos: [number, number, number];
  focusTarget: [number, number, number];
}

export interface TopologyConstellationBundle {
  floorDiscGeo: THREE.BufferGeometry;
  shadowDiscGeo: THREE.BufferGeometry;
  basePlinthGeo: THREE.BufferGeometry;
  centralHubGeo: THREE.BufferGeometry;
  centralBezelGeo: THREE.BufferGeometry;
  centralCollarGeo: THREE.BufferGeometry;
  coreStemGeo: THREE.BufferGeometry;
  coreGemGeo: THREE.BufferGeometry;
  stemGeo: THREE.BufferGeometry;
  beaconGeo: THREE.BufferGeometry;
  clusters: TopologyClusterSpec[];
  nodes: TopologyNodePlacement[];
  dispose: () => void;
}

const CLUSTER_ANCHORS: readonly {
  pos: [number, number, number];
  cam: [number, number, number];
}[] = [
  { pos: [-1.72, 0.0, -1.18], cam: [-2.75, 3.45, 2.85] },
  { pos: [1.76, 0.0, -1.14], cam: [3.2, 4.15, 2.95] },
  { pos: [-1.62, 0.0, 1.26], cam: [-2.65, 3.35, 3.95] },
  { pos: [1.66, 0.0, 1.24], cam: [2.85, 3.55, 3.95] },
];

function createBeveledDiscLathe(
  outerRadius: number,
  height: number,
  bevel: number,
  segments = 36,
): THREE.BufferGeometry {
  const halfH = height * 0.5;
  const innerTop = Math.max(outerRadius - bevel, 0.1);
  const points = [
    new THREE.Vector2(0, -halfH),
    new THREE.Vector2(outerRadius - bevel * 0.45, -halfH),
    new THREE.Vector2(outerRadius, -halfH + bevel * 0.6),
    new THREE.Vector2(outerRadius, halfH - bevel),
    new THREE.Vector2(innerTop, halfH),
    new THREE.Vector2(0, halfH),
  ];
  const geo = new THREE.LatheGeometry(points, segments);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates the Data-Driven Cluster Constellation geometry directly from verified track counts
 * (Hackathons 2, Contests 14, Workshops 3, Speakers Sessions 6 => 25 instanced beacons).
 */
export function buildTopologyConstellation(
  tracks: readonly TopologyTrackSummary[],
): TopologyConstellationBundle {
  const disposableGeos: THREE.BufferGeometry[] = [];

  const floorDiscGeo = new THREE.CircleGeometry(4.6, 72);
  floorDiscGeo.rotateX(-Math.PI / 2);

  const shadowDiscGeo = new THREE.PlaneGeometry(7.0, 7.0);
  shadowDiscGeo.rotateX(-Math.PI / 2);

  const basePlinthGeo = createBeveledDiscLathe(2.96, 0.14, 0.04, 48);
  const centralHubGeo = createBeveledDiscLathe(0.68, 0.28, 0.036, 8);
  const centralBezelGeo = new THREE.RingGeometry(0.6, 0.65, 48);
  centralBezelGeo.rotateX(-Math.PI / 2);
  const centralCollarGeo = new THREE.RingGeometry(0.51, 0.535, 48);
  centralCollarGeo.rotateX(-Math.PI / 2);

  const coreStemGeo = new THREE.CylinderGeometry(0.025, 0.042, 0.34, 8);
  const coreGemGeo = new THREE.OctahedronGeometry(0.14, 0);

  const stemGeo = new THREE.CylinderGeometry(0.014, 0.022, 1.0, 8);
  const beaconGeo = new THREE.OctahedronGeometry(0.116, 0);

  disposableGeos.push(
    floorDiscGeo,
    shadowDiscGeo,
    basePlinthGeo,
    centralHubGeo,
    centralBezelGeo,
    centralCollarGeo,
    coreStemGeo,
    coreGemGeo,
    stemGeo,
    beaconGeo,
  );

  const clusters: TopologyClusterSpec[] = [];
  const nodes: TopologyNodePlacement[] = [];

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < Math.min(tracks.length, CLUSTER_ANCHORS.length); i += 1) {
    const track = tracks[i];
    const anchor = CLUSTER_ANCHORS[i];
    if (!track || !anchor) continue;

    const count = track.eventSlugs.length;
    const daisRadius = THREE.MathUtils.clamp(0.68 + Math.sqrt(count) * 0.17, 0.82, 1.36);

    const daisGeometry = createBeveledDiscLathe(daisRadius, 0.14, 0.026, 36);
    const bezelGeometry = new THREE.RingGeometry(daisRadius - 0.048, daisRadius - 0.02, 48);
    bezelGeometry.rotateX(-Math.PI / 2);
    const collarGeometry = new THREE.RingGeometry(daisRadius - 0.095, daisRadius - 0.078, 48);
    collarGeometry.rotateX(-Math.PI / 2);

    // Connect smoothly from central hub edge (r ~ 0.60) to cluster dais rim collar cleanly
    const [hx, , hz] = anchor.pos;
    const dist = Math.hypot(hx, hz) || 1;
    const ux = hx / dist;
    const uz = hz / dist;
    const startDist = 0.6;
    const endDist = Math.max(dist - daisRadius + 0.02, startDist + 0.25);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ux * startDist, -0.04, uz * startDist),
      new THREE.Vector3(
        ux * THREE.MathUtils.lerp(startDist, endDist, 0.35),
        0.04,
        uz * THREE.MathUtils.lerp(startDist, endDist, 0.35),
      ),
      new THREE.Vector3(
        ux * THREE.MathUtils.lerp(startDist, endDist, 0.72),
        -0.01,
        uz * THREE.MathUtils.lerp(startDist, endDist, 0.72),
      ),
      new THREE.Vector3(ux * endDist, -0.04, uz * endDist),
    ]);
    const conduitGeometry = new THREE.TubeGeometry(curve, 28, 0.014, 10, false);

    disposableGeos.push(daisGeometry, bezelGeometry, collarGeometry, conduitGeometry);

    clusters.push({
      trackIndex: i,
      track,
      hubPosition: anchor.pos,
      daisRadius,
      daisGeometry,
      bezelGeometry,
      collarGeometry,
      conduitGeometry,
      focusCamPos: anchor.cam,
      focusTarget: [hx, 0.22, hz],
    });

    // Staggered concentric orbital rings prevent node overlap and beacon occlusion even at n=14
    const useTwoRings = count > 6;
    const innerRingCount = useTwoRings ? Math.min(5, Math.floor(count * 0.36)) : 0;
    const outerRingCount = count - innerRingCount;

    for (const [n, slug] of track.eventSlugs.entries()) {
      let radius = 0;
      let theta = n * goldenAngle + i * 0.85;
      let stemHeight = 0.24;

      if (count === 1) {
        radius = 0;
        stemHeight = 0.34;
      } else if (useTwoRings) {
        if (n < innerRingCount) {
          radius = daisRadius * 0.36;
          theta = (n / innerRingCount) * Math.PI * 2 + 0.35 + i * 0.4;
          stemHeight = 0.2 + (n % 2) * 0.06;
        } else {
          const outerIdx = n - innerRingCount;
          radius = daisRadius * 0.74;
          theta = (outerIdx / outerRingCount) * Math.PI * 2 + 0.15 + i * 0.4;
          stemHeight = 0.32 + (outerIdx % 3) * 0.07;
        }
      } else {
        radius = daisRadius * 0.56;
        theta = (n / count) * Math.PI * 2 + 0.5 + i * 0.45;
        stemHeight = 0.24 + (n % 2) * 0.08;
      }

      const nx = hx + Math.cos(theta) * radius;
      const nz = hz + Math.sin(theta) * radius;
      const topY = -0.02 + stemHeight;

      const stemPos = new THREE.Vector3(nx, -0.02 + stemHeight * 0.5, nz);
      const stemQuat = new THREE.Quaternion();
      const stemScale = new THREE.Vector3(1, stemHeight, 1);
      const stemMatrix = new THREE.Matrix4().compose(stemPos, stemQuat, stemScale);

      const beaconPos = new THREE.Vector3(nx, topY + 0.06, nz);
      const beaconQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), theta);
      const beaconMatrix = new THREE.Matrix4().compose(
        beaconPos,
        beaconQuat,
        new THREE.Vector3(1, 1, 1),
      );

      nodes.push({
        slug,
        trackIndex: i,
        stemMatrix,
        beaconMatrix,
        beaconOrigin: beaconPos.clone(),
      });
    }
  }

  return {
    floorDiscGeo,
    shadowDiscGeo,
    basePlinthGeo,
    centralHubGeo,
    centralBezelGeo,
    centralCollarGeo,
    coreStemGeo,
    coreGemGeo,
    stemGeo,
    beaconGeo,
    clusters,
    nodes,
    dispose: () => {
      for (const g of disposableGeos) g.dispose();
    },
  };
}
