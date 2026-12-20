// Voxel-space style terrain: the 128x128 heightmap is drawn as projected
// ground quads, far to near, shaded by height and slope light, with the
// fire grid painted straight onto the ground — burning cells glow,
// scorched cells go black, wet cells darken, retardant turns pink. The
// fire the player sees is the fire the simulation is running.

import { GRID, CELL } from './fire-generator.js';
import { T_WATER, T_FOREST, T_FIELD, T_ROCK, T_SNOW, T_SAND, T_STRIP, T_VILLAGE } from './heightmap.js';
import { C_BURNING, C_SCORCHED, C_WET, C_RETARDANT } from './fire-sim.js';
import { hash2, clamp } from './rng.js';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
  const b = clamp(Math.round((n & 255) * f), 0, 255);
  return `rgb(${r},${g},${b})`;
}

export function cellColor(region, type, fireState, intensity, h, gx, gy, seed, night, slope = 0) {
  let base;
  switch (type) {
    case T_WATER: base = region.water; break;
    case T_FOREST: base = hash2(gx, gy, seed) > 0.62 ? region.forest : shade(region.forest, 0.86); break;
    case T_ROCK: base = hash2(gx * 7, gy * 7, seed) > 0.5 ? region.rock : shade(region.rock, 0.76); break;
    case T_SNOW: base = region.snow; break;
    case T_SAND: base = hash2(gx * 7, gy * 7, seed) > 0.5 ? region.sand : shade(region.sand, 0.82); break;
    case T_STRIP: base = '#4a4f55'; break;
    case T_VILLAGE: base = '#9a8f74'; break;
    // Two-tone fields: a single flat green reads as a painted band at
    // distance; the patchwork keeps the far ground textured.
    default: base = hash2(gx * 5, gy * 5, seed) > 0.55 ? region.field : shade(region.field, 0.9);
  }
  // Brighter base light, gentler per-cell noise: the R2 hero's dark
  // noisy patches read as damage, not terrain, beside the band's
  // bright shaded ground.
  const light = 1.04 + clamp(h / 320, 0, 1) * 0.18 + (hash2(gx * 3, gy * 3, seed) - 0.5) * 0.04 + clamp(slope / 45, -0.06, 0.08);
  let col = shade(base, night ? light * 0.55 : light);
  if (fireState === C_SCORCHED) col = night ? '#14100e' : '#241a14';
  else if (fireState === C_WET) col = shade(base, 0.5);
  else if (fireState === C_RETARDANT) col = '#c45a72';
  else if (fireState === C_BURNING) {
    // Dark ember ground under the flames: the billboards carry the fire
    // read, the ground stays scorched-dark so the front has texture.
    const flicker = 0.7 + hash2(gx, gy, seed + Math.floor(intensity * 7)) * 0.55;
    col = intensity > 0.85 ? `rgb(${Math.round(205 * flicker)},${Math.round(84 * flicker)},24)` : `rgb(${Math.round(168 * flicker)},${Math.round(58 * flicker)},20)`;
  }
  return col;
}

export function drawTerrain(ctx, cam, hm, sim, region, time) {
  const STEP = 2;
  const quads = [];
  const cx = cam.x, cy = cam.y;
  const gx0 = Math.max(0, Math.floor((cx - 2900) / CELL)), gx1 = Math.min(GRID - STEP, Math.ceil((cx + 2900) / CELL));
  const gy0 = Math.max(0, Math.floor((cy - 2900) / CELL)), gy1 = Math.min(GRID - STEP, Math.ceil((cy + 2900) / CELL));
  for (let gy = gy0; gy <= gy1; gy += STEP) {
    for (let gx = gx0; gx <= gx1; gx += STEP) {
      const x0 = gx * CELL, y0 = gy * CELL, x1 = x0 + CELL * STEP, y1 = y0 + CELL * STEP;
      const i00 = gy * GRID + gx, i10 = gy * GRID + gx + STEP, i01 = (gy + STEP) * GRID + gx, i11 = (gy + STEP) * GRID + gx + STEP;
      const p00 = cam.project(x0, y0, hm.h[i00]);
      const p10 = cam.project(x1, y0, hm.h[i10]);
      const p11 = cam.project(x1, y1, hm.h[i11]);
      const p01 = cam.project(x0, y1, hm.h[i01]);
      if (!p00 || !p10 || !p11 || !p01) continue;
      const fwd = (p00.fwd + p11.fwd) / 2;
      if (fwd > 2900) continue;
      if (p00.x < -320 && p10.x < -320 && p11.x < -320 && p01.x < -320) continue;
      if (p00.x > 1600 && p10.x > 1600 && p11.x > 1600 && p01.x > 1600) continue;
      if (p00.y < cam.horizon - 30 && p11.y < cam.horizon - 30) continue;
      quads.push({ p00, p10, p11, p01, fwd, gx, gy, i: i00 });
    }
  }
  quads.sort((a, b) => b.fwd - a.fwd);
  for (const q of quads) {
    ctx.fillStyle = cellColor(region, hm.type[q.i], sim.state[q.i], sim.intensity[q.i], hm.h[q.i], q.gx, q.gy, hm.seed, region.night, hm.h[q.i] - hm.h[q.i + STEP * GRID + STEP]);
    ctx.beginPath();
    ctx.moveTo(q.p00.x, q.p00.y); ctx.lineTo(q.p10.x, q.p10.y); ctx.lineTo(q.p11.x, q.p11.y); ctx.lineTo(q.p01.x, q.p01.y);
    ctx.closePath(); ctx.fill();
  }
  // Flame billboards on near burning cells: the front must read as fire,
  // not just orange paint, especially at night.
  for (let gy = gy0; gy <= gy1; gy++) {
    for (let gx = gx0; gx <= gx1; gx++) {
      const i = gy * GRID + gx;
      if (sim.state[i] !== C_BURNING) continue;
      const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
      const s = cam.project(x, y, hm.h[i]);
      if (!s || s.fwd > 2600 || s.x < -60 || s.x > 1340) continue;
      const fh = (46 + sim.intensity[i] * 130) * s.scale * 0.98;
      const fw = Math.max(5, fh * 0.55);
      const sway = Math.sin(time * 6 + gx * 1.7 + gy) * fw * 0.25;
      // Smoke column: the far front reads by its smoke long before its
      // flames resolve, so every other burning cell puffs two soft
      // billows above the flame.
      if ((gx + gy) % 2 === 0) {
        ctx.fillStyle = region.night ? 'rgba(130,120,140,0.26)' : 'rgba(70,60,55,0.42)';
        ctx.beginPath(); ctx.arc(s.x + sway * 2, s.y - fh * 1.5, fw * 1.9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s.x + sway * 3.2, s.y - fh * 2.4, fw * 2.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,110,30,0.28)';
      ctx.beginPath(); ctx.arc(s.x, s.y - fh * 0.4, fw * 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = region.night ? 'rgba(255,170,60,0.95)' : 'rgba(255,140,40,0.92)';
      ctx.beginPath();
      ctx.moveTo(s.x - fw, s.y); ctx.lineTo(s.x + sway, s.y - fh); ctx.lineTo(s.x + fw, s.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,120,0.9)';
      ctx.beginPath();
      ctx.moveTo(s.x - fw * 0.45, s.y); ctx.lineTo(s.x + sway * 0.6, s.y - fh * 0.55); ctx.lineTo(s.x + fw * 0.45, s.y);
      ctx.closePath(); ctx.fill();
    }
  }
}
