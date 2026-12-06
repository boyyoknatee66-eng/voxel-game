// Layout for the Magic Forest: a fey clearing far from the zoo island,
// reached by stepping onto a warp pad rather than walking there. Kept in
// its own file (like zoo.js is for the island) so terrain.js, animals.js
// and main.js all agree on where everything sits.

import { ZONES, ISLAND_HEIGHT } from './zoo.js';

// Far enough from the zoo island (radius 100 + margin 30) that normal
// terrain rolls between the two — the warp pad is the only quick way in.
export const MAGIC_FOREST = { x: 230, z: 0, radius: 42 };
export const MAGIC_FOREST_MARGIN = 20; // blend distance back into normal terrain
// Flat clearing height — matches the zoo island's so both read as the same
// kind of "levelled, safely-above-sea-level" ground.
export const MAGIC_FOREST_HEIGHT = ISLAND_HEIGHT;

// The glowing purple pond at the clearing's center.
export const MAGIC_POND = { x: MAGIC_FOREST.x, z: MAGIC_FOREST.z, radius: 11 };

// How close (in blocks, measured on the ground plane) the player needs to
// stand to a pad's trigger point to warp, and how big the physical
// platform built into the terrain is (a (2*footprint+1)^2 square).
export const WARP_PAD_RADIUS = 1.8;
export const WARP_PAD_FOOTPRINT = 2;

// One pad tucked into the outer edge of the Burrow & Bug Garden (a short
// walk from the pond), and a matching pad on the near shore of the magic
// forest's glowing pond. Stepping onto either one warps you to the other.
export const WARP_PAD_ZOO = { x: ZONES.ratInsect.x + 17, z: ZONES.ratInsect.z + 15 };
export const WARP_PAD_FOREST = { x: MAGIC_FOREST.x, z: MAGIC_FOREST.z + MAGIC_POND.radius + 7 };

// Arrival points are offset a few blocks from the destination pad's own
// trigger zone, so stepping out of a warp doesn't immediately trigger the
// return trip back.
export const WARP_LINKS = [
  {
    from: WARP_PAD_ZOO,
    arrive: { x: WARP_PAD_FOREST.x, z: WARP_PAD_FOREST.z + 3 },
    label: 'ป่าเวทมนตร์ (the Magic Forest)',
  },
  {
    from: WARP_PAD_FOREST,
    arrive: { x: WARP_PAD_ZOO.x, z: WARP_PAD_ZOO.z + 3 },
    label: 'สวนสัตว์ (the Zoo)',
  },
];

export function distanceToMagicForest(wx, wz) {
  return Math.hypot(wx - MAGIC_FOREST.x, wz - MAGIC_FOREST.z);
}
