// Entry point: canvas setup, the fixed-step race loop, keyboard handling for
// starting and restarting, and the ?shot= staging used for screenshots.

import { ARENA, TICK } from './settings.js';
import { Pad } from './keys.js';
import { Meeting, ST_DONE, ST_TITLE } from './event.js';
import { autoDrive } from './vehicles.js';
import { Loop } from './circuit.js';
import { drawAll } from './paint.js';
import { stage } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', fitCanvas);
fitCanvas();

const loop = new Loop();
const race = new Meeting(loop);
const pad = new Pad();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage(shot, race);
window.__emberRace = race;

let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += elapsed;
  while (acc >= TICK) {
    acc -= TICK;
    if (race.state === ST_TITLE && (pad.hit('Enter') || pad.hit('Space'))) race.start();
    else if (race.state === ST_DONE && (pad.hit('KeyR') || pad.hit('Enter'))) race.start();
    else if (pad.hit('KeyR') && race.state !== ST_TITLE) race.start();
    race.update(TICK, shot ? autoDrive(race.me, loop) : pad.read());
  }
  pad.clearHits();

  const scale = Math.min(canvas.width / ARENA.w, canvas.height / ARENA.h);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - ARENA.w * scale) / 2, (canvas.height - ARENA.h * scale) / 2);
  drawAll(ctx, race, loop);
  status.textContent = `Lap ${race.me.lap} of 3, position ${race.myPlace()}, ${race.me.kmh} kilometres per hour`;
}
requestAnimationFrame(frame);
