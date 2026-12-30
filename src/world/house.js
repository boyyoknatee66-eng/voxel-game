import { BLOCK } from './blocks.js';
import { ZONES, ISLAND_HEIGHT } from './zoo.js';
import { CHUNK_SIZE_X, CHUNK_SIZE_Z } from './chunk.js';

// A two-story house for the elephant zone, loosely modeled on a reference
// screenshot: stone foundation, red/cream brick walls between dark wood
// corner posts, glass windows, a second-floor balcony and a cream stepped
// pyramid roof.

// 7x7 footprint on the south side of the zone: clear of the path from the
// pond, the mango trees, and most of the stone guardian's patrol circle.
// The door (z=0 wall) faces back toward the zone center.
export const HOUSE_ORIGIN = { x: ZONES.elephant.x - 5, z: ZONES.elephant.z + 11 };

const W = 7;
const D = 7;
const FLOOR1_H = 4; // y 1..4 (y=0 is the foundation)
const FLOOR2_H = 3; // y 6..8 (y=5 is the upper floor slab)

function buildHouseBlocks() {
  const blocks = [];
  const set = (x, y, z, block) => blocks.push({ x, y, z, block });
  const fill = (inset, y, block) => {
    for (let x = inset; x < W - inset; x++) {
      for (let z = inset; z < D - inset; z++) set(x, y, z, block);
    }
  };
  const isCorner = (x, z) => (x === 0 || x === W - 1) && (z === 0 || z === D - 1);
  const isPerimeter = (x, z) => x === 0 || x === W - 1 || z === 0 || z === D - 1;

  fill(0, 0, BLOCK.STONE);

  for (let y = 1; y <= FLOOR1_H; y++) {
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; z++) {
        if (!isPerimeter(x, z)) continue;
        if (isCorner(x, z)) { set(x, y, z, BLOCK.DARK_WOOD); continue; }
        if (z === 0 && x === 3 && y <= 2) continue; // door
        const front = z === 0 && (x === 1 || x === 5) && (y === 2 || y === 3);
        const side = (x === 0 || x === W - 1) && z === 3 && (y === 2 || y === 3);
        if (front || side) { set(x, y, z, BLOCK.GLASS); continue; }
        set(x, y, z, (x + z + y) % 2 === 0 ? BLOCK.BRICK : BLOCK.BRICK_LIGHT);
      }
    }
  }

  fill(0, FLOOR1_H + 1, BLOCK.WOOD);

  // Balcony and railing posts.
  for (let x = 1; x <= 5; x++) set(x, FLOOR1_H + 1, -1, BLOCK.STONE);
  for (const x of [1, 3, 5]) set(x, FLOOR1_H + 2, -1, BLOCK.DARK_WOOD);

  const floor2Base = FLOOR1_H + 2;
  for (let dy = 0; dy < FLOOR2_H; dy++) {
    const y = floor2Base + dy;
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; z++) {
        if (!isPerimeter(x, z)) continue;
        if (isCorner(x, z)) set(x, y, z, BLOCK.DARK_WOOD);
        else if (z === 0 && x >= 2 && x <= 4 && dy >= 1) set(x, y, z, BLOCK.GLASS);
        else if (x === 2 || x === 4 || z === 2 || z === 4) set(x, y, z, BLOCK.DARK_WOOD);
        else set(x, y, z, BLOCK.BRICK_LIGHT);
      }
    }
  }

  // Overhanging eave, then a stepped pyramid.
  const roofBase = floor2Base + FLOOR2_H;
  fill(-1, roofBase, BLOCK.ROOF_TAN);
  for (let step = 0; step <= 3; step++) fill(step, roofBase + 1 + step, BLOCK.ROOF_TAN);

  return blocks;
}

const HOUSE_BLOCKS = [];

export function buildElephantHouse(chunk, wx0, wz0) {
  if (HOUSE_BLOCKS.length === 0) HOUSE_BLOCKS.push(...buildHouseBlocks());
  for (const { x, y, z, block } of HOUSE_BLOCKS) {
    const lx = HOUSE_ORIGIN.x + x - wx0;
    const lz = HOUSE_ORIGIN.z + z - wz0;
    if (lx < 0 || lx >= CHUNK_SIZE_X || lz < 0 || lz >= CHUNK_SIZE_Z) continue;
    chunk.setBlock(lx, ISLAND_HEIGHT + y, lz, block);
  }
}
