// The screenshot scenes behind ?shot=title|fight|special|ko. Each one plays the real
// rules forward from a fresh match, steered by the autopilot, and stops on a frame a
// player would recognise: a title pose, a hit landing, a special mid-flight, a K.O.
// The same seed always gives the same frame.
import { STEP } from './config.js';
import { autopilotPad, idlePad } from './autopilot.js';
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, resetMatch, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_STEPS = 60 * 90;
const noop = {};

function simStep(state, padA, padB) {
  stepWorld(state, [padA, padB], noop);
}

/** Run the fight until `stop` says the frame is the one, or the step budget runs out. */
function runUntil(state, stop, padFor) {
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const [padA, padB] = padFor(state);
    simStep(state, padA, padB);
    if (stop(state)) return true;
  }
  return false;
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * Any name that is not a scene is the title.
 */
export function stageShot(name, state) {
  resetMatch(state);
  if (name === 'fight') {
    runUntil(
      state,
      (s) => s.phase === PHASE_FIGHT && s.combat.sparks.length > 0
        && s.fighters.some((f) => f.state === 'attack' && f.flash === 0),
      (s) => [
        autopilotPad(s.fighters[0], s.fighters[1], s.random, 0.9),
        autopilotPad(s.fighters[1], s.fighters[0], s.random, 0.9),
      ],
    );
    return { screen: SCREEN_PLAY };
  }
  if (name === 'special') {
    state.fighters[0].meter = 100;
    state.fighters[1].meter = 100;
    runUntil(
      state,
      (s) => s.phase === PHASE_FIGHT && s.combat.projectiles.length > 0,
      (s) => [
        autopilotPad(s.fighters[0], s.fighters[1], s.random, 0.9),
        autopilotPad(s.fighters[1], s.fighters[0], s.random, 0.9),
      ],
    );
    return { screen: SCREEN_PLAY };
  }
  if (name === 'ko') {
    runUntil(
      state,
      (s) => s.phase === PHASE_ROUND_END || s.phase === PHASE_MATCH_END,
      (s) => [
        autopilotPad(s.fighters[0], s.fighters[1], s.random, 1),
        idlePad(),
      ],
    );
    // Let the loser settle on the floor and the banner read, then centre the pair
    // in frame (both fighters move together; their distance never changes).
    for (let i = 0; i < 30; i += 1) simStep(state, idlePad(), idlePad());
    const mid = (state.fighters[0].x + state.fighters[1].x) / 2;
    const shift = 640 - mid;
    for (const f of state.fighters) f.x += shift;
    return { screen: state.phase === PHASE_MATCH_END ? SCREEN_OVER : SCREEN_PLAY };
  }
  return { screen: SCREEN_TITLE };
}
