// Lake surface life: sun glitter streaks, scoop wake and spray behind the
// hull while filling, and splash rings where the last drop landed. The wake
// is the visible proof of the scoop half of the loop.

import { hash2 } from './rng.js';

export function drawLakeShine(ctx, cam, mission, region, time) {
  ctx.strokeStyle = region.night ? 'rgba(140,190,235,0.35)' : 'rgba(220,245,255,0.5)';
  for (const lake of mission.lakes) {
    for (let n = 0; n < 26; n++) {
      const a = hash2(n, 81, mission.seed) * Math.PI * 2;
      const r = hash2(n, 82, mission.seed) * 0.85;
      const x = lake.x + Math.cos(a) * lake.rx * r;
      const y = lake.y + Math.sin(a) * lake.ry * r;
      const s = cam.project(x, y, 7);
      if (!s || s.fwd > 2200) continue;
      const w = 16 * s.scale * 0.16;
      const shimmer = 0.5 + 0.5 * Math.sin(time * 2.2 + n * 1.9);
      ctx.lineWidth = Math.max(1, w * 0.12);
      ctx.beginPath(); ctx.moveTo(s.x - w * shimmer, s.y); ctx.lineTo(s.x + w * shimmer, s.y); ctx.stroke();
    }
  }
}

export function drawScoopWake(ctx, cam, plane, time) {
  if (!plane.scooping) return;
  const ps = cam.planeScreen();
  // Spray sheet behind the hull.
  ctx.fillStyle = 'rgba(225,246,255,0.75)';
  for (let n = 0; n < 22; n++) {
    const t = n / 22;
    const x = ps.x + (hash2(n, Math.floor(time * 9), 7) - 0.5) * 30 * (0.4 + t);
    const y = ps.y + 26 + t * 66;
    ctx.beginPath(); ctx.arc(x, y, 2.5 + t * 5, 0, Math.PI * 2); ctx.fill();
  }
  // Expanding wake rings on the water below.
  ctx.strokeStyle = 'rgba(230,250,255,0.65)';
  for (let n = 0; n < 3; n++) {
    const phase = (time * 0.7 + n / 3) % 1;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ps.x, ps.y + 44 + phase * 30, 26 + phase * 90, 7 + phase * 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}
