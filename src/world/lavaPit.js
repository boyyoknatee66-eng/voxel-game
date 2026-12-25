import { BLOCK } from './blocks.js';

// A sunken lava lake on the other side of the pond from the Blue Meadow.
// Registered through World.addStructure (see main.js). Its glow is a single
// light added in main.js: one light per lava block would stall the renderer.

export function buildLavaPit(world, zone) {
  const r = Math.round(zone.radius * 0.55);
  const rim = r + 3; // bare stone shore where the Ember Boxes sit
  for (let dx = -rim; dx <= rim; dx++) {
    for (let dz = -rim; dz <= rim; dz++) {
      const dist = Math.hypot(dx, dz);
      if (dist > rim) continue;
      const x = zone.x + dx;
      const z = zone.z + dz;
      const top = world.getSurfaceHeight(x, z);
      world.setBlock(x, top, z, BLOCK.AIR); // clear grass and flowers
      if (dist > r) {
        world.setBlock(x, top - 1, z, BLOCK.STONE);
        continue;
      }
      world.setBlock(x, top - 1, z, BLOCK.AIR);
      world.setBlock(x, top - 2, z, BLOCK.LAVA);
    }
  }
}
