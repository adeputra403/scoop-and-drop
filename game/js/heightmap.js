// Terrain: a 128x128 heightmap from seeded value noise, flattened at lakes,
// the airstrip and villages so every mission feature sits on believable
// ground. Cell types drive fire fuel and terrain colours.

import { createRandom, hash2, clamp, lerp } from './rng.js';
import { WORLD, GRID, CELL } from './fire-generator.js';

export const T_WATER = 0, T_FOREST = 1, T_FIELD = 2, T_ROCK = 3, T_SNOW = 4, T_SAND = 5, T_STRIP = 6, T_VILLAGE = 7;

function noiseGrid(rng, n) {
  const g = new Float32Array((n + 1) * (n + 1));
  for (let i = 0; i < g.length; i++) g[i] = rng();
  return { g, n };
}
function sampleNoise(ng, u, v) {
  const x = u * ng.n, y = v * ng.n;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const at = (i, j) => ng.g[clamp(j, 0, ng.n) * (ng.n + 1) + clamp(i, 0, ng.n)];
  return lerp(lerp(at(x0, y0), at(x0 + 1, y0), sx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), sx), sy);
}

export function buildHeightmap(mission, region) {
  const rng = createRandom(mission.seed ^ 0x9e37);
  const n1 = noiseGrid(rng, 8), n2 = noiseGrid(rng, 24), n3 = noiseGrid(rng, 48);
  const h = new Float32Array(GRID * GRID);
  const type = new Uint8Array(GRID * GRID);
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      const u = gx / GRID, v = gy / GRID;
      let height = region.baseHeight
        + (sampleNoise(n1, u, v) - 0.5) * region.roughness * 1.6
        + (sampleNoise(n2, u, v) - 0.5) * region.roughness * 0.7
        + (sampleNoise(n3, u, v) - 0.5) * 26;
      // A valley running north-south keeps the hero sightline open.
      const valley = Math.exp(-Math.pow((u - 0.52) * 3.4, 2)) * -38;
      height += valley;
      h[gy * GRID + gx] = clamp(height, 4, 340);
    }
  }
  const flatAt = (x, y, r, target) => {
    const gx0 = Math.floor((x - r) / CELL), gx1 = Math.ceil((x + r) / CELL);
    const gy0 = Math.floor((y - r) / CELL), gy1 = Math.ceil((y + r) / CELL);
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
      const dx = gx * CELL + CELL / 2 - x, dy = gy * CELL + CELL / 2 - y;
      const d = Math.sqrt(dx * dx + dy * dy) / r;
      if (d < 1.3) {
        const t = clamp((1.3 - d) / 0.5, 0, 1);
        const i = gy * GRID + gx;
        h[i] = lerp(h[i], target, t * 0.92);
      }
    }
  };
  for (const lake of mission.lakes) flatAt(lake.x, lake.y, Math.max(lake.rx, lake.ry) * 1.15, 8);
  flatAt(mission.airstrip.x, mission.airstrip.y, 420, 46);
  for (const v of mission.villages) flatAt(v.x, v.y, 300, 52);
  flatAt(mission.start.x, mission.start.y, 380, 70);

  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      const i = gy * GRID + gx;
      const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      let t = T_FIELD;
      const moist = hash2(gx >> 2, gy >> 2, mission.seed);
      if (h[i] > region.snowline) t = T_SNOW;
      else if (h[i] > 215) t = T_ROCK;
      else if (moist > 0.42) t = T_FOREST;
      else if (moist < 0.16) t = T_SAND;
      for (const lake of mission.lakes) {
        const dx = (x - lake.x) / lake.rx, dy = (y - lake.y) / lake.ry;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) { t = T_WATER; h[i] = 6; }
        // Shore shelf: blend the bank down so a scooping bomber at 22 m
        // never meets a one-cell cliff at the water's edge.
        else if (d2 < 1.7) { h[i] = Math.min(h[i], 6 + (d2 - 1) * 26); }
      }
      const s = mission.airstrip;
      if (Math.abs(x - s.x) < s.wid / 2 + 14 && Math.abs(y - s.y) < s.len / 2 + 14) t = T_STRIP;
      for (const v of mission.villages) {
        const dx = x - v.x, dy = y - v.y;
        if (dx * dx + dy * dy < v.r * v.r) t = T_VILLAGE;
      }
      type[i] = t;
    }
  }
  return { h, type, seed: mission.seed };
}

export function cellIndex(x, y) {
  const gx = clamp(Math.floor(x / CELL), 0, GRID - 1);
  const gy = clamp(Math.floor(y / CELL), 0, GRID - 1);
  return gy * GRID + gx;
}
export function heightAt(hm, x, y) { return hm.h[cellIndex(x, y)]; }
export function typeAt(hm, x, y) { return hm.type[cellIndex(x, y)]; }
export function slopeAt(hm, gx, gy) {
  const i = gy * GRID + gx;
  const hx = hm.h[gy * GRID + clamp(gx + 1, 0, GRID - 1)] - hm.h[gy * GRID + clamp(gx - 1, 0, GRID - 1)];
  const hy = hm.h[clamp(gy + 1, 0, GRID - 1) * GRID + gx] - hm.h[clamp(gy - 1, 0, GRID - 1) * GRID + gx];
  return { hx: hx / (2 * CELL), hy: hy / (2 * CELL), mag: Math.sqrt(hx * hx + hy * hy) / (2 * CELL) };
}
