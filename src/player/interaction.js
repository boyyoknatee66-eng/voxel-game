import * as THREE from 'three';
import { BLOCK, HOTBAR, BLOCK_DATA, ITEM, ITEM_DATA } from '../world/blocks.js';

/**
 * Handles pointing at blocks (raycast from camera), the wireframe highlight
 * box, breaking/placing on click, and the hotbar selection UI. The hotbar
 * can hold plain blocks (placed with a simple setBlock) as well as special
 * items — the water bucket and the dragon egg — whose effect is handled
 * here instead (see _useItem).
 */
export class Interaction {
  constructor(scene, camera, world, domElement, hooks = {}) {
    this.scene = scene;
    this.camera = camera;
    this.world = world;
    this.domElement = domElement;
    // hooks.onPlaceEgg(x, y, z): called when the dragon egg item is used.
    // hooks.showToast(text): called for brief on-screen messages (bucket
    // fill/empty, egg placed). Both optional.
    this.hooks = hooks;

    this.selectedIndex = 0;
    this.lookResult = null;
    // null when empty, otherwise the BLOCK id of the liquid it holds.
    this.bucketContents = null;

    const highlightGeo = new THREE.BoxGeometry(1.002, 1.002, 1.002);
    const highlightEdges = new THREE.EdgesGeometry(highlightGeo);
    this.highlight = new THREE.LineSegments(
      highlightEdges,
      new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 }),
    );
    this.highlight.visible = false;
    scene.add(this.highlight);

    this._bindEvents();
    this._buildHud();
  }

  _bindEvents() {
    this.domElement.addEventListener('mousedown', (e) => {
      if (document.pointerLockElement !== this.domElement) return;
      if (this.hooks.canInteract && !this.hooks.canInteract()) return;
      if (e.button === 0) this.breakBlock();
      if (e.button === 2) this.placeBlock();
    });

    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      // Digit keys 1-9 pick slots 1-9; "0" picks the 10th slot, matching
      // how a real keyboard numbers its top row.
      const n = e.key === '0' ? 10 : parseInt(e.key, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= HOTBAR.length) {
        this.selectedIndex = n - 1;
        this._refreshHud();
      }
    });

    window.addEventListener('wheel', (e) => {
      const dir = Math.sign(e.deltaY);
      this.selectedIndex = (this.selectedIndex + dir + HOTBAR.length) % HOTBAR.length;
      this._refreshHud();
    });
  }

  _buildHud() {
    this.hud = document.getElementById('hud');
    this.hud.innerHTML = '';
    this.slots = HOTBAR.map((entry, i) => {
      const el = document.createElement('div');
      el.className = 'slot';
      el.textContent = `${(i + 1) % 10}`;
      // Works for both mouse clicks and touch taps, so the hotbar is
      // selectable without a keyboard on phones/tablets.
      el.addEventListener('click', () => {
        this.selectedIndex = i;
        this._refreshHud();
      });
      this.hud.appendChild(el);
      return el;
    });
    this._refreshHud();
  }

  _paintSlot(el, entry) {
    if (entry.kind === 'block') {
      const data = BLOCK_DATA[entry.id];
      el.title = data.name;
      el.style.background = `#${data.colors.top.toString(16).padStart(6, '0')}`;
      return;
    }

    const data = ITEM_DATA[entry.id];
    let color = data.color;
    let title = data.name;
    if (entry.id === ITEM.BUCKET && this.bucketContents != null) {
      const liquid = BLOCK_DATA[this.bucketContents];
      color = liquid.colors.top;
      title = `${data.name} (${liquid.name})`;
    }
    el.title = title;
    el.style.background = `#${color.toString(16).padStart(6, '0')}`;
  }

  _refreshHud() {
    this.slots.forEach((el, i) => {
      el.classList.toggle('active', i === this.selectedIndex);
      // Repainted every refresh (not just once) so a filled bucket's color
      // updates live without rebuilding the whole hotbar.
      this._paintSlot(el, HOTBAR[i]);
    });
  }

  get selectedEntry() {
    return HOTBAR[this.selectedIndex];
  }

  update() {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const origin = this.camera.getWorldPosition(new THREE.Vector3());

    this.lookResult = this.world.raycast(origin, dir, 6);

    if (this.lookResult) {
      const { x, y, z } = this.lookResult.block;
      this.highlight.position.set(x + 0.5, y + 0.5, z + 0.5);
      this.highlight.visible = true;
    } else {
      this.highlight.visible = false;
    }
  }

  breakBlock() {
    if (this.hooks.canInteract && !this.hooks.canInteract()) return;
    if (!this.lookResult) return;
    const { x, y, z } = this.lookResult.block;
    this.world.setBlock(x, y, z, BLOCK.AIR);
  }

  placeBlock() {
    if (this.hooks.canInteract && !this.hooks.canInteract()) return;
    const entry = this.selectedEntry;
    if (entry.kind === 'block') {
      if (!this.lookResult) return;
      const { x, y, z } = this.lookResult.placeAt;
      this.world.setBlock(x, y, z, entry.id);
    } else {
      this._useItem(entry);
    }
  }

  _useItem(entry) {
    if (entry.id === ITEM.BUCKET) this._useBucket();
    else if (entry.id === ITEM.DRAGON_EGG) this._placeEgg();
  }

  // An empty bucket aimed at any liquid (water, purple water, ...) scoops
  // it up; a full bucket aimed at an open block pours it back out. Works
  // on every liquid in the game generically (see World.sampleLiquid),
  // rather than being hardcoded to plain water.
  _useBucket() {
    if (this.bucketContents == null) {
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      const origin = this.camera.getWorldPosition(new THREE.Vector3());
      const liquid = this.world.sampleLiquid(origin, dir, 6);
      if (!liquid) return;
      this.bucketContents = liquid.id;
      this._refreshHud();
      this.hooks.showToast?.(`ตักน้ำ: ${BLOCK_DATA[liquid.id].name}`);
    } else {
      if (!this.lookResult) return;
      const { x, y, z } = this.lookResult.placeAt;
      this.world.setBlock(x, y, z, this.bucketContents);
      this.hooks.showToast?.(`เทน้ำ: ${BLOCK_DATA[this.bucketContents].name}`);
      this.bucketContents = null;
      this._refreshHud();
    }
  }

  _placeEgg() {
    if (!this.lookResult) return;
    const { x, y, z } = this.lookResult.placeAt;
    const placed = this.hooks.onPlaceEgg?.(x, y, z);
    if (placed) this.hooks.showToast?.('วางไข่มังกรแล้ว');
  }
}
