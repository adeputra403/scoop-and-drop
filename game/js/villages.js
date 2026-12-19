// Villages under threat. Each village's ETA is computed live from the
// distance to the nearest burning front and the front's effective spread
// speed under the current wind, so a good drop visibly pushes the ETA out
// and a wind shift can pull it back in. A village burns when fire reaches
// its edge; it is saved when the fire is out or fully contained short of it.

import { clamp } from './rng.js';

export function createVillages(mission) {
  return mission.villages.map((v) => ({
    name: v.name, x: v.x, y: v.y, r: v.r,
    eta: 999, frontDist: 9999, burned: false, saved: false, lastEta: 999,
  }));
}

export function stepVillages(villages, sim, wind, dt, popups) {
  for (const v of villages) {
    if (v.burned || v.saved) continue;
    const dist = sim.frontDistanceTo(v.x, v.y);
    v.frontDist = dist;
    if (dist === Infinity) { v.eta = 999; continue; }
    if (dist <= v.r + 20) { v.burned = true; v.eta = 0; popups.push({ text: `${v.name.toUpperCase()} BURNING`, kind: 'bad', t: 0 }); continue; }
    // Effective front speed, matched to the fire grid's downwind spread
    // rate (probability per tick x cell size / tick length) so the ETA the
    // player reads is the ETA the simulation delivers.
    const speed = 0.5 + wind.spd * 0.28;
    const eta = clamp((dist - v.r) / speed, 0, 599);
    if (eta - v.lastEta >= 8 && v.lastEta < 900) {
      const gain = Math.round(eta - v.lastEta);
      popups.push({ text: `${v.name.toUpperCase()} ETA +0:${String(gain).padStart(2, '0')}`, kind: 'good', t: 0 });
    }
    v.lastEta = eta;
    v.eta = eta;
  }
}

export function formatEta(seconds) {
  if (seconds >= 900) return '--:--';
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function nearestVillage(villages) {
  let best = null;
  for (const v of villages) if (!v.burned && !v.saved && (best === null || v.eta < best.eta)) best = v;
  return best;
}
