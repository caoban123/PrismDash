import { LEVI, type LeviBlitz } from './levi';
import { drawPixelCharacter } from './pixelCharacter';
import type { SkillEffect } from './signatureSkills';
import type { CubeSkin, SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

function seed(i: number): number {
  const value = Math.sin(i * 62.32 + 5.17) * 43758.54;
  return value - Math.floor(value);
}

function arc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rotation: number, t: number, cape: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const bevel = ctx.createLinearGradient(-r, -r, r, r);
  bevel.addColorStop(0, '#173a3000');
  bevel.addColorStop(0.24, cape ? '#15803d' : '#52756a48');
  bevel.addColorStop(0.57, cape ? '#77c391' : '#bfcfd2');
  bevel.addColorStop(0.85, cape ? '#e3f5db' : '#f8fafc');
  bevel.addColorStop(1, cape ? '#15803d00' : '#ffffff');
  ctx.lineCap = 'round';
  ctx.strokeStyle = bevel;
  ctx.lineWidth = cape ? Math.min(13, r * 0.15) : Math.min(8, 1 + r * 0.09);
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * (0.48 + t * 0.17), 0, -1.5, Math.PI * 1.59);
  ctx.stroke();
  ctx.restore();
}

export function drawLeviSkill(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): boolean {
  if (effect.material !== 'levi-spin' && effect.material !== 'levi-crescent') return false;
  const t = clamp(effect.age / effect.duration);
  const r = effect.shape.radius;
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (1 - t) * 6);
  if (effect.material === 'levi-spin') {
    const center = effect.shape.from.x - camera;
    const speed = t * TAU * 2.4;
    arc(ctx, center, y, r, speed + 0.2, t, true);
    arc(ctx, center, y, r * 0.90, -speed - 0.33, 0.54, false);
    arc(ctx, center, y, r * 0.78, speed + 1.15, 0.20, false);
    for (let i = 0; i < 10; i++) {
      const p = i / 10;
      const sx = center + (x - center) * p;
      const dy = Math.sin(speed + i * 0.95) * (r * 0.36);
      ctx.strokeStyle = i % 3 ? '#dbefe7' : '#66b286';
      ctx.lineWidth = 1.45 + seed(i) * 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 24 - seed(i + 13) * 37, y + dy + 5);
      ctx.lineTo(sx + 21, y + dy);
      ctx.stroke();
    }
  }
  const width = r * (effect.material === 'levi-spin' ? 0.72 : 1.48);
  const edge = ctx.createLinearGradient(x - width, y, x + r, y);
  edge.addColorStop(0, '#15803d00');
  edge.addColorStop(0.61, '#79c69e');
  edge.addColorStop(1, '#f8fafc');
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.moveTo(x - width, y - r * 0.77);
  ctx.bezierCurveTo(x + r * 1.48, y - r * 0.86, x + r * 1.39, y + r * 0.76, x - width, y + r * 0.78);
  ctx.quadraticCurveTo(x + r * 0.38, y, x - width, y - r * 0.77);
  ctx.fill();
  ctx.restore();
  return true;
}

function routePoint(blitz: LeviBlitz, index: number): { x: number; y: number } {
  const indexBefore = Math.min(blitz.route.length - 2, Math.floor(index));
  const from = blitz.route[indexBefore];
  const to = blitz.route[indexBefore + 1];
  const t = index - indexBefore;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

function cross(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.strokeStyle = '#fbfff9';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - size, y);
  ctx.lineTo(x + size, y);
  ctx.moveTo(x, y - size * 0.84);
  ctx.lineTo(x, y + size * 0.84);
  ctx.stroke();
}

export function drawLeviBlitz(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, camera: number): void {
  const runtime = sim.signature;
  for (const blitz of runtime?.leviBlitzes ?? []) {
    const age = sim.time - blitz.at;
    const motion = clamp(age / LEVI.blitz.travel);
    const opacity = 1 - clamp((age - LEVI.blitz.travel) / LEVI.blitz.fade);
    const index = motion * (blitz.route.length - 1);
    const head = routePoint(blitz, index);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(blitz.route[0].x - camera, -blitz.route[0].y);
    for (let i = 1; i <= Math.floor(index); i++) ctx.lineTo(blitz.route[i].x - camera, -blitz.route[i].y);
    ctx.lineTo(head.x - camera, -head.y);
    ctx.strokeStyle = '#18584e';
    ctx.lineWidth = blitz.powered ? 10 : 7;
    ctx.stroke();
    ctx.strokeStyle = '#83d6ba';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#f7fbff';
    ctx.lineWidth = 1.45;
    ctx.stroke();
    for (let i = 1; i <= Math.floor(index); i++) {
      const since = age - i / (blitz.route.length - 1) * LEVI.blitz.travel;
      const fade = 1 - clamp(since / 0.16);
      if (fade <= 0) continue;
      const at = blitz.route[i];
      const x = at.x - camera;
      const y = -at.y;
      ctx.globalAlpha = fade * 0.9;
      cross(ctx, x, y, 8 + fade * 14);
      for (let j = 0; j < 4; j++) {
        const s = seed(i * 4 + j);
        const r = 5 + since * (20 + s * 46);
        const gx = x - since * (70 + 170 * s);
        const gy = y + (s - 0.5) * 41;
        const gas = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
        gas.addColorStop(0, '#e8eff2a8');
        gas.addColorStop(1, '#cbd5e100');
        ctx.fillStyle = gas;
        ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
      }
    }
    if (motion < 1) {
      for (let i = 2; i >= 0; i--) {
        const body = routePoint(blitz, Math.max(0, index - i * 0.57));
        ctx.save();
        ctx.translate(body.x - camera, -body.y);
        ctx.rotate(i ? -0.54 : 0.22);
        ctx.globalAlpha = 0.90 - i * 0.27;
        drawPixelCharacter(ctx, skin, sim.player.size, { anim: 'cast', silhouetteColor: i ? '#75b19d' : '#f3fff8', time: sim.time });
        ctx.restore();
      }
    }
    ctx.restore();
  }
  for (const cut of runtime?.leviCounters ?? []) {
    const t = clamp((sim.time - cut.at) / 0.18);
    const x = cut.x - camera;
    const y = -cut.y;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 24 - t * 13, y + 22);
    ctx.lineTo(x + 28 + t * 12, y - 22);
    ctx.strokeStyle = '#66c39e';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = '#fcfff5';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawLeviWind(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  ctx.save();
  for (let i = 0; i < 28; i++) {
    const n = seed(i + 12);
    const phase = (sim.time * (0.6 + n * 0.51) + n) % 1;
    const x = width * (1.1 - 1.22 * phase);
    const y = height * (0.15 + seed(i * 4) * 0.72);
    ctx.globalAlpha = Math.sin(phase * Math.PI) * Math.min(1, sim.invincibleTimer) * (i % 3 ? 0.31 : 0.48);
    ctx.strokeStyle = i % 4 ? '#dbede5' : '#399b72';
    ctx.lineWidth = 1 + n * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 42 + n * 116, y - 3 - n * 5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLeviScreen(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  const runtime = sim.signature;
  if (!runtime) return;
  ctx.save();
  if (runtime.leviAwakenAt !== undefined) {
    const age = sim.time - runtime.leviAwakenAt;
    if (age < LEVI.awakening.intro) {
      const t = clamp(age / LEVI.awakening.intro);
      const fade = 1 - clamp((t - 0.58) / 0.42);
      const vignette = ctx.createRadialGradient(width * 0.26, height * 0.63, 0, width * 0.26, height * 0.63, Math.max(width, height) * 0.88);
      vignette.addColorStop(0, '#07131000');
      vignette.addColorStop(0.42, '#07131027');
      vignette.addColorStop(1, '#05090bc9');
      ctx.globalAlpha = fade;
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
      const eyeY = Math.round(height * 0.76) - sim.player.height * 0.73;
      ctx.strokeStyle = '#fff4ba';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(width * 0.20 - t * 14, eyeY + 2);
      ctx.lineTo(width * 0.26, eyeY - 3);
      ctx.lineTo(width * 0.249, eyeY + 1);
      ctx.lineTo(width * 0.36 + t * 40, eyeY - 7);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.min(56, width * 0.12)}px system-ui`;
      ctx.fillStyle = '#f5fffa';
      ctx.fillText('ACKERMAN', width * 0.55, height * 0.43);
    }
  }
  for (const blitz of runtime.leviBlitzes ?? []) {
    if (!blitz.powered || !blitz.shattered) continue;
    const t = clamp((sim.time - blitz.at - LEVI.blitz.breakAt) / (LEVI.blitz.travel + LEVI.blitz.fade - LEVI.blitz.breakAt));
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = '#308267';
    ctx.lineWidth = 13 * (1 - t) + 1;
    ctx.beginPath();
    ctx.moveTo(-8, height * 0.53);
    ctx.lineTo(width + 8, height * 0.49);
    ctx.stroke();
    ctx.strokeStyle = '#f9fff9';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.restore();
}
