// Entry point: canvas setup, the fixed-step race loop, keyboard handling for
// starting and restarting, and the ?shot= staging used for screenshots.

import { STEP_SEC, WORLD } from './settings.js';
import { Keyboard } from './keys.js';
import { GrandPrix, PHASE_FINISHED, PHASE_TITLE } from './event.js';
import { aiDrive } from './vehicles.js';
import { Circuit } from './circuit.js';
import { paintFrame } from './paint.js';
import { poseScene } from './scenes.js';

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

const circuit = new Circuit();
const race = new GrandPrix(circuit);
const keys = new Keyboard();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) poseScene(shot, race);
window.__emberRace = race;

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP_SEC) {
    accumulator -= STEP_SEC;
    if (race.phase === PHASE_TITLE && (keys.wasPressed('Enter') || keys.wasPressed('Space'))) race.begin();
    else if (race.phase === PHASE_FINISHED && (keys.wasPressed('KeyR') || keys.wasPressed('Enter'))) race.begin();
    else if (keys.wasPressed('KeyR') && race.phase !== PHASE_TITLE) race.begin();
    race.tick(STEP_SEC, shot ? aiDrive(race.player, circuit) : keys.drive());
  }
  keys.clearTaps();

  const scale = Math.min(canvas.width / WORLD.w, canvas.height / WORLD.h);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - WORLD.w * scale) / 2, (canvas.height - WORLD.h * scale) / 2);
  paintFrame(ctx, race, circuit);
  status.textContent = `Lap ${race.player.lap} of 3, position ${race.playerPlace()}, ${race.player.speedKmh} kilometres per hour`;
}
requestAnimationFrame(frame);
