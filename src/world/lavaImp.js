import * as THREE from 'three';
import { ISLAND_HEIGHT } from './zoo.js';

// Ember Boxes: squat orange creatures that sit around the Lava Pit's rim
// (see world/zoo.js's LAVA_PIT / world/lavaPit.js) and periodically spit a
// short burst of fire from their mouths. Purely a visual flourish — no
// contact damage and nothing the player needs to dodge, since the player's
// health/damage system was removed (see world/village.js's golem for the
// same "decorative, not hostile" treatment of a mob that looks fearsome).
// Built the same low-poly voxel way as the other creatures (world/animals.js):
// a THREE.Group of unit boxes, stationary rather than wandering.

function box(w, h, d, color, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeEmberBoxMesh() {
  const group = new THREE.Group();
  const shell = 0xe8762a;
  const shellDark = 0xa8481a;
  const mouth = 0x3a1a0f;
  const eye = 0xffd23f;

  const body = box(0.5, 0.42, 0.5, shell, 0, 0.25, 0);
  const lid = box(0.54, 0.1, 0.54, shellDark, 0, 0.5, 0);
  const mouthBox = box(0.26, 0.14, 0.08, mouth, 0, 0.2, 0.25);
  const eyeL = box(0.07, 0.07, 0.04, eye, -0.14, 0.32, 0.25);
  const eyeR = box(0.07, 0.07, 0.04, eye, 0.14, 0.32, 0.25);
  const footL = box(0.14, 0.1, 0.14, shellDark, -0.15, 0.03, 0);
  const footR = box(0.14, 0.1, 0.14, shellDark, 0.15, 0.03, 0);

  group.add(body, lid, mouthBox, eyeL, eyeR, footL, footR);
  return group;
}

function makeFlameMesh() {
  const colors = [0xffcf4a, 0xff8a2a, 0xff5a1a];
  const color = colors[Math.floor(Math.random() * colors.length)];
  // Unlit material, so the fire stays bright at night.
  return new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshBasicMaterial({ color }));
}

const SPIT_INTERVAL_MIN = 3;
const SPIT_INTERVAL_MAX = 6;
const FLAME_LIFE = 0.5;
const FLAME_SPEED_MIN = 2.5;
const FLAME_SPEED_MAX = 4;

/** A single stationary Ember Box that faces a fixed direction and spits a
 * short burst of flame particles every few seconds. */
export class EmberBox {
  constructor(world, scene, x, z, headingDeg = 0) {
    this.world = world;
    this.scene = scene;
    this.position = new THREE.Vector3(x, ISLAND_HEIGHT + 1, z);
    this.heading = (headingDeg * Math.PI) / 180;

    this.mesh = makeEmberBoxMesh();
    this.mesh.position.copy(this.position);
    this.mesh.scale.setScalar(1.8);
    this.mesh.rotation.y = this.heading;
    scene.add(this.mesh);

    this.cooldown = 1 + Math.random() * (SPIT_INTERVAL_MAX - SPIT_INTERVAL_MIN);
    this.flames = [];
  }

  _spit() {
    const dir = new THREE.Vector3(Math.sin(this.heading), 0.12, Math.cos(this.heading));
    const mouthPos = this.position.clone().add(new THREE.Vector3(0, 0.4, 0)).addScaledVector(dir, 0.55);
    for (let i = 0; i < 5; i++) {
      const mesh = makeFlameMesh();
      mesh.position.copy(mouthPos).addScaledVector(dir, i * 0.08);
      this.scene.add(mesh);
      const speed = FLAME_SPEED_MIN + Math.random() * (FLAME_SPEED_MAX - FLAME_SPEED_MIN);
      this.flames.push({
        mesh,
        velocity: dir.clone().multiplyScalar(speed).add(new THREE.Vector3(0, 0.6, 0)),
        life: FLAME_LIFE + Math.random() * 0.2,
        maxLife: FLAME_LIFE + 0.2,
      });
    }
  }

  update(dt) {
    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      this._spit();
      this.cooldown = SPIT_INTERVAL_MIN + Math.random() * (SPIT_INTERVAL_MAX - SPIT_INTERVAL_MIN);
    }

    for (let i = this.flames.length - 1; i >= 0; i--) {
      const f = this.flames[i];
      f.life -= dt;
      f.velocity.y -= dt * 1.5; // a little gravity so the burst arcs down
      f.mesh.position.addScaledVector(f.velocity, dt);
      const t = Math.max(0, f.life / f.maxLife);
      f.mesh.scale.setScalar(0.4 + 0.6 * t);
      if (f.life <= 0) {
        this.scene.remove(f.mesh);
        f.mesh.geometry.dispose();
        f.mesh.material.dispose();
        this.flames.splice(i, 1);
      }
    }
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    for (const f of this.flames) {
      this.scene.remove(f.mesh);
      f.mesh.geometry.dispose();
      f.mesh.material.dispose();
    }
  }
}

/** Owns every Ember Box around the Lava Pit. */
export class EmberBoxManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.boxes = [];
  }

  spawn(x, z, headingDeg = 0) {
    const box = new EmberBox(this.world, this.scene, x, z, headingDeg);
    this.boxes.push(box);
    return box;
  }

  update(dt) {
    for (const box of this.boxes) box.update(dt);
  }
}
