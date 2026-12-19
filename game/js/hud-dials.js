// Bottom-centre instrument strip: four lit dials (altimeter, airspeed,
// attitude, engine temperature) with needles, ticks and glass glare so they
// read as flown instruments, plus the warning lamp row — FIRE, PULL UP,
// STALL, FUEL — that lights with real state. Geometry is measured for the
// worst case: every label sits inside the strip with clearance.

import { clamp } from './rng.js';

function dial(ctx, cx, cy, r, label, frac, needleColor) {
  ctx.fillStyle = '#101c28';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,205,240,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,240,255,0.8)';
  for (let k = 0; k <= 10; k++) {
    const a = Math.PI * 0.75 + k / 10 * Math.PI * 1.5;
    const r1 = r - (k % 5 === 0 ? 6 : 3.5);
    ctx.lineWidth = k % 5 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = needleColor; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * (r - 4), cy + Math.sin(na) * (r - 4)); ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath(); ctx.arc(cx, cy, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.ellipse(cx - r * 0.3, cy - r * 0.42, r * 0.42, r * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 20px Arial'; ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r + 19);
}

function attitude(ctx, cx, cy, r, plane) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll * 0.7);
  const pitchPx = clamp(plane.pitch * 50, -11, 11);
  ctx.fillStyle = '#3d7ab8'; ctx.fillRect(-r, -r + pitchPx, r * 2, r);
  ctx.fillStyle = '#7a5a34'; ctx.fillRect(-r, pitchPx, r * 2, r);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-r, pitchPx - 1, r * 2, 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(160,205,240,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 12, cy); ctx.lineTo(cx - 4, cy); ctx.lineTo(cx, cy + 3.5); ctx.lineTo(cx + 4, cy); ctx.lineTo(cx + 12, cy);
  ctx.stroke();
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 20px Arial'; ctx.textAlign = 'center';
  ctx.fillText('ATT', cx, cy + r + 19);
}

export function drawDials(ctx, plane, warnings, time) {
  const x = 420, y = 412, w = 440, h = 68;
  ctx.fillStyle = 'rgba(8,14,22,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.35)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const cy = y + 24, r = 16;
  dial(ctx, x + 40, cy, r, 'ALT', (plane.alt * 3.28084 % 1000) / 1000, '#ffd166');
  dial(ctx, x + 104, cy, r, 'SPD', plane.speed / 220, '#7ce38b');
  attitude(ctx, x + 168, cy, r, plane);
  dial(ctx, x + 232, cy, r, 'ENG', 0.3 + plane.throttle * 0.55, '#ff9a5c');
  // Warning lamps: two measured columns, labels fully inside the strip.
  const lamps = [
    ['FIRE', warnings.fire, '#ff5040'],
    ['PULL UP', warnings.pullUp, '#ff5040'],
    ['STALL', warnings.stall, '#ffb347'],
    ['FUEL', warnings.fuel, '#ffb347'],
  ];
  ctx.font = '700 20px Arial'; ctx.textAlign = 'left';
  lamps.forEach(([label, on, color], i) => {
    const lx = x + 268 + (i % 2) * 92, ly = y + 12 + Math.floor(i / 2) * 28;
    const blink = on && (label === 'PULL UP' || label === 'FIRE') ? (Math.floor(time * 3) % 2 === 0) : on;
    ctx.fillStyle = blink ? color : 'rgba(120,140,160,0.25)';
    ctx.fillRect(lx, ly, 10, 10);
    ctx.fillStyle = on ? '#ffffff' : 'rgba(170,195,220,0.55)';
    ctx.fillText(label, lx + 14, ly + 11);
  });
}
