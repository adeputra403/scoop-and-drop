// Drops: water and retardant leave the belly with the bomber's velocity,
// fall under gravity, drift with the wind, and land as a footprint on the
// fire grid. Releasing higher or faster throws the footprint further —
// the target ring shows where the load will actually land.

import { KT, aglOf } from './flight-physics.js';
import { heightAt } from './heightmap.js';

export function predictImpact(plane, hm, wind) {
  const agl = Math.max(8, aglOf(plane, hm));
  const fall = Math.sqrt(2 * agl / 30); // arcade gravity 30 m/s^2
  const v = plane.speed * KT;
  const wv = wind.vector();
  return {
    x: plane.x + Math.sin(plane.heading) * v * fall + wv.x * fall * 0.6,
    y: plane.y - Math.cos(plane.heading) * v * fall + wv.y * fall * 0.6,
    fall,
  };
}

export function createDrops(rng) {
  const particles = [];
  let active = null; // {kind, t}
  return {
    particles,
    get active() { return active; },
    release(plane, kind) {
      if (active || plane.dropCooldown > 0) return false;
      if (kind === 'water' && plane.water <= 0) return false;
      if (kind === 'retardant' && plane.retardant <= 0) return false;
      active = { kind, t: 0, dur: kind === 'water' ? 2.2 : 2.6, startWater: plane.water };
      if (kind === 'retardant') plane.retardant = 0;
      plane.dropCooldown = 1.4;
      return true;
    },
    step(dt, plane, hm, sim, wind) {
      // Spawn from the belly while the doors are open; the tank drains
      // across the release so the gauge falls as the curtain falls.
      if (active) {
        active.t += dt;
        if (active.kind === 'water') {
          plane.water = Math.max(0, active.startWater * (1 - active.t / active.dur));
        }
        const v = plane.speed * KT;
        const n = active.kind === 'water' ? 12 : 4;
        for (let i = 0; i < n; i++) {
          particles.push({
            x: plane.x + (rng() - 0.5) * 14, y: plane.y + (rng() - 0.5) * 14,
            h: plane.alt - 4,
            vx: Math.sin(plane.heading) * v, vy: -Math.cos(plane.heading) * v, vh: -2,
            kind: active.kind, life: 0,
          });
        }
        if (active.t >= active.dur) active = null;
      }
      const wv = wind.vector();
      let extinguished = 0;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        p.vh -= 30 * dt;
        p.x += (p.vx + wv.x * 0.55) * dt;
        p.y += (p.vy + wv.y * 0.55) * dt;
        p.h += p.vh * dt;
        const ground = heightAt(hm, p.x, p.y);
        if (p.h <= ground + 1) {
          if (p.kind === 'water') extinguished += sim.extinguishAt(p.x, p.y, 75);
          else sim.layRetardant(p.x, p.y, 58);
          particles.splice(i, 1);
        } else if (p.life > 6) particles.splice(i, 1);
      }
      return extinguished;
    },
    draw(ctx, cam) {
      for (const p of particles) {
        const s = cam.project(p.x, p.y, p.h);
        if (!s) continue;
        const r = Math.max(2.5, 10 * s.scale * 0.16);
        ctx.fillStyle = p.kind === 'water' ? 'rgba(210,238,255,0.85)' : 'rgba(244,120,150,0.85)';
        // Short streak above each droplet: the curtain reads as falling
        // water, not scattered dots.
        ctx.fillRect(s.x - r * 0.35, s.y - r * 3.2, r * 0.7, r * 3.2);
        ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
      }
    },
  };
}
