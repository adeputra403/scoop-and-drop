// The hangar: three water bombers with different trade-offs, unlocked by
// route-book stamps. The light scooper turns tight and sips fuel, the twin
// turboprop is the balanced workhorse, the heavy tanker carries the biggest
// load and flies like it.

export const AIRCRAFT = [
  { id: 'scooper', name: 'Scooper 415', reg: 'FIRE 17', span: 118, power: 9.6, maxSpeed: 196, tank: 0.8, unlockStamps: 0, note: 'Tight turns, quick scoop' },
  { id: 'twin', name: 'Twin Otter Fire', reg: 'FIRE 08', span: 132, power: 10.8, maxSpeed: 214, tank: 1.0, unlockStamps: 8, note: 'Balanced all-rounder' },
  { id: 'tanker', name: 'Heavy Tanker 10', reg: 'FIRE 01', span: 152, power: 11.6, maxSpeed: 228, tank: 1.35, unlockStamps: 20, note: 'Biggest drops, heavy hands' },
];

export function unlockedAircraft(stampCount) {
  return AIRCRAFT.filter((a) => stampCount >= a.unlockStamps);
}
