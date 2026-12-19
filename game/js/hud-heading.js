// Heading strip across the top centre: compass ticks scrolling with the
// bomber's nose, cardinal letters, and a bug marking the bearing to the
// current drop target so steering to the fire is always one glance.

export function bearingTo(x0, y0, x1, y1) {
  const deg = Math.atan2(x1 - x0, -(y1 - y0)) * 180 / Math.PI;
  return ((deg % 360) + 360) % 360;
}

export function drawHeading(ctx, plane, target) {
  const x0 = 420, w = 440, y = 0, h = 30;
  ctx.fillStyle = 'rgba(8,14,22,0.82)';
  ctx.fillRect(x0, y, w, h);
  ctx.strokeStyle = 'rgba(140,180,210,0.35)';
  ctx.strokeRect(x0 + 0.5, y + 0.5, w - 1, h - 1);
  const headingDeg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  const cardinals = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = Math.round((headingDeg + d) / 15) * 15;
    const norm = ((deg % 360) + 360) % 360;
    const x = 640 + (deg - headingDeg) * 3.4;
    if (x < x0 + 8 || x > x0 + w - 8) continue;
    ctx.strokeStyle = 'rgba(200,230,255,0.75)';
    ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, 28); ctx.stroke();
    ctx.fillStyle = '#eaf6ff'; ctx.font = '700 20px Arial';
    if (cardinals[norm]) ctx.fillText(cardinals[norm], x, 18);
    else if (norm % 30 === 0) ctx.fillText(String(norm / 10), x, 18);
  }
  // Centre caret = current heading.
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(640, 30); ctx.lineTo(633, 20); ctx.lineTo(647, 20); ctx.closePath(); ctx.fill();
  // Target bug.
  if (target) {
    let rel = target.bearing - headingDeg;
    while (rel > 180) rel -= 360;
    while (rel < -180) rel += 360;
    const bx = 640 + rel * 3.4;
    if (bx > x0 + 10 && bx < x0 + w - 10) {
      ctx.fillStyle = '#ff5040';
      ctx.beginPath(); ctx.moveTo(bx, 4); ctx.lineTo(bx - 6, 14); ctx.lineTo(bx + 6, 14); ctx.closePath(); ctx.fill();
    }
    ctx.font = '700 20px Arial';
    ctx.fillStyle = 'rgba(8,14,22,0.78)';
    ctx.fillRect(x0, 32, 118, 24);
    ctx.fillRect(x0 + w - 118, 32, 118, 24);
    ctx.fillStyle = '#ffd9d2'; ctx.textAlign = 'right';
    ctx.fillText(`DROP ${String(Math.round(target.bearing)).padStart(3, '0')}°`, x0 + w - 8, 52);
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffe9b0';
    ctx.fillText(`HDG ${String(Math.round(headingDeg)).padStart(3, '0')}°`, x0 + 8, 52);
  }
}
