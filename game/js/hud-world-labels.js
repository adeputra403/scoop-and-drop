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
  const { mission, hm, villages, plane, target, extinguishedPct, firebreakPct, lastDrop, firebreak, spot } = state;
  const pills = [];
  let ringTop = null;
  // Drop target: a ground footprint ellipse plus a tall upright ring
  // standing on it, so the aim point reads in one glance even when the
  // burning cluster is 600 m out and the bomber's own wing crosses the
  // frame centre. The thin ground ellipse alone vanished behind the
  // plane and the pills at 768 px (R2 board evidence).
  if (target) {
    const s = cam.project(target.x, target.y, hm.h[Math.floor(target.y / 32) * 128 + Math.floor(target.x / 32)] + 3);
    if (s && s.fwd < 2800) {
      const rw = clamp(170 * s.scale * 0.16, 48, 150), rh = rw * 0.34;
      ctx.fillStyle = 'rgba(255,209,102,0.13)';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, rw, rh, 0, 0, Math.PI * 2); ctx.stroke();
      const R = clamp(rw * 1.05, 70, 130);
      // The ring stands tall over the footprint, but its centre is
      // clamped inside the visible frame: from a high bomber the
      // ground point itself projects below the frame bottom, and a
      // ring centred on it lands behind the controls pill. A dark
      // under-stroke keeps the gold readable against a pale sky.
      const cy = clamp(s.y - R * 1.9, R + 58, 252);
      ringTop = cy - R;
      ctx.fillStyle = 'rgba(255,209,102,0.10)';
      ctx.beginPath(); ctx.arc(s.x, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,36,8,0.55)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(s.x, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(s.x, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,200,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, cy, R * 0.78, 0, Math.PI * 2); ctx.stroke();
      // Sight ticks at the four compass points of the ring.
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12));
        ctx.lineTo(s.x + Math.cos(a) * (R + 10), cy + Math.sin(a) * (R + 10));
        ctx.stroke();
      }
      // Beam from the ring down to the footprint.
      ctx.strokeStyle = 'rgba(255,209,102,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.x, cy + R); ctx.lineTo(s.x, s.y); ctx.stroke();
      const km = (target.dist / 1000).toFixed(1);
      pills.push({ text: `DROP ${km} km`, x: s.x, y: cy - R - 20, anchorX: s.x, anchorY: s.y, border: '#ffd166' });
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
  // It stacks above the drop ring rather than on it: both want the
  // frame centre, and the ring is the aim point the eye needs first.
  const anchor = lastDrop || target;
  if (anchor && extinguishedPct > 0) {
    const s = cam.project(anchor.x, anchor.y, 60);
    if (s && s.fwd < 2600) {
      const py = ringTop !== null ? ringTop - 62 : s.y - 110;
      pills.push({ text: `EXTINGUISHED ${extinguishedPct}%`, x: s.x - 120, y: py, anchorX: s.x, anchorY: clamp(s.y, 0, 404), border: '#7cc4ea' });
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
  // Spot fire: ember smouldering ahead of the front on a countdown.
  if (spot) {
    const s = cam.project(spot.x, spot.y, 40);
    if (s && s.fwd < 2800) {
      const secs = Math.max(0, Math.ceil(spot.left));
      pills.push({ text: `SPOT FIRE 0:${String(secs).padStart(2, '0')}`, x: s.x, y: s.y - 64, anchorX: s.x, anchorY: s.y, border: '#ff5040', textColor: '#ffd9d0' });
      ctx.strokeStyle = 'rgba(255,80,64,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(s.x, s.y, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,120,60,0.95)';
      ctx.beginPath(); ctx.moveTo(s.x - 7, s.y); ctx.lineTo(s.x, s.y - 20); ctx.lineTo(s.x + 7, s.y); ctx.closePath(); ctx.fill();
    }
  }
  // Evacuation: when a village ETA drops under 3 minutes the convoy
  // rolls; the pilot must open its road with retardant or kill the head.
  for (const v of villages) {
    if (v.burned || v.saved || v.eta >= 180) continue;
    const s = cam.project(v.x, v.y, 40);
    if (s && s.fwd < 2800) {
      pills.push({ text: `EVAC ${v.name.toUpperCase()}`, x: s.x + 130, y: s.y - 96, anchorX: s.x, anchorY: s.y, border: '#ffb347', textColor: '#ffe9c4' });
    }
    break;
  }
  // Measure, clamp inside the play field, then push apart vertically.
  // The field stops clear of the HUD panels drawn after the labels:
  // objectives checklist right edge 424, score panel left edge 876,
  // minimap top 340, mission card left 980 / top 364, so no pill can
  // slide under a panel (the DROP pill once did).
  for (const p of pills) {
    p.w = pillWidth(ctx, p.text);
    p.x = clamp(p.x, 436 + p.w / 2, 868 - p.w / 2);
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
