// Mission scoring: hectares kept green, villages standing, time to spare,
// landing quality and hull preserved. The medal compares against the
// fire's par, and the objective decides what "won" means — a firebreak
// mission can be won with flames still burning beyond the line.

export function scoreMission(state) {
  const { mission, sim, villages, plane, time, firebreakPct, bestLanding } = state;
  const stats = sim.stats();
  const saved = villages.filter((v) => !v.burned).length;
  const burned = villages.filter((v) => v.burned).length;
  let won = false;
  if (mission.objective.kind === 'firebreak') won = firebreakPct >= 80 && burned === 0;
  else won = burned === 0 && (stats.burning === 0 || stats.extinguishedPct >= 85);
  if (plane.crashed) won = false;
  const points = Math.round(
    stats.hectaresSaved * 14 +
    saved * 1400 -
    burned * 2200 -
    stats.hectaresBurned * 6 +
    (bestLanding || 0) * 6 +
    plane.hull * 4 +
    Math.max(0, 600 - time) * 1.2 +
    (won ? 900 : 0),
  );
  const ratio = points / mission.par;
  const medal = !won ? '—' : ratio >= 1.15 ? 'GOLD' : ratio >= 0.85 ? 'SILVER' : 'BRONZE';
  return {
    won, points: Math.max(0, points), medal,
    hectaresSaved: stats.hectaresSaved, hectaresBurned: stats.hectaresBurned,
    villagesSaved: saved, villagesBurned: burned,
    extinguishedPct: stats.extinguishedPct, firebreakPct,
    landing: bestLanding || 0, time: Math.round(time), hull: Math.round(plane.hull),
  };
}
