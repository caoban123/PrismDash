import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';
import { drawMaterialDust } from './ultimateMaterialVfx';
import { TANJIRO } from './tanjiro';

type Point = { x: number; y: number };
const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function grain(seed: number): number {
  const value = Math.sin(seed * 61.17 + 8.42) * 30113.814;
  return value - Math.floor(value);
}

function trail(ctx: CanvasRenderingContext2D, points: Point[]): void {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
}

function sample(effect: SkillEffect, sim: SimulationState, t: number, camera: number): Point {
  const p = effect.track(clamp(t), sim)?.to ?? effect.shape.to;
  return { x: p.x - camera, y: -p.y };
}

function ribbon(ctx: CanvasRenderingContext2D, effect: SkillEffect, sim: SimulationState, camera: number, phase: number, water: boolean): void {
  const depth = water ? 0.80 : 0.74;
  const head = sample(effect, sim, phase, camera);
  const tail = sample(effect, sim, Math.max(0, phase - depth), camera);
  const r = effect.shape.radius;
  const light = ctx.createLinearGradient(tail.x, tail.y, head.x + 1, head.y + 1);
  light.addColorStop(0, water ? '#17487000' : '#53131c00');
  light.addColorStop(0.33, water ? '#236cab88' : '#a323286f');
  light.addColorStop(0.73, water ? '#4dc6e9' : '#f56a34');
  light.addColorStop(0.93, water ? '#aaf0fa' : '#ffcd63');
  light.addColorStop(1, water ? '#eafdff' : '#ffefb5');
  const points: Point[] = [];
  for (let i = 0; i <= 36; i += 1) {
    const time = Math.max(0, phase - depth * (1 - i / 36));
    points.push(sample(effect, sim, time, camera));
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = light;
  ctx.globalAlpha = 0.19;
  ctx.lineWidth = r * 1.85;
  trail(ctx, points);
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = r * (water ? 0.88 : 0.76);
  trail(ctx, points);
  ctx.globalAlpha = 0.88;
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = water ? '#edfaff' : '#fff5bc';
  trail(ctx, points.map((point, i) => ({
    x: point.x, y: point.y - r * Math.sin((i / 36) * Math.PI) * 0.26,
  })));
  drawMaterialDust(ctx, tail.x, tail.y + r * 0.48, Math.max(16, head.x - tail.x), r * 0.63, phase * 0.36, water ? 0.25 : 0.39);
  ctx.globalAlpha = 1;

  for (let i = 0; i < 26; i += 1) {
    const t = Math.max(0, phase - (i / 26) * depth);
    const p = sample(effect, sim, t, camera);
    const side = i % 2 ? -1 : 1;
    const breath = Math.sin((t * 8.6 + i * 0.47) * Math.PI);
    const up = r * (0.17 + grain(i + 9) * 0.98);
    const x = p.x - grain(i * 17) * r * 0.48;
    const y = p.y + side * up * (0.65 + breath * 0.22);
    ctx.globalAlpha = (0.22 + grain(i * 11) * 0.52) * (1 - i / 38);
    ctx.fillStyle = water ? (i % 4 === 0 ? '#d7faff' : '#70d6ec') : (i % 3 === 0 ? '#fff2ad' : '#ff813a');
    ctx.beginPath();
    if (water) ctx.ellipse(x, y, 1.9 + grain(i + 75) * 3, 1.1 + grain(i + 5) * 1.7, 0.25, 0, TAU);
    else {
      ctx.moveTo(x - 5, y + 1); ctx.lineTo(x + 4, y - 4); ctx.lineTo(x + 1, y + 2); ctx.closePath();
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function waterCrest(ctx: CanvasRenderingContext2D, p: Point, r: number, phase: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  const light = ctx.createLinearGradient(-r * 1.45, 0, r, 0);
  light.addColorStop(0, '#307bb900'); light.addColorStop(0.52, '#66dce6'); light.addColorStop(1, '#e8ffff');
  ctx.lineWidth = 3;
  ctx.strokeStyle = light;
  ctx.beginPath();
  ctx.moveTo(-r * 1.7, r * 0.48);
  ctx.bezierCurveTo(-r * 1.32, -r * 0.45, -r * 0.88, -r * 0.83, -r * 0.28, -r * 0.53);
  ctx.bezierCurveTo(r * 0.18, -r * 0.96, r * 0.34, -r * 0.75, r * 0.69, -r * 0.32);
  ctx.quadraticCurveTo(r * 0.80, -r * 0.28, r * 1.0, -r * 0.14);
  ctx.quadraticCurveTo(r * 0.51, r * 0.11, r * 0.12, r * 0.04);
  ctx.quadraticCurveTo(r * 0.05, r * 0.31, r * 0.65, r * 0.30);
  ctx.stroke();
  ctx.fillStyle = '#f9ffff';
  ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.37, 2 + phase, 0, TAU); ctx.fill();
  ctx.restore();
}

function sunEdge(ctx: CanvasRenderingContext2D, p: Point, radius: number, t: number, rise: boolean): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(rise ? -0.54 : -0.17);
  const aura = ctx.createRadialGradient(0, 0, radius * 0.23, 0, 0, radius * 2);
  aura.addColorStop(0, '#ffab45a6'); aura.addColorStop(0.52, '#ed533f40'); aura.addColorStop(1, '#7d171a00');
  ctx.fillStyle = aura;
  ctx.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4);
  const start = -Math.PI * (rise ? 0.94 : 0.26) + t * (rise ? 0.72 : 2.5);
  const sweep = rise ? Math.PI * 1.22 : TAU * 0.83;
  for (const [width, tint, alpha] of [[12, '#c6322c', 0.68], [6, '#ff8032', 0.96], [2.5, '#fff2ad', 0.98]] as const) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.strokeStyle = tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.02, radius * (rise ? 0.87 : 0.73), 0, start, start + sweep);
    ctx.stroke();
  }
  for (let i = 0; i < 13; i += 1) {
    const a = start + sweep * i / 13;
    const r = radius * (0.88 + grain(i + 4) * 0.27);
    ctx.globalAlpha = 0.42 + grain(i + 63) * 0.46;
    ctx.fillStyle = i % 3 ? '#ef632a' : '#ffe691';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.13) * r, Math.sin(a - 0.13) * r * 0.73);
    ctx.quadraticCurveTo(Math.cos(a + 0.07) * (r + 10), Math.sin(a + 0.07) * (r + 10) * 0.73,
      Math.cos(a + 0.22) * (r + 15 + grain(i) * 14), Math.sin(a + 0.22) * (r + 15 + grain(i) * 14) * 0.73);
    ctx.lineTo(Math.cos(a + 0.09) * (r - 3), Math.sin(a + 0.09) * (r - 3) * 0.73);
    ctx.fill();
  }
  ctx.restore();
}

function drawDawn(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): void {
  const { travelFraction, radius } = TANJIRO.dawn;
  const start = sample(effect, sim, 0, camera);
  if (effect.stage === 'warning') {
    const charge = clamp(effect.age / effect.delay);
    const sunRadius = radius * (0.40 + charge * 0.82);
    const glow = ctx.createRadialGradient(start.x, start.y, 0, start.x, start.y, sunRadius * 1.8);
    glow.addColorStop(0, '#fff0b993');
    glow.addColorStop(0.43, '#ff922c50');
    glow.addColorStop(1, '#b91e1700');
    ctx.globalAlpha = charge;
    ctx.fillStyle = glow;
    ctx.fillRect(start.x - sunRadius * 1.8, start.y - sunRadius * 1.8, sunRadius * 3.6, sunRadius * 3.6);
    ctx.lineWidth = 2 + 2 * charge;
    ctx.strokeStyle = '#ffc56a';
    ctx.beginPath();
    ctx.arc(start.x, start.y, sunRadius, -Math.PI / 2, -Math.PI / 2 + charge * TAU);
    ctx.stroke();
    return;
  }

  const t = clamp((effect.age - effect.delay) / effect.duration);
  const tip = sample(effect, sim, t, camera);
  const fade = 1 - clamp((t - travelFraction) / (1 - travelFraction));
  const wake = Array.from({ length: 41 }, (_, i) => sample(effect, sim, Math.min(t, travelFraction) * i / 40, camera));
  const light = ctx.createLinearGradient(start.x, start.y, tip.x + 1, tip.y);
  light.addColorStop(0, '#6e1a1900');
  light.addColorStop(0.45, '#c94520');
  light.addColorStop(0.82, '#f69337');
  light.addColorStop(1, '#ffe6a3');
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [width, opacity] of [[88, 0.14], [45, 0.28], [14, 0.72], [2, 0.94]] as const) {
    ctx.globalAlpha = fade * opacity;
    ctx.lineWidth = width;
    ctx.strokeStyle = width === 2 ? '#fff0bf' : light;
    trail(ctx, wake);
  }

  for (let i = 0; i < 46; i += 1) {
    const seed = grain(i * 7);
    const p = wake[Math.floor(seed * 40)];
    const x = p.x - 64 * t * grain(i + 40);
    const y = p.y - (9 + grain(i + 71) * 126) * (0.24 + t);
    ctx.globalAlpha = (0.26 + seed * 0.61) * (1 - t);
    ctx.strokeStyle = i % 4 ? '#ff8034' : '#fff3ca';
    ctx.lineWidth = 0.8 + seed * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (4 + seed * 27), y + 5 + seed * 10);
    ctx.stroke();
  }

  ctx.translate(tip.x, tip.y);
  const corona = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.45);
  corona.addColorStop(0, '#ffe8aba0');
  corona.addColorStop(0.46, '#f5813949');
  corona.addColorStop(1, '#c72d1900');
  ctx.globalAlpha = fade;
  ctx.fillStyle = corona;
  ctx.fillRect(-radius * 1.45, -radius * 1.45, radius * 2.9, radius * 2.9);
  const edge = ctx.createLinearGradient(0, -radius, 0, radius);
  edge.addColorStop(0, '#87192200');
  edge.addColorStop(0.16, '#e9542a');
  edge.addColorStop(0.49, '#fff5c9');
  edge.addColorStop(0.79, '#ffb847');
  edge.addColorStop(1, '#a8251600');
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.75, -radius);
  ctx.bezierCurveTo(radius * 1.32, -radius * 0.77, radius * 1.24, radius * 0.77, -radius * 0.74, radius);
  ctx.bezierCurveTo(radius * 0.57, radius * 0.59, radius * 0.57, -radius * 0.55, -radius * 0.75, -radius);
  ctx.fill();
}

export function drawTanjiroSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (sim.signature?.skinId !== 'tanjiro' || !material?.startsWith('tanjiro-')) return false;
  const water = material === 'tanjiro-water';
  const rise = material === 'tanjiro-rise';
  ctx.save();
  if (material === 'tanjiro-dawn') {
    drawDawn(ctx, sim, effect, camera);
  } else if (effect.stage === 'warning') {
    const guide = Array.from({ length: 15 }, (_, i) => sample(effect, sim, i / 14, camera));
    ctx.globalAlpha = rise && effect.age < TANJIRO.sun.charge ? 0.33 : 0.73;
    ctx.strokeStyle = water ? '#a5edff' : rise ? '#ffbd78' : '#ff8554';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 7]);
    trail(ctx, guide);
  } else {
    const t = clamp((effect.age - effect.delay) / effect.duration);
    const tip = { x: effect.shape.to.x - camera, y: -effect.shape.to.y };
    ribbon(ctx, effect, sim, camera, t, water);
    if (water) waterCrest(ctx, tip, effect.shape.radius, t);
    else sunEdge(ctx, tip, effect.shape.radius, t, rise);
  }
  ctx.restore();
  return true;
}

export function drawTanjiroEmbers(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const runtime = sim.signature;
  if (runtime?.skinId !== 'tanjiro' || sim.invincibleTimer <= 0) return;
  const p = sim.player;
  const x = p.x + p.size * 0.55 - camera;
  const y = -p.y - p.height * 0.64;
  const time = sim.time;
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 11; i += 1) {
    const cycle = (time * (0.68 + grain(i) * 0.24) + grain(i * 13)) % 1;
    const dx = Math.sin(i * 2.21 + time * 1.9) * (22 + cycle * 10);
    const dy = 17 - cycle * 45;
    const r = 1.1 + grain(i + 17) * 1.8;
    ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.56;
    ctx.fillStyle = i % 4 ? '#ff8850' : '#fff0ad';
    ctx.beginPath(); ctx.ellipse(dx, dy, r * 0.68, r, -0.3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
