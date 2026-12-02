// Painting: the whole Ember Circuit from above — grass, sand traps, kerbs,
// the chequered start line — plus skid marks, dust, the cars, the HUD
// (speed, lap, place, gap, times) and the title, lights and results screens.

import { ASPHALT, FACE, INK, RACE, WORLD } from './settings.js';
import { ST_DONE, ST_LIGHTS, ST_RACING, ST_TITLE, clockText } from './event.js';

export function drawLoop(ctx, loop) {
  ctx.fillStyle = INK.grass;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // Mown stripes and a few trees and tyre stacks for character.
  ctx.fillStyle = INK.grassShade;
  for (let x = 0; x < WORLD.w; x += 128) ctx.fillRect(x, 0, 64, WORLD.h);
  drawSand(ctx, loop, 300);
  drawSand(ctx, loop, 90);
  trace(ctx, loop, ASPHALT.half + ASPHALT.kerb, INK.kerbWhite);
  trace(ctx, loop, ASPHALT.half + 3, INK.kerbRed);
  trace(ctx, loop, ASPHALT.half, INK.road);
  // Centre dashes.
  ctx.strokeStyle = 'rgba(245,242,232,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 26]);
  loopPath(ctx, loop);
  ctx.stroke();
  ctx.setLineDash([]);
  // Start / finish line: a chequered band across the road at sample 0.
  const p = loop.at(0);
  const dir = loop.dirAt(0);
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate(dir);
  const rows = 6;
  const cell = (ASPHALT.half * 2) / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#f5f2e8';
      ctx.fillRect(-cell + c * cell, -ASPHALT.half + r * cell, cell, cell);
    }
  }
  ctx.restore();
  drawTrees(ctx);
}

function loopPath(ctx, loop) {
  ctx.beginPath();
  loop.dots.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
}

function trace(ctx, loop, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width * 2;
  ctx.lineJoin = 'round';
  loopPath(ctx, loop);
  ctx.stroke();
}

function drawSand(ctx, loop, index) {
  const p = loop.at(index);
  ctx.fillStyle = INK.sand;
  ctx.beginPath();
  ctx.ellipse(p[0], p[1], 74, 46, loop.dirAt(index), 0, Math.PI * 2);
  ctx.fill();
}

const TREE_SPOTS = [[90, 90], [640, 330], [420, 430], [1150, 470], [180, 130], [760, 560], [1120, 90], [520, 90]];
function drawTrees(ctx) {
  for (const [x, y] of TREE_SPOTS) {
    ctx.fillStyle = '#1d4023';
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#35703d';
    ctx.beginPath(); ctx.arc(x - 4, y - 4, 11, 0, Math.PI * 2); ctx.fill();
  }
}

function blob(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawMarks(ctx, cars) {
  for (const car of cars) {
    for (const m of car.marks) {
      const fade = 1 - m.age / 1.6;
      ctx.fillStyle = `rgba(20,18,14,${(0.5 * fade).toFixed(3)})`;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.nose);
      ctx.fillRect(-7, -6, 14, 3);
      ctx.fillRect(-7, 3, 14, 3);
      ctx.restore();
    }
    for (const p of car.puffs) {
      const fade = 1 - p.age / 0.7;
      ctx.fillStyle = `rgba(201,168,106,${(0.55 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4 + p.age * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawDriver(ctx, car, mine) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.nose);
  if (car.slide > 0.25 || car.slide < -0.25) {
    ctx.fillStyle = 'rgba(230,225,210,0.35)';
    ctx.beginPath(); ctx.arc(-14, 6, 7, 0, Math.PI * 2); ctx.arc(-14, -6, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  blob(ctx, -14, -6, 30, 15, 5); ctx.fill();
  ctx.fillStyle = car.paint;
  blob(ctx, -15, -7.5, 30, 15, 5); ctx.fill();
  ctx.fillStyle = '#20242c';
  blob(ctx, -3, -5.5, 10, 11, 3); ctx.fill();
  ctx.fillStyle = '#e8f4ff';
  blob(ctx, 8, -5, 4, 10, 2); ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.fillRect(-13, -9, 7, 3); ctx.fillRect(-13, 6, 7, 3);
  ctx.fillRect(7, -9, 7, 3); ctx.fillRect(7, 6, 7, 3);
  if (mine) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(5, -10); ctx.lineTo(-5, -10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawAll(ctx, race, loop) {
  drawLoop(ctx, loop);
  drawMarks(ctx, race.cars);
  const order = [...race.cars].sort((a, b) => (a.mine ? 1 : 0) - (b.mine ? 1 : 0));
  for (const car of order) drawDriver(ctx, car, car.mine);
  drawHud(ctx, race);
  if (race.state === ST_TITLE) drawTitle(ctx);
  if (race.state === ST_LIGHTS) drawLights(ctx, race);
  if (race.state === ST_DONE) drawTable(ctx, race);
  if (race.state === ST_RACING && race.flagLeft > 0) {
    ctx.fillStyle = INK.gold;
    ctx.font = `700 40px ${FACE}`;
    ctx.textAlign = 'center';
    ctx.fillText(race.flag, WORLD.w / 2, 96);
  }
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = INK.card;
  blob(ctx, x, y, w, h, 10); ctx.fill();
}

function drawHud(ctx, race) {
  const me = race.me;
  const gap = race.gapAhead();
  ctx.textAlign = 'left';
  card(ctx, 16, 14, 252, 96);
  ctx.fillStyle = INK.paper;
  ctx.font = `700 30px ${FACE}`;
  ctx.fillText(`LAP ${Math.min(me.lap, RACE.laps)}/${RACE.laps}`, 30, 52);
  ctx.font = `600 19px ${FACE}`;
  ctx.fillStyle = INK.gold;
  ctx.fillText(`POS ${race.myPlace()} / ${race.cars.length}`, 30, 82);
  ctx.fillStyle = INK.soft;
  ctx.font = `500 15px ${FACE}`;
  ctx.fillText(me.inGrass ? 'OFF TRACK — slow!' : (gap === null ? 'Ember Circuit' : `gap +${gap.toFixed(1)}s`), 132, 82);

  card(ctx, WORLD.w - 268, 14, 252, 96);
  ctx.textAlign = 'right';
  ctx.fillStyle = INK.paper;
  ctx.font = `700 34px ${FACE}`;
  ctx.fillText(`${me.kmh} km/h`, WORLD.w - 30, 54);
  ctx.font = `500 15px ${FACE}`;
  ctx.fillStyle = INK.soft;
  ctx.fillText(`time ${clockText(race.clock)}  lap ${clockText(race.lapNow)}`, WORLD.w - 30, 82);
  if (race.lapBest !== null) ctx.fillText(`best ${clockText(race.lapBest)}`, WORLD.w - 30, 100);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244,241,230,0.85)';
  ctx.font = `500 14px ${FACE}`;
  ctx.fillText('Arrows / WASD drive · Space handbrake · R restart', 16, WORLD.h - 14);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8,10,6,0.55)';
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK.gold;
  ctx.font = `800 64px ${FACE}`;
  ctx.fillText('EMBER CIRCUIT GP', WORLD.w / 2, 268);
  ctx.fillStyle = INK.paper;
  ctx.font = `500 22px ${FACE}`;
  ctx.fillText('Three laps. Five rivals. One hairpin that bites.', WORLD.w / 2, 308);
  ctx.fillText('Brake early for the corners, feather the grass, drift with Space.', WORLD.w / 2, 340);
  ctx.font = `700 26px ${FACE}`;
  ctx.fillText('Press ENTER to race', WORLD.w / 2, 402);
}

function drawLights(ctx, race) {
  ctx.textAlign = 'center';
  ctx.fillStyle = INK.gold;
  ctx.font = `800 110px ${FACE}`;
  ctx.fillText(race.lightsLeft > 0.2 ? String(race.lightDigit) : 'GO!', WORLD.w / 2, 200);
}

function drawTable(ctx, race) {
  card(ctx, WORLD.w / 2 - 250, 150, 500, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK.gold;
  ctx.font = `800 38px ${FACE}`;
  ctx.fillText('FINISH', WORLD.w / 2, 205);
  ctx.font = `600 20px ${FACE}`;
  race.ranking().forEach((car, i) => {
    ctx.fillStyle = car.mine ? INK.gold : INK.paper;
    const label = car.doneAt !== null ? clockText(car.doneAt) : '—';
    ctx.fillText(`${i + 1}.  ${car.tag}   ${label}`, WORLD.w / 2, 252 + i * 34);
  });
  ctx.fillStyle = INK.paper;
  ctx.font = `500 18px ${FACE}`;
  ctx.fillText(`Your best lap: ${clockText(race.lapBest)}`, WORLD.w / 2, 252 + 6 * 34 + 12);
  ctx.fillText('Press R or ENTER to race again', WORLD.w / 2, 252 + 6 * 34 + 42);
}
