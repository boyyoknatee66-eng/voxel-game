import * as THREE from 'three';
import { World } from './world/world.js';
import { Player } from './player/player.js';
import { Interaction } from './player/interaction.js';
import { TouchControls, isTouchDevice } from './player/touch-controls.js';
import { AnimalManager } from './world/animals.js';
import { SPAWN_POINT } from './world/zoo.js';
import { WARP_LINKS, WARP_PAD_RADIUS } from './world/magicForest.js';

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const statsEl = document.getElementById('stats');
const toastEl = document.getElementById('toast');

// --- Renderer / scene / camera -------------------------------------------

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd4ff);
scene.fog = new THREE.Fog(0x9fd4ff, 40, 140);

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  500,
);

// --- Lighting --------------------------------------------------------------

const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(80, 120, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -60;
sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;
sun.shadow.camera.bottom = -60;
sun.shadow.camera.far = 250;
scene.add(sun);
scene.add(sun.target);

const ambient = new THREE.HemisphereLight(0xbfe0ff, 0x4a3a2a, 0.65);
scene.add(ambient);

// --- Day / night cycle -------------------------------------------------
// A full day-night cycle takes DAY_LENGTH seconds. `dayTime` sweeps once
// around that each cycle; sunHeight follows a sine wave from it, so the
// sun rises at dayTime=0, peaks at noon, sets at the midpoint, and the sky
// goes fully dark around "midnight". The sun's light/color, the sky/fog
// color, and the ambient hemisphere light are all interpolated from that
// same single value so everything stays in sync.

const DAY_LENGTH = 300; // seconds per full day+night cycle
let dayTime = DAY_LENGTH * 0.28; // start mid-morning, already bright

const SKY_DAY = new THREE.Color(0x9fd4ff);
const SKY_NIGHT = new THREE.Color(0x0b1026);
const SKY_HORIZON = new THREE.Color(0xff9d6c);
const SUN_DAY = new THREE.Color(0xfff6e0);
const SUN_NIGHT = new THREE.Color(0x8fa8e0);
const AMBIENT_SKY_DAY = new THREE.Color(0xbfe0ff);
const AMBIENT_SKY_NIGHT = new THREE.Color(0x141a33);
const AMBIENT_GROUND_DAY = new THREE.Color(0x4a3a2a);
const AMBIENT_GROUND_NIGHT = new THREE.Color(0x0a0a14);

const _skyColor = new THREE.Color();
const _sunColor = new THREE.Color();
const _ambSkyColor = new THREE.Color();
const _ambGroundColor = new THREE.Color();

function updateDayNight(dt, playerPosition) {
  dayTime = (dayTime + dt) % DAY_LENGTH;
  const t = dayTime / DAY_LENGTH;
  const angle = t * Math.PI * 2;
  const sunHeight = Math.sin(angle); // -1 (midnight) .. 1 (noon)

  const dayFactor = Math.max(0, sunHeight); // 0 at night, 1 at noon
  // A brief warm glow right around sunrise/sunset, on either side of 0.
  const horizonFactor = Math.max(0, 1 - Math.abs(sunHeight) / 0.25);

  _skyColor.copy(SKY_NIGHT).lerp(SKY_DAY, dayFactor).lerp(SKY_HORIZON, horizonFactor * 0.5);
  scene.background = _skyColor;
  scene.fog.color.copy(_skyColor);

  _sunColor.copy(SUN_NIGHT).lerp(SUN_DAY, dayFactor);
  sun.color.copy(_sunColor);
  sun.intensity = 0.12 + dayFactor * 1.3;

  _ambSkyColor.copy(AMBIENT_SKY_NIGHT).lerp(AMBIENT_SKY_DAY, dayFactor);
  _ambGroundColor.copy(AMBIENT_GROUND_NIGHT).lerp(AMBIENT_GROUND_DAY, dayFactor);
  ambient.color.copy(_ambSkyColor);
  ambient.groundColor.copy(_ambGroundColor);
  ambient.intensity = 0.15 + dayFactor * 0.5;

  // The sun (and, past the horizon, the unlit night sky) orbits around the
  // player so it always rises/sets along the same compass direction.
  const sunDistance = 150;
  sun.position.set(
    playerPosition.x + Math.cos(angle) * sunDistance,
    Math.max(sunHeight, -0.2) * 100 + 30,
    playerPosition.z + Math.sin(angle) * sunDistance,
  );
  sun.target.position.copy(playerPosition);

  return dayFactor > 0.08 ? 'Day' : 'Night';
}

// --- Teleporting (warp pads) --------------------------------------------
// Stepping within WARP_PAD_RADIUS of a warp pad's trigger point (see
// world/magicForest.js) instantly moves the player to the linked pad. A
// short cooldown after each warp stops it from immediately bouncing the
// player back before they've walked clear of the arrival point.

let warpCooldown = 0;
let toastTimer = 0;

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('visible');
  toastTimer = 2.5;
}

function teleportTo(x, z) {
  world.ensureLoadedAt(x, z);
  player.spawnAt(x, z);
  camera.position.copy(player.position);
}

function updateWarpPads(dt) {
  if (warpCooldown > 0) {
    warpCooldown -= dt;
    return;
  }
  for (const link of WARP_LINKS) {
    const dx = player.position.x - link.from.x;
    const dz = player.position.z - link.from.z;
    if (Math.hypot(dx, dz) < WARP_PAD_RADIUS) {
      teleportTo(link.arrive.x, link.arrive.z);
      warpCooldown = 1.5;
      showToast(`วาปไปยัง ${link.label}`);
      break;
    }
  }
}

// --- World / player ----------------------------------------------------

// viewDistance is bigger than before so the whole ~200-block zoo island
// (pond + all the exhibit zones) is generated and visible around spawn,
// not just the immediate area.
const world = new World(scene, { viewDistance: 8, seed: 1337 });
const player = new Player(camera, renderer.domElement, world);
scene.add(player.getObject());

// Load the initial ring of chunks before spawning so the player doesn't
// fall through an ungenerated world.
world.streamChunks(0, 0);
world.processBuildQueue();
while (world.buildQueue.length > 0) world.processBuildQueue();
player.spawnAt(SPAWN_POINT.x, SPAWN_POINT.z);

const interaction = new Interaction(scene, camera, world, renderer.domElement);

// --- Animals -----------------------------------------------------------
// The full zoo: land animals in their exhibit zones around the pond,
// aquatic animals in the pond, and insects in the garden zone.

const animals = new AnimalManager(world, scene);
animals.spawnZoo();
animals.spawnMagicForest();

// --- Touch support (phones/tablets, including iPad) ------------------------
// There's no mouse or keyboard on these devices, so pointer lock never
// applies. Instead, tapping the overlay just starts the game, and an
// on-screen joystick/buttons drive movement, look and block interaction.

const touch = isTouchDevice();
if (touch) {
  document.body.classList.add('touch-mode');
  // eslint-disable-next-line no-new
  new TouchControls(player, interaction);
}

// --- Start overlay ---------------------------------------------------------

overlay.addEventListener('click', () => {
  if (touch) {
    player.activateTouch();
    overlay.classList.add('hidden');
  } else {
    player.lock();
  }
});
player.controls.addEventListener('lock', () => overlay.classList.add('hidden'));
player.controls.addEventListener('unlock', () => overlay.classList.remove('hidden'));

// --- Resize ----------------------------------------------------------------

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Main loop ---------------------------------------------------------

const clock = new THREE.Clock();
let frameCount = 0;
let fpsAccum = 0;
let fps = 0;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.1);

  if (player.isActive()) {
    player.update(dt);
    interaction.update();
  }

  world.update(player.position);
  animals.update(dt);

  if (player.isActive()) updateWarpPads(dt);

  // Sweeps the sun across the sky and fades the lighting/sky colors between
  // day and night; also keeps the sun's shadow frustum following the
  // player so shadows stay sharp without covering the whole world.
  const dayPhase = updateDayNight(dt, player.position);

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toastEl.classList.remove('visible');
  }

  renderer.render(scene, camera);

  frameCount++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    fps = Math.round(frameCount / fpsAccum);
    frameCount = 0;
    fpsAccum = 0;
    statsEl.textContent = `FPS: ${fps} | ${dayPhase} | Chunks: ${world.chunks.size} | XYZ: ${player.position.x.toFixed(1)}, ${player.position.y.toFixed(1)}, ${player.position.z.toFixed(1)}`;
  }
}

animate();
