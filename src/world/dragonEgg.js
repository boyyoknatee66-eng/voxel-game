import * as THREE from 'three';
import { BLOCK } from './blocks.js';

// How long the egg needs a purple crystal and purple water nearby,
// continuously, before it hatches.
const HATCH_TIME = 18;
// How far (in blocks) from the egg to look for the crystal/water, in every
// direction — a small area around the egg rather than the exact block.
const CHECK_RADIUS = 2;
const CHECK_DOWN = 1;
const CHECK_UP = 2;

function box(w, h, d, color, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// A simple speckled egg, narrower at the top, sized to sit on one block.
function makeEggMesh() {
  const group = new THREE.Group();
  const shell = box(0.46, 0.4, 0.46, 0xf3e9ff, 0, 0.42, 0);
  const shellTop = box(0.32, 0.26, 0.32, 0xf3e9ff, 0, 0.72, 0);
  const speck1 = box(0.1, 0.09, 0.05, 0x8e3bdb, 0.14, 0.52, 0.19);
  const speck2 = box(0.08, 0.07, 0.05, 0x8e3bdb, -0.13, 0.3, -0.16);
  const speck3 = box(0.08, 0.07, 0.05, 0x6a2fb0, 0.05, 0.78, 0.14);
  group.add(shell, shellTop, speck1, speck2, speck3);
  group.userData.panels = [shell, shellTop];
  return group;
}

class Egg {
  constructor(world, scene, x, y, z) {
    this.world = world;
    this.scene = scene;
    this.blockX = x;
    this.blockY = y;
    this.blockZ = z;
    this.basePosition = new THREE.Vector3(x + 0.5, y, z + 0.5);
    this.progress = 0;
    this.stage = 0; // 0 = fresh, 1 = first crack, 2 = heavy crack
    this.hatched = false;
    this.shakeTime = 0;

    this.mesh = makeEggMesh();
    this.mesh.position.copy(this.basePosition);
    scene.add(this.mesh);
  }

  _conditionsMet() {
    let hasCrystal = false;
    let hasPurpleWater = false;
    for (let dx = -CHECK_RADIUS; dx <= CHECK_RADIUS; dx++) {
      for (let dy = -CHECK_DOWN; dy <= CHECK_UP; dy++) {
        for (let dz = -CHECK_RADIUS; dz <= CHECK_RADIUS; dz++) {
          const id = this.world.getBlock(this.blockX + dx, this.blockY + dy, this.blockZ + dz);
          if (id === BLOCK.CRYSTAL_PURPLE) hasCrystal = true;
          else if (id === BLOCK.WATER_PURPLE) hasPurpleWater = true;
          if (hasCrystal && hasPurpleWater) return true;
        }
      }
    }
    return false;
  }

  update(dt, callbacks) {
    if (this.hatched) return;

    if (!this._conditionsMet()) {
      // Holds its progress rather than losing it, so a brief gap (the
      // player topping up the water, say) doesn't undo earlier cracking.
      this.mesh.rotation.z = 0;
      this.mesh.position.copy(this.basePosition);
      return;
    }

    this.progress += dt;
    this.shakeTime += dt;
    const frac = Math.min(1, this.progress / HATCH_TIME);

    const shake = frac * 0.18;
    this.mesh.rotation.z = Math.sin(this.shakeTime * 14) * shake;
    this.mesh.position.set(
      this.basePosition.x,
      this.basePosition.y + Math.abs(Math.sin(this.shakeTime * 18)) * shake * 0.25,
      this.basePosition.z,
    );

    const newStage = frac > 0.66 ? 2 : frac > 0.3 ? 1 : 0;
    if (newStage !== this.stage) {
      this.stage = newStage;
      const color = newStage === 2 ? 0x8a7aa0 : newStage === 1 ? 0xd3c2ec : 0xf3e9ff;
      for (const panel of this.mesh.userData.panels) panel.material.color.set(color);
      if (newStage === 1) callbacks.onCrack?.('ไข่มังกรเริ่มมีรอยแตก!');
      else if (newStage === 2) callbacks.onCrack?.('ไข่มังกรสั่นและแตกมากขึ้น!');
    }

    if (this.progress >= HATCH_TIME) {
      this.hatched = true;
      this.scene.remove(this.mesh);
      this.mesh.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      callbacks.onHatch?.(this.basePosition.x, this.basePosition.y, this.basePosition.z);
    }
  }
}

/** Tracks every placed dragon egg and checks, each frame, whether each one
 * has a purple crystal and purple water nearby long enough to hatch. */
export class EggManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.eggs = [];
  }

  /** Places a new egg at the given air-cell coordinates (as returned by a
   * block-placement raycast). Returns false (and places nothing) if an egg
   * is already sitting there. */
  placeEgg(x, y, z) {
    if (this.eggs.some((e) => e.blockX === x && e.blockY === y && e.blockZ === z)) return false;
    this.eggs.push(new Egg(this.world, this.scene, x, y, z));
    return true;
  }

  update(dt, callbacks = {}) {
    for (const egg of this.eggs) egg.update(dt, callbacks);
    this.eggs = this.eggs.filter((e) => !e.hatched);
  }
}
