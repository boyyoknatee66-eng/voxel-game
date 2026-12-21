import * as THREE from 'three';
import { BLOCK, BLOCK_DATA } from './blocks.js';

// The village golem: a bulky guardian of stacked granite-and-moss blocks
// that patrols the village square. It still accepts a list of hostile
// targets to chase and smash (update()'s `ghosts` param — named for the
// original night-hazard mob this was built to fight, now removed), so
// nothing more than passing it an empty list is needed to reuse that chase
// behavior later. With nothing hostile around, it just wanders the square
// like a plain Animal would. Built the same low-poly voxel way as the other
// landmark guardians (world/guardian.js, world/stoneGuardian.js): a
// THREE.Group of unit cubes, legs tagged in userData.legs for the walk
// swing, reusing the stone guardian's granite palette so it reads as part
// of the same "golem" family.

function colorOf(blockId) {
  return BLOCK_DATA[blockId].colors.top;
}

function makeBoxMesh(blockId) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshLambertMaterial({ color: colorOf(blockId) });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const HIP_Y = 4;

export function makeGolemMesh() {
  const group = new THREE.Group();
  const add = (dx, dy, dz, blockId) => {
    const mesh = makeBoxMesh(blockId);
    mesh.position.set(dx + 0.5, dy + 0.5, dz + 0.5);
    group.add(mesh);
  };

  // --- Legs ---
  const legs = [];
  for (const side of [-1, 1]) {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 1.5 + 0.5, HIP_Y, 0.5);
    const segments = [
      [0, BLOCK.STONEG_BODY],
      [1, BLOCK.STONEG_BODY],
      [2, BLOCK.GUARDIAN_MOSS],
      [3, BLOCK.STONEG_BODY],
    ];
    for (const [dy, blockId] of segments) {
      const seg = makeBoxMesh(blockId);
      seg.position.set(0, dy - HIP_Y + 0.5, 0);
      legGroup.add(seg);
    }
    group.add(legGroup);
    legs.push(legGroup);
  }
  group.userData.legs = legs;

  // --- Hips/torso: compact and broad, golem-proportioned. ---
  for (let dx = -1; dx <= 1; dx++) add(dx, 4, 0, BLOCK.STONEG_BODY);
  for (let dy = 5; dy <= 7; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -1; dz <= 0; dz++) add(dx, dy, dz, BLOCK.STONEG_BODY);
    }
  }
  add(-1, 6, 1, BLOCK.GUARDIAN_MOSS);
  add(1, 7, 1, BLOCK.GUARDIAN_MOSS);
  add(0, 5, 1, BLOCK.STONEG_CRYSTAL);

  // --- Shoulders & head. ---
  for (const side of [-1, 1]) add(side * 3, 7, 0, BLOCK.STONEG_BODY_LIGHT);
  for (let dx = -1; dx <= 1; dx++) add(dx, 8, 0, BLOCK.STONEG_BODY_LIGHT);
  add(-1, 8, 1, BLOCK.STONEG_CRYSTAL);
  add(1, 8, 1, BLOCK.STONEG_CRYSTAL);

  // --- Arms: thick, hanging fists ready to smash. ---
  for (const side of [-1, 1]) {
    add(side * 3, 6, 1, BLOCK.STONEG_BODY);
    add(side * 3, 5, 2, BLOCK.STONEG_BODY);
    add(side * 3, 4, 2, BLOCK.STONEG_BODY_LIGHT);
    add(side * 4, 4, 2, BLOCK.STONEG_BODY);
  }

  return group;
}

const SIGHT_RADIUS = 16;
const ATTACK_RANGE = 1.8;
const ATTACK_COOLDOWN = 1.0;
const WANDER_SPEED = 1.2;
const CHASE_SPEED = 3.2;
const WANDER_RADIUS = 10;

/** Patrols near its home point; chases down and smashes the nearest ghost
 * within SIGHT_RADIUS (one hit is enough), otherwise wanders the village
 * square the same way a plain Animal would. */
export class VillageGolem {
  constructor(world, scene, x, z) {
    this.world = world;
    this.scene = scene;
    this.home = new THREE.Vector3(x, 0, z);
    this.position = new THREE.Vector3(x, world.getSurfaceHeight(Math.floor(x), Math.floor(z)), z);
    this.heading = 0;
    this.walkT = Math.random() * 10;
    this.target = null;
    this.idleTime = Math.random() * 2;
    this.attackCooldown = 0;

    this.mesh = makeGolemMesh();
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  _moveToward(tx, tz, speed, dt) {
    const dx = tx - this.position.x;
    const dz = tz - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.05) return dist;
    this.heading = Math.atan2(dx, dz);
    const step = Math.min(dist, speed * dt);
    this.position.x += (dx / dist) * step;
    this.position.z += (dz / dist) * step;
    this.walkT += dt * 6;
    return dist;
  }

  update(dt, ghosts) {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);

    let nearest = null;
    let nearestDist = SIGHT_RADIUS;
    for (const ghost of ghosts) {
      const d = Math.hypot(ghost.position.x - this.position.x, ghost.position.z - this.position.z);
      if (d < nearestDist) {
        nearest = ghost;
        nearestDist = d;
      }
    }

    let moved = false;
    if (nearest) {
      const dist = this._moveToward(nearest.position.x, nearest.position.z, CHASE_SPEED, dt);
      moved = dist > 0.05;
      if (dist < ATTACK_RANGE && this.attackCooldown <= 0) {
        this.attackCooldown = ATTACK_COOLDOWN;
        nearest.takeDamage(99);
      }
    } else if (!this.target) {
      this.idleTime -= dt;
      if (this.idleTime <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * WANDER_RADIUS;
        this.target = new THREE.Vector3(this.home.x + Math.cos(angle) * dist, 0, this.home.z + Math.sin(angle) * dist);
      }
    } else {
      const dist = this._moveToward(this.target.x, this.target.z, WANDER_SPEED, dt);
      moved = dist > 0.05;
      if (dist < 0.2) {
        this.target = null;
        this.idleTime = 1 + Math.random() * 3;
      }
    }

    const groundY = this.world.getSurfaceHeight(Math.floor(this.position.x), Math.floor(this.position.z));
    this.position.y = groundY;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    const legs = this.mesh.userData.legs;
    if (legs) {
      const swing = moved ? Math.sin(this.walkT) * 0.3 : 0;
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

/** Owns every village golem (there may be more than one). */
export class GolemManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.golems = [];
  }

  spawn(x, z) {
    const golem = new VillageGolem(this.world, this.scene, x, z);
    this.golems.push(golem);
    return golem;
  }

  update(dt, ghosts) {
    for (const golem of this.golems) golem.update(dt, ghosts);
  }
}
