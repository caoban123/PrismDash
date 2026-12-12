import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';
import { drawMaterialDust } from './ultimateMaterialVfx';

const TAU = Math.PI * 2;
const blend = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function noise(n: number): number {
  const f = Math.sin(n * 71.31 + 14.6) * 19713.159;
  return f - Math.floor(f);
}

function spark(ctx: CanvasRenderingContext2D, x: number, y: number, reach: number, angle: number, seed: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 1; i <= 7; i += 1) {
    const t = i / 7;
    ctx.lineTo(reach * t, (noise(seed + i) - 0.5) * Math.sin(t * Math.PI) * reach * 0.38);
  }
  ctx.stroke();
  ctx.restore();
}

function drawArm(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, r: number, bend: number, coated: boolean, gear: boolean): void {
  if (len < 14) return;
  const width = r * (coated ? 0.78 : 0.46);
  const shade = ctx.createLinearGradient(0, -width, 0, width);
  shade.addColorStop(0, coated ? '#3b3048' : gear ? '#fff9ea' : '#f2ad71');
  shade.addColorStop(0.42, coated ? '#6f3e49' : gear ? '#ecd0bd' : '#e18b54');
  shade.addColorStop(1, coated ? '#130e1d' : gear ? '#957d94' : '#9b3c31');
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(-len + 3, -width * 0.40);
  ctx.bezierCurveTo(-len * 0.76, bend - width * 0.5, -len * 0.29, bend - width * 0.42, -r * 0.48, -width * 0.86);
  ctx.lineTo(-r * 0.4, width * 0.85);
  ctx.bezierCurveTo(-len * 0.26, bend + width * 0.38, -len * 0.78, bend + width * 0.42, -len + 3, width * 0.44);
  ctx.closePath();
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, width * 0.09);
  ctx.strokeStyle = coated ? '#432039' : '#713a32';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-len * 0.81, bend * 0.46 - width * 0.27);
  ctx.bezierCurveTo(-len * 0.50, bend - width * 0.24, -len * 0.22, bend - width * 0.10, -r * 0.73, -width * 0.42);
  ctx.strokeStyle = coated ? '#a46365' : '#ffd4a9';
  ctx.lineWidth = 1.35;
  ctx.stroke();
  ctx.restore();
}

function drawKnuckles(ctx: CanvasRenderingContext2D, r: number, coated: boolean, gear: boolean): void {
  const diffuse = ctx.createLinearGradient(-r * 0.42, -r, r * 0.55, r * 0.75);
  diffuse.addColorStop(0, coated ? gear ? '#f4dfdf' : '#977181' : gear ? '#fff9df' : '#ffe3ae');
  diffuse.addColorStop(0.38, coated ? gear ? '#67516b' : '#403143' : '#e79c67');
  diffuse.addColorStop(0.78, coated ? '#1a1422' : '#9d4d45');
  diffuse.addColorStop(1, coated ? '#523141' : '#b9674b');
  ctx.beginPath();
  ctx.moveTo(-r * 0.83, -r * 0.54);
  ctx.bezierCurveTo(-r * 0.55, -r * 0.91, -r * 0.14, -r * 0.89, r * 0.24, -r * 0.77);
  ctx.bezierCurveTo(r * 0.69, -r * 0.85, r * 0.96, -r * 0.48, r * 0.98, -r * 0.14);
  ctx.bezierCurveTo(r * 1.12, r * 0.40, r * 0.87, r * 0.65, r * 0.53, r * 0.70);
  ctx.bezierCurveTo(-r * 0.05, r * 0.88, -r * 0.39, r * 0.68, -r * 0.75, r * 0.40);
  ctx.closePath();
  ctx.fillStyle = diffuse;
  ctx.fill();
  ctx.strokeStyle = coated ? '#321424' : '#713a30';
  ctx.lineWidth = Math.max(1.2, r * 0.065);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const y = (-0.59 + i * 0.32) * r;
    const x = (0.48 + Math.sin(i * 0.9) * 0.23) * r;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.36, y + r * 0.05);
    ctx.quadraticCurveTo(x - r * 0.02, y - r * 0.13, x + r * 0.20, y + r * 0.02);
    ctx.strokeStyle = coated ? '#ae7b81' : '#ffd2a0';
    ctx.lineWidth = Math.max(0.9, r * 0.037);
    ctx.globalAlpha = 0.35 + i * 0.065;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(-r * 0.31, r * 0.41);
  ctx.bezierCurveTo(-r * 0.19, r * 0.12, r * 0.24, r * 0.03, r * 0.42, r * 0.29);
  ctx.bezierCurveTo(r * 0.49, r * 0.58, r * 0.11, r * 0.71, -r * 0.18, r * 0.69);
  ctx.fillStyle = coated ? '#604152' : '#b8624c';
  ctx.fill();
}

function drawPunch(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): void {
  const p = sim.player;
  const shoulderX = p.x + p.size * 0.78 - camera;
  const shoulderY = -p.y - p.height * 0.60;
  const coated = effect.material === 'haki';
  const charge = effect.stage === 'warning';
  const elapsed = Math.max(0, effect.age - effect.delay);
  const t = clamp(elapsed / effect.duration);
  const windup = charge ? clamp(effect.age / effect.delay) : 1;
  const r = effect.shape.radius * (charge ? 0.55 + windup * 0.45 : 1);
  const x = charge ? shoulderX - r * (coated ? 0.55 : 0.34) : effect.shape.to.x - camera;
  const y = charge ? shoulderY - (coated ? r * (0.8 + windup) : r * 0.3) : -effect.shape.to.y;
  const length = Math.hypot(x - shoulderX, y - shoulderY);
  const angle = charge ? (coated ? -0.26 : 0) : Math.atan2(y - shoulderY, x - shoulderX);
  if (charge && coated) {
    // A broken ground guide identifies the locked path while the fist is still overhead.
    ctx.save();
    ctx.strokeStyle = '#f5856d';
    ctx.globalAlpha = windup * 0.61;
    ctx.setLineDash([8, 9]);
    ctx.beginPath();
    ctx.moveTo(effect.shape.from.x - camera, -effect.shape.from.y);
    ctx.lineTo(effect.shape.to.x - camera, -effect.shape.to.y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (coated) {
    const heat = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r * 1.9);
    heat.addColorStop(0, '#ff3d5777');
    heat.addColorStop(0.56, '#ae294348');
    heat.addColorStop(1, '#300d2100');
    ctx.fillStyle = heat;
    ctx.fillRect(-r * 1.9, -r * 1.9, r * 3.8, r * 3.8);
  }
  drawArm(ctx, 0, 0, length, r, Math.sin(t * Math.PI * (effect.gear ? 2.4 : 1)) * r * (effect.gear ? 0.56 : 0.22), coated, Boolean(effect.gear));
  drawKnuckles(ctx, r, coated, Boolean(effect.gear));
  if (coated || (!charge && t < 0.55)) {
    const count = coated ? 12 : 6;
    for (let i = 0; i < count; i += 1) {
      const a = (coated ? TAU : Math.PI * 0.8) * i / count + (coated ? effect.age * 3 : 2);
      ctx.strokeStyle = coated ? (i % 3 === 0 ? '#fff2be' : effect.gear ? '#f8d8ec' : '#ed3158') : '#ffdec1';
      ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.05;
      ctx.globalAlpha = (charge ? windup : 1) * (0.28 + noise(i + 20) * 0.59);
      spark(ctx, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.72, r * (0.37 + noise(i) * 0.92), a, i * 7 + Math.floor(effect.age * 21));
    }
  }
}

function drawImpact(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): void {
  const t = clamp(effect.age / effect.duration);
  const bounce = effect.material === 'luffy-bounce';
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const start = effect.origin.x - camera;
  const r = effect.shape.radius;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = bounce ? '#f0f5ff' : '#ffbfab';
  for (let i = 0; i < 4; i += 1) {
    ctx.globalAlpha = (1 - t * 0.77) * (1 - i * 0.18);
    ctx.lineWidth = (bounce ? 2.1 : 3.4) - i * 0.37;
    ctx.beginPath();
    ctx.ellipse(-i * r * 0.5, 0, r * (0.43 + i * 0.14), r * (0.77 + i * 0.16), 0, -Math.PI * 0.49, Math.PI * 0.49);
    ctx.stroke();
  }
  ctx.restore();
  if (!bounce) {
    drawMaterialDust(ctx, start - 25, y + 13, Math.max(25, x - start + r), 21 + r * t * 0.7, effect.age, (1 - t) * 0.63);
    const firstShock = Math.max(0, 1 - t * 2.1);
    if (firstShock > 0) {
      ctx.globalAlpha = firstShock * 0.92;
      ctx.strokeStyle = effect.gear ? '#fff4d7' : '#fe5266';
      for (let i = 0; i < 12; i += 1) {
        ctx.lineWidth = 0.9 + noise(i + 10) * 2.2;
        spark(ctx, start, y + 6, r * (1.0 + noise(i * 5) * 2.6) * (0.44 + 1.6 * t), -Math.PI * (0.12 + noise(i + 3) * 0.78), i * 11);
      }
    }
  }
}

export function drawLuffySkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  if (sim.signature?.skinId !== 'luffy') return false;
  const material = effect.material;
  if (material !== 'rubber' && material !== 'haki' && material !== 'luffy-impact' && material !== 'luffy-bounce') return false;
  ctx.save();
  if (material === 'rubber' || material === 'haki') drawPunch(ctx, sim, effect, camera);
  else drawImpact(ctx, effect, camera);
  ctx.restore();
  return true;
}

export function drawLuffyGear(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const x = p.x + p.size * 0.5 - camera;
  const y = -p.y - p.height * 0.65;
  const beat = sim.time * 6;
  const sinceBounce = sim.time - (sim.signature?.luffyBounceAt ?? -10);
  ctx.save();
  drawMaterialDust(ctx, x - 64, y + 8, 118, 17, 0.38 + Math.sin(sim.time * 2.4) * 0.18, 0.36);
  ctx.translate(x, y);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 3; i += 1) {
    const drift = Math.sin(beat + i * 1.18) * 8;
    const leftY = blend(6, -22, i / 2);
    const gradient = ctx.createLinearGradient(-58, -24, 47, 23);
    gradient.addColorStop(0, '#777ca800');
    gradient.addColorStop(0.24, '#aeb9df');
    gradient.addColorStop(0.59, '#fff8e7');
    gradient.addColorStop(1, '#c8d9ff00');
    ctx.lineWidth = 7 - i * 1.18;
    ctx.strokeStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-62 + i * 4, leftY);
    ctx.bezierCurveTo(-35, leftY - 27 + drift, -5, leftY - 13 - drift, 10, leftY - 28);
    ctx.bezierCurveTo(24, leftY - 41, 53, leftY - 18 + drift, 33, leftY - 8);
    ctx.stroke();
  }
  if (sinceBounce < 0.43) {
    const pulse = clamp(sinceBounce / 0.43);
    ctx.globalAlpha = (1 - pulse) * 0.89;
    ctx.strokeStyle = '#fff5cf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -11, 24 + pulse * 97, 17 + pulse * 49, -0.18, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}
