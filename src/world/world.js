import * as THREE from 'three';
import { Chunk, CHUNK_SIZE_X, CHUNK_SIZE_Y, CHUNK_SIZE_Z } from './chunk.js';
import { BLOCK, BLOCK_DATA, isSolid } from './blocks.js';
import { generateChunk } from './terrain.js';
import { ISLAND_HEIGHT } from './zoo.js';

function chunkKey(cx, cz) {
  return `${cx},${cz}`;
}

/**
 * Owns all loaded chunks, streams them in/out around the player, and is the
 * single place other systems (player physics, raycasting, UI) go through to
 * read or write individual blocks regardless of which chunk they live in.
 */
export class World {
  constructor(scene, { viewDistance = 4, seed = 1337 } = {}) {
    this.scene = scene;
    this.viewDistance = viewDistance;
    this.seed = seed;
    this.chunks = new Map();
    this.lastPlayerChunk = { cx: null, cz: null };
    // Limits how many chunk (re)builds happen per frame to avoid hitches.
    this.maxBuildsPerFrame = 2;
    this.buildQueue = [];
    // Real THREE.PointLights for every placed glow block (see
    // blocks.js's BLOCK_DATA[...].light), keyed by "x,y,z" world position.
    this.lights = new Map();
    // Hand-built structures (village, Blue Meadow, Lava Pit) that are
    // re-stamped onto a chunk every time it is generated.
    this.structures = [];
  }

  /** Registers a structure builder and applies it to the loaded chunks. It
   * receives an object with setBlock and getSurfaceHeight, and must only be
   * used on the flat zoo island. */
  addStructure(build) {
    this.structures.push(build);
    for (const chunk of this.chunks.values()) {
      if (this._stamp(chunk, build)) this.queueRebuild(chunk);
    }
  }

  // Runs one builder, keeping only the blocks that fall inside `chunk`.
  _stamp(chunk, build) {
    let touched = false;
    build({
      getSurfaceHeight: () => ISLAND_HEIGHT + 1,
      setBlock: (x, y, z, id) => {
        const { cx, cz, lx, lz } = this.worldToLocal(x, z);
        if (cx !== chunk.cx || cz !== chunk.cz) return;
        chunk.setBlock(lx, y, lz, id);
        this._updateLightAt(x, y, z, id);
        touched = true;
      },
    });
    return touched;
  }

  getOrCreateChunk(cx, cz) {
    const key = chunkKey(cx, cz);
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = new Chunk(this, cx, cz);
      generateChunk(chunk, this.seed);
      for (const build of this.structures) this._stamp(chunk, build);
      this.chunks.set(key, chunk);
      this.buildQueue.push(chunk);
    }
    return chunk;
  }

  getChunkAt(worldX, worldZ) {
    const cx = Math.floor(worldX / CHUNK_SIZE_X);
    const cz = Math.floor(worldZ / CHUNK_SIZE_Z);
    return this.chunks.get(chunkKey(cx, cz)) ?? null;
  }

  worldToLocal(worldX, worldZ) {
    const cx = Math.floor(worldX / CHUNK_SIZE_X);
    const cz = Math.floor(worldZ / CHUNK_SIZE_Z);
    const lx = worldX - cx * CHUNK_SIZE_X;
    const lz = worldZ - cz * CHUNK_SIZE_Z;
    return { cx, cz, lx, lz };
  }

  getBlock(worldX, worldY, worldZ) {
    if (worldY < 0 || worldY >= CHUNK_SIZE_Y) return BLOCK.AIR;
    const { cx, cz, lx, lz } = this.worldToLocal(worldX, worldZ);
    const chunk = this.chunks.get(chunkKey(cx, cz));
    if (!chunk) return BLOCK.AIR;
    return chunk.getBlock(lx, worldY, lz);
  }

  setBlock(worldX, worldY, worldZ, id) {
    if (worldY < 0 || worldY >= CHUNK_SIZE_Y) return;
    const { cx, cz, lx, lz } = this.worldToLocal(worldX, worldZ);
    const chunk = this.chunks.get(chunkKey(cx, cz));
    if (!chunk) return;
    chunk.setBlock(lx, worldY, lz, id);
    this.queueRebuild(chunk);
    this._updateLightAt(worldX, worldY, worldZ, id);

    // If the edited block is on a chunk border, the neighboring chunk's
    // mesh also needs rebuilding since its culled faces may now differ.
    if (lx === 0) this.queueRebuildAt(cx - 1, cz);
    if (lx === CHUNK_SIZE_X - 1) this.queueRebuildAt(cx + 1, cz);
    if (lz === 0) this.queueRebuildAt(cx, cz - 1);
    if (lz === CHUNK_SIZE_Z - 1) this.queueRebuildAt(cx, cz + 1);
  }

  queueRebuildAt(cx, cz) {
    const chunk = this.chunks.get(chunkKey(cx, cz));
    if (chunk) this.queueRebuild(chunk);
  }

  queueRebuild(chunk) {
    chunk.dirty = true;
    if (!this.buildQueue.includes(chunk)) this.buildQueue.push(chunk);
  }

  // Adds/removes a real point light at a block position whenever a glowing
  // block (e.g. BLOCK.GLOWSTONE) is placed or broken, so it actually lights
  // up its surroundings in the dark instead of just looking bright itself.
  _updateLightAt(worldX, worldY, worldZ, id) {
    const key = `${worldX},${worldY},${worldZ}`;
    const existing = this.lights.get(key);
    if (existing) {
      this.scene.remove(existing);
      this.lights.delete(key);
    }

    const data = BLOCK_DATA[id];
    const lightDef = data && data.light;
    if (!lightDef) return;

    const light = new THREE.PointLight(
      lightDef.color ?? 0xffffff,
      lightDef.intensity ?? 1,
      lightDef.distance ?? 10,
      lightDef.decay ?? 2,
    );
    light.position.set(worldX + 0.5, worldY + 0.5, worldZ + 0.5);
    this.scene.add(light);
    this.lights.set(key, light);
  }

  // Removes any glow-block lights that fall inside a chunk about to be
  // unloaded, so they don't keep shining as "ghost lights" once the chunk
  // (and its placed blocks) regenerate fresh on reload — matching this
  // engine's existing behavior that player edits don't persist past the
  // view distance.
  _removeLightsInChunk(cx, cz) {
    if (this.lights.size === 0) return;
    const x0 = cx * CHUNK_SIZE_X;
    const z0 = cz * CHUNK_SIZE_Z;
    for (const [key, light] of this.lights) {
      const [lx, , lz] = key.split(',').map(Number);
      if (lx >= x0 && lx < x0 + CHUNK_SIZE_X && lz >= z0 && lz < z0 + CHUNK_SIZE_Z) {
        this.scene.remove(light);
        this.lights.delete(key);
      }
    }
  }

  /** Call every frame: streams chunks in/out around the player and builds
   * a few pending meshes. */
  update(playerPosition) {
    const pcx = Math.floor(playerPosition.x / CHUNK_SIZE_X);
    const pcz = Math.floor(playerPosition.z / CHUNK_SIZE_Z);

    if (pcx !== this.lastPlayerChunk.cx || pcz !== this.lastPlayerChunk.cz) {
      this.lastPlayerChunk = { cx: pcx, cz: pcz };
      this.streamChunks(pcx, pcz);
    }

    this.processBuildQueue();
  }

  streamChunks(pcx, pcz) {
    const vd = this.viewDistance;
    const needed = new Set();

    for (let dx = -vd; dx <= vd; dx++) {
      for (let dz = -vd; dz <= vd; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        needed.add(chunkKey(cx, cz));
        this.getOrCreateChunk(cx, cz);
      }
    }

    // Unload chunks that fell outside the view distance.
    for (const [key, chunk] of this.chunks) {
      if (!needed.has(key)) {
        chunk.dispose();
        this._removeLightsInChunk(chunk.cx, chunk.cz);
        this.chunks.delete(key);
        const idx = this.buildQueue.indexOf(chunk);
        if (idx !== -1) this.buildQueue.splice(idx, 1);
      }
    }
  }

  processBuildQueue() {
    let builds = 0;
    while (this.buildQueue.length > 0 && builds < this.maxBuildsPerFrame) {
      const chunk = this.buildQueue.shift();
      if (!this.chunks.has(chunkKey(chunk.cx, chunk.cz))) continue;
      if (chunk.solidMesh) this.scene.remove(chunk.solidMesh);
      if (chunk.waterMesh) this.scene.remove(chunk.waterMesh);
      if (chunk.decorMesh) this.scene.remove(chunk.decorMesh);

      chunk.buildMesh();

      if (chunk.solidMesh) this.scene.add(chunk.solidMesh);
      if (chunk.waterMesh) this.scene.add(chunk.waterMesh);
      if (chunk.decorMesh) this.scene.add(chunk.decorMesh);
      builds++;
    }
  }

  /** Synchronously streams in every chunk needed around a given world
   * position and builds all of their meshes before returning, the same way
   * main.js primes the world around the player's initial spawn point. Used
   * right before teleporting the player (e.g. a warp pad) so they land on
   * solid, fully-meshed ground instead of falling through an empty chunk
   * for a frame or two. */
  ensureLoadedAt(worldX, worldZ) {
    const cx = Math.floor(worldX / CHUNK_SIZE_X);
    const cz = Math.floor(worldZ / CHUNK_SIZE_Z);
    this.streamChunks(cx, cz);
    this.lastPlayerChunk = { cx, cz };
    while (this.buildQueue.length > 0) this.processBuildQueue();
  }

  /** Height of the highest solid block at a given world x/z, used to spawn
   * the player safely above the terrain. */
  getSurfaceHeight(worldX, worldZ) {
    for (let y = CHUNK_SIZE_Y - 1; y >= 0; y--) {
      if (this.getBlock(worldX, y, worldZ) !== BLOCK.AIR) return y + 1;
    }
    return 0;
  }

  /**
   * Voxel raycast (DDA) from an origin along a direction, up to maxDistance.
   * Returns the first solid block hit, the block just before it (for
   * placement), and the face normal, or null if nothing was hit.
   */
  raycast(origin, direction, maxDistance = 6) {
    const pos = origin.clone();
    const dir = direction.clone().normalize();
    const step = 0.05;
    let lastEmpty = {
      x: Math.floor(pos.x),
      y: Math.floor(pos.y),
      z: Math.floor(pos.z),
    };

    for (let t = 0; t < maxDistance; t += step) {
      const px = origin.x + dir.x * t;
      const py = origin.y + dir.y * t;
      const pz = origin.z + dir.z * t;
      const bx = Math.floor(px);
      const by = Math.floor(py);
      const bz = Math.floor(pz);

      const id = this.getBlock(bx, by, bz);
      // Liquids (water, and anything like it) are see-through and
      // walk-through, so the ray passes through them the same as air —
      // only a solid block stops it and counts as a hit.
      if (id !== BLOCK.AIR && isSolid(id)) {
        return {
          block: { x: bx, y: by, z: bz },
          placeAt: lastEmpty,
          id,
        };
      }
      lastEmpty = { x: bx, y: by, z: bz };
    }
    return null;
  }

  /**
   * Finds the first liquid block (water, purple water, ...) along a ray,
   * stopping early if a solid block is in the way first — you can't scoop
   * water through a wall. Used by the water bucket. Returns
   * { x, y, z, id } or null.
   */
  sampleLiquid(origin, direction, maxDistance = 6) {
    const dir = direction.clone().normalize();
    const step = 0.05;

    for (let t = 0; t < maxDistance; t += step) {
      const bx = Math.floor(origin.x + dir.x * t);
      const by = Math.floor(origin.y + dir.y * t);
      const bz = Math.floor(origin.z + dir.z * t);

      const id = this.getBlock(bx, by, bz);
      if (id === BLOCK.AIR) continue;

      const data = BLOCK_DATA[id];
      if (data && data.solid === false) return { x: bx, y: by, z: bz, id };
      return null;
    }
    return null;
  }
}
