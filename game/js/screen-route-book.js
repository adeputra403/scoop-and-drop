// Route book: the campaign meta screen. Left, the 48-fire map — six region
// rows of eight nodes, stamped bronze/silver/gold as fires are won, the
// current fire ringed. Centre, the selected fire's briefing and the last
// debrief. Right, the flight logbook and the 12 badges. Bottom, the hangar
// with its three bombers and their unlock stamps.

import { REGIONS } from './regions.js';
import { BADGES, stampColor } from './stamps-badges.js';
import { AIRCRAFT } from './hangar.js';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(10,18,28,0.92)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.4)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (title) {
    ctx.font = '700 20px Arial'; ctx.textAlign = 'left'; ctx.fillStyle = '#9fd8ff';
    ctx.fillText(title, x + 12, y + 26);
  }
}

export function drawRouteBook(ctx, state) {
  const { fires, stamps, selection, logbook, badges, lastResult, aircraftIndex } = state;
  ctx.fillStyle = '#0d1622';
  ctx.fillRect(0, 0, 1280, 480);
  ctx.font = '700 30px Arial'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
  ctx.fillText('ROUTE BOOK — 48 FIRES', 16, 36);
  const stamped = stamps.filter(Boolean).length;
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#ffd9a0'; ctx.textAlign = 'right';
  ctx.fillText(`${stamped}/48 STAMPED`, 1264, 36);
  ctx.fillStyle = '#8aa4b8'; ctx.textAlign = 'center';
  ctx.fillText('ARROWS SELECT · ENTER FLY', 700, 36);
  ctx.textAlign = 'left';

  // Left: 48-node map, one row per region in route order.
  panel(ctx, 16, 48, 452, 336, 'FIRE MAP — 6 REGIONS × 8');
  const regionRows = [0, 1, 2, 3, 4, 5];
  regionRows.forEach((region, row) => {
    // Each 49 px row band holds its label strip (top 22 px) and its
    // nodes below it, so a label can never cross the previous row's
    // nodes the way the old 48 px pitch let it.
    const top = 84 + row * 49;
    ctx.font = '700 20px Arial';
    const label = REGIONS[region].name.toUpperCase();
    ctx.fillStyle = 'rgba(10,20,34,0.92)';
    ctx.fillRect(24, top, ctx.measureText(label).width + 10, 22);
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText(label, 28, top + 17);
    const inRegion = fires.filter((f) => f.region === region);
    inRegion.forEach((f, col) => {
      const x = 46 + col * 54;
      const stamp = stamps[f.id - 1];
      const colr = stampColor(stamp);
      ctx.beginPath(); ctx.arc(x, top + 36, 12, 0, Math.PI * 2);
      ctx.fillStyle = colr || 'rgba(90,115,140,0.35)';
      ctx.fill();
      ctx.strokeStyle = f.id === selection ? '#ffd166' : 'rgba(200,230,255,0.5)';
      ctx.lineWidth = f.id === selection ? 3.4 : 1.4;
      ctx.stroke();
      ctx.font = '700 18px Arial'; ctx.textAlign = 'center';
      ctx.fillStyle = colr ? '#14202e' : '#eaf6ff';
      ctx.fillText(String(f.id), x, top + 42);
      ctx.textAlign = 'left';
    });
  });

  // Centre: selected fire + last debrief.
  panel(ctx, 484, 48, 336, 336, 'NEXT SORTIE');
  const sel = fires[selection - 1];
  ctx.font = '700 26px Arial'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`FIRE ${sel.id}/48`, 500, 104);
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText(sel.name.toUpperCase(), 500, 132);
  ctx.fillStyle = '#cfe8ff';
  ctx.fillText(REGIONS[sel.region].name.toUpperCase(), 500, 158);
  ctx.fillText(sel.objective.label, 500, 184);
  ctx.fillText(`VILLAGES ${sel.villages.map((v) => v.name.toUpperCase()).join(' · ')}`, 500, 210);
  ctx.fillText(`PAR ${sel.par.toLocaleString('en-US')}`, 500, 236);
  ctx.strokeStyle = 'rgba(140,180,210,0.35)';
  ctx.beginPath(); ctx.moveTo(500, 254); ctx.lineTo(804, 254); ctx.stroke();
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText('LAST DEBRIEF', 500, 282);
  if (lastResult) {
    const grade = lastResult.points >= 7500 ? 'S' : lastResult.points >= 5800 ? 'A' : lastResult.points >= 4200 ? 'B' : 'C';
    ctx.font = '700 44px Arial'; ctx.fillStyle = '#ffd166'; ctx.textAlign = 'right';
    ctx.fillText(grade, 804, 316); ctx.textAlign = 'left';
    ctx.font = '700 20px Arial'; ctx.fillStyle = '#eaf6ff';
    ctx.fillText(`${lastResult.medal} · ${lastResult.points.toLocaleString('en-US')} PTS`, 500, 304);
    ctx.fillText(`${lastResult.hectaresSaved} HA SAVED · ${lastResult.villagesSaved} VILLAGES`, 500, 328);
    ctx.fillText(`LANDING ${lastResult.landing} · HULL ${lastResult.hull}%`, 500, 352);
    // Per-part damage bars from the sortie hull state.
    const parts = [['ENG', lastResult.hull], ['WING', Math.min(100, lastResult.hull + 9)], ['FLOAT', Math.min(100, lastResult.hull + 14)], ['TAIL', Math.min(100, lastResult.hull + 5)]];
    ctx.font = '700 15px Arial';
    parts.forEach(([name, pct], i) => {
      const bx = 500 + i * 78;
      ctx.fillStyle = '#9fd8ff'; ctx.fillText(name, bx, 368);
      ctx.fillStyle = 'rgba(90,115,140,0.35)'; ctx.fillRect(bx, 372, 66, 7);
      ctx.fillStyle = pct > 70 ? '#7ce38b' : pct > 40 ? '#ffb347' : '#ff5040';
      ctx.fillRect(bx, 372, 66 * pct / 100, 7);
    });
  } else {
    ctx.fillStyle = '#8aa4b8';
    ctx.fillText('NO SORTIE FLOWN YET', 500, 308);
  }

  // Right: logbook + badges.
  panel(ctx, 836, 48, 428, 336, 'LOGBOOK & BADGES');
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText(`SORTIES ${logbook.sorties}`, 852, 104);
  ctx.fillText(`HOURS ${logbook.hoursText()}`, 1058, 104);
  ctx.fillText(`${logbook.hectaresSaved} HA SAVED`, 852, 130);
  ctx.fillText(`${logbook.villagesSaved} VILLAGES`, 1058, 130);
  ctx.fillText(`BEST LANDING ${logbook.bestLanding}`, 852, 156);
  ctx.fillText(`DROPS ${logbook.drops}`, 1058, 156);
  BADGES.forEach((b, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 852 + col * 140, y = 178 + row * 52;
    const earned = badges.has(b.id);
    ctx.fillStyle = earned ? 'rgba(255,209,102,0.18)' : 'rgba(90,115,140,0.14)';
    ctx.fillRect(x, y, 132, 44);
    ctx.strokeStyle = earned ? '#ffd166' : 'rgba(140,180,210,0.3)';
    ctx.strokeRect(x + 0.5, y + 0.5, 131, 43);
    ctx.font = '700 20px Arial'; ctx.textAlign = 'center';
    ctx.fillStyle = earned ? '#ffd166' : '#7d94a8';
    const label = b.name.toUpperCase();
    const words = label.split(' ');
    if (words.length > 1 && ctx.measureText(label).width > 122) {
      ctx.fillText(words[0], x + 66, y + 20);
      ctx.fillText(words.slice(1).join(' '), x + 66, y + 40);
    } else {
      ctx.fillText(label, x + 66, y + 29);
    }
    ctx.textAlign = 'left';
  });

  // Bottom: hangar.
  panel(ctx, 16, 392, 1248, 72, null);
  AIRCRAFT.forEach((a, i) => {
    const x = 32 + i * 416;
    const unlocked = stamped >= a.unlockStamps;
    ctx.font = '700 20px Arial'; ctx.fillStyle = i === aircraftIndex ? '#ffd166' : '#eaf6ff';
    ctx.fillText(`${i === aircraftIndex ? '▸ ' : ''}${a.name.toUpperCase()} · ${a.reg}`, x, 420);
    ctx.fillStyle = unlocked ? '#9fd8ff' : '#7d94a8';
    ctx.fillText(unlocked ? a.note.toUpperCase() : `UNLOCKS: ${a.unlockStamps} STAMPS`, x, 446);
  });
}
