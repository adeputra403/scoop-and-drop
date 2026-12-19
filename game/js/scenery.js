// Scenery billboards: pine trees on forest cells, village houses with a
// water tower, the airstrip with threshold markings, and smoke puffs rising
// from burning cells. Everything is placed by cell hash, so the world is
// identical on every run and the smoke column stands over the real front.

import { GRID, CELL } from './fire-generator.js';
import { T_FOREST } from './heightmap.js';
import { C_BURNING } from './fire-sim.js';
import { hash2 } from './rng.js';

export function drawTrees(ctx, cam, hm, region) {
  const gx0 = Math.max(0, Math.floor((cam.x - 1500) / CELL)), gx1 = Math.min(GRID - 1, Math.ceil((cam.x + 1500) / CELL));
  const gy0 = Math.max(0, Math.floor((cam.y - 1500) / CELL)), gy1 = Math.min(GRID - 1, Math.ceil((cam.y + 1500) / CELL));
  const trees = [];
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const i = gy * GRID + gx;
    if (hm.type[i] !== T_FOREST) continue;
    if (hash2(gx, gy, hm.seed + 41) > 0.42) continue;
    const x = gx * CELL + CELL / 2 + (hash2(gx, gy, hm.seed + 42) - 0.5) * 18;
    const y = gy * CELL + CELL / 2 + (hash2(gx, gy, hm.seed + 43) - 0.5) * 18;
    const s = cam.project(x, y, hm.h[i]);
    if (!s || s.fwd > 1500 || s.x < -40 || s.x > 1320) continue;
    trees.push({ s, i });
  }
  trees.sort((a, b) => b.s.fwd - a.s.fwd);
  for (const t of trees) {
    const hgt = 15 * t.s.scale * 0.16;
    if (hgt < 3) continue;
    const w = hgt * 0.42;
    ctx.fillStyle = region.night ? '#12261a' : region.forestDark;
    ctx.beginPath();
    ctx.moveTo(t.s.x - w, t.s.y); ctx.lineTo(t.s.x, t.s.y - hgt); ctx.lineTo(t.s.x + w, t.s.y);
    ctx.closePath(); ctx.fill();
  }
}

export function drawVillage(ctx, cam, hm, village, region, time) {
  const items = [];
  for (let n = 0; n < 16; n++) {
    const a = hash2(n, 91, hm.seed) * Math.PI * 2;
    const r = hash2(n, 92, hm.seed) * village.r * 0.82;
    const x = village.x + Math.cos(a) * r, y = village.y + Math.sin(a) * r;
    const s = cam.project(x, y, hm.h[Math.floor(y / CELL) * GRID + Math.floor(x / CELL)] || 50);
    if (s) items.push({ s, n });
  }
  items.sort((a, b) => b.s.fwd - a.s.fwd);
  for (const it of items) {
    const w = Math.max(3, 9 * it.s.scale * 0.16), h = w * 0.62;
    ctx.fillStyle = village.burned ? '#2a2320' : (region.night ? '#8a7a5e' : '#e8dcc2');
    ctx.fillRect(it.s.x - w / 2, it.s.y - h, w, h);
    ctx.fillStyle = village.burned ? '#17120f' : (it.n % 3 === 0 ? '#a84a34' : '#7a4a3a');
    ctx.beginPath();
    ctx.moveTo(it.s.x - w * 0.62, it.s.y - h); ctx.lineTo(it.s.x, it.s.y - h - w * 0.4); ctx.lineTo(it.s.x + w * 0.62, it.s.y - h);
    ctx.closePath(); ctx.fill();
    if (region.night && !village.burned) {
      ctx.fillStyle = 'rgba(255,214,120,0.95)';
      ctx.fillRect(it.s.x - w * 0.18, it.s.y - h * 0.62, Math.max(1.5, w * 0.16), Math.max(1.5, w * 0.16));
    }
  }
  // Water tower: the landmark that makes a village read at distance.
  const ts = cam.project(village.x + 40, village.y - 30, 52);
  if (ts && ts.fwd < 2600) {
    const th = 26 * ts.scale * 0.16;
    ctx.strokeStyle = region.night ? '#5a6a80' : '#6a6258';
    ctx.lineWidth = Math.max(1, th * 0.06);
    ctx.beginPath(); ctx.moveTo(ts.x - th * 0.16, ts.y); ctx.lineTo(ts.x, ts.y - th); ctx.lineTo(ts.x + th * 0.16, ts.y); ctx.stroke();
    ctx.fillStyle = region.night ? '#7a8aa0' : '#b8c4cc';
    ctx.beginPath(); ctx.ellipse(ts.x, ts.y - th, th * 0.24, th * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawAirstrip(ctx, cam, hm, strip, region) {
  const corners = [
    [strip.x - strip.wid / 2, strip.y - strip.len / 2], [strip.x + strip.wid / 2, strip.y - strip.len / 2],
    [strip.x + strip.wid / 2, strip.y + strip.len / 2], [strip.x - strip.wid / 2, strip.y + strip.len / 2],
  ].map(([x, y]) => cam.project(x, y, 46));
  if (corners.some((c) => !c)) return;
  ctx.fillStyle = '#3f444b';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath(); ctx.fill();
  // Centreline dashes + threshold bars.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, corners[0].scale * 0.35);
  ctx.setLineDash([10, 8]);
  const top = cam.project(strip.x, strip.y - strip.len / 2 + 30, 46);
  const bot = cam.project(strip.x, strip.y + strip.len / 2 - 30, 46);
  if (top && bot) { ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(bot.x, bot.y); ctx.stroke(); }
  ctx.setLineDash([]);
  if (region.night) {
    ctx.fillStyle = 'rgba(255,220,130,0.95)';
    for (let t = -0.45; t <= 0.45; t += 0.15) {
      for (const side of [-1, 1]) {
        const s = cam.project(strip.x + side * strip.wid / 2, strip.y + t * strip.len, 46);
        if (s) { ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(1.2, s.scale * 0.3), 0, Math.PI * 2); ctx.fill(); }
      }
    }
  }
}

export function drawSmoke(ctx, cam, hm, sim, wind, time, region) {
  const wv = wind.vector();
  const puffs = [];
  const gx0 = Math.max(0, Math.floor((cam.x - 2400) / CELL)), gx1 = Math.min(GRID - 1, Math.ceil((cam.x + 2400) / CELL));
  const gy0 = Math.max(0, Math.floor((cam.y - 2400) / CELL)), gy1 = Math.min(GRID - 1, Math.ceil((cam.y + 2400) / CELL));
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const i = gy * GRID + gx;
    if (sim.state[i] !== C_BURNING) continue;
    if (hash2(gx, gy, hm.seed + 61) > 0.3) continue;
    const x = gx * CELL + CELL / 2, y = gy * CELL + CELL / 2;
    for (let k = 0; k < 3; k++) {
      const phase = (time * 0.09 + hash2(gx, gy, hm.seed + 62 + k)) % 1;
      const rise = phase * 190;
      const s = cam.project(x + wv.x * phase * 16, y + wv.y * phase * 16, hm.h[i] + rise);
      if (!s || s.fwd > 2400) continue;
      puffs.push({ s, phase });
    }
  }
  puffs.sort((a, b) => b.s.fwd - a.s.fwd);
  for (const p of puffs) {
    const r = (14 + p.phase * 46) * p.s.scale * 0.16;
    ctx.fillStyle = region.night ? `rgba(60,58,70,${0.34 - p.phase * 0.2})` : `rgba(96,88,84,${0.4 - p.phase * 0.24})`;
    ctx.beginPath(); ctx.arc(p.s.x, p.s.y, Math.max(2, r), 0, Math.PI * 2); ctx.fill();
  }
}
