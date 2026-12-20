// Main loop and screen machine: TITLE (live demo flight) -> PLAY (the
// sortie) -> DEBRIEF -> ROUTE BOOK. Fixed 1/60 timestep; rendering reads
// simulation state only, so screenshot scenes staged by stepping the real
// rules are identical on every run. Verification hooks advanceTime and
// render_game_to_text expose the same state the screenshots show.

import { generateFires, fireById } from './fire-generator.js';
import { REGIONS } from './regions.js';
import { buildHeightmap, heightAt } from './heightmap.js';
import { createRandom, clamp } from './rng.js';
import { createWind } from './wind.js';
import { createFireSim } from './fire-sim.js';
import { createVillages, stepVillages, nearestVillage } from './villages.js';
import { createPlane, stepPlane, aglOf } from './flight-physics.js';
import { createControls } from './controls.js';
import { createCamera } from './camera-chase.js';
import { stepScoop } from './scoop.js';
import { createDrops, predictImpact } from './drop-ballistics.js';
import { createFirebreak } from './firebreak.js';
import { createAirstrip } from './airstrip.js';
import { computeWarnings, applySmokeDamage } from './warnings.js';
import { drawSky } from './sky-render.js';
import { drawTerrain } from './terrain-render.js';
import { drawTrees, drawVillage, drawAirstrip, drawSmoke } from './scenery.js';
import { drawLakeShine, drawScoopWake } from './water.js';
import { drawPlane, drawPlaneShadow } from './aircraft-sprites.js';
import { drawTapes } from './hud-tapes.js';
import { drawHeading, bearingTo } from './hud-heading.js';
import { drawMinimap } from './hud-minimap.js';
import { drawDials } from './hud-dials.js';
import { drawMissionCard } from './hud-mission-card.js';
import { drawObjectives } from './hud-objectives.js';
import { drawWorldLabels, drawPopups } from './hud-world-labels.js';
import { scoreMission } from './scoring.js';
import { evaluateBadges, BADGES } from './stamps-badges.js';
import { createLogbook } from './logbook.js';
import { AIRCRAFT } from './hangar.js';
import { drawRouteBook } from './screen-route-book.js';
import { drawDebrief } from './screen-debrief.js';
import { createAudio } from './audio.js';
import { stageShot } from './staging-poses.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const controls = createControls(canvas);
const audio = createAudio();

const game = {
  screen: 'title',
  fires: generateFires(),
  stamps: new Array(48).fill(null),
  selection: 17,
  aircraftIndex: 0,
  logbook: createLogbook(),
  stats: { badges: [], hectaresSaved: 0, bestLanding: 0, bestFirebreak: 0, lowSeconds: 0, stamps: [] },
  badges: new Set(),
  lastResult: null,
  mission: null, region: null, hm: null, sim: null, wind: null, villages: [],
  plane: null, drops: null, firebreak: null, airstrip: null,
  cam: createCamera(),
  selected: 'water', time: 0, missionTime: 0, popups: [], lastDrop: null,
  bestLanding: 0, warnings: { pullUp: false, stall: false, fuel: false, fire: false, agl: 999 },
  target: null, extinguishedPct: 0, firebreakPct: 0, rng: createRandom(17),
  wasLanded: false, ended: false, demoAngle: 0,
};

export function startMission(id) {
  const mission = fireById(game.fires, id);
  game.mission = mission;
  game.region = REGIONS[mission.region];
  game.rng = createRandom(mission.seed);
  game.hm = buildHeightmap(mission, game.region);
  game.sim = createFireSim(game.hm, mission, game.rng);
  game.wind = createWind(mission, game.rng);
  game.villages = createVillages(mission);
  game.plane = createPlane(AIRCRAFT[game.aircraftIndex], mission.start);
  game.drops = createDrops(game.rng);
  game.firebreak = createFirebreak(mission);
  game.airstrip = createAirstrip(mission);
  game.selected = 'water';
  game.missionTime = 0;
  game.popups = [];
  game.lastDrop = null;
  game.bestLanding = 0;
  game.ended = false;
  game.wasLanded = false;
  game.screen = 'play';
  refreshDerived();
}

function refreshDerived() {
  const stats = game.sim.stats();
  game.extinguishedPct = stats.extinguishedPct;
  game.firebreakPct = game.firebreak.coverage(game.sim);
  const near = game.sim.nearestBurning(game.plane.x, game.plane.y);
  game.target = near ? { ...near, bearing: bearingTo(game.plane.x, game.plane.y, near.x, near.y) } : null;
  game.warnings = computeWarnings(game.plane, game.hm, game.sim);
}

function endMission() {
  if (game.ended) return;
  game.ended = true;
  const result = scoreMission({
    mission: game.mission, sim: game.sim, villages: game.villages,
    plane: game.plane, time: game.missionTime, firebreakPct: game.firebreakPct, bestLanding: game.bestLanding,
  });
  result.crashed = game.plane.crashed;
  game.lastResult = result;
  if (result.won) game.stamps[game.mission.id - 1] = result.medal;
  game.logbook.record(result, game.missionTime);
  game.stats.hectaresSaved += result.hectaresSaved;
  game.stats.bestLanding = Math.max(game.stats.bestLanding, result.landing);
  game.stats.bestFirebreak = Math.max(game.stats.bestFirebreak, result.firebreakPct);
  game.stats.stamps = game.stamps;
  if (game.region.night && result.won) game.stats.nightWin = true;
  if (result.won && result.hull < 30) game.stats.smokeWin = true;
  if (result.villagesSaved >= 2) game.stats.twinSave = true;
  const before = new Set(game.badges);
  game.badges = evaluateBadges({ ...game.stats, badges: [...game.badges] });
  result.newBadges = BADGES.filter((b) => game.badges.has(b.id) && !before.has(b.id));
  game.screen = 'debrief';
  audio.stop();
}

export function stepGame(input) {
  if (game.screen === 'title') {
    // Demo flight: a gentle circuit over Fire 17's ground.
    if (!game.mission) startMission(17);
    game.demoAngle += STEP * 0.11;
    const demo = {
      roll: 0.34, pitch: Math.sin(game.demoAngle * 3) * 0.12, rudder: 0,
      throttleDelta: game.plane.speed < 150 ? 0.4 : -0.2,
      drop: false, scoopToggle: false, selectWater: false, selectRetardant: false,
      restart: false, confirm: input.confirm, back: false, up: false, down: false, left: false, right: false,
    };
    stepPlay(demo, true);
    if (input.confirm) startMission(game.selection);
    return;
  }
  if (game.screen === 'routes') {
    if (input.left) game.selection = clamp(game.selection - 1, 1, 48);
    if (input.right) game.selection = clamp(game.selection + 1, 1, 48);
    if (input.up) game.selection = clamp(game.selection - 6, 1, 48);
    if (input.down) game.selection = clamp(game.selection + 6, 1, 48);
    if (input.confirm) startMission(game.selection);
    return;
  }
  if (game.screen === 'debrief') {
    if (input.confirm) game.screen = 'routes';
    if (input.restart) startMission(game.mission.id);
    return;
  }
  stepPlay(input, false);
}

function stepPlay(input, demo) {
  const plane = game.plane;
  game.time += STEP;
  game.missionTime += STEP;
  if (!demo) {
    if (input.scoopToggle) plane.doorsOpen = !plane.doorsOpen;
    if (input.selectWater) game.selected = 'water';
    if (input.selectRetardant) game.selected = 'retardant';
    if (input.drop) {
      if (game.drops.release(plane, game.selected)) {
        game.logbook.drops++;
        audio.drop();
        const impact = predictImpact(plane, game.hm, game.wind);
        game.lastDrop = impact;
      }
    }
    if (input.restart) { startMission(game.mission.id); return; }
    if (input.back) { game.screen = 'routes'; audio.stop(); return; }
  }
  stepPlane(plane, input, game.hm, STEP);
  const scoop = stepScoop(plane, game.hm, STEP);
  if (scoop.canScoop && plane.water >= 99.5 && !plane._scoopCounted) { game.logbook.scoops++; plane._scoopCounted = true; }
  if (plane.water < 50) plane._scoopCounted = false;
  if (aglOf(plane, game.hm) < 30) game.stats.lowSeconds += STEP;
  const wasLanded = game.wasLanded;
  game.wasLanded = plane.landed;
  const grade = game.airstrip.checkLanding(plane, wasLanded);
  if (grade !== null) {
    game.bestLanding = Math.max(game.bestLanding, grade);
    if (plane.water < 5) game.stats.dryLanding = true;
    game.popups.push({ text: `LANDED ${grade} · RETARDANT LOADED`, kind: 'good', t: 0 });
  }
  game.drops.step(STEP, plane, game.hm, game.sim, game.wind);
  if (game.wind.step(STEP)) game.popups.push({ text: 'WIND SHIFT', kind: 'bad', t: 0 });
  game.sim.step(STEP, game.wind);
  stepVillages(game.villages, game.sim, game.wind, STEP, game.popups);
  refreshDerived();
  applySmokeDamage(plane, game.warnings, STEP);
  for (const p of game.popups) p.t += STEP;
  game.popups = game.popups.filter((p) => p.t < 3.4);
  if (game.warnings.pullUp || game.warnings.stall) audio.alarm();
  audio.update(plane, !demo);
  if (!demo && !game.ended) {
    const stats = game.sim.stats();
    const allBurned = game.villages.every((v) => v.burned);
    const fireOut = stats.burning === 0 && game.missionTime > 15;
    const lineHeld = game.mission.objective.kind === 'firebreak' && game.firebreakPct >= 90 && game.missionTime > 15;
    if (plane.crashed || allBurned || fireOut || lineHeld || game.missionTime > 900) endMission();
  }
}

function renderPlay() {
  const plane = game.plane;
  game.cam.update(plane);
  const fireBearing = game.target ? Math.atan2(game.target.x - plane.x, -(game.target.y - plane.y)) : null;
  drawSky(ctx, game.region, game.cam, game.time, fireBearing);
  drawTerrain(ctx, game.cam, game.hm, game.sim, game.region, game.time);
  drawLakeShine(ctx, game.cam, game.mission, game.region, game.time);
  game.firebreak.draw(ctx, game.cam, game.hm);
  drawAirstrip(ctx, game.cam, game.hm, game.mission.airstrip, game.region);
  drawTrees(ctx, game.cam, game.hm, game.region);
  for (const v of game.villages) drawVillage(ctx, game.cam, game.hm, v, game.region, game.time);
  drawSmoke(ctx, game.cam, game.hm, game.sim, game.wind, game.time, game.region);
  // Predicted impact marker.
  if (plane.water > 0 || plane.retardant > 0) {
    const impact = predictImpact(plane, game.hm, game.wind);
    const s = game.cam.project(impact.x, impact.y, heightAt(game.hm, impact.x, impact.y) + 2);
    if (s && s.fwd < 2000) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - 9, s.y); ctx.lineTo(s.x + 9, s.y);
      ctx.moveTo(s.x, s.y - 5); ctx.lineTo(s.x, s.y + 5);
      ctx.stroke();
    }
  }
  drawPlaneShadow(ctx, game.cam, plane, heightAt(game.hm, plane.x, plane.y));
  drawScoopWake(ctx, game.cam, plane, game.time);
  game.drops.draw(ctx, game.cam);
  drawPlane(ctx, plane, game.time, game.drops.active !== null);
  drawWorldLabels(ctx, game.cam, {
    mission: game.mission, hm: game.hm, villages: game.villages, plane,
    target: game.target, extinguishedPct: game.extinguishedPct,
    firebreakPct: game.firebreakPct, lastDrop: game.lastDrop, firebreak: game.firebreak, spot: game.sim.spot,
  });
  drawTapes(ctx, plane, game.hm);
  drawHeading(ctx, plane, game.target);
  drawMinimap(ctx, game.mission, game.hm, game.sim, plane, game.wind, game.villages, game.firebreak);
  drawDials(ctx, plane, game.warnings, game.time);
  drawMissionCard(ctx, game.mission, plane, game.villages, game.selected, game.extinguishedPct);
  // Live score from the debrief's own formula, so the hero number and
  // the end-of-sortie number are the same accounting.
  const liveScore = scoreMission({
    mission: game.mission, sim: game.sim, villages: game.villages,
    plane, time: game.missionTime, firebreakPct: game.firebreakPct, bestLanding: game.bestLanding,
  }).points;
  drawObjectives(ctx, {
    mission: game.mission, plane, villages: game.villages,
    extinguishedPct: game.extinguishedPct, firebreakPct: game.firebreakPct,
    bestLanding: game.bestLanding, lastDrop: game.lastDrop, score: liveScore, wind: game.wind,
  });
  drawPopups(ctx, game.popups);
  // Controls hint, one line, above the dial strip. It sits on a solid
  // backing pill: mid-drop the white water curtain falls exactly here,
  // and translucent text over it washed out.
  ctx.font = '700 20px Arial'; ctx.textAlign = 'center';
  const hint = 'MOUSE STEER · W/S THROTTLE · SHIFT SCOOP · SPACE DROP';
  const hintW = ctx.measureText(hint).width + 28;
  ctx.fillStyle = 'rgba(8,14,22,0.82)';
  ctx.beginPath(); ctx.roundRect(640 - hintW / 2, 382, hintW, 30, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(140,180,210,0.4)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(640 - hintW / 2, 382, hintW, 30, 7); ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(hint, 640, 404);
  ctx.textAlign = 'left';
}

function renderTitle() {
  renderPlay();
  ctx.fillStyle = 'rgba(6,10,16,0.55)';
  ctx.fillRect(0, 0, 1280, 480);
  ctx.textAlign = 'center';
  ctx.font = '700 54px Arial'; ctx.fillStyle = '#ffffff';
  ctx.fillText('SCOOP & DROP', 640, 168);
  ctx.font = '700 30px Arial'; ctx.fillStyle = '#ffd166';
  ctx.fillText('48 FIRES', 640, 208);
  ctx.font = '700 22px Arial'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('Scoop the lake. Drop on the fire. Hold the line before the village burns.', 640, 248);
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('ENTER — FLY FIRE 17', 640, 296);
  ctx.font = '700 20px Arial'; ctx.fillStyle = 'rgba(230,244,255,0.8)';
  ctx.fillText('MOUSE STEER · W/S THROTTLE · SHIFT SCOOP DOORS · SPACE DROP · 1/2 WATER/RETARDANT', 640, 330);
  ctx.fillText('ESC ROUTE BOOK · 48 FIRES · 6 REGIONS · 12 BADGES', 640, 358);
  ctx.textAlign = 'left';
}

function render() {
  if (game.screen === 'routes') {
    drawRouteBook(ctx, {
      fires: game.fires, stamps: game.stamps, selection: game.selection,
      logbook: game.logbook, badges: game.badges, lastResult: game.lastResult,
      aircraftIndex: game.aircraftIndex,
    });
    return;
  }
  if (!game.mission) startMission(17);
  if (game.screen === 'title') { renderTitle(); return; }
  renderPlay();
  if (game.screen === 'debrief') drawDebrief(ctx, game.lastResult, game.mission, game.lastResult.newBadges || []);
  const v = nearestVillage(game.villages);
  document.getElementById('status').textContent =
    `Fire ${game.mission.id} of 48, water ${Math.round(game.plane.water)} percent, fire extinguished ${game.extinguishedPct} percent` +
    (v ? `, ${v.name} ETA ${Math.round(v.eta)} seconds` : '');
}

// Verification hooks: deterministic stepping and a text mirror of the frame.
window.advanceTime = (ms) => {
  const steps = Math.round(ms / (STEP * 1000));
  for (let i = 0; i < steps; i++) stepGame(controls.poll());
  render();
};
window.render_game_to_text = () => JSON.stringify({
  screen: game.screen,
  fire: game.mission ? game.mission.id : null,
  water: game.plane ? Math.round(game.plane.water) : null,
  speed: game.plane ? Math.round(game.plane.speed) : null,
  altFt: game.plane ? Math.round(game.plane.alt * 3.28084) : null,
  extinguishedPct: game.extinguishedPct,
  firebreakPct: game.firebreakPct,
  villages: game.villages.map((v) => ({ name: v.name, eta: Math.round(v.eta), burned: v.burned })),
  windShiftIn: game.wind ? Math.round(game.wind.shiftIn) : null,
  warnings: game.warnings,
});

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game, { startMission, stepGame });
  render();
  if (params.get('trace')) document.getElementById('status').textContent = game._traceText || '';
} else {
  startMission(17);
  game.screen = 'title';
  let last = 0, acc = 0;
  const frame = (ts) => {
    if (last) acc += Math.min(0.12, (ts - last) / 1000);
    last = ts;
    while (acc >= STEP) { stepGame(controls.poll()); acc -= STEP; }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
