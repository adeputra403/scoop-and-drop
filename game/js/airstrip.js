// The airstrip: land slow and centred to reload retardant and refuel.
// Landing quality (sink rate, centreline, speed) feeds the mission score,
// so the reload stop is a flown decision, not a menu button.

import { heightAt } from './heightmap.js';
import { clamp } from './rng.js';

export function createAirstrip(mission) {
  const s = mission.airstrip;
  return {
    ...s,
    overStrip(plane) {
      return Math.abs(plane.x - s.x) < s.wid / 2 && Math.abs(plane.y - s.y) < s.len / 2;
    },
    // Returns a landing grade the step the bomber touches down on the strip.
    checkLanding(plane, wasLanded) {
      if (!plane.landed || wasLanded || !this.overStrip(plane)) return null;
      const centre = 1 - Math.abs(plane.x - s.x) / (s.wid / 2);
      const sink = clamp(1 - Math.abs(plane.vspeed) / 6, 0, 1);
      const speedScore = clamp(1 - Math.abs(plane.speed - 78) / 40, 0, 1);
      const grade = Math.round((centre * 0.45 + sink * 0.35 + speedScore * 0.2) * 100);
      plane.retardant = 1;
      plane.fuel = 100;
      plane.hull = clamp(plane.hull + 12, 0, 100);
      return grade;
    },
    groundAlt(hm) { return heightAt(hm, s.x, s.y); },
  };
}
