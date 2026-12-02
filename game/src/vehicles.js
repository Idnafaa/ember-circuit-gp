// Car physics and rival driving. A car is a point with a heading and a
// velocity that only partly follows the nose, so braking late, sliding with
// the handbrake and cutting onto the grass all feel the way a driver expects.

import { CAR_TUNE } from './settings.js';

export class Racer {
  constructor(circuit, startIndex, offset, paint, label, isPlayer) {
    const p = circuit.sampleAt(startIndex);
    const heading = circuit.headingAt(startIndex);
    this.x = p[0] - Math.sin(heading) * offset;
    this.y = p[1] + Math.cos(heading) * offset;
    this.heading = heading;
    this.vx = 0;
    this.vy = 0;
    this.paint = paint;
    this.label = label;
    this.isPlayer = isPlayer;
    this.sample = startIndex;
    this.covered = 0; // samples of road covered, unwrapped across laps
    this.previousSample = startIndex;
    this.lap = 1;
    this.done = false;
    this.finishAt = null;
    this.onGrass = false;
    this.drift = 0; // visual slide amount, -1..1
    this.skill = 1;
    this.pace = 1;
    this.lane = offset;
  }

  get speed() { return Math.hypot(this.vx, this.vy); }
  get aheadSpeed() { return this.vx * Math.cos(this.heading) + this.vy * Math.sin(this.heading); }
  get speedKmh() { return Math.round(this.speed * 0.62); }

  advance(dt, control, circuit) {
    const near = circuit.closest(this.x, this.y, this.sample);
    this.sample = near.index;
    this.onGrass = !circuit.onRoad(near.distance);

    // Unwrap progress around the loop so lap counting never jumps.
    const n = circuit.samples.length;
    let delta = near.index - this.previousSample;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    if (Math.abs(delta) < 40) this.covered += delta;
    this.previousSample = near.index;

    const forwardNow = this.aheadSpeed;
    const steerPower = Math.min(1, Math.abs(forwardNow) / 60) * (forwardNow < 0 ? -1 : 1);
    this.heading += control.steer * CAR_TUNE.turnRate * steerPower * dt * (this.onGrass ? 0.8 : 1);

    const nx = Math.cos(this.heading);
    const ny = Math.sin(this.heading);
    let along = this.vx * nx + this.vy * ny;
    let sideways = -this.vx * ny + this.vy * nx;

    if (control.throttle) along += CAR_TUNE.throttle * (this.isPlayer ? 1 : this.pace) * dt;
    if (control.brake) {
      if (along > 12) along -= CAR_TUNE.braking * dt;
      else along = Math.max(-CAR_TUNE.topReverse, along - CAR_TUNE.backing * dt);
    }
    const grip = control.handbrake ? CAR_TUNE.slideGrip : CAR_TUNE.grip;
    sideways -= sideways * Math.min(1, grip * dt);
    this.drift = Math.max(-1, Math.min(1, sideways / 90));

    along -= along * CAR_TUNE.airDrag * dt * 0.12;
    along -= Math.sign(along) * Math.min(Math.abs(along), CAR_TUNE.rollingDrag * dt);
    const cap = this.onGrass ? CAR_TUNE.grassTop : CAR_TUNE.topSpeed * (this.isPlayer ? 1 : this.pace);
    if (along > cap) along -= (along - cap) * Math.min(1, (this.onGrass ? CAR_TUNE.grassDrag : 0.6) * dt);
    if (this.onGrass) along -= along * 0.55 * dt;

    this.vx = nx * along - ny * sideways;
    this.vy = ny * along + nx * sideways;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }
}

function wrapAngle(a) {
  let d = a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Fair rival driving: aim at a point ahead on the racing line, brake for bends.
export function aiDrive(car, circuit) {
  const look = 7 + Math.round(car.speed / 9);
  const targetIndex = car.sample + look;
  const tp = circuit.sampleAt(targetIndex);
  const heading = circuit.headingAt(targetIndex);
  const tx = tp[0] - Math.sin(heading) * car.lane;
  const ty = tp[1] + Math.cos(heading) * car.lane;
  const want = Math.atan2(ty - car.y, tx - car.x);
  const steer = Math.max(-1, Math.min(1, wrapAngle(want - car.heading) * 2.4));

  // Corner speed from the bend ahead, floored so the hairpin is taken slowly
  // but never braked to a standstill (braking at crawl speed reverses the car).
  const bend = Math.abs(wrapAngle(circuit.headingAt(car.sample + 26) - circuit.headingAt(car.sample + 4)));
  const cornerSpeed = Math.max(88, 300 - bend * 235) * car.skill;
  const throttle = car.aheadSpeed < cornerSpeed ? 1 : 0;
  const brake = car.aheadSpeed > cornerSpeed + 26 && car.aheadSpeed > 40 ? 1 : 0;
  return { throttle, brake, steer, handbrake: false };
}

// Soft car-to-car contact: overlapping cars push apart and trade a little speed.
export function bumpCars(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minGap = 24;
      if (d > 0.01 && d < minGap) {
        const push = (minGap - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        a.vx *= 0.97; a.vy *= 0.97;
        b.vx *= 0.97; b.vy *= 0.97;
      }
    }
  }
}
