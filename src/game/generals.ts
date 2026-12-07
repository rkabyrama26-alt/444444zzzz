import * as THREE from 'three';
import type { GeneralOrderKind, NationId, SoldierRole } from './types';
import { NATION_SPECS } from './nations';
import { computeRoleDispersedSlot } from './spaceAndForestLogic';
import { attachPhotorealisticHeadFeatures, getPhotorealisticCharacterCache } from './humanCharacters';
import { attachPhotorealisticHeadFeatures, getPhotorealisticCharacterCache } from './humanCharacters';

export interface AlliedGeneralSpec {
  id: string;
  nameAr: string;
  rankAr: string;
  axis: 'north' | 'east' | 'west' | 'south';
  homePos: [number, number, number];
  defaultFacingYaw: number;
}

export const ALLIED_GENERAL_SPECS: ReadonlyArray<AlliedGeneralSpec> = [
  {
    id: 'gen_north_spearhead',
    nameAr: 'اللواء قائد المحور الشمالي',
    rankAr: 'فريق ركن',
    axis: 'north',
    homePos: [-12, 0.04, -36],
    defaultFacingYaw: 0,
  },
  {
    id: 'gen_west_shield',
    nameAr: 'اللواء قائد قاطع الغرب',
    rankAr: 'لواء ركن',
    axis: 'west',
    homePos: [-135, 0.04, -44],
    defaultFacingYaw: Math.PI * 0.5,
  },
  {
    id: 'gen_reserve_mega',
    nameAr: 'اللواء قائد الاحتياط والمدرعات',
    rankAr: 'فريق ركن',
    axis: 'south',
    homePos: [-205, 0.04, 474],
    defaultFacingYaw: 0,
  },
];

export interface GeneralAxisDirective {
  generalId: string;
  targetX: number;
  targetZ: number;
  pointYaw: number;
  order: GeneralOrderKind;
  axisWaypoints: Array<{ x: number; z: number }>;
}

/**
 * Pure Multi-Axis General Command Planner:
 * Instead of random clumping, each General directs troops onto explicit
 * tactical axes (advance, defense perimeter, cover barriers, or flanking pins).
 */
export function planAlliedGeneralDirective(params: {
  general: AlliedGeneralSpec;
  order: GeneralOrderKind;
  designatedX: number | null;
  designatedZ: number | null;
  activeWarNationCenter: { x: number; z: number } | null;
}): GeneralAxisDirective {
  const { general, order, designatedX, designatedZ, activeWarNationCenter } = params;
  const fallbackX = activeWarNationCenter?.x ?? general.homePos[0];
  const fallbackZ = activeWarNationCenter?.z ?? (general.axis === 'north' ? -180 : general.homePos[2] - 48);

  const anchorX = designatedX ?? fallbackX;
  const anchorZ = designatedZ ?? fallbackZ;

  let tx = general.homePos[0];
  let tz = general.homePos[2];
  const axisWaypoints: Array<{ x: number; z: number }> = [];

  if (order === 'advance') {
    tx = anchorX;
    tz = anchorZ;
    axisWaypoints.push(
      { x: anchorX - 28, z: anchorZ + 16 },
      { x: anchorX, z: anchorZ },
      { x: anchorX + 28, z: anchorZ + 16 },
    );
  } else if (order === 'defend') {
    tx = general.homePos[0];
    tz = general.homePos[2] - 12;
    axisWaypoints.push(
      { x: tx - 24, z: tz },
      { x: tx, z: tz - 10 },
      { x: tx + 24, z: tz },
    );
  } else if (order === 'cover') {
    tx = general.homePos[0];
    tz = general.homePos[2] - 18;
    axisWaypoints.push(
      { x: tx - 18, z: tz + 4 },
      { x: tx + 18, z: tz + 4 },
      { x: tx, z: tz - 8 },
    );
  } else {
    // flank_axes
    const flankOffset = general.axis === 'west' ? -42 : general.axis === 'south' ? 42 : 0;
    tx = anchorX + flankOffset;
    tz = anchorZ + 22;
    axisWaypoints.push(
      { x: anchorX - 48, z: anchorZ + 12 },
      { x: anchorX + 48, z: anchorZ + 12 },
      { x: anchorX, z: anchorZ - 18 },
    );
  }

  const dx = tx - general.homePos[0];
  const dz = tz - general.homePos[2];
  const pointYaw = Math.hypot(dx, dz) > 1 ? Math.atan2(-dx, -dz) : general.defaultFacingYaw;

  return {
    generalId: general.id,
    targetX: tx,
    targetZ: tz,
    pointYaw,
    order,
    axisWaypoints,
  };
}

/**
 * Enemy Nation General AI: activates only when war is declared (`atWar = true`),
 * organizes realistic multi-axis counter-attacks or defense lines while never hitting own assets.
 */
export function evaluateEnemyNationGeneralCommand(params: {
  nationId: NationId;
  atWar: boolean;
  palaceHpRatio: number;
  alliedPressurePos: { x: number; z: number } | null;
}): {
  active: boolean;
  order: GeneralOrderKind;
  gatherX: number;
  gatherZ: number;
  flankX: number;
  flankZ: number;
  pointYaw: number;
} {
  const spec = NATION_SPECS.find((n) => n.id === params.nationId) ?? NATION_SPECS[0];
  const [px, , pz] = spec.palacePos;
  if (!params.atWar) {
    return {
      active: false,
      order: 'defend',
      gatherX: px,
      gatherZ: pz + 32,
      flankX: px + 44,
      flankZ: pz + 24,
      pointYaw: 0,
    };
  }

  const pressureX = params.alliedPressurePos?.x ?? spec.borderPos[0];
  const pressureZ = params.alliedPressurePos?.z ?? spec.borderPos[2];
  const order: GeneralOrderKind =
    params.palaceHpRatio < 0.65 ? 'defend' : params.palaceHpRatio < 0.85 ? 'cover' : 'flank_axes';

  const dirX = pressureX - px;
  const dirZ = pressureZ - pz;
  const dist = Math.max(1, Math.hypot(dirX, dirZ));
  const stepOut = order === 'defend' ? 52 : 98;
  const gatherX = px + (dirX / dist) * stepOut;
  const gatherZ = pz + (dirZ / dist) * stepOut;
  const perpX = -dirZ / dist;
  const perpZ = dirX / dist;
  const flankX = gatherX + perpX * 48;
  const flankZ = gatherZ + perpZ * 48;

  return {
    active: true,
    order,
    gatherX,
    gatherZ,
    flankX,
    flankZ,
    pointYaw: Math.atan2(-dirX, -dirZ),
  };
}

/**
 * Generates clean separated deployment plans for a specific soldier role.
 */
export function buildRoleSeparatedDeploymentSlots(params: {
  role: SoldierRole;
  count: number;
  targetX: number;
  targetZ: number;
  facingYaw?: number;
}): Array<{ x: number; z: number; role: SoldierRole }> {
  const count = Math.max(1, Math.min(50, Math.round(params.count)));
  const out: Array<{ x: number; z: number; role: SoldierRole }> = [];
  for (let i = 0; i < count; i++) {
    const slot = computeRoleDispersedSlot({
      role: params.role,
      index: i,
      total: count,
      anchorX: params.targetX,
      anchorZ: params.targetZ,
      facingYaw: params.facingYaw ?? 0,
    });
    out.push({ x: slot.x, z: slot.z, role: params.role });
  }
  return out;
}

export interface GeneralVisualRig {
  group: THREE.Group;
  rightArmPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  headGroup: THREE.Group;
  commandRing: THREE.Mesh;
}

export function buildGeneralOfficerRig(
  faction: 'ally' | 'enemy',
  accentHex = 0x15803d,
): GeneralVisualRig {
  const c = getPhotorealisticCharacterCache();
  const group = new THREE.Group();
  const uniformMat = faction === 'ally' ? c.suitOliveMat : new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.62,
    metalness: 0.14,
  });
  const bootMat = c.leatherShoeMat;
  const skinMat = faction === 'ally' ? c.skinMats[0] : c.skinMats[2];
  const goldMat = c.goldMat;
  const sashMat = new THREE.MeshStandardMaterial({
    color: faction === 'ally' ? 0xce1126 : 0x991b1b,
    roughness: 0.55,
  });

  // Articulated Knees + Boots + Legs (exact 1.92m unified military height: feet at y=0, hip at y=0.90)
  for (const lx of [-0.125, 0.125]) {
    const thigh = new THREE.Mesh(c.thighGeo, uniformMat);
    thigh.scale.set(1.06, 0.96, 1.06);
    thigh.position.set(lx, 0.68, 0);
    thigh.castShadow = true;
    group.add(thigh);
    const calf = new THREE.Mesh(c.calfGeo, uniformMat);
    calf.scale.set(1.04, 0.95, 1.04);
    calf.position.set(lx, 0.31, 0);
    group.add(calf);
    const boot = new THREE.Mesh(c.shoeGeo, bootMat);
    boot.scale.set(1.12, 1.12, 1.12);
    boot.position.set(lx, 0.07, -0.035);
    group.add(boot);
  }

  // Sculpted Officer Tunic + Collar + Red Command Sash + Medal Rack + Gold Belt
  const torso = new THREE.Mesh(c.torsoGeo, uniformMat);
  torso.scale.set(1.02, 0.96, 1.02);
  torso.position.y = 1.24;
  torso.castShadow = true;
  group.add(torso);

  const shirtCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.095, 10), c.shirtCrispMat);
  shirtCollar.position.y = 1.56;
  group.add(shirtCollar);
  const neck = new THREE.Mesh(c.neckGeo, skinMat);
  neck.scale.set(1.02, 0.95, 1.02);
  neck.position.y = 1.62;
  group.add(neck);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.08, 12), bootMat);
  belt.scale.set(1.06, 1.0, 0.74);
  belt.position.y = 0.94;
  group.add(belt);
  const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 10).scale(1.3, 1, 0.9).rotateX(Math.PI / 2), goldMat);
  buckle.position.set(0, 0.94, -0.162);
  group.add(buckle);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.62, 8).scale(1.0, 1.0, 3.2), sashMat);
  sash.rotation.z = 0.38;
  sash.position.set(0, 1.24, 0);
  group.add(sash);

  const chestMedals = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.068, 0.022), c.medalRackMat);
  chestMedals.position.set(-0.11, 1.36, -0.168);
  group.add(chestMedals);

  // Gold Shoulder Epaulettes (distinct 4-star General rank insignia)
  for (const ex of [-0.235, 0.235]) {
    const ep = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.03, 8).scale(1.12, 1, 0.85), sashMat);
    ep.position.set(ex, 1.54, 0);
    group.add(ep);
    for (const px of [-0.032, 0.032]) {
      const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), goldMat);
      pip.position.set(ex + px, 1.562, 0);
      group.add(pip);
    }
  }

  // Anatomical Head + Shared Photorealistic Iraqi Facial Features (front faces -Z) + Officer Peaked Cap
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.71, 0);
  const head = new THREE.Mesh(c.headGeo, skinMat);
  head.scale.setScalar(0.96);
  // Rotate +PI/2 so face canvas UV center (u=0.5) faces -Z!
  head.rotation.y = Math.PI * 0.5;
  headGroup.add(head);

  attachPhotorealisticHeadFeatures(headGroup, {
    facingZ: -1,
    skinVariant: faction === 'ally' ? 1 : 3,
    hairVariant: faction === 'ally' ? 1 : 0,
    withMustache: true,
    withSunglasses: faction === 'ally',
    scale: 0.96,
  });

  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.11, 14), uniformMat);
  capCrown.position.set(0, 0.145, 0.008);
  headGroup.add(capCrown);
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.04, 14), sashMat);
  capBand.position.set(0, 0.085, 0);
  headGroup.add(capBand);
  const capVisor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.152, 0.152, 0.02, 14, 1, false, Math.PI * 0.65, Math.PI * 0.7).scale(1.0, 1.0, 1.38),
    bootMat,
  );
  capVisor.rotation.x = 0.2;
  capVisor.position.set(0, 0.072, -0.038);
  headGroup.add(capVisor);
  const capCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
  capCrest.position.set(0, 0.135, -0.16);
  headGroup.add(capCrest);
  group.add(headGroup);

  // Articulated Left Arm + Right Pointing Arm with Smooth Elbow Joints & Command Baton
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.275, 1.48, 0);
  leftArmPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), uniformMat));
  const lUpper = new THREE.Mesh(c.upperArmGeo, uniformMat);
  lUpper.scale.setScalar(0.95);
  lUpper.position.set(0, -0.13, -0.01);
  lUpper.rotation.x = 0.08;
  leftArmPivot.add(lUpper);
  const lElbow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), uniformMat);
  lElbow.position.set(0, -0.25, -0.02);
  leftArmPivot.add(lElbow);
  const lFore = new THREE.Mesh(c.forearmGeo, uniformMat);
  lFore.scale.setScalar(0.95);
  lFore.position.set(0, -0.32, -0.09);
  lFore.rotation.x = 0.62;
  leftArmPivot.add(lFore);
  const lHand = new THREE.Mesh(c.handGeo, skinMat);
  lHand.scale.setScalar(0.95);
  lHand.position.set(0, -0.41, -0.17);
  leftArmPivot.add(lHand);
  group.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.275, 1.48, 0);
  rightArmPivot.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), uniformMat));
  const rUpper = new THREE.Mesh(c.upperArmGeo, uniformMat);
  rUpper.scale.setScalar(0.95);
  rUpper.position.set(0, -0.13, -0.01);
  rUpper.rotation.x = 0.1;
  rightArmPivot.add(rUpper);
  const rElbow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), uniformMat);
  rElbow.position.set(0, -0.25, -0.02);
  rightArmPivot.add(rElbow);
  const rFore = new THREE.Mesh(c.forearmGeo, uniformMat);
  rFore.scale.setScalar(0.95);
  rFore.position.set(0, -0.32, -0.1);
  rFore.rotation.x = 0.66;
  rightArmPivot.add(rFore);
  const rHand = new THREE.Mesh(c.handGeo, skinMat);
  rHand.scale.setScalar(0.95);
  rHand.position.set(0, -0.42, -0.18);
  rightArmPivot.add(rHand);
  const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.4, 8), goldMat);
  baton.rotation.x = Math.PI / 2;
  baton.position.set(0, -0.42, -0.32);
  rightArmPivot.add(baton);
  group.add(rightArmPivot);

  const commandRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 24),
    new THREE.MeshBasicMaterial({
      color: faction === 'ally' ? 0xfacc15 : 0xef4444,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    }),
  );
  commandRing.rotation.x = -Math.PI / 2;
  commandRing.position.y = 0.06;
  group.add(commandRing);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.frustumCulled = true;
    }
  });

  return { group, rightArmPivot, leftArmPivot, headGroup, commandRing };
}
