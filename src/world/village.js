import { BLOCK } from './blocks.js';

// A small cluster of simple timber-and-plaster cottages, built directly out
// of voxel blocks the same way the entrance gate/statue are baked into the
// terrain (see terrain.js) — real collision, so the player can walk in and
// out of them. Unlike the gate/statue, these are placed once at world
// startup (see main.js) rather than during chunk generation, since the
// village doesn't need to be regenerated procedurally the way the terrain
// does. It must be called after the chunks around world/zoo.js's VILLAGE
// are already loaded, since World.setBlock is a no-op on an unloaded chunk.
//
// The village sits well inside the flat "zoo island" (see zoo.js/terrain.js
// — within ISLAND_RADIUS the ground is a perfectly flat plane), so every
// cottage can safely assume uniform ground height across its whole
// footprint instead of needing to level its own site first.

function buildHouse(world, cx, cz, doorFacing = 'south') {
  const half = 2; // 5x5 footprint
  const groundY = world.getSurfaceHeight(cx, cz);
  const wallHeight = 3;

  // Walls, with a darker timber post at each corner.
  for (let dx = -half; dx <= half; dx++) {
    for (let dz = -half; dz <= half; dz++) {
      const onEdge = dx === -half || dx === half || dz === -half || dz === half;
      if (!onEdge) continue;
      const isCorner = (dx === -half || dx === half) && (dz === -half || dz === half);
      for (let dy = 0; dy < wallHeight; dy++) {
        world.setBlock(cx + dx, groundY + dy, cz + dz, isCorner ? BLOCK.VILLAGE_TIMBER : BLOCK.VILLAGE_WALL);
      }
    }
  }

  // Paved floor inside.
  for (let dx = -half + 1; dx <= half - 1; dx++) {
    for (let dz = -half + 1; dz <= half - 1; dz++) {
      world.setBlock(cx + dx, groundY - 1, cz + dz, BLOCK.PATH);
    }
  }

  // Doorway: a 2-tall gap in the middle of whichever wall faces outward.
  const doorDz = doorFacing === 'south' ? half : -half;
  world.setBlock(cx, groundY, cz + doorDz, BLOCK.AIR);
  world.setBlock(cx, groundY + 1, cz + doorDz, BLOCK.AIR);

  // Gable roof: a wide overhanging eave, a narrower course above it, then a
  // single-block ridge line along the top.
  for (let dx = -half - 1; dx <= half + 1; dx++) {
    for (let dz = -half - 1; dz <= half + 1; dz++) {
      world.setBlock(cx + dx, groundY + wallHeight, cz + dz, BLOCK.VILLAGE_ROOF);
    }
  }
  for (let dx = -half; dx <= half; dx++) {
    for (let dz = -half; dz <= half; dz++) {
      world.setBlock(cx + dx, groundY + wallHeight + 1, cz + dz, BLOCK.VILLAGE_ROOF_DARK);
    }
  }
  for (let dx = -half + 1; dx <= half - 1; dx++) {
    world.setBlock(cx + dx, groundY + wallHeight + 2, cz, BLOCK.VILLAGE_ROOF);
  }
}

// Offsets from the village center (see zoo.js's VILLAGE), spread around a
// small central square, each with a door facing back toward that square.
const HOUSE_LAYOUT = [
  { dx: -12, dz: -10, doorFacing: 'south' },
  { dx: 10, dz: -11, doorFacing: 'south' },
  { dx: -13, dz: 9, doorFacing: 'north' },
  { dx: 11, dz: 10, doorFacing: 'north' },
  { dx: 0, dz: -17, doorFacing: 'south' },
];

/** Builds every cottage plus a lamp post at the village center (so the
 * square stays lit once night — and its ghosts, see world/ghost.js — rolls
 * in). See world/animals.js's 'villager' type and world/golem.js for the
 * NPCs spawned here (main.js wires both up alongside this call). */
export function buildVillage(world, village) {
  for (const { dx, dz, doorFacing } of HOUSE_LAYOUT) {
    buildHouse(world, village.x + dx, village.z + dz, doorFacing);
  }

  const lampY = world.getSurfaceHeight(village.x, village.z);
  for (let dy = 0; dy < 3; dy++) world.setBlock(village.x, lampY + dy, village.z, BLOCK.VILLAGE_TIMBER);
  world.setBlock(village.x, lampY + 3, village.z, BLOCK.GLOWSTONE);
}
