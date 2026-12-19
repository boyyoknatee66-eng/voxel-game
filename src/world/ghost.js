import * as THREE from 'three';

// A hostile mob that only shows up at night (see main.js's GhostManager
// usage, driven by the day/night cycle in updateDayNight): a floating,
// slightly translucent pale figure with a tattered hem and glowing eyes,
// no legs — it just hovers and drifts straight toward the player, ignoring
// walls the way a ghost should. Touching the player deals damage on a
// cooldown; a couple of punches (see main.js's tryAttack) or a single hit
// from the village golem (world/golem.js) banishes it for good.

function box(w, h, d, color, x, y, z, opacity = 1) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  return mesh;
}

function makeGhostMesh() {
  const group = new THREE.Group();
  const pale = 0xe8f0ff;
  const eye = 0x2a1030;

  const head = box(0.4, 0.4, 0.4, pale, 0, 0.55, 0, 0.85);
  const body = box(0.5, 0.5, 0.4, pale, 0, 0.1, 0, 0.75);
  // A tattered hem — an uneven cluster instead of a flat bottom edge.
  const hem = [
    [-0.18, -0.2, 0.1], [0.05, -0.28, 0.08], [0.2, -0.18, -0.05],
    [-0.05, -0.3, -0.1], [-0.22, -0.18, -0.08],
  ];
  const hemBoxes = hem.map(([x, y, z]) => box(0.16, 0.16, 0.16, pale, x, y, z, 0.7));
  const eyeL = box(0.06, 0.08, 0.04, eye, -0.1, 0.58, 0.19);
  const eyeR = box(0.06, 0.08, 0.04, eye, 0.1, 0.58, 0.19);

  group.add(head, body, ...hemBoxes, eyeL, eyeR);
  return group;
}

const GHOST_SPEED = 2.2;
const GHOST_HOVER = 1.3;
const GHOST_CONTACT_RADIUS = 1.1;
const GHOST_HIT_COOLDOWN = 1.2;
const GHOST_DAMAGE = 12;

export class Ghost {
  constructor(world, scene, x, z) {
    this.world = world;
    this.scene = scene;
    this.position = new THREE.Vector3(
      x,
      world.getSurfaceHeight(Math.floor(x), Math.floor(z)) + GHOST_HOVER,
      z,
    );
    this.heading = 0;
    this.bobT = Math.random() * 10;
    this.hp = 2;
    this.hitFlash = 0;
    this.hitCooldown = 0;

    this.mesh = makeGhostMesh();
    this.mesh.position.copy(this.position);
    this.mesh.userData.owner = this;
    scene.add(this.mesh);

    // Same "remember each box's real color so a hit can flash it red and
    // then restore it" trick as Animal.takeDamage in world/animals.js.
    this._flashMats = [];
    this.mesh.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.color) {
        this._flashMats.push({ mat: obj.material, color: obj.material.color.clone() });
      }
    });
  }

  takeDamage(amount = 1) {
    this.hp -= amount;
    this.hitFlash = 0.2;
    for (const { mat } of this._flashMats) mat.color.set(0xff3030);
  }

  update(dt, playerPosition, onHitPlayer) {
    this.bobT += dt;
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      if (this.hitFlash <= 0) {
        for (const { mat, color } of this._flashMats) mat.color.copy(color);
      }
    }
    if (this.hitCooldown > 0) this.hitCooldown -= dt;

    const dx = playerPosition.x - this.position.x;
    const dz = playerPosition.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01) {
      this.heading = Math.atan2(dx, dz);
      const step = Math.min(dist, GHOST_SPEED * dt);
      this.position.x += (dx / dist) * step;
      this.position.z += (dz / dist) * step;
    }
    this.position.y = this.world.getSurfaceHeight(Math.floor(this.position.x), Math.floor(this.position.z))
      + GHOST_HOVER + Math.sin(this.bobT * 2) * 0.15;

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    if (dist < GHOST_CONTACT_RADIUS && this.hitCooldown <= 0) {
      this.hitCooldown = GHOST_HIT_COOLDOWN;
      onHitPlayer?.(GHOST_DAMAGE);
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

const MAX_GHOSTS = 5;
const SPAWN_INTERVAL = 4;
const SPAWN_MIN_DIST = 14;
const SPAWN_MAX_DIST = 26;
const DESPAWN_DIST = 70;

/** Spawns ghosts in a ring around the player at night and despawns every
 * one of them (instantly — they're creatures of the dark, no fade-out
 * needed) the moment day breaks, or individually once one wanders too far
 * behind or is struck down to 0 hp. */
export class GhostManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.ghosts = [];
    this.spawnTimer = 0;
  }

  update(dt, playerPosition, isNight, onHitPlayer) {
    if (!isNight) {
      if (this.ghosts.length > 0) this.clear();
      return;
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.ghosts.length < MAX_GHOSTS) {
      this.spawnTimer = SPAWN_INTERVAL;
      const angle = Math.random() * Math.PI * 2;
      const dist = SPAWN_MIN_DIST + Math.random() * (SPAWN_MAX_DIST - SPAWN_MIN_DIST);
      const x = playerPosition.x + Math.cos(angle) * dist;
      const z = playerPosition.z + Math.sin(angle) * dist;
      this.ghosts.push(new Ghost(this.world, this.scene, x, z));
    }

    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const ghost = this.ghosts[i];
      ghost.update(dt, playerPosition, onHitPlayer);
      const dx = ghost.position.x - playerPosition.x;
      const dz = ghost.position.z - playerPosition.z;
      if (Math.hypot(dx, dz) > DESPAWN_DIST || ghost.hp <= 0) {
        ghost.dispose();
        this.ghosts.splice(i, 1);
      }
    }
  }

  clear() {
    for (const ghost of this.ghosts) ghost.dispose();
    this.ghosts = [];
  }
}
