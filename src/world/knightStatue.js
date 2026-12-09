import * as THREE from 'three';

// The knight statue item (see blocks.js's ITEM.KNIGHT_STATUE): a gray
// armored figure that stays an inert decoration unless "awakened" by where
// it's placed (see player/interaction.js's _placeKnightStatue):
//   - placed on stone        -> a Stone Knight that guards the player
//   - placed in water        -> a Water Knight that guards the player and
//                                can warp short distances to catch up
//   - placed anywhere else   -> stays a plain inert statue
//
// Built the same low-poly "voxel" way as the other landmark guardians
// (world/guardian.js, world/stoneGuardian.js): a THREE.Group of unit
// cubes. A humanoid knight in plate armor, distinct in silhouette from
// both of those (bipedal, helmeted, holding a sword and shield), kept
// separate from their block palettes.

function box(w, h, d, color, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// variant: 'stone' (plain gray armor) | 'water' (the same figure recolored
// in blue-teal, awash with its warp ability) | 'inert' (same as stone, used
// for the plain un-awakened statue too).
function palette(variant) {
  if (variant === 'water') {
    return {
      armor: 0x4f8bb0,
      armorDark: 0x2f5c78,
      trim: 0x8fe0e8,
      visor: 0x8fe0e8,
      blade: 0xcdeef2,
    };
  }
  return {
    armor: 0x9aa0a6,
    armorDark: 0x6b7076,
    trim: 0xd9dde0,
    visor: 0x3a3f44,
    blade: 0xd9dde0,
  };
}

function makeKnightMesh(variant) {
  const group = new THREE.Group();
  const c = palette(variant);
  const add = (dx, dy, dz, color) => group.add(box(1, 1, 1, color, dx + 0.5, dy + 0.5, dz + 0.5));

  // --- Feet/boots ---
  const legs = [];
  for (const side of [-1, 1]) {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.3, 1, 0);
    const boot = box(0.3, 1, 0.35, c.armorDark, 0, -0.5, 0);
    legGroup.add(boot);
    group.add(legGroup);
    legs.push(legGroup);
  }
  group.userData.legs = legs;

  // --- Torso: a breastplate with a trim band. ---
  for (let dy = 1; dy <= 2; dy++) {
    add(-0.5, dy, -0.2, c.armor);
  }
  add(-0.5, 2.1, -0.2, c.trim);

  // --- Shoulders ---
  add(-0.85, 2.0, -0.2, c.armorDark);
  add(0.35, 2.0, -0.2, c.armorDark);

  // --- Head: helmet with a dark visor slit. ---
  add(-0.25, 2.3, -0.1, c.armor);
  add(-0.25, 2.3, 0.05, c.visor);

  // --- Arms: one holding a shield, one holding a sword. ---
  add(-0.85, 1.4, -0.2, c.armorDark); // left arm (shield side)
  const shield = box(0.1, 0.7, 0.5, c.trim, -1.05, 1.3, -0.1);
  group.add(shield);

  const swordArm = new THREE.Group();
  swordArm.position.set(0.5, 2.0, -0.2);
  swordArm.add(box(0.3, 0.6, 0.3, c.armorDark, 0, -0.3, 0));
  const blade = box(0.1, 0.9, 0.1, c.blade, 0, -0.9, 0);
  swordArm.add(blade);
  const hilt = box(0.26, 0.14, 0.26, c.armorDark, 0, -0.45, 0);
  swordArm.add(hilt);
  group.add(swordArm);
  group.userData.swordArm = swordArm;

  group.position.y = 0;
  return group;
}

const GUARD_FOLLOW_DISTANCE = 3.5;
const GUARD_SPEED = 3.0;
const WATER_TELEPORT_RANGE = 10;
const WATER_TELEPORT_COOLDOWN = 4;

/** A plain, un-awakened knight statue: just stands where placed. */
export class InertKnightStatue {
  constructor(world, scene, x, y, z) {
    this.world = world;
    this.scene = scene;
    this.mesh = makeKnightMesh('stone');
    this.mesh.position.set(x + 0.5, y, z + 0.5);
    scene.add(this.mesh);
  }

  // No-op: kept so KnightStatueManager can update every entity uniformly.
  update() {}

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }
}

/** An awakened knight guardian: walks to stay near the player. The water
 * variant additionally blinks (short-range warp) to the player's side if it
 * falls too far behind, instead of only walking. */
export class KnightGuardian {
  constructor(world, scene, x, y, z, variant) {
    this.world = world;
    this.scene = scene;
    this.variant = variant; // 'stone' | 'water'

    this.position = new THREE.Vector3(x + 0.5, y, z + 0.5);
    this.heading = 0;
    this.walkT = Math.random() * 10;
    this.teleportCooldown = 0;
    this.pulse = 0;

    this.mesh = makeKnightMesh(variant);
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  distanceTo(point) {
    return this.position.distanceTo(point);
  }

  update(dt, playerPosition) {
    this.walkT += dt * 6;

    const to = new THREE.Vector3(
      playerPosition.x - this.position.x,
      0,
      playerPosition.z - this.position.z,
    );
    const dist = to.length();

    if (this.variant === 'water') {
      this.teleportCooldown = Math.max(0, this.teleportCooldown - dt);
      if (dist > WATER_TELEPORT_RANGE && this.teleportCooldown <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const tx = Math.floor(playerPosition.x + Math.cos(angle) * 2.5);
        const tz = Math.floor(playerPosition.z + Math.sin(angle) * 2.5);
        const ty = this.world.getSurfaceHeight(tx, tz);
        this.position.set(tx + 0.5, ty, tz + 0.5);
        this.teleportCooldown = WATER_TELEPORT_COOLDOWN;
        this.pulse = 0.5;
      }
    }

    if (dist > GUARD_FOLLOW_DISTANCE) {
      to.normalize();
      this.heading = Math.atan2(to.x, to.z);
      const step = Math.min(dist - GUARD_FOLLOW_DISTANCE + 0.1, GUARD_SPEED * dt);
      this.position.addScaledVector(to, step);
    }

    const groundY = this.world.getSurfaceHeight(
      Math.floor(this.position.x),
      Math.floor(this.position.z),
    );
    this.position.y += (groundY - this.position.y) * Math.min(1, 10 * dt);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    if (this.pulse > 0) {
      this.pulse -= dt;
      this.mesh.scale.setScalar(1 + Math.max(0, this.pulse) * 0.6);
    } else if (this.mesh.scale.x !== 1) {
      this.mesh.scale.setScalar(1);
    }

    const legs = this.mesh.userData.legs;
    if (legs && dist > GUARD_FOLLOW_DISTANCE) {
      const swing = Math.sin(this.walkT) * 0.4;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
    }
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }
}

/** Owns every placed knight statue, awakened or not. */
export class KnightStatueManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.entities = [];
  }

  placeInert(x, y, z) {
    const statue = new InertKnightStatue(this.world, this.scene, x, y, z);
    this.entities.push(statue);
    return statue;
  }

  placeStoneGuardian(x, y, z) {
    const guardian = new KnightGuardian(this.world, this.scene, x, y, z, 'stone');
    this.entities.push(guardian);
    return guardian;
  }

  placeWaterGuardian(x, y, z) {
    const guardian = new KnightGuardian(this.world, this.scene, x, y, z, 'water');
    this.entities.push(guardian);
    return guardian;
  }

  update(dt, playerPosition) {
    for (const entity of this.entities) entity.update(dt, playerPosition);
  }
}
