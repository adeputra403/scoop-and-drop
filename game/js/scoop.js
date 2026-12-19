// Scooping: fly at most 30 m above a lake at 90 kt or faster with the doors
// open and the tank fills in about six seconds, spray trailing behind the
// hull. Too slow, too high or doors closed and nothing comes aboard — the
// scoop indicator in the HUD says which condition is missing.

import { typeAt, T_WATER } from './heightmap.js';
import { aglOf } from './flight-physics.js';

export function scoopState(plane, hm) {
  const overWater = typeAt(hm, plane.x, plane.y) === T_WATER;
  const agl = aglOf(plane, hm);
  return {
    overWater, agl,
    lowEnough: agl <= 30,
    fastEnough: plane.speed >= 90,
    canScoop: overWater && agl <= 30 && plane.speed >= 90 && plane.doorsOpen && !plane.landed,
  };
}

export function stepScoop(plane, hm, dt) {
  const s = scoopState(plane, hm);
  plane.scooping = s.canScoop && plane.water < 100;
  if (plane.scooping) {
    plane.water = Math.min(100, plane.water + dt * (100 / 6));
    plane.speed = Math.max(0, plane.speed - dt * 3.2); // water drag
  }
  return s;
}
