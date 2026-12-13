import { GOJO, type GojoDistortion } from './gojo';
import { getPlayfieldFrame } from './playfield';
import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const blue = ['#f4fdff', '#38bdf8', '#164abc'] as const;
const red = ['#fff0f2', '#ef4444', '#a31231'] as const;
const purple = ['#ffffff', '#c084fc', '#7926d0'] as const;
type OrbPalette = readonly [string, string, string];

function seed(n: number): number {
  const x = Math.sin(n * 75.31 + 12.2) * 43972.27;
  return x - Math.floor(x);
}

function energy(ctx: CanvasRenderingContext2D, r: number, colors: OrbPalette): void {
  const light = ctx.createRadialGradient(-r * 0.10, -r * 0.12, 0, 0, 0, r * 1.44);
  light.addColorStop(0, '#ffffff');
  light.addColorStop(0.25, colors[0]);
  light.addColorStop(0.56, colors[1]);
  light.addColorStop(0.73, colors[2] + 'a0');
  light.addColorStop(1, colors[2] + '00');
  ctx.fillStyle = light;
  ctx.fillRect(-r * 1.44, -r * 1.44, r * 2.88, r * 2.88);
}

function lightning(ctx: CanvasRenderingContext2D, r: number, time: number): void {
  for (let i = 0; i < 9; i++) {
    const phase = i * TAU / 9 + time * 5.2;
    const reach = r * (0.78 + seed(i + 47) * 0.61);
    ctx.beginPath();
    ctx.moveTo(Math.cos(phase) * r * 0.38, Math.sin(phase) * r * 0.38);
    for (let j = 1; j < 7; j++) {
      const angle = phase + (seed(i * 29 + j + Math.floor(time * 32)) - 0.5) * 0.54;
      const length = r * 0.37 + (reach - r * 0.37) * j / 6;
      ctx.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
    }
    ctx.strokeStyle = i % 3 ? '#c084fc' : '#ffffff';
    ctx.lineWidth = 1 + i % 3;
    ctx.stroke();
  }
}

function drawFusion(ctx: CanvasRenderingContext2D, r: number, t: number): void {
  const offset = (1 - t ** 1.86) * 52;
  for (const [side, colors] of [[-1, blue], [1, red]] as const) {
    ctx.save();
    ctx.rotate(t * TAU * 0.68);
    ctx.translate(side * offset, 0);
    energy(ctx, r * (0.18 + t * 0.13), colors);
    ctx.restore();
  }
  if (t > 0.72) {
    ctx.globalAlpha = (t - 0.72) / 0.28;
    energy(ctx, r * (0.35 + t * 0.44), purple);
  }
}

function drawPull(ctx: CanvasRenderingContext2D, r: number, time: number, t: number): void {
  for (let i = 0; i < 18; i++) {
    const cycle = (time * 4.7 + i * 0.133) % 1;
    const distance = r * (0.16 + (1 - cycle) * 1.34);
    const a = i * 2.39996 + cycle * 1.87 + t;
    ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.89;
    ctx.strokeStyle = i % 3 ? '#7dd3fc' : '#ffffff';
    ctx.lineWidth = 1 + i % 3 * 0.78;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.24) * distance * 1.17, Math.sin(a - 0.24) * distance * 0.93);
    ctx.quadraticCurveTo(Math.cos(a) * distance, Math.sin(a) * distance * 0.82,
      Math.cos(a + 0.14) * distance * 0.68, Math.sin(a + 0.14) * distance * 0.58);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  energy(ctx, r * 0.48, blue);
  ctx.strokeStyle = '#c5f3ff';
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.64, r * 0.30, -time * 6, 0, TAU);
  ctx.stroke();
}

function drawReversal(ctx: CanvasRenderingContext2D, r: number, t: number): void {
  ctx.rotate(-0.12);
  ctx.lineCap = 'round';
  const palette = ['#9f1239', '#ef4444', '#ffd7de', '#ffffff'];
  for (let i = 0; i < palette.length; i++) {
    ctx.globalAlpha = (1 - t * 0.76) * (1 - i * 0.11);
    ctx.strokeStyle = palette[i];
    ctx.lineWidth = 11 - i * 2.6;
    ctx.beginPath();
    ctx.ellipse(-r * i * 0.27, 0, r * (0.37 + t * 0.60), r * (0.50 + t * 0.80 - i * 0.07), 0, -1.34, 1.34);
    ctx.stroke();
  }
}

export function drawGojoSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('gojo-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const { radius } = effect.shape;
  const charging = effect.stage === 'warning';
  const pt = charging ? effect.origin : effect.shape.to;
  ctx.save();
  ctx.translate(pt.x - camera, -pt.y);
  if (material === 'gojo-blue') {
    drawPull(ctx, radius, sim.time, t);
  } else if (material === 'gojo-red') {
    energy(ctx, radius * (0.68 + t * 0.58), red);
  } else if (material === 'gojo-reversal') {
    drawReversal(ctx, radius, t);
  } else if (charging) {
    drawFusion(ctx, radius, clamp(effect.age / effect.delay));
  } else {
    const tail = Math.min(340, Math.max(2, pt.x - effect.origin.x));
    const hue = ctx.createLinearGradient(-tail - 1, 0, radius, 0);
    hue.addColorStop(0, '#7926d000');
    hue.addColorStop(0.76, '#a855f775');
    hue.addColorStop(1, '#f5e8ffbb');
    ctx.fillStyle = hue;
    ctx.beginPath();
    ctx.moveTo(-tail, -radius * 0.18);
    ctx.quadraticCurveTo(-radius, -radius * 0.80, 0, -radius * 0.57);
    ctx.lineTo(0, radius * 0.57);
    ctx.quadraticCurveTo(-radius, radius * 0.80, -tail, radius * 0.18);
    ctx.closePath();
    ctx.fill();
    energy(ctx, radius, purple);
    lightning(ctx, radius, sim.time);
    ctx.strokeStyle = '#ead2ff';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.93, radius * 0.70, sim.time * 4, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

export function gojoDistortionPose(entry: GojoDistortion, sim: SimulationState) {
  const x = entry.artwork.x + entry.artwork.w * 0.5;
  const y = entry.artwork.y + entry.artwork.h * 0.5;
  const elapsed = Math.max(0, sim.time - entry.at);
  if (entry.mode === 'launch') {
    const t = clamp(elapsed / GOJO.red.launch);
    const { width, height } = sim.viewport ?? { width: 960, height: 540 };
    const frame = getPlayfieldFrame(width, height, entry.playerX);
    const travel = Math.max(620, frame.cameraX + width / frame.scale - x + entry.artwork.w);
    return { x: x + travel * t, y: y + elapsed * 412 - elapsed * elapsed * 425, scale: 1, alpha: 1 - t ** 2, angle: elapsed * 10 };
  }
  if (entry.mode === 'freeze') {
    return { x: x + (sim.player.x - entry.playerX) * 0.90, y, scale: 1, alpha: 1, angle: 0 };
  }
  const t = clamp(elapsed / GOJO.blue.pull);
  const pull = t * t * (3 - 2 * t);
  return { x: x + (entry.x - x) * pull, y: y + (entry.y - y) * pull, scale: Math.max(0.025, 1 - pull),
    alpha: 1 - 0.5 * pull, angle: t * 0.38 };
}

export function drawGojoInfinity(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const x = p.x + p.size * 0.5 - camera;
  const y = -p.y - p.height * 0.50;
  const radius = GOJO.domain.guard;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const phase = sim.time * (0.55 + i * 0.14) + i * 1.3;
    ctx.globalAlpha = i === 0 ? 0.24 : 0.51;
    ctx.strokeStyle = i === 0 ? '#7dd3fc' : '#e0f2fe';
    ctx.lineWidth = 1.1 + (i === 0 ? 0.65 : 0);
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.76, i * 0.26, phase, phase + Math.PI * (i === 0 ? 2 : 0.80));
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGojoDomain(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  const at = sim.signature?.gojoDomainAt;
  const intro = at === undefined ? 1 : clamp((sim.time - at) / GOJO.domain.intro);
  const dim = ctx.createLinearGradient(0, 0, 0, height);
  dim.addColorStop(0, '#030514');
  dim.addColorStop(0.67, '#080d25');
  dim.addColorStop(1, '#152b4c');
  ctx.save();
  ctx.globalAlpha = 0.50 + intro * 0.31;
  ctx.fillStyle = dim;
  ctx.fillRect(0, 0, width, height);
  const x = width * 0.62;
  const y = height * 0.29;
  const r = Math.max(36, Math.min(width, height) * (0.10 + intro * 0.11));
  const halo = ctx.createRadialGradient(x, y, r * 0.58, x, y, r * 2.26);
  halo.addColorStop(0, '#03071200');
  halo.addColorStop(0.18, '#e0fbff');
  halo.addColorStop(0.29, '#75caff95');
  halo.addColorStop(0.58, '#425ca748');
  halo.addColorStop(1, '#15255100');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 2.26, y - r * 2.26, r * 4.52, r * 4.52);
  ctx.fillStyle = '#020308';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#dbf8ff';
  ctx.lineWidth = 1.45 + (1 - intro) * 3;
  ctx.stroke();
  for (let i = 0; i < 52; i++) {
    const light = seed(i + 15);
    const px = width - ((i * 84 + sim.time * (14 + light * 27)) % (width + 24));
    const py = (i * 51.3 + seed(i * 17) * height * 0.12) % Math.max(1, height * 0.78);
    if (Math.hypot(px - x, py - y) < r * 0.86) continue;
    ctx.globalAlpha = (0.17 + light * 0.52) * intro;
    ctx.strokeStyle = i % 4 ? '#f1f5ff' : '#9dd5ff';
    ctx.lineWidth = 0.7 + light * 1.3;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - (light * 17 + 2), py + light * 3);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGojoIntro(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  const at = sim.signature?.gojoDomainAt;
  if (at === undefined) return;
  const t = (sim.time - at) / GOJO.domain.intro;
  if (t < 0 || t >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, t * 8, (1 - t) * 5);
  ctx.textAlign = 'center';
  ctx.font = `900 ${Math.max(21, Math.min(55, width * 0.061))}px sans-serif`;
  ctx.strokeStyle = '#172043';
  ctx.lineWidth = 4;
  ctx.strokeText('VÔ LƯỢNG KHÔNG XỨ', width * 0.5, height * 0.37);
  ctx.fillStyle = '#f2fbff';
  ctx.fillText('VÔ LƯỢNG KHÔNG XỨ', width * 0.5, height * 0.37);
  ctx.restore();
}
