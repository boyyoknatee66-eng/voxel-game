import * as THREE from 'three';

// The visible sun and moon. They ride opposite ends of the same arc, so one
// rises as the other sets. They are drawn far away, ignore fog, and are
// still hidden behind terrain.

const DISTANCE = 300;

function makeSprite(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    fog: false,
  }));
  sprite.scale.setScalar(size);
  return sprite;
}

function glow(ctx, color) {
  const g = ctx.createRadialGradient(32, 32, 12, 32, 32, 32);
  g.addColorStop(0, `rgba(${color},0.6)`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
}

// Square, blocky discs to match the voxel world.
function drawSun(ctx) {
  glow(ctx, '255,200,60');
  ctx.fillStyle = '#ffd83a';
  ctx.fillRect(16, 16, 32, 32);
  ctx.fillStyle = '#fff6b0';
  ctx.fillRect(21, 21, 22, 22);
}

function drawMoon(ctx) {
  glow(ctx, '170,190,255');
  ctx.fillStyle = '#e8ecf5';
  ctx.fillRect(18, 18, 28, 28);
  ctx.fillStyle = '#b4bccd';
  for (const [x, y, s] of [[22, 22, 8], [35, 28, 6], [26, 36, 5], [38, 39, 4]]) ctx.fillRect(x, y, s, s);
}

export class SkyBodies {
  constructor(scene) {
    this.sun = makeSprite(70, drawSun);
    this.moon = makeSprite(56, drawMoon);
    scene.add(this.sun, this.moon);
    this._dir = new THREE.Vector3();
  }

  /** `angle` is the day/night angle: 0 sunrise, PI/2 noon, PI sunset. */
  update(angle, center) {
    // Tilted toward -z so neither body passes straight overhead.
    this._dir.set(Math.cos(angle), Math.sin(angle), -0.45 * Math.abs(Math.sin(angle)) - 0.2).normalize();
    this.sun.position.copy(center).addScaledVector(this._dir, DISTANCE);
    this.sun.visible = Math.sin(angle) > -0.08;

    this._dir.set(-Math.cos(angle), -Math.sin(angle), -0.45 * Math.abs(Math.sin(angle)) - 0.2).normalize();
    this.moon.position.copy(center).addScaledVector(this._dir, DISTANCE);
    this.moon.visible = Math.sin(angle) < 0.08;
  }
}
