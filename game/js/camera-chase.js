// Chase camera: sits behind and above the bomber and projects world points
// onto the 1280x480 frame. Ground points use their terrain height, so hills
// rise and valleys dip exactly where the heightmap says they should. Roll
// tilts the horizon; pitch lifts it. One projection serves terrain,
// scenery, labels and the target ring, so nothing can drift out of register.

export const VIEW_W = 1280, VIEW_H = 480;
const FOCAL = 560;

export function createCamera() {
  return {
    x: 0, y: 0, alt: 0, heading: 0, roll: 0, pitch: 0, horizon: 196,
    update(plane) {
      // Sit 70 m behind the bomber: at the plane's own position the
      // falling curtain and the ground shadow would project behind the
      // near plane and vanish.
      this.x = plane.x - Math.sin(plane.heading) * 70;
      this.y = plane.y + Math.cos(plane.heading) * 70;
      this.alt = plane.alt + 16;
      this.heading = plane.heading;
      this.roll = plane.roll;
      this.pitch = plane.pitch;
      this.horizon = 196 - plane.pitch * 120;
    },
    // Project a world point at terrain height h. Returns null behind camera.
    project(x, y, h) {
      const dx = x - this.x, dy = y - this.y;
      const sin = Math.sin(this.heading), cos = Math.cos(this.heading);
      const fwd = dx * sin - dy * cos;
      const rgt = dx * cos + dy * sin;
      if (fwd < 30) return null;
      const scale = FOCAL / fwd;
      let sx = 640 + rgt * scale;
      let sy = this.horizon + (this.alt - h) * scale * 0.92;
      // Roll the whole world a little around the view centre.
      const tilt = -this.roll * 0.30;
      const cx = sx - 640, cy = sy - this.horizon;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      sx = 640 + cx * ct - cy * st;
      sy = this.horizon + cx * st + cy * ct;
      return { x: sx, y: sy, scale, fwd, rgt };
    },
    // Screen position of the bomber itself: fixed, large, centre-low.
    planeScreen() { return { x: 640, y: 302 }; },
  };
}
