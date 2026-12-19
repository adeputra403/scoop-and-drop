// The 48-fire generator: 6 regions x 8 fires, each fully playable from its
// seed. Every fire gets ignition points, 1-3 villages, lakes, an airstrip,
// wind, an objective and a par score. Layout keeps the hero composition
// honest in every mission: lake west, airstrip north-west, fire centre-east,
// villages east, so a northbound chase view shows the whole loop at once.
// Route order interleaves regions so the campaign tours all six worlds;
// Fire 17 is a Pine Valley fire, the hero sortie.

import { createRandom, range } from './rng.js';
import { REGIONS } from './regions.js';
import { fireName, villageName } from './fire-names.js';

export const WORLD = 4096;
export const GRID = 128;
export const CELL = WORLD / GRID; // 32 m

const REGION_ORDER = [2, 3, 4, 5, 0, 1]; // route order rotation; id 17 -> Pine Valley
const OBJECTIVES = [
  { kind: 'save', label: 'SAVE THE VILLAGE' },
  { kind: 'firebreak', label: 'BUILD THE FIREBREAK' },
  { kind: 'save', label: 'SAVE THE VILLAGE' },
  { kind: 'night', label: 'NIGHT DROP — SAVE THE VILLAGE' },
];

export function generateFires() {
  const fires = [];
  const usedVillages = new Set(['Pinecrest']);
  for (let id = 1; id <= 48; id++) {
    const region = REGION_ORDER[(id - 1) % 6];
    const k = Math.floor((id - 1) / 6);
    const seed = 1000 + id * 7919;
    const rng = createRandom(seed);
    const j = (v, amt) => v + range(rng, -amt, amt);
    const villageCount = REGIONS[region].night ? 3 : (k % 4 === 3 ? 2 : 1);
    const villages = [];
    for (let v = 0; v < villageCount; v++) {
      villages.push({
        name: id === 17 && v === 0 ? 'Pinecrest' : villageName(rng, usedVillages),
        x: j(2880, 180) + (v === 1 ? -260 : v === 2 ? 240 : 0),
        y: j(1850, 220) + (v === 1 ? 520 : v === 2 ? -420 : 0),
        r: 130,
      });
    }
    const ignitions = [];
    const ignCount = 1 + Math.floor(rng() * 2);
    for (let i = 0; i < ignCount; i++) {
      ignitions.push({ x: j(1820, 160) + i * 130, y: j(2120, 180) + i * 90, r: 80 + rng() * 50 });
    }
    const objective = REGIONS[region].night ? OBJECTIVES[3] : OBJECTIVES[k % 3];
    fires.push({
      id, region, seed,
      name: fireName(rng),
      villages, ignitions,
      lakes: [
        { x: j(1450, 140), y: j(1650, 160), rx: 430, ry: 250 },
        { x: j(3050, 160), y: j(3050, 160), rx: 300, ry: 190 },
      ],
      airstrip: { x: j(1240, 120), y: j(1180, 120), len: 620, wid: 90, heading: 0 },
      windDir: range(rng, 0.9, 1.7), // radians, blowing toward the villages (east)
      windSpd: range(rng, 5, 11),
      objective,
      par: 5200 + Math.floor(rng() * 1800),
      start: { x: 2050, y: 3050, heading: 0, alt: 560, speed: 142 },
    });
  }
  return fires;
}

export function fireById(fires, id) { return fires[id - 1]; }
