// Circuit geometry: a closed Catmull-Rom loop through the control points,
// resampled at even arc-length spacing so every car can ask how far along the
// lap it is, how far it is from the road, and which way the road is heading.

import { CIRCUIT_POINTS, ROAD } from './settings.js';

function splinePoint(a, b, c, d, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const mix = (k) => 0.5 * (
    2 * b[k]
    + (-a[k] + c[k]) * t
    + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2
    + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3
  );
  return [mix(0), mix(1)];
}

export class Circuit {
  constructor() {
    const pts = CIRCUIT_POINTS;
    const raw = [];
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const b = pts[i];
      const c = pts[(i + 1) % pts.length];
      const d = pts[(i + 2) % pts.length];
      for (let s = 0; s < 24; s += 1) raw.push(splinePoint(a, b, c, d, s / 24));
    }
    // Cumulative arc length of the raw polyline, closed.
    const cum = [0];
    for (let i = 1; i <= raw.length; i += 1) {
      const p = raw[i - 1];
      const q = raw[i % raw.length];
      cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
    }
    this.totalLength = cum[cum.length - 1];
    this.samples = [];
    let cursor = 0;
    for (let n = 0; n < ROAD.sampleCount; n += 1) {
      const target = (n / ROAD.sampleCount) * this.totalLength;
      while (cursor < raw.length - 1 && cum[cursor + 1] < target) cursor += 1;
      const p = raw[cursor % raw.length];
      const q = raw[(cursor + 1) % raw.length];
      const span = Math.max(1e-6, cum[cursor + 1] - cum[cursor]);
      const f = (target - cum[cursor]) / span;
      this.samples.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
    }
    this.stepLength = this.totalLength / ROAD.sampleCount;
  }

  sampleAt(index) {
    const n = this.samples.length;
    return this.samples[((index % n) + n) % n];
  }

  // Direction of the road at a sample index.
  headingAt(index) {
    const a = this.sampleAt(index - 2);
    const b = this.sampleAt(index + 2);
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  }

  // Nearest sample to (x, y): { index, distance, lateral } with lateral signed.
  closest(x, y, hint = -1) {
    const n = this.samples.length;
    let best = -1;
    let bestSq = Infinity;
    const test = (i) => {
      const p = this.samples[i];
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
    const p = this.samples[best];
    const heading = this.headingAt(best);
    const lateral = -(x - p[0]) * Math.sin(heading) + (y - p[1]) * Math.cos(heading);
    return { index: best, distance: Math.sqrt(bestSq), lateral };
  }

  onRoad(distance) {
    return distance <= ROAD.halfWidth;
  }
}
