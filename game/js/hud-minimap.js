// Minimap, bottom-left: the whole 4 km fire ground in miniature — lakes,
// the burning front as a glowing band, scorched ground, the retardant line,
// village icons with their threat colour, the airstrip, the bomber's arrow,
// and a header carrying the two pressure numbers: front distance to the
// nearest village and the wind-shift countdown.

import { GRID, CELL, WORLD } from './fire-generator.js';
import { C_BURNING, C_SCORCHED, C_RETARDANT } from './fire-sim.js';
import { T_WATER } from './heightmap.js';
import { formatEta } from './villages.js';

export function drawMinimap(ctx, mission, hm, sim, plane, wind, villages, firebreak) {
  const x = 16, y = 340, w = 284, h = 124;
  ctx.fillStyle = 'rgba(8,14,22,0.86)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  // Header, two rows so the pressure numbers can never collide: front
  // distance and wind on row one, the shift countdown on row two.
  const threatened = villages.filter((v) => !v.burned && !v.saved).sort((a, b) => a.frontDist - b.frontDist)[0];
  const frontKm = threatened && threatened.frontDist < 9000 ? (threatened.frontDist / 1000).toFixed(1) : '--';
  ctx.font = '700 20px Arial'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`FRONT ${frontKm} km`, x + 8, y + 22);
  ctx.fillStyle = '#9fd8ff'; ctx.textAlign = 'right';
  ctx.fillText(`WIND ${wind.compass()} ${Math.round(wind.spd)}`, x + w - 8, y + 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = wind.shiftIn < 20 ? '#ff7a5c' : '#9fd8ff';
  ctx.fillText(`WIND SHIFT ${formatEta(wind.shiftIn)}`, x + 8, y + 46);

  const mx = x + 8, my = y + 52, mw = w - 16, mh = h - 60;
  const sx = (wx) => mx + wx / WORLD * mw;
  const sy = (wy) => my + wy / WORLD * mh;
  ctx.fillStyle = '#16281c';
  ctx.fillRect(mx, my, mw, mh);
  // Lakes.
  ctx.fillStyle = '#2e7fb8';
  for (const lake of mission.lakes) {
    ctx.beginPath();
    ctx.ellipse(sx(lake.x), sy(lake.y), lake.rx / WORLD * mw, lake.ry / WORLD * mh, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fire ground: scorched, retardant, burning (sampled every 2 cells).
  for (let gy = 0; gy < GRID; gy += 2) {
    for (let gx = 0; gx < GRID; gx += 2) {
      const i = gy * GRID + gx;
      const st = sim.state[i];
      if (st === C_SCORCHED) { ctx.fillStyle = '#0c0a08'; ctx.fillRect(sx(gx * CELL), sy(gy * CELL), 3, 3); }
      else if (st === C_RETARDANT) { ctx.fillStyle = '#e86a86'; ctx.fillRect(sx(gx * CELL), sy(gy * CELL), 3, 3); }
      else if (st === C_BURNING) { ctx.fillStyle = sim.intensity[i] > 0.85 ? '#ff8c2e' : '#e8541e'; ctx.fillRect(sx(gx * CELL), sy(gy * CELL), 3.4, 3.4); }
    }
  }
  // Planned firebreak line.
  ctx.strokeStyle = 'rgba(244,120,150,0.8)';
  ctx.setLineDash([4, 3]); ctx.lineWidth = 1.4;
  ctx.beginPath();
  firebreak.cells.forEach((c, idx) => {
    if (idx === 0) ctx.moveTo(sx(c.x), sy(c.y)); else ctx.lineTo(sx(c.x), sy(c.y));
  });
  ctx.stroke(); ctx.setLineDash([]);
  // Airstrip.
  ctx.fillStyle = '#cfd8e2';
  ctx.fillRect(sx(mission.airstrip.x) - 1.5, sy(mission.airstrip.y - mission.airstrip.len / 2), 3, mission.airstrip.len / WORLD * mh);
  // Spot fire marker: red ring ahead of the front.
  if (sim.spot) {
    const sx = x + (sim.spot.x / WORLD) * w, sy = y + 34 + (sim.spot.y / WORLD) * (h - 38);
    ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff5040';
    ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
  }
  // Villages.
  for (const v of villages) {
    ctx.fillStyle = v.burned ? '#5a4a42' : v.eta < 120 ? '#ff5040' : v.eta < 300 ? '#ffb347' : '#7ce38b';
    ctx.beginPath(); ctx.arc(sx(v.x), sy(v.y), 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke();
  }
  // Wind arrow.
  const wv = wind.vector();
  const ax = mx + mw - 26, ay = my + 16;
  ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ax - wv.x * 1.4, ay - wv.y * 1.4); ctx.lineTo(ax + wv.x * 1.4, ay + wv.y * 1.4); ctx.stroke();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.arc(ax + wv.x * 1.4, ay + wv.y * 1.4, 2.4, 0, Math.PI * 2); ctx.fill();
  // Bomber arrow.
  ctx.save();
  ctx.translate(sx(plane.x), sy(plane.y));
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4.4, 5); ctx.lineTo(-4.4, 5); ctx.closePath(); ctx.fill();
  ctx.restore();
}
