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

const circuit = new Loop();
const meeting = new Meeting(circuit);
const pad = new Pad();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage(shot, meeting);
window.__emberRace = meeting;

let last = performance.now();
let debt = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  debt += elapsed;
  while (debt >= TICK) {
    debt -= TICK;
    const atTitle = meeting.state === ST_TITLE;
    const atDone = meeting.state === ST_DONE;
    // Read each tap once: tapped() consumes it, so a second read misses.
    const hitEnter = pad.tapped('Enter');
    const hitSpace = pad.tapped('Space');
    const hitR = pad.tapped('KeyR');
    if (atTitle && (hitEnter || hitSpace)) meeting.start();
    else if (atDone && (hitR || hitEnter)) meeting.start();
    else if (hitR && !atTitle) meeting.start();
    const input = shot ? autoDrive(meeting.me, circuit) : pad.read();
    meeting.update(TICK, input);
  }
  pad.clearHits();

  const scale = Math.min(canvas.width / ARENA.w, canvas.height / ARENA.h);
  const offX = (canvas.width - ARENA.w * scale) / 2;
  const offY = (canvas.height - ARENA.h * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, offX, offY);
  drawAll(ctx, meeting, circuit);
  const me = meeting.me;
  status.textContent = `Lap ${me.lap} of 3, position ${meeting.place()}, ${me.kmh} kilometres per hour`;
}
requestAnimationFrame(tick);
