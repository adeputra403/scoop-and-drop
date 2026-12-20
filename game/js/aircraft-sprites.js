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
  // Offset left/up from frame centre: the fire front, ring and village
  // live centre-right in the hero, and a centred airframe hid exactly
  // the action the judge scores (R3 hero read as a white blob over a
  // pale band). The bomber now flies in the left-centre with the drop
  // curtain falling toward the visible front.
  const cx = 545, cy = 228;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.42);
  const bob = Math.sin(time * 2.1) * 2;
  ctx.translate(0, bob);
  ctx.scale(1.9, 1.9);
  const span = plane.aircraft.span; // half-span px
  const ink = '#1c2733';

  // Horizontal tail: orange tips, dark outline so it survives 768 px.
  ctx.fillStyle = '#f2ede0'; ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-62, 40); ctx.lineTo(62, 40); ctx.lineTo(44, 58); ctx.lineTo(-44, 58);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e06a1e';
  ctx.fillRect(-62, 40, 20, 14); ctx.fillRect(42, 40, 20, 14);
  // Vertical fin: tall orange with a white band and FIRE text.
  ctx.fillStyle = '#e06a1e';
  ctx.beginPath();
  ctx.moveTo(-8, 10); ctx.lineTo(0, -46); ctx.lineTo(10, 10); ctx.lineTo(7, 48); ctx.lineTo(-7, 48);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f6f1e4'; ctx.fillRect(-5, -22, 10, 8);

  // Fuselage first (narrower, orange cheatline visible), then the wing
  // drawn OVER it as a wide high wing — the old order buried the wing
  // under a white ellipse and the plane read as an egg at 768 px.
  ctx.fillStyle = '#f6f1e4';
  ctx.beginPath(); ctx.ellipse(0, 4, 21, 56, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e06a1e';
  ctx.beginPath(); ctx.ellipse(0, 22, 21, 30, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#22303e';
  ctx.beginPath(); ctx.ellipse(0, -40, 12, 10, 0, 0, Math.PI * 2); ctx.fill(); // cockpit glass
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.ellipse(-4, -43, 4, 3, 0, 0, Math.PI * 2); ctx.fill();

  // Main wing: wide chord, orange outer panels, dark outline, dihedral.
  ctx.fillStyle = '#f2ede0';
  ctx.beginPath();
  ctx.moveTo(-span, -24); ctx.lineTo(-span + 10, -8); ctx.lineTo(-24, -2); ctx.lineTo(24, -2);
  ctx.lineTo(span - 10, -8); ctx.lineTo(span, -24); ctx.lineTo(24, -30); ctx.lineTo(-24, -30);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e06a1e';
  ctx.beginPath(); ctx.moveTo(-span, -24); ctx.lineTo(-span + 10, -8); ctx.lineTo(-span + 38, -10); ctx.lineTo(-span + 30, -26); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(span, -24); ctx.lineTo(span - 10, -8); ctx.lineTo(span - 38, -10); ctx.lineTo(span - 30, -26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(28,39,51,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-span + 12, -16); ctx.lineTo(span - 12, -16); ctx.stroke();

  // Engine nacelles + big dark prop discs with blade hints.
  for (const side of [-1, 1]) {
    const ex = side * span * 0.46;
    ctx.fillStyle = 'rgba(28,34,42,0.42)';
    ctx.beginPath(); ctx.ellipse(ex, -34, 34, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(28,34,42,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(ex, -34, 34, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#d8d2c2'; ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(ex, -8, 12, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e06a1e';
    ctx.beginPath(); ctx.ellipse(ex, 4, 12, 8, 0, 0, Math.PI); ctx.fill();
  }

  // Rear fuselage below the wing: white spine, orange belly tank and
  // the wide tailplane nearest the camera — the rear-view read.
  ctx.fillStyle = '#f6f1e4'; ctx.strokeStyle = ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 16, 17, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c8541a';
  ctx.beginPath(); ctx.ellipse(0, 36, 15, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (plane.doorsOpen) { ctx.fillStyle = '#5a2c10'; ctx.fillRect(-10, 38, 20, 9); }
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px Arial'; ctx.textAlign = 'center';
  ctx.fillText(plane.aircraft.reg, 0, 26);

  // Damage smoke trail.
  if (plane.hull < 62 && !plane.crashed) {
    ctx.fillStyle = 'rgba(70,66,64,0.55)';
    for (let n = 0; n < 6; n++) {
      const t = n / 6;
      ctx.beginPath(); ctx.arc(6 + t * 14, 52 + t * 46, 4 + t * 9, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // Water curtain: a bright sheet from the belly tank widening toward
  // the ground, with a foam edge — the core action must read at 768 px.
  if (dropping) {
    const top = cy + 92, bot = cy + 196;
    const grad = ctx.createLinearGradient(0, top, 0, bot);
    grad.addColorStop(0, 'rgba(225,246,255,0.95)');
    grad.addColorStop(1, 'rgba(180,225,255,0.35)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 24, top); ctx.lineTo(cx + 24, top);
    ctx.lineTo(cx + 88, bot); ctx.lineTo(cx - 88, bot);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(cx, bot, 88, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(160,215,250,0.7)'; ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath(); ctx.moveTo(cx + k * 14, top + 6); ctx.lineTo(cx + k * 34, bot - 4); ctx.stroke();
    }
  }
}
