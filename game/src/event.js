// Race state: the grid, the countdown, lap counting from unwrapped progress,
// live positions, lap times and the final classification.

import { PLAYER_PAINT, RACE_RULES, RIVAL_NAMES, RIVAL_PAINT } from './settings.js';
import { Racer, aiDrive, bumpCars } from './vehicles.js';

export const PHASE_TITLE = 'title';
export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

export class GrandPrix {
  constructor(circuit) {
    this.circuit = circuit;
    this.lineUp();
  }

  lineUp() {
    const start = 8; // a sample just past the start-line sample 0
    this.cars = [];
    const slots = [-22, 22];
    // Player on the front row, rivals behind in two columns.
    this.player = new Racer(this.circuit, start, slots[0], PLAYER_PAINT, 'You', true);
    this.cars.push(this.player);
    for (let i = 0; i < RACE_RULES.rivalCount; i += 1) {
      const row = Math.floor(i / 2) + 1;
      const car = new Racer(this.circuit, start - row * 9, slots[i % 2], RIVAL_PAINT[i], RIVAL_NAMES[i], false);
      car.skill = 0.9 + (i % 5) * 0.035;
      car.pace = 0.94 + (i % 5) * 0.022;
      car.lane = [-19, 17, -6, 21, 3][i];
      this.cars.push(car);
    }
    this.phase = PHASE_TITLE;
    this.countdownLeft = 0;
    this.clock = 0;
    this.lapBegan = 0;
    this.currentLap = 0;
    this.lastLap = null;
    this.bestLap = null;
    this.lapTimes = [];
    this.playerLap = 1;
    this.banner = '';
    this.bannerLeft = 0;
  }

  begin() {
    this.lineUp();
    this.phase = PHASE_COUNTDOWN;
    this.countdownLeft = RACE_RULES.startDelay;
  }

  get countdownDigit() {
    if (this.phase !== PHASE_COUNTDOWN) return 0;
    return Math.max(1, Math.ceil(this.countdownLeft - 0.2));
  }

  // Live running order, best first.
  order() {
    return [...this.cars].sort((a, b) => {
      if (a.done && b.done) return a.finishAt - b.finishAt;
      if (a.done) return -1;
      if (b.done) return 1;
      return b.covered - a.covered;
    });
  }

  playerPlace() {
    return this.order().indexOf(this.player) + 1;
  }

  tick(dt, playerControls) {
    if (this.bannerLeft > 0) this.bannerLeft -= dt;
    if (this.phase === PHASE_COUNTDOWN) {
      this.countdownLeft -= dt;
      if (this.countdownLeft <= 0) {
        this.phase = PHASE_RACING;
        this.clock = 0;
        this.lapBegan = 0;
      }
      return;
    }
    if (this.phase !== PHASE_RACING) return;
    this.clock += dt;
    this.currentLap = this.clock - this.lapBegan;

    for (const car of this.cars) {
      if (car.done) {
        car.advance(dt, aiDrive(car, this.circuit), this.circuit);
        continue;
      }
      const controls = car.isPlayer ? playerControls : aiDrive(car, this.circuit);
      const before = Math.floor(car.covered / this.circuit.samples.length);
      car.advance(dt, controls, this.circuit);
      const after = Math.floor(car.covered / this.circuit.samples.length);
      if (after > before) {
        car.lap = after + 1;
        if (car.isPlayer) this.onPlayerLapCrossing();
        if (car.lap > RACE_RULES.totalLaps) {
          car.done = true;
          car.finishAt = this.clock;
          if (car.isPlayer) this.phase = PHASE_FINISHED;
        }
      }
    }
    bumpCars(this.cars);
  }

  onPlayerLapCrossing() {
    const t = this.currentLap;
    this.lapTimes.push(t);
    this.lastLap = t;
    if (this.bestLap === null || t < this.bestLap) this.bestLap = t;
    this.lapBegan = this.clock;
    this.playerLap = Math.min(RACE_RULES.totalLaps, this.playerLap + 1);
    if (this.playerLap === RACE_RULES.totalLaps) {
      this.banner = 'Final lap!';
      this.bannerLeft = 2.2;
    } else {
      this.banner = `Lap ${this.playerLap}`;
      this.bannerLeft = 1.6;
    }
  }
}

export function formatClock(seconds) {
  if (seconds === null || seconds === undefined) return '--:--.0';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
