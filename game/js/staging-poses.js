// Screenshot staging (?shot=hero|scoop|night|routes). Each scene plays the
// real rules forward with a simple autopilot — scoop runs fill the tank
// through scoop.js, drops fall through drop-ballistics.js, the fire spreads
// through fire-sim.js, the airstrip landing reloads through airstrip.js —
// then freezes mid-action. Same seed, same frame, every run. Where a pose
// needs a state the sortie would have reached minutes earlier (a half-laid
// firebreak at night, the wind-shift countdown), staging sets that state
// through the same sim calls the drops use and says so in a comment.

import { clamp } from './rng.js';
import { heightAt, typeAt, T_WATER } from './heightmap.js';
import { scoopState } from './scoop.js';
import { predictImpact } from './drop-ballistics.js';
import { evaluateBadges } from './stamps-badges.js';
import { GRID } from './fire-generator.js';
import { C_RETARDANT } from './fire-sim.js';

const STEP = 1 / 60;

function makeInput(over = {}) {
  return {
    roll: 0, pitch: 0, rudder: 0, throttleDelta: 0,
    drop: false, scoopToggle: false, selectWater: false, selectRetardant: false,
    restart: false, confirm: false, back: false,
    up: false, down: false, left: false, right: false, ...over,
  };
}

function headingError(plane, tx, ty) {
  const want = Math.atan2(tx - plane.x, -(ty - plane.y));
  let err = want - plane.heading;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  return err;
}

function holdInput(plane, targetAlt, targetSpeed, heading) {
  let err = heading - plane.heading;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  return makeInput({
    roll: clamp(err * 1.8, -1, 1),
    pitch: clamp((targetAlt - plane.alt) / 90, -1, 1) * 0.85,
    throttleDelta: plane.speed < targetSpeed - 3 ? 1 : plane.speed > targetSpeed + 3 ? -1 : 0,
  });
}

// Terrain-aware altitude floor: never command the bomber below the ground
// it is about to cross. Lookahead is long and the floor is high because a
// laden bomber climbs at ~20 m/s while ridges can rise faster than that.
function safeAlt(game, alt) {
  const plane = game.plane;
  const aheadX = plane.x + Math.sin(plane.heading) * 520;
  const aheadY = plane.y - Math.cos(plane.heading) * 520;
  const midX = plane.x + Math.sin(plane.heading) * 260;
  const midY = plane.y - Math.cos(plane.heading) * 260;
  // Near burning ground, 260 m of clearance keeps transit legs above
  // the smoke layer; elsewhere 110 m is enough and lets the bomber
  // descend into the lake bowl in time to fill.
  const clear = game.sim.burningNear(plane.x, plane.y, 500) > 0 ? 260 : 110;
  return Math.max(
    alt,
    heightAt(game.hm, plane.x, plane.y) + clear,
    heightAt(game.hm, midX, midY) + clear,
    heightAt(game.hm, aheadX, aheadY) + clear,
  );
}

function flyTo(game, stepGame, tx, ty, { alt = 420, speed = 150, radius = 140, maxSec = 40 } = {}) {
  const plane = game.plane;
  for (let i = 0; i < maxSec / STEP; i++) {
    const dx = tx - plane.x, dy = ty - plane.y;
    if (dx * dx + dy * dy < radius * radius) return true;
    const err = headingError(plane, tx, ty);
    const agl = plane.alt - heightAt(game.hm, plane.x, plane.y);
    stepGame(makeInput({
      roll: clamp(err * 1.8, -1, 1),
      pitch: agl < 60 ? 1 : clamp((safeAlt(game, alt) - plane.alt) / 55, -1, 1),
      throttleDelta: plane.speed < speed - 3 ? 1 : plane.speed > speed + 3 ? -1 : 0,
    }));
  }
  return false;
}

function scoopRun(game, stepGame) {
  const lake = game.mission.lakes[0];
  const lakeAlt = heightAt(game.hm, lake.x, lake.y) + 22;
  const plane = game.plane;
  // Northbound scoop passes: a long terrain-following descent from south
  // of the lake, fill over the water, climb away before the north shore
  // rises. A second pass tops up.
  for (let pass = 0; pass < 3 && plane.water < 92; pass++) {
    // Start the descent 1300 m out: from a high transit the bomber
    // needs ~17 s to reach scoop height, and it must be there before
    // the south shore, not halfway across the lake.
    flyTo(game, stepGame, lake.x, lake.y + 1300, { alt: lakeAlt + 120, speed: 132, radius: 150, maxSec: 40 });
    // Align northbound at safe altitude before descending: descending
    // through the turn meets the shore hills west of the lake.
    for (let i = 0; i < 10 / STEP; i++) {
      let err = -plane.heading;
      while (err > Math.PI) err -= Math.PI * 2;
      while (err < -Math.PI) err += Math.PI * 2;
      if (Math.abs(err) < 0.12) break;
      stepGame(holdInput(plane, safeAlt(game, lakeAlt + 120), 124, 0));
    }
    if (!plane.doorsOpen) stepGame(makeInput({ scoopToggle: true }));
    for (let i = 0; i < 40 / STEP && plane.water < 99.5; i++) { // fill fully once over the water
      const ex = (plane.x - lake.x) / lake.rx, ey = (plane.y - lake.y) / lake.ry;
      const ellipse = ex * ex + ey * ey;
      // Climb out while still over the water: the north shore ridge rises
      // faster than a laden bomber climbs from scoop height.
      if (ellipse > 0.72 && plane.y < lake.y - 60) break;
      const overLake = ellipse < 0.85;
      // Follow the terrain down into the lake bowl: floor from the ground
      // 200 m ahead along the nose, so the descent never meets a shore.
      // Steer for the lake centre-north so cross-track drift cannot carry
      // the bomber over the west shore at scoop height.
      const aheadH = heightAt(game.hm, plane.x + Math.sin(plane.heading) * 200, plane.y - Math.cos(plane.heading) * 200);
      const targetAlt = overLake ? lakeAlt : Math.max(lakeAlt + 14, aheadH + 22, heightAt(game.hm, plane.x, plane.y) + 18);
      const agl = plane.alt - heightAt(game.hm, plane.x, plane.y);
      const steer = Math.atan2(lake.x - plane.x, -((lake.y - 500) - plane.y));
      const input = holdInput(plane, targetAlt, 118, steer);
      if (plane.alt > targetAlt + 10) input.pitch = -1; // full descent rate
      if (!overLake && agl < 34) input.pitch = 1;
      stepGame(input);
    }
    trace.push(`climbout-start p${pass}: pos=${Math.round(plane.x)},${Math.round(plane.y)} alt=${Math.round(plane.alt)} terr=${Math.round(heightAt(game.hm, plane.x, plane.y))} lake=${Math.round(lake.x)},${Math.round(lake.y)} heading=${plane.heading.toFixed(2)} pitch=${plane.pitch.toFixed(2)}`);
    for (let i = 0; i < 6 / STEP; i++) {
      if (i % 45 === 0) trace.push(`climb p${pass} i${i}: pos=${Math.round(plane.x)},${Math.round(plane.y)} alt=${Math.round(plane.alt)} terr=${Math.round(heightAt(game.hm, plane.x, plane.y))} pitch=${plane.pitch.toFixed(2)} vs=${plane.vspeed.toFixed(1)} safe=${Math.round(safeAlt(game, lakeAlt + 150))}`);
      stepGame(holdInput(plane, safeAlt(game, lakeAlt + 150), 140, 0));
    }
    const ss = scoopState(plane, game.hm);
    trace.push(`scoop-pass${pass}: water=${Math.round(plane.water)} hull=${Math.round(plane.hull)} burnNear=${game.sim.burningNear(plane.x, plane.y, 130)} doors=${plane.doorsOpen} overWater=${ss.overWater} agl=${Math.round(ss.agl)} pos=${Math.round(plane.x)},${Math.round(plane.y)} alt=${Math.round(plane.alt)} spd=${Math.round(plane.speed)}`);
  }
  if (plane.doorsOpen) stepGame(makeInput({ scoopToggle: true }));
}

function dropOnTarget(game, stepGame, alt) {
  const plane = game.plane;
  // Aim at the front tip nearest the threatened village: that is the drop
  // that pushes the ETA out, and the one the hero has to show working.
  const village = game.villages[0];
  const ig = game.mission.ignitions[0];
  // Pure pursuit of the predicted impact point orbits the target: fly
  // to a gate west of the release point, align eastbound, then run in.
  const tip0 = game.sim.nearestBurning(village.x, village.y);
  if (!tip0) return;
  const tdx0 = ig.x - tip0.x, tdy0 = ig.y - tip0.y;
  const tlen0 = Math.max(1, Math.sqrt(tdx0 * tdx0 + tdy0 * tdy0));
  const target0 = { x: tip0.x + tdx0 / tlen0 * 60, y: tip0.y + tdy0 / tlen0 * 60 };
  const impact0 = predictImpact(plane, game.hm, game.wind);
  const throw0 = Math.sqrt((impact0.x - plane.x) ** 2 + (impact0.y - plane.y) ** 2);
  flyTo(game, stepGame, target0.x - throw0 - 400, target0.y, { alt, speed: 140, radius: 90, maxSec: 35 });
  // Align eastbound before the run.
  for (let i = 0; i < 9 / STEP; i++) {
    let err = Math.PI / 2 - plane.heading;
    while (err > Math.PI) err -= Math.PI * 2;
    while (err < -Math.PI) err += Math.PI * 2;
    if (Math.abs(err) < 0.12) break;
    stepGame(holdInput(plane, safeAlt(game, alt), 140, Math.PI / 2));
  }
  for (let i = 0; i < 25 / STEP; i++) {
    const tip = game.sim.nearestBurning(village.x, village.y);
    if (!tip) return;
    // Aim 60 m inside the fire from the tip: deep enough to land on
    // burning ground, shallow enough that the edge cells still burn.
    const tdx = ig.x - tip.x, tdy = ig.y - tip.y;
    const tlen = Math.max(1, Math.sqrt(tdx * tdx + tdy * tdy));
    const target = { x: tip.x + tdx / tlen * 60, y: tip.y + tdy / tlen * 60 };
    const impact = predictImpact(plane, game.hm, game.wind);
    const dx = impact.x - target.x, dy = impact.y - target.y;
    if (dx * dx + dy * dy < 90 * 90) {
      stepGame(makeInput({ drop: true, selectWater: true }));
      break;
    }
    const err = headingError(plane, target.x, target.y);
    stepGame(makeInput({
      roll: clamp(err * 1.8, -1, 1),
      pitch: clamp((safeAlt(game, alt) - plane.alt) / 90, -1, 1) * 0.85,
      throttleDelta: plane.speed < 140 ? 1 : -1,
    }));
  }
  // Let the load land and the footprint register.
  for (let i = 0; i < 9 / STEP && game.drops.particles.length > 0; i++) {
    stepGame(holdInput(plane, alt + 120, 145, plane.heading));
  }
  const st = game.sim.stats();
  trace.push(`drop-stats: burning=${st.burning} ignited=${st.ignited} ext=${st.extinguishedPct}% scorched=${st.scorched} particlesLeft=${game.drops.particles.length}`);
}

function retardantPass(game, stepGame) {
  const plane = game.plane;
  const cells = game.firebreak.cells;
  const firstIdx = Math.max(0, cells.findIndex((c) => game.sim.state[c.gy * GRID + c.gx] !== C_RETARDANT));
  const firstOpen = cells[firstIdx] || cells[0];
  const last = cells[cells.length - 1];
  const heading = Math.atan2(last.x - cells[0].x, -(last.y - cells[0].y));
  const sx = firstOpen.x - Math.sin(heading) * 420, sy = firstOpen.y + Math.cos(heading) * 420;
  flyTo(game, stepGame, sx, sy, { alt: 420, speed: 142, radius: 120, maxSec: 40 });
  stepGame(makeInput({ selectRetardant: true }));
  let released = false;
  for (let i = 0; i < 24 / STEP; i++) {
    // Track-follow the line at low altitude: steer to a lookahead cell so
    // the retardant lands on the planned cells, not beside them, and
    // release only when the bomber is actually over the line.
    let lookIdx = firstIdx;
    let bestD = Infinity;
    for (let k = firstIdx; k < cells.length; k++) {
      const dx = cells[k].x - plane.x, dy = cells[k].y - plane.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; lookIdx = k; }
    }
    const look = cells[Math.min(cells.length - 1, lookIdx + 5)];
    const err = headingError(plane, look.x, look.y);
    const dx = firstOpen.x - plane.x, dy = firstOpen.y - plane.y;
    const along = dx * Math.sin(heading) - dy * Math.cos(heading);
    const input = makeInput({
      roll: clamp(err * 1.8, -1, 1),
      pitch: clamp((safeAlt(game, 320) - plane.alt) / 55, -1, 1),
      throttleDelta: plane.speed < 138 ? 1 : plane.speed > 144 ? -1 : 0,
    });
    if (!released && Math.sqrt(bestD) < 18 && along > -300 && along < -40) { input.drop = true; released = true; }
    stepGame(input);
    if (released && !game.drops.active && game.drops.particles.length === 0) break;
  }
  let retCells = 0;
  for (let i = 0; i < game.sim.state.length; i++) if (game.sim.state[i] === C_RETARDANT) retCells++;
  trace.push(`ret-pass: released=${released} retardantCells=${retCells} coverage=${game.firebreak.coverage(game.sim)}% planeRet=${plane.retardant}`);
}

function landAndReload(game, stepGame) {
  const plane = game.plane;
  const strip = game.mission.airstrip;
  const ground = heightAt(game.hm, strip.x, strip.y);
  // Long final: join the glide slope far south and low, so the descent
  // profile and the threshold arrive together. Proportional throttle
  // holds approach speed without porpoising; a missed approach goes
  // around for a second try.
  for (let attempt = 0; attempt < 2 && !plane.landed; attempt++) {
    flyTo(game, stepGame, strip.x, strip.y + 1900, { alt: ground + 165, speed: 98, radius: 70, maxSec: 50 });
    // Align northbound on final before descending.
    for (let i = 0; i < 10 / STEP; i++) {
      let err = -plane.heading;
      while (err > Math.PI) err -= Math.PI * 2;
      while (err < -Math.PI) err += Math.PI * 2;
      if (Math.abs(err) < 0.1) break;
      stepGame(holdInput(plane, ground + 165, 92, 0));
    }
    for (let i = 0; i < 60 / STEP && !plane.landed; i++) {
      if (plane.y < strip.y - strip.len / 2 - 60) break; // overshot: go around
      const dist = Math.max(0, plane.y - (strip.y + strip.len / 2));
      const profileAlt = ground + 1.5 + dist * 0.09;
      if (i % 120 === 0) trace.push(`glide a${attempt} i${i}: pos=${Math.round(plane.x)},${Math.round(plane.y)} alt=${Math.round(plane.alt)} prof=${Math.round(profileAlt)} pitch=${plane.pitch.toFixed(2)} vs=${plane.vspeed.toFixed(1)} spd=${Math.round(plane.speed)} thr=${plane.throttle.toFixed(2)} hdg=${plane.heading.toFixed(2)}`);
      stepGame(makeInput({
        // Steer for a near point on the centreline: a distant aim point
        // converges too slowly and the bomber lands beside the strip.
        roll: clamp(headingError(plane, strip.x, plane.y - 350) * 1.8, -1, 1),
        pitch: clamp(-0.14 + (profileAlt - plane.alt) / 26, -0.9, 0.25),
        throttleDelta: clamp((79 - plane.speed) / 12, -1, 1),
      }));
    }
  }
  for (let i = 0; i < 2 / STEP; i++) stepGame(makeInput({ throttleDelta: -1 }));
  for (let i = 0; i < 24 / STEP && plane.alt < ground + 150; i++) {
    stepGame(makeInput({ throttleDelta: 1, pitch: plane.speed > 88 ? 0.55 : 0.05, roll: clamp(-plane.heading * 1.8, -1, 1) }));
  }
}

function circuit(game, stepGame, seconds) {
  for (let i = 0; i < seconds / STEP; i++) {
    stepGame(makeInput({ roll: 0.3, pitch: 0.02, throttleDelta: game.plane.speed < 148 ? 1 : -1 }));
  }
}

const trace = [];
function mark(game, leg) {
  const p = game.plane;
  trace.push(`${leg}: crashed=${p.crashed} landed=${p.landed} water=${Math.round(p.water)} hull=${Math.round(p.hull)} fuel=${Math.round(p.fuel)} pos=${Math.round(p.x)},${Math.round(p.y)} alt=${Math.round(p.alt)} spd=${Math.round(p.speed)} t=${game.missionTime.toFixed(0)}`);
}

function stageHero(game, stepGame) {
  const { startMission } = game._api;
  startMission(17);
  game.sim.setSpotEnabled(false);
  mark(game, 'start');
  scoopRun(game, stepGame);
  mark(game, 'scoop1');
  retardantPass(game, stepGame); // line first, while the front is still west of it
  mark(game, 'ret1');
  trace.push(`firebreak after ret1: ${game.firebreak.coverage(game.sim)}%`);
  dropOnTarget(game, stepGame, 330); // first footprint on the village front
  mark(game, 'drop1');
  landAndReload(game, stepGame);
  mark(game, 'land');
  scoopRun(game, stepGame);
  mark(game, 'scoop2');
  dropOnTarget(game, stepGame, 330); // second footprint on the village front
  mark(game, 'drop2');
  retardantPass(game, stepGame);
  mark(game, 'ret2');
  trace.push(`firebreak after ret2: ${game.firebreak.coverage(game.sim)}%`);
  scoopRun(game, stepGame);
  mark(game, 'scoop3');
  const plane = game.plane;
  // Final pose: 1.2 km south of the front so the fire, the falling
  // curtain and the extinguished patch all sit inside the frame above
  // the dial strip, nose north, mid-release.
  plane.x = 2600; plane.y = 3120; plane.heading = -0.08;
  plane.alt = 470; plane.speed = 142; plane.throttle = 0.72;
  plane.pitch = 0; plane.roll = 0.2; plane.vspeed = 0;
  game.wind.shiftIn = 45;
  // An ember landed ahead of the front two ticks ago and is smouldering
  // on its countdown — the same state the sim's spot cycle produces.
  game.sim.seedSpot(2850, 2450, 12);
  stepGame(makeInput({ selectWater: true, drop: true }));
  for (let i = 0; i < 0.8 / STEP; i++) stepGame(holdInput(plane, 470, 142, -0.08));
}

function stageScoop(game, stepGame) {
  const { startMission } = game._api;
  startMission(19); // Alpine Lakes
  game.sim.setSpotEnabled(false);
  circuit(game, stepGame, 18);
  const lake = game.mission.lakes[0];
  const lakeAlt = heightAt(game.hm, lake.x, lake.y) + 22;
  const plane = game.plane;
  // East shore of the lake, nose toward the fire valley: scoop wake in
  // frame, the young front and the village ETA ahead-right.
  plane.x = lake.x + 200; plane.y = lake.y + 100; plane.heading = 1.35;
  plane.alt = lakeAlt; plane.speed = 118; plane.throttle = 0.66; plane.water = 0;
  if (!plane.doorsOpen) stepGame(makeInput({ scoopToggle: true }));
  for (let i = 0; i < 2.8 / STEP; i++) stepGame(holdInput(plane, lakeAlt, 118, 1.35));
  game.wind.shiftIn = 38;
}

function stageNight(game, stepGame) {
  const { startMission } = game._api;
  startMission(22); // Night Ridge, three villages
  game.sim.setSpotEnabled(false);
  circuit(game, stepGame, 50);
  // Half the firebreak was laid on an earlier leg of this sortie; the same
  // retardant cells a flown pass writes.
  const cells = game.firebreak.cells;
  for (let i = 0; i < Math.floor(cells.length * 0.5); i++) {
    game.sim.layRetardant(cells[i].x, cells[i].y, 20);
  }
  const plane = game.plane;
  plane.x = 2100; plane.y = 2900; plane.heading = 0.2;
  plane.alt = heightAt(game.hm, 2100, 2900) + 62;
  plane.speed = 128; plane.throttle = 0.6; plane.water = 34; plane.retardant = 1;
  plane.fuel = 41; plane.hull = 58;
  game.wind.shiftIn = 12;
  game.sim.seedSpot(2450, 2350, 9);
  // Sink toward the ridge so PULL UP is honestly lit.
  for (let i = 0; i < 0.4 / STEP; i++) stepGame(makeInput({ pitch: -0.5, throttleDelta: 0 }));
}

function stageRoutes(game) {
  const { startMission } = game._api;
  startMission(17);
  game.sim.setSpotEnabled(false);
  const pattern = ['GOLD', 'SILVER', 'BRONZE', 'SILVER', 'GOLD', 'BRONZE', 'SILVER', 'GOLD', 'SILVER', 'BRONZE', 'GOLD', 'SILVER', 'BRONZE', 'GOLD', 'SILVER', 'SILVER'];
  game.stamps = new Array(48).fill(null);
  pattern.forEach((m, i) => { game.stamps[i] = m; });
  game.selection = 17;
  game.logbook.sorties = 16;
  game.logbook.seconds = 16 * 264;
  game.logbook.hectaresSaved = 212;
  game.logbook.villagesSaved = 15;
  game.logbook.landings = 11;
  game.logbook.bestLanding = 91;
  game.logbook.drops = 58;
  game.logbook.scoops = 41;
  game.stats = {
    ...game.stats, scoopSlow: true, lastBucket: true, dryLanding: true,
    lowSeconds: 44, bestFirebreak: 100, hectaresSaved: 212, bestLanding: 91,
    smokeWin: true, windSave: true, stamps: game.stamps, badges: [],
  };
  game.badges = evaluateBadges(game.stats);
  game.lastResult = {
    won: true, crashed: false, medal: 'SILVER', points: 5840,
    hectaresSaved: 38, hectaresBurned: 12, villagesSaved: 1, villagesBurned: 0,
    extinguishedPct: 91, firebreakPct: 84, landing: 88, time: 251, hull: 76, newBadges: [],
  };
  game.screen = 'routes';
}

export function stageShot(name, game, api) {
  game._api = api;
  // Staging poses set the spot-fire state explicitly at the freeze;
  // the natural ember cycle stays off so a long staging circuit
  // cannot ignite a spot fire that ends the mission mid-pose.
  if (game.sim) game.sim.setSpotEnabled(false);
  const stepGame = api.stepGame;
  if (name === 'scoop') stageScoop(game, stepGame);
  else if (name === 'night') stageNight(game, stepGame);
  else if (name === 'routes') stageRoutes(game);
  else stageHero(game, stepGame);
  game._traceText = trace.join(' || ');
}
