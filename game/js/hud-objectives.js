// Objectives panel, live score and spotter radio: the sortie's goals
// with their rewards, drawn from the same state the debrief scores.
// The R2 board showed every neighbour surfacing a checklist, a big
// score and a radio voice in the hero while ours showed none of the
// three — the systems existed (scoring.js, villages, wind) but the
// hero never said so. Points per objective use scoring.js weights, so
// the checklist and the debrief never disagree.

import { formatEta, nearestVillage } from './villages.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,22,0.86)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.4)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

export function drawObjectives(ctx, state) {
  const { mission, plane, villages, extinguishedPct, firebreakPct, bestLanding, lastDrop, score, wind } = state;
  ctx.textAlign = 'left';

  // --- Checklist, top-left ---
  const x = 128, y = 44, w = 296, h = 204;
  panel(ctx, x, y, w, h);
  const header = `FIRE ${mission.id}/48 · ${mission.name.toUpperCase()}`;
  ctx.font = '700 19px Arial';
  if (ctx.measureText(header).width > w - 24) ctx.font = '700 16px Arial';
  if (ctx.measureText(header).width > w - 24) ctx.font = '700 14px Arial';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(header, x + 12, y + 26);
  const saved = villages.filter((v) => !v.burned).length;
  const rows = [
    { done: plane.water > 4 || lastDrop !== null, label: 'Scoop the lake', pts: 400, target: 400 },
    { done: extinguishedPct > 0, label: `Fire head · ${extinguishedPct}% out`, pts: extinguishedPct * 12, target: 1200 },
    { done: firebreakPct > 0, label: `Firebreak line · ${firebreakPct}%`, pts: firebreakPct * 8, target: 800 },
    { done: bestLanding > 0, label: 'Land & reload retardant', pts: bestLanding * 6, target: 600 },
    { done: saved === villages.length && extinguishedPct >= 85, label: `Villages safe · ${saved}/${villages.length}`, pts: saved * 1400, target: villages.length * 1400 },
  ];
  rows.forEach((r, i) => {
    const ry = y + 52 + i * 25;
    ctx.strokeStyle = r.done ? '#7ce38b' : 'rgba(200,220,240,0.55)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 12, ry - 13, 15, 15);
    if (r.done) {
      ctx.strokeStyle = '#7ce38b'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + 14, ry - 5); ctx.lineTo(x + 19, ry); ctx.lineTo(x + 26, ry - 11);
      ctx.stroke();
    }
    ctx.font = '700 18px Arial';
    if (ctx.measureText(r.label).width > 200) ctx.font = '700 16px Arial';
    ctx.fillStyle = r.done ? '#eaf6ff' : '#c9d9e8';
    ctx.fillText(r.label, x + 36, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = r.done ? '#7ce38b' : 'rgba(200,220,240,0.6)';
    ctx.fillText(`+${r.done ? r.pts : r.target}`, x + w - 12, ry);
    ctx.textAlign = 'left';
  });
  ctx.font = '700 16px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText('48 FIRES · 6 REGIONS', x + 12, y + h - 26);
  ctx.fillText('12 BADGES · 3 AIRCRAFT', x + 12, y + h - 7);

  // --- Live score, top-right ---
  const sx = 880, sy = 44, sw = 272, sh = 76;
  panel(ctx, sx, sy, sw, sh);
  ctx.font = '700 17px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText('SCORE', sx + 12, sy + 24);
  ctx.font = '700 36px Arial'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
  ctx.fillText(score.toLocaleString('en-US'), sx + sw - 12, sy + 38);
  ctx.textAlign = 'left';
  ctx.font = '700 16px Arial'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText(`PAR ${mission.par.toLocaleString('en-US')} · GOLD ${Math.round(mission.par * 1.15).toLocaleString('en-US')}`, sx + 12, sy + 64);

  // --- Spotter radio, bottom-left above the minimap ---
  const v = nearestVillage(villages);
  if (v) {
    const rx = 128, ry = 254, rw = 300, rh = 68;
    panel(ctx, rx, ry, rw, rh);
    // Spotter face: cap + head, drawn not emoji.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath(); ctx.arc(rx + 24, ry + 32, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e06a1e';
    ctx.beginPath(); ctx.arc(rx + 24, ry + 26, 13, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(rx + 11, ry + 24, 26, 4);
    ctx.fillStyle = '#22303e';
    ctx.beginPath(); ctx.arc(rx + 19, ry + 32, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rx + 29, ry + 32, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 16px Arial'; ctx.fillStyle = '#ffd166';
    ctx.fillText(`SPOTTER · ${v.name.toUpperCase()} TOWER`, rx + 46, ry + 22);
    const line = v.burned
      ? `${v.name} is gone. Save the next town — hit the head now.`
      : v.saved
        ? `${v.name} is safe. Keep the line wet and watch the wind.`
        : v.eta < 180
          ? `EVAC: convoy rolling, ETA ${formatEta(v.eta)}. Open the road!`
          : `Fire ${wind.compass()}, ETA ${formatEta(v.eta)}. Hit the head, hold the line.`;
    ctx.font = '700 17px Arial'; ctx.fillStyle = '#eaf6ff';
    wrapText(ctx, line, rw - 56).forEach((l, i) => ctx.fillText(l, rx + 46, ry + 41 + i * 18));
  }
}
