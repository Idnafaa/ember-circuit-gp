// Painting: the whole Ember Circuit from above — grass, sand traps, kerbs,
// the chequered start line — plus the cars, the HUD (speed, lap, position,
// times) and the title, countdown and results screens.

import { COLOURS, RACE_RULES, ROAD, TYPEFACE, WORLD } from './settings.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACING, PHASE_TITLE, formatClock } from './event.js';

export function paintCircuit(ctx, circuit) {
  ctx.fillStyle = COLOURS.grass;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // Mown stripes and a few trees and tyre stacks for character.
  ctx.fillStyle = COLOURS.grassShade;
  for (let x = 0; x < WORLD.w; x += 128) ctx.fillRect(x, 0, 64, WORLD.h);
  paintSand(ctx, circuit, 300);
  paintSand(ctx, circuit, 90);
  traceRoad(ctx, circuit, ROAD.halfWidth + ROAD.kerbWidth, COLOURS.kerbWhite);
  traceRoad(ctx, circuit, ROAD.halfWidth + 3, COLOURS.kerbRed);
  traceRoad(ctx, circuit, ROAD.halfWidth, COLOURS.tarmac);
  // Centre dashes.
  ctx.strokeStyle = 'rgba(245,242,232,0.5)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 26]);
  roadPath(ctx, circuit);
  ctx.stroke();
  ctx.setLineDash([]);
  // Start / finish line: a chequered band across the road at sample 0.
  const p = circuit.sampleAt(0);
  const heading = circuit.headingAt(0);
  ctx.save();
  ctx.translate(p[0], p[1]);
  ctx.rotate(heading);
  const rows = 6;
  const cell = (ROAD.halfWidth * 2) / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#f5f2e8';
      ctx.fillRect(-cell + c * cell, -ROAD.halfWidth + r * cell, cell, cell);
    }
  }
  ctx.restore();
  paintTrees(ctx);
}

function roadPath(ctx, circuit) {
  ctx.beginPath();
  circuit.samples.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
}

function traceRoad(ctx, circuit, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width * 2;
  ctx.lineJoin = 'round';
  roadPath(ctx, circuit);
  ctx.stroke();
}

function paintSand(ctx, circuit, index) {
  const p = circuit.sampleAt(index);
  ctx.fillStyle = COLOURS.sand;
  ctx.beginPath();
  ctx.ellipse(p[0], p[1], 74, 46, circuit.headingAt(index), 0, Math.PI * 2);
  ctx.fill();
}

const TREE_SPOTS = [[90, 90], [640, 330], [420, 430], [1150, 470], [180, 130], [760, 560], [1120, 90], [520, 90]];
function paintTrees(ctx) {
  for (const [x, y] of TREE_SPOTS) {
    ctx.fillStyle = '#1d4023';
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#35703d';
    ctx.beginPath(); ctx.arc(x - 4, y - 4, 11, 0, Math.PI * 2); ctx.fill();
  }
}

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function paintRacer(ctx, car, isPlayer) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  if (car.drift > 0.25 || car.drift < -0.25) {
    ctx.fillStyle = 'rgba(230,225,210,0.35)';
    ctx.beginPath(); ctx.arc(-14, 6, 7, 0, Math.PI * 2); ctx.arc(-14, -6, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  rounded(ctx, -14, -6, 30, 15, 5); ctx.fill();
  ctx.fillStyle = car.paint;
  rounded(ctx, -15, -7.5, 30, 15, 5); ctx.fill();
  ctx.fillStyle = '#20242c';
  rounded(ctx, -3, -5.5, 10, 11, 3); ctx.fill();
  ctx.fillStyle = '#e8f4ff';
  rounded(ctx, 8, -5, 4, 10, 2); ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.fillRect(-13, -9, 7, 3); ctx.fillRect(-13, 6, 7, 3);
  ctx.fillRect(7, -9, 7, 3); ctx.fillRect(7, 6, 7, 3);
  if (isPlayer) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(5, -10); ctx.lineTo(-5, -10); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function paintFrame(ctx, race, circuit) {
  paintCircuit(ctx, circuit);
  const ordered = [...race.cars].sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
  for (const car of ordered) paintRacer(ctx, car, car.isPlayer);
  paintHud(ctx, race);
  if (race.phase === PHASE_TITLE) paintTitle(ctx);
  if (race.phase === PHASE_COUNTDOWN) paintCountdown(ctx, race);
  if (race.phase === PHASE_FINISHED) paintResults(ctx, race);
  if (race.phase === PHASE_RACING && race.bannerLeft > 0) {
    ctx.fillStyle = COLOURS.highlight;
    ctx.font = `700 40px ${TYPEFACE}`;
    ctx.textAlign = 'center';
    ctx.fillText(race.banner, WORLD.w / 2, 96);
  }
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = COLOURS.panel;
  rounded(ctx, x, y, w, h, 10); ctx.fill();
}

function paintHud(ctx, race) {
  const player = race.player;
  ctx.textAlign = 'left';
  card(ctx, 16, 14, 252, 96);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `700 30px ${TYPEFACE}`;
  ctx.fillText(`LAP ${Math.min(player.lap, RACE_RULES.totalLaps)}/${RACE_RULES.totalLaps}`, 30, 52);
  ctx.font = `600 19px ${TYPEFACE}`;
  ctx.fillStyle = COLOURS.highlight;
  ctx.fillText(`POS ${race.playerPlace()} / ${race.cars.length}`, 30, 82);
  ctx.fillStyle = COLOURS.dim;
  ctx.font = `500 15px ${TYPEFACE}`;
  ctx.fillText(player.onGrass ? 'OFF TRACK — slow!' : 'Ember Circuit', 132, 82);

  card(ctx, WORLD.w - 268, 14, 252, 96);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `700 34px ${TYPEFACE}`;
  ctx.fillText(`${player.speedKmh} km/h`, WORLD.w - 30, 54);
  ctx.font = `500 15px ${TYPEFACE}`;
  ctx.fillStyle = COLOURS.dim;
  ctx.fillText(`time ${formatClock(race.clock)}  lap ${formatClock(race.currentLap)}`, WORLD.w - 30, 82);
  if (race.bestLap !== null) ctx.fillText(`best ${formatClock(race.bestLap)}`, WORLD.w - 30, 100);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(244,241,230,0.85)';
  ctx.font = `500 14px ${TYPEFACE}`;
  ctx.fillText('Arrows / WASD drive · Space handbrake · R restart', 16, WORLD.h - 14);
}

function paintTitle(ctx) {
  ctx.fillStyle = 'rgba(8,10,6,0.55)';
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.highlight;
  ctx.font = `800 64px ${TYPEFACE}`;
  ctx.fillText('EMBER CIRCUIT GP', WORLD.w / 2, 268);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `500 22px ${TYPEFACE}`;
  ctx.fillText('Three laps. Five rivals. One hairpin that bites.', WORLD.w / 2, 308);
  ctx.fillText('Brake early for the corners, feather the grass, drift with Space.', WORLD.w / 2, 340);
  ctx.font = `700 26px ${TYPEFACE}`;
  ctx.fillText('Press ENTER to race', WORLD.w / 2, 402);
}

function paintCountdown(ctx, race) {
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.highlight;
  ctx.font = `800 110px ${TYPEFACE}`;
  ctx.fillText(race.countdownLeft > 0.2 ? String(race.countdownDigit) : 'GO!', WORLD.w / 2, 200);
}

function paintResults(ctx, race) {
  card(ctx, WORLD.w / 2 - 250, 150, 500, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.highlight;
  ctx.font = `800 38px ${TYPEFACE}`;
  ctx.fillText('FINISH', WORLD.w / 2, 205);
  ctx.font = `600 20px ${TYPEFACE}`;
  race.order().forEach((car, i) => {
    ctx.fillStyle = car.isPlayer ? COLOURS.highlight : COLOURS.ink;
    const label = car.finishAt !== null ? formatClock(car.finishAt) : '—';
    ctx.fillText(`${i + 1}.  ${car.label}   ${label}`, WORLD.w / 2, 252 + i * 34);
  });
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `500 18px ${TYPEFACE}`;
  ctx.fillText(`Your best lap: ${formatClock(race.bestLap)}`, WORLD.w / 2, 252 + 6 * 34 + 12);
  ctx.fillText('Press R or ENTER to race again', WORLD.w / 2, 252 + 6 * 34 + 42);
}
