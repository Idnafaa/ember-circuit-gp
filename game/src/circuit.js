// The loop: a closed Catmull-Rom curve through the waypoints, resampled at
// even arc-length spacing so every driver can ask how far along the lap it
// is, how far it sits from the road, and which way the road is heading.

import { ASPHALT, WAYPOINTS } from './settings.js';

function curve(a, b, c, d, t) {
  const u = t * t;
  const v = u * t;
  const blend = (k) => 0.5 * (
    2 * b[k]
    + (-a[k] + c[k]) * t
    + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u
    + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * v
  );
  return [blend(0), blend(1)];
}

export class Loop {
  constructor() {
    const pts = WAYPOINTS;
    const raw = [];
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const b = pts[i];
      const c = pts[(i + 1) % pts.length];
      const d = pts[(i + 2) % pts.length];
      for (let s = 0; s < 24; s += 1) raw.push(curve(a, b, c, d, s / 24));
    }
    // Cumulative length of the raw polyline, closed back on itself.
    const cum = [0];
    for (let i = 1; i <= raw.length; i += 1) {
      const p = raw[i - 1];
      const q = raw[i % raw.length];
      cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    }
    this.length = cum[cum.length - 1];
    this.dots = [];
    let at = 0;
    for (let n = 0; n < ASPHALT.count; n += 1) {
      const goal = (n / ASPHALT.count) * this.length;
      while (at < raw.length - 1 && cum[at + 1] < goal) at += 1;
      const p = raw[at % raw.length];
      const q = raw[(at + 1) % raw.length];
      const span = Math.max(1e-6, cum[at + 1] - cum[at]);
      const f = (goal - cum[at]) / span;
      this.dots.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
    }
    this.gap = this.length / ASPHALT.count;
  }

  at(index) {
    const n = this.dots.length;
    return this.dots[((index % n) + n) % n];
  }

  // Direction of the road at a sample.
  dirAt(index) {
    const a = this.at(index - 2);
    const b = this.at(index + 2);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  }

  // Nearest sample to (x, y): { index, dist, side } with side signed.
  near(x, y, hint = -1) {
    const n = this.dots.length;
    let best = -1;
    let bestSq = Infinity;
    const test = (i) => {
      const p = this.dots[i];
      const d2 = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y);
      if (d2 < bestSq) { bestSq = d2; best = i; }
    };
    if (hint >= 0) {
      for (let o = -30; o <= 30; o += 1) test(((hint + o) % n + n) % n);
      if (bestSq > 90 * 90) {
        best = -1; bestSq = Infinity;
        for (let i = 0; i < n; i += 1) test(i);
      }
    } else {
      for (let i = 0; i < n; i += 1) test(i);
    }
    const p = this.dots[best];
    const dir = this.dirAt(best);
    const side = -(x - p[0]) * Math.sin(dir) + (y - p[1]) * Math.cos(dir);
    return { index: best, dist: Math.sqrt(bestSq), side };
  }

  onAsphalt(dist) {
    return dist <= ASPHALT.half;
  }
}
