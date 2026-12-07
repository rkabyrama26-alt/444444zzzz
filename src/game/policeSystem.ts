import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getPhotorealisticCharacterCache } from './humanCharacters';
import { getSharedPbrNormals } from './pbrMaterials';
import {
  stepHumanGaitBiomechanics,
  type HumanGaitPose,
} from './rules';

export interface PolicePatrolWaypoint {
  x: number;
  z: number;
}

export interface PoliceCruiserUnit {
  id: number;
  isPatrolling: boolean;
  lod: THREE.LOD;
  wheels: THREE.Object3D[];
  redStrobe: THREE.Mesh;
  blueStrobe: THREE.Mesh;
  redMat: THREE.MeshStandardMaterial;
  blueMat: THREE.MeshStandardMaterial;
  waypoints: PolicePatrolWaypoint[];
  wpIndex: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  targetSpeed: number;
  wheelSpin: number;
  flashPhase: number;
}

export interface PoliceOfficerUnit {
  id: number;
  isPatrolling: boolean;
  wearsCap: boolean;
  hasGoggles: boolean;
  skinTintIdx: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  patrolEndX: number;
  patrolEndZ: number;
  toEnd: boolean;
  pauseTimer: number;
  speed: number;
  walkPhase: number;
  phaseOffset: number;
}

export const IRAQI_POLICE_PATROL_ROUTES: ReadonlyArray<ReadonlyArray<PolicePatrolWaypoint>> = [
  // Route 0: Central Baghdad Boulevard Loop (x = ±3.2, z = -180 .. 82)
  [
    { x: 3.4, z: 82 },
    { x: 3.4, z: -180 },
    { x: -3.4, z: -180 },
    { x: -3.4, z: 82 },
  ],
  // Route 1: Inner Commercial District Loop (x = -52.8 .. 52.8, z = -120 .. -20)
  [
    { x: 52.8, z: -20.8 },
    { x: 52.8, z: -120.8 },
    { x: -52.8, z: -127.2 },
    { x: -52.8, z: -27.2 },
  ],
  // Route 2: South Residential & Boulevard Loop (x = -52.8 .. 52.8, z = 10 .. 166)
  [
    { x: 52.8, z: 166.8 },
    { x: 52.8, z: 9.2 },
    { x: -52.8, z: 2.8 },
    { x: -52.8, z: 173.2 },
  ],
  // Route 3: West Baghdad Avenue Patrol (x = -124.8 .. -59.2, z = -180 .. 82)
  [
    { x: -59.2, z: 82 },
    { x: -59.2, z: -180 },
    { x: -131.2, z: -180 },
    { x: -131.2, z: 82 },
  ],
  // Route 4: Northern Government & Embassy Perimeter Ring (x = -124.8 .. 52.8, z = -256 .. -120)
  [
    { x: 52.8, z: -120.8 },
    { x: 52.8, z: -256.8 },
    { x: -131.2, z: -263.2 },
    { x: -131.2, z: -127.2 },
  ],
  // Route 5: Cross-City Arterial Loop (z = -68.8 .. 89.2, x = -186 .. 52.8)
  [
    { x: 52.8, z: 89.2 },
    { x: 52.8, z: -68.8 },
    { x: -186.8, z: -75.2 },
    { x: -186.8, z: 82.8 },
  ],
];

export const IRAQI_POLICE_PARKED_BAYS: ReadonlyArray<{ x: number; z: number; yaw: number }> = [
  { x: 16.5, z: -6.5, yaw: Math.PI * 0.5 },
  { x: -16.5, z: -58.5, yaw: -Math.PI * 0.5 },
  { x: -66.5, z: -78.5, yaw: Math.PI },
  { x: 66.5, z: 68.5, yaw: 0 },
];

export const IRAQI_POLICE_OFFICER_POSTS: ReadonlyArray<{
  x: number;
  z: number;
  yaw: number;
  patrolEndX?: number;
  patrolEndZ?: number;
}> = [
  // Sidewalk beats along Central Baghdad Boulevard (clear of x=±6.75 lanes and buildings)
  { x: 8.6, z: -12, yaw: 0, patrolEndX: 8.6, patrolEndZ: -58 },
  { x: -8.6, z: -12, yaw: 0, patrolEndX: -8.6, patrolEndZ: -58 },
  { x: 8.6, z: -84, yaw: Math.PI, patrolEndX: 8.6, patrolEndZ: -118 },
  { x: -8.6, z: -84, yaw: Math.PI, patrolEndX: -8.6, patrolEndZ: -118 },
  { x: 8.6, z: 76, yaw: Math.PI, patrolEndX: 8.6, patrolEndZ: 12 },
  { x: -8.6, z: 76, yaw: Math.PI, patrolEndX: -8.6, patrolEndZ: 12 },
  { x: 7.4, z: 148, yaw: 0, patrolEndX: 7.4, patrolEndZ: 96 },
  { x: -7.4, z: 148, yaw: 0, patrolEndX: -7.4, patrolEndZ: 96 },
  // East & West Avenue sidewalk beats (x = ±56 ± 7.4)
  { x: 63.4, z: -14, yaw: Math.PI, patrolEndX: 63.4, patrolEndZ: -64 },
  { x: 48.6, z: -14, yaw: Math.PI, patrolEndX: 48.6, patrolEndZ: -64 },
  { x: -63.4, z: -14, yaw: Math.PI, patrolEndX: -63.4, patrolEndZ: -64 },
  { x: -48.6, z: -14, yaw: Math.PI, patrolEndX: -48.6, patrolEndZ: -64 },
  { x: 63.4, z: 78, yaw: 0, patrolEndX: 63.4, patrolEndZ: 20 },
  { x: -63.4, z: 78, yaw: 0, patrolEndX: -63.4, patrolEndZ: 20 },
  { x: -120.6, z: -14, yaw: Math.PI, patrolEndX: -120.6, patrolEndZ: -64 },
  { x: -120.6, z: 76, yaw: 0, patrolEndX: -120.6, patrolEndZ: 16 },
  // East-West Street sidewalk beats
  { x: 14, z: -31.8, yaw: Math.PI * 0.5, patrolEndX: 48, patrolEndZ: -31.8 },
  { x: -14, z: -31.8, yaw: -Math.PI * 0.5, patrolEndX: -48, patrolEndZ: -31.8 },
  { x: 14, z: -79.8, yaw: Math.PI * 0.5, patrolEndX: 48, patrolEndZ: -79.8 },
  { x: -14, z: -79.8, yaw: -Math.PI * 0.5, patrolEndX: -48, patrolEndZ: -79.8 },
  { x: 14, z: 78.2, yaw: Math.PI * 0.5, patrolEndX: 48, patrolEndZ: 78.2 },
  { x: -14, z: 78.2, yaw: -Math.PI * 0.5, patrolEndX: -48, patrolEndZ: 78.2 },
  { x: 14, z: 162.2, yaw: Math.PI * 0.5, patrolEndX: 48, patrolEndZ: 162.2 },
  { x: -14, z: 162.2, yaw: -Math.PI * 0.5, patrolEndX: -48, patrolEndZ: 162.2 },
  // Stationary intersection & precinct sentry pairs (24 officers)
  { x: 14.5, z: -4.2, yaw: -Math.PI * 0.25 },
  { x: 18.5, z: -8.6, yaw: -Math.PI * 0.5 },
  { x: -14.5, z: -56.2, yaw: Math.PI * 0.25 },
  { x: -18.5, z: -60.6, yaw: Math.PI * 0.5 },
  { x: -64.2, z: -76.5, yaw: 0 },
  { x: -68.4, z: -77.2, yaw: Math.PI * 0.5 },
  { x: 64.2, z: 66.5, yaw: Math.PI },
  { x: 68.8, z: 70.5, yaw: -Math.PI * 0.5 },
  { x: 9.2, z: -17.5, yaw: -Math.PI * 0.5 },
  { x: -9.2, z: -17.5, yaw: Math.PI * 0.5 },
  { x: 9.2, z: -65.5, yaw: -Math.PI * 0.5 },
  { x: -9.2, z: -65.5, yaw: Math.PI * 0.5 },
  { x: 9.2, z: -117.5, yaw: -Math.PI * 0.5 },
  { x: -9.2, z: -117.5, yaw: Math.PI * 0.5 },
  { x: 7.4, z: 92.5, yaw: -Math.PI * 0.5 },
  { x: -9.2, z: 92.5, yaw: Math.PI * 0.5 },
  { x: 48.2, z: -17.5, yaw: Math.PI * 0.5 },
  { x: 63.8, z: -17.5, yaw: -Math.PI * 0.5 },
  { x: -48.2, z: -17.5, yaw: -Math.PI * 0.5 },
  { x: -63.8, z: -17.5, yaw: Math.PI * 0.5 },
  { x: 49.6, z: 81.5, yaw: Math.PI * 0.5 },
  { x: -48.2, z: 92.5, yaw: -Math.PI * 0.5 },
  { x: -120.2, z: -17.5, yaw: -Math.PI * 0.5 },
  { x: -120.2, z: 92.5, yaw: -Math.PI * 0.5 },
];

function createIraqiPoliceLiveryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Crisp Gloss White Patrol Side Panel + Deep Tactical Navy Upper/Lower Trim
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 512);

  // Navy Police Beltline & Lower Rocker
  ctx.fillStyle = '#0f2342';
  ctx.fillRect(0, 0, 512, 92);
  ctx.fillRect(0, 390, 512, 122);

  // Azure & Gold Police Stripe
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 224, 512, 42);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 214, 512, 10);
  ctx.fillRect(0, 266, 512, 8);

  // Police Emblem Shield + Text
  ctx.save();
  ctx.translate(256, 154);
  ctx.fillStyle = '#0f2342';
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#eab308';
  ctx.font = 'bold 26px "Noto Kufi Arabic", "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('911', 0, 2);
  ctx.restore();

  ctx.fillStyle = '#0f2342';
  ctx.font = 'bold 34px "Noto Kufi Arabic", "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('الشرطة العراقية', 256, 326);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('IRAQI POLICE', 256, 364);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPoliceShirtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#255586';
  ctx.fillRect(0, 0, 256, 256);

  // Woven tactical ripstop weave
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(6,14,28,0.06)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(6,14,28,0.05)';
    ctx.fillRect(x, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createContouredPoliceCruiserGeometry(): {
  lowerBodyGeo: THREE.BufferGeometry;
  cabinUpperGeo: THREE.BufferGeometry;
  glassGeo: THREE.BufferGeometry;
  trimGeo: THREE.BufferGeometry;
  wheelGeo: THREE.BufferGeometry;
  farGeo: THREE.BufferGeometry;
} {
  // Sculpted Modern Interceptor SUV Chassis (4.9m long, 2.02m wide, zero boxy slab!)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.38, 0.34);
  hullShape.lineTo(2.38, 0.34);
  hullShape.lineTo(2.42, 0.72);
  hullShape.lineTo(2.26, 0.96);
  hullShape.lineTo(1.22, 1.02);
  hullShape.lineTo(-1.82, 1.04);
  hullShape.lineTo(-2.36, 0.92);
  hullShape.lineTo(-2.42, 0.62);
  hullShape.closePath();

  const lowerBodyGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 1.94,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  })
    .rotateY(Math.PI * 0.5)
    .translate(-0.97, 0, 0);

  // Tapered Upper Cabin & Roof
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-1.84, 1.02);
  cabShape.lineTo(1.18, 1.02);
  cabShape.lineTo(0.68, 1.66);
  cabShape.lineTo(-1.58, 1.66);
  cabShape.closePath();
  const cabinUpperGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.68,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  })
    .rotateY(Math.PI * 0.5)
    .translate(-0.84, 0, 0);

  // Tinted Cabin Window Wrap
  const glassShape = new THREE.Shape();
  glassShape.moveTo(-1.74, 1.08);
  glassShape.lineTo(1.1, 1.08);
  glassShape.lineTo(0.66, 1.59);
  glassShape.lineTo(-1.52, 1.59);
  glassShape.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 1.72,
    bevelEnabled: false,
  })
    .rotateY(Math.PI * 0.5)
    .translate(-0.86, 0, 0);

  // Front Push-Bar Ram Bumper + Side Mirrors + Lightbar Base Rail + Rear Bumper
  const trimGeo = mergeGeometries([
    new THREE.BoxGeometry(1.98, 0.18, 0.24).translate(0, 0.44, -2.42).toNonIndexed(),
    new THREE.BoxGeometry(1.98, 0.18, 0.24).translate(0, 0.44, 2.42).toNonIndexed(),
    new THREE.BoxGeometry(1.22, 0.38, 0.14).translate(0, 0.78, -2.48).toNonIndexed(),
    new THREE.CylinderGeometry(0.032, 0.032, 0.46, 6).translate(-0.46, 0.78, -2.48).toNonIndexed(),
    new THREE.CylinderGeometry(0.032, 0.032, 0.46, 6).translate(0.46, 0.78, -2.48).toNonIndexed(),
    new THREE.BoxGeometry(0.22, 0.14, 0.16).translate(-1.04, 1.12, -0.78).toNonIndexed(),
    new THREE.BoxGeometry(0.22, 0.14, 0.16).translate(1.04, 1.12, -0.78).toNonIndexed(),
    new THREE.BoxGeometry(1.42, 0.07, 0.28).translate(0, 1.72, -0.25).toNonIndexed(),
  ], false)!;

  // Multi-Part Tire + Alloy Rim Wheel
  const tire = new THREE.CylinderGeometry(0.39, 0.39, 0.26, 14).rotateZ(Math.PI * 0.5);
  const rim = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 10).rotateZ(Math.PI * 0.5);
  const wheelGeo = mergeGeometries([tire.toNonIndexed(), rim.toNonIndexed()], false)!;

  // Low-Poly Contoured Cruiser LOD1 Silhouette (>105m)
  const farGeo = mergeGeometries([
    new THREE.BoxGeometry(1.96, 0.66, 4.78).translate(0, 0.68, 0).toNonIndexed(),
    new THREE.CylinderGeometry(0.84, 0.94, 0.64, 8).scale(1.0, 1.0, 1.8).translate(0, 1.32, 0.18).toNonIndexed(),
  ], false)!;

  return { lowerBodyGeo, cabinUpperGeo, glassGeo, trimGeo, wheelGeo, farGeo };
}

export class IraqPoliceSystem {
  readonly root = new THREE.Group();
  readonly cruisers: PoliceCruiserUnit[] = [];
  readonly officers: PoliceOfficerUnit[] = [];

  private bodyInst!: THREE.InstancedMesh;
  private vestInst!: THREE.InstancedMesh;
  private skinInst!: THREE.InstancedMesh;
  private gogglesInst!: THREE.InstancedMesh;
  private capInst!: THREE.InstancedMesh;
  private helmInst!: THREE.InstancedMesh;
  private leftLegInst!: THREE.InstancedMesh;
  private rightLegInst!: THREE.InstancedMesh;
  private badgeInst!: THREE.InstancedMesh;
  private farBodyInst!: THREE.InstancedMesh;
  private farHelmInst!: THREE.InstancedMesh;

  private readonly _dummy = new THREE.Object3D();
  private readonly _legDummy = new THREE.Object3D();
  private readonly _color = new THREE.Color();
  private readonly _gaitPose: HumanGaitPose = {
    hipBobY: 0,
    torsoLeanX: 0,
    torsoTwistY: 0,
    torsoRollZ: 0,
    leftLegX: 0,
    rightLegX: 0,
    headScanY: 0,
    headNodX: 0,
  };
  private readonly _lookDir = new THREE.Vector3();
  private readonly _skinTints = [0xffffff, 0xf2dac4, 0xe8c5a6, 0xd4a987, 0xf8e4d0, 0xc99c7b];

  constructor(private readonly scene: THREE.Scene) {
    this.buildCruisers();
    this.buildOfficers();
    this.scene.add(this.root);
  }

  private buildCruisers(): void {
    const pbr = getSharedPbrNormals();
    const liveryTex = createIraqiPoliceLiveryTexture();
    const { lowerBodyGeo, cabinUpperGeo, glassGeo, trimGeo, wheelGeo, farGeo } =
      createContouredPoliceCruiserGeometry();

    const navyMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e2240,
      roughness: 0.24,
      metalness: 0.42,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });
    const whiteLiveryMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: liveryTex,
      roughness: 0.26,
      metalness: 0.16,
      clearcoat: 0.88,
      clearcoatRoughness: 0.1,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x091322,
      roughness: 0.08,
      metalness: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x181c22,
      normalMap: pbr.metalBrushedNormal,
      roughness: 0.44,
      metalness: 0.78,
    });
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x222730,
      normalMap: pbr.tireTreadNormal,
      roughness: 0.68,
      metalness: 0.28,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      emissive: 0xfef3c7,
      emissiveIntensity: 1.25,
      roughness: 0.15,
    });
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });

    const wheelCoords: Array<[number, number, number]> = [
      [-0.94, 0.39, -1.46],
      [0.94, 0.39, -1.46],
      [-0.94, 0.39, 1.46],
      [0.94, 0.39, 1.46],
    ];
    const strobeGeo = new THREE.BoxGeometry(0.56, 0.11, 0.22);
    const headLampGeo = new THREE.BoxGeometry(0.32, 0.12, 0.06);

    const createCruiserUnit = (
      id: number,
      isPatrolling: boolean,
      startX: number,
      startZ: number,
      startYaw: number,
      waypoints: PolicePatrolWaypoint[],
    ) => {
      const lod = new THREE.LOD();
      const hi = new THREE.Group();

      const lowerMesh = new THREE.Mesh(lowerBodyGeo, navyMat);
      lowerMesh.castShadow = true;
      lowerMesh.receiveShadow = true;
      hi.add(lowerMesh);

      const upperMesh = new THREE.Mesh(cabinUpperGeo, whiteLiveryMat);
      upperMesh.castShadow = true;
      hi.add(upperMesh);

      // Side Livery Door Crests
      const doorPlaneGeo = new THREE.PlaneGeometry(1.75, 0.56);
      const leftDoorSign = new THREE.Mesh(doorPlaneGeo, whiteLiveryMat);
      leftDoorSign.position.set(-1.04, 0.72, -0.18);
      leftDoorSign.rotation.y = -Math.PI * 0.5;
      hi.add(leftDoorSign);
      const rightDoorSign = new THREE.Mesh(doorPlaneGeo, whiteLiveryMat);
      rightDoorSign.position.set(1.04, 0.72, -0.18);
      rightDoorSign.rotation.y = Math.PI * 0.5;
      hi.add(rightDoorSign);

      hi.add(new THREE.Mesh(glassGeo, glassMat));
      hi.add(new THREE.Mesh(trimGeo, trimMat));

      for (const hx of [-0.66, 0.66]) {
        const hl = new THREE.Mesh(headLampGeo, headlightMat);
        hl.position.set(hx, 0.76, -2.42);
        hi.add(hl);
        const tl = new THREE.Mesh(headLampGeo, taillightMat);
        tl.position.set(hx, 0.78, 2.42);
        hi.add(tl);
      }

      const redMat = new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        emissive: 0xef4444,
        emissiveIntensity: 1.6,
        roughness: 0.18,
      });
      const blueMat = new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        emissive: 0x3b82f6,
        emissiveIntensity: 1.6,
        roughness: 0.18,
      });
      const redStrobe = new THREE.Mesh(strobeGeo, redMat);
      redStrobe.position.set(-0.34, 1.79, -0.25);
      hi.add(redStrobe);
      const blueStrobe = new THREE.Mesh(strobeGeo, blueMat);
      blueStrobe.position.set(0.34, 1.79, -0.25);
      hi.add(blueStrobe);

      const wheels: THREE.Object3D[] = [];
      for (const [wx, wy, wz] of wheelCoords) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, wy, wz);
        hi.add(w);
        wheels.push(w);
      }

      const lo = new THREE.Mesh(farGeo, navyMat);
      lod.addLevel(hi, 0);
      lod.addLevel(lo, 108);
      lod.position.set(startX, 0.04, startZ);
      lod.rotation.y = startYaw;
      lod.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.frustumCulled = true;
        }
      });
      this.root.add(lod);

      this.cruisers.push({
        id,
        isPatrolling,
        lod,
        wheels,
        redStrobe,
        blueStrobe,
        redMat,
        blueMat,
        waypoints,
        wpIndex: 1 % Math.max(1, waypoints.length),
        x: startX,
        y: 0.04,
        z: startZ,
        yaw: startYaw,
        speed: isPatrolling ? 9.5 : 0,
        targetSpeed: isPatrolling ? 10.5 : 0,
        wheelSpin: 0,
        flashPhase: id * 1.15,
      });
    };

    IRAQI_POLICE_PATROL_ROUTES.forEach((route, idx) => {
      const p0 = route[0];
      const p1 = route[1];
      const yaw = Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z));
      createCruiserUnit(idx, true, p0.x, p0.z, yaw, [...route]);
    });

    IRAQI_POLICE_PARKED_BAYS.forEach((bay, idx) => {
      createCruiserUnit(100 + idx, false, bay.x, bay.z, bay.yaw, []);
    });
  }

  private buildOfficers(): void {
    const pCache = getPhotorealisticCharacterCache();
    const pbr = getSharedPbrNormals();
    const shirtTex = createPoliceShirtTexture();

    const maxOfficers = IRAQI_POLICE_OFFICER_POSTS.length;

    // Unified 1.92m Humanoid Police Geometry (matches Soldier 1.15x stature)
    const armL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 1.24, 0.0),
      new THREE.Vector3(-0.23, 1.13, -0.04),
      new THREE.Vector3(-0.21, 0.98, -0.07),
      new THREE.Vector3(-0.18, 0.85, -0.09),
    ]);
    const armR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.22, 1.24, 0.0),
      new THREE.Vector3(0.23, 1.13, -0.04),
      new THREE.Vector3(0.21, 0.98, -0.07),
      new THREE.Vector3(0.18, 0.85, -0.09),
    ]);
    const bodyGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.185, 0.175, 0.12, 12).scale(1.08, 1.0, 0.74).translate(0, 0.78, 0).toNonIndexed(),
      new THREE.CylinderGeometry(0.225, 0.175, 0.56, 12).scale(1.08, 1.0, 0.72).translate(0, 1.05, 0).toNonIndexed(),
      new THREE.SphereGeometry(0.08, 9, 7).translate(-0.22, 1.24, 0).toNonIndexed(),
      new THREE.SphereGeometry(0.08, 9, 7).translate(0.22, 1.24, 0).toNonIndexed(),
      new THREE.TubeGeometry(armL, 10, 0.05, 8, false).toNonIndexed(),
      new THREE.TubeGeometry(armR, 10, 0.05, 8, false).toNonIndexed(),
    ], false)!;

    // Navy Police Tactical Vest + Utility Belt + Holster + Shoulder Radio
    const vestGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.205, 0.195, 0.38, 10).scale(1.06, 1.0, 0.78).translate(0, 1.07, 0).toNonIndexed(),
      new THREE.CylinderGeometry(0.194, 0.198, 0.08, 10).scale(1.09, 1.0, 0.74).translate(0, 0.8, 0).toNonIndexed(),
      new THREE.CapsuleGeometry(0.036, 0.09, 4, 6).translate(0.185, 0.72, 0.02).toNonIndexed(),
      new THREE.BoxGeometry(0.055, 0.11, 0.04).translate(-0.13, 1.17, -0.14).toNonIndexed(),
      new THREE.CylinderGeometry(0.006, 0.006, 0.11, 5).translate(-0.145, 1.27, -0.138).toNonIndexed(),
    ], false)!;

    // Skin Head + Nose + Ears + Hands
    const headGeo = pCache.headGeo.clone().rotateY(Math.PI * 0.5).scale(0.95, 0.95, 0.95).translate(0, 1.49, 0);
    const noseGeo = pCache.noseGeo.clone().rotateY(Math.PI).scale(0.95, 0.95, 0.95).translate(0, 1.482, -0.132);
    const skinGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.056, 0.068, 0.11, 8).translate(0, 1.36, 0).toNonIndexed(),
      headGeo.index ? headGeo.toNonIndexed() : headGeo,
      noseGeo.index ? noseGeo.toNonIndexed() : noseGeo,
      new THREE.SphereGeometry(0.02, 5, 4).scale(0.5, 1.2, 0.8).translate(-0.128, 1.486, 0.01).toNonIndexed(),
      new THREE.SphereGeometry(0.02, 5, 4).scale(0.5, 1.2, 0.8).translate(0.128, 1.486, 0.01).toNonIndexed(),
      new THREE.SphereGeometry(0.042, 7, 6).translate(-0.18, 0.82, -0.09).toNonIndexed(),
      new THREE.SphereGeometry(0.042, 7, 6).translate(0.18, 0.82, -0.09).toNonIndexed(),
    ], false)!;

    const gogglesGeo = mergeGeometries([
      new THREE.SphereGeometry(0.028, 8, 6).scale(1.16, 0.82, 0.34).rotateY(-0.14).translate(-0.044, 1.505, -0.136).toNonIndexed(),
      new THREE.SphereGeometry(0.028, 8, 6).scale(1.16, 0.82, 0.34).rotateY(0.14).translate(0.044, 1.505, -0.136).toNonIndexed(),
      new THREE.BoxGeometry(0.026, 0.008, 0.012).translate(0, 1.512, -0.144).toNonIndexed(),
      pCache.mustacheGeo.clone().rotateY(Math.PI).translate(0, 1.448, -0.128).toNonIndexed(),
    ], false)!;

    // Sculpted Peaked Iraqi Police Patrol Cap + Fitted Hair Crown (zero forehead clipping)
    const hairGeo = pCache.hairCrownGeo.clone().rotateY(Math.PI).scale(0.95, 0.95, 0.95).translate(0, 1.505, 0.01);
    const capCrownGeo = pCache.patrolCapGeo.clone().rotateY(Math.PI).scale(0.99, 0.99, 0.99).translate(0, 1.592, 0.004);
    const capGeo = mergeGeometries([
      hairGeo.index ? hairGeo.toNonIndexed() : hairGeo,
      capCrownGeo.index ? capCrownGeo.toNonIndexed() : capCrownGeo,
    ], false)!;

    // Navy Ballistic Police Helmet (50% of officers)
    const helmGeo = mergeGeometries([
      new THREE.SphereGeometry(0.166, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(0.94, 1.0, 1.04).translate(0, 1.515, 0.008).toNonIndexed(),
      new THREE.BoxGeometry(0.048, 0.036, 0.026).translate(0, 1.56, -0.155).toNonIndexed(),
      new THREE.TorusGeometry(0.132, 0.01, 5, 12, Math.PI).rotateX(Math.PI * 0.62).translate(0, 1.45, -0.015).toNonIndexed(),
    ], false)!;

    const badgeGeo = new THREE.BoxGeometry(0.068, 0.072, 0.02).translate(-0.08, 1.14, -0.165);

    const leftLegGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.098, 0.076, 0.68, 10).translate(-0.11, -0.34, 0).toNonIndexed(),
      new THREE.CylinderGeometry(0.076, 0.086, 0.14, 8).translate(-0.11, -0.65, -0.015).toNonIndexed(),
      new THREE.SphereGeometry(0.072, 7, 6).scale(1.0, 0.68, 1.45).translate(-0.11, -0.67, -0.085).toNonIndexed(),
    ], false)!;
    const rightLegGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.098, 0.076, 0.68, 10).translate(0.11, -0.34, 0).toNonIndexed(),
      new THREE.CylinderGeometry(0.076, 0.086, 0.14, 8).translate(0.11, -0.65, -0.015).toNonIndexed(),
      new THREE.SphereGeometry(0.072, 7, 6).scale(1.0, 0.68, 1.45).translate(0.11, -0.67, -0.085).toNonIndexed(),
    ], false)!;

    const farBodyGeo = mergeGeometries([
      new THREE.CylinderGeometry(0.085, 0.072, 0.72, 6).translate(-0.1, 0.36, 0).toNonIndexed(),
      new THREE.CylinderGeometry(0.085, 0.072, 0.72, 6).translate(0.1, 0.36, 0).toNonIndexed(),
      new THREE.CylinderGeometry(0.22, 0.17, 0.58, 7).scale(1.06, 1.0, 0.72).translate(0, 1.02, 0).toNonIndexed(),
      new THREE.SphereGeometry(0.13, 7, 6).translate(0, 1.44, 0).toNonIndexed(),
    ], false)!;
    const farHelmGeo = new THREE.SphereGeometry(0.165, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65).translate(0, 1.47, 0);

    // Unified 1.92m Humanoid Scale (1.15x)
    const UNIFIED_SCALE = 1.15;
    const HIP_Y = 0.92;
    const LEG_Y_SCALE = HIP_Y / 0.72;
    for (const g of [bodyGeo, vestGeo, skinGeo, gogglesGeo, capGeo, helmGeo, badgeGeo, farBodyGeo, farHelmGeo]) {
      g.scale(UNIFIED_SCALE, UNIFIED_SCALE, UNIFIED_SCALE);
    }
    leftLegGeo.scale(UNIFIED_SCALE, LEG_Y_SCALE, UNIFIED_SCALE);
    rightLegGeo.scale(UNIFIED_SCALE, LEG_Y_SCALE, UNIFIED_SCALE);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: shirtTex,
      roughness: 0.74,
      metalness: 0.08,
    });
    const legMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f38,
      roughness: 0.78,
      metalness: 0.08,
    });
    const vestMat = new THREE.MeshStandardMaterial({
      color: 0x0b1628,
      normalMap: pbr.armorPlateNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.58,
      metalness: 0.18,
    });
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0x102544,
      roughness: 0.64,
      sheen: 0.38,
      sheenRoughness: 0.52,
    });
    const helmMat = new THREE.MeshStandardMaterial({
      color: 0x0f1e36,
      normalMap: pbr.armorPlateNormal,
      roughness: 0.44,
      metalness: 0.25,
    });
    const badgeMat = pCache.goldMat;

    this.bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, maxOfficers);
    this.vestInst = new THREE.InstancedMesh(vestGeo, vestMat, maxOfficers);
    this.skinInst = new THREE.InstancedMesh(skinGeo, pCache.skinMats[0], maxOfficers);
    this.gogglesInst = new THREE.InstancedMesh(gogglesGeo, pCache.sunglassLensMat, maxOfficers);
    this.capInst = new THREE.InstancedMesh(capGeo, capMat, maxOfficers);
    this.helmInst = new THREE.InstancedMesh(helmGeo, helmMat, maxOfficers);
    this.leftLegInst = new THREE.InstancedMesh(leftLegGeo, legMat, maxOfficers);
    this.rightLegInst = new THREE.InstancedMesh(rightLegGeo, legMat, maxOfficers);
    this.badgeInst = new THREE.InstancedMesh(badgeGeo, badgeMat, maxOfficers);
    this.farBodyInst = new THREE.InstancedMesh(farBodyGeo, bodyMat, maxOfficers);
    this.farHelmInst = new THREE.InstancedMesh(farHelmGeo, helmMat, maxOfficers);

    for (const inst of [
      this.bodyInst,
      this.vestInst,
      this.skinInst,
      this.gogglesInst,
      this.capInst,
      this.helmInst,
      this.leftLegInst,
      this.rightLegInst,
      this.badgeInst,
      this.farBodyInst,
      this.farHelmInst,
    ]) {
      inst.frustumCulled = false;
      inst.count = 0;
      this.root.add(inst);
    }

    IRAQI_POLICE_OFFICER_POSTS.forEach((p, idx) => {
      const hasPatrol = p.patrolEndX !== undefined && p.patrolEndZ !== undefined;
      this.officers.push({
        id: idx,
        isPatrolling: hasPatrol,
        wearsCap: idx % 2 === 0,
        hasGoggles: idx % 3 === 0,
        skinTintIdx: idx % this._skinTints.length,
        x: p.x,
        y: 0.04,
        z: p.z,
        yaw: p.yaw,
        homeX: p.x,
        homeZ: p.z,
        patrolEndX: p.patrolEndX ?? p.x,
        patrolEndZ: p.patrolEndZ ?? p.z,
        toEnd: true,
        pauseTimer: 0,
        speed: hasPatrol ? 1.85 : 0,
        walkPhase: idx * 0.9,
        phaseOffset: idx * 1.13,
      });
    });
  }

  reset(): void {
    this.cruisers.forEach((c) => {
      if (c.isPatrolling && c.waypoints.length >= 2) {
        const p0 = c.waypoints[0];
        const p1 = c.waypoints[1];
        c.x = p0.x;
        c.z = p0.z;
        c.yaw = Math.atan2(-(p1.x - p0.x), -(p1.z - p0.z));
        c.wpIndex = 1;
        c.speed = 9.5;
      } else {
        const bay = IRAQI_POLICE_PARKED_BAYS[c.id - 100];
        if (bay) {
          c.x = bay.x;
          c.z = bay.z;
          c.yaw = bay.yaw;
        }
        c.speed = 0;
      }
      c.lod.position.set(c.x, c.y, c.z);
      c.lod.rotation.set(0, c.yaw, 0);
    });
    this.officers.forEach((o) => {
      o.x = o.homeX;
      o.z = o.homeZ;
      o.toEnd = true;
      o.pauseTimer = 0;
      const post = IRAQI_POLICE_OFFICER_POSTS[o.id];
      o.yaw = post ? post.yaw : 0;
      o.speed = o.isPatrolling ? 1.85 : 0;
    });
  }

  update(dt: number, elapsedTime: number, camera: THREE.Camera, playerPos: THREE.Vector3): void {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const camX = camera.position.x;
    const camZ = camera.position.z;
    this._lookDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();

    // 1. Update Iraqi Police Cruisers (patrol routes + alternating red/blue lightbars)
    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (c.isPatrolling && c.waypoints.length >= 2) {
        const wp = c.waypoints[c.wpIndex];
        const dx = wp.x - c.x;
        const dz = wp.z - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 4.5) {
          c.wpIndex = (c.wpIndex + 1) % c.waypoints.length;
        } else {
          const desiredYaw = Math.atan2(-dx, -dz);
          let yawDiff = desiredYaw - c.yaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

          // Slow smoothly for corners or when near the player
          const pDistSq = (c.x - playerPos.x) * (c.x - playerPos.x) + (c.z - playerPos.z) * (c.z - playerPos.z);
          const cornerSlow = Math.abs(yawDiff) > 0.35 ? 6.2 : 11.2;
          const desiredSpd = pDistSq < 110 ? 0.0 : cornerSlow;
          c.speed += (desiredSpd - c.speed) * Math.min(1, safeDt * 3.5);
          c.yaw += yawDiff * Math.min(1, safeDt * 4.2);

          c.x += -Math.sin(c.yaw) * c.speed * safeDt;
          c.z += -Math.cos(c.yaw) * c.speed * safeDt;
          c.wheelSpin -= (c.speed / 0.39) * safeDt;
        }
        c.lod.position.set(c.x, c.y, c.z);
        c.lod.rotation.set(0, c.yaw, 0);
        for (let wi = 0; wi < c.wheels.length; wi++) {
          c.wheels[wi].rotation.x = c.wheelSpin;
        }
      }

      // Smooth strobe lightbar flash only within visible range
      const dSqCam = (c.x - camX) * (c.x - camX) + (c.z - camZ) * (c.z - camZ);
      if (dSqCam < 165 * 165) {
        const pulse = Math.sin((elapsedTime + c.flashPhase) * 11.5);
        c.redMat.emissiveIntensity = pulse > 0 ? 2.4 : 0.15;
        c.blueMat.emissiveIntensity = pulse <= 0 ? 2.4 : 0.15;
      }
    }

    // 2. Update 1.92m Iraqi Police Officers (natural sidewalk beats + instanced 60 FPS rendering)
    let nearCount = 0;
    let gogglesCount = 0;
    let capCount = 0;
    let helmCount = 0;
    let farCount = 0;

    for (let i = 0; i < this.officers.length; i++) {
      const o = this.officers[i];
      if (o.isPatrolling) {
        if (o.pauseTimer > 0) {
          o.pauseTimer -= safeDt;
          o.speed = o.speed * Math.max(0, 1 - safeDt * 6);
        } else {
          const tx = o.toEnd ? o.patrolEndX : o.homeX;
          const tz = o.toEnd ? o.patrolEndZ : o.homeZ;
          const dx = tx - o.x;
          const dz = tz - o.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.7) {
            o.toEnd = !o.toEnd;
            o.pauseTimer = 1.6 + (o.id % 3) * 0.7;
          } else {
            const targetYaw = Math.atan2(-dx, -dz);
            let diff = targetYaw - o.yaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            o.yaw += diff * Math.min(1, safeDt * 5.5);
            const targetSpd = 1.85;
            o.speed += (targetSpd - o.speed) * Math.min(1, safeDt * 5.0);
            o.x += -Math.sin(o.yaw) * o.speed * safeDt;
            o.z += -Math.cos(o.yaw) * o.speed * safeDt;
            o.walkPhase += safeDt * o.speed * 2.3;
          }
        }
      }

      const dxCam = o.x - camX;
      const dzCam = o.z - camZ;
      const distSq = dxCam * dxCam + dzCam * dzCam;
      if (distSq > 260 * 260) continue;
      const dot = distSq > 1 ? (dxCam * this._lookDir.x + dzCam * this._lookDir.z) / Math.sqrt(distSq) : 1;
      if (dot < -0.18 && distSq > 22 * 22) continue;

      const isNear = distSq <= 112 * 112;
      if (!isNear) {
        this._dummy.position.set(o.x, o.y, o.z);
        this._dummy.rotation.set(0, o.yaw, 0);
        this._dummy.scale.set(1, 1, 1);
        this._dummy.updateMatrix();
        this.farBodyInst.setMatrixAt(farCount, this._dummy.matrix);
        this.farHelmInst.setMatrixAt(farCount, this._dummy.matrix);
        farCount++;
        continue;
      }

      const moveWeight = o.speed > 0.2 ? THREE.MathUtils.clamp(o.speed / 2.2, 0.15, 0.85) : 0;
      const gait = stepHumanGaitBiomechanics(
        {
          walkPhase: o.walkPhase,
          moveWeight,
          crouchProgress: 0,
          isProne: false,
          collapsed: false,
          elapsedTime,
          phaseOffset: o.phaseOffset,
        },
        this._gaitPose,
      );

      this._dummy.position.set(o.x, o.y + gait.hipBobY, o.z);
      this._dummy.rotation.order = 'YXZ';
      this._dummy.rotation.set(gait.torsoLeanX, o.yaw + gait.torsoTwistY + gait.headScanY * 0.4, gait.torsoRollZ);
      this._dummy.scale.set(1, 1, 1);
      this._dummy.updateMatrix();

      this.bodyInst.setMatrixAt(nearCount, this._dummy.matrix);
      this.vestInst.setMatrixAt(nearCount, this._dummy.matrix);
      this.skinInst.setMatrixAt(nearCount, this._dummy.matrix);
      this.skinInst.setColorAt(nearCount, this._color.setHex(this._skinTints[o.skinTintIdx]));
      this.badgeInst.setMatrixAt(nearCount, this._dummy.matrix);

      if (o.hasGoggles) {
        this.gogglesInst.setMatrixAt(gogglesCount++, this._dummy.matrix);
      }
      if (o.wearsCap) {
        this.capInst.setMatrixAt(capCount++, this._dummy.matrix);
      } else {
        this.helmInst.setMatrixAt(helmCount++, this._dummy.matrix);
      }

      this._legDummy.rotation.order = 'YXZ';
      this._legDummy.position.set(o.x, o.y + 0.92 + gait.hipBobY, o.z);
      this._legDummy.scale.set(1, 1, 1);
      this._legDummy.rotation.set(gait.leftLegX, o.yaw, 0);
      this._legDummy.updateMatrix();
      this.leftLegInst.setMatrixAt(nearCount, this._legDummy.matrix);

      this._legDummy.rotation.set(gait.rightLegX, o.yaw, 0);
      this._legDummy.updateMatrix();
      this.rightLegInst.setMatrixAt(nearCount, this._legDummy.matrix);

      nearCount++;
    }

    this.bodyInst.count = nearCount;
    this.vestInst.count = nearCount;
    this.skinInst.count = nearCount;
    this.gogglesInst.count = gogglesCount;
    this.capInst.count = capCount;
    this.helmInst.count = helmCount;
    this.leftLegInst.count = nearCount;
    this.rightLegInst.count = nearCount;
    this.badgeInst.count = nearCount;
    this.farBodyInst.count = farCount;
    this.farHelmInst.count = farCount;

    if (this.skinInst.instanceColor) this.skinInst.instanceColor.needsUpdate = true;
    for (const inst of [
      this.bodyInst,
      this.vestInst,
      this.skinInst,
      this.gogglesInst,
      this.capInst,
      this.helmInst,
      this.leftLegInst,
      this.rightLegInst,
      this.badgeInst,
      this.farBodyInst,
      this.farHelmInst,
    ]) {
      inst.instanceMatrix.needsUpdate = true;
    }
  }
}
