// Warning logic for the lamp row: PULL UP when low and sinking toward
// rising ground, STALL under 70 kt, FUEL under a quarter tank, FIRE when
// the bomber is inside the smoke column taking hull damage.

import { aglOf, isStalled } from './flight-physics.js';
import { heightAt } from './heightmap.js';

export function computeWarnings(plane, hm, sim) {
  const agl = aglOf(plane, hm);
  const aheadX = plane.x + Math.sin(plane.heading) * 220;
  const aheadY = plane.y - Math.cos(plane.heading) * 220;
  const rising = heightAt(hm, aheadX, aheadY) > plane.alt - 26;
  const pullUp = !plane.landed && agl < 85 && (plane.vspeed < -2.5 || rising);
  const inSmoke = sim.burningNear(plane.x, plane.y, 130) > 2 && agl < 240;
  return {
    pullUp,
    stall: isStalled(plane),
    fuel: plane.fuel < 25,
    fire: inSmoke,
    agl,
  };
}

export function applySmokeDamage(plane, warnings, dt) {
  if (warnings.fire) plane.hull = Math.max(0, plane.hull - dt * 3.2);
  if (plane.hull <= 0) plane.crashed = true;
}
