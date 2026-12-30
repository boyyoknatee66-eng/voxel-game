// Central registry of block types. Each block has an id (used in the chunk
// data array), a display name, and a color per face (or a single color for
// all faces). Colors are plain hex ints so we can render blocks with
// MeshLambertMaterial + vertex colors instead of needing texture images.

export const BLOCK = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  WOOD: 5,
  LEAVES: 6,
  WATER: 7,
  SNOW: 8,
  PATH: 9,
  PALM_WOOD: 10,
  PALM_LEAVES: 11,
  MANGO_LEAVES: 12,
  MANGOSTEEN_LEAVES: 13,
  // Materials for the entrance guardian statue (see world/statue.js). Kept
  // separate from the natural-terrain palette above.
  STATUE_BLACK: 14,
  STATUE_PURPLE: 15,
  STATUE_PURPLE_DARK: 16,
  STATUE_RED: 17,
  STATUE_WHITE: 18,
  STATUE_SILVER: 19,
  STATUE_STONE: 20,
  // Materials for the second landmark, the forest guardian (see
  // world/guardian.js). An original tall woodland-spirit design, kept
  // separate from the entrance statue's palette above.
  GUARDIAN_BARK: 21,
  GUARDIAN_BARK_DARK: 22,
  GUARDIAN_VINE: 23,
  GUARDIAN_EYE: 24,
  GUARDIAN_ANTLER: 25,
  GUARDIAN_MOSS: 26,
  // Materials for the third landmark, the elephant zone's stone guardian
  // (see world/stoneGuardian.js). An original hulking golem of dark
  // granite veined with glowing crystal, kept separate from the other
  // two landmarks' palettes above.
  STONEG_BODY: 27,
  STONEG_BODY_LIGHT: 28,
  STONEG_CRYSTAL: 29,
  STONEG_CRYSTAL_DARK: 30,
  // Magic Forest: a distant, fey clearing reached by warp pad (see
  // world/magicForest.js). Purple-leaved trees and a glowing enchanted
  // pond, kept separate from the natural-terrain palette above.
  MAGIC_LEAVES: 31,
  WATER_PURPLE: 32,
  // The warp pad platform itself: a plain violet paving stone plus a
  // brighter glowing "core" block for the center tile and corner beacons.
  WARP_PAD: 33,
  WARP_PAD_CORE: 34,
  // A placeable, glowing purple crystal — paired with purple water (see
  // WATER_PURPLE above) to hatch a dragon egg (world/dragonEgg.js).
  CRYSTAL_PURPLE: 35,
  // A placeable block that lights up the dark (see the `light` data field
  // below and World's point-light management in world/world.js).
  GLOWSTONE: 36,
  // Ground-cover decorations, rendered as X-shaped cross sprites instead of
  // full cubes (see the `cross` data field and chunk.js's decor mesh
  // bucket). Scattered across every grassy column in the world during
  // terrain generation (see terrain.js's scatterGroundCover).
  TALL_GRASS: 37,
  FLOWER: 38,
  SUNFLOWER: 39,
  // Materials for the village's simple timber-and-plaster cottages (see
  // world/village.js). Kept separate from the other landmark palettes.
  VILLAGE_WALL: 40,
  VILLAGE_TIMBER: 41,
  VILLAGE_ROOF: 42,
  VILLAGE_ROOF_DARK: 43,
  // The Blue Meadow: a strange tinted clearing (see world/blueMeadow.js)
  // with cobalt-blue ground cover and matching flowers, home to a flock of
  // blue owls.
  BLUE_DIRT: 44,
  BLUE_FLOWER: 45,
  // Molten rock for the Lava Pit (see world/lavaPit.js). Solid like Glowstone
  // (so the player can't wade into it).
  LAVA: 46,
  // Materials for the elephant zone's house (see world/house.js).
  BRICK: 47,
  BRICK_LIGHT: 48,
  DARK_WOOD: 49,
  GLASS: 50,
  ROOF_TAN: 51,
  // Upgrade Factory materials (see world/factory.js).
  METAL: 52,
  HAZARD: 53,
};

// Non-block hotbar entries: tools/objects placed or used in a way that
// isn't just "fill this voxel with this id" (see player/interaction.js).
export const ITEM = {
  DRAGON_EGG: 1001,
  BUCKET: 1002,
  // A gray knight statue. Placing it on stone awakens a Stone Knight that
  // guards the player; placing it in water awakens a Water Knight that
  // guards the player and can warp to catch up (see
  // world/knightStatue.js). Placed anywhere else, it stays an inert statue.
  KNIGHT_STATUE: 1003,
  // An original wristband gadget (own name/design — a teal gem set in a
  // silver band, not modeled on any existing franchise's device): opens a
  // menu to pick a form to take (see player/forms in main.js and
  // player/interaction.js's onOpenFormMenu hook). Switching is instant and
  // unlimited, with no cooldown.
  TRANSFORM_DEVICE: 1004,
};

export const ITEM_DATA = {
  [ITEM.DRAGON_EGG]: {
    name: 'Dragon Egg',
    color: 0xf0e6ff,
  },
  [ITEM.BUCKET]: {
    name: 'Bucket',
    color: 0xb0b0ba,
  },
  [ITEM.KNIGHT_STATUE]: {
    name: 'Knight Statue',
    color: 0x9aa0a6,
  },
  [ITEM.TRANSFORM_DEVICE]: {
    name: 'Transform Band',
    color: 0x4fd1c5,
  },
};

// top, bottom, side
const colorSet = (top, bottom, side) => ({ top, bottom, side: side ?? top });

export const BLOCK_DATA = {
  [BLOCK.GRASS]: {
    name: 'Grass',
    colors: colorSet(0x5c9e3f, 0x7a5230, 0x6b8f3a),
    solid: true,
    transparent: false,
  },
  [BLOCK.DIRT]: {
    name: 'Dirt',
    colors: colorSet(0x7a5230, 0x7a5230, 0x7a5230),
    solid: true,
    transparent: false,
  },
  [BLOCK.STONE]: {
    name: 'Stone',
    colors: colorSet(0x8a8a8a, 0x8a8a8a, 0x8a8a8a),
    solid: true,
    transparent: false,
  },
  [BLOCK.SAND]: {
    name: 'Sand',
    colors: colorSet(0xdccd8f, 0xdccd8f, 0xdccd8f),
    solid: true,
    transparent: false,
  },
  [BLOCK.WOOD]: {
    name: 'Wood',
    colors: colorSet(0x8a6642, 0x8a6642, 0x6b4a2b),
    solid: true,
    transparent: false,
  },
  [BLOCK.LEAVES]: {
    name: 'Leaves',
    colors: colorSet(0x3e7a2d, 0x3e7a2d, 0x3e7a2d),
    solid: true,
    transparent: true,
  },
  [BLOCK.WATER]: {
    name: 'Water',
    colors: colorSet(0x3a6fd8, 0x3a6fd8, 0x3a6fd8),
    solid: false,
    transparent: true,
  },
  [BLOCK.SNOW]: {
    name: 'Snow',
    colors: colorSet(0xf0f4f8, 0xf0f4f8, 0xf0f4f8),
    solid: true,
    transparent: false,
  },
  [BLOCK.PATH]: {
    name: 'Path',
    colors: colorSet(0xd9c08f, 0xc9ad78, 0xcfb482),
    solid: true,
    transparent: false,
  },
  [BLOCK.PALM_WOOD]: {
    name: 'Palm Wood',
    colors: colorSet(0x9c7a4a, 0x9c7a4a, 0x8a6a3e),
    solid: true,
    transparent: false,
  },
  [BLOCK.PALM_LEAVES]: {
    name: 'Palm Leaves',
    colors: colorSet(0x5cb33e, 0x5cb33e, 0x5cb33e),
    solid: true,
    transparent: true,
  },
  [BLOCK.MANGO_LEAVES]: {
    name: 'Mango Leaves',
    colors: colorSet(0x2f6b2a, 0x2f6b2a, 0x2f6b2a),
    solid: true,
    transparent: true,
  },
  [BLOCK.MANGOSTEEN_LEAVES]: {
    name: 'Mangosteen Leaves',
    colors: colorSet(0x1f4d33, 0x1f4d33, 0x1f4d33),
    solid: true,
    transparent: true,
  },
  [BLOCK.STATUE_BLACK]: {
    name: 'Statue Armor',
    colors: colorSet(0x18181d, 0x18181d, 0x121216),
    solid: true,
    transparent: false,
  },
  [BLOCK.STATUE_PURPLE]: {
    name: 'Statue Purple',
    colors: colorSet(0x7a35c9, 0x7a35c9, 0x6a2cb0),
    solid: true,
    transparent: false,
  },
  [BLOCK.STATUE_PURPLE_DARK]: {
    name: 'Statue Purple (shade)',
    colors: colorSet(0x4a1f80, 0x4a1f80, 0x3d1a6b),
    solid: true,
    transparent: false,
  },
  [BLOCK.STATUE_RED]: {
    name: 'Statue Red',
    colors: colorSet(0xc92a35, 0xc92a35, 0xa8222c),
    solid: true,
    transparent: false,
  },
  [BLOCK.STATUE_WHITE]: {
    name: 'Statue White',
    colors: colorSet(0xdcdcdc, 0xdcdcdc, 0xc9c9c9),
    solid: true,
    transparent: false,
  },
  [BLOCK.STATUE_SILVER]: {
    name: 'Statue Silver',
    colors: colorSet(0x9aa0a6, 0x9aa0a6, 0x82878d),
    solid: true,
    transparent: false,
  },
  [BLOCK.STATUE_STONE]: {
    name: 'Statue Plinth',
    colors: colorSet(0x6e6e76, 0x5a5a60, 0x63636a),
    solid: true,
    transparent: false,
  },
  [BLOCK.GUARDIAN_BARK]: {
    name: 'Guardian Bark',
    colors: colorSet(0x4a3626, 0x4a3626, 0x3e2c1e),
    solid: true,
    transparent: false,
  },
  [BLOCK.GUARDIAN_BARK_DARK]: {
    name: 'Guardian Bark (shade)',
    colors: colorSet(0x2e2117, 0x2e2117, 0x241a12),
    solid: true,
    transparent: false,
  },
  [BLOCK.GUARDIAN_VINE]: {
    name: 'Guardian Vine',
    colors: colorSet(0x4f7a2e, 0x4f7a2e, 0x426924),
    solid: true,
    transparent: false,
  },
  [BLOCK.GUARDIAN_EYE]: {
    name: 'Guardian Eye',
    colors: colorSet(0xe8c04a, 0xe8c04a, 0xd6ab32),
    solid: true,
    transparent: false,
  },
  [BLOCK.GUARDIAN_ANTLER]: {
    name: 'Guardian Antler',
    colors: colorSet(0xcbb896, 0xcbb896, 0xb8a37e),
    solid: true,
    transparent: false,
  },
  [BLOCK.GUARDIAN_MOSS]: {
    name: 'Guardian Moss',
    colors: colorSet(0x6f8f3e, 0x6f8f3e, 0x5e7a34),
    solid: true,
    transparent: false,
  },
  [BLOCK.STONEG_BODY]: {
    name: 'Stone Guardian Granite',
    colors: colorSet(0x4a4a52, 0x4a4a52, 0x3e3e45),
    solid: true,
    transparent: false,
  },
  [BLOCK.STONEG_BODY_LIGHT]: {
    name: 'Stone Guardian Granite (light)',
    colors: colorSet(0x6b6b74, 0x6b6b74, 0x5c5c64),
    solid: true,
    transparent: false,
  },
  [BLOCK.STONEG_CRYSTAL]: {
    name: 'Stone Guardian Crystal',
    colors: colorSet(0x4ae8c4, 0x4ae8c4, 0x3bc9a8),
    solid: true,
    transparent: false,
  },
  [BLOCK.STONEG_CRYSTAL_DARK]: {
    name: 'Stone Guardian Crystal (shade)',
    colors: colorSet(0x2a9a80, 0x2a9a80, 0x22816b),
    solid: true,
    transparent: false,
  },
  [BLOCK.MAGIC_LEAVES]: {
    name: 'Magic Leaves',
    colors: colorSet(0x8e3bdb, 0x8e3bdb, 0x7a2fc2),
    solid: true,
    transparent: true,
  },
  [BLOCK.WATER_PURPLE]: {
    name: 'Enchanted Water',
    colors: colorSet(0x9b3fe0, 0x9b3fe0, 0x9b3fe0),
    solid: false,
    transparent: true,
  },
  [BLOCK.WARP_PAD]: {
    name: 'Warp Pad',
    colors: colorSet(0x6a2fb0, 0x4a2080, 0x5a2590),
    solid: true,
    transparent: false,
  },
  [BLOCK.WARP_PAD_CORE]: {
    name: 'Warp Pad Core',
    colors: colorSet(0xe0b8ff, 0xcf9ef5, 0xd4a8ff),
    solid: true,
    transparent: false,
  },
  [BLOCK.CRYSTAL_PURPLE]: {
    name: 'Purple Crystal',
    colors: colorSet(0xb066ff, 0x8a3fe0, 0x9f52f2),
    solid: true,
    transparent: false,
  },
  [BLOCK.GLOWSTONE]: {
    name: 'Glowstone',
    colors: colorSet(0xfff2b0, 0xe8d27a, 0xfff0a0),
    solid: true,
    transparent: false,
    // Picked up by World to spawn a real THREE.PointLight centered on the
    // block (see world/world.js's _updateLightAt).
    light: { color: 0xffe9a3, intensity: 1.6, distance: 13 },
  },
  [BLOCK.TALL_GRASS]: {
    name: 'Tall Grass',
    colors: colorSet(0x6fae3f, 0x6fae3f, 0x6fae3f),
    solid: false,
    transparent: true,
    // Rendered as an X of two crossed quads instead of a cube — see
    // chunk.js's buildMesh / decor mesh bucket.
    cross: true,
  },
  [BLOCK.FLOWER]: {
    name: 'Flower',
    colors: colorSet(0xe0485a, 0xe0485a, 0xe0485a),
    solid: false,
    transparent: true,
    cross: true,
  },
  [BLOCK.SUNFLOWER]: {
    name: 'Sunflower',
    colors: colorSet(0xf0c419, 0xf0c419, 0xf0c419),
    solid: false,
    transparent: true,
    cross: true,
  },
  [BLOCK.VILLAGE_WALL]: {
    name: 'Cottage Plaster',
    colors: colorSet(0xe8d9ae, 0xe8d9ae, 0xdccb9a),
    solid: true,
    transparent: false,
  },
  [BLOCK.VILLAGE_TIMBER]: {
    name: 'Cottage Timber',
    colors: colorSet(0x5a3a24, 0x5a3a24, 0x4a301d),
    solid: true,
    transparent: false,
  },
  [BLOCK.VILLAGE_ROOF]: {
    name: 'Cottage Roof',
    colors: colorSet(0xa8452f, 0xa8452f, 0x8f3a27),
    solid: true,
    transparent: false,
  },
  [BLOCK.VILLAGE_ROOF_DARK]: {
    name: 'Cottage Roof (shade)',
    colors: colorSet(0x7d3122, 0x7d3122, 0x69291d),
    solid: true,
    transparent: false,
  },
  [BLOCK.BLUE_DIRT]: {
    name: 'Blue Dirt',
    colors: colorSet(0x3a5fd0, 0x2a4aa8, 0x3350bc),
    solid: true,
    transparent: false,
  },
  [BLOCK.BLUE_FLOWER]: {
    name: 'Blue Flower',
    colors: colorSet(0x5ab0ff, 0x5ab0ff, 0x5ab0ff),
    solid: false,
    transparent: true,
    cross: true,
  },
  [BLOCK.LAVA]: {
    name: 'Lava',
    colors: colorSet(0xff7320, 0xb33c12, 0xe85a1a),
    solid: true,
    transparent: false,
  },
  [BLOCK.BRICK]: {
    name: 'Brick',
    colors: colorSet(0x9c3b2e, 0x9c3b2e, 0x9c3b2e),
    solid: true,
    transparent: false,
  },
  [BLOCK.BRICK_LIGHT]: {
    name: 'Light Brick',
    colors: colorSet(0xe3d9c4, 0xe3d9c4, 0xe3d9c4),
    solid: true,
    transparent: false,
  },
  [BLOCK.DARK_WOOD]: {
    name: 'Dark Wood',
    colors: colorSet(0x3b2a1a, 0x3b2a1a, 0x3b2a1a),
    solid: true,
    transparent: false,
  },
  [BLOCK.GLASS]: {
    name: 'Glass',
    colors: colorSet(0xbfe3f0, 0xbfe3f0, 0xbfe3f0),
    solid: true,
    transparent: true,
  },
  [BLOCK.ROOF_TAN]: {
    name: 'Roof Tile',
    colors: colorSet(0xd8c49a, 0xd8c49a, 0xd8c49a),
    solid: true,
    transparent: false,
  },
  [BLOCK.METAL]: {
    name: 'Metal Plate',
    colors: colorSet(0x8d99a6, 0x77828e, 0x66707a),
    solid: true,
    transparent: false,
  },
  [BLOCK.HAZARD]: {
    name: 'Hazard Plate',
    colors: colorSet(0xf2b705, 0xd9a204, 0xb88a03),
    solid: true,
    transparent: false,
  },
};

export function isSolid(blockId) {
  if (blockId === BLOCK.AIR) return false;
  const data = BLOCK_DATA[blockId];
  return data ? data.solid : false;
}

export function isTransparent(blockId) {
  if (blockId === BLOCK.AIR) return true;
  const data = BLOCK_DATA[blockId];
  return data ? data.transparent : false;
}

// What the hotbar lets the player place or use, in order. Each entry is
// either a placeable block ({ kind: 'block', id: a BLOCK.* id }) or a
// special tool/object ({ kind: 'item', id: an ITEM.* id }) whose effect is
// handled by player/interaction.js instead of a plain setBlock. Slots 1-9
// map to keys 1-9 and the 10th slot maps to the "0" key.
const block = (id) => ({ kind: 'block', id });
const item = (id) => ({ kind: 'item', id });

export const HOTBAR = [
  block(BLOCK.GRASS),
  block(BLOCK.DIRT),
  block(BLOCK.STONE),
  block(BLOCK.WOOD),
  block(BLOCK.LEAVES),
  block(BLOCK.SAND),
  block(BLOCK.SNOW),
  block(BLOCK.CRYSTAL_PURPLE),
  block(BLOCK.GLOWSTONE),
  item(ITEM.DRAGON_EGG),
  item(ITEM.BUCKET),
  item(ITEM.KNIGHT_STATUE),
  item(ITEM.TRANSFORM_DEVICE),
];
