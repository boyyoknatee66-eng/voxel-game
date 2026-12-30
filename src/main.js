import * as THREE from 'three';
import { World } from './world/world.js';
import { Player } from './player/player.js';
import { Interaction } from './player/interaction.js';
import { TouchControls, isTouchDevice } from './player/touch-controls.js';
import { AnimalManager } from './world/animals.js';
import { SPAWN_POINT, VILLAGE, BLUE_MEADOW, LAVA_PIT, ISLAND_HEIGHT, FACTORY, MECH_PAD } from './world/zoo.js';
import { WARP_LINKS, WARP_PAD_RADIUS } from './world/magicForest.js';
import { EggManager } from './world/dragonEgg.js';
import { BabyDragonManager } from './world/babyDragon.js';
import { KnightStatueManager } from './world/knightStatue.js';
import { SkyBodies } from './world/skyBodies.js';
import { setFireflyNight } from './world/firefly.js';
import { buildFactory, isInsideFactory } from './world/factory.js';
import { Mech } from './world/mech.js';
import { buildVillage } from './world/village.js';
import { GolemManager } from './world/golem.js';
import { buildBlueMeadow } from './world/blueMeadow.js';
import { buildLavaPit } from './world/lavaPit.js';
import { EmberBoxManager } from './world/lavaImp.js';
import { BLOCK, BLOCK_DATA, isSolid } from './world/blocks.js';

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const statsEl = document.getElementById('stats');
const toastEl = document.getElementById('toast');
const dragonHintEl = document.getElementById('dragon-hint');
const formHintEl = document.getElementById('form-hint');
const formMenuEl = document.getElementById('form-menu');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');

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

const skyBodies = new SkyBodies(scene);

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
  skyBodies.update(angle, playerPosition);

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

// --- Dragon eggs & baby dragons ------------------------------------------
// A dragon egg (placed from the hotbar) hatches once a purple crystal and
// purple water both sit near it long enough (see world/dragonEgg.js). The
// hatched baby dragon (world/babyDragon.js) can then be fed, told to
// follow, or ridden.

const eggManager = new EggManager(world, scene);
const dragonManager = new BabyDragonManager(world, scene);

// --- Knight statues -------------------------------------------------------
// A knight statue (placed from the hotbar) stays a plain decoration unless
// it's awakened by where it lands: on stone it becomes a Stone Knight that
// guards the player, in water a Water Knight that guards the player and can
// warp short distances to catch up (see world/knightStatue.js).

const knightManager = new KnightStatueManager(world, scene);

function placeKnightStatue(x, y, z, belowId, liquidId) {
  if (liquidId != null) {
    knightManager.placeWaterGuardian(x, y, z);
    showToast('รูปปั้นอัศวินตื่นขึ้น กลายเป็นอัศวินน้ำที่ปกป้องคุณ!');
  } else if (belowId === BLOCK.STONE) {
    knightManager.placeStoneGuardian(x, y, z);
    showToast('รูปปั้นอัศวินตื่นขึ้น กลายเป็นอัศวินหินที่ปกป้องคุณ!');
  } else {
    knightManager.placeInert(x, y, z);
  }
  return true;
}

// --- Earthworms ------------------------------------------------------------
// Digging dirt has a small chance of turning up an earthworm right where it
// was dug (see player/interaction.js's onDigDirt hook) — it's never placed
// in the insect/bug zone the way the zoo's other bugs are.
const EARTHWORM_DIG_CHANCE = 0.12;

function onDigDirt(x, y, z) {
  if (Math.random() > EARTHWORM_DIG_CHANCE) return;
  animals.spawnEarthwormAt(x, z);
  showToast('ขุดเจอไส้เดือน!');
}

// Drillmaw form's power: every block it breaks takes a 3x3x3 chunk of
// surrounding blocks out with it, like a drill punching through rock
// (see onBlockBroken below and the 'drillmaw' case in setPlayerForm).
const DRILL_RADIUS = 1;

function drillBreakAround(cx, cy, cz) {
  for (let dx = -DRILL_RADIUS; dx <= DRILL_RADIUS; dx++) {
    for (let dy = -DRILL_RADIUS; dy <= DRILL_RADIUS; dy++) {
      for (let dz = -DRILL_RADIUS; dz <= DRILL_RADIUS; dz++) {
        if (dx === 0 && dy === 0 && dz === 0) continue; // already broken
        const x = cx + dx, y = cy + dy, z = cz + dz;
        if (world.getBlock(x, y, z) !== BLOCK.AIR) world.setBlock(x, y, z, BLOCK.AIR);
      }
    }
  }
}

function onBlockBroken(x, y, z) {
  if (hasForm('drillmaw')) drillBreakAround(x, y, z);
}

// --- Transform forms --------------------------------------------------
// The Transform Band (hotbar item) opens a menu to pick a form: plain
// human, a flying dragon form, a faster/higher-jumping knight form, or six
// original power-type forms of this game's own design (Cosmic, Voltfin,
// Drillmaw, Frostwing, Synaptix, Rollguard). Switching is instant and
// unlimited — no cooldown, no charge count — though each form's own special
// ability (Z / X / N / L / P / breaking blocks) has its own short cooldown
// so it can't be spammed every frame.

const FORM_LABELS = {
  human: null,
  dragon: 'ร่างมังกร: WASD บิน, Space ขึ้น, Shift ลง — กดไอเทมสร้อยข้อมือเพื่อเปลี่ยนร่าง',
  knight: 'ร่างอัศวิน: เคลื่อนที่เร็วขึ้นและกระโดดสูงขึ้น',
  cosmic: 'ร่างคอสมิค: บินได้ — กด Z เพื่อหยุดเวลาสิ่งมีชีวิตรอบตัวชั่วคราว',
  voltfin: 'ร่างโวลต์ฟิน: บินเร็วที่สุด — กด X เพื่อปล่อยแสงไฟฟ้าสว่างวาบรอบตัว',
  drillmaw: 'ร่างดริลมอว์: แรงและกระโดดสูง — ทุบบล็อกแตกเป็นพื้นที่กว้างรอบจุดที่ทุบ',
  frostwing: 'ร่างฟรอสต์วิง: บินได้ — กด N เพื่อปล่อยไอเย็นแช่แข็งสัตว์รอบตัวชั่วคราว',
  synaptix: 'ร่างซินแนปติกซ์: ว่องไวกว่าปกติ — กด L เพื่อปล่อยคลื่นพลังผลักสัตว์รอบตัวออกไป',
  rollguard: 'ร่างโรลการ์ด: แข็งแกร่งและเร็วขึ้น — กด P เพื่อพุ่งทำลายบล็อกเป็นแนวตรงหน้า',
};

const FLIGHT_SPEEDS = { dragon: 9, cosmic: 9, voltfin: 13, frostwing: 10 };
// [walk speed, jump] multipliers for the forms that stay on the ground.
const GROUND_MOVES = { knight: [1.5, 1.3], drillmaw: [1.25, 1.1], synaptix: [1.1, 1], rollguard: [1.3, 0.9] };
const FORM_NAMES = {
  dragon: 'มังกร', knight: 'อัศวิน', cosmic: 'คอสมิค', voltfin: 'โวลต์ฟิน',
  drillmaw: 'ดริลมอว์', frostwing: 'ฟรอสต์วิง', synaptix: 'ซินแนปติกซ์', rollguard: 'โรลการ์ด',
};
const FUSION_KEYS = {
  KeyG: 'dragon', KeyK: 'knight', KeyC: 'cosmic', KeyV: 'voltfin',
  KeyM: 'drillmaw', KeyB: 'frostwing', KeyI: 'synaptix', KeyO: 'rollguard',
};

let playerForm = 'human';
let fusion = []; // the two forms combined while playerForm is 'fusion'
const formParts = () => (playerForm === 'fusion' ? fusion : [playerForm]);
const hasForm = (form) => formParts().includes(form);
let formMenuOpen = false;
let freezeTimer = 0; // > 0 while Cosmic's time-freeze is active
let freezeCooldown = 0;
let voltPulseTimer = 0; // > 0 while Voltfin's light pulse is active
let voltPulseCooldown = 0;
let voltPulseLight = null;
let frostCooldown = 0;
let frostLightTimer = 0; // > 0 while Frostwing's chill-pulse flash is visible
let frostLight = null;
let shieldCooldown = 0;
let shieldLightTimer = 0; // > 0 while Synaptix's push-pulse flash is visible
let shieldLight = null;
let ramCooldown = 0;

const btnFreeze = document.getElementById('btn-freeze');
const btnPulse = document.getElementById('btn-pulse');
const btnFrost = document.getElementById('btn-frost');
const btnShield = document.getElementById('btn-shield');
const btnRam = document.getElementById('btn-ram');

function closeFormMenu() {
  formMenuOpen = false;
  formMenuEl.classList.remove('visible');
}

function openFormMenu() {
  if (mech.piloted) return;
  formMenuOpen = true;
  formMenuEl.classList.add('visible');
}

function setPlayerForm(form) {
  if (form === playerForm && form !== 'fusion') {
    closeFormMenu();
    return;
  }
  playerForm = form;
  player.velocity.set(0, 0, 0);
  // Leaving a form mid-ability shouldn't leave its effects dangling.
  freezeTimer = 0;
  if (voltPulseLight) {
    scene.remove(voltPulseLight);
    voltPulseLight = null;
  }
  voltPulseTimer = 0;
  if (frostLight) {
    scene.remove(frostLight);
    frostLight = null;
  }
  frostLightTimer = 0;
  if (shieldLight) {
    scene.remove(shieldLight);
    shieldLight = null;
  }
  shieldLightTimer = 0;
  if (form === 'fusion') {
    showToast(`รวมร่างสำเร็จ: ${fusion.map((f) => FORM_NAMES[f]).join(' + ')}`);
  } else if (form === 'human') {
    showToast('กลับเป็นร่างมนุษย์แล้ว');
  } else if (form === 'dragon') {
    showToast('แปลงร่างเป็นมังกร! บินได้แล้ว');
  } else if (form === 'knight') {
    showToast('แปลงร่างเป็นอัศวิน! เร็วและกระโดดสูงขึ้น');
  } else if (form === 'cosmic') {
    showToast('แปลงร่างเป็นคอสมิค! บินได้และหยุดเวลาได้');
  } else if (form === 'voltfin') {
    showToast('แปลงร่างเป็นโวลต์ฟิน! บินเร็วและปล่อยไฟฟ้าได้');
  } else if (form === 'drillmaw') {
    showToast('แปลงร่างเป็นดริลมอว์! พลังสว่านทำลายบล็อกเป็นวงกว้าง');
  } else if (form === 'frostwing') {
    showToast('แปลงร่างเป็นฟรอสต์วิง! บินได้และแช่แข็งสัตว์รอบตัวได้');
  } else if (form === 'synaptix') {
    showToast('แปลงร่างเป็นซินแนปติกซ์! ว่องไวและผลักสัตว์ออกไปได้');
  } else if (form === 'rollguard') {
    showToast('แปลงร่างเป็นโรลการ์ด! แข็งแกร่งและพุ่งทำลายบล็อกได้');
  }
  const hint = form === 'fusion'
    ? `ร่างรวม ${fusion.map((f) => FORM_NAMES[f]).join(' + ')} — ใช้ความสามารถได้ทั้งสองร่าง`
    : FORM_LABELS[form];
  if (hint) {
    formHintEl.textContent = hint;
    formHintEl.classList.add('visible');
  } else {
    formHintEl.classList.remove('visible');
  }
  // The ability buttons are keyboard-only otherwise (Z/X/N/L/P) — these touch
  // equivalents (see #btn-freeze/#btn-pulse/#btn-frost/#btn-shield/#btn-ram
  // below) only make sense to show while the matching form is actually
  // active.
  // A fused form can have two ability buttons, so stack the visible ones.
  let slot = 0;
  for (const [button, name] of [
    [btnFreeze, 'cosmic'], [btnPulse, 'voltfin'], [btnFrost, 'frostwing'],
    [btnShield, 'synaptix'], [btnRam, 'rollguard'],
  ]) {
    const visible = hasForm(name);
    button.classList.toggle('visible', visible);
    button.style.bottom = visible ? `calc(env(safe-area-inset-bottom) + ${200 + 62 * slot++}px)` : '';
  }
  closeFormMenu();
}

for (const optionEl of formMenuEl.querySelectorAll('.form-option[data-form]')) {
  optionEl.addEventListener('click', () => setPlayerForm(optionEl.dataset.form));
  // Touch devices have no pointer lock to worry about, so a direct tap
  // works immediately; 'click' alone can be sluggish on some mobile
  // browsers, so touchend covers it too.
  optionEl.addEventListener('touchend', (e) => {
    e.preventDefault();
    setPlayerForm(optionEl.dataset.form);
  });
}

// Esc closes the menu on a keyboard; this button is the equivalent for a
// touch/tablet player with no keyboard to press Esc on.
const formMenuCloseEl = document.getElementById('form-menu-close');
formMenuCloseEl.addEventListener('click', closeFormMenu);
formMenuCloseEl.addEventListener('touchend', (e) => {
  e.preventDefault();
  closeFormMenu();
});

window.addEventListener('keydown', (e) => {
  if (!formMenuOpen || fusionOpen || !player.isActive()) return;
  if (e.code === 'KeyH') setPlayerForm('human');
  else if (e.code === 'KeyG') setPlayerForm('dragon');
  else if (e.code === 'KeyK') setPlayerForm('knight');
  else if (e.code === 'KeyC') setPlayerForm('cosmic');
  else if (e.code === 'KeyV') setPlayerForm('voltfin');
  else if (e.code === 'KeyM') setPlayerForm('drillmaw');
  else if (e.code === 'KeyB') setPlayerForm('frostwing');
  else if (e.code === 'KeyI') setPlayerForm('synaptix');
  else if (e.code === 'KeyO') setPlayerForm('rollguard');
  else if (e.code === 'Escape') closeFormMenu();
});

// Each special-power form's own ability — Z/X on a keyboard, or the
// #btn-freeze/#btn-pulse touch buttons on a tablet/phone with no keyboard
// (see the setPlayerForm visibility toggle above and the button bindings
// below) — only live while that form is active and its short cooldown (not
// the unlimited form-switching itself) has elapsed.
const FREEZE_DURATION = 4;
const FREEZE_COOLDOWN = 6;
const VOLT_PULSE_DURATION = 1.2;
const VOLT_PULSE_COOLDOWN = 3;

function triggerFreeze() {
  if (formMenuOpen || !player.isActive()) return;
  if (!hasForm('cosmic') || freezeCooldown > 0) return;
  freezeTimer = FREEZE_DURATION;
  freezeCooldown = FREEZE_COOLDOWN;
  showToast('หยุดเวลา! สิ่งมีชีวิตรอบตัวหยุดนิ่งชั่วคราว');
}

function triggerVoltPulse() {
  if (formMenuOpen || !player.isActive()) return;
  if (!hasForm('voltfin') || voltPulseCooldown > 0) return;
  voltPulseTimer = VOLT_PULSE_DURATION;
  voltPulseCooldown = VOLT_PULSE_COOLDOWN;
  if (!voltPulseLight) {
    voltPulseLight = new THREE.PointLight(0x9fe8ff, 3, 16, 2);
    scene.add(voltPulseLight);
  }
  showToast('ปล่อยไฟฟ้า!');
}

// Frostwing's chill pulse: every animal within FROST_RADIUS gets its own
// frostTimer set (see world/animals.js's Animal.update), freezing just the
// nearby creatures in place for a few seconds rather than pausing the whole
// world the way Cosmic's time-freeze does.
const FROST_RADIUS = 10;
const FROST_DURATION = 5;
const FROST_COOLDOWN = 7;
const FROST_LIGHT_DURATION = 1.0;

function triggerFrost() {
  if (formMenuOpen || !player.isActive()) return;
  if (!hasForm('frostwing') || frostCooldown > 0) return;
  frostCooldown = FROST_COOLDOWN;
  for (const animal of animals.animals) {
    const dx = animal.position.x - player.position.x;
    const dz = animal.position.z - player.position.z;
    if (Math.hypot(dx, dz) <= FROST_RADIUS) animal.frostTimer = FROST_DURATION;
  }
  frostLightTimer = FROST_LIGHT_DURATION;
  if (!frostLight) {
    frostLight = new THREE.PointLight(0xbfe8ff, 3, 18, 2);
    scene.add(frostLight);
  }
  showToast('ปล่อยไอเย็น! สัตว์รอบตัวแข็งตัวชั่วคราว');
}

// Synaptix's push-pulse: an instant knockback — every animal within
// SHIELD_RADIUS gets a new wander target pushed straight away from the
// player (see world/animals.js — setting .target directly works the same
// way the animal's own AI sets it).
const SHIELD_RADIUS = 8;
const SHIELD_PUSH = 6;
const SHIELD_COOLDOWN = 6;
const SHIELD_LIGHT_DURATION = 0.6;

function triggerShield() {
  if (formMenuOpen || !player.isActive()) return;
  if (!hasForm('synaptix') || shieldCooldown > 0) return;
  shieldCooldown = SHIELD_COOLDOWN;
  for (const animal of animals.animals) {
    const dx = animal.position.x - player.position.x;
    const dz = animal.position.z - player.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0 && dist <= SHIELD_RADIUS) {
      const nx = dx / dist, nz = dz / dist;
      animal.target = new THREE.Vector3(
        animal.position.x + nx * SHIELD_PUSH,
        0,
        animal.position.z + nz * SHIELD_PUSH,
      );
    }
  }
  shieldLightTimer = SHIELD_LIGHT_DURATION;
  if (!shieldLight) {
    shieldLight = new THREE.PointLight(0xffffff, 3, 14, 2);
    scene.add(shieldLight);
  }
  showToast('ปล่อยคลื่นพลัง! สัตว์รอบตัวถูกผลักออกไป');
}

// Rollguard's ram: breaks a 3x3x3 patch of blocks just in front of where
// the player is facing, like a battering ram punching through in one shot
// (compare drillBreakAround above, which centers on a block already broken
// by a normal swing instead of a point out ahead of the player).
const RAM_REACH = 2.2;
const RAM_RADIUS = 1;
const RAM_COOLDOWN = 5;
const _ramForward = new THREE.Vector3();

function triggerRam() {
  if (formMenuOpen || !player.isActive()) return;
  if (!hasForm('rollguard') || ramCooldown > 0) return;
  ramCooldown = RAM_COOLDOWN;
  camera.getWorldDirection(_ramForward);
  _ramForward.y = 0;
  if (_ramForward.lengthSq() < 0.0001) _ramForward.set(0, 0, 1);
  else _ramForward.normalize();
  const cx = Math.round(player.position.x + _ramForward.x * RAM_REACH);
  const cz = Math.round(player.position.z + _ramForward.z * RAM_REACH);
  const cy = Math.round(player.position.y - 1);
  for (let dx = -RAM_RADIUS; dx <= RAM_RADIUS; dx++) {
    for (let dy = -RAM_RADIUS; dy <= RAM_RADIUS; dy++) {
      for (let dz = -RAM_RADIUS; dz <= RAM_RADIUS; dz++) {
        const x = cx + dx, y = cy + dy, z = cz + dz;
        if (world.getBlock(x, y, z) !== BLOCK.AIR) world.setBlock(x, y, z, BLOCK.AIR);
      }
    }
  }
  showToast('พุ่งทำลาย! บล็อกตรงหน้าแตกกระจาย');
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyZ') triggerFreeze();
  else if (e.code === 'KeyX') triggerVoltPulse();
  else if (e.code === 'KeyN') triggerFrost();
  else if (e.code === 'KeyL') triggerShield();
  else if (e.code === 'KeyP') triggerRam();
});

btnFreeze.addEventListener('click', triggerFreeze);
btnFreeze.addEventListener('touchend', (e) => { e.preventDefault(); triggerFreeze(); });
btnPulse.addEventListener('click', triggerVoltPulse);
btnPulse.addEventListener('touchend', (e) => { e.preventDefault(); triggerVoltPulse(); });
btnFrost.addEventListener('click', triggerFrost);
btnFrost.addEventListener('touchend', (e) => { e.preventDefault(); triggerFrost(); });
btnShield.addEventListener('click', triggerShield);
btnShield.addEventListener('touchend', (e) => { e.preventDefault(); triggerShield(); });
btnRam.addEventListener('click', triggerRam);
btnRam.addEventListener('touchend', (e) => { e.preventDefault(); triggerRam(); });

const interaction = new Interaction(scene, camera, world, renderer.domElement, {
  showToast,
  onPlaceEgg: (x, y, z) => eggManager.placeEgg(x, y, z),
  onPlaceStatue: placeKnightStatue,
  onDigDirt,
  onBlockBroken,
  onOpenFormMenu: openFormMenu,
  canInteract: () => !dragonManager.isRiding() && !formMenuOpen,
  tryAttack: () => (mech.piloted ? smashWithMech() : tryAttack()),
});

function findDragonNearPlayer() {
  return dragonManager.findNearby(player.position, 6);
}

function feedNearestDragon() {
  if (dragonManager.isRiding()) return;
  const dragon = findDragonNearPlayer();
  if (!dragon) {
    showToast('ไม่มีลูกมังกรอยู่ใกล้ๆ');
    return;
  }
  const msg = dragon.feed(player.position);
  if (msg) showToast(msg);
}

function toggleFollowNearestDragon() {
  if (dragonManager.isRiding()) return;
  const dragon = findDragonNearPlayer();
  if (!dragon) {
    showToast('ไม่มีลูกมังกรอยู่ใกล้ๆ');
    return;
  }
  if (dragon.mode === 'follow') {
    dragon.setMode('wander');
    showToast('ลูกมังกรสีม่วงจะเดินเล่นอิสระ');
  } else {
    dragon.setMode('follow');
    showToast('ลูกมังกรสีม่วงจะบินตามคุณ');
  }
}

function toggleMountNearestDragon() {
  if (mech.piloted) return;
  if (dragonManager.isRiding()) {
    const dragon = dragonManager.riding;
    dragonManager.dismount();
    player.position.copy(dragon.position);
    player.velocity.set(0, 0, 0);
    camera.position.copy(player.position);
    showToast('ลงจากหลังมังกรแล้ว');
    return;
  }
  const dragon = findDragonNearPlayer();
  if (!dragon) {
    showToast('ไม่มีลูกมังกรอยู่ใกล้ๆ');
    return;
  }
  dragonManager.mount(dragon);
  showToast('ขี่ลูกมังกรสีม่วง! บินด้วย WASD, Space ขึ้น, Shift ลง');
}

window.addEventListener('keydown', (e) => {
  if (!player.isActive()) return;
  if (e.code === 'KeyF') feedNearestDragon();
  else if (e.code === 'KeyT') toggleFollowNearestDragon();
  else if (e.code === 'KeyR') toggleMountNearestDragon();
});

function updateDragonHint() {
  if (dragonManager.isRiding()) {
    dragonHintEl.textContent = 'กำลังขี่มังกร — กด R เพื่อลงจากหลังมังกร';
    dragonHintEl.classList.add('visible');
    return;
  }
  const dragon = findDragonNearPlayer();
  if (!dragon) {
    dragonHintEl.classList.remove('visible');
    return;
  }
  const followLabel = dragon.mode === 'follow' ? 'หยุดบินตาม' : 'บินตามฉัน';
  dragonHintEl.textContent = `F ป้อนอาหาร | T สั่ง${followLabel} | R ขี่มังกร`;
  dragonHintEl.classList.add('visible');
}

// Flies the ridden dragon from WASD + mouse look instead of the normal
// on-foot player movement: forward/back/strafe follow the camera exactly
// (so looking up/down climbs/dives), Space climbs and Shift descends, and
// the player's position/camera are slaved to the dragon each frame.
const _rideForward = new THREE.Vector3();
const _rideRight = new THREE.Vector3();
const _rideMove = new THREE.Vector3();
const _rideUp = new THREE.Vector3(0, 1, 0);

function updateRiding(dt) {
  const dragon = dragonManager.riding;
  if (!dragon) return;

  camera.getWorldDirection(_rideForward);
  _rideRight.crossVectors(_rideForward, _rideUp).negate();

  _rideMove.set(0, 0, 0);
  if (player.keys.forward) _rideMove.add(_rideForward);
  if (player.keys.back) _rideMove.sub(_rideForward);
  if (player.keys.right) _rideMove.add(_rideRight);
  if (player.keys.left) _rideMove.sub(_rideRight);
  if (player.touchAxis.x !== 0 || player.touchAxis.y !== 0) {
    _rideMove.addScaledVector(_rideForward, player.touchAxis.y);
    _rideMove.addScaledVector(_rideRight, player.touchAxis.x);
  }
  if (_rideMove.lengthSq() > 1) _rideMove.normalize();

  const speed = 9;
  dragon.position.addScaledVector(_rideMove, speed * dt);
  if (player.keys.jump) dragon.position.y += 6 * dt;
  if (player.keys.sprint) dragon.position.y -= 6 * dt;

  // Keeps the dragon (and its rider) from sinking into the terrain.
  const floor = world.getSurfaceHeight(Math.floor(dragon.position.x), Math.floor(dragon.position.z)) + 0.6;
  if (dragon.position.y < floor) dragon.position.y = floor;

  const flatForward = _rideForward.clone();
  flatForward.y = 0;
  if (flatForward.lengthSq() > 0.0001) {
    flatForward.normalize();
    dragon.heading = Math.atan2(flatForward.x, flatForward.z);
  }
  dragon.tickRiddenVisual(dt);

  player.position.copy(dragon.position);
  player.velocity.set(0, 0, 0);
  camera.position.copy(player.position);
}

// Free flight for the player's own Dragon form (see the Transform Band
// section above) — the same WASD-plus-camera-pitch flying feel as riding a
// baby dragon (updateRiding above), but moving the player directly instead
// of a separate mounted entity.
function updateFreeFlight(dt, speed = 9) {
  camera.getWorldDirection(_rideForward);
  _rideRight.crossVectors(_rideForward, _rideUp).negate();

  _rideMove.set(0, 0, 0);
  if (player.keys.forward) _rideMove.add(_rideForward);
  if (player.keys.back) _rideMove.sub(_rideForward);
  if (player.keys.right) _rideMove.add(_rideRight);
  if (player.keys.left) _rideMove.sub(_rideRight);
  if (player.touchAxis.x !== 0 || player.touchAxis.y !== 0) {
    _rideMove.addScaledVector(_rideForward, player.touchAxis.y);
    _rideMove.addScaledVector(_rideRight, player.touchAxis.x);
  }
  if (_rideMove.lengthSq() > 1) _rideMove.normalize();

  player.position.addScaledVector(_rideMove, speed * dt);
  if (player.keys.jump) player.position.y += 6 * dt;
  if (player.keys.sprint) player.position.y -= 6 * dt;

  // Stops the player sinking into the terrain while flying low.
  // Indoors (the factory, a house) the floor is the solid block below the
  // player, not the roof. Inside terrain, lift out to the top of the column.
  const x = Math.floor(player.position.x);
  const z = Math.floor(player.position.z);
  let y = Math.floor(player.position.y);
  let floor;
  if (isSolid(world.getBlock(x, y, z))) {
    floor = world.getSurfaceHeight(x, z) + 1.0;
  } else {
    while (y > 0 && !isSolid(world.getBlock(x, y, z))) y--;
    floor = y + 2.0;
  }
  if (player.position.y < floor) player.position.y = floor;

  player.velocity.set(0, 0, 0);
  camera.position.copy(player.position);
}

// --- Animals -----------------------------------------------------------
// The full zoo: land animals in their exhibit zones around the pond,
// aquatic animals in the pond, and insects in the garden zone.

const animals = new AnimalManager(world, scene);
animals.spawnZoo();
animals.spawnMagicForest();

// --- Village -------------------------------------------------------------
// A small cluster of cottages (world/village.js, at world/zoo.js's
// VILLAGE) with wandering villagers and a golem (world/golem.js) that
// patrols the square.

world.addStructure((w) => buildVillage(w, VILLAGE));
animals.spawnVillagers(VILLAGE.x, VILLAGE.z, 6, 14);

const golems = new GolemManager(world, scene);
golems.spawn(VILLAGE.x - 4, VILLAGE.z + 2);
golems.spawn(VILLAGE.x + 5, VILLAGE.z - 3);

// A few horses graze the village pasture alongside the cottages.
animals.spawnGroup('horse', VILLAGE.x, VILLAGE.z, 3, 18);

// --- Blue Meadow ---------------------------------------------------------
// A patch of cobalt-blue ground and flowers (world/blueMeadow.js, at
// world/zoo.js's BLUE_MEADOW) with its own flock of blue owls.

world.addStructure((w) => buildBlueMeadow(w, BLUE_MEADOW));
animals.spawnGroup('blueOwl', BLUE_MEADOW.x, BLUE_MEADOW.z, 5, 12);

// --- Lava Pit --------------------------------------------------------------
// A sunken lava lake (world/lavaPit.js, at world/zoo.js's LAVA_PIT) ringed
// by Ember Boxes — stationary orange creatures that periodically spit a
// burst of fire (world/lavaImp.js). Purely a visual flourish; they don't
// deal damage.

world.addStructure((w) => buildLavaPit(w, LAVA_PIT));
const lavaGlow = new THREE.PointLight(0xff6a1a, 60, 24);
lavaGlow.position.set(LAVA_PIT.x, ISLAND_HEIGHT + 3, LAVA_PIT.z);
scene.add(lavaGlow);
const emberBoxes = new EmberBoxManager(world, scene);
const EMBER_BOX_COUNT = 5;
for (let i = 0; i < EMBER_BOX_COUNT; i++) {
  const angle = (i / EMBER_BOX_COUNT) * Math.PI * 2;
  const dist = LAVA_PIT.radius * 0.55 + 1.8; // on the stone shore
  const x = LAVA_PIT.x + Math.cos(angle) * dist;
  const z = LAVA_PIT.z + Math.sin(angle) * dist;
  // Face back toward the lava (a mesh's front is +z, turned around y).
  const headingDeg = (Math.atan2(-Math.cos(angle), -Math.sin(angle)) * 180) / Math.PI;
  emberBoxes.spawn(x, z, headingDeg);
}

// --- Fireflies -------------------------------------------------------------
// They glow after dark (world/firefly.js): a swarm by the start point, a
// scattering around the pond, and smaller ones at the other places to visit.
animals.spawnGroup('firefly', SPAWN_POINT.x, SPAWN_POINT.z - 6, 16, 12);
animals.spawnGroup('firefly', 0, 0, 20, 45);
for (const zone of [VILLAGE, BLUE_MEADOW, LAVA_PIT]) {
  animals.spawnGroup('firefly', zone.x, zone.z, 8, zone.radius);
}

// --- Upgrade Factory: form fusion and the mech -----------------------------
// Inside the factory (world/factory.js) press U to fuse two forms. Outside,
// press J next to the robot (world/mech.js) to pilot it.

world.addStructure((w) => buildFactory(w, FACTORY, MECH_PAD));
const mech = new Mech(world, scene, MECH_PAD.x + 0.5, ISLAND_HEIGHT + 1, MECH_PAD.z + 0.5);

const fusionMenuEl = document.getElementById('fusion-menu');
const factoryHintEl = document.getElementById('factory-hint');
const btnFactory = document.getElementById('btn-factory');
const btnMech = document.getElementById('btn-mech');
let fusionOpen = false;
let picks = [];

function renderPicks() {
  for (const el of fusionMenuEl.querySelectorAll('[data-fuse]')) {
    el.classList.toggle('picked', picks.includes(el.dataset.fuse));
  }
}

function setFusionMenu(open) {
  fusionOpen = open;
  formMenuOpen = open; // pauses movement and block actions like the form menu
  picks = [];
  renderPicks();
  fusionMenuEl.classList.toggle('visible', open);
}

function toggleFusionMenu() {
  if (!player.isActive()) return;
  if (fusionOpen) setFusionMenu(false);
  else if (!formMenuOpen && !mech.piloted && !dragonManager.isRiding() && isInsideFactory(FACTORY, player.position)) {
    setFusionMenu(true);
  }
}

function pickForFusion(form) {
  picks = picks.includes(form) ? picks.filter((f) => f !== form) : [...picks, form];
  renderPicks();
  if (picks.length < 2) return;
  fusion = picks;
  setFusionMenu(false);
  setPlayerForm('fusion');
}

function unfuse() {
  setFusionMenu(false);
  setPlayerForm('human');
}

function moveAsForm(dt) {
  const parts = formParts();
  const flight = Math.max(...parts.map((f) => FLIGHT_SPEEDS[f] ?? 0));
  if (flight > 0) {
    updateFreeFlight(dt, flight);
    return;
  }
  player.update(dt, {
    speedMultiplier: Math.max(...parts.map((f) => GROUND_MOVES[f]?.[0] ?? 1)),
    jumpMultiplier: Math.max(...parts.map((f) => GROUND_MOVES[f]?.[1] ?? 1)),
  });
}

const _mechForward = new THREE.Vector3();
function mechForward() {
  camera.getWorldDirection(_mechForward);
  _mechForward.y = 0;
  return _mechForward.normalize();
}

function updatePiloting(dt) {
  const { x, z } = player.position;
  player.update(dt, { speedMultiplier: 1.4, jumpMultiplier: 1.3 });
  const moving = Math.hypot(player.position.x - x, player.position.z - z) > 0.01;
  mech.follow(dt, player.position, camera, mechForward(), moving);
  interaction.highlight.visible = false;
}

function smashWithMech() {
  mech.smash(player.position, mechForward(), animals.animals);
  return true; // never fall through to normal block breaking
}

function toggleMech() {
  if (!player.isActive() || formMenuOpen || dragonManager.isRiding()) return;
  if (mech.piloted) {
    mech.exit(player.position, mechForward());
    camera.position.copy(player.position);
    showToast('ออกจากหุ่นยนต์แล้ว');
  } else if (mech.isNear(player.position)) {
    setPlayerForm('human');
    player.velocity.set(0, 0, 0);
    mech.board(player.position);
    showToast('ควบคุมหุ่นยนต์! คลิกซ้ายหรือ ⛏ เพื่อทุบ กด J เพื่อออก');
  }
}

function updateFactoryUI() {
  const inside = !mech.piloted && isInsideFactory(FACTORY, player.position);
  const nearMech = mech.piloted || mech.isNear(player.position);
  btnFactory.classList.toggle('visible', inside);
  btnMech.classList.toggle('visible', nearMech);
  let hint = '';
  if (mech.piloted) hint = 'หุ่นยนต์: WASD เดิน, คลิกซ้าย/⛏ ทุบ, J ออก';
  else if (inside) hint = 'โรงงานอัปเกรด: กด U หรือ 🏭 เพื่อรวมร่าง';
  else if (nearMech) hint = 'กด J หรือ 🤖 เพื่อขึ้นบังคับหุ่นยนต์';
  factoryHintEl.textContent = hint;
  factoryHintEl.classList.toggle('visible', hint !== '' && !formMenuOpen);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyU') toggleFusionMenu();
  else if (e.code === 'KeyJ') toggleMech();
  else if (fusionOpen && player.isActive()) {
    if (e.code === 'KeyH') unfuse();
    else if (FUSION_KEYS[e.code]) pickForFusion(FUSION_KEYS[e.code]);
  }
});

btnFactory.addEventListener('click', toggleFusionMenu);
btnMech.addEventListener('click', toggleMech);
for (const el of fusionMenuEl.querySelectorAll('[data-fuse]')) {
  el.addEventListener('click', () => pickForFusion(el.dataset.fuse));
}
document.getElementById('fusion-unfuse').addEventListener('click', unfuse);
document.getElementById('fusion-close').addEventListener('click', () => setFusionMenu(false));

// --- Combat: attacking animals & villagers --------------------------------
// A plain left click / ⛏ tap normally breaks whatever block you're looking
// at (see player/interaction.js's breakBlock) — but if a living thing (any
// zoo animal or a villager) is in the way first, within melee reach, it
// takes a hit instead and the block behind it is left alone this click.
// Everything hittable flashes red for a moment (see Animal.takeDamage in
// world/animals.js) so a hit always reads clearly with no floating health
// bars needed.

const ATTACK_REACH = 4.5;
const attackRaycaster = new THREE.Raycaster();
const _attackOrigin = new THREE.Vector3();
const _attackDir = new THREE.Vector3();

function tryAttack() {
  if (dragonManager.isRiding() || formMenuOpen) return false;
  camera.getWorldDirection(_attackDir);
  camera.getWorldPosition(_attackOrigin);
  attackRaycaster.set(_attackOrigin, _attackDir);
  attackRaycaster.far = ATTACK_REACH;

  const meshes = [];
  for (const animal of animals.animals) meshes.push(animal.mesh);
  if (meshes.length === 0) return false;

  const hits = attackRaycaster.intersectObjects(meshes, true);
  if (hits.length === 0) return false;

  let obj = hits[0].object;
  while (obj && !obj.userData.owner) obj = obj.parent;
  const target = obj?.userData.owner;
  if (!target) return false;

  target.takeDamage(1);
  return true;
}

// --- Minimap -----------------------------------------------------------
// A small top-down map of the area around the player, resampled a few
// times a second (sampling the actual world blocks is cheap but not quite
// free, so it isn't worth doing every single frame) rather than built from
// a static image.

const MINIMAP_RADIUS = 40; // blocks sampled in each direction from the player
const MINIMAP_SIZE = minimapCanvas.width;
const MINIMAP_SCALE = MINIMAP_SIZE / (MINIMAP_RADIUS * 2);
const _mapForward = new THREE.Vector3();
let minimapTimer = 0;

function blockColorCss(id) {
  const data = BLOCK_DATA[id];
  if (!data) return '#000';
  return `#${data.colors.top.toString(16).padStart(6, '0')}`;
}

function renderMinimap() {
  const cx = Math.floor(player.position.x);
  const cz = Math.floor(player.position.z);

  minimapCtx.fillStyle = '#0b1026';
  minimapCtx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

  for (let dx = -MINIMAP_RADIUS; dx < MINIMAP_RADIUS; dx++) {
    for (let dz = -MINIMAP_RADIUS; dz < MINIMAP_RADIUS; dz++) {
      const wx = cx + dx;
      const wz = cz + dz;
      const h = world.getSurfaceHeight(wx, wz);
      if (h <= 0) continue;
      const topId = world.getBlock(wx, h - 1, wz);
      if (topId === BLOCK.AIR) continue;
      minimapCtx.fillStyle = blockColorCss(topId);
      const px = (dx + MINIMAP_RADIUS) * MINIMAP_SCALE;
      const pz = (dz + MINIMAP_RADIUS) * MINIMAP_SCALE;
      minimapCtx.fillRect(px, pz, Math.ceil(MINIMAP_SCALE), Math.ceil(MINIMAP_SCALE));
    }
  }

  // The player's own arrow marker, always pinned to the center and rotated
  // to match where the camera is actually looking.
  camera.getWorldDirection(_mapForward);
  const heading = Math.atan2(_mapForward.x, _mapForward.z);
  minimapCtx.save();
  minimapCtx.translate(MINIMAP_SIZE / 2, MINIMAP_SIZE / 2);
  minimapCtx.rotate(heading);
  minimapCtx.fillStyle = '#ffffff';
  minimapCtx.beginPath();
  minimapCtx.moveTo(0, -7);
  minimapCtx.lineTo(5, 6);
  minimapCtx.lineTo(0, 3);
  minimapCtx.lineTo(-5, 6);
  minimapCtx.closePath();
  minimapCtx.fill();
  minimapCtx.restore();
}

// --- Touch support (phones/tablets, including iPad) ------------------------
// There's no mouse or keyboard on these devices, so pointer lock never
// applies. Instead, tapping the overlay just starts the game, and an
// on-screen joystick/buttons drive movement, look and block interaction.

const touch = isTouchDevice();
if (touch) {
  document.body.classList.add('touch-mode');
  // eslint-disable-next-line no-new
  new TouchControls(player, interaction, {
    feed: feedNearestDragon,
    toggleFollow: toggleFollowNearestDragon,
    toggleMount: toggleMountNearestDragon,
  });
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
const _playerForward = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.1);
  const riding = dragonManager.isRiding();

  if (player.isActive() && !formMenuOpen) {
    if (riding) {
      updateRiding(dt);
    } else if (mech.piloted) {
      updatePiloting(dt);
    } else {
      moveAsForm(dt);
      interaction.update();
    }
  }
  mech.update(dt);
  updateFactoryUI();

  // Cosmic's time-freeze: while active, every living thing except the
  // player (and the sun) pauses — animals, awakened knight guardians, and
  // tamed baby dragons simply skip their update this frame.
  if (freezeCooldown > 0) freezeCooldown -= dt;
  const frozen = freezeTimer > 0;
  if (frozen) freezeTimer -= dt;

  // Sweeps the sun across the sky and fades the lighting/sky colors between
  // day and night; also keeps the sun's shadow frustum following the
  // player so shadows stay sharp without covering the whole world.
  const dayPhase = updateDayNight(frozen ? 0 : dt, player.position);

  setFireflyNight(dayPhase === 'Night');

  world.update(player.position);
  if (!frozen) animals.update(dt);
  if (!frozen) knightManager.update(dt, player.position);
  // No hostile mobs anymore, so the village golem (world/golem.js) just
  // patrols/wanders — its update still takes a ghost list to hunt, so it's
  // simply given an empty one.
  if (!frozen) golems.update(dt, []);
  if (!frozen) emberBoxes.update(dt);

  camera.getWorldDirection(_playerForward);
  if (!frozen) dragonManager.update(dt, player.position, _playerForward);

  // Voltfin's light pulse: a brief, bright point light centered on the
  // player, then cleaned up once it fades out.
  if (voltPulseCooldown > 0) voltPulseCooldown -= dt;
  if (voltPulseTimer > 0) {
    voltPulseTimer -= dt;
    if (voltPulseLight) {
      voltPulseLight.position.copy(player.position);
      voltPulseLight.intensity = 3 * Math.max(0, voltPulseTimer / VOLT_PULSE_DURATION);
      if (voltPulseTimer <= 0) {
        scene.remove(voltPulseLight);
        voltPulseLight = null;
      }
    }
  }

  // Frostwing's chill-pulse flash and Synaptix's push-pulse flash, same
  // fade-and-cleanup pattern as Voltfin's light pulse above. Rollguard's ram
  // is a one-shot block-break with no lingering visual, so it only needs its
  // cooldown ticked.
  if (frostCooldown > 0) frostCooldown -= dt;
  if (frostLightTimer > 0) {
    frostLightTimer -= dt;
    if (frostLight) {
      frostLight.position.copy(player.position);
      frostLight.intensity = 3 * Math.max(0, frostLightTimer / FROST_LIGHT_DURATION);
      if (frostLightTimer <= 0) {
        scene.remove(frostLight);
        frostLight = null;
      }
    }
  }
  if (shieldCooldown > 0) shieldCooldown -= dt;
  if (shieldLightTimer > 0) {
    shieldLightTimer -= dt;
    if (shieldLight) {
      shieldLight.position.copy(player.position);
      shieldLight.intensity = 3 * Math.max(0, shieldLightTimer / SHIELD_LIGHT_DURATION);
      if (shieldLightTimer <= 0) {
        scene.remove(shieldLight);
        shieldLight = null;
      }
    }
  }
  if (ramCooldown > 0) ramCooldown -= dt;
  eggManager.update(dt, {
    onCrack: (msg) => showToast(msg),
    onHatch: (x, y, z) => {
      dragonManager.spawnAt(x, y, z);
      showToast('ไข่มังกรฟักออกมาแล้ว! มีลูกมังกรสีม่วงเกิดใหม่');
    },
  });
  if (player.isActive()) updateDragonHint();

  if (player.isActive() && !riding) updateWarpPads(dt);

  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) toastEl.classList.remove('visible');
  }

  minimapTimer -= dt;
  if (minimapTimer <= 0) {
    minimapTimer = 0.4;
    renderMinimap();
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
