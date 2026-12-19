// Altitude and speed tapes on the frame wings, where world pixels matter
// least. Big current numbers (30 px) over scrolling tick tapes, AGL and
// vertical speed under the altitude, throttle bar and scoop-door state
// under the speed. Every value is live flight state.

import { aglOf } from './flight-physics.js';
import { clamp } from './rng.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,22,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawTapes(ctx, plane, hm) {
  const altFt = Math.round(plane.alt * 3.28084);
  const aglFt = Math.round(aglOf(plane, hm) * 3.28084);
  // Left: altitude.
  panel(ctx, 0, 40, 120, 300);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 20px Arial'; ctx.textAlign = 'left';
  ctx.fillText('ALT', 10, 66);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 30px Arial';
  ctx.fillText(altFt.toLocaleString('en-US'), 8, 100);
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#cfe8ff';
  ctx.fillText('ft', 88, 100);
  // Tick tape: 100 ft steps scrolling with altitude.
  ctx.strokeStyle = 'rgba(180,220,250,0.7)'; ctx.fillStyle = '#cfe8ff'; ctx.font = '700 20px Arial';
  const base = Math.floor(altFt / 100) * 100;
  for (let k = -4; k <= 4; k++) {
    const v = base + k * 100;
    const y = 190 - (v - altFt) * 0.55;
    if (y < 112 || y > 268) continue;
    ctx.beginPath(); ctx.moveTo(66, y); ctx.lineTo(96, y); ctx.stroke();
    ctx.fillText(String(Math.round(v / 100)), 100, y + 7);
  }
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(58, 190); ctx.lineTo(70, 184); ctx.lineTo(70, 196); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 20px Arial';
  ctx.fillText('AGL', 10, 296);
  ctx.fillStyle = aglFt < 300 ? '#ff7a5c' : '#ffffff'; ctx.font = '700 26px Arial';
  ctx.fillText(`${aglFt}`, 8, 324);
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#cfe8ff'; ctx.fillText('ft', 76, 324);
  // Vario arrow.
  const vs = plane.vspeed;
  ctx.fillStyle = vs >= 0 ? '#7ce38b' : '#ff7a5c';
  ctx.beginPath();
  if (vs >= 0) { ctx.moveTo(102, 300); ctx.lineTo(112, 316); ctx.lineTo(92, 316); }
  else { ctx.moveTo(102, 324); ctx.lineTo(112, 308); ctx.lineTo(92, 308); }
  ctx.closePath(); ctx.fill();

  // Right: speed.
  panel(ctx, 1160, 40, 120, 300);
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 20px Arial';
  ctx.fillText('SPD', 1170, 66);
  ctx.fillStyle = plane.speed < 70 ? '#ff7a5c' : '#ffffff'; ctx.font = '700 30px Arial';
  ctx.fillText(`${Math.round(plane.speed)}`, 1168, 100);
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#cfe8ff'; ctx.fillText('kt', 1240, 100);
  const sbase = Math.floor(plane.speed / 10) * 10;
  ctx.strokeStyle = 'rgba(180,220,250,0.7)'; ctx.fillStyle = '#cfe8ff'; ctx.font = '700 20px Arial';
  for (let k = -4; k <= 4; k++) {
    const v = sbase + k * 10;
    const y = 190 - (v - plane.speed) * 2.4;
    if (y < 112 || y > 268) continue;
    ctx.beginPath(); ctx.moveTo(1184, y); ctx.lineTo(1214, y); ctx.stroke();
    ctx.fillText(String(v), 1168, y + 7);
  }
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(1222, 190); ctx.lineTo(1210, 184); ctx.lineTo(1210, 196); ctx.closePath(); ctx.fill();
  // Stall band marker at 70 kt.
  const stallY = 190 - (70 - plane.speed) * 2.4;
  if (stallY > 112 && stallY < 268) {
    ctx.fillStyle = '#ff5040'; ctx.fillRect(1216, stallY - 2, 10, 4);
  }
  // Throttle bar.
  ctx.fillStyle = '#9fd8ff'; ctx.font = '700 20px Arial';
  ctx.fillText('THR', 1170, 296);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(1170, 304, 96, 12);
  ctx.fillStyle = '#7ce38b'; ctx.fillRect(1170, 304, 96 * clamp(plane.throttle, 0, 1), 12);
  // Scoop door state, right-aligned inside the tape panel.
  ctx.font = '700 20px Arial';
  ctx.fillStyle = plane.doorsOpen ? '#ffd166' : '#8aa4b8';
  ctx.textAlign = 'right';
  ctx.fillText(plane.doorsOpen ? 'DOOR OPEN' : 'DOOR SHUT', 1272, 336);
  ctx.textAlign = 'left';
}
