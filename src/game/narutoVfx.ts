import { drawPixelCharacter } from './pixelCharacter';
import type { SkillEffect } from './signatureSkills';
import type { CubeSkin, SimulationState } from './types';

const TAU = Math.PI * 2;
const wind = ['#eaffff', '#64edff', '#115fb2'] as const;
const gold = ['#fff6c9', '#ffb239', '#b83916'] as const;
type ChakraColors = typeof wind | typeof gold;

function chakra(ctx: CanvasRenderingContext2D, radius: number, turn: number, colors: ChakraColors): void {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.8);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.29, colors[0]);
  glow.addColorStop(0.48, colors[1]);
  glow.addColorStop(0.63, `${colors[2]}90`);
  glow.addColorStop(1, `${colors[2]}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(-radius * 1.8, -radius * 1.8, radius * 3.6, radius * 3.6);
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const angle = turn * (i % 2 ? 1 : -1) + i * TAU / 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.82, radius * (0.23 + i * 0.14), angle, 0, Math.PI * 1.55);
    ctx.stroke();
  }
}

function smoke(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  ctx.globalAlpha = (1 - t) ** 2 * 0.75;
  for (let i = 0; i < 9; i += 1) {
    const angle = i * TAU / 9;
    const radius = 9 + (i % 3) * 3 + t * 14;
    ctx.fillStyle = i % 3 === 0 ? '#96b1c4' : '#e6f6fc';
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * (10 + t * 36), y + Math.sin(angle) * (6 + t * 25) - t * 18, radius, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawClone(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, effect: SkillEffect, camera: number, t: number): void {
  if (effect.stage === 'warning') {
    if (effect.age < effect.delay - 0.10) return;
    smoke(ctx, effect.origin.x - camera, -effect.origin.y, 1 - (effect.delay - effect.age) / 0.10);
    return;
  }
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  if (t < 0.42) smoke(ctx, effect.origin.x - camera, -effect.origin.y, t / 0.42);
  if (t > 0.82) smoke(ctx, x - 24, y, (t - 0.82) / 0.18);
  ctx.globalAlpha = Math.min(1, (1 - t) * 7);
  const wake = ctx.createLinearGradient(x - 142, y, x, y);
  wake.addColorStop(0, '#42d5ef00');
  wake.addColorStop(0.72, '#4fe1ff94');
  wake.addColorStop(1, '#eaffff');
  ctx.strokeStyle = wake;
  const cos = Math.cos(effect.travelAngle ?? 0);
  const sin = Math.sin(effect.travelAngle ?? 0);
  for (let i = 0; i < 6; i += 1) {
    const offset = (i - 2) * 6;
    ctx.lineWidth = 1 + i % 3;
    ctx.beginPath();
    ctx.moveTo(x - (80 + i * 11) * cos, y + offset - (80 + i * 11) * sin);
    ctx.lineTo(x - 14, y + offset * 0.48);
    ctx.stroke();
  }
  ctx.translate(x - 18, y + 2);
  drawPixelCharacter(ctx, skin, 46, { anim: t > 0.72 ? 'cast' : effect.delay < 0.2 ? 'run' : 'jump_up', time: sim.time });
  ctx.translate(18, -2);
  chakra(ctx, effect.shape.radius * 0.73, t * 14, wind);
}

function drawShuriken(ctx: CanvasRenderingContext2D, radius: number, turn: number, colors: ChakraColors): void {
  ctx.save();
  ctx.rotate(turn);
  ctx.scale(1, 0.76);
  const blade = ctx.createLinearGradient(0, -radius, 0, radius);
  blade.addColorStop(0, `${colors[1]}00`);
  blade.addColorStop(0.48, colors[1]);
  blade.addColorStop(0.73, colors[0]);
  blade.addColorStop(1, '#ffffff');
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#eaffff';
  ctx.fillStyle = blade;
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(TAU / 4);
    ctx.beginPath();
    ctx.moveTo(radius * 0.23, 0);
    ctx.bezierCurveTo(radius * 0.67, radius * 0.04, radius * 1.28, -radius * 0.68, radius * 1.23, -radius * 1.05);
    ctx.bezierCurveTo(radius * 1.13, -radius * 0.25, radius * 0.66, radius * 0.51, radius * 0.16, radius * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  chakra(ctx, radius * 0.64, -turn, colors);
}

function drawVortex(ctx: CanvasRenderingContext2D, effect: SkillEffect, t: number, colors: ChakraColors): void {
  const r = effect.shape.radius;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  light.addColorStop(0, `${colors[0]}e0`);
  light.addColorStop(0.21, `${colors[1]}a0`);
  light.addColorStop(0.68, `${colors[2]}57`);
  light.addColorStop(0.80, `${colors[1]}42`);
  light.addColorStop(1, `${colors[0]}00`);
  ctx.globalAlpha = (1 - t) * 0.91;
  ctx.fillStyle = light;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.lineCap = 'round';
  for (let i = 0; i < 24; i += 1) {
    const a = i * 2.39996 + t * (9 + i % 3);
    const radius = r * (0.24 + (i % 8) * 0.105);
    ctx.lineWidth = 1 + (i % 5);
    ctx.strokeStyle = i % 3 ? colors[0] : colors[1];
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * (0.41 + 0.11 * (i % 4)), a * 0.28, a, a + 0.78 + 0.15 * (i % 4));
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors[0];
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, t * 3, t * 3 + TAU * 0.85);
  ctx.stroke();
}

function drawFoxWave(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, t: number): void {
  const r = effect.shape.radius;
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const length = effect.shape.to.x - effect.origin.x;
  const tail = Math.min(500, length);
  const light = ctx.createLinearGradient(x - tail - 1, y, x + r, y);
  light.addColorStop(0, '#c8431800');
  light.addColorStop(0.50, '#ff5d286f');
  light.addColorStop(0.86, '#ffbd4a');
  light.addColorStop(1, '#fff1a8');
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, (1 - t) * 8);
  ctx.fillStyle = light;
  for (let i = 0; i < 9; i += 1) {
    const s = (i - 4) / 4;
    const curl = Math.sin(t * 12 + i * 0.94) * 27;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, s * 29 - 8);
    ctx.bezierCurveTo(-tail * 0.33, s * 44 - 12, -tail * 0.74, s * 79 + curl, -tail, s * 46 + curl);
    ctx.bezierCurveTo(-tail * 0.66, s * 65 + curl + 6, -tail * 0.34, s * 38 + 11, -r * 0.44, s * 29 + 10);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-r * 0.83, r * 0.54);
  ctx.quadraticCurveTo(-r * 0.98, -r * 0.88, -r * 0.74, -r * 1.09);
  ctx.lineTo(-r * 0.28, -r * 0.63);
  ctx.lineTo(-r * 0.05, -r * 1.0);
  ctx.lineTo(r * 0.26, -r * 0.48);
  ctx.quadraticCurveTo(r * 0.45, -r * 0.40, r * 0.49, -r * 0.28);
  ctx.lineTo(r, -r * 0.07);
  ctx.lineTo(r * 0.48, r * 0.17);
  ctx.lineTo(r * 0.8, r * 0.27);
  ctx.lineTo(-r * 0.43, r * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff5be';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.fillStyle = '#882211';
  ctx.beginPath();
  ctx.moveTo(-r * 0.16, -r * 0.29);
  ctx.lineTo(r * 0.39, -r * 0.25);
  ctx.lineTo(r * 0.12, -r * 0.12);
  ctx.fill();
}

export function drawNarutoSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('naruto-')) return false;
  const t = Math.max(0, Math.min(1, (effect.age - effect.delay) / effect.duration));
  const colors = material.includes('chakra') || material === 'naruto-fox' ? gold : wind;
  ctx.save();
  if (material === 'naruto-clone') {
    drawClone(ctx, sim, skin, effect, camera, t);
  } else if (material === 'naruto-fox' && effect.stage === 'active') {
    drawFoxWave(ctx, effect, camera, t);
  } else if (material.endsWith('vortex')) {
    if (effect.stage === 'active') {
      ctx.translate(effect.shape.to.x - camera, -effect.shape.to.y);
      drawVortex(ctx, effect, t, colors);
    }
  } else if (effect.stage === 'warning') {
    const charge = effect.age / effect.delay;
    ctx.translate(effect.origin.x - camera, -effect.origin.y);
    const radius = effect.shape.radius * (0.15 + 0.82 * charge);
    if (material === 'naruto-fox') chakra(ctx, radius, -charge * 9, colors);
    else drawShuriken(ctx, radius, charge * 10, colors);
  } else {
    for (let i = 3; i >= 0; i -= 1) {
      const sample = effect.track(Math.max(0, t - i * 0.086), sim)?.to ?? effect.shape.to;
      ctx.save();
      ctx.globalAlpha = i ? 0.25 / i : 1;
      ctx.translate(sample.x - camera, -sample.y);
      drawShuriken(ctx, effect.shape.radius * (1 - i * 0.092), t * 27 - i, colors);
      ctx.restore();
    }
  }
  ctx.restore();
  return true;
}

export function drawNarutoCloak(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const time = sim.time;
  ctx.save();
  ctx.translate(p.x + p.size * 0.52 - camera, -p.y - p.height * 0.50);
  const light = ctx.createLinearGradient(-150, -100, 22, 25);
  light.addColorStop(0, '#dd420e00');
  light.addColorStop(0.37, '#ed602878');
  light.addColorStop(0.76, '#ffaf35cb');
  light.addColorStop(1, '#fff3af');
  ctx.globalAlpha = Math.min(0.92, sim.invincibleTimer * 1.5);
  ctx.fillStyle = light;
  ctx.strokeStyle = '#f7aa43';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 9; i += 1) {
    const angle = 1.63 + i * 0.27;
    const length = 74 + 30 * Math.sin(i * Math.PI / 10);
    const x = Math.cos(angle) * length * 1.42;
    const y = -Math.sin(angle) * length + 19 * Math.sin(time * 6 + i * 0.72);
    ctx.beginPath();
    ctx.moveTo(-13, 21);
    ctx.quadraticCurveTo(x * 0.78 - 13, y * 0.28 + 24, x, y);
    ctx.bezierCurveTo(x * 0.86 + 14, y * 0.65, -6, 8, 11, 22);
    ctx.fill();
    if (i % 2 === 0) ctx.stroke();
  }
  ctx.restore();
}
