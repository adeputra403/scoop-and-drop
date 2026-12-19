// Arcade flight model: thrust against drag, lift that fades into a stall
// below ~70 kt, scoop drag with the doors open, and climb that improves as
// the tank empties. Fixed timestep only; the caller steps at 1/60.

import { clamp } from './rng.js';
import { heightAt } from './heightmap.js';

export const KT = 0.514444; // m/s per knot

export function createPlane(aircraft, start) {
  return {
    x: start.x, y: start.y, alt: start.alt, // metres MSL
    heading: start.heading, speed: start.speed, // knots
    pitch: 0, roll: 0, vspeed: 0, // m/s vertical
    throttle: 0.72, water: 0, retardant: 1, fuel: 100, hull: 100,
    doorsOpen: false, landed: false, crashed: false, scooping: false,
    aircraft, dropCooldown: 0,
  };
}

export function aglOf(plane, hm) { return plane.alt - heightAt(hm, plane.x, plane.y); }

export function stepPlane(plane, input, hm, dt) {
  const ac = plane.aircraft;
  if (plane.crashed) return;
  plane.throttle = clamp(plane.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  if (plane.fuel <= 0) plane.throttle = 0;
  plane.fuel = clamp(plane.fuel - dt * (0.06 + plane.throttle * 0.22), 0, 100);

  // Roll banks the turn; pitch trades speed for climb.
  const targetRoll = clamp(input.roll, -1, 1) * 0.85;
  plane.roll += (targetRoll - plane.roll) * Math.min(1, dt * 5);
  plane.heading += plane.roll * dt * 0.62 + input.rudder * dt * 0.3;
  const targetPitch = clamp(input.pitch, -1, 1) * 0.32;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, dt * 4);

  const load = plane.water / 100 * 0.5 + plane.retardant * 0.18;
  const thrust = plane.throttle * ac.power;
  const drag = 0.00042 * plane.speed * plane.speed * (1 + load * 0.35) + (plane.doorsOpen ? 2.6 : 0);
  const gravityTrade = -Math.sin(plane.pitch) * 9.2;
  plane.speed = clamp(plane.speed + (thrust - drag + gravityTrade) * dt, 0, ac.maxSpeed);

  const stalled = plane.speed < 70 && !plane.landed;
  const liftFactor = clamp((plane.speed - 52) / 60, 0, 1);
  let climb = Math.sin(plane.pitch) * plane.speed * KT * 1.15 * liftFactor;
  climb -= (1 - liftFactor) * 7.5; // sink when slow
  climb -= load * 1.1;
  if (stalled) climb -= 5.5;
  plane.vspeed = climb;
  plane.alt += climb * dt;

  const v = plane.speed * KT;
  plane.x += Math.sin(plane.heading) * v * dt;
  plane.y -= Math.cos(plane.heading) * v * dt;
  plane.x = clamp(plane.x, 60, 4036);
  plane.y = clamp(plane.y, 60, 4036);
  plane.dropCooldown = Math.max(0, plane.dropCooldown - dt);

  const agl = aglOf(plane, hm);
  if (agl <= 1.5) {
    if (plane.landed) { plane.alt = heightAt(hm, plane.x, plane.y) + 1.5; plane.vspeed = 0; }
    else if (plane.speed < 96 && plane.vspeed > -6) { plane.landed = true; plane.alt = heightAt(hm, plane.x, plane.y) + 1.5; }
    else { plane.crashed = true; plane.hull = 0; }
  }
  if (plane.landed && plane.throttle > 0.62 && plane.speed > 84) plane.landed = false;
  // Rolling resistance: brakes and drag stop a throttled-back bomber, but
  // full throttle must still win the takeoff roll.
  if (plane.landed) plane.speed = Math.max(0, plane.speed - dt * (plane.throttle > 0.5 ? 2.5 : 14));
}

export function isStalled(plane) { return plane.speed < 70 && !plane.landed; }
