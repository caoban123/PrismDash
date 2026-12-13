import { STEVE } from './steve';
import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function seed(i: number): number {
  const n = Math.sin(i * 58.13 + 6.1) * 41753.93;
  return n - Math.floor(n);
}

function square(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tint: string): void {
  ctx.fillStyle = tint;
  ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}

function cube(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, scale: number, lit: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.65);
  ctx.scale(scale, scale);
  ctx.fillStyle = lit ? '#fff9e9' : '#ef4444';
  ctx.fillRect(-14, -14, 28, 28);
  ctx.fillStyle = lit ? '#e8c7b9' : '#991b1b';
  ctx.fillRect(14, -10, 7, 24);
  ctx.fillStyle = lit ? '#ffffff' : '#f98a67';
  ctx.fillRect(-11, -17, 29, 4);
  ctx.fillStyle = '#fff5dd';
  ctx.fillRect(-14, -3, 28, 12);
  ctx.fillStyle = '#341d24';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 9px monospace';
  ctx.fillText('TNT', 0, 3);
  ctx.strokeStyle = '#431d28';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(-14, -14, 28, 28);
  ctx.restore();
}

function drawFlight(
  ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number, t: number,
): void {
  const tip = effect.shape.to;
  for (let i = 0; i < 15; i++) {
    const phase = Math.max(0, t - i * 0.029);
    const at = effect.track(phase, sim)?.to ?? tip;
    const n = seed(i * 6);
    ctx.globalAlpha = 0.68 * (1 - i / 15) * Math.min(1, t * 8);
    square(ctx, at.x - camera - (n - 0.4) * 16, -at.y + (n - 0.32) * 26 - i * 1.1,
      5 + Math.floor(n * 8 + i * 0.38), i % 3 ? '#c7cdd3' : '#f0f3f4');
  }
  ctx.globalAlpha = 1;
  cube(ctx, tip.x - camera, -tip.y, t * 6, 0.88, false);
}

function drawBlast(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, lightning: boolean): void {
  if (lightning && t < 0.39) {
    ctx.globalAlpha = 1 - t / 0.39;
    ctx.beginPath();
    ctx.moveTo(x - 49, y - 1250);
    ctx.lineTo(x + 48, y - 365);
    ctx.lineTo(x - 31, y - 211);
    ctx.lineTo(x + 23, y - 89);
    ctx.lineTo(x, y);
    for (const [color, width] of [['#2563eb', 21], ['#7dd3fc', 12], ['#f3feff', 4]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  const count = lightning ? 36 : 26;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.4;
    const n = seed(i + 20);
    const outward = r * (0.22 + n * 0.84) * Math.sin(Math.PI * 0.5 * t);
    const px = x + Math.cos(angle) * outward;
    const py = y + Math.sin(angle) * outward * 0.76 - 35 * t;
    ctx.globalAlpha = (1 - t) ** 0.9 * (0.52 + n * 0.44);
    square(ctx, px, py, 9 + n * 15 + t * 16, i % 5 === 0 ? '#ffbc6b' : i % 2 ? '#f5f0e6' : '#abb3bd');
    if (i % 4 === 0) square(ctx, px + n * 19, py - n * 18, 4 + n * 6, '#f47b3c');
  }
  ctx.globalAlpha = 1 - t;
  ctx.strokeStyle = lightning ? '#c8f3ff' : '#fff0d2';
  ctx.lineWidth = 3;
  const s = r * (0.10 + t * (lightning ? 1.35 : 0.94));
  ctx.strokeRect(x - s, y - s * 0.62, s * 2, s * 1.24);
}

function drawFill(ctx: CanvasRenderingContext2D, left: number, right: number, y: number, height: number, fading: number, active: boolean): void {
  const span = right - left;
  const top = y - height;
  const bottom = y + height;
  ctx.globalAlpha = active ? 1 - fading : 0.58 + fading * 0.42;
  const grid = ctx.createLinearGradient(left, 0, right, 0);
  grid.addColorStop(0, '#22d3ee');
  grid.addColorStop(0.72, '#78f1ff');
  grid.addColorStop(1, '#f0fdff');
  ctx.strokeStyle = grid;
  ctx.fillStyle = active ? '#e7fbff31' : '#1a8ea12d';
  ctx.fillRect(left, top, span, height * 2);
  ctx.lineWidth = 2.4;
  ctx.strokeRect(left, top, span, height * 2);
  ctx.strokeRect(left + 17, top - 14, span, height * 2);
  ctx.beginPath();
  for (const x of [left, right]) {
    for (const yy of [top, bottom]) {
      ctx.moveTo(x, yy);
      ctx.lineTo(x + 17, yy - 14);
    }
  }
  ctx.lineWidth = 1;
  for (let x = left + 72; x < right; x += 72) {
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
  }
  for (let yy = top + 47; yy < bottom; yy += 47) {
    ctx.moveTo(left, yy);
    ctx.lineTo(right, yy);
  }
  ctx.stroke();
  ctx.fillStyle = '#dcffff';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('/fill air', left + 9, top - 21);
}

export function drawSteveSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('steve-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const start = effect.origin.x - camera;
  ctx.save();
  if (material === 'steve-pickaxe') {
    const reach = (x - start) * Math.min(1, 0.16 + t * 2.4);
    const fx = ctx.createLinearGradient(start, y, start + Math.max(1, reach), y);
    fx.addColorStop(0, '#25728c00');
    fx.addColorStop(0.55, '#22d3eea4');
    fx.addColorStop(0.87, '#f2ffff');
    fx.addColorStop(1, '#bda7f8');
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = fx;
    ctx.beginPath();
    ctx.moveTo(start, y + 37);
    ctx.lineTo(start + reach * 0.44, y - 13);
    ctx.lineTo(start + reach * 0.73, y - 13);
    ctx.lineTo(start + reach, y - 55);
    ctx.lineTo(start + reach, y - 37);
    ctx.lineTo(start + reach * 0.59, y + 24);
    ctx.closePath();
    ctx.fill();
    ctx.translate(start - 12, y + 7);
    ctx.rotate(-0.70 + 1.95 * Math.min(1, t * 2.5));
    ctx.fillStyle = '#553326';
    ctx.fillRect(-3, -32, 6, 44);
    ctx.fillStyle = '#b98b6c';
    ctx.fillRect(-1, -30, 2, 39);
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(-17, -34, 33, 8);
    ctx.fillRect(-18, -28, 7, 12);
    ctx.fillRect(11, -29, 7, 12);
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(-15, -35, 29, 4);
    ctx.fillRect(-17, -31, 4, 11);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(-5 + Math.floor(12 * t), -34, 5, 5);
    ctx.fillRect(12, -27, 4, 7);
  } else if (material === 'steve-fill') {
    drawFill(ctx, start, x, y, effect.shape.radius, effect.stage === 'warning' ? effect.age / effect.delay : t, effect.stage === 'active');
  } else if (material === 'steve-tnt' || material === 'steve-summon') {
    if (effect.stage === 'active') drawFlight(ctx, sim, effect, camera, t);
    else cube(ctx, start, -effect.origin.y, 0, 0.54 + effect.age / effect.delay * 0.24, false);
  } else if (effect.stage === 'warning') {
    const charge = clamp(effect.age / effect.delay);
    cube(ctx, x, y, 0, 0.9 + charge * 0.68, charge > 0.22 && charge < 0.55 || charge > 0.81);
  } else {
    drawBlast(ctx, x, y, effect.shape.radius, t, material === 'steve-lightning');
  }
  ctx.restore();
  return true;
}

export function drawSteveWorld(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const runtime = sim.signature;
  if (runtime?.skinId !== 'steve-miner') return;
  ctx.save();
  for (const crack of runtime.steveCracks ?? []) {
    const t = clamp((sim.time - crack.at) / STEVE.pickaxe.crack);
    const x = crack.x - camera;
    const y = -crack.y;
    ctx.globalAlpha = 0.90 - t * 0.28;
    ctx.strokeStyle = '#fffde8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - crack.w * 0.42, y - crack.h * 0.35);
    ctx.lineTo(x - crack.w * 0.14, y - crack.h * 0.06);
    ctx.lineTo(x + crack.w * 0.03, y - crack.h * 0.13);
    ctx.lineTo(x + crack.w * 0.37, y + crack.h * 0.31);
    ctx.moveTo(x + crack.w * 0.03, y - crack.h * 0.13);
    ctx.lineTo(x + crack.w * 0.16, y - crack.h * 0.35);
    ctx.stroke();
  }
  for (const [i, orb] of (runtime.steveXp ?? []).entries()) {
    const tint = (Math.floor(sim.time * 16 + i) % 3) === 0 ? '#e5f970' : '#84cc16';
    ctx.globalAlpha = 0.28;
    square(ctx, orb.x - camera, -orb.y, 11, '#65a30d');
    ctx.globalAlpha = 1;
    square(ctx, orb.x - camera, -orb.y, 6, tint);
    square(ctx, orb.x - camera - 0.9, -orb.y - 1.1, 2, '#f7ffd2');
  }
  ctx.restore();
}

export function drawSteveCreative(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  const start = sim.signature?.steveCreativeAt;
  if (start === undefined || sim.time - start >= STEVE.creative.intro) return;
  const t = clamp((sim.time - start) / STEVE.creative.intro);
  const fade = 1 - clamp((t - 0.79) / 0.21);
  const size = Math.max(10, Math.min(18, width / 39));
  const x = 16;
  const y = height * 0.62;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = `bold ${size}px monospace`;
  const msg = t < 0.36 ? '/gamemode creative' : 'Đã đặt chế độ chơi thành Sáng Tạo';
  const w = ctx.measureText(msg).width;
  ctx.fillStyle = '#120f19dd';
  ctx.fillRect(x, y, w + 25, size * 1.7);
  ctx.fillStyle = '#84cc16';
  ctx.fillRect(x, y, 3, size * 1.7);
  ctx.fillStyle = '#f5f6e9';
  ctx.fillText(msg, x + 10, y + size * 1.14);
  ctx.restore();
}
