// Drivers and their physics. A driver is a point with a nose direction and
// a velocity that only partly follows the nose, so braking late, sliding
// with the handbrake and cutting onto the grass all feel the way a racer
// expects. Skid marks and dust are recorded here and painted elsewhere.

import { HANDLING } from './settings.js';

export class Driver {
  constructor(loop, startIndex, offset, paint, tag, mine) {
    const p = loop.at(startIndex);
    const dir = loop.dirAt(startIndex);
    this.x = p[0] - Math.sin(dir) * offset;
    this.y = p[1] + Math.cos(dir) * offset;
    this.nose = dir;
    this.sx = 0;
    this.sy = 0;
    this.paint = paint;
    this.tag = tag;
    this.mine = mine;
    this.dot = startIndex;
    this.travel = 0; // samples of road covered, unwrapped across laps
    this.prevDot = startIndex;
    this.lap = 1;
    this.done = false;
    this.doneAt = null;
    this.inGrass = false;
    this.slide = 0; // visual drift amount, -1..1
    this.skill = 1;
    this.pace = 1;
    this.line = offset;
    this.marks = []; // recent skid-mark spots: {x, y, nose, age}
    this.puffs = []; // dust puffs kicked up off-track: {x, y, age}
  }

  get paceNow() { return Math.hypot(this.sx, this.sy); }
  get noseSpeed() { return this.sx * Math.cos(this.nose) + this.sy * Math.sin(this.nose); }
  get kmh() { return Math.round(this.paceNow * 0.62); }

  move(dt, input, loop) {
    const spot = loop.near(this.x, this.y, this.dot);
    this.dot = spot.index;
    this.inGrass = !loop.onAsphalt(spot.dist);

    // Unwrap travel around the loop so lap counting never jumps.
    const n = loop.dots.length;
    let step = spot.index - this.prevDot;
    if (step > n / 2) step -= n;
    if (step < -n / 2) step += n;
    if (Math.abs(step) < 40) this.travel += step;
    this.prevDot = spot.index;

    const fwd = this.noseSpeed;
    const authority = Math.min(1, Math.abs(fwd) / 60) * (fwd < 0 ? -1 : 1);
    const steerLoss = this.inGrass ? 0.8 : 1;
    this.nose += input.steer * HANDLING.turn * authority * dt * steerLoss;

    const nx = Math.cos(this.nose);
    const ny = Math.sin(this.nose);
    let fwdSpeed = this.sx * nx + this.sy * ny;
    let latSpeed = -this.sx * ny + this.sy * nx;

    const push = this.mine ? 1 : this.pace;
    if (input.throttle) fwdSpeed += HANDLING.power * push * dt;
    if (input.brake) {
      if (fwdSpeed > 12) fwdSpeed -= HANDLING.brakes * dt;
      else fwdSpeed = Math.max(-HANDLING.vBack, fwdSpeed - HANDLING.reversePower * dt);
    }
    const hold = input.handbrake ? HANDLING.slideHold : HANDLING.hold;
    latSpeed -= latSpeed * Math.min(1, hold * dt);
    this.slide = Math.max(-1, Math.min(1, latSpeed / 90));

    const dragLoss = fwdSpeed * HANDLING.wind * dt * 0.12;
    fwdSpeed -= dragLoss;
    const rollLoss = Math.sign(fwdSpeed) * Math.min(Math.abs(fwdSpeed), HANDLING.rolling * dt);
    fwdSpeed -= rollLoss;
    const cap = this.inGrass ? HANDLING.grassMax : HANDLING.vMax * push;
    if (fwdSpeed > cap) {
      const over = fwdSpeed - cap;
      const pull = this.inGrass ? HANDLING.grassPull : 0.6;
      fwdSpeed -= over * Math.min(1, pull * dt);
    }
    if (this.inGrass) fwdSpeed -= fwdSpeed * 0.55 * dt;

    this.sx = nx * fwdSpeed - ny * latSpeed;
    this.sy = ny * fwdSpeed + nx * latSpeed;
    this.x += this.sx * dt;
    this.y += this.sy * dt;

    // Leave a mark while sliding hard, a puff while chewing grass.
    const sliding = Math.abs(this.slide) > 0.25 && this.paceNow > 60;
    if (sliding) {
      this.marks.push({ x: this.x, y: this.y, nose: this.nose, age: 0 });
      if (this.marks.length > 90) this.marks.shift();
    }
    for (let k = 0; k < this.marks.length; k += 1) this.marks[k].age += dt;
    const dusty = this.inGrass && this.paceNow > 50;
    if (dusty) {
      this.puffs.push({ x: this.x, y: this.y, age: 0 });
      if (this.puffs.length > 24) this.puffs.shift();
    }
    for (let k = 0; k < this.puffs.length; k += 1) this.puffs[k].age += dt;
    this.marks = this.marks.filter((m) => m.age < 1.6);
    this.puffs = this.puffs.filter((p) => p.age < 0.7);
  }
}

function fold(a) {
  let d = a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Fair rival driving: aim at a point ahead on the racing line, brake for bends.
export function autoDrive(car, loop) {
  const look = 7 + Math.round(car.paceNow / 9);
  const goalIndex = car.dot + look;
  const tp = loop.at(goalIndex);
  const dir = loop.dirAt(goalIndex);
  const tx = tp[0] - Math.sin(dir) * car.line;
  const ty = tp[1] + Math.cos(dir) * car.line;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const err = fold(want - car.nose);
  const steer = Math.max(-1, Math.min(1, err * 2.4));

  // Corner speed from the bend ahead, floored so the hairpin is taken slowly
  // but never braked to a standstill (braking at crawl speed reverses the car).
  const aheadNear = loop.dirAt(car.dot + 4);
  const aheadFar = loop.dirAt(car.dot + 26);
  const bend = Math.abs(fold(aheadFar - aheadNear));
  const corner = Math.max(88, 300 - bend * 235) * car.skill;
  const throttle = car.noseSpeed < corner ? 1 : 0;
  const tooFast = car.noseSpeed > corner + 26 && car.noseSpeed > 40;
  const brake = tooFast ? 1 : 0;
  return { throttle, brake, steer, handbrake: false };
}

// Soft contact between cars: overlapping drivers push apart and trade speed.
export function collide(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const gap = 24;
      if (d <= 0.01 || d >= gap) continue;
      const push = (gap - d) / 2;
      const ux = dx / d;
      const uy = dy / d;
      a.x -= ux * push;
      a.y -= uy * push;
      b.x += ux * push;
      b.y += uy * push;
      const damp = 0.97;
      a.sx *= damp;
      a.sy *= damp;
      b.sx *= damp;
      b.sy *= damp;
    }
  }
}
