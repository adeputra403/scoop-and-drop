// Wind field with scheduled shifts. The countdown to the next shift is a
// visible pressure signal: when it fires, the front bends and a firebreak
// laid for the old wind can be outflanked.

import { range } from './rng.js';

export function createWind(mission, rng) {
  return {
    dir: mission.windDir, // radians, direction the wind blows TOWARD (0 = north)
    spd: mission.windSpd, // m/s
    shiftIn: 75,
    rng,
    step(dt) {
      this.shiftIn -= dt;
      if (this.shiftIn <= 0) {
        this.dir += range(this.rng, -1.1, 1.1);
        this.spd = range(this.rng, 4, 13);
        this.shiftIn = range(this.rng, 60, 105);
        return true; // shifted this step
      }
      return false;
    },
    vector() { return { x: Math.sin(this.dir) * this.spd, y: -Math.cos(this.dir) * this.spd }; },
    compass() {
      const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      const deg = ((this.dir * 180 / Math.PI) % 360 + 360) % 360;
      return names[Math.round(deg / 45) % 8];
    },
  };
}
