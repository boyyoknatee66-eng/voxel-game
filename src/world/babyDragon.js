import * as THREE from 'three';
import { makePurpleDragon } from './animals.js';

const WANDER_RADIUS = 10;
const WANDER_SPEED = 2.2;
const FOLLOW_DISTANCE = 4;
const FOLLOW_HEIGHT = 2.2;
const FOLLOW_SPEED = 7;
const MAX_HUNGER = 100;
// Fully hungry after about 5 minutes of not being fed. Hunger is flavor —
// it doesn't block riding or following, just how happy a feeding toast
// says the dragon is.
const HUNGER_DECAY_PER_SEC = MAX_HUNGER / 300;
const FEED_AMOUNT = 35;
const FEED_RANGE = 5;
const INTERACT_RANGE = 6;

/**
 * A single tamed baby dragon: hatched from a dragon egg, it wanders near
 * its hatch point until told to follow, and can be ridden. Reuses the
 * adult purple dragon's model at a smaller scale.
 */
export class BabyDragon {
  constructor(world, scene, x, y, z) {
    this.world = world;
    this.scene = scene;

    this.position = new THREE.Vector3(x, y + 1, z);
    this.home = this.position.clone();
    this.heading = 0;
    this.mode = 'wander'; // 'wander' | 'follow' | 'ridden'
    this.hunger = 70;
    this.walkT = Math.random() * 10;
    this.target = null;
    this.idleTime = 1;

    this.mesh = makePurpleDragon();
    this.mesh.scale.setScalar(0.55);
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  distanceTo(point) {
    return this.position.distanceTo(point);
  }

  setMode(mode) {
    this.mode = mode;
    this.target = null;
  }

  /** Feeds the dragon if it's within range of the given point. Returns a
   * short status message to show the player, or null if out of range. */
  feed(fromPoint) {
    if (this.distanceTo(fromPoint) > FEED_RANGE) return null;
    this.hunger = Math.min(MAX_HUNGER, this.hunger + FEED_AMOUNT);
    return this.hunger >= MAX_HUNGER * 0.9
      ? 'ลูกมังกรสีม่วงอิ่มและมีความสุขมาก!'
      : 'ให้อาหารลูกมังกรสีม่วงแล้ว';
  }

  _wander(dt) {
    if (!this.target) {
      this.idleTime -= dt;
      if (this.idleTime <= 0) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * WANDER_RADIUS;
        const gx = Math.floor(this.home.x + Math.cos(angle) * dist);
        const gz = Math.floor(this.home.z + Math.sin(angle) * dist);
        const groundY = this.world.getSurfaceHeight(gx, gz);
        this.target = new THREE.Vector3(gx + 0.5, groundY + 2 + Math.random() * 2, gz + 0.5);
      }
      return;
    }

    const to = this.target.clone().sub(this.position);
    const dist = to.length();
    if (dist < 0.4) {
      this.target = null;
      this.idleTime = 2 + Math.random() * 3;
      return;
    }
    to.normalize();
    this.heading = Math.atan2(to.x, to.z);
    this.position.addScaledVector(to, Math.min(dist, WANDER_SPEED * dt));
  }

  _follow(dt, playerPosition, playerForward) {
    const desired = playerPosition.clone()
      .addScaledVector(playerForward, -FOLLOW_DISTANCE)
      .add(new THREE.Vector3(0, FOLLOW_HEIGHT, 0));
    const to = desired.clone().sub(this.position);
    const dist = to.length();
    if (dist < 0.3) return;
    to.normalize();
    this.heading = Math.atan2(to.x, to.z);
    const speed = FOLLOW_SPEED * (dist > 8 ? 2 : 1);
    this.position.addScaledVector(to, Math.min(dist, speed * dt));
  }

  update(dt, context = {}) {
    this.hunger = Math.max(0, this.hunger - HUNGER_DECAY_PER_SEC * dt);
    this.walkT += dt * 6;

    if (this.mode === 'wander') this._wander(dt);
    else if (this.mode === 'follow' && context.playerPosition) {
      this._follow(dt, context.playerPosition, context.playerForward);
    }
    // 'ridden' mode: the manager drives this.position directly instead —
    // see tickRiddenVisual, called from main.js's own flight controls.

    this._syncVisual();
  }

  /** Called instead of update() while being ridden: the rider (main.js)
   * already moved this.position and set this.heading directly from flight
   * controls, so this only advances the wing-flap animation and copies
   * position/heading onto the mesh. */
  tickRiddenVisual(dt) {
    this.walkT += dt * 6;
    this._syncVisual();
  }

  _syncVisual() {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    const wings = this.mesh.userData.wings;
    if (wings) {
      const flap = Math.sin(this.walkT) * 0.5 + 0.5;
      wings.forEach((wing, i) => {
        wing.rotation.z = (i === 0 ? 1 : -1) * (0.3 + flap * 0.5);
      });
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

/** Owns every hatched baby dragon: spawning, AI updates, and the single
 * one (if any) currently being ridden. */
export class BabyDragonManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.dragons = [];
    this.riding = null;
  }

  spawnAt(x, y, z) {
    const dragon = new BabyDragon(this.world, this.scene, x, y, z);
    this.dragons.push(dragon);
    return dragon;
  }

  /** The nearest dragon within range of a point (for feed/follow/mount
   * commands aimed at "whichever dragon is closest to me"), or null. */
  findNearby(point, maxDist = INTERACT_RANGE) {
    let best = null;
    let bestDist = maxDist;
    for (const dragon of this.dragons) {
      const dist = dragon.distanceTo(point);
      if (dist < bestDist) {
        best = dragon;
        bestDist = dist;
      }
    }
    return best;
  }

  isRiding() {
    return this.riding != null;
  }

  mount(dragon) {
    if (this.riding || !dragon) return false;
    dragon.setMode('ridden');
    this.riding = dragon;
    return true;
  }

  dismount() {
    if (!this.riding) return;
    this.riding.setMode('wander');
    this.riding.home.copy(this.riding.position);
    this.riding = null;
  }

  update(dt, playerPosition, playerForward) {
    for (const dragon of this.dragons) {
      if (dragon.mode === 'ridden') continue; // driven externally while mounted
      dragon.update(dt, { playerPosition, playerForward });
    }
  }
}
