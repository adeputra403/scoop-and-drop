// Mission card, bottom-right: the decision panel. Village ETA in big
// figures, the objective, fire counter proving the 48, and live bars for
// water, fuel and hull plus the retardant charge — fuel and damage are
// sortie decisions, so they live here where the eye lands after a drop.

import { formatEta, nearestVillage } from './villages.js';
import { clamp } from './rng.js';

function bar(ctx, x, y, w, label, frac, color, valueText) {
  ctx.font = '700 20px Arial'; ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(label, x, y + 15);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 78, y + 2, w - 78, 13);
  ctx.fillStyle = color;
  ctx.fillRect(x + 78, y + 2, (w - 78) * clamp(frac, 0, 1), 13);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y + 15);
  ctx.textAlign = 'left';
}

export function drawMissionCard(ctx, mission, plane, villages, selected, extinguishedPct) {
  const x = 980, y = 364, w = 284, h = 100;
  ctx.fillStyle = 'rgba(8,14,22,0.86)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const v = nearestVillage(villages);
  ctx.textAlign = 'left';
  if (v) {
    ctx.font = '700 20px Arial'; ctx.fillStyle = '#ffd9a0';
    const nameLabel = `${v.name.toUpperCase()} ETA`;
    if (ctx.measureText(nameLabel).width > w - 115) ctx.font = '700 16px Arial';
    ctx.fillText(nameLabel, x + 10, y + 24);
    ctx.font = '700 30px Arial';
    ctx.fillStyle = v.eta < 120 ? '#ff6a55' : v.eta < 300 ? '#ffb347' : '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(formatEta(v.eta), x + w - 10, y + 26);
    ctx.textAlign = 'left';
  }
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`FIRE ${mission.id}/48`, x + 10, y + 48);
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText(`OUT ${extinguishedPct}%`, x + 128, y + 48);
  // Selected load rides as a coloured tick beside its bar below, not as
  // a third label fighting for this row.
  bar(ctx, x + 10, y + 54, w - 20, 'WATER', plane.water / 100, '#4aa8e0', `${Math.round(plane.water)}%`);
  // Fuel + hull share one row as half bars; the retardant count is
  // right-aligned to the card edge so it can never spill past it.
  ctx.font = '700 20px Arial';
  ctx.fillStyle = '#9fd8ff'; ctx.fillText('FUEL', x + 10, y + 93);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 62, y + 80, 34, 12);
  ctx.fillStyle = plane.fuel < 25 ? '#ff6a55' : '#ffd166'; ctx.fillRect(x + 62, y + 80, 34 * clamp(plane.fuel / 100, 0, 1), 12);
  ctx.fillStyle = '#9fd8ff'; ctx.fillText('HULL', x + 102, y + 93);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 154, y + 80, 30, 12);
  ctx.fillStyle = plane.hull < 40 ? '#ff6a55' : '#7ce38b'; ctx.fillRect(x + 154, y + 80, 30 * clamp(plane.hull / 100, 0, 1), 12);
  ctx.fillStyle = plane.retardant > 0 ? '#f48aa0' : 'rgba(170,195,220,0.5)';
  ctx.textAlign = 'right';
  ctx.fillText(`RET ${plane.retardant}/1`, x + w - 10, y + 93);
  ctx.textAlign = 'left';
}
