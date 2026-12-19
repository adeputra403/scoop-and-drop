// The firebreak: a planned defence line between the fire and the most
// threatened village. Retardant laid on the line counts toward its
// coverage percentage; the line is drawn on the ground and the minimap so
// the player can see the second decision (hold the line vs douse the
// hotspot) at a glance.

import { GRID, CELL } from './fire-generator.js';
import { C_RETARDANT, C_WET } from './fire-sim.js';

export function createFirebreak(mission) {
  const village = mission.villages[0];
  const fire = mission.ignitions[0];
  // Line sits 55% of the way from fire to village, perpendicular to approach.
  const mx = fire.x + (village.x - fire.x) * 0.6;
  const my = fire.y + (village.y - fire.y) * 0.6;
  const dx = village.x - fire.x, dy = village.y - fire.y;
  const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  const px = -dy / len, py = dx / len;
  const cells = [];
  for (let t = -320; t <= 320; t += CELL * 0.8) {
    const x = mx + px * t, y = my + py * t;
    const gx = Math.floor(x / CELL), gy = Math.floor(y / CELL);
    if (gx >= 0 && gy >= 0 && gx < GRID && gy < GRID) cells.push({ gx, gy, x: gx * CELL + CELL / 2, y: gy * CELL + CELL / 2 });
  }
  return {
    cells, midX: mx, midY: my,
    coverage(sim) {
      // A soaked line holds too: wet cells on the break count toward
      // coverage alongside retardant.
      if (!cells.length) return 0;
      let hit = 0;
      for (const c of cells) {
        const s = sim.state[c.gy * GRID + c.gx];
        if (s === C_RETARDANT || s === C_WET) hit++;
      }
      return Math.round(hit / cells.length * 100);
    },
    draw(ctx, cam, hm) {
      ctx.strokeStyle = 'rgba(244,120,150,0.55)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      let started = false;
      for (const c of cells) {
        const s = cam.project(c.x, c.y, hm.h[c.gy * GRID + c.gx] + 2);
        if (!s) continue;
        if (!started) { ctx.moveTo(s.x, s.y); started = true; } else ctx.lineTo(s.x, s.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    },
  };
}
