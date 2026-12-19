# Scoop & Drop — 48 Fires

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/adeputra403/scoop-and-drop/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/adeputra403/scoop-and-drop/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

48 fires = 6 regions × 8 seeded wildfires, every one flyable. Scoop a lake at
90 kt, drop water on the front, lay a retardant firebreak in front of the
village, and watch its ETA climb with every good drop — then land at the
airstrip to reload retardant before the wind shifts.

A water-bomber flight game for the browser, chase view over voxel-space
terrain. Fire spreads on a 128×128 grid with wind and slope; village ETAs are
computed live from the nearest front, so every drop visibly buys time. Each
drop is a choice: water on the hot spot (fast, temporary) or retardant as a
lasting firebreak line (slow, needs the airstrip). Fuel burns with throttle,
hull takes damage in the smoke column, and a scheduled wind shift with a
visible countdown can bend the front around your line.

- 48 seeded fires across 6 regions (Pine Valley, Red Canyon, Alpine Lakes,
  Coastal Bluffs, Savanna Plateau, Night Ridge), each with named fires,
  villages, lakes, wind and an objective: save the village, build the
  firebreak, or make the night drop.
- Arcade flight with lift, stall below ~70 kt, scoop drag, and mass loss as
  the tank empties; ballistic drops drift with altitude, speed and wind.
- Route book with 48 stamped nodes, a flight logbook, 12 named badges and
  3 unlockable aircraft (light scooper, twin turboprop, heavy tanker).
- Deterministic: seeded PRNG, fixed timestep, no Math.random or Date.now in
  the simulation or render path. Screenshot scenes: `?shot=hero|scoop|night|routes`.

Controls: mouse or arrows steer · W/S throttle · A/D rudder · Shift scoop
doors · Space drop · 1/2 water/retardant · R restart fire · Esc route book.

Play: `node serve.ts` then open http://localhost:8080 (static files in
`game/`, no network needed). Entry program: `node main.ts` with
`MAKEFUN_OUTPUT_DIR` set.
