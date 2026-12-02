// Deterministic screenshot scenes behind ?shot=start|play|end. Each scene runs
// the real race forward with the rival AI also driving the player's car, so the
// frame is a genuine moment of a race and the same scene always looks the same.

import { TICK } from './settings.js';
import { ST_DONE, ST_RACING } from './event.js';
import { autoDrive } from './vehicles.js';

export function stage(name, race) {
  race.start();
  race.lightsLeft = 0;
  race.state = ST_RACING;
  if (name !== 'play' && name !== 'end') return race;
  const seconds = name === 'play' ? 16 : 150;
  const steps = Math.round(seconds / TICK);
  for (let i = 0; i < steps; i += 1) {
    race.update(TICK, autoDrive(race.me, race.loop));
    if (name === 'end' && race.state === ST_DONE) break;
  }
  return race;
}
