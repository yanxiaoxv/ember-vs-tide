// What happens when two fighters meet: bodies that cannot pass through each other,
// fists that reach, blocks that hold, and the sparks and freeze frames that sell a hit.
import {
  ARENA, FIGHTER, MOVES, PROJECTILE,
} from './config.js';
import { applyHit, gainMeter, moveIsActive, STATE_KO } from './fighters.js';

export function createCombat() {
  return { projectiles: [], sparks: [], hitstop: 0, shake: 0 };
}

/** Push two overlapping bodies apart so they never stand inside each other. */
export function separateBodies(a, b) {
  const gap = a.x - b.x;
  const min = FIGHTER.push;
  if (Math.abs(gap) >= min) return;
  const push = (min - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  a.x = Math.max(ARENA.left, Math.min(ARENA.right, a.x + dir * push));
  b.x = Math.max(ARENA.left, Math.min(ARENA.right, b.x - dir * push));
}

function attackBox(fighter) {
  const move = fighter.move;
  if (!move || !moveIsActive(fighter)) return null;
  const reach = fighter.def[move.name === 'kick' ? 'kickReach' : 'jabReach'] ?? move.reach;
  const front = fighter.x + fighter.facing * (FIGHTER.width / 2);
  return {
    x1: fighter.facing > 0 ? front : front - reach,
    x2: fighter.facing > 0 ? front + reach : front,
    top: fighter.y - FIGHTER.height - 6,
    bottom: fighter.y - 10,
    move,
  };
}

function bodyBox(fighter) {
  return {
    x1: fighter.x - FIGHTER.width / 2, x2: fighter.x + FIGHTER.width / 2,
    top: fighter.y - FIGHTER.height, bottom: fighter.y,
  };
}

function boxesOverlap(a, b) {
  return a.x1 < b.x2 && a.x2 > b.x1 && a.top < b.bottom && a.bottom > b.top;
}

function addSparks(combat, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    combat.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed * (0.5 + Math.random() * 0.7),
      vy: Math.sin(angle) * speed * 0.6 - 120,
      life: 14 + Math.floor(Math.random() * 8), maxLife: 22, color,
      size: 3 + Math.random() * 4,
    });
  }
}

/** Resolve one attacker's active move against the defender; returns true on a connect. */
export function resolveAttack(combat, attacker, defender) {
  const box = attackBox(attacker);
  if (!box || attacker.moveHitDone) return false;
  if (!boxesOverlap(box, bodyBox(defender))) return false;
  attacker.moveHitDone = true;
  const blocked = defender.blocking && defender.facing === -attacker.facing && !defender.airborne;
  applyHit(defender, box.move, blocked);
  const hitX = defender.x - defender.facing * (FIGHTER.width / 2);
  const hitY = defender.y - FIGHTER.height * 0.62;
  combat.hitstop = box.move.hitstop;
  combat.shake = box.move.name === 'kick' ? 7 : 3;
  addSparks(combat, hitX, hitY, blocked ? '#9fd8ff' : '#ffd23f', blocked ? 6 : 12, blocked ? 220 : 380);
  const dx = defender.x - attacker.x;
  defender.x = Math.max(ARENA.left, Math.min(ARENA.right, defender.x + Math.sign(dx || 1) * box.move.push * 0.12));
  gainMeter(attacker, box.move.meter);
  if (!blocked) gainMeter(defender, 4);
  return true;
}

export function spawnProjectile(combat, fighter) {
  combat.projectiles.push({
    owner: fighter, x: fighter.x + fighter.facing * 60, y: fighter.y - 118,
    vx: fighter.facing * PROJECTILE.speed, life: PROJECTILE.life,
    color: fighter.def.specialColor,
  });
}

function updateProjectiles(combat, fighters, events) {
  for (const p of combat.projectiles) {
    p.x += p.vx * (1 / 60);
    p.life -= 1 / 60;
    for (const f of fighters) {
      if (f === p.owner || f.state === STATE_KO) continue;
      const box = bodyBox(f);
      if (p.x > box.x1 - PROJECTILE.width / 2 && p.x < box.x2 + PROJECTILE.width / 2
        && p.y > box.top && p.y < box.bottom) {
        const blocked = f.blocking && f.facing === -Math.sign(p.vx) && !f.airborne;
        applyHit(f, MOVES.special, blocked);
        addSparks(combat, p.x, p.y, blocked ? '#9fd8ff' : p.color, blocked ? 6 : 12, 320);
        combat.hitstop = MOVES.special.hitstop;
        combat.shake = 5;
        p.life = 0;
        events.onProjectileHit?.(f, blocked);
        break;
      }
    }
  }
  combat.projectiles = combat.projectiles.filter((p) => p.life > 0 && p.x > -80 && p.x < 1360);
}

export function updateSparks(combat) {
  for (const s of combat.sparks) {
    s.x += s.vx * (1 / 60);
    s.y += s.vy * (1 / 60);
    s.vy += 900 * (1 / 60);
    s.life -= 1;
  }
  combat.sparks = combat.sparks.filter((s) => s.life > 0);
}

/** One combat step for both fighters: separation, attacks, projectiles, particles. */
export function updateCombat(combat, fighters, events) {
  separateBodies(fighters[0], fighters[1]);
  resolveAttack(combat, fighters[0], fighters[1]);
  resolveAttack(combat, fighters[1], fighters[0]);
  updateProjectiles(combat, fighters, events);
  updateSparks(combat);
  if (combat.shake > 0) combat.shake = Math.max(0, combat.shake - 0.6);
}
