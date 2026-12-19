// Pilot input: mouse as the stick (offset from centre = roll and pitch),
// full keyboard fallback so the game never depends on the pointer. Keys are
// read by event.code so layout does not matter.

export function createControls(canvas) {
  const keys = new Set();
  const pointer = { x: 640, y: 240, active: false };
  const pressed = new Set();
  window.addEventListener('keydown', (e) => {
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width * 1280;
    pointer.y = (e.clientY - r.top) / r.height * 480;
    pointer.active = true;
  });
  canvas.addEventListener('pointerdown', () => pressed.add('PointerDrop'));
  return {
    poll() {
      let roll = 0, pitch = 0;
      if (pointer.active) {
        roll = (pointer.x - 640) / 420;
        pitch = (240 - pointer.y) / 300;
      }
      if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
      if (keys.has('ArrowUp')) pitch += 1;
      if (keys.has('ArrowDown')) pitch -= 1;
      const input = {
        roll: Math.max(-1, Math.min(1, roll)),
        pitch: Math.max(-1, Math.min(1, pitch)),
        rudder: (keys.has('KeyQ') ? -1 : 0) + (keys.has('KeyE') ? 1 : 0),
        throttleDelta: (keys.has('KeyW') ? 1 : 0) + (keys.has('KeyS') ? -1 : 0),
        drop: pressed.has('Space') || pressed.has('PointerDrop'),
        scoopToggle: pressed.has('ShiftLeft') || pressed.has('ShiftRight'),
        selectWater: pressed.has('Digit1'),
        selectRetardant: pressed.has('Digit2'),
        restart: pressed.has('KeyR'),
        confirm: pressed.has('Enter'),
        back: pressed.has('Escape'),
        up: pressed.has('ArrowUp') || pressed.has('KeyW'),
        down: pressed.has('ArrowDown') || pressed.has('KeyS'),
        left: pressed.has('ArrowLeft') || pressed.has('KeyA'),
        right: pressed.has('ArrowRight') || pressed.has('KeyD'),
      };
      pressed.clear();
      return input;
    },
  };
}
