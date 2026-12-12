import { drawPixelCharacter } from './pixelCharacter';
import type { SkillEffect } from './signatureSkills';
import type { CubeSkin, SimulationState } from './types';
import { ZORO } from './zoro';

const TAU = Math.PI * 2;
const emerald = ['#082d24', '#35e591', '#edfff3'] as const;
const asura = ['#28164a', '#9678f3', '#f6e8ff'] as const;
const haki = ['#430d25', '#f64c63', '#fff0d5'] as const;
type BladeColors = typeof emerald | typeof asura | typeof haki;

function sample(effect: SkillEffect, sim: SimulationState, time: number, camera: number): { x: number; y: number } {
  const p = effect.track(Math.max(0, Math.min(1, time)), sim)?.to ?? effect.shape.to;
  return { x: p.x - camera, y: -p.y };
}

function blade(ctx: CanvasRenderingContext2D, width: number, height: number, tilt: number, colors: BladeColors): void {
  ctx.save();
  ctx.rotate(tilt);
  const bevel = ctx.createLinearGradient(-width * 0.7, -height, width * 0.54, height * 0.55);
  bevel.addColorStop(0, `${colors[0]}00`);
  bevel.addColorStop(0.26, `${colors[0]}d0`);
  bevel.addColorStop(0.54, colors[1]);
  bevel.addColorStop(0.81, colors[2]);
  bevel.addColorStop(1, '#ffffff');
  ctx.fillStyle = bevel;
  ctx.beginPath();
  ctx.moveTo(-width * 1.06, height * 0.70);
  ctx.bezierCurveTo(-width * 0.17, height * 0.98, width * 0.56, -height * 0.16, width * 0.18, -height);
  ctx.bezierCurveTo(width * 1.03, -height * 0.57, width * 0.34, height * 0.96, -width * 1.06, height * 0.70);
  ctx.fill();
  ctx.strokeStyle = colors[2];
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-width * 0.93, height * 0.70);
  ctx.bezierCurveTo(width * 0.26, height * 0.85, width * 0.85, -height * 0.33, width * 0.18, -height);
  ctx.stroke();
  ctx.restore();
}

function lightning(ctx: CanvasRenderingContext2D, span: number, height: number, time: number): void {
  ctx.lineJoin = 'round';
  for (let i = 0; i < 5; i += 1) {
    const seed = time * 23 + i * 2.4;
    const side = i % 2 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(span * (0.15 - i * 0.09), (i - 2) * height * 0.22);
    for (let j = 1; j <= 7; j += 1) {
      const t = j / 7;
      const bend = Math.sin(seed + j * 1.91) * height * 0.30;
      ctx.lineTo(span * (0.15 - i * 0.09 - t * 0.9), side * height * t + bend);
    }
    ctx.strokeStyle = '#160614';
    ctx.lineWidth = 5.4;
    ctx.stroke();
    ctx.strokeStyle = '#ff475f';
    ctx.lineWidth = 1.55;
    ctx.stroke();
  }
}

function drawSpirit(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, camera: number, charge: number): void {
  const p = sim.player;
  ctx.save();
  ctx.translate(p.x + p.size * 0.56 - camera, -p.y - p.height * 0.52);
  const rise = Math.min(1, charge * 1.8);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (15 + rise * 26), -8 - rise * 13);
    ctx.globalAlpha = rise * 0.67;
    drawPixelCharacter(ctx, skin, 56, { anim: 'cast', time: sim.time, silhouetteColor: '#a998ff' });
    ctx.globalAlpha = rise * 0.85;
    blade(ctx, 30, 37, side * 0.80 - 0.2, asura);
    ctx.restore();
  }
  ctx.restore();
}

function drawWake(
  ctx: CanvasRenderingContext2D, effect: SkillEffect, sim: SimulationState, camera: number, t: number, colors: BladeColors, king: boolean,
): void {
  const head = sample(effect, sim, t, camera);
  const depth = king ? 0.79 : 0.57;
  const tailTime = Math.max(0, t - depth);
  const tail = sample(effect, sim, tailTime, camera);
  const wake = ctx.createLinearGradient(tail.x, tail.y, head.x + 1, head.y + 1);
  wake.addColorStop(0, `${colors[0]}00`);
  wake.addColorStop(0.34, `${colors[0]}b0`);
  wake.addColorStop(0.86, colors[1]);
  wake.addColorStop(1, colors[2]);
  const cutWidth = effect.shape.radius;
  for (const offset of king ? [-0.62, 0, 0.62] : [0]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const p = sample(effect, sim, tailTime + (t - tailTime) * i / 24, camera);
      const y = p.y + offset * cutWidth * Math.sin(Math.PI * i / 24);
      if (i === 0) ctx.moveTo(p.x, y);
      else ctx.lineTo(p.x, y);
    }
    ctx.strokeStyle = wake;
    ctx.lineWidth = cutWidth * (king ? 0.28 : 0.46);
    ctx.stroke();
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawZoroSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('zoro-')) return false;
  const cannon = material === 'zoro-cannon';
  const king = material === 'zoro-king';
  const infused = king || material === 'zoro-haki';
  const colors = cannon || king ? emerald : infused ? haki : asura;
  const r = effect.shape.radius;
  ctx.save();
  if (effect.stage === 'warning') {
    const charge = Math.min(1, effect.age / effect.delay);
    if (!cannon && !king && effect.delay === ZORO.asura.charge) drawSpirit(ctx, sim, skin, camera, charge);
    if (king) {
      const p = sim.player;
      ctx.translate(p.x + p.size * 0.55 - camera, -p.y - p.height * 0.55);
      ctx.globalAlpha = charge;
      for (let i = -1; i <= 1; i += 1) blade(ctx, 34 + charge * 17, 25 + charge * 20, i * 0.66, emerald);
      lightning(ctx, 66, 42, sim.time);
    } else {
      ctx.globalAlpha = charge ** 3 * (cannon ? 0.40 : 0.64);
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = colors[1];
      ctx.setLineDash([11, 13]);
      ctx.beginPath();
      for (let i = 0; i <= 16; i += 1) {
        const p = sample(effect, sim, i / 16, camera);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  } else {
    const t = Math.min(1, (effect.age - effect.delay) / effect.duration);
    const tip = sample(effect, sim, t, camera);
    const tilt = effect.travelAngle ?? 0;
    ctx.globalAlpha = Math.min(1, (1 - t) * (king ? 5 : 9));
    drawWake(ctx, effect, sim, camera, t, colors, king);
    ctx.translate(tip.x, tip.y);
    if (king) {
      blade(ctx, r * 1.36, r, -0.67, emerald);
      blade(ctx, r * 1.18, r * 0.92, 0.58, emerald);
      blade(ctx, r * 1.47, r * 0.53, 0.04, emerald);
    } else {
      blade(ctx, r * 1.44, r * 1.24, tilt - (cannon ? 0.18 : 0.39), colors);
    }
    if (infused) lightning(ctx, r * 2.3, r * 0.99, sim.time);
    for (let i = 0; i < (king ? 23 : 10); i += 1) {
      const angle = i * 2.39996 + t * TAU * 0.4;
      const y = Math.sin(angle) * r * (0.57 + t);
      const x = -i * r * 0.21 - t * r * 1.28;
      ctx.lineWidth = 1 + i % 3;
      ctx.strokeStyle = i % 3 ? colors[1] : colors[2];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + r * 0.49, y - r * 0.10);
      ctx.stroke();
    }
  }
  ctx.restore();
  return true;
}

export function drawZoroHaki(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const time = sim.time;
  ctx.save();
  ctx.translate(p.x + p.size * 0.54 - camera, -p.y - p.height * 0.48);
  ctx.globalAlpha = Math.min(0.92, sim.invincibleTimer * 2);
  const flame = ctx.createLinearGradient(0, 24, -20, -71);
  flame.addColorStop(0, '#e6ffb8');
  flame.addColorStop(0.36, '#65ef7d');
  flame.addColorStop(0.78, '#208c5ba8');
  flame.addColorStop(1, '#03755300');
  ctx.fillStyle = flame;
  for (let i = 0; i < 3; i += 1) {
    const x = (i - 1) * 25;
    const y = -58 - i * 7;
    const bend = Math.sin(time * 8 + i * 1.8) * 14;
    ctx.beginPath();
    ctx.moveTo(x - 12, 20);
    ctx.bezierCurveTo(x - 34, -13, x + 9, -27, x - 13 + bend, y);
    ctx.bezierCurveTo(x + 28, -34, x - 8, -19, x + 7, 21);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
