import { makeFirefly } from './firefly.js';
import * as THREE from 'three';
import { POND, ZONES, GUARDIAN, SEA_LEVEL } from './zoo.js';
import { makeGuardianMesh } from './guardian.js';
import { makeStoneGuardianMesh } from './stoneGuardian.js';
import { MAGIC_FOREST, MAGIC_POND } from './magicForest.js';

// Simple low-poly "voxel style" animal models built from boxes, matching
// the blocky look of the terrain.

function box(w, h, d, color, x, y, z) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function legsAt(positions, w, h, d, color) {
  return positions.map(([x, y, z]) => box(w, h, d, color, x, y, z));
}

// ---------------------------------------------------------------- Land ---

function makeLion() {
  const group = new THREE.Group();
  const fur = 0xcf9a3f;
  const mane = 0x7a4a1f;

  const body = box(1.1, 0.7, 0.55, fur, 0, 0.55, 0);
  const head = box(0.5, 0.5, 0.5, fur, 0.7, 0.75, 0);
  const maneBox = box(0.62, 0.62, 0.62, mane, 0.7, 0.75, 0);
  const snout = box(0.25, 0.22, 0.25, 0xe8c27a, 1.0, 0.65, 0);
  const tail = box(0.1, 0.1, 0.55, fur, -0.75, 0.6, 0);
  const legs = legsAt(
    [[0.4, 0.2, 0.22], [0.4, 0.2, -0.22], [-0.4, 0.2, 0.22], [-0.4, 0.2, -0.22]],
    0.18, 0.4, 0.18, fur,
  );

  group.add(body, maneBox, head, snout, tail, ...legs);
  group.userData.legs = legs;
  return group;
}

function makeDuck() {
  const group = new THREE.Group();
  const white = 0xf6f3ea;
  const orange = 0xe8923a;

  const body = box(0.42, 0.3, 0.55, white, 0, 0.26, 0);
  const head = box(0.22, 0.22, 0.22, white, 0.18, 0.46, 0.2);
  const beak = box(0.14, 0.08, 0.12, orange, 0.3, 0.43, 0.32);
  const tail = box(0.16, 0.14, 0.18, white, -0.3, 0.3, 0);

  group.add(body, head, beak, tail);
  return group;
}

function makeGiraffe() {
  const group = new THREE.Group();
  const tan = 0xe8b86d;
  const patch = 0xb9793a;

  const body = box(1.0, 0.65, 0.55, tan, 0, 1.75, 0);
  const neck = box(0.28, 1.3, 0.28, tan, 0.4, 2.55, 0);
  const head = box(0.3, 0.3, 0.4, tan, 0.45, 3.25, 0.05);
  const ossicone1 = box(0.07, 0.18, 0.07, patch, 0.35, 3.5, 0.15);
  const ossicone2 = box(0.07, 0.18, 0.07, patch, 0.55, 3.5, 0.15);
  const patch1 = box(0.3, 0.25, 0.05, patch, 0.1, 1.9, 0.28);
  const patch2 = box(0.25, 0.2, 0.05, patch, -0.25, 1.6, -0.28);
  const legs = legsAt(
    [[0.35, 0.8, 0.2], [0.35, 0.8, -0.2], [-0.35, 0.8, 0.2], [-0.35, 0.8, -0.2]],
    0.18, 1.6, 0.18, tan,
  );

  group.add(body, neck, head, ossicone1, ossicone2, patch1, patch2, ...legs);
  group.userData.legs = legs;
  return group;
}

function makeHippo() {
  const group = new THREE.Group();
  const skin = 0x9b8fa0;
  const skinDark = 0x7a6f87;

  const body = box(1.3, 0.75, 0.85, skin, 0, 0.5, 0);
  const head = box(0.6, 0.5, 0.6, skin, 0.85, 0.55, 0);
  const earL = box(0.1, 0.1, 0.1, skinDark, 0.85, 0.85, 0.28);
  const earR = box(0.1, 0.1, 0.1, skinDark, 0.85, 0.85, -0.28);
  const legs = legsAt(
    [[0.45, 0.2, 0.32], [0.45, 0.2, -0.32], [-0.45, 0.2, 0.32], [-0.45, 0.2, -0.32]],
    0.3, 0.35, 0.3, skin,
  );

  group.add(body, head, earL, earR, ...legs);
  group.userData.legs = legs;
  return group;
}

function makeElephant() {
  const group = new THREE.Group();
  const gray = 0x9a9a9a;
  const grayDark = 0x7d7d7d;
  const ivory = 0xf0ead6;

  const body = box(1.5, 1.0, 0.9, gray, 0, 0.9, 0);
  const head = box(0.6, 0.65, 0.55, gray, 0.95, 1.0, 0);
  const earL = box(0.08, 0.5, 0.5, grayDark, 1.05, 1.1, 0.4);
  const earR = box(0.08, 0.5, 0.5, grayDark, 1.05, 1.1, -0.4);
  const trunk1 = box(0.22, 0.22, 0.22, gray, 1.25, 0.8, 0);
  const trunk2 = box(0.2, 0.22, 0.2, gray, 1.3, 0.55, 0);
  const trunk3 = box(0.18, 0.22, 0.18, gray, 1.3, 0.32, 0.05);
  const tuskL = box(0.08, 0.08, 0.3, ivory, 1.1, 0.75, 0.15);
  const tuskR = box(0.08, 0.08, 0.3, ivory, 1.1, 0.75, -0.15);
  const legs = legsAt(
    [[0.5, 0.4, 0.3], [0.5, 0.4, -0.3], [-0.5, 0.4, 0.3], [-0.5, 0.4, -0.3]],
    0.35, 0.8, 0.35, gray,
  );

  group.add(body, head, earL, earR, trunk1, trunk2, trunk3, tuskL, tuskR, ...legs);
  group.userData.legs = legs;
  return group;
}

function makeRat() {
  const group = new THREE.Group();
  const fur = 0x8a7a6a;
  const pink = 0xd98a9a;

  const body = box(0.35, 0.2, 0.5, fur, 0, 0.15, 0);
  const head = box(0.2, 0.18, 0.2, fur, 0.3, 0.2, 0);
  const earL = box(0.08, 0.08, 0.03, pink, 0.32, 0.3, 0.08);
  const earR = box(0.08, 0.08, 0.03, pink, 0.32, 0.3, -0.08);
  const tail = box(0.05, 0.05, 0.5, pink, -0.4, 0.13, 0);
  const legs = legsAt(
    [[0.15, 0.08, 0.18], [0.15, 0.08, -0.18], [-0.15, 0.08, 0.18], [-0.15, 0.08, -0.18]],
    0.08, 0.12, 0.08, fur,
  );

  group.add(body, head, earL, earR, tail, ...legs);
  group.userData.legs = legs;
  return group;
}

// -------------------------------------------------------------- Insects ---

function makeButterfly() {
  const group = new THREE.Group();
  const body = box(0.05, 0.05, 0.25, 0x2a2a2a, 0, 0.1, 0);
  const wingL = box(0.3, 0.02, 0.22, 0xe8923a, 0.15, 0.12, 0);
  const wingR = box(0.3, 0.02, 0.22, 0x4a90d9, -0.15, 0.12, 0);
  group.add(body, wingL, wingR);
  group.userData.wings = [wingL, wingR];
  return group;
}

function makeCentipede() {
  const group = new THREE.Group();
  const color = 0x7a3b2e;
  const segments = [];
  for (let i = 0; i < 5; i++) {
    segments.push(box(0.1, 0.08, 0.1, color, 0, 0.06, -0.12 + i * 0.1));
  }
  group.add(...segments);
  return group;
}

function makeCaterpillar() {
  const group = new THREE.Group();
  const green = 0x9ccc65;
  const greenDark = 0x7cb342;
  const segments = [];
  for (let i = 0; i < 4; i++) {
    const y = 0.05 + (i % 2 === 0 ? 0.02 : 0);
    segments.push(box(0.12, 0.1, 0.12, i % 2 === 0 ? green : greenDark, 0, y, -0.15 + i * 0.11));
  }
  group.add(...segments);
  return group;
}

// An earthworm: not a zoo exhibit insect (it's not spawned in the rat &
// insect garden with the butterflies/centipedes/ants/caterpillars above) —
// instead it's a rare find while digging dirt, spawned ad hoc right where
// the dirt was broken (see player/interaction.js's onDigDirt hook and
// main.js). A simple pinkish-brown segmented tube, low to the ground.
function makeEarthworm() {
  const group = new THREE.Group();
  const pink = 0xc98a7a;
  const pinkDark = 0xa8664f;
  const segments = [];
  for (let i = 0; i < 6; i++) {
    const y = 0.035 + (i % 2 === 0 ? 0.01 : 0);
    segments.push(box(0.09, 0.07, 0.1, i % 3 === 0 ? pinkDark : pink, 0, y, -0.25 + i * 0.1));
  }
  group.add(...segments);
  return group;
}

function makeAnt() {
  const group = new THREE.Group();
  const black = 0x1a1a1a;
  const head = box(0.08, 0.08, 0.08, black, 0, 0.08, 0.1);
  const thorax = box(0.1, 0.08, 0.1, black, 0, 0.08, 0);
  const abdomen = box(0.13, 0.1, 0.14, black, 0, 0.09, -0.14);
  const legs = legsAt(
    [[0.08, 0.04, 0.05], [0.08, 0.04, -0.05], [-0.08, 0.04, 0.05], [-0.08, 0.04, -0.05]],
    0.03, 0.08, 0.03, black,
  );
  group.add(head, thorax, abdomen, ...legs);
  group.userData.legs = legs;
  return group;
}

// -------------------------------------------------------------- Aquatic ---

function makeFrog() {
  const group = new THREE.Group();
  const skin = 0x4caf50;
  const skinDark = 0x2e7d32;

  const body = box(0.45, 0.3, 0.55, skin, 0, 0.22, 0);
  const head = box(0.4, 0.28, 0.3, skin, 0, 0.35, 0.3);
  const eyeL = box(0.08, 0.08, 0.08, 0xffffff, -0.12, 0.5, 0.4);
  const eyeR = box(0.08, 0.08, 0.08, 0xffffff, 0.12, 0.5, 0.4);
  const legs = legsAt(
    [[0.28, 0.1, -0.2], [-0.28, 0.1, -0.2], [0.22, 0.08, 0.2], [-0.22, 0.08, 0.2]],
    0.16, 0.18, 0.2, skinDark,
  );

  group.add(body, head, eyeL, eyeR, ...legs);
  group.userData.legs = legs;
  return group;
}

function makeCrab() {
  const group = new THREE.Group();
  const shell = 0xd9512c;
  const shellDark = 0xb8401f;

  const body = box(0.4, 0.2, 0.35, shell, 0, 0.14, 0);
  const clawL = box(0.16, 0.14, 0.16, shellDark, 0.3, 0.16, 0.2);
  const clawR = box(0.16, 0.14, 0.16, shellDark, 0.3, 0.16, -0.2);
  const legs = legsAt(
    [
      [0.15, 0.08, 0.26], [-0.1, 0.08, 0.3], [-0.3, 0.08, 0.2],
      [0.15, 0.08, -0.26], [-0.1, 0.08, -0.3], [-0.3, 0.08, -0.2],
    ],
    0.07, 0.07, 0.2, shell,
  );

  group.add(body, clawL, clawR, ...legs);
  group.userData.legs = legs;
  return group;
}

function makeWhale() {
  const group = new THREE.Group();
  const skin = 0x4a6b8a;
  const belly = 0xcfd8dc;

  const body = box(2.2, 1.0, 1.0, skin, 0, 0, 0);
  const bellyBox = box(1.8, 0.4, 0.9, belly, 0, -0.35, 0);
  const tail = box(0.12, 0.6, 0.9, skin, -1.3, 0.1, 0);
  const finL = box(0.08, 0.3, 0.4, skin, 0.3, -0.2, 0.6);
  const finR = box(0.08, 0.3, 0.4, skin, 0.3, -0.2, -0.6);

  group.add(body, bellyBox, tail, finL, finR);
  return group;
}

function makeStarfish() {
  const group = new THREE.Group();
  const color = 0xff8c42;
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const arm = box(0.12, 0.08, 0.4, color, 0, 0, 0);
    arm.position.set(Math.sin(angle) * 0.2, 0, Math.cos(angle) * 0.2);
    arm.rotation.y = angle;
    group.add(arm);
  }
  const center = box(0.18, 0.1, 0.18, 0xffa05c, 0, 0, 0);
  group.add(center);
  return group;
}

// ----------------------------------------------------------- Magic Forest ---

// A frog with a pair of small, fey wings so it flits and glides low over
// the Magic Forest's glowing pond instead of just hopping along the bank.
function makeWingedFrog() {
  const group = new THREE.Group();
  const skin = 0x58b368;
  const skinDark = 0x2e7d32;
  const wingColor = 0xb48bdc;

  const body = box(0.42, 0.28, 0.5, skin, 0, 0.3, 0);
  const head = box(0.36, 0.26, 0.28, skin, 0, 0.42, 0.28);
  const eyeL = box(0.08, 0.08, 0.08, 0xffffff, -0.11, 0.56, 0.38);
  const eyeR = box(0.08, 0.08, 0.08, 0xffffff, 0.11, 0.56, 0.38);
  const legs = legsAt(
    [[0.26, 0.16, -0.18], [-0.26, 0.16, -0.18], [0.2, 0.14, 0.18], [-0.2, 0.14, 0.18]],
    0.14, 0.16, 0.18, skinDark,
  );
  const wingL = box(0.32, 0.02, 0.22, wingColor, 0.26, 0.4, -0.08);
  const wingR = box(0.32, 0.02, 0.22, wingColor, -0.26, 0.4, -0.08);

  group.add(body, head, eyeL, eyeR, ...legs, wingL, wingR);
  group.userData.legs = legs;
  group.userData.wings = [wingL, wingR];
  return group;
}

// The Magic Forest's purple dragon: a low-poly wyvern of violet scales
// that circles high above the clearing's treetops. Exported so
// world/babyDragon.js can reuse the same model (scaled down) for a
// hatched, tamed baby dragon.
export function makePurpleDragon() {
  const group = new THREE.Group();
  const scale = 0x8e3bdb;
  const scaleDark = 0x5a1fa0;
  const belly = 0xcdb0ef;
  const horn = 0xe8dcff;
  const eye = 0xffe066;

  const body = box(1.3, 0.75, 0.95, scale, 0, 0, 0);
  const bellyBox = box(1.0, 0.3, 0.8, belly, 0, -0.3, 0);
  const neck = box(0.4, 0.4, 0.5, scale, 0.85, 0.25, 0);
  const head = box(0.5, 0.42, 0.6, scale, 1.35, 0.35, 0);
  const snout = box(0.28, 0.22, 0.3, scaleDark, 1.68, 0.28, 0);
  const hornL = box(0.07, 0.3, 0.07, horn, 1.3, 0.65, 0.14);
  const hornR = box(0.07, 0.3, 0.07, horn, 1.3, 0.65, -0.14);
  const eyeL = box(0.07, 0.07, 0.07, eye, 1.5, 0.45, 0.22);
  const eyeR = box(0.07, 0.07, 0.07, eye, 1.5, 0.45, -0.22);

  const tail1 = box(0.4, 0.35, 0.4, scale, -0.85, -0.05, 0);
  const tail2 = box(0.3, 0.26, 0.3, scale, -1.3, -0.15, 0);
  const tail3 = box(0.2, 0.18, 0.2, scaleDark, -1.65, -0.22, 0);

  const wingL = box(1.3, 0.05, 0.7, scaleDark, 0.1, 0.35, 0.75);
  const wingR = box(1.3, 0.05, 0.7, scaleDark, 0.1, 0.35, -0.75);

  const legs = legsAt(
    [[0.45, -0.45, 0.35], [0.45, -0.45, -0.35], [-0.35, -0.45, 0.35], [-0.35, -0.45, -0.35]],
    0.18, 0.5, 0.18, scale,
  );

  group.add(
    body, bellyBox, neck, head, snout, hornL, hornR, eyeL, eyeR,
    tail1, tail2, tail3, wingL, wingR, ...legs,
  );
  group.userData.legs = legs;
  group.userData.wings = [wingL, wingR];
  return group;
}

// --------------------------------------------------------------- Sky ---

function makeBird() {
  const group = new THREE.Group();
  const body = 0x6a4fd1;
  const belly = 0xe8dcff;
  const beak = 0xf0a830;

  const bodyBox = box(0.22, 0.18, 0.32, body, 0, 0, 0);
  const bellyBox = box(0.18, 0.1, 0.2, belly, 0, -0.07, 0.02);
  const head = box(0.16, 0.16, 0.16, body, 0, 0.14, 0.18);
  const beakBox = box(0.1, 0.06, 0.1, beak, 0, 0.12, 0.3);
  const tail = box(0.05, 0.08, 0.2, body, 0, 0.02, -0.24);
  const wingL = box(0.28, 0.02, 0.16, body, 0.2, 0.02, 0);
  const wingR = box(0.28, 0.02, 0.16, body, -0.2, 0.02, 0);

  group.add(bodyBox, bellyBox, head, beakBox, tail, wingL, wingR);
  group.userData.wings = [wingL, wingR];
  return group;
}

// An owl: a rounder, more upright flier than the plain bird above, with a
// flat facial disc, big round eyes, and little ear tufts. Takes a color
// palette so the Blue Meadow's owls (see world/zoo.js's BLUE_MEADOW) can
// reuse the same build with a cold blue coat instead of a second copy of
// the model.
function makeOwlMesh(palette) {
  const { body, belly, face, eye, beak, accent } = palette;
  const group = new THREE.Group();

  const bodyBox = box(0.3, 0.34, 0.26, body, 0, 0, 0);
  const bellyBox = box(0.22, 0.22, 0.18, belly, 0, -0.04, 0.06);
  const faceDisc = box(0.26, 0.2, 0.06, face, 0, 0.14, 0.14);
  const eyeL = box(0.08, 0.08, 0.04, eye, -0.08, 0.16, 0.18);
  const eyeR = box(0.08, 0.08, 0.04, eye, 0.08, 0.16, 0.18);
  const pupilL = box(0.03, 0.03, 0.02, 0x14100c, -0.08, 0.16, 0.205);
  const pupilR = box(0.03, 0.03, 0.02, 0x14100c, 0.08, 0.16, 0.205);
  const beakBox = box(0.06, 0.06, 0.08, beak, 0, 0.1, 0.19);
  const earL = box(0.05, 0.08, 0.04, accent, -0.1, 0.24, 0.1);
  const earR = box(0.05, 0.08, 0.04, accent, 0.1, 0.24, 0.1);
  const wingL = box(0.1, 0.26, 0.2, accent, 0.18, 0, 0);
  const wingR = box(0.1, 0.26, 0.2, accent, -0.18, 0, 0);
  const tail = box(0.16, 0.08, 0.14, accent, 0, -0.1, -0.16);

  group.add(bodyBox, bellyBox, faceDisc, eyeL, eyeR, pupilL, pupilR, beakBox, earL, earR, wingL, wingR, tail);
  group.userData.wings = [wingL, wingR];
  return group;
}

const OWL_PALETTE = { body: 0x7a5a3a, belly: 0xd9c49a, face: 0xc9ad78, eye: 0xf0d840, beak: 0x3a2a1a, accent: 0x5c4228 };
// The Blue Meadow's resident owls — same build, a cold blue coat instead
// (see world/zoo.js's BLUE_MEADOW).
const BLUE_OWL_PALETTE = { body: 0x3f6fd6, belly: 0xcfe3ff, face: 0x8fb8ff, eye: 0xfff2a0, beak: 0x1a2a4a, accent: 0x2d4fae };

function makeOwl() {
  return makeOwlMesh(OWL_PALETTE);
}

function makeBlueOwl() {
  return makeOwlMesh(BLUE_OWL_PALETTE);
}

// A horse: a taller, leaner quadruped than the others above, with a mane
// and tail.
function makeHorse() {
  const group = new THREE.Group();
  const coat = 0x7a4a2a;
  const mane = 0x2a1a10;
  const hoof = 0x1c140c;

  const legs = legsAt(
    [[0.22, 0.4, 0.3], [-0.22, 0.4, 0.3], [0.22, 0.4, -0.3], [-0.22, 0.4, -0.3]],
    0.14, 0.55, 0.14, hoof,
  );
  const body = box(0.42, 0.42, 0.7, coat, 0, 0.72, 0);
  const neck = box(0.22, 0.4, 0.2, coat, 0, 1.0, 0.42);
  const head = box(0.2, 0.22, 0.34, coat, 0, 1.22, 0.62);
  const maneBox = box(0.08, 0.3, 0.3, mane, 0, 1.08, 0.3);
  const tail = box(0.08, 0.3, 0.1, mane, 0, 0.75, -0.38);
  const earL = box(0.05, 0.08, 0.05, coat, -0.07, 1.36, 0.58);
  const earR = box(0.05, 0.08, 0.05, coat, 0.07, 1.36, 0.58);

  group.add(...legs, body, neck, head, maneBox, tail, earL, earR);
  group.userData.legs = legs;
  return group;
}

// A deer: slimmer than the horse, with small forked antlers and a short
// white tail flash.
function makeDeer() {
  const group = new THREE.Group();
  const coat = 0xb07a45;
  const belly = 0xe8d9ae;
  const antler = 0x6b5a3f;

  const legs = legsAt(
    [[0.16, 0.34, 0.24], [-0.16, 0.34, 0.24], [0.16, 0.34, -0.24], [-0.16, 0.34, -0.24]],
    0.1, 0.48, 0.1, coat,
  );
  const body = box(0.3, 0.3, 0.56, coat, 0, 0.58, 0);
  const bellyBox = box(0.22, 0.14, 0.4, belly, 0, 0.47, 0);
  const neck = box(0.16, 0.3, 0.16, coat, 0, 0.8, 0.3);
  const head = box(0.16, 0.18, 0.26, coat, 0, 0.98, 0.46);
  const tail = box(0.08, 0.1, 0.06, 0xf4f0e6, 0, 0.6, -0.3);
  const antlerL1 = box(0.04, 0.16, 0.04, antler, -0.06, 1.14, 0.42);
  const antlerR1 = box(0.04, 0.16, 0.04, antler, 0.06, 1.14, 0.42);
  const antlerL2 = box(0.1, 0.04, 0.04, antler, -0.1, 1.2, 0.42);
  const antlerR2 = box(0.1, 0.04, 0.04, antler, 0.1, 1.2, 0.42);

  group.add(...legs, body, bellyBox, neck, head, tail, antlerL1, antlerR1, antlerL2, antlerR2);
  group.userData.legs = legs;
  return group;
}

// ------------------------------------------------------------- Village ---

// A plain villager NPC (world/zoo.js's VILLAGE, built out in
// world/village.js): simple cloth colors rather than armor, distinct from
// the knight guardian (world/knightStatue.js) it otherwise resembles in
// build (a THREE.Group of unit boxes with leg sub-groups for the walk
// swing).
function makeVillager() {
  const group = new THREE.Group();
  const skin = 0xe3b48a;
  const shirt = 0x4f7a52;
  const pants = 0x5c4028;
  const hat = 0xc9a15a;

  const legs = legsAt(
    [[0.12, 0.25, 0], [-0.12, 0.25, 0]],
    0.16, 0.5, 0.2, pants,
  );
  const body = box(0.42, 0.55, 0.26, shirt, 0, 0.78, 0);
  const head = box(0.28, 0.28, 0.28, skin, 0, 1.2, 0);
  const hatBox = box(0.34, 0.12, 0.34, hat, 0, 1.4, 0);
  const armL = box(0.14, 0.45, 0.14, shirt, 0.3, 0.8, 0);
  const armR = box(0.14, 0.45, 0.14, shirt, -0.3, 0.8, 0);

  group.add(...legs, body, head, hatBox, armL, armR);
  group.userData.legs = legs;
  return group;
}

function makeJellyfish() {
  const group = new THREE.Group();
  const dome = box(0.4, 0.22, 0.4, 0xdba0e0, 0, 0.3, 0);
  const tentacles = [];
  const offsets = [[0.12, 0.12], [-0.12, 0.12], [0.12, -0.12], [-0.12, -0.12]];
  for (const [dx, dz] of offsets) {
    tentacles.push(box(0.05, 0.3, 0.05, 0xc985d6, dx, 0.03, dz));
  }
  group.add(dome, ...tentacles);
  return group;
}

// --------------------------------------------------------------- Config ---

// movement: 'ground' follows terrain height; 'surface' floats at the water
// top (ducks, jellyfish near the top); 'underwater' stays submerged
// (whale, starfish); 'flying' hovers above the ground at a bobbing height
// (butterfly). 'water' bounds are an angular ring [minRadius, maxRadius]
// around the pond center instead of a circle around a spawn point.
export const ANIMAL_TYPES = {
  // Land
  lion: { build: makeLion, speed: 1.6, scale: 1, movement: 'ground', wanderRadius: 10 },
  duck: { build: makeDuck, speed: 0.8, scale: 1, movement: 'surface', wanderRadius: 0 },
  giraffe: { build: makeGiraffe, speed: 1.2, scale: 0.8, movement: 'ground', wanderRadius: 9 },
  hippo: { build: makeHippo, speed: 0.9, scale: 1, movement: 'ground', wanderRadius: 4 },
  elephant: { build: makeElephant, speed: 1.0, scale: 0.85, movement: 'ground', wanderRadius: 9 },
  rat: { build: makeRat, speed: 1.8, scale: 1, movement: 'ground', wanderRadius: 6 },
  // Landmarks
  // Wanders a ~10x10-block plaza around its spawn point instead of a
  // single fixed pose — see world/guardian.js for the model. hp is high so
  // a punch just makes it flinch (see Animal.takeDamage) rather than ever
  // actually "dying" — it's a landmark, not prey.
  forestGuardian: { build: makeGuardianMesh, speed: 0.5, scale: 1, movement: 'ground', wanderRadius: 5, hp: 40 },
  // Patrols the elephant habitat — see world/stoneGuardian.js for the
  // model.
  stoneGuardian: { build: makeStoneGuardianMesh, speed: 0.45, scale: 1, movement: 'ground', wanderRadius: 10, hp: 40 },
  // Sky
  // Flies well above most other creatures, scattered loosely across the
  // whole island rather than tied to one zone — see AnimalManager.spawnZoo.
  bird: { build: makeBird, speed: 2.4, scale: 1, movement: 'flying', wanderRadius: 24, hover: [3, 9] },
  // Owls perch lower and slower than the plain birds, scattered near the
  // treetops; the Blue Meadow gets its own blue-feathered flock (see
  // world/zoo.js's BLUE_MEADOW).
  owl: { build: makeOwl, speed: 1.6, scale: 1.8, movement: 'flying', wanderRadius: 18, hover: [2, 5] },
  blueOwl: { build: makeBlueOwl, speed: 1.6, scale: 1.8, movement: 'flying', wanderRadius: 10, hover: [2, 5] },
  // Horses and deer: open-ground grazers, faster than the other land
  // animals. Horses graze near the village pasture; deer roam the wooded
  // zones (see AnimalManager.spawnZoo).
  horse: { build: makeHorse, speed: 2.6, scale: 1, movement: 'ground', wanderRadius: 14 },
  deer: { build: makeDeer, speed: 2.2, scale: 1, movement: 'ground', wanderRadius: 16 },
  // Glows in the dark (world/firefly.js).
  firefly: { build: makeFirefly, speed: 0.7, scale: 1, movement: 'flying', wanderRadius: 7, hover: [0.9, 2.6] },
  // Village
  // Wanders the village square — see world/zoo.js's VILLAGE and
  // world/village.js. Effectively unkillable (very high hp): a punch still
  // flashes it red like anything else, but villagers aren't meant to be
  // farmed down the way a zoo animal might be.
  villager: { build: makeVillager, speed: 0.9, scale: 1, movement: 'ground', wanderRadius: 9, hp: 9999 },
  // Insects
  butterfly: { build: makeButterfly, speed: 1.4, scale: 1, movement: 'flying', wanderRadius: 14, hover: [0.6, 1.4] },
  centipede: { build: makeCentipede, speed: 0.6, scale: 1, movement: 'ground', wanderRadius: 3 },
  caterpillar: { build: makeCaterpillar, speed: 0.25, scale: 1, movement: 'ground', wanderRadius: 2 },
  ant: { build: makeAnt, speed: 1.0, scale: 1, movement: 'ground', wanderRadius: 3 },
  // Found by digging dirt, not placed in the insect garden with the rest —
  // see makeEarthworm() above and AnimalManager.spawnEarthwormAt() below.
  earthworm: { build: makeEarthworm, speed: 0.35, scale: 1, movement: 'ground', wanderRadius: 2.5 },
  // Aquatic
  frog: { build: makeFrog, speed: 1.1, scale: 1, movement: 'ground', wanderRadius: 5 },
  crab: { build: makeCrab, speed: 0.9, scale: 1, movement: 'ground', wanderRadius: 4 },
  whale: { build: makeWhale, speed: 0.6, scale: 1, movement: 'underwater', depth: 3, minRadius: 0, maxRadius: 9 },
  starfish: { build: makeStarfish, speed: 0.15, scale: 1, movement: 'underwater', depth: 5.5, minRadius: 3, maxRadius: 13 },
  jellyfish: { build: makeJellyfish, speed: 0.5, scale: 1, movement: 'surfaceDeep', minRadius: 2, maxRadius: 14 },
  // Magic Forest
  wingedFrog: { build: makeWingedFrog, speed: 1.3, scale: 1, movement: 'flying', wanderRadius: 16, hover: [0.4, 1.8] },
  purpleDragon: { build: makePurpleDragon, speed: 2.0, scale: 1.4, movement: 'flying', wanderRadius: 32, hover: [8, 16] },
};

/**
 * A single animal/creature. Ground creatures wander within a radius of
 * their spawn point, following terrain height. Water creatures (surface,
 * underwater, surfaceDeep) wander within an angular ring around the pond
 * instead, at a fixed depth. Flying creatures hover above the ground.
 * Purely ambient — no AI beyond wander, no combat.
 */
export class Animal {
  constructor(type, world, scene, x, z) {
    const def = ANIMAL_TYPES[type];
    this.type = type;
    this.def = def;
    this.world = world;
    this.scene = scene;
    this.movement = def.movement;

    this.home = new THREE.Vector3(x, 0, z);
    this.position = new THREE.Vector3(x, 0, z);
    this.target = null;
    this.idleTime = Math.random() * 2;
    this.heading = Math.random() * Math.PI * 2;
    this.walkT = Math.random() * 10;
    this.bobT = Math.random() * 10;
    // > 0 while frozen by Frostwing's chill pulse (see main.js's
    // triggerFrost) — counts down and skips this animal's update entirely
    // instead of being a global pause like Cosmic's time-freeze.
    this.frostTimer = 0;

    // Universal combat: every animal (zoo exhibit, insect, guardian, bird,
    // villager, ...) can be punched (see main.js's tryAttack) — it flashes
    // red for a moment and flinches, regardless of species. Most animals
    // have a low default hp purely so the flash/flinch always triggers;
    // "dying" doesn't remove them (see takeDamage below), so the zoo/village
    // never empties out from repeated punches.
    this.hp = def.hp ?? 3;
    this.maxHp = this.hp;
    this.hitFlash = 0;

    this.mesh = def.build();
    this.mesh.scale.setScalar(def.scale);
    this._updateY();
    this.mesh.position.set(this.position.x, this.position.y, this.position.z);
    this.mesh.userData.owner = this;
    scene.add(this.mesh);

    // Remembers each box's real color so a hit can flash it red and then
    // restore it exactly, without needing a second "damaged" material set
    // per animal.
    this._flashMats = [];
    this.mesh.traverse((obj) => {
      if (obj.isMesh && obj.material && obj.material.color) {
        this._flashMats.push({ mat: obj.material, color: obj.material.color.clone() });
      }
    });
  }

  /** Called when the player lands a punch. Flashes the model red for a
   * moment; at 0 hp the animal just flinches (picks a new wander target
   * right away) and its hp resets, rather than being removed — see the
   * class comment above. */
  takeDamage(amount = 1) {
    this.hp -= amount;
    this.hitFlash = 0.25;
    for (const { mat } of this._flashMats) mat.color.set(0xff2020);
    if (this.hp <= 0) {
      this.hp = this.maxHp;
      this.target = null;
      this.idleTime = 0;
    }
  }

  _updateY() {
    const def = this.def;
    if (this.movement === 'ground') {
      this.position.y = this.world.getSurfaceHeight(Math.floor(this.position.x), Math.floor(this.position.z));
    } else if (this.movement === 'flying') {
      const ground = this.world.getSurfaceHeight(Math.floor(this.position.x), Math.floor(this.position.z));
      const [minH, maxH] = def.hover || [0.6, 1.2];
      const hover = minH + (Math.sin(this.bobT) * 0.5 + 0.5) * (maxH - minH);
      this.position.y = ground + hover;
    } else if (this.movement === 'underwater') {
      this.position.y = SEA_LEVEL - def.depth + Math.sin(this.bobT) * 0.15;
    } else if (this.movement === 'surface') {
      this.position.y = SEA_LEVEL + 0.1 + Math.sin(this.bobT) * 0.05;
    } else if (this.movement === 'surfaceDeep') {
      this.position.y = SEA_LEVEL - 0.5 + Math.sin(this.bobT) * 0.4;
    }
  }

  _pickNewTarget() {
    if (this.movement === 'underwater' || this.movement === 'surface' || this.movement === 'surfaceDeep') {
      const angle = Math.random() * Math.PI * 2;
      const minR = this.def.minRadius ?? 0;
      const maxR = this.def.maxRadius ?? POND.radius - 2;
      const dist = minR + Math.random() * (maxR - minR);
      this.target = new THREE.Vector3(POND.x + Math.cos(angle) * dist, 0, POND.z + Math.sin(angle) * dist);
    } else {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * this.def.wanderRadius;
      this.target = new THREE.Vector3(this.home.x + Math.cos(angle) * dist, 0, this.home.z + Math.sin(angle) * dist);
    }
  }

  update(dt) {
    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      if (this.hitFlash <= 0) {
        this.hitFlash = 0;
        for (const { mat, color } of this._flashMats) mat.color.copy(color);
      }
    }
    if (this.frostTimer > 0) {
      this.frostTimer -= dt;
      return;
    }
    this.bobT += dt;

    if (!this.target) {
      this.idleTime -= dt;
      if (this.idleTime <= 0) this._pickNewTarget();
    } else {
      const dx = this.target.x - this.position.x;
      const dz = this.target.z - this.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.2) {
        this.target = null;
        this.idleTime = 1 + Math.random() * 3;
      } else {
        this.heading = Math.atan2(dx, dz);
        const step = Math.min(dist, this.def.speed * dt);
        this.position.x += Math.sin(this.heading) * step;
        this.position.z += Math.cos(this.heading) * step;
        this.walkT += dt * 8;
      }
    }

    this._updateY();
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    const legs = this.mesh.userData.legs;
    if (legs) {
      const swing = this.target ? Math.sin(this.walkT) * 0.35 : 0;
      legs.forEach((leg, i) => {
        leg.rotation.x = i % 2 === 0 ? swing : -swing;
      });
    }

    this.mesh.userData.animate?.(dt);

    const wings = this.mesh.userData.wings;
    if (wings) {
      const flap = Math.sin(this.walkT * 2) * 0.5 + 0.5;
      wings.forEach((wing, i) => {
        wing.rotation.z = (i === 0 ? 1 : -1) * flap * 0.6;
      });
    }
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}

/** Spawns and updates every creature in the zoo. */
export class AnimalManager {
  constructor(world, scene) {
    this.world = world;
    this.scene = scene;
    this.animals = [];
  }

  _spawnNear(type, cx, cz, count, radius) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      const x = cx + Math.cos(angle) * dist;
      const z = cz + Math.sin(angle) * dist;
      this.animals.push(new Animal(type, this.world, this.scene, x, z));
    }
  }

  /** Spawns one of everything, placed in the zone that matches the
   * reference zoo map: big land animals in their own habitats around the
   * pond, aquatic animals in the pond, and insects in the garden zone. */
  spawnZoo() {
    // Land animals in their themed zones.
    this._spawnNear('lion', ZONES.lion.x, ZONES.lion.z, 1, 8);
    this._spawnNear('giraffe', ZONES.giraffe.x, ZONES.giraffe.z, 2, 10);
    this._spawnNear('elephant', ZONES.elephant.x, ZONES.elephant.z, 2, 10);
    this._spawnNear('rat', ZONES.ratInsect.x, ZONES.ratInsect.z, 4, 10);

    // Hippo and frogs/crabs live right at the pond's edge.
    this._spawnRing('hippo', POND.radius - 4, POND.radius - 1, 2);
    this._spawnRing('frog', POND.radius + 1, POND.radius + 5, 4);
    this._spawnRing('crab', POND.radius + 1, POND.radius + 4, 4);

    // Pure aquatic animals live in the pond itself.
    this._spawnPond('duck', 4);
    this._spawnPond('whale', 1);
    this._spawnPond('starfish', 3);
    this._spawnPond('jellyfish', 3);

    // The forest guardian wanders its own plaza, starting right at its
    // center (radius 0 at spawn — Animal.update then lets it roam the
    // full wanderRadius from there).
    this._spawnNear('forestGuardian', GUARDIAN.x, GUARDIAN.z, 1, 0);

    // The stone guardian patrols the elephant habitat, starting at the
    // zone's center (radius 0 at spawn, same as the forest guardian).
    this._spawnNear('stoneGuardian', ZONES.elephant.x, ZONES.elephant.z, 1, 0);

    // Insects in the burrow & bug garden.
    this._spawnNear('butterfly', ZONES.ratInsect.x, ZONES.ratInsect.z, 5, 14);
    this._spawnNear('centipede', ZONES.ratInsect.x, ZONES.ratInsect.z, 3, 9);
    this._spawnNear('caterpillar', ZONES.ratInsect.x, ZONES.ratInsect.z, 3, 9);
    this._spawnNear('ant', ZONES.ratInsect.x, ZONES.ratInsect.z, 6, 7);

    // Birds and owls scattered loosely across the whole island rather than
    // tied to one exhibit zone.
    this._spawnNear('bird', 0, 0, 10, 70);
    this._spawnNear('owl', 0, 0, 5, 60);

    // Deer roam the giraffe grove's open woodland alongside the giraffes.
    this._spawnNear('deer', ZONES.giraffe.x, ZONES.giraffe.z, 4, 20);
  }

  /** Spawns a handful of wandering villagers around a point — see
   * world/zoo.js's VILLAGE and world/village.js (main.js calls this once
   * the cottages are built). */
  spawnVillagers(cx, cz, count, radius) {
    this._spawnNear('villager', cx, cz, count, radius);
  }

  /** Generic wrapper around _spawnNear for new zones (the village's
   * horses, the Blue Meadow's owls, ...) that don't need their own named
   * method — see world/zoo.js for the zone coordinates. */
  spawnGroup(type, cx, cz, count, radius) {
    this._spawnNear(type, cx, cz, count, radius);
  }

  /** Populates the Magic Forest clearing: winged frogs flitting low over
   * its glowing purple pond, and a couple of purple dragons circling high
   * above the whole clearing. Called separately from spawnZoo() since the
   * clearing is only reachable by warp pad. */
  spawnMagicForest() {
    const frogCount = 5;
    for (let i = 0; i < frogCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = MAGIC_POND.radius - 2 + Math.random() * 8;
      const x = MAGIC_POND.x + Math.cos(angle) * dist;
      const z = MAGIC_POND.z + Math.sin(angle) * dist;
      this.animals.push(new Animal('wingedFrog', this.world, this.scene, x, z));
    }

    this._spawnNear('purpleDragon', MAGIC_FOREST.x, MAGIC_FOREST.z, 2, 12);
  }

  _spawnRing(type, minRadius, maxRadius, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = minRadius + Math.random() * (maxRadius - minRadius);
      const x = POND.x + Math.cos(angle) * dist;
      const z = POND.z + Math.sin(angle) * dist;
      this.animals.push(new Animal(type, this.world, this.scene, x, z));
    }
  }

  _spawnPond(type, count) {
    const def = ANIMAL_TYPES[type];
    const maxR = def.maxRadius ?? POND.radius - 2;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * maxR;
      const x = POND.x + Math.cos(angle) * dist;
      const z = POND.z + Math.sin(angle) * dist;
      this.animals.push(new Animal(type, this.world, this.scene, x, z));
    }
  }

  // Kept for backwards compatibility with earlier saves/callers that just
  // want a few animals around a point.
  spawnAround(centerX, centerZ, config = { lion: 1, frog: 3 }) {
    for (const [type, count] of Object.entries(config)) {
      this._spawnNear(type, centerX, centerZ, count, 10);
    }
  }

  // Spawns a single earthworm right where a dirt block was just dug up
  // (see player/interaction.js's onDigDirt hook / main.js). Unlike the
  // zoo's insects, this isn't tied to any zone — it can turn up anywhere
  // dirt gets dug.
  spawnEarthwormAt(x, z) {
    const worm = new Animal('earthworm', this.world, this.scene, x + 0.5, z + 0.5);
    // A short lifespan so digging lots of dirt doesn't leave an
    // ever-growing trail of worms behind — it wriggles off after a bit,
    // unlike the zoo's permanent exhibit animals.
    worm.lifespan = 25 + Math.random() * 15;
    this.animals.push(worm);
    return worm;
  }

  update(dt) {
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const animal = this.animals[i];
      animal.update(dt);
      if (animal.lifespan != null) {
        animal.lifespan -= dt;
        if (animal.lifespan <= 0) {
          animal.dispose();
          this.animals.splice(i, 1);
        }
      }
    }
  }
}
