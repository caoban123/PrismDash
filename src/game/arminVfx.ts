import { ARMIN } from './armin';
import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function seed(n: number): number {
  const value = Math.sin(n * 67.91 + 21.7) * 43513.39;
  return value - Math.floor(value);
}

function mist(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hot: boolean, alpha: number): void {
  const light = ctx.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, hot ? '#fff8e2d9' : '#f1fff2d3');
  light.addColorStop(0.29, hot ? '#ffc19bb2' : '#d3e7dfaa');
  light.addColorStop(0.65, hot ? '#ef734665' : '#a0abae49');
  light.addColorStop(1, hot ? '#aa342c00' : '#70828500');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = light;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function drawArminGrapple(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const move = sim.signature?.movement;
  if (!move?.armin) return;
  const { anchor, hang } = move.armin;
  const p = sim.player;
  const x = p.x + p.size * 0.54 - camera;
  const y = -p.y - p.height * 0.48;
  const t = clamp((move.elapsed - hang) / ARMIN.grapple.travel);
  const extend = clamp(move.elapsed / 0.075);
  ctx.save();
  ctx.globalAlpha = 1 - t ** 5;
  for (const side of [-1, 1]) {
    const tip = x + (anchor.x - camera - x) * extend;
    const tipY = y + (-anchor.y - y) * extend;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + side * 7);
    ctx.quadraticCurveTo((x + tip) / 2, (y + tipY) / 2 + side * (7 + t * 10), tip, tipY + side * 5);
    ctx.strokeStyle = '#111d23';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = side > 0 ? '#f3fff9' : '#a7c6c6';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const s = i / 10;
    mist(ctx, x - 13 - 150 * s * t, y + 7 + s * 24, 8 + 18 * s, false, t * (1 - s) * 0.84);
  }
  ctx.globalAlpha = Math.sin(t * Math.PI) * 0.88;
  ctx.lineWidth = 4.4;
  ctx.strokeStyle = '#2ecc71';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x, y, ARMIN.grapple.radius, 36, side * 0.33, t * TAU + side, t * TAU + side + Math.PI);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#edfff6';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawArminSkill(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('armin-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const left = effect.origin.x - camera;
  const r = effect.shape.radius;
  ctx.save();
  if (material === 'armin-spear' && effect.stage === 'active') {
    const span = Math.min(350, x - left);
    for (let i = 0; i < 14; i++) {
      const s = i / 14;
      mist(ctx, x - s * span, y + (seed(i) - 0.5) * 20 * s, 5 + s * 17, false, (1 - s) * 0.79);
    }
    ctx.globalAlpha = 0.80;
    ctx.strokeStyle = '#bcc8bb';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(left, y + 4);
    ctx.quadraticCurveTo((left + x) * 0.5, y + 35 * t, x - 21, y + 1);
    ctx.stroke();
    ctx.fillStyle = '#e3eee9';
    ctx.fillRect(x - 31, y - 3, 27, 6);
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(x - 16, y - 4, 8, 8);
    ctx.fillStyle = '#fff5c8';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 5);
    ctx.lineTo(x + 10, y);
    ctx.lineTo(x - 8, y + 5);
    ctx.fill();
  } else if (material === 'armin-spear-blast') {
    if (effect.stage === 'warning') {
      ctx.fillStyle = '#d8ebdd';
      ctx.fillRect(x - 21, y - 2, 23, 4);
      ctx.fillStyle = '#2ecc71';
      ctx.fillRect(x - 15, y - 3, 7, 6);
      ctx.strokeStyle = '#ffdc55';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + effect.age * 29;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 15 * Math.cos(a), y + 9 * Math.sin(a));
        ctx.lineTo(x + 29 * Math.cos(a + 0.28), y + 29 * Math.sin(a + 0.28));
        ctx.stroke();
      }
    } else {
      mist(ctx, x, y, r * 1.32, true, 1 - t);
      ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.strokeStyle = '#fff2ce';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.92, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 18; i++) {
        const a = i * 2.39996;
        const d = r * (0.27 + seed(i) * (0.7 + t));
        ctx.fillStyle = i % 3 ? '#ffa36e' : '#fff9db';
        ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2 + seed(i) * 6, 2 + seed(i) * 4);
      }
    }
  } else if (material === 'armin-sweep' && effect.stage === 'active') {
    const reach = Math.min(420, Math.max(64, x - left));
    const arm = ctx.createLinearGradient(x - reach, y + r, x + r, y);
    arm.addColorStop(0, '#71192c00');
    arm.addColorStop(0.50, '#b93b36b3');
    arm.addColorStop(0.81, '#e87353');
    arm.addColorStop(1, '#ffe4af');
    ctx.globalAlpha = Math.min(1, (1 - t) * 3.5);
    ctx.fillStyle = arm;
    ctx.beginPath();
    ctx.moveTo(x - reach, y + 38);
    ctx.bezierCurveTo(x - 132, y - r * 0.8, x + 15, y - r, x + r, y - 12);
    ctx.bezierCurveTo(x + 20, y + 45, x - 80, y + 22, x - reach, y + 52);
    ctx.fill();
    ctx.strokeStyle = '#ffce99';
    ctx.lineWidth = 3;
    ctx.stroke();
    mist(ctx, x + 11, y, r * 1.13, true, (1 - t) * 0.62);
  } else if (material === 'armin-steam') {
    const start = effect.shape.from.x - camera;
    if (effect.stage === 'warning') {
      mist(ctx, start + 5, y, 39 + 22 * effect.age / effect.delay, true, 0.52);
    } else {
      for (let i = 0; i < 25; i++) {
        const s = (i / 25 + t * 0.39) % 1;
        const p = seed(i + 8);
        const dy = (p - 0.5) * r * (0.6 + s * 1.75);
        mist(ctx, start + s * (x - start), y + dy, 17 + p * 36 + s * 35, true, (1 - t * 0.77) * (1 - s * 0.61));
      }
      ctx.globalAlpha = (1 - t) * 0.72;
      ctx.strokeStyle = '#fff5e8';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(start, y + (i - 2.5) * 7);
        ctx.quadraticCurveTo((x + start) * 0.5, y + (i - 2.5) * 24, x, y + (i - 2.5) * 29);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  return true;
}

export function drawArminHeat(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, ground: number): void {
  ctx.save();
  ctx.globalAlpha = Math.min(0.73, sim.invincibleTimer * 1.3);
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#190b18');
  sky.addColorStop(0.48, '#821f27');
  sky.addColorStop(1, '#fe5a22');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, ground);
  for (let i = 0; i < 35; i++) {
    const life = (sim.time * (0.11 + seed(i) * 0.16) + seed(i * 3)) % 1;
    const x = seed(i * 17 + 2) * width - life * 41;
    const y = (1 - life) * ground;
    ctx.globalAlpha = Math.sin(life * Math.PI) * 0.68;
    ctx.fillStyle = i % 4 ? '#ffac7c' : '#fff3d5';
    ctx.fillRect(x, y, 1 + seed(i) * 3, 1 + seed(i + 81) * 2);
  }
  ctx.restore();
}

export function drawArminBurst(
  ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number, camera: number, scale: number, ground: number,
): void {
  const burst = sim.signature?.arminBurst;
  if (!burst) return;
  const age = sim.time - burst.at;
  if (age > 1.32) return;
  const x = (burst.x - camera) * scale;
  const y = ground - burst.y * scale;
  ctx.save();
  if (age < ARMIN.titan.flash) {
    const fade = 1 - age / ARMIN.titan.flash;
    ctx.globalAlpha = fade * 0.70;
    ctx.fillStyle = '#fffdf3';
    ctx.fillRect(0, 0, width, height);
    const bolt: [number, number][] = [[x + 44, -8], [x - 14, y * 0.28], [x + 23, y * 0.47], [x - 10, y * 0.67], [x, y]];
    ctx.beginPath();
    ctx.moveTo(...bolt[0]);
    for (const point of bolt.slice(1)) ctx.lineTo(...point);
    for (const [tint, lineWidth] of [['#ff6b26', 26], ['#ffd700', 14], ['#fffcec', 5]] as const) {
      ctx.strokeStyle = tint;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }
  const t = clamp((age - 0.055) / 1.26);
  const visible = clamp((age - 0.055) / 0.12) * (1 - t);
  const maxR = Math.min(width * 0.36, height * 0.65);
  const swell = Math.sin(Math.PI / 2 * clamp(t * 2.2));
  const cap = Math.max(6, maxR * (0.10 + 0.90 * swell));
  mist(ctx, x, y - 18 - cap * 0.34, cap * 1.5, true, visible * 0.94);
  for (let i = 0; i < 10; i++) {
    const f = i / 10;
    mist(ctx, x + (seed(i * 8) - 0.5) * cap * 0.30, y - f * cap * 1.42, cap * (0.22 + f * 0.16), true, visible * 0.67);
  }
  for (let i = 0; i < 17; i++) {
    const a = i * TAU / 17;
    mist(ctx, x + Math.cos(a) * cap * 0.64, y - cap * 1.35 + Math.sin(a) * cap * 0.28, cap * (0.25 + seed(i) * 0.21), true, visible * 0.85);
  }
  ctx.globalAlpha = visible;
  ctx.strokeStyle = '#ffdb9b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x, ground - 2, Math.max(1, width * t), Math.max(3, 52 * t), 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
