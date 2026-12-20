// The bomber sprite: a high-wing twin turboprop water bomber seen from
// behind-above — orange and white livery, belly tank, prop discs, tail
// feathers and scoop doors. Drawn large at frame centre so it reads as a
// firefighting aircraft in a single glance at 768 px. Bank rolls the whole
// airframe; a smoke trail appears when the hull is hurt.

import { clamp } from './rng.js';

export function drawPlaneShadow(ctx, cam, plane, hmHeight) {
  const s = cam.project(plane.x, plane.y, hmHeight + 1);
  if (!s) return;
  const agl = Math.max(4, plane.alt - hmHeight);
  const w = clamp(1500 / agl, 14, 120) * s.scale * 0.16;
  ctx.fillStyle = 'rgba(10,16,10,0.34)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, w, w * 0.26, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawPlane(ctx, plane, time, dropping) {
  const cx = 640, cy = 256;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.42);
  const bob = Math.sin(time * 2.1) * 2;
  ctx.translate(0, bob);
  // Drawn 1.65x: at the old size the bomber spanned ~19% of the frame
  // and read as a token at 768 px; the R2 band flies 40-70% spans.
  ctx.scale(1.65, 1.65);
  const span = plane.aircraft.span; // half-span px

  // Horizontal tail.
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(-52, 44); ctx.lineTo(52, 44); ctx.lineTo(38, 56); ctx.lineTo(-38, 56);
  ctx.closePath(); ctx.fill();
  // Vertical fin.
  ctx.fillStyle = '#e06a1e';
  ctx.beginPath();
  ctx.moveTo(-7, 8); ctx.lineTo(0, -34); ctx.lineTo(9, 8); ctx.lineTo(6, 46); ctx.lineTo(-6, 46);
  ctx.closePath(); ctx.fill();

  // Main wing (high wing, slight dihedral).
  ctx.fillStyle = '#f2ede0';
  ctx.beginPath();
  ctx.moveTo(-span, -6); ctx.lineTo(-span + 8, 8); ctx.lineTo(-30, 16); ctx.lineTo(30, 16); ctx.lineTo(span - 8, 8); ctx.lineTo(span, -6); ctx.lineTo(26, -14); ctx.lineTo(-26, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e06a1e';
  ctx.fillRect(-span, -6, 26, 11);
  ctx.fillRect(span - 26, -6, 26, 11);

  // Engine nacelles + prop discs.
  for (const side of [-1, 1]) {
    const ex = side * span * 0.46;
    ctx.fillStyle = '#d8d2c2';
    ctx.beginPath(); ctx.ellipse(ex, 2, 13, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(30,34,40,0.30)';
    ctx.beginPath(); ctx.ellipse(ex, -16, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,40,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(ex, -16, 30, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }

  // Fuselage: white top, orange cheatline, belly tank.
  ctx.fillStyle = '#f6f1e4';
  ctx.beginPath(); ctx.ellipse(0, 6, 27, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e06a1e';
  ctx.beginPath(); ctx.ellipse(0, 16, 27, 34, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#f6f1e4';
  ctx.beginPath(); ctx.ellipse(0, -34, 19, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.ellipse(0, -44, 13, 9, 0, 0, Math.PI * 2); ctx.fill(); // cockpit glass
  // Belly tank + scoop doors.
  ctx.fillStyle = '#c8541a';
  ctx.beginPath(); ctx.ellipse(0, 30, 17, 24, 0, 0, Math.PI * 2); ctx.fill();
  if (plane.doorsOpen) {
    ctx.fillStyle = '#5a2c10';
    ctx.fillRect(-11, 34, 22, 10);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(plane.aircraft.reg, 0, 12);

  // Damage smoke trail.
  if (plane.hull < 62 && !plane.crashed) {
    ctx.fillStyle = 'rgba(70,66,64,0.55)';
    for (let n = 0; n < 6; n++) {
      const t = n / 6;
      ctx.beginPath(); ctx.arc(6 + t * 14, 52 + t * 46, 4 + t * 9, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // Water curtain while dropping: a sheet from belly to ground, sized
  // to the 1.65x airframe (belly tank bottom sits near cy + 88).
  if (dropping) {
    const grad = ctx.createLinearGradient(0, cy + 66, 0, cy + 156);
    grad.addColorStop(0, 'rgba(215,240,255,0.85)');
    grad.addColorStop(1, 'rgba(215,240,255,0.15)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy + 66); ctx.lineTo(cx + 26, cy + 66);
    ctx.lineTo(cx + 72, cy + 156); ctx.lineTo(cx - 72, cy + 156);
    ctx.closePath(); ctx.fill();
  }
}
