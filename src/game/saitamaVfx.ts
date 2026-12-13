import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';
import { SAITAMA } from './saitama';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function noise(seed: number): number {
  const x = Math.sin(seed * 62.235 + 5.8) * 41637.89;
  return x - Math.floor(x);
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, alpha: number): void {
  const paint = ctx.createLinearGradient(x - width, y - height, x + width, y + height);
  paint.addColorStop(0, '#76504b00');
  paint.addColorStop(0.52, '#efbd9868');
  paint.addColorStop(0.82, '#ffe1b9');
  paint.addColorStop(1, '#fffdf2');
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = paint;
  ctx.lineWidth = Math.min(8, height * 0.23);
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, -0.15, -Math.PI * 0.86, Math.PI * 0.84);
  ctx.stroke();
}

function drawCombo(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, t: number): void {
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const trail = ctx.createLinearGradient(x - 117, y, x + 24, y);
  trail.addColorStop(0, '#a22d2200');
  trail.addColorStop(0.56, '#d9533d83');
  trail.addColorStop(1, '#fff1cc');
  ctx.globalAlpha = Math.min(1, (1 - t) * 4.8);
  ctx.strokeStyle = trail;
  for (let i = 0; i < 6; i++) {
    const offset = (i - 2.5) * 7;
    ctx.lineWidth = 1 + (i % 3) * 1.7;
    ctx.beginPath();
    ctx.moveTo(x - 93 - noise(i) * 31, y + offset * 1.3);
    ctx.lineTo(x + 19, y + offset * 0.72);
    ctx.stroke();
  }
  ctx.fillStyle = '#9a2927';
  ctx.beginPath();
  ctx.moveTo(x - 23, y + 11);
  ctx.lineTo(x - 11, y - 11);
  ctx.lineTo(x + 10, y - 15);
  ctx.quadraticCurveTo(x + 23, y - 10, x + 23, y + 4);
  ctx.quadraticCurveTo(x + 18, y + 14, x + 1, y + 15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ff9a74';
  ctx.lineWidth = 2;
  ctx.stroke();
  ring(ctx, x + 14, y, 12 + t * 12, 22 + t * 8, (1 - t) * 0.86);
}

function pressure(ctx: CanvasRenderingContext2D, effect: SkillEffect, sim: SimulationState, camera: number, t: number): void {
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const tail = effect.track(Math.max(0, t - 0.38), sim)?.to ?? effect.origin;
  const left = tail.x - camera - 30;
  const r = effect.shape.radius;
  const fade = Math.min(1, (1 - t) * 3.8);
  const wash = ctx.createLinearGradient(left, y, x + r, y);
  wash.addColorStop(0, '#88392800');
  wash.addColorStop(0.56, effect.material === 'saitama-serious-powered' ? '#f05f4352' : '#c1704948');
  wash.addColorStop(0.89, '#ffe5bfbd');
  wash.addColorStop(1, '#ffffff00');
  ctx.globalAlpha = fade;
  ctx.fillStyle = wash;
  ctx.beginPath();
  ctx.moveTo(left, y);
  ctx.quadraticCurveTo(x - r * 1.6, y - r * 0.48, x, y - r);
  ctx.quadraticCurveTo(x + r * 1.9, y, x, y + r);
  ctx.quadraticCurveTo(x - r * 1.5, y + r * 0.48, left, y);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ring(ctx, x - i * r * 0.43, y, r * (0.28 + i * 0.023), r * (0.98 - i * 0.14), fade * (0.97 - i * 0.14));
  }
  for (let i = 0; i < 31; i++) {
    const p = noise(i + 9);
    const yy = y + (noise(i * 3.1) - 0.5) * r * 2.27;
    const end = x + r * 0.32 - p * (x - left);
    ctx.globalAlpha = fade * (0.25 + p * 0.59);
    ctx.strokeStyle = i % 3 ? '#fff2d9' : '#ed9069';
    ctx.lineWidth = 0.9 + p * 2.7;
    ctx.beginPath();
    ctx.moveTo(end - 36 - p * 114, yy);
    ctx.lineTo(end, yy);
    ctx.stroke();
  }
}

function drawTerrain(ctx: CanvasRenderingContext2D, effect: SkillEffect, sim: SimulationState, camera: number, t: number): void {
  const tip = effect.shape.to.x - camera;
  const span = (effect.track(1, sim)?.to.x ?? effect.shape.to.x) - effect.origin.x;
  const r = effect.shape.radius;
  const fly = SAITAMA.flip.travel / (SAITAMA.flip.travel + SAITAMA.flip.linger);
  const tail = Math.max(effect.origin.x - camera, tip - 510);
  const glow = ctx.createLinearGradient(tail - 1, 0, tip + r, 0);
  glow.addColorStop(0, '#8b402800');
  glow.addColorStop(0.56, '#af543c75');
  glow.addColorStop(0.84, '#f5a771ab');
  glow.addColorStop(1, '#fff4ce00');
  ctx.globalAlpha = (1 - t) * 0.95;
  ctx.fillStyle = glow;
  ctx.fillRect(tail, -22, tip + r - tail, 33);
  for (let i = 0; i < 27; i++) {
    const p = noise(i + 5);
    const order = i / 27;
    const local = clamp((t - order * fly) * 2.3);
    if (local === 0) continue;
    const height = (52 + p * 152) * Math.sin(local * Math.PI);
    const x = effect.origin.x - camera + order * span + local * 72;
    const width = 7 + p * 32;
    ctx.save();
    ctx.translate(x, -height);
    ctx.rotate(p * 2 - 1 + local * 2);
    ctx.globalAlpha = Math.min((1 - local) * 1.7, local * 7);
    ctx.fillStyle = p > 0.53 ? '#774236' : '#523237';
    ctx.strokeStyle = p > 0.68 ? '#ffd6a0' : '#c08264';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-width * 0.7, width * 0.13);
    ctx.lineTo(width * 0.19, -width * 0.47);
    ctx.lineTo(width * 0.71, -width * 0.24);
    ctx.lineTo(width * 0.44, width * 0.40);
    ctx.lineTo(-width * 0.35, width * 0.50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ring(ctx, tip, -effect.shape.to.y, r * 0.46, r * 0.87, (1 - t) * 0.86);
}

export function drawSaitamaSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('saitama-')) return false;
  const combo = material === 'saitama-combo';
  ctx.save();
  if (effect.stage === 'warning') {
    if (!combo) {
      const t = clamp(effect.age / effect.delay);
      const x = effect.origin.x - camera;
      const y = -effect.origin.y;
      ring(ctx, x, y, 10 + t * 22, 16 + t * 36, t * 0.76);
      ring(ctx, x - 13, y, 18 + t * 25, 22 + t * 28, t * 0.42);
    }
  } else {
    const t = clamp((effect.age - effect.delay) / effect.duration);
    if (combo) drawCombo(ctx, effect, camera, t);
    else if (material === 'saitama-flip') drawTerrain(ctx, effect, sim, camera, t);
    else pressure(ctx, effect, sim, camera, t);
  }
  ctx.restore();
  return true;
}

export function drawSaitamaFocus(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const x = p.x + p.size * 0.5 - camera;
  const y = -p.y - p.height * 0.47;
  ctx.save();
  const fade = Math.min(0.78, sim.invincibleTimer);
  for (let i = 0; i < 11; i++) {
    const t = (sim.time * 1.3 + noise(i)) % 1;
    const angle = TAU * noise(i * 6.1);
    const dx = Math.cos(angle) * (18 + t * 36);
    const dy = Math.sin(angle) * (16 + t * 31);
    ctx.globalAlpha = fade * Math.sin(t * Math.PI);
    ctx.strokeStyle = i % 4 ? '#fff3d8' : '#ea6a46';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx * 1.3 - 5, y + dy * 1.22);
    ctx.stroke();
  }
  ctx.restore();
}
