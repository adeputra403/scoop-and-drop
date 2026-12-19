// World labels: floating pills tied to real places — village name + live
// ETA, extinguished percentage at the last footprint, firebreak coverage on
// the line, the drop target ring with its distance, the airstrip and the
// scoop lake. Pills are de-overlapped every frame (measured widths, pushed
// apart vertically) so the worst case — three village ETAs plus wind and
// warning state — still cannot collide.

import { formatEta } from './villages.js';
import { clamp } from './rng.js';

function pillWidth(ctx, text) {
  ctx.font = '700 20px Arial';
  return ctx.measureText(text).width + 22;
}

function drawPill(ctx, p) {
  ctx.fillStyle = p.color || 'rgba(8,16,26,0.85)';
  const r = 7;
  ctx.beginPath();
  ctx.roundRect(p.x - p.w / 2, p.y - 15, p.w, 30, r);
  ctx.fill();
  ctx.strokeStyle = p.border || 'rgba(170,215,250,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(p.x - p.w / 2, p.y - 15, p.w, 30, r); ctx.stroke();
  // Leader line down to the anchor point.
  if (p.anchorY !== undefined && p.anchorY > p.y + 16) {
    ctx.strokeStyle = 'rgba(200,230,255,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 15); ctx.lineTo(p.anchorX, p.anchorY); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.anchorX, p.anchorY, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = '700 20px Arial'; ctx.textAlign = 'center';
  ctx.fillStyle = p.textColor || '#ffffff';
  ctx.fillText(p.text, p.x, p.y + 7);
}

export function drawWorldLabels(ctx, cam, state) {
  const { mission, hm, villages, plane, target, extinguishedPct, firebreakPct, lastDrop, firebreak } = state;
  const pills = [];
  // Target ring on the ground at the next burning cluster.
  if (target) {
    const s = cam.project(target.x, target.y, hm.h[Math.floor(target.y / 32) * 128 + Math.floor(target.x / 32)] + 3);
    if (s && s.fwd < 2800) {
      const rw = Math.max(26, 170 * s.scale * 0.16), rh = rw * 0.34;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, rw, rh, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,209,102,0.4)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - rh * 2.6); ctx.stroke();
      const km = (target.dist / 1000).toFixed(1);
      pills.push({ text: `DROP ${km} km`, x: s.x, y: s.y - rh * 2.6 - 18, anchorX: s.x, anchorY: s.y, border: '#ffd166' });
    }
  }
  // Villages.
  for (const v of villages) {
    const s = cam.project(v.x, v.y, 56);
    if (!s || s.fwd > 3000) continue;
    const label = v.burned ? `${v.name.toUpperCase()} BURNED` : v.saved ? `${v.name.toUpperCase()} SAVED` : `${v.name.toUpperCase()} ${formatEta(v.eta)}`;
    pills.push({
      text: label, x: s.x, y: s.y - 56, anchorX: s.x, anchorY: s.y,
      border: v.burned ? '#ff5040' : v.eta < 120 ? '#ff5040' : v.eta < 300 ? '#ffb347' : '#7ce38b',
      textColor: v.burned ? '#ffb0a0' : '#ffffff',
    });
  }
  // Extinguished readout at the last footprint (or the fire centre).
  const anchor = lastDrop || target;
  if (anchor && extinguishedPct > 0) {
    const s = cam.project(anchor.x, anchor.y, 60);
    if (s && s.fwd < 2600) {
      pills.push({ text: `EXTINGUISHED ${extinguishedPct}%`, x: s.x - 130, y: s.y - 96, anchorX: s.x, anchorY: s.y, border: '#7cc4ea' });
    }
  }
  // Firebreak coverage on the line midpoint (hidden until a line exists).
  if (firebreakPct > 0) {
    const s = cam.project(firebreak.midX, firebreak.midY, 60);
    if (s && s.fwd < 2800 && s.x > 120 && s.x < 1160) {
      pills.push({ text: `FIREBREAK ${firebreakPct}%`, x: s.x + 60, y: s.y - 84, anchorX: s.x, anchorY: s.y, border: '#f48aa0' });
    }
  }
  // Airstrip.
  {
    const s = cam.project(mission.airstrip.x, mission.airstrip.y, 48);
    if (s && s.fwd < 3000 && s.x > 120 && s.x < 1160) {
      pills.push({ text: 'AIRSTRIP', x: s.x, y: s.y - 44, anchorX: s.x, anchorY: s.y, border: 'rgba(207,216,226,0.7)' });
    }
  }
  // Scoop lake hint when the bomber is near a lake and the lake is in frame.
  for (const lake of mission.lakes) {
    const dx = plane.x - lake.x, dy = plane.y - lake.y;
    if (dx * dx + dy * dy > 1300 * 1300) continue;
    const s = cam.project(lake.x, lake.y, 8);
    if (s && s.fwd < 2400 && s.x > 140 && s.x < 1140 && s.y < 420) {
      pills.push({ text: plane.scooping ? `SCOOPING ${Math.round(plane.water)}%` : 'SCOOP LAKE', x: s.x, y: s.y - 40, anchorX: s.x, anchorY: s.y, border: '#7cc4ea' });
    }
    break;
  }
  // Measure, clamp inside the play field, then push apart vertically.
  // The field stops clear of the HUD panels drawn after the labels:
  // minimap right edge 300 / top 340, mission card left 980 / top 364,
  // so no pill can slide under a panel (the DROP pill once did).
  for (const p of pills) {
    p.w = pillWidth(ctx, p.text);
    p.x = clamp(p.x, 312 + p.w / 2, 976 - p.w / 2);
    p.y = clamp(p.y, 66, 322);
  }
  // Row packing: each pill tries its wanted row first, then rows below
  // and above in 38 px steps, taking the first row where its measured
  // width clears every pill already placed. Pushing only downward
  // deadlocks against the 322 cap when four pills want one row.
  pills.sort((a, b) => a.y - b.y);
  const placed = [];
  for (const p of pills) {
    const rows = [p.y];
    for (let k = 1; k <= 6; k++) { rows.push(p.y + 38 * k, p.y - 38 * k); }
    for (const ry of rows) {
      const y = clamp(ry, 66, 322);
      const clear = placed.every((q) => Math.abs(q.y - y) >= 36 || Math.abs(q.x - p.x) >= (q.w + p.w) / 2 + 8);
      if (clear) { p.y = y; break; }
    }
    placed.push(p);
  }
  for (const p of pills) drawPill(ctx, p);
  return pills.length;
}

export function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  popups.forEach((p, i) => {
    const alpha = clamp(1 - p.t / 3.2, 0, 1);
    ctx.font = '700 24px Arial';
    ctx.fillStyle = p.kind === 'bad' ? `rgba(255,110,90,${alpha})` : `rgba(150,240,170,${alpha})`;
    ctx.fillText(p.text, 640, 84 + i * 30);
  });
}
