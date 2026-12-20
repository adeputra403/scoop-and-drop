// Debrief screen after a sortie: verdict first (village saved, fire held,
// village lost, bomber down), then the medal and the numbers behind it, so
// the player learns what the score was made of.

export function drawDebrief(ctx, result, mission, newBadges) {
  ctx.fillStyle = 'rgba(6,10,16,0.72)';
  ctx.fillRect(0, 0, 1280, 480);
  const x = 340, y = 52, w = 600, h = 376;
  ctx.fillStyle = 'rgba(10,18,28,0.96)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.5)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const verdict = result.crashed ? 'BOMBER DOWN' : result.won ? (mission.objective.kind === 'firebreak' ? 'FIRE HELD AT THE LINE' : 'VILLAGE SAVED') : 'VILLAGE LOST';
  ctx.textAlign = 'center';
  ctx.font = '700 34px Arial';
  ctx.fillStyle = result.won ? '#7ce38b' : '#ff7a5c';
  ctx.fillText(verdict, 640, y + 52);
  ctx.font = '700 20px Arial'; ctx.fillStyle = '#9fd8ff';
  ctx.fillText(`${mission.name.toUpperCase()} · FIRE ${mission.id}/48`, 640, y + 82);
  ctx.font = '700 30px Arial';
  ctx.fillStyle = result.medal === 'GOLD' ? '#ffd166' : result.medal === 'SILVER' ? '#cfd8e2' : result.medal === 'BRONZE' ? '#d08a4e' : '#8aa4b8';
  ctx.fillText(result.medal === '—' ? 'NO MEDAL' : `${result.medal} MEDAL`, 640, y + 124);
  ctx.font = '700 26px Arial'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`${result.points.toLocaleString('en-US')} PTS · PAR ${mission.par.toLocaleString('en-US')}`, 640, y + 158);
  const rows = [
    [`HECTARES SAVED`, `${result.hectaresSaved}`],
    [`HECTARES BURNED`, `${result.hectaresBurned}`],
    [`VILLAGES STANDING`, `${result.villagesSaved}`],
    [`FIRE EXTINGUISHED`, `${result.extinguishedPct}%`],
    [`FIREBREAK`, `${result.firebreakPct}%`],
    [`BEST LANDING`, `${result.landing}`],
    [`HULL REMAINING`, `${result.hull}%`],
  ];
  ctx.font = '700 20px Arial';
  rows.forEach(([label, value], i) => {
    const ry = y + 186 + i * 21;
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fd8ff';
    ctx.fillText(label, x + 60, ry);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff';
    ctx.fillText(value, x + w - 60, ry);
  });
  if (newBadges && newBadges.length) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166';
    ctx.fillText(`BADGE: ${newBadges.map((b) => b.name.toUpperCase()).join(' · ')}`, 640, y + h - 40);
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#8aa4b8';
  ctx.fillText('ENTER ROUTE BOOK · R FLY AGAIN', 640, y + h - 16);
  ctx.textAlign = 'left';
}
