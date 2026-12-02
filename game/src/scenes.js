// Deterministic screenshot scenes behind ?shot=start|play|end. Each scene runs
// the real race forward with the rival AI also driving the player's car, so the
// frame is a genuine moment of a race and the same scene always looks the same.

import { STEP_SEC } from './settings.js';
import { PHASE_FINISHED, PHASE_RACING } from './event.js';
import { aiDrive } from './vehicles.js';

export function poseScene(name, race) {
  race.begin();
  race.countdownLeft = 0;
  race.phase = PHASE_RACING;
  if (name !== 'play' && name !== 'end') return race;
  const seconds = name === 'play' ? 16 : 150;
  const steps = Math.round(seconds / STEP_SEC);
  for (let i = 0; i < steps; i += 1) {
    race.tick(STEP_SEC, aiDrive(race.player, race.circuit));
    if (name === 'end' && race.phase === PHASE_FINISHED) break;
  }
  return race;
}
