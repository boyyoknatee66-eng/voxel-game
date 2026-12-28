import * as THREE from 'three';

// Fireflies: tiny flying insects whose tails glow in the dark. The glow is an
// unlit tail plus an additive halo sprite, not a real light, so dozens of
// them stay cheap to draw. world/animals.js uses this as its 'firefly' type.

// 0 in daylight, 1 at night. main.js sets the target; each firefly eases to it.
let night = 0;
export function setFireflyNight(isNight) {
  night = isNight ? 1 : 0;
}

let haloTexture = null;
function getHaloTexture() {
  if (haloTexture) return haloTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,210,1)');
  g.addColorStop(0.25, 'rgba(210,255,90,0.75)');
  g.addColorStop(1, 'rgba(160,255,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  haloTexture = new THREE.CanvasTexture(canvas);
  return haloTexture;
}

function box(size, material, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(0, y, z);
  return mesh;
}

export function makeFirefly() {
  const group = new THREE.Group();
  const dark = () => new THREE.MeshLambertMaterial({ color: 0x2b2418 });
  const body = box([0.09, 0.08, 0.14], dark(), 0, 0.04);
  const head = box([0.07, 0.07, 0.06], dark(), 0.01, 0.14);
  const tail = box([0.11, 0.1, 0.11], new THREE.MeshBasicMaterial({ color: 0xd8ff4a }), 0, -0.08);

  const wingMat = () => new THREE.MeshLambertMaterial({ color: 0xdfeee8, transparent: true, opacity: 0.6 });
  const wingL = box([0.14, 0.01, 0.08], wingMat(), 0.06, 0.02);
  const wingR = box([0.14, 0.01, 0.08], wingMat(), 0.06, 0.02);
  wingL.position.x = 0.11;
  wingR.position.x = -0.11;

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: getHaloTexture(),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  halo.position.set(0, 0, -0.08);
  halo.raycast = () => {}; // the glow itself can't be punched

  group.add(body, head, tail, wingL, wingR, halo);
  group.userData.wings = [wingL, wingR];

  let time = Math.random() * 10;
  let glow = night;
  const rate = 2 + Math.random() * 2;
  group.userData.animate = (dt) => {
    time += dt;
    glow += (night - glow) * Math.min(1, dt);
    const pulse = 0.65 + 0.35 * Math.sin(time * rate);
    halo.material.opacity = glow * pulse;
    halo.scale.setScalar(0.5 + 0.5 * pulse);
  };
  return group;
}
