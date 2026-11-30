// The match: two fighters, a 60-second clock, best of three rounds. It owns the clock,
// the round flow and the win, and freezes the whole world for a few frames on a hit.
import { ARENA, FIGHTERS, HEALTH, ROUND, STEP } from './config.js';
import { createCombat, spawnProjectile, updateCombat } from './combat.js';
import { createFighter, STATE_KO, STATE_WIN, updateFighter } from './fighters.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

export function createWorld(random) {
  const combat = createCombat();
  const state = {
    random,
    combat,
    fighters: [
      createFighter(FIGHTERS.ember, 420, 1),
      createFighter(FIGHTERS.tide, 860, -1),
    ],
    round: 1,
    timer: ROUND.time,
    phase: PHASE_INTRO,
    phaseTime: 0,
    time: 0,
    banner: null,
    winner: null,
    roundWinner: null,
  };
  resetPositions(state);
  return state;
}

function resetPositions(state) {
  const [a, b] = state.fighters;
  a.x = 420;
  b.x = 860;
  for (const f of state.fighters) {
    f.y = ARENA.floorY;
    f.vx = 0;
    f.vy = 0;
    f.airborne = false;
    f.health = HEALTH;
    f.meter = 0;
    f.state = 'idle';
    f.stateFrame = 0;
    f.move = null;
    f.blocking = false;
    f.flash = 0;
  }
  state.timer = ROUND.time;
  state.banner = { text: `ROUND ${state.round}`, sub: 'FIGHT!', color: '#ffd23f' };
}

export function startRound(state) {
  state.phase = PHASE_FIGHT;
  state.phaseTime = 0;
  state.banner = null;
}

export function resetMatch(state) {
  state.round = 1;
  state.winner = null;
  state.roundWinner = null;
  for (const f of state.fighters) f.roundsWon = 0;
  state.phase = PHASE_INTRO;
  state.phaseTime = 0;
  resetPositions(state);
}

function endRound(state, winner, reason) {
  state.roundWinner = winner;
  winner.roundsWon += 1;
  winner.state = STATE_WIN;
  winner.stateFrame = 0;
  // The round is over: clear any hit flash so the winner reads in their colours.
  for (const f of state.fighters) f.flash = 0;
  state.phase = PHASE_ROUND_END;
  state.phaseTime = 0;
  state.banner = reason === 'ko'
    ? { text: 'K.O.!', sub: `${winner.def.name} takes round ${state.round}`, color: winner.def.accent }
    : { text: 'TIME UP', sub: `${winner.def.name} takes round ${state.round} on health`, color: winner.def.accent };
}

function endMatch(state, winner) {
  state.winner = winner;
  state.phase = PHASE_MATCH_END;
  state.phaseTime = 0;
  state.banner = null;
}

function decideRoundByHealth(state) {
  const [a, b] = state.fighters;
  if (a.health === b.health) return a.x < b.x ? a : b;
  return a.health > b.health ? a : b;
}

/** Advance the match one fixed step. `pads` holds one pad state per fighter. */
export function stepWorld(state, pads, events) {
  state.time += STEP;
  state.phaseTime += STEP;

  if (state.phase === PHASE_INTRO) {
    if (state.phaseTime >= ROUND.introSeconds) startRound(state);
    return;
  }
  if (state.phase === PHASE_ROUND_END) {
    if (state.phaseTime >= ROUND.endSeconds) {
      const winner = state.roundWinner;
      if (winner.roundsWon >= ROUND.winsToTake) endMatch(state, winner);
      else {
        state.round += 1;
        state.phase = PHASE_INTRO;
        state.phaseTime = 0;
        resetPositions(state);
      }
    }
    return;
  }
  if (state.phase === PHASE_MATCH_END) return;

  // Hitstop freezes the whole world for a few frames: the punch lands harder.
  if (state.combat.hitstop > 0) {
    state.combat.hitstop -= 1;
    return;
  }

  state.timer -= STEP;
  const [a, b] = state.fighters;
  updateFighter(a, pads[0], b, {
    onJump: (f) => events.onJump?.(f),
    onSpecial: (f) => { spawnProjectile(state.combat, f); events.onSpecial?.(f); },
  });
  updateFighter(b, pads[1], a, {
    onJump: (f) => events.onJump?.(f),
    onSpecial: (f) => { spawnProjectile(state.combat, f); events.onSpecial?.(f); },
  });
  updateCombat(state.combat, state.fighters, events);

  const loser = state.fighters.find((f) => f.state === STATE_KO);
  if (loser) {
    const winner = loser === a ? b : a;
    events.onKo?.(winner);
    endRound(state, winner, 'ko');
    return;
  }
  if (state.timer <= 0) {
    state.timer = 0;
    const winner = decideRoundByHealth(state);
    events.onTimeUp?.(winner);
    endRound(state, winner, 'time');
  }
}
