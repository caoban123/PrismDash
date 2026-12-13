import { MARIO } from './mario';
import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const marioHue = (time: number, offset = 0) => (time * 440 + offset) % 360;

function star(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, angle: number, tint: string): void {
  ctx.fillStyle = tint;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = angle - Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? radius * 0.47 : radius;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

function drawShell(ctx: CanvasRenderingContext2D, r: number, time: number, mega: boolean): void {
  const hue = marioHue(time);
  const cobalt = mega ? `hsl(${hue} 91% 58%)` : '#2563eb';
  const light = mega ? `hsl(${(hue + 65) % 360} 100% 78%)` : '#67e8f9';
  const flap = Math.sin(time * 65) * 0.18;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.rotate(flap);
    ctx.fillStyle = '#eaf9ff';
    ctx.strokeStyle = '#91c6fa';
    ctx.lineWidth = r * 0.09;
    ctx.beginPath();
    ctx.moveTo(r * 0.52, -r * 0.1);
    ctx.quadraticCurveTo(r * 1.12, -r * 1.40, r * 2.2, -r * 1.14);
    ctx.lineTo(r * 1.68, -r * 0.57);
    ctx.lineTo(r * 1.96, -r * 0.63);
    ctx.quadraticCurveTo(r * 1.65, r * 0.15, r * 0.49, r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  const shade = ctx.createLinearGradient(0, -r, 0, r);
  shade.addColorStop(0, light);
  shade.addColorStop(0.4, cobalt);
  shade.addColorStop(1, '#101853');
  ctx.fillStyle = shade;
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = r * 0.13;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, 0.74 * r, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const angle = time * 24 + i * TAU / 5;
    const x = Math.cos(angle) * r * 0.74;
    const y = Math.sin(angle) * r * 0.31;
    ctx.fillStyle = i % 2 ? '#ffffff' : '#bfeaff';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.16, y);
    ctx.lineTo(x + Math.cos(angle) * r * 0.38, y - r * 0.51);
    ctx.lineTo(x + r * 0.16, y + r * 0.10);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawMarioSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('mario-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const at = effect.stage === 'warning' ? effect.origin : effect.shape.to;
  const x = at.x - camera;
  const y = -at.y;
  const r = effect.shape.radius;
  const time = sim.time;
  ctx.save();
  if (material === 'mario-wave') {
    ctx.globalAlpha = 1 - t;
    for (let i = 0; i < 3; i++) {
      const range = r * Math.max(0.04, 1 - (1 - t) ** 3 - i * 0.13);
      ctx.strokeStyle = ['#ffffff', '#38bdf8', '#2563eb'][i];
      ctx.lineWidth = (5 + i * 2) * (1 - t) + 0.5;
      ctx.beginPath();
      ctx.ellipse(x, y, range, range * 0.76, 0, 0, TAU);
      ctx.stroke();
    }
    for (let i = 0; i < 20; i++) {
      const a = i * TAU / 20;
      star(ctx, x + Math.cos(a) * r * t, y + Math.sin(a) * r * t * 0.8, 4 + i % 3, a, i % 2 ? '#dff8ff' : '#38bdf8');
    }
  } else if (material === 'mario-fire' || material === 'mario-rainbow-fire') {
    if (effect.stage === 'active') {
      const hue = material === 'mario-fire' ? 23 : marioHue(time, r * 6 + effect.duration * 1900);
      for (let i = 1; i <= 8; i++) {
        const p = effect.track(Math.max(0, t - i * 0.016), sim)?.to;
        if (!p) continue;
        ctx.globalAlpha = (1 - i / 10) * Math.min(1, t * 17);
        star(ctx, p.x - camera, -p.y + i * 0.45, r * (p.y < r + 4 ? 0.46 : 0.29), time * 14 + i, `hsl(${hue + i * 2} 100% 65%)`);
      }
      ctx.globalAlpha = 1;
      const plasma = ctx.createRadialGradient(x - r * 0.24, y - r * 0.26, 1, x, y, r * 1.28);
      plasma.addColorStop(0, '#fffde8');
      plasma.addColorStop(0.44, `hsl(${hue + 26} 100% 64%)`);
      plasma.addColorStop(0.75, `hsl(${hue} 100% 50%)`);
      plasma.addColorStop(1, `hsl(${hue} 100% 50% / 0)`);
      ctx.fillStyle = plasma;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.28, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fff1a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.57, time * 26, time * 26 + 2.6);
      ctx.stroke();
    }
  } else {
    for (let i = 1; i <= 7; i++) {
      const p = effect.track(Math.max(0, t - i * 0.018), sim)?.to;
      if (!p) continue;
      ctx.globalAlpha = (1 - i / 8) * Math.min(1, t * 15);
      ctx.strokeStyle = material === 'mario-mega' ? `hsl(${marioHue(time, i * 25)} 100% 75%)` : i % 2 ? '#ecfeff' : '#60a5fa';
      ctx.lineWidth = 1 + r * 0.10;
      ctx.beginPath();
      ctx.ellipse(p.x - camera - i * r * 0.2, -p.y, r * 0.45, r * (0.55 + i * 0.09), -0.18, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.translate(x, y);
    ctx.rotate(material === 'mario-dive' ? -0.28 + t * 1.25 : Math.sin(time * 26) * 0.12);
    drawShell(ctx, r, time, material === 'mario-mega');
  }
  ctx.restore();
  return true;
}

export function drawMarioWorld(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const runtime = sim.signature;
  if (runtime?.skinId !== 'plumber-hero') return;
  ctx.save();
  for (const coin of runtime.marioCoins ?? []) {
    const t = clamp((sim.time - coin.at) / MARIO.fire.coinLife);
    const x = coin.x - camera;
    const y = -coin.y - (132 * t - 69 * t * t);
    const w = 2 + Math.abs(Math.cos(t * TAU * 2.25)) * 8;
    ctx.globalAlpha = 1 - t ** 3;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#fff3a1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 12, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    star(ctx, x + 12, y - 10, 5 * (1 - t), 0, '#ffffff');
  }
  if (sim.invincibleTimer > 0 && runtime.marioStarAt !== undefined) {
    const p = sim.player;
    const x = p.x + p.size * 0.5 - camera;
    const y = -p.y - p.height * 0.5;
    const time = sim.time;
    for (let i = 0; i < 20; i++) {
      const drift = (time * (2.1 + i % 3 * 0.31) + i * 0.153) % 1;
      ctx.globalAlpha = (1 - drift) * 0.92;
      star(ctx, x + 23 - drift * 174, y + Math.sin(i * 2.41 + time * 9) * (29 + i % 4 * 4),
        2 + i % 4, drift * TAU, `hsl(${marioHue(time, i * 34)} 100% 75%)`);
    }
    ctx.globalAlpha = 1;
    const intro = (time - runtime.marioStarAt) / MARIO.star.intro;
    if (intro < 1) {
      star(ctx, x, y - 188 * Math.max(0, 1 - intro ** 2), 20 + intro * 7, time * 10, '#ffd633');
    } else if (intro < 2.7) {
      const ring = clamp((intro - 1) / 1.7);
      ctx.globalAlpha = 1 - ring;
      for (let i = 0; i < 14; i++) {
        const a = i * TAU / 14;
        star(ctx, x + Math.cos(a) * (19 + ring * 115), y + Math.sin(a) * (19 + ring * 96), 6 - ring * 4, a, '#fff0ab');
      }
      ctx.font = '900 20px monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#5e2613';
      ctx.strokeText('STARMAN!', x, y - 42 - ring * 23);
      ctx.fillStyle = '#ffef9c';
      ctx.fillText('STARMAN!', x, y - 42 - ring * 23);
    }
  }
  ctx.restore();
}

export function drawMarioStarSky(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  ctx.save();
  const wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, '#ffe0901d');
  wash.addColorStop(1, '#40a9ff00');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = 0.48;
  for (let i = 0; i < 24; i++) {
    const x = width - ((i * 79 + sim.time * (110 + (i % 4) * 28)) % (width + 30));
    const y = 44 + (i * 49 % Math.max(1, height * 0.58));
    star(ctx, x, y, 2 + i % 4, sim.time + i, `hsl(${marioHue(sim.time, i * 21)} 100% 81%)`);
  }
  ctx.restore();
}
