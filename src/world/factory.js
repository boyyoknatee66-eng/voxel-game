import { BLOCK } from './blocks.js';
import { isOnPath } from './zoo.js';

// The Upgrade Factory: a walk-in workshop where two forms can be fused (see
// main.js), with a launch pad outside for the pilotable mech (mech.js).
// Registered through World.addStructure.

const HALF_W = 7;
const HALF_D = 5;
const HEIGHT = 6;

/** True while a player standing at `pos` is inside the workshop. */
export function isInsideFactory(zone, pos) {
  return Math.abs(pos.x - (zone.x + 0.5)) < HALF_W && Math.abs(pos.z - (zone.z + 0.5)) < HALF_D
    && pos.y < zone.groundY + HEIGHT;
}

export function buildFactory(world, zone, pad) {
  const y = world.getSurfaceHeight(zone.x, zone.z); // first air block
  const set = (dx, dy, dz, id) => world.setBlock(zone.x + dx, y + dy, zone.z + dz, id);

  // Yard: clear the grass around the building.
  for (let dx = -HALF_W - 2; dx <= HALF_W + 2; dx++) {
    for (let dz = -HALF_D - 2; dz <= HALF_D + 2; dz++) {
      set(dx, 0, dz, BLOCK.AIR);
      if (!isOnPath(zone.x + dx, zone.z + dz)) set(dx, -1, dz, BLOCK.STONE);
    }
  }

  for (let dx = -HALF_W; dx <= HALF_W; dx++) {
    for (let dz = -HALF_D; dz <= HALF_D; dz++) {
      const sideX = Math.abs(dx) === HALF_W;
      const sideZ = Math.abs(dz) === HALF_D;
      const edge = sideX || sideZ;
      set(dx, -1, dz, edge ? BLOCK.HAZARD : BLOCK.METAL);
      for (let dy = 0; dy < HEIGHT; dy++) {
        let id = BLOCK.AIR;
        if (edge) {
          id = (sideX && sideZ) || dy === HEIGHT - 1 ? BLOCK.HAZARD : BLOCK.METAL;
          const window = (dy === 2 || dy === 3) && !(sideX && sideZ) && (sideX ? dz : dx) % 3 === 0;
          if (window) id = BLOCK.GLASS;
          // Wide doorway facing the pond.
          if (dz === -HALF_D && Math.abs(dx) <= 2 && dy < 4) id = BLOCK.AIR;
        }
        set(dx, dy, dz, id);
      }
      set(dx, HEIGHT, dz, edge ? BLOCK.HAZARD : BLOCK.METAL);
    }
  }

  // Fusion chamber: glowing core inside glass at the back wall.
  for (let dy = 0; dy < 4; dy++) {
    set(0, dy, 3, dy === 0 || dy === 3 ? BLOCK.HAZARD : BLOCK.GLOWSTONE);
    for (const dx of [-1, 1]) set(dx, dy, 3, BLOCK.GLASS);
  }
  set(-5, HEIGHT - 1, 0, BLOCK.GLOWSTONE);
  set(5, HEIGHT - 1, 0, BLOCK.GLOWSTONE);

  // Two chimneys.
  for (const dx of [-5, 5]) {
    for (let dy = HEIGHT + 1; dy <= HEIGHT + 4; dy++) set(dx, dy, 3, dy === HEIGHT + 4 ? BLOCK.HAZARD : BLOCK.BRICK);
  }

  // Mech launch pad.
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
      const rim = Math.abs(dx) === 2 || Math.abs(dz) === 2;
      world.setBlock(pad.x + dx, y - 1, pad.z + dz, rim ? BLOCK.HAZARD : BLOCK.METAL);
      world.setBlock(pad.x + dx, y, pad.z + dz, BLOCK.AIR);
    }
  }
}
