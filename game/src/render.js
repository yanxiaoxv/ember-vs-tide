// Everything the eye sees: the two fighters drawn as flat vector figures, the health bars,
// the timer, the meters, the round banners and the hit sparks. No images anywhere.
import { ARENA, FIGHTER, HEALTH, METER_MAX, VIEW } from './config.js';
import { STATE_ATTACK, STATE_BLOCK, STATE_HIT, STATE_JUMP, STATE_KO, STATE_WALK, STATE_WIN } from './fighters.js';
import { drawStage } from './stage.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** One fighter as a flat figure. `t` is seconds, for the idle bob and walk cycle. */
export function drawFighter(ctx, f, t) {
  const d = f.def;
  const dir = f.facing;
  const feet = f.y;
  const top = feet - FIGHTER.height;
  const cx = f.x;
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.color;
  const dark = flash ? '#ffffff' : d.dark;
  const skin = flash ? '#ffffff' : d.skin;

  ctx.save();
  if (f.state === STATE_KO) {
    // Laid out flat on the floor, head away from the fighter who won the round —
    // unless that would push the head off the canvas, in which case the head goes
    // to the other end (a clipped head reads as a bug, a forward fall does not).
    const headAt = -dir * (FIGHTER.height / 2 + 8);
    const flipHead = cx + headAt + 17 > VIEW.width - 8 || cx + headAt - 17 < 8;
    const hx = flipHead ? -headAt : headAt;
    ctx.translate(cx, feet - 16);
    ctx.rotate(dir * 0.06);
    ctx.fillStyle = body;
    rr(ctx, -FIGHTER.height / 2, -22, FIGHTER.height, 44, 18);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(hx, -4, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.arc(hx, -10, 17, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const bob = f.state === STATE_WALK ? 0 : Math.sin(t * 3) * 2;
  const hipY = top + 92 + bob;
  const shoulderY = top + 42 + bob;
  const headY = top + 18 + bob;
  const lean = f.state === STATE_HIT ? -dir * 0.28 : f.state === STATE_ATTACK && f.move ? dir * 0.12 : 0;
  const walkSwing = f.state === STATE_WALK ? Math.sin(f.walkPhase * 0.45) * 14 : 0;

  ctx.translate(cx, 0);
  ctx.rotate(lean);

  // Legs.
  const legSpread = f.state === STATE_JUMP ? 10 : 16;
  if (f.state === STATE_JUMP) {
    limb(ctx, 0, hipY, -14, hipY + 34, 13, dark);
    limb(ctx, 0, hipY, 14, hipY + 30, 13, dark);
  } else {
    limb(ctx, 0, hipY, -legSpread + walkSwing, feet - 2, 13, dark);
    limb(ctx, 0, hipY, legSpread - walkSwing, feet - 2, 13, dark);
  }
  // Belt.
  ctx.fillStyle = d.accent;
  ctx.fillRect(-21, hipY - 8, 42, 9);
  // Torso.
  ctx.fillStyle = body;
  rr(ctx, -24, shoulderY - 6, 48, hipY - shoulderY + 12, 12);
  ctx.fill();
  // Chest emblem: a flame for Ember, a wave for Tide.
  ctx.fillStyle = d.accent;
  if (d.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, shoulderY + 8);
    ctx.quadraticCurveTo(12, shoulderY + 22, 0, shoulderY + 40);
    ctx.quadraticCurveTo(-12, shoulderY + 22, 0, shoulderY + 8);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-14, shoulderY + 30);
    ctx.quadraticCurveTo(0, shoulderY + 12, 14, shoulderY + 30);
    ctx.quadraticCurveTo(0, shoulderY + 24, -14, shoulderY + 30);
    ctx.fill();
  }

  // Arms, by pose.
  const frontX = dir * 24;
  const backX = -dir * 24;
  if (f.state === STATE_BLOCK) {
    limb(ctx, backX * 0.7, shoulderY + 8, frontX + dir * 10, shoulderY + 34, 12, skin);
    limb(ctx, frontX * 0.7, shoulderY + 8, frontX + dir * 16, shoulderY + 30, 12, skin);
    ctx.fillStyle = 'rgba(159, 216, 255, 0.5)';
    rr(ctx, frontX - 6, shoulderY - 2, 16, 62, 8);
    ctx.fill();
  } else if (f.state === STATE_ATTACK && f.move) {
    if (f.move.name === 'jab' || f.move.name === 'airJab') {
      const reach = f.move.name === 'airJab' ? 58 : 62;
      limb(ctx, 0, shoulderY + 10, dir * reach, shoulderY + 6, 13, skin);
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(dir * reach, shoulderY + 6, 10, 0, Math.PI * 2);
      ctx.fill();
      limb(ctx, backX * 0.6, shoulderY + 10, backX - dir * 8, shoulderY + 34, 12, skin);
    } else if (f.move.name === 'kick') {
      limb(ctx, 0, hipY, dir * 78, hipY - 26, 14, dark);
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.arc(dir * 78, hipY - 26, 9, 0, Math.PI * 2);
      ctx.fill();
      limb(ctx, 0, hipY, -legSpread, feet - 2, 13, dark);
      limb(ctx, 0, shoulderY + 10, dir * 26, shoulderY + 30, 12, skin);
      limb(ctx, 0, shoulderY + 10, -dir * 20, shoulderY + 26, 12, skin);
    } else if (f.move.name === 'special') {
      limb(ctx, 0, shoulderY + 10, dir * 40, shoulderY + 2, 12, skin);
      limb(ctx, 0, shoulderY + 14, dir * 38, shoulderY + 26, 12, skin);
      const glow = ctx.createRadialGradient(dir * 52, shoulderY + 12, 2, dir * 52, shoulderY + 12, 30);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, d.specialColor);
      glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(dir * 52, shoulderY + 12, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === STATE_WIN) {
    limb(ctx, 0, shoulderY + 10, dir * 16, shoulderY - 52, 12, skin);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(dir * 16, shoulderY - 52, 10, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, 0, shoulderY + 10, -dir * 20, shoulderY + 34, 12, skin);
  } else {
    // Idle / walk / jump / hit: guard up, fists ready.
    limb(ctx, 0, shoulderY + 10, dir * 26, shoulderY + 26, 12, skin);
    limb(ctx, 0, shoulderY + 10, -dir * 16, shoulderY + 32, 12, skin);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(dir * 26, shoulderY + 26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-dir * 16, shoulderY + 32, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head: face, hair crest, headband.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, headY, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.hair;
  if (d.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(-19, headY - 4);
    ctx.quadraticCurveTo(-22, headY - 26, -8, headY - 30);
    ctx.quadraticCurveTo(-2, headY - 40, 4, headY - 28);
    ctx.quadraticCurveTo(14, headY - 32, 19, headY - 6);
    ctx.quadraticCurveTo(10, headY - 14, 0, headY - 12);
    ctx.quadraticCurveTo(-10, headY - 14, -19, headY - 4);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-19, headY - 2);
    ctx.quadraticCurveTo(-20, headY - 24, 0, headY - 26);
    ctx.quadraticCurveTo(20, headY - 24, 19, headY - 2);
    ctx.quadraticCurveTo(12, headY - 16, 0, headY - 14);
    ctx.quadraticCurveTo(-12, headY - 16, -19, headY - 2);
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 24);
    ctx.quadraticCurveTo(0, headY - 40, 6, headY - 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = d.accent;
  ctx.fillRect(-19, headY - 12, 38, 5);
  ctx.fillStyle = '#1d1226';
  ctx.beginPath();
  ctx.arc(dir * 8, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 8);
  ctx.fill();
  ctx.fillStyle = '#3d1e2e';
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  const fw = Math.max(0, w * frac);
  const fx = flip ? x + w - fw : x;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd23f');
  ctx.fillStyle = frac > 0.25 ? grad : '#ff3b30';
  rr(ctx, fx, y, fw, h, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 2, y + 2, w - 4, 3);
}

function meterBar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(10, 6, 16, 0.85)';
  rr(ctx, x - 2, y - 2, w + 4, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#2a1a2e';
  rr(ctx, x, y, w, 10, 5);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = frac >= 0.5 ? color : '#8a7a9e';
    rr(ctx, x, y, Math.max(10, w * frac), 10, 5);
    ctx.fill();
  }
}

function drawHud(ctx, state) {
  const [a, b] = state.fighters;
  ctx.textBaseline = 'alphabetic';
  // Names and round pips.
  ctx.font = '800 22px "Arial Black", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`P1 · ${a.def.name}`, 60, 46);
  ctx.textAlign = 'right';
  ctx.fillText(`${b.def.name} · P2`, 1220, 46);
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(66 + i * 26, 66, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1214 - i * 26, 66, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Health bars.
  healthBar(ctx, 60, 84, 500, 26, a.health / HEALTH, a.def.color, false);
  healthBar(ctx, 720, 84, 500, 26, b.health / HEALTH, b.def.color, true);
  // Timer.
  ctx.fillStyle = '#1d1226';
  ctx.beginPath();
  ctx.arc(640, 100, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(state.timer))), 640, 112);
  // Meters.
  ctx.textAlign = 'left';
  ctx.font = '800 14px "Arial Black", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('METER', 60, 140);
  ctx.textAlign = 'right';
  ctx.fillText('METER', 1220, 140);
  meterBar(ctx, 60, 148, 240, a.meter / METER_MAX, a.def.color);
  meterBar(ctx, 980, 148, 240, b.meter / METER_MAX, b.def.color);
  // Special ready tags.
  if (a.meter >= 50) {
    ctx.fillStyle = a.def.accent;
    ctx.textAlign = 'left';
    ctx.fillText(`${a.def.specialName.toUpperCase()} READY — H`, 310, 140);
  }
  if (b.meter >= 50) {
    ctx.fillStyle = b.def.accent;
    ctx.textAlign = 'right';
    ctx.fillText(`${b.def.specialName.toUpperCase()} READY — L`, 970, 140);
  }
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10, 6, 16, 0.55)';
  ctx.fillRect(0, 250, VIEW.width, 150);
  ctx.fillStyle = color;
  ctx.font = '900 92px "Arial Black", sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(text, 640, 340);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 26px "Arial Black", sans-serif';
    ctx.fillText(sub, 640, 384);
  }
  ctx.restore();
}

function drawControls(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '700 21px sans-serif';
  ctx.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H special', 640, 560);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · J jab · K kick · L special', 640, 592);
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 24px "Arial Black", sans-serif';
  ctx.fillText('First to 2 rounds · 60 seconds a round · Enter or click to fight', 640, 636);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen) {
      ctx.save();
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      const shakeX = state.combat.shake > 0 ? (Math.random() - 0.5) * state.combat.shake : 0;
      const shakeY = state.combat.shake > 0 ? (Math.random() - 0.5) * state.combat.shake : 0;
      ctx.translate(shakeX, shakeY);
      drawStage(ctx, state.time);

      const [a, b] = state.fighters;
      if (screen === SCREEN_TITLE) {
        drawFighter(ctx, { ...a, x: 300, y: ARENA.floorY, facing: 1, state: 'idle', stateFrame: 0, walkPhase: 0, flash: 0 }, state.time);
        drawFighter(ctx, { ...b, x: 980, y: ARENA.floorY, facing: -1, state: 'idle', stateFrame: 0, walkPhase: 0, flash: 0 }, state.time);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd23f';
        ctx.font = '900 96px "Arial Black", sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 22;
        ctx.fillText('EMBER vs TIDE', 640, 170);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 30px "Arial Black", sans-serif';
        ctx.fillText('A TWO-PLAYER FIGHTING GAME', 640, 216);
        ctx.fillStyle = a.def.accent;
        ctx.font = '700 22px sans-serif';
        ctx.fillText('Ember, the Flame Brawler  ×  Tide, the Wave Guardian', 640, 258);
        drawControls(ctx);
      } else {
        // Projectiles under the fighters, sparks over them.
        for (const p of state.combat.projectiles) {
          const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, p.color);
          g.addColorStop(1, 'rgba(255,122,26,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 26, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        drawFighter(ctx, a, state.time);
        drawFighter(ctx, b, state.time);
        for (const s of state.combat.sparks) {
          ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        drawHud(ctx, state);
        if (state.banner) banner(ctx, state.banner.text, state.banner.sub, state.banner.color);
        if (screen === SCREEN_PAUSED) banner(ctx, 'PAUSED', 'Esc to resume', '#ffffff');
        if (screen === SCREEN_OVER) {
          const winner = state.winner;
          banner(ctx, `${winner.def.name} WINS`, 'Enter or click for a rematch', winner.def.accent);
        }
      }
      ctx.restore();
    },
  };
}
