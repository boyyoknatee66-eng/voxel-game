import * as THREE from 'three';
import { BLOCK, isSolid } from './blocks.js';

// The factory's mech: a big robot the player can board, walk around in
// (seen from behind) and use to smash blocks. main.js keeps the player's
// normal walking physics and just moves this model along with them.

const SMASH_COOLDOWN = 0.6;
const EYE_HEIGHT = 1.62;

function box(parent, size, color, x, y, z, glow = false) {
  const Material = glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new Material({ color }));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

// A limb that swings from its top end.
function limb(parent, x, y, size, color) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  box(pivot, size, color, 0, -size[1] / 2, 0);
  parent.add(pivot);
  return pivot;
}

function makeMechMesh() {
  const group = new THREE.Group();
  const steel = 0x8d99a6;
  const dark = 0x3b434d;
  const yellow = 0xf2b705;

  const legs = [-0.5, 0.5].map((x) => {
    const leg = limb(group, x, 1.4, [0.5, 1.4, 0.55], dark);
    box(leg, [0.65, 0.25, 0.85], yellow, 0, -1.28, 0.12);
    return leg;
  });
  box(group, [1.7, 1.3, 1], steel, 0, 2.05, 0);
  box(group, [1.0, 0.25, 1.06], yellow, 0, 1.55, 0);
  box(group, [0.4, 0.4, 0.08], 0x5fe0ff, 0, 2.25, 0.52, true);
  box(group, [0.8, 0.6, 0.7], dark, 0, 3.0, 0);
  box(group, [0.6, 0.18, 0.08], 0xff5a3c, 0, 3.05, 0.37, true);
  const arms = [-1.15, 1.15].map((x) => {
    const arm = limb(group, x, 2.6, [0.45, 1.4, 0.5], steel);
    box(arm, [0.65, 0.55, 0.7], yellow, 0, -1.55, 0);
    return arm;
  });
  return { group, legs, arms };
}

export class Mech {
  constructor(world, scene, x, y, z) {
    this.world = world;
    const { group, legs, arms } = makeMechMesh();
    this.mesh = group;
    this.legs = legs;
    this.arms = arms;
    this.mesh.position.set(x, y, z);
    this.mesh.rotation.y = Math.PI; // face the pond
    scene.add(this.mesh);
    this.piloted = false;
    this.cooldown = 0;
    this.walkT = 0;
    this.swing = 0;
  }

  isNear(pos) {
    return Math.hypot(pos.x - this.mesh.position.x, pos.z - this.mesh.position.z) < 4;
  }

  board(playerPosition) {
    this.piloted = true;
    playerPosition.set(this.mesh.position.x, this.mesh.position.y + EYE_HEIGHT + 0.1, this.mesh.position.z);
  }

  /** Leaves the mech standing a few steps ahead of the player. */
  exit(playerPosition, forward) {
    this.piloted = false;
    const x = playerPosition.x + forward.x * 2.5;
    const z = playerPosition.z + forward.z * 2.5;
    let y = Math.floor(playerPosition.y - EYE_HEIGHT + 0.5);
    while (y > 1 && !isSolid(this.world.getBlock(Math.floor(x), y - 1, Math.floor(z)))) y--;
    this.mesh.position.set(x, y, z);
    for (const part of [...this.legs, ...this.arms]) part.rotation.x = 0;
  }

  /** Follows the pilot and places the camera behind the robot. */
  follow(dt, playerPosition, camera, forward, moving) {
    this.mesh.position.set(playerPosition.x, playerPosition.y - EYE_HEIGHT, playerPosition.z);
    this.mesh.rotation.y = Math.atan2(forward.x, forward.z);
    if (moving) this.walkT += dt * 7;
    const step = moving ? Math.sin(this.walkT) * 0.5 : 0;
    this.legs[0].rotation.x = step;
    this.legs[1].rotation.x = -step;
    this.swing = Math.max(0, this.swing - dt * 3);
    this.arms[0].rotation.x = -step * 0.6 - this.swing * 1.8;
    this.arms[1].rotation.x = step * 0.6 - this.swing * 1.8;

    const view = camera.getWorldDirection(new THREE.Vector3());
    camera.position.copy(playerPosition).addScaledVector(view, -8);
    camera.position.y = Math.max(camera.position.y + 2.5, playerPosition.y);
  }

  update(dt) {
    this.cooldown -= dt;
  }

  /** Smashes the blocks above ground level just ahead and hits any creature
   * there. Returns false while recharging. */
  smash(playerPosition, forward, animals) {
    if (this.cooldown > 0) return false;
    this.cooldown = SMASH_COOLDOWN;
    this.swing = 1;
    const cx = playerPosition.x + forward.x * 2.5;
    const cz = playerPosition.z + forward.z * 2.5;
    const feet = Math.floor(playerPosition.y - EYE_HEIGHT + 0.5);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let dy = 0; dy < 4; dy++) {
          const x = Math.floor(cx) + dx;
          const z = Math.floor(cz) + dz;
          if (this.world.getBlock(x, feet + dy, z) !== BLOCK.AIR) this.world.setBlock(x, feet + dy, z, BLOCK.AIR);
        }
      }
    }
    for (const animal of animals) {
      if (Math.hypot(animal.position.x - cx, animal.position.z - cz) < 3) animal.takeDamage(1);
    }
    return true;
  }
}
