// The meeting: the grid, the lights, lap counting from unwrapped travel,
// live places, lap times, the gap to the car ahead, overtake flashes, and
// the final table.

import { MY_PAINT, RACE, RIVAL_PAINT, RIVAL_TAGS } from './settings.js';
import { Driver, autoDrive, collide } from './vehicles.js';

export const ST_TITLE = 'title';
export const ST_LIGHTS = 'lights';
export const ST_RACING = 'racing';
export const ST_DONE = 'done';

export class Meeting {
  constructor(loop) {
    this.loop = loop;
    this.grid();
  }

  grid() {
    const start = 8; // a sample just past the start-line sample 0
    this.cars = [];
    const slots = [-22, 22];
    // Player on the front row, rivals behind in two columns.
    this.me = new Driver(this.loop, start, slots[0], MY_PAINT, 'You', true);
    this.cars.push(this.me);
    for (let i = 0; i < RACE.rivals; i += 1) {
      const row = Math.floor(i / 2) + 1;
      const lanes = [-19, 17, -6, 21, 3];
      const car = new Driver(this.loop, start - row * 9, slots[i % 2], RIVAL_PAINT[i], RIVAL_TAGS[i], false);
      car.skill = 0.9 + (i % 5) * 0.035;
      car.pace = 0.94 + (i % 5) * 0.022;
      car.line = lanes[i];
      this.cars.push(car);
    }
    this.state = ST_TITLE;
    this.lightsLeft = 0;
    this.clock = 0;
    this.lapStart = 0;
    this.lapNow = 0;
    this.lapLast = null;
    this.lapBest = null;
    this.laps = [];
    this.myLap = 1;
    this.flag = '';
    this.flagLeft = 0;
    this.lastPlace = 1;
  }

  start() {
    this.grid();
    this.state = ST_LIGHTS;
    this.lightsLeft = RACE.lights;
  }

  get lightDigit() {
    if (this.state !== ST_LIGHTS) return 0;
    return Math.max(1, Math.ceil(this.lightsLeft - 0.2));
  }

  // Live running order, best first.
  order() {
    const copy = [...this.cars];
    copy.sort((a, b) => {
      const bothDone = a.done && b.done;
      if (bothDone) return a.doneAt - b.doneAt;
      if (a.done) return -1;
      if (b.done) return 1;
      return b.travel - a.travel;
    });
    return copy;
  }

  place() {
    return this.order().indexOf(this.me) + 1;
  }

  // Gap in seconds to the car directly ahead of the player, if any.
  gapToFront() {
    const standing = this.order();
    const at = standing.indexOf(this.me);
    if (at <= 0) return null;
    const ahead = standing[at - 1];
    const lapsAhead = (ahead.travel - this.me.travel) / this.loop.dots.length;
    const typical = this.lapBest !== null ? this.lapBest : 15;
    return lapsAhead * typical;
  }

  update(dt, myInput) {
    if (this.flagLeft > 0) this.flagLeft -= dt;
    if (this.state === ST_LIGHTS) {
      this.lightsLeft -= dt;
      if (this.lightsLeft <= 0) {
        this.state = ST_RACING;
        this.clock = 0;
        this.lapStart = 0;
      }
      return;
    }
    if (this.state !== ST_RACING) return;
    this.clock += dt;
    this.lapNow = this.clock - this.lapStart;

    for (const car of this.cars) {
      if (car.done) {
        car.move(dt, autoDrive(car, this.loop), this.loop);
        continue;
      }
      const input = car.mine ? myInput : autoDrive(car, this.loop);
      const lapCount = this.loop.dots.length;
      const before = Math.floor(car.travel / lapCount);
      car.move(dt, input, this.loop);
      const after = Math.floor(car.travel / lapCount);
      if (after > before) {
        car.lap = after + 1;
        if (car.mine) this.onMyLap();
        if (car.lap > RACE.laps) {
          car.done = true;
          car.doneAt = this.clock;
          if (car.mine) this.state = ST_DONE;
        }
      }
    }
    collide(this.cars);

    // Flash a banner when the player gains a place.
    const now = this.place();
    if (now < this.lastPlace && this.state === ST_RACING) {
      this.flag = `P${now}! Overtake!`;
      this.flagLeft = 1.4;
    }
    this.lastPlace = now;
  }

  onMyLap() {
    const t = this.lapNow;
    this.laps.push(t);
    this.lapLast = t;
    if (this.lapBest === null || t < this.lapBest) this.lapBest = t;
    this.lapStart = this.clock;
    this.myLap = Math.min(RACE.laps, this.myLap + 1);
    if (this.myLap === RACE.laps) {
      this.flag = 'Final lap!';
      this.flagLeft = 2.2;
    } else {
      this.flag = `Lap ${this.myLap}`;
      this.flagLeft = 1.6;
    }
  }
}

export function clockText(seconds) {
  if (seconds === null || seconds === undefined) return '--:--.0';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  const pad = s < 10 ? '0' : '';
  return `${m}:${pad}${s.toFixed(1)}`;
}
