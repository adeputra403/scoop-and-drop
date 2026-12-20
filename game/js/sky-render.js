// Sky: a three-stop gradient in the region's time of day, sun or moon,
// drifting cloud banks, two ridge silhouette layers that parallax with
// heading, and a smoke haze band on the fire's bearing so the threat is
// visible before the flames are.

import { hash2 } from './rng.js';

function ridgePath(ctx, horizon, seed, amp, base, headingShift) {
  ctx.beginPath();
  ctx.moveTo(-20, horizon + 4);
  for (let x = -20; x <= 1300; x += 26) {
    const u = (x + headingShift) / 1300;
    const n = hash2(Math.floor(u * 22), seed, seed) * 0.6 + hash2(Math.floor(u * 47), seed + 9, seed) * 0.4;
    const y = horizon - base - n * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(1300, horizon + 4);
  ctx.closePath();
}

export function drawSky(ctx, region, cam, time, fireBearing) {
  const horizon = cam.horizon;
  const grad = ctx.createLinearGradient(0, 0, 0, Math.max(60, horizon + 30));
  grad.addColorStop(0, region.sky[0]);
  grad.addColorStop(0.62, region.sky[1]);
  grad.addColorStop(1, region.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 480);

  // Sun / moon, fixed to the world so turning moves it across the sky.
  const sunBearing = 2.35;
  let rel = sunBearing - cam.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) < 1.15) {
    const sx = 640 + rel * 560, sy = horizon - 128;
    ctx.fillStyle = region.night ? '#dfe9f5' : region.sun;
    ctx.beginPath(); ctx.arc(sx, sy, region.night ? 17 : 26, 0, Math.PI * 2); ctx.fill();
    if (!region.night) {
      ctx.fillStyle = 'rgba(255,243,196,0.28)';
      ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Cloud banks: seeded puff clusters, slow drift, parallax with
  // heading. Flat ellipses read as smears at 768 px; overlapping
  // circles with a shaded base read as clouds.
  for (let i = 0; i < 14; i++) {
    const seedU = hash2(i, 71, 5);
    const drift = (time * (2 + seedU * 3)) % 1500;
    let cx = (seedU * 1500 + drift - cam.heading * 180) % 1500;
    if (cx < -160) cx += 1500;
    const cy = 30 + hash2(i, 72, 5) * Math.max(30, horizon - 120);
    const w = 60 + hash2(i, 73, 5) * 110;
    const puffs = 3 + Math.floor(hash2(i, 74, 5) * 3);
    ctx.fillStyle = region.night ? 'rgba(70,90,130,0.30)' : 'rgba(255,255,255,0.82)';
    for (let p = 0; p < puffs; p++) {
      const px = cx + (p - (puffs - 1) / 2) * w * 0.42;
      const pr = w * (0.30 + hash2(i * 7 + p, 75, 5) * 0.22);
      const py = cy - Math.sin((p / Math.max(1, puffs - 1)) * Math.PI) * w * 0.10;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = region.night ? 'rgba(50,66,100,0.30)' : 'rgba(190,205,220,0.45)';
    ctx.beginPath(); ctx.ellipse(cx, cy + w * 0.16, w * 0.85, w * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Smoke haze on the fire bearing.
  if (fireBearing !== null && fireBearing !== undefined) {
    let relF = fireBearing - cam.heading;
    while (relF > Math.PI) relF -= Math.PI * 2;
    while (relF < -Math.PI) relF += Math.PI * 2;
    if (Math.abs(relF) < 1.2) {
      const fx = 640 + relF * 560;
      const haze = ctx.createRadialGradient(fx, horizon - 40, 10, fx, horizon - 40, 260);
      haze.addColorStop(0, region.night ? 'rgba(255,140,60,0.20)' : 'rgba(90,70,60,0.34)');
      haze.addColorStop(1, 'rgba(90,70,60,0)');
      ctx.fillStyle = haze;
      ctx.fillRect(fx - 270, 0, 540, horizon + 20);
    }
  }

  const shift = cam.heading * 240;
  ctx.fillStyle = region.ridgeFar;
  ridgePath(ctx, horizon, 31, 46, 12, shift * 0.4);
  ctx.fill();
  ctx.fillStyle = region.ridgeNear;
  ridgePath(ctx, horizon, 57, 30, 2, shift * 0.75);
  ctx.fill();
}
