import { SASUKE } from './sasuke';
import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function grain(seed: number): number {
  const n = Math.sin(seed * 78.17 + 9.4) * 41967.915;
  return n - Math.floor(n);
}

function bolt(
  ctx: CanvasRenderingContext2D, x: number, y: number, endX: number, endY: number, time: number, tint: string, width: number,
): void {
  const dx = endX - x;
  const dy = endY - y;
  const length = Math.hypot(dx, dy) || 1;
  const count = Math.max(5, Math.min(26, Math.ceil(length / 33)));
  const seed = Math.floor(time * 36);
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const offset = (grain(i * 8 + seed) - 0.5) * 39 * Math.sin(Math.PI * t);
    ctx.lineTo(x + t * dx - dy / length * offset, y + t * dy + dx / length * offset);
  }
  ctx.lineTo(endX, endY);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = tint;
  ctx.lineWidth = width * 2.7;
  ctx.stroke();
  ctx.strokeStyle = '#effbff';
  ctx.lineWidth = width;
  ctx.stroke();
}

function gaze(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number, t: number): void {
  const player = sim.player;
  const x = player.x + player.size * 0.69 - camera;
  const y = -player.y - player.height * 0.78;
  ctx.translate(x, y);
  const r = 21 + t * 12;
  ctx.globalAlpha = 1 - t;
  const bloom = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.3);
  bloom.addColorStop(0, '#ffd1d1ed');
  bloom.addColorStop(0.24, '#ef44449c');
  bloom.addColorStop(1, '#dc262600');
  ctx.fillStyle = bloom;
  ctx.fillRect(-r * 2.3, -r * 2.3, r * 4.6, r * 4.6);
  ctx.translate(r * 0.55, -r * 0.61);
  ctx.strokeStyle = '#ff8a8a';
  ctx.fillStyle = '#9f1227';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#09090b';
  for (let i = 0; i < 3; i++) {
    ctx.rotate(TAU / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.23, -r * 0.55, r * 0.83, -r * 0.49);
    ctx.quadraticCurveTo(r * 0.59, r * 0.14, 0, 0);
    ctx.fill();
  }
}

function blackFire(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number, t: number): void {
  const left = effect.shape.from.x - camera;
  const right = effect.shape.to.x - camera;
  const view = sim.viewport?.width ?? 960;
  const base = ctx.createLinearGradient(0, -34, 0, 8);
  base.addColorStop(0, '#46124a00');
  base.addColorStop(0.58, '#b91c1c62');
  base.addColorStop(1, '#09090be8');
  const opacity = Math.min(1, 0.45 + t * 12, (1 - t) * 5);
  ctx.globalAlpha = opacity;
  ctx.fillStyle = base;
  ctx.fillRect(left, -34, right - left, 40);
  const start = Math.max(left, left + Math.floor((-95 - left) / 43) * 43);
  for (let x = start; x < Math.min(right, view / 0.68 + 95); x += 43) {
    const seed = Math.round((x - left) / 43);
    const n = grain(seed * 4 + 13);
    const flicker = Math.sin(sim.time * 19 + seed * 1.84);
    const height = 33 + n * 77 + flicker * 11;
    ctx.globalAlpha = opacity * (0.80 + n * 0.2);
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = seed % 2 ? '#781f3d' : '#582178';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 22, 3);
    ctx.bezierCurveTo(x - 34, -height * 0.32, x + 1, -height * 0.46, x + 14 + flicker * 21, -height);
    ctx.bezierCurveTo(x + 29, -height * 0.67, x + 12, -height * 0.56, x + 35, -height * 0.79);
    ctx.bezierCurveTo(x + 51, -height * 0.41, x + 36, -13, x + 42, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const drift = (sim.time * (1.04 + n * 0.62) + n * 4) % 1;
    ctx.globalAlpha = opacity * (1 - drift) * 0.56;
    ctx.fillStyle = seed % 3 ? '#09090b' : '#35142e';
    ctx.beginPath();
    ctx.ellipse(x + drift * 21, -height * 0.76 - drift * 95, 7 + drift * 13, 5 + drift * 10, -0.38, 0, TAU);
    ctx.fill();
  }
}

function crescent(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number): void {
  ctx.translate(x, y);
  ctx.rotate(-0.18 + t * 0.34);
  const fill = ctx.createLinearGradient(-r, 0, r, 0);
  fill.addColorStop(0, '#55148f00');
  fill.addColorStop(0.45, '#7e22cebb');
  fill.addColorStop(0.81, '#c084fc');
  fill.addColorStop(1, '#faf5ff');
  ctx.globalAlpha = Math.min(1, (1 - t) * 5);
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#d8b4fe';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-r * 0.87, -r * 1.42);
  ctx.bezierCurveTo(r * 1.27, -r * 1.12, r * 1.29, r * 0.91, -r * 0.73, r * 1.30);
  ctx.bezierCurveTo(r * 0.51, r * 0.53, r * 0.22, -r * 0.71, -r * 0.87, -r * 1.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  bolt(ctx, -r * 0.17, -r * 0.68, r * 0.13, r * 0.72, t, '#a855f7', 1.5);
}

function swingSword(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number, t: number): void {
  const p = sim.player;
  ctx.save();
  ctx.translate(p.x + p.size * 0.72 - camera, -p.y - p.height * 0.59 - 30);
  ctx.rotate(-1.25 + t * 2.2);
  ctx.globalAlpha = 0.66 * (1 - t);
  ctx.fillStyle = '#a855f7';
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(15, -12);
  ctx.lineTo(121, -11);
  ctx.lineTo(150, 0);
  ctx.lineTo(119, 10);
  ctx.lineTo(15, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#581c87';
  ctx.fillRect(7, -23, 12, 46);
  ctx.fillRect(-17, -4, 28, 8);
  ctx.restore();
}

function arrow(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, t: number): void {
  const r = effect.shape.radius;
  const winding = effect.stage === 'warning';
  const x = (winding ? effect.origin.x : effect.shape.to.x) - camera;
  const y = -(winding ? effect.origin.y : effect.shape.to.y);
  if (winding) {
    const draw = clamp(effect.age / effect.delay);
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 38, y - 116);
    ctx.quadraticCurveTo(x + 104, y, x - 38, y + 111);
    ctx.stroke();
    ctx.strokeStyle = '#805ad5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 38, y - 116);
    ctx.lineTo(x - 46 - draw * 38, y);
    ctx.lineTo(x - 38, y + 111);
    ctx.stroke();
  }
  const tail = winding ? -74 : Math.min(480, Math.max(90, effect.shape.to.x - effect.origin.x));
  const back = winding ? x + tail : x - tail;
  const light = ctx.createLinearGradient(back - 1, y, x + r, y);
  light.addColorStop(0, '#6d28d900');
  light.addColorStop(0.48, '#7e22cedb');
  light.addColorStop(0.81, '#38bdf8');
  light.addColorStop(1, '#f8f7ff');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(back, y - 19);
  ctx.lineTo(x - r * 0.25, y - 12);
  ctx.lineTo(x - r * 0.76, y - r * 0.91);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x - r * 0.74, y + r * 0.83);
  ctx.lineTo(x - r * 0.16, y + 11);
  ctx.lineTo(back, y + 19);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    bolt(ctx, back + i * 26, y + (i - 1) * 16, x + r * 0.79, y, effect.age + i * 0.22 + t, i % 2 ? '#38bdf8' : '#a855f7', 2.1);
  }
}

export function drawSasukeSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('sasuke-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const { from, to, radius } = effect.shape;
  ctx.save();
  switch (material) {
    case 'sasuke-gaze':
      gaze(ctx, sim, camera, t);
      break;
    case 'sasuke-amaterasu':
      blackFire(ctx, sim, effect, camera, t);
      break;
    case 'sasuke-crescent':
      if (t < 0.57) swingSword(ctx, sim, camera, t / 0.57);
      if (effect.stage === 'active') crescent(ctx, to.x - camera, -to.y, radius, t);
      break;
    case 'sasuke-arrow':
      arrow(ctx, effect, camera, t);
      break;
    case 'sasuke-voltage':
      ctx.globalAlpha = (1 - t) * 0.59;
      for (let i = 0; i < 5; i++) {
        bolt(ctx, from.x - camera, -18 - i * 29, to.x - camera, -35 - i * 27 * (1 + t), sim.time + i, '#7e22ce', 2);
      }
      break;
    default: {
      const chain = material === 'sasuke-chain';
      ctx.globalAlpha = (1 - t) ** 0.72;
      bolt(ctx, from.x - camera, -from.y, to.x - camera, -to.y, sim.time, '#38bdf8', chain ? 1.8 : 3.9);
      for (let i = 0; i < 5; i++) {
        const a = i * TAU / 5 + t;
        bolt(ctx, to.x - camera, -to.y, to.x - camera + Math.cos(a) * (18 + t * 23),
          -to.y + Math.sin(a) * (17 + t * 20), sim.time + i, '#2563eb', 1.1);
      }
      break;
    }
  }
  ctx.restore();
  return true;
}

export function drawSasukeArmor(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const player = sim.player;
  const x = player.x + player.size * 0.5 - camera;
  const y = -player.y - player.height * 0.5;
  const at = sim.signature?.sasukeArmorAt ?? sim.time - SASUKE.armor.intro;
  const emerge = clamp((sim.time - at) / SASUKE.armor.intro);
  ctx.save();
  ctx.translate(x, y + (1 - emerge) * 56);
  ctx.scale(0.66 + emerge * 0.34, 0.41 + emerge * 0.59);
  ctx.globalAlpha = 0.35;
  const plate = ctx.createLinearGradient(0, -168, 0, 60);
  plate.addColorStop(0, '#e9d5ff');
  plate.addColorStop(0.35, '#7e22ce');
  plate.addColorStop(1, '#33135455');
  ctx.fillStyle = plate;
  ctx.strokeStyle = '#c084fc';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-78, 51);
  ctx.lineTo(-84, -43);
  ctx.lineTo(-108, -61);
  ctx.lineTo(-56, -92);
  ctx.lineTo(-32, -85);
  ctx.lineTo(-36, -132);
  ctx.lineTo(-55, -169);
  ctx.lineTo(-9, -149);
  ctx.lineTo(1, -170);
  ctx.lineTo(16, -149);
  ctx.lineTo(56, -169);
  ctx.lineTo(37, -126);
  ctx.lineTo(30, -85);
  ctx.lineTo(64, -96);
  ctx.lineTo(105, -61);
  ctx.lineTo(83, -45);
  ctx.lineTo(72, 51);
  ctx.lineTo(38, 45);
  ctx.lineTo(31, -12);
  ctx.lineTo(-31, -12);
  ctx.lineTo(-42, 45);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.lineWidth = 2.5 + (i % 2) * 1.5;
    ctx.beginPath();
    ctx.moveTo(-66 + i * 4, -42 + i * 15);
    ctx.quadraticCurveTo(-32, -14 + i * 13, 0, -34 + i * 14);
    ctx.quadraticCurveTo(32, -14 + i * 13, 66 - i * 4, -42 + i * 15);
    ctx.stroke();
  }
  ctx.fillStyle = '#f7dbff';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 25, -124);
    ctx.lineTo(side * 5, -117);
    ctx.lineTo(side * 18, -112);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.scale(side, 1);
    for (let i = 0; i < 4; i++) {
      const flicker = Math.sin(sim.time * 13 + i * 2.71);
      ctx.strokeStyle = i % 2 ? '#9333ea' : '#d8b4fe';
      ctx.lineWidth = 3 + i % 2;
      ctx.beginPath();
      ctx.moveTo(68 + i * 7, 40 - i * 14);
      ctx.quadraticCurveTo(115 + flicker * 9, -15 - i * 8, 83 + i * 5 + flicker * 15, -57 - i * 14);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (emerge < 1) {
    ctx.globalAlpha = 0.35 * (1 - emerge);
    ctx.strokeStyle = '#f3dbff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 28, 27 + emerge * 157, 12 + emerge * 33, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSasukeSky(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  ctx.save();
  const night = ctx.createLinearGradient(0, 0, 0, height);
  night.addColorStop(0, '#170a33b3');
  night.addColorStop(0.64, '#36145466');
  night.addColorStop(1, '#6b21a841');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, width, height);
  const phase = (sim.time * 0.83) % 1;
  if (phase < 0.14) {
    ctx.globalAlpha = (1 - phase / 0.14) * 0.42;
    for (let i = 0; i < 3; i++) {
      const x = width * (0.31 + i * 0.24);
      bolt(ctx, x, -8, x + 47, height * (0.22 + i * 0.055), sim.time + i, '#8b5cf6', 1.15);
    }
  }
  ctx.restore();
}
