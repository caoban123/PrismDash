import { getObstacleDynamicY } from './physics';
import type { SkillEffect } from './signatureSkills';
import { TANJIRO } from './tanjiro';
import type { SimulationState } from './types';

type Point = { x: number; y: number };
const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const water = { ink: '#0f172a', side: '#0369a1', main: '#0ea5e9', crest: '#7dd3fc', foam: '#f0f9ff' };
const sun = { ink: '#541022', side: '#b91c1c', main: '#f97316', crest: '#f59e0b', foam: '#fff2ba' };
type Palette = typeof water;

function grain(seed: number): number {
  const value = Math.sin(seed * 61.17 + 8.42) * 30113.814;
  return value - Math.floor(value);
}

function sample(effect: SkillEffect, sim: SimulationState, t: number, camera: number): Point {
  const p = effect.track(clamp(t), sim)?.to ?? effect.shape.to;
  return { x: p.x - camera, y: -p.y };
}

function strokeRibbon(ctx: CanvasRenderingContext2D, points: Point[], offset = 0): void {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y + offset);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y + offset);
  ctx.stroke();
}

function spray(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, age: number, fire: boolean): void {
  const p = fire ? sun : water;
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39996;
    const n = grain(i + 41);
    const px = x + Math.cos(a) * r * (0.6 + n * 0.52);
    const py = y + Math.sin(a) * r * 0.83;
    const size = 1.3 + n * 4.4;
    ctx.fillStyle = i % 3 ? p.foam : p.crest;
    ctx.beginPath();
    if (fire) {
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + 5, py - size, px + 9 + age * 12, py - size * 3);
      ctx.lineTo(px + size, py + size);
      ctx.closePath();
    } else {
      ctx.ellipse(px, py, size * 1.34, Math.max(1, size * 0.56), a + age * 2, 0, TAU);
    }
    ctx.fill();
  }
}

function wheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, fire: boolean): void {
  const p = fire ? sun : water;
  const a = t * TAU * 1.72 - Math.PI * 0.73;
  const sweep = Math.PI * 1.74;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  ctx.lineCap = 'round';
  const colors = [[r * 0.36, p.ink, 0], [r * 0.28, p.side, 0], [r * 0.17, p.main, -0.05], [r * 0.07, p.foam, -0.11]] as const;
  for (const [width, color, shift] of colors) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, r * shift, r, r * 0.81, 0, a, a + sweep);
    ctx.stroke();
  }
  for (let i = 0; i < 11; i++) {
    const angle = a + i * sweep / 10;
    const flare = r * (0.15 + grain(i * 6) * 0.18);
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = i % 2 ? p.foam : p.crest;
    ctx.beginPath();
    ctx.moveTo(r * 0.82, 1);
    ctx.quadraticCurveTo(r * 1.04, -r * 0.12, r + flare, r * 0.02);
    ctx.quadraticCurveTo(r * 1.04, r * 0.04 + flare * 0.54, r * 0.90, r * 0.13);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  spray(ctx, 0, 0, r * 1.2, t, fire);
  ctx.restore();
}

function drawDragonHead(ctx: CanvasRenderingContext2D, r: number, p: Palette): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(2.5, r * 0.065);
  ctx.strokeStyle = p.ink;
  const crest = ctx.createLinearGradient(-r, -r, r, r);
  crest.addColorStop(0, p.side);
  crest.addColorStop(0.48, p.main);
  crest.addColorStop(1, p.foam);
  ctx.fillStyle = crest;
  ctx.beginPath();
  ctx.moveTo(-r * 1.27, r * 0.23);
  ctx.quadraticCurveTo(-r * 0.62, -r * 0.25, -r * 0.57, -r * 0.53);
  ctx.lineTo(-r * 0.97, -r * 1.04);
  ctx.quadraticCurveTo(-r * 0.58, -r * 0.99, -r * 0.26, -r * 0.62);
  ctx.lineTo(-r * 0.10, -r * 1.03);
  ctx.lineTo(r * 0.03, -r * 0.54);
  ctx.quadraticCurveTo(r * 0.42, -r * 0.52, r * 0.49, -r * 0.28);
  ctx.lineTo(r * 0.96, -r * 0.24);
  ctx.quadraticCurveTo(r * 1.16, 0, r * 0.80, r * 0.10);
  ctx.lineTo(r * 0.42, r * 0.12);
  ctx.quadraticCurveTo(r * 0.49, r * 0.38, r * 0.82, r * 0.28);
  ctx.quadraticCurveTo(r * 0.75, r * 0.56, r * 0.32, r * 0.54);
  ctx.quadraticCurveTo(-r * 0.27, r * 0.53, -r * 0.65, r * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = p.foam;
  ctx.beginPath();
  ctx.moveTo(r * 0.27, -r * 0.33);
  ctx.lineTo(r * 0.46, -r * 0.21);
  ctx.lineTo(r * 0.09, -r * 0.19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = p.ink;
  ctx.beginPath();
  ctx.arc(r * 0.29, -r * 0.23, r * 0.045, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = p.foam;
  ctx.lineWidth = Math.max(1.5, r * 0.034);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(r * 0.71, -0.02 * r);
    ctx.bezierCurveTo(r * 0.92, side * r * 0.36, r * 1.23, side * r * 0.43, r * 1.38, side * r * 0.23);
    ctx.stroke();
  }
}

function dragon(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number, fire: boolean): void {
  const p = fire ? sun : water;
  if (effect.stage === 'warning') {
    const t = clamp(effect.age / effect.delay);
    const first = sample(effect, sim, 0, camera);
    wheel(ctx, first.x, first.y, 13 + t * 35, t * 0.3, fire);
    return;
  }
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const r = effect.shape.radius;
  const points = Array.from({ length: 19 }, (_, i) => sample(effect, sim, t - (18 - i) * 0.031, camera));
  const tail = points[0];
  const head = points[18];
  const prev = points[17];
  const flow = ctx.createLinearGradient(tail.x, tail.y, head.x + 1, head.y);
  flow.addColorStop(0, p.side + '40');
  flow.addColorStop(0.43, p.side);
  flow.addColorStop(0.75, p.main);
  flow.addColorStop(1, p.crest);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [width, color, offset] of [[r * 1.48, p.ink, 0], [r * 1.24, flow, 0],
    [r * 0.25, p.crest, -r * 0.24], [r * 0.055, p.foam, -r * 0.39]] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    strokeRibbon(ctx, points, offset);
  }
  for (let i = 1; i < points.length; i += 2) {
    const pt = points[i];
    const flowAge = (effect.age * 2.7 + grain(i * 31)) % 1;
    const lift = fire ? -1 : 1;
    ctx.globalAlpha = (1 - flowAge) * (0.51 + i / 40);
    ctx.fillStyle = i % 3 ? p.foam : p.crest;
    ctx.beginPath();
    ctx.ellipse(pt.x - flowAge * r * 0.78, pt.y + lift * (r * 0.56 + flowAge * r), 2.3 + r * 0.026, 1.6 + flowAge * 3, -0.4, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.68 + 0.32 * t;
  ctx.translate(head.x, head.y);
  ctx.rotate(Math.atan2(head.y - prev.y, head.x - prev.x));
  drawDragonHead(ctx, r, p);
}

function flare(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, fire: boolean): void {
  const t = clamp(effect.age / effect.duration);
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const r = effect.shape.radius * (0.32 + 1.23 * t);
  ctx.globalAlpha = (1 - t) * 0.95;
  wheel(ctx, x, y, r, t * 0.4, fire);
  spray(ctx, x, y, r * (1 + t), t, fire);
}

function scorch(ctx: CanvasRenderingContext2D, x: number, end: number, y: number, t: number): void {
  const span = end - x;
  for (let i = 0; i < 23; i++) {
    const seed = grain(i * 13 + 2);
    const px = x + i * span / 22;
    const rise = 15 + seed * 45;
    ctx.globalAlpha = (1 - t) * (0.29 + seed * 0.64);
    ctx.fillStyle = i % 3 ? sun.main : sun.foam;
    ctx.beginPath();
    ctx.moveTo(px - 14, y);
    ctx.quadraticCurveTo(px - 2, y - 11, px + 12 - t * 32, y - rise);
    ctx.quadraticCurveTo(px + 26, y - 12, px + 26, y);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawTanjiroSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (sim.signature?.skinId !== 'tanjiro' || !material?.startsWith('tanjiro-')) return false;
  ctx.save();
  if (material === 'tanjiro-water-dragon' || material === 'tanjiro-sun-dragon') {
    dragon(ctx, sim, effect, camera, material === 'tanjiro-sun-dragon');
  } else if (material === 'tanjiro-wheel' || material === 'tanjiro-waltz') {
    if (effect.stage === 'active') {
      const t = clamp((effect.age - effect.delay) / effect.duration);
      const fire = material === 'tanjiro-waltz';
      const tip = effect.shape.to;
      if (fire) {
        scorch(ctx, effect.origin.x - camera, tip.x - camera, -5, 1 - t * 0.55);
        ctx.globalAlpha = 1;
      }
      wheel(ctx, tip.x - camera, -tip.y, effect.shape.radius, t, fire);
    }
  } else if (material === 'tanjiro-scorch') {
    scorch(ctx, effect.origin.x - camera, effect.shape.to.x - camera, -effect.shape.to.y, clamp(effect.age / effect.duration));
  } else {
    flare(ctx, effect, camera, material !== 'tanjiro-foam');
  }
  ctx.restore();
  return true;
}

export function drawTanjiroThreads(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const threads = sim.signature?.tanjiroThreads;
  if (!threads?.length) return;
  const p = sim.player;
  const startX = p.x + p.size * 0.77 - camera;
  const startY = -p.y - p.height * 0.53;
  ctx.save();
  for (const thread of threads) {
    const endX = thread.target.x + thread.target.w * 0.5 - camera;
    const endY = -getObstacleDynamicY(thread.target, sim.time) - thread.target.h * 0.5;
    const cut = thread.severedAt === undefined ? 0 : clamp((sim.time - thread.severedAt) / TANJIRO.thread.sever);
    const bow = Math.min(44, Math.abs(endX - startX) * 0.13);
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2 - bow;
    ctx.globalAlpha = (1 - cut) * 0.98;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = thread.fire ? '#fff0a4' : '#ffffff';
    ctx.shadowColor = thread.fire ? '#ef4444' : '#38bdf8';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(midX - bow, midY, midX - cut * 30, midY + cut * 14);
    ctx.moveTo(midX + cut * 30, midY - cut * 14);
    ctx.quadraticCurveTo(midX + bow, midY, endX, endY);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = thread.fire ? '#fb923c' : '#e0f2fe';
    ctx.beginPath();
    ctx.arc(endX, endY, 3 + 13 * cut, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTanjiroEmbers(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const x = p.x + p.size * 0.72 - camera;
  const y = -p.y - p.height * 0.46;
  const time = sim.time;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  const heat = ctx.createLinearGradient(-148, 0, 20, 0);
  heat.addColorStop(0, '#dc262600');
  heat.addColorStop(0.55, '#dc2626bd');
  heat.addColorStop(1, '#ffdb7b');
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 2 ? '#ffe7a3' : heat;
    ctx.globalAlpha = i === 2 ? 0.84 : 0.63;
    ctx.lineWidth = 11 - i * 4.5;
    const sway = Math.sin(time * 12 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(-145 + i * 35, 10 + sway);
    ctx.bezierCurveTo(-100, -9 + sway, -30, 18 - sway, 22, -14);
    ctx.stroke();
  }
  for (let i = 0; i < 17; i++) {
    const t = (time * (0.84 + grain(i) * 0.32) + grain(i * 13)) % 1;
    ctx.globalAlpha = (1 - t) * 0.82;
    ctx.fillStyle = i % 4 ? '#ff7235' : '#ffe6a1';
    ctx.beginPath();
    ctx.ellipse(13 - t * 164, 15 - t * 52 + Math.sin(i * 2.21 + time * 4) * 16, 1.6 + t * 2.4, 1.4, 0.2, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.97;
  ctx.rotate(-0.43 + Math.sin(time * 9) * 0.12);
  ctx.strokeStyle = '#651127';
  ctx.fillStyle = '#dc2626';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, 1);
  ctx.quadraticCurveTo(29, -1, 45, -7);
  ctx.lineTo(40, -1);
  ctx.quadraticCurveTo(23, 5, 4, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffbd58';
  ctx.beginPath();
  ctx.moveTo(6, 2);
  ctx.quadraticCurveTo(27, 1, 43, -5);
  ctx.stroke();
  ctx.restore();
}

export function drawTanjiroNight(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  ctx.save();
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#210d26aa');
  sky.addColorStop(0.58, '#54102256');
  sky.addColorStop(1, '#dc43166b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 34; i++) {
    const n = grain(i + 54);
    const x = width - ((i * 79 + sim.time * (42 + n * 106)) % (width + 28));
    const y = height - ((i * 47 + sim.time * (19 + n * 42)) % height);
    ctx.globalAlpha = 0.31 + 0.22 * n;
    ctx.strokeStyle = i % 4 ? '#fb923c' : '#fef08a';
    ctx.lineWidth = 1.1 + n * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4 - n * 7, y - 1 - n * 3);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTanjiroIntro(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  const at = sim.signature?.tanjiroMarkAt;
  if (at === undefined) return;
  const t = (sim.time - at) / TANJIRO.mark.intro;
  if (t < 0 || t >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.sin(t * Math.PI) * 0.14;
  ctx.fillStyle = '#ff681c';
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = Math.min(1, t * 8, (1 - t) * 5);
  ctx.textAlign = 'center';
  ctx.font = `italic 900 ${Math.max(20, Math.min(56, width * 0.055))}px sans-serif`;
  ctx.strokeStyle = '#571321';
  ctx.fillStyle = '#fff2b8';
  ctx.lineWidth = 4;
  ctx.strokeText('HỎA THẦN THẦN LẠC', width * 0.5, height * 0.32);
  ctx.fillText('HỎA THẦN THẦN LẠC', width * 0.5, height * 0.32);
  ctx.restore();
}
