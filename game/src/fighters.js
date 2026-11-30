// One fighter: its body, its state machine and its moves. It knows how to walk, jump,
// block and swing; it does not know about the other fighter — combat.js settles that.
import {
  ARENA, BLOCKSTUN, FIGHTER, GRAVITY, HEALTH, HITSTUN_JAB, HITSTUN_KICK,
  HITSTUN_SPECIAL, JUMP_SPEED, METER_MAX, MOVES, ROUND, WALK_BACK_SPEED,
} from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_ATTACK = 'attack';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

export function createFighter(def, x, facing) {
  return {
    def, x, y: ARENA.floorY, vx: 0, vy: 0, facing,
    state: STATE_IDLE, stateFrame: 0, move: null, moveHitDone: false,
    health: HEALTH, meter: 0, roundsWon: 0, airborne: false,
    blocking: false, flash: 0, walkPhase: 0,
  };
}

export function startMove(fighter, moveName) {
  const move = MOVES[moveName];
  if (!move) return false;
  if (fighter.state === STATE_ATTACK || fighter.state === STATE_HIT || fighter.state === STATE_BLOCKSTUN || fighter.state === STATE_KO) return false;
  if (moveName === 'special' && fighter.meter < 50) return false;
  if (moveName === 'airJab' && !fighter.airborne) return false;
  if (moveName !== 'airJab' && fighter.airborne) return false;
  fighter.move = move;
  fighter.moveHitDone = false;
  fighter.state = STATE_ATTACK;
  fighter.stateFrame = 0;
  if (moveName === 'special') fighter.meter -= 50;
  return true;
}

function moveLength(move) {
  return move.startup + move.active + move.recovery;
}

export function moveFrame(fighter) {
  return fighter.move ? fighter.stateFrame : -1;
}

export function moveIsActive(fighter) {
  if (!fighter.move) return false;
  const f = fighter.stateFrame;
  return f >= fighter.move.startup && f < fighter.move.startup + fighter.move.active;
}

/** Damage this fighter takes from a hit; returns the stun to apply. */
export function applyHit(fighter, move, blocked) {
  if (fighter.state === STATE_KO) return 0;
  if (blocked) {
    fighter.health = Math.max(1, fighter.health - move.chip);
    fighter.state = STATE_BLOCKSTUN;
    fighter.stateFrame = 0;
    fighter.move = null;
    return BLOCKSTUN;
  }
  fighter.health = Math.max(0, fighter.health - move.damage);
  fighter.state = fighter.health <= 0 ? STATE_KO : STATE_HIT;
  fighter.stateFrame = 0;
  fighter.move = null;
  fighter.flash = 4;
  fighter.lastStun = move.name === 'kick' ? HITSTUN_KICK : move.name === 'special' ? HITSTUN_SPECIAL : HITSTUN_JAB;
  if (fighter.health <= 0) fighter.vy = -420;
  return fighter.lastStun;
}

export function gainMeter(fighter, amount) {
  fighter.meter = Math.min(METER_MAX, fighter.meter + amount);
}

/** Advance one fixed step: movement, jumping, blocking, attack timing, stun countdown. */
export function updateFighter(fighter, pad, foe, events) {
  fighter.stateFrame += 1;
  if (fighter.flash > 0) fighter.flash -= 1;

  if (fighter.state === STATE_KO) {
    if (fighter.airborne || fighter.vy !== 0) {
      fighter.vy += GRAVITY * (1 / 60);
      fighter.y += fighter.vy * (1 / 60);
      if (fighter.y >= ARENA.floorY) {
        fighter.y = ARENA.floorY;
        fighter.vy = 0;
        fighter.airborne = false;
      }
    }
    return;
  }
  if (fighter.state === STATE_HIT || fighter.state === STATE_BLOCKSTUN) {
    const stun = fighter.state === STATE_HIT
      ? (fighter.lastStun ?? HITSTUN_JAB)
      : BLOCKSTUN;
    if (fighter.airborne) {
      fighter.vy += GRAVITY * (1 / 60);
      fighter.y += fighter.vy * (1 / 60);
      if (fighter.y >= ARENA.floorY) {
        fighter.y = ARENA.floorY;
        fighter.vy = 0;
        fighter.airborne = false;
      }
    }
    if (fighter.stateFrame >= stun) {
      fighter.state = STATE_IDLE;
      fighter.stateFrame = 0;
    }
    return;
  }
  if (fighter.state === STATE_ATTACK) {
    if (fighter.airborne) {
      fighter.vy += GRAVITY * (1 / 60);
      fighter.y += fighter.vy * (1 / 60);
      if (fighter.y >= ARENA.floorY) {
        fighter.y = ARENA.floorY;
        fighter.vy = 0;
        fighter.airborne = false;
      }
    }
    if (fighter.move && fighter.stateFrame >= moveLength(fighter.move)) {
      fighter.move = null;
      fighter.state = fighter.airborne ? STATE_JUMP : STATE_IDLE;
      fighter.stateFrame = 0;
    }
    return;
  }

  // Idle, walking, jumping or blocking: read the pad.
  const toward = pad.right ? 1 : pad.left ? -1 : 0;
  const speed = toward === fighter.facing ? fighter.def.walkSpeed : WALK_BACK_SPEED;
  fighter.blocking = !!pad.block && !fighter.airborne;
  if (fighter.blocking) {
    fighter.state = STATE_BLOCK;
    fighter.vx = 0;
  } else if (fighter.airborne) {
    fighter.state = STATE_JUMP;
    fighter.vx = toward * fighter.def.walkSpeed * 0.85;
  } else if (toward !== 0) {
    fighter.state = STATE_WALK;
    fighter.vx = toward * speed;
    fighter.walkPhase += 1;
  } else {
    fighter.state = STATE_IDLE;
    fighter.vx = 0;
  }

  if (pad.jumpPressed && !fighter.airborne) {
    fighter.airborne = true;
    fighter.vy = -fighter.def.jumpSpeed;
    fighter.state = STATE_JUMP;
    events.onJump?.(fighter);
  }
  if (pad.jabPressed) startMove(fighter, fighter.airborne ? 'airJab' : 'jab');
  else if (pad.kickPressed) startMove(fighter, 'kick');
  else if (pad.specialPressed) {
    if (startMove(fighter, 'special')) events.onSpecial?.(fighter);
  }

  fighter.x += fighter.vx * (1 / 60);
  if (fighter.airborne) {
    fighter.vy += GRAVITY * (1 / 60);
    fighter.y += fighter.vy * (1 / 60);
    if (fighter.y >= ARENA.floorY) {
      fighter.y = ARENA.floorY;
      fighter.vy = 0;
      fighter.airborne = false;
      if (fighter.state === STATE_JUMP) {
        fighter.state = STATE_IDLE;
        fighter.stateFrame = 0;
      }
    }
  }
  fighter.x = Math.max(ARENA.left, Math.min(ARENA.right, fighter.x));

  // Face the foe, always.
  fighter.facing = foe.x >= fighter.x ? 1 : -1;
}
