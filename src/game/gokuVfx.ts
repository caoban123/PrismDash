import { GOKU } from './goku';
import { drawPixelCharacter } from './pixelCharacter';
import type { SkillEffect } from './signatureSkills';
import type { CubeSkin, SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function randomAt(i: number): number {
  const n = Math.sin(i * 71.617 + 4.91) * 41731.41;
  return n - Math.floor(n);
}

function light(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string): void {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.25, '#fffefa');
  glow.addColorStop(0.47, color + 'd9');
  glow.addColorStop(0.72, color + '73');
  glow.addColorStop(1, color + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawKi(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, t: number): void {
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const angle = effect.travelAngle ?? 0;
  ctx.translate(x, y);
  ctx.rotate(angle);
  const tail = Math.max(12, Math.min(92, effect.shape.to.x - effect.origin.x));
  const streak = ctx.createLinearGradient(-tail, 0, 12, 0);
  streak.addColorStop(0, '#d9770600');
  streak.addColorStop(0.49, '#f5ae2f9d');
  streak.addColorStop(1, '#fff7bf');
  ctx.fillStyle = streak;
  ctx.beginPath();
  ctx.moveTo(-tail, 0);
  ctx.quadraticCurveTo(-17, -12, 14, 0);
  ctx.quadraticCurveTo(-17, 12, -tail, 0);
  ctx.fill();
  light(ctx, 0, 0, effect.shape.radius * (1.66 + t * 0.13), '#facc15');
}

function drawBeam(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, t: number): void {
  const start = effect.shape.from.x - camera;
  const end = effect.shape.to.x - camera;
  const y = -effect.shape.from.y;
  const r = effect.shape.radius;
  const silver = effect.material === 'goku-instinct-beam';
  const hue = silver ? '#60a5fa' : '#00e5ff';
  if (effect.stage === 'warning') {
    const charge = clamp(effect.age / effect.delay);
    light(ctx, start, y, 10 + charge * 25, hue);
    ctx.strokeStyle = '#dbfcff';
    ctx.lineWidth = 1.5 + charge;
    ctx.beginPath();
    ctx.arc(start, y, 13 + charge * 18, charge, TAU * 0.83 + charge);
    ctx.stroke();
    return;
  }
  const reach = Math.max(1, end - start);
  const fade = Math.min(1, (1 - t) * 6.7);
  const fill = ctx.createLinearGradient(0, y - r, 0, y + r);
  fill.addColorStop(0, hue + '00');
  fill.addColorStop(0.18, silver ? '#6678de86' : '#2567cfa1');
  fill.addColorStop(0.30, hue);
  fill.addColorStop(0.44, silver ? '#e2e8f0' : '#d6fcff');
  fill.addColorStop(0.50, '#ffffff');
  fill.addColorStop(0.62, silver ? '#e2e8f0' : '#bcfaff');
  fill.addColorStop(0.77, hue);
  fill.addColorStop(1, hue + '00');
  ctx.globalAlpha = fade;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(start, y - r * 0.46);
  ctx.quadraticCurveTo(start + r * 0.78, y - r, start + r * 2.5, y - r);
  ctx.lineTo(end, y - r);
  ctx.lineTo(end, y + r);
  ctx.lineTo(start + r * 2.5, y + r);
  ctx.quadraticCurveTo(start + r * 0.78, y + r, start, y + r * 0.46);
  ctx.fill();

  for (let i = 0; i < 7; i++) {
    const phase = (t * 1.9 + i / 7) % 1;
    const x = start + reach * phase;
    ctx.globalAlpha = fade * (1 - phase) * 0.75;
    ctx.strokeStyle = i % 2 ? '#f6ffff' : hue;
    ctx.lineWidth = 3.6 - phase * 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + phase * 23, r * (0.66 + phase * 0.46), 0.18, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 27; i++) {
    const n = randomAt(i + 2);
    const x = start + reach * ((n + t * (0.90 + randomAt(i) * 1.7)) % 1);
    const offset = (randomAt(i * 6) - 0.5) * r * 2.35;
    ctx.globalAlpha = fade * (0.25 + n * 0.52);
    ctx.strokeStyle = i % 4 ? '#f6ffff' : hue;
    ctx.lineWidth = 0.7 + n * 1.9;
    ctx.beginPath();
    ctx.moveTo(x, y + offset);
    ctx.lineTo(Math.min(end, x + 20 + n * 127), y + offset);
    ctx.stroke();
  }
  ctx.globalAlpha = fade;
  light(ctx, start, y, r * 1.5, hue);
}

function drawWarp(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, t: number): void {
  const start = effect.shape.from.x - camera;
  const end = effect.shape.to.x - camera;
  const x = start;
  const y = -effect.shape.from.y;
  const fade = 1 - t;
  const trail = ctx.createLinearGradient(start, 0, end, 0);
  trail.addColorStop(0, '#c3e1ff00');
  trail.addColorStop(0.25, '#e2e8f0');
  trail.addColorStop(0.57, '#8dc7ff90');
  trail.addColorStop(1, '#60a5fa00');
  ctx.strokeStyle = trail;
  for (let i = 0; i < 14; i++) {
    const offset = (randomAt(i) - 0.5) * effect.shape.radius * 1.82;
    ctx.globalAlpha = fade * (0.31 + randomAt(i + 33) * 0.49);
    ctx.lineWidth = 1.2 + (i % 4) * 0.8;
    ctx.beginPath();
    ctx.moveTo(start + (i % 5) * 14, y + offset * 0.32);
    ctx.lineTo(end - randomAt(i * 4) * 155, y + offset);
    ctx.stroke();
  }
  ctx.globalAlpha = fade * 0.81;
  light(ctx, x, y, 15 + t * 39, '#93c5fd');
  ctx.strokeStyle = '#f5fbff';
  ctx.lineWidth = 1 + fade * 3;
  ctx.beginPath();
  ctx.ellipse(x + t * (end - x) * 0.38, y, 20 + t * 90, 26 + t * 57, -0.15, 0, TAU);
  ctx.stroke();
}

export function drawGokuSkill(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('goku-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  ctx.save();
  if (material === 'goku-ki') {
    if (effect.stage === 'active') drawKi(ctx, effect, camera, t);
  } else if (material === 'goku-warp') {
    drawWarp(ctx, effect, camera, t);
  } else {
    drawBeam(ctx, effect, camera, t);
  }
  ctx.restore();
  return true;
}

export function drawGokuAura(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, camera: number): void {
  const p = sim.player;
  const x = p.x + p.size * 0.5 - camera;
  const y = -p.y - p.height * 0.49;
  ctx.save();
  if (sim.invincibleTimer > 0) {
    const fade = Math.min(1, sim.invincibleTimer * 2);
    const heat = ctx.createLinearGradient(x - 22, y + 32, x + 19, y - 62);
    heat.addColorStop(0, '#dbeafe37');
    heat.addColorStop(0.38, '#93c5fd82');
    heat.addColorStop(0.67, '#e2e8f0c0');
    heat.addColorStop(1, '#60a5fa00');
    ctx.shadowBlur = 7;
    ctx.shadowColor = '#60a5fa';
    ctx.fillStyle = heat;
    ctx.globalAlpha = fade;
    for (const side of [-1, 1]) {
      const sway = Math.sin(sim.time * 13 + side * 1.2) * 15;
      ctx.beginPath();
      ctx.moveTo(x + side * 8, y + 27);
      ctx.bezierCurveTo(x + side * 47, y + 5, x + side * 9, y - 25, x + side * 15 + sway, y - 68);
      ctx.bezierCurveTo(x + side * 45, y - 34, x + side * 27, y - 6, x + side * 19, y + 25);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    for (let i = 0; i < 11; i++) {
      const n = randomAt(i + 7);
      const cycle = (sim.time * (0.63 + n * 0.43) + n) % 1;
      const dx = (randomAt(i * 7) - 0.5) * (54 + cycle * 48);
      ctx.globalAlpha = Math.sin(cycle * Math.PI) * fade;
      ctx.fillStyle = i % 3 ? '#e2e8f0' : '#60a5fa';
      ctx.fillRect(x + dx, y + 26 - cycle * 90, 1.8 + n * 2.4, 2.2 + n * 4);
    }
  }
  for (const image of sim.signature?.gokuImages ?? []) {
    const t = clamp((sim.time - image.at) / GOKU.instinct.afterimage);
    for (let i = 0; i < 3; i++) {
      const shift = image.kind === 'dodge' ? (i % 2 ? -1 : 1) * (9 + 20 * t) : -i * 17;
      ctx.save();
      ctx.translate(image.x - camera + shift, -image.y + i * t * 8);
      ctx.globalAlpha = (1 - t) * (0.84 - i * 0.20);
      drawPixelCharacter(ctx, skin, p.size, { anim: 'cast', time: sim.time, silhouetteColor: i ? '#93c5fd' : '#e2e8f0' });
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawGokuSky(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, ground: number): void {
  const fade = Math.min(0.85, sim.invincibleTimer * 2);
  const night = ctx.createLinearGradient(0, 0, 0, ground);
  night.addColorStop(0, '#070b21');
  night.addColorStop(0.58, '#111d45');
  night.addColorStop(1, '#294b71');
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, width, ground);
  for (let i = 0; i < 36; i++) {
    const r = randomAt(i + 6);
    const t = (sim.time * (0.15 + r * 0.15) + r) % 1;
    const x = randomAt(i * 17) * width;
    const y = (1 - t) * ground;
    ctx.globalAlpha = Math.sin(t * Math.PI) * fade;
    ctx.fillStyle = i % 4 ? '#e2e8f0' : '#7cbbff';
    ctx.fillRect(x, y, 1 + r * 2, 2 + r * 5);
  }
  ctx.restore();
}

export function drawGokuAwaken(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number, scale: number, ground: number): void {
  const burst = sim.signature?.gokuAwaken;
  if (!burst) return;
  const age = sim.time - burst.at;
  if (age >= GOKU.instinct.burst) return;
  const t = clamp(age / GOKU.instinct.burst);
  const x = (burst.x - camera) * scale;
  const feet = ground - (burst.y - sim.player.height * 0.5) * scale;
  const span = (16 + 38 * Math.sin(Math.PI * t)) * scale;
  const pillar = ctx.createLinearGradient(x - span, 0, x + span, 0);
  pillar.addColorStop(0, '#60a5fa00');
  pillar.addColorStop(0.29, '#93c5fdab');
  pillar.addColorStop(0.50, '#ffffff');
  pillar.addColorStop(0.77, '#dbeafe89');
  pillar.addColorStop(1, '#60a5fa00');
  ctx.save();
  ctx.globalAlpha = (1 - t) * 0.81;
  ctx.fillStyle = pillar;
  ctx.beginPath();
  ctx.moveTo(x - span, feet);
  ctx.lineTo(x - span * 1.45, 0);
  ctx.lineTo(x + span * 1.33, 0);
  ctx.lineTo(x + span, feet);
  ctx.fill();
  ctx.strokeStyle = '#f3faff';
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.ellipse(x, feet, Math.max(3, t * 164 * scale), 4 + t * 18, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
}
