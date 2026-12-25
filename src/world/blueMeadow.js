import { BLOCK } from './blocks.js';
import { isOnPath } from './zoo.js';

// The Blue Meadow: a round patch of the island with cobalt-blue topsoil and
// matching flowers. Registered through World.addStructure (see main.js).

// Repeatable pseudo-random value per column, so flowers come back in the same
// places when a chunk is regenerated.
function hash(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function buildBlueMeadow(world, zone) {
  const r = zone.radius;
  for (let dx = -r; dx <= r; dx++) {
    for (let dz = -r; dz <= r; dz++) {
      const dist = Math.hypot(dx, dz);
      if (dist > r) continue;
      const x = zone.x + dx;
      const z = zone.z + dz;
      if (isOnPath(x, z)) continue; // leave the road through the meadow
      const top = world.getSurfaceHeight(x, z);
      world.setBlock(x, top - 1, z, BLOCK.BLUE_DIRT);
      // Flowers thin out toward the edge.
      const flower = hash(x, z) < 0.12 * (1 - dist / r) + 0.05;
      world.setBlock(x, top, z, flower ? BLOCK.BLUE_FLOWER : BLOCK.AIR);
    }
  }
}
