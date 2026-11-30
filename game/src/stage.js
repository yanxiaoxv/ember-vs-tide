// The stage: a rooftop dojo at sunset, drawn in flat vector shapes. The sky, the sun,
// the far rooftops and the lanterns never move; the floor and its boards ground the fight.
import { ARENA, STAGE, VIEW } from './config.js';

function sky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, STAGE.skyTop);
  g.addColorStop(0.45, STAGE.skyMid);
  g.addColorStop(0.75, STAGE.skyLow);
  g.addColorStop(1, '#3a1c40');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function sun(ctx) {
  const x = 640;
  const y = 330;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 190);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
  glow.addColorStop(0.5, 'rgba(255, 150, 80, 0.28)');
  glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 200, y - 200, 400, 400);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(x, y, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 122, 26, 0.55)';
  ctx.fillRect(x - 64, y + 8, 128, 7);
  ctx.fillRect(x - 64, y + 26, 128, 7);
}

function farRoofs(ctx) {
  ctx.fillStyle = '#4a2350';
  const roofs = [
    [0, 470, 260, 130], [220, 500, 300, 100], [480, 460, 280, 140],
    [720, 495, 300, 105], [980, 470, 300, 130],
  ];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x + w / 2, y - 42);
    ctx.lineTo(x + w + 14, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffd682';
  for (const [x, y] of [[120, 520], [330, 540], [560, 510], [830, 535], [1080, 520]]) {
    ctx.fillRect(x, y, 10, 14);
    ctx.fillRect(x + 26, y + 22, 10, 14);
  }
}

function lantern(ctx, x, y, sway) {
  ctx.strokeStyle = '#2a1420';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y - 78);
  ctx.lineTo(x, y - 26);
  ctx.stroke();
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.fillStyle = '#ff5a2a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-22, -6, 44, 5);
  ctx.fillRect(-22, 8, 44, 5);
  ctx.fillStyle = '#2a1420';
  ctx.fillRect(-8, -32, 16, 6);
  ctx.fillRect(-8, 26, 16, 6);
  ctx.restore();
}

function floor(ctx, time) {
  ctx.fillStyle = '#241226';
  ctx.fillRect(0, ARENA.floorY, VIEW.width, VIEW.height - ARENA.floorY);
  ctx.fillStyle = '#3a1e30';
  ctx.fillRect(0, ARENA.floorY, VIEW.width, 10);
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.16)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floorY + 10);
    ctx.lineTo(x - 26, VIEW.height);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 210, 63, 0.10)';
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floorY + 58);
  ctx.lineTo(VIEW.width, ARENA.floorY + 58);
  ctx.stroke();
  const sway = Math.sin(time * 0.9) * 4;
  lantern(ctx, 70, ARENA.floorY + 6, sway);
  lantern(ctx, 1210, ARENA.floorY + 6, -sway);
}

export function drawStage(ctx, time) {
  sky(ctx);
  sun(ctx);
  farRoofs(ctx);
  floor(ctx, time);
}
