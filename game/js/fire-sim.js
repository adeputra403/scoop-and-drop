// Wildfire simulation on the 128x128 grid. Fire spreads cell to cell with
// wind alignment and uphill slope, burns out to scorched earth, and is
// stopped by wet cells (water drops, temporary) and retardant cells
// (firebreak, permanent). All spread rolls come from the mission PRNG on a
// fixed tick, so a replayed mission burns identically.

import { GRID, CELL } from './fire-generator.js';
import { T_WATER, T_FOREST, T_FIELD, T_ROCK, T_SNOW, T_SAND, T_STRIP, T_VILLAGE, slopeAt } from './heightmap.js';
import { clamp } from './rng.js';

export const C_UNBURNED = 0, C_BURNING = 1, C_SCORCHED = 2, C_WET = 3, C_RETARDANT = 4;
const FUEL = { [T_FOREST]: 1.0, [T_FIELD]: 0.62, [T_SAND]: 0.3, [T_ROCK]: 0.08, [T_SNOW]: 0.05, [T_WATER]: 0, [T_STRIP]: 0, [T_VILLAGE]: 0.85 };
const TICK = 0.5;

export function createFireSim(hm, mission, rng) {
  const state = new Uint8Array(GRID * GRID);
  const intensity = new Float32Array(GRID * GRID);
  const wet = new Float32Array(GRID * GRID);
  let burning = 0, scorched = 0, extinguishedCells = 0, ignitedCells = 0, accumulator = 0;

  function igniteCell(i, strength) {
    if (state[i] === C_UNBURNED) {
      state[i] = C_BURNING; intensity[i] = strength; burning++; ignitedCells++;
    }
  }
  for (const ig of mission.ignitions) {
    const gx0 = Math.floor((ig.x - ig.r) / CELL), gx1 = Math.ceil((ig.x + ig.r) / CELL);
    const gy0 = Math.floor((ig.y - ig.r) / CELL), gy1 = Math.ceil((ig.y + ig.r) / CELL);
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
      const dx = gx * CELL + CELL / 2 - ig.x, dy = gy * CELL + CELL / 2 - ig.y;
      if (dx * dx + dy * dy < ig.r * ig.r && FUEL[hm.type[gy * GRID + gx]] > 0) igniteCell(gy * GRID + gx, 0.5 + rng() * 0.5);
    }
  }

  function tick(wind) {
    const wv = wind.vector();
    const wlen = Math.max(1, Math.sqrt(wv.x * wv.x + wv.y * wv.y));
    const wx = wv.x / wlen, wy = wv.y / wlen;
    const toIgnite = [];
    for (let gy = 0; gy < GRID; gy++) {
      for (let gx = 0; gx < GRID; gx++) {
        const i = gy * GRID + gx;
        if (state[i] === C_WET) { wet[i] -= TICK; if (wet[i] <= 0) state[i] = C_UNBURNED; continue; }
        if (state[i] !== C_BURNING) continue;
        intensity[i] += TICK * 0.014;
        if (intensity[i] > 1.6) { state[i] = C_SCORCHED; burning--; scorched++; continue; }
        const sl = slopeAt(hm, gx, gy);
        for (let d = 0; d < 4; d++) {
          const nx = gx + [1, -1, 0, 0][d], ny = gy + [0, 0, 1, -1][d];
          if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue;
          const ni = ny * GRID + nx;
          if (state[ni] !== C_UNBURNED) continue;
          const fuel = FUEL[hm.type[ni]];
          if (fuel <= 0) continue;
          const dx = [1, -1, 0, 0][d], dy = [0, 0, 1, -1][d];
          const windAlign = (dx * wx + dy * wy) * 0.5 + 0.5;
          const uphill = clamp((dx * sl.hx + dy * sl.hy) * 2.2, -0.3, 0.5);
          const p = (0.004 + windAlign * 0.03 * (wind.spd / 8) + uphill * 0.05) * fuel * (0.6 + intensity[i] * 0.4);
          if (rng() < p) toIgnite.push(ni);
        }
      }
    }
    for (const ni of toIgnite) igniteCell(ni, 0.35 + rng() * 0.3);
  }

  return {
    state, intensity,
    step(dt, wind) {
      accumulator += dt;
      while (accumulator >= TICK) { accumulator -= TICK; tick(wind); }
    },
    // Water footprint: burning cells inside the radius go wet and count as
    // extinguished; unburned cells get a short wet guard.
    extinguishAt(x, y, r) {
      let put = 0;
      const gx0 = Math.floor((x - r) / CELL), gx1 = Math.ceil((x + r) / CELL);
      const gy0 = Math.floor((y - r) / CELL), gy1 = Math.ceil((y + r) / CELL);
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
        if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
        const dx = gx * CELL + CELL / 2 - x, dy = gy * CELL + CELL / 2 - y;
        if (dx * dx + dy * dy > r * r) continue;
        const i = gy * GRID + gx;
        if (state[i] === C_BURNING) { state[i] = C_WET; wet[i] = 26; burning--; extinguishedCells++; put++; }
        else if (state[i] === C_UNBURNED && FUEL[hm.type[i]] > 0) { state[i] = C_WET; wet[i] = 14; }
      }
      return put;
    },
    layRetardant(x, y, r) {
      const gx0 = Math.floor((x - r) / CELL), gx1 = Math.ceil((x + r) / CELL);
      const gy0 = Math.floor((y - r) / CELL), gy1 = Math.ceil((y + r) / CELL);
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
        if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
        const dx = gx * CELL + CELL / 2 - x, dy = gy * CELL + CELL / 2 - y;
        if (dx * dx + dy * dy > r * r) continue;
        const i = gy * GRID + gx;
        if (state[i] === C_BURNING) { state[i] = C_RETARDANT; burning--; }
        else if (state[i] === C_UNBURNED || state[i] === C_WET) state[i] = C_RETARDANT;
      }
    },
    stats() {
      // Extinguished share of the ACTIVE fire (put out vs still burning):
      // the number a pilot watches climb as drops land.
      const active = Math.max(1, extinguishedCells + burning);
      return {
        burning, scorched, ignited: ignitedCells,
        extinguishedPct: Math.round(clamp((extinguishedCells / active) * 100, 0, 100)),
        hectaresBurned: Math.round(scorched * CELL * CELL / 10000),
        hectaresSaved: Math.round(extinguishedCells * CELL * CELL / 10000),
      };
    },
    // Distance from (x,y) to the nearest burning cell, metres; Infinity if out.
    frontDistanceTo(x, y) {
      let best = Infinity;
      for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
        if (state[gy * GRID + gx] !== C_BURNING) continue;
        const dx = gx * CELL + CELL / 2 - x, dy = gy * CELL + CELL / 2 - y;
        const d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
      return Math.sqrt(best);
    },
    nearestBurning(x, y) {
      let best = Infinity, bx = x, by = y;
      for (let gy = 0; gy < GRID; gy++) for (let gx = 0; gx < GRID; gx++) {
        if (state[gy * GRID + gx] !== C_BURNING) continue;
        const cx = gx * CELL + CELL / 2, cy = gy * CELL + CELL / 2;
        const dx = cx - x, dy = cy - y, d = dx * dx + dy * dy;
        if (d < best) { best = d; bx = cx; by = cy; }
      }
      return best === Infinity ? null : { x: bx, y: by, dist: Math.sqrt(best) };
    },
    burningNear(x, y, r) {
      let n = 0;
      const gx0 = Math.floor((x - r) / CELL), gx1 = Math.ceil((x + r) / CELL);
      const gy0 = Math.floor((y - r) / CELL), gy1 = Math.ceil((y + r) / CELL);
      for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
        if (gx < 0 || gy < 0 || gx >= GRID || gy >= GRID) continue;
        if (state[gy * GRID + gx] === C_BURNING) n++;
      }
      return n;
    },
  };
}
