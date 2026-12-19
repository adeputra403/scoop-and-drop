// Meta-progression: a bronze/silver/gold stamp per fire on the route book
// and 12 named badges for the flying feats the brief calls for. Badges are
// evaluated from lifetime stats, so the route book fills in as the
// campaign runs.

export const BADGES = [
  { id: 'low-slow', name: 'Low & Slow', hint: 'Scoop at 90 kt or less' },
  { id: 'last-bucket', name: 'Last Bucket', hint: 'Save a village under 0:30 ETA' },
  { id: 'dry-landing', name: 'Dry Landing', hint: 'Land with an empty tank' },
  { id: 'ridge-runner', name: 'Ridge Runner', hint: 'Fly 30 s under 100 ft AGL' },
  { id: 'line-holder', name: 'Line Holder', hint: 'Firebreak 100%' },
  { id: 'night-owl', name: 'Night Owl', hint: 'Win a Night Ridge fire' },
  { id: 'century', name: 'Century', hint: '100 hectares saved' },
  { id: 'greased', name: 'Greased It', hint: 'Landing grade 95+' },
  { id: 'smoke-eater', name: 'Smoke Eater', hint: 'Win with hull under 30%' },
  { id: 'wind-reader', name: 'Wind Reader', hint: 'Save a village after a wind shift' },
  { id: 'twin-towns', name: 'Twin Towns', hint: 'Save 2 villages in one fire' },
  { id: 'campaign', name: 'Campaign', hint: 'Stamp 24 fires' },
];

export function evaluateBadges(stats) {
  const earned = new Set(stats.badges || []);
  if (stats.scoopSlow) earned.add('low-slow');
  if (stats.lastBucket) earned.add('last-bucket');
  if (stats.dryLanding) earned.add('dry-landing');
  if (stats.lowSeconds >= 30) earned.add('ridge-runner');
  if (stats.bestFirebreak >= 100) earned.add('line-holder');
  if (stats.nightWin) earned.add('night-owl');
  if (stats.hectaresSaved >= 100) earned.add('century');
  if (stats.bestLanding >= 95) earned.add('greased');
  if (stats.smokeWin) earned.add('smoke-eater');
  if (stats.windSave) earned.add('wind-reader');
  if (stats.twinSave) earned.add('twin-towns');
  if ((stats.stamps || []).filter(Boolean).length >= 24) earned.add('campaign');
  return earned;
}

export function stampColor(medal) {
  return medal === 'GOLD' ? '#ffd166' : medal === 'SILVER' ? '#cfd8e2' : medal === 'BRONZE' ? '#d08a4e' : null;
}
