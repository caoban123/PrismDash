import { JINWOO, type ShadowMinion } from './jinwoo';
import { drawPixelCharacter } from './pixelCharacter';
import type { SkillEffect } from './signatureSkills';
import type { CubeSkin, SimulationState } from './types';

const TAU = Math.PI * 2;
const clamp = (n: number) => Math.max(0, Math.min(1, n));

function seed(i: number): number {
  const n = Math.sin(i * 65.51 + 9.11) * 43758.54;
  return n - Math.floor(n);
}

function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number): void {
  const mist = ctx.createRadialGradient(x, y, 0, x, y, r);
  mist.addColorStop(0, '#09090be8');
  mist.addColorStop(0.46, '#271346cd');
  mist.addColorStop(0.66, '#7c3aed71');
  mist.addColorStop(0.87, '#4338ca21');
  mist.addColorStop(1, '#312e8100');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = mist;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function blade(ctx: CanvasRenderingContext2D, x: number, y: number, span: number, angle: number, bend: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const steel = ctx.createLinearGradient(-span, 0, span, 0);
  steel.addColorStop(0, '#21183f00');
  steel.addColorStop(0.26, '#902ef0');
  steel.addColorStop(0.55, '#e7f7ff');
  steel.addColorStop(0.79, '#38bdf8');
  steel.addColorStop(1, '#1d4ed800');
  ctx.strokeStyle = steel;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-span, 0);
  ctx.quadraticCurveTo(0, bend, span, 0);
  ctx.stroke();
  ctx.strokeStyle = '#f3f6ff';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
}

function drawKnives(
  ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, effect: SkillEffect, camera: number, t: number,
): void {
  const tip = effect.shape.to;
  const x = tip.x - camera;
  const y = -tip.y;
  const echo = effect.material === 'jinwoo-echo';
  const span = Math.max(0, tip.x - effect.origin.x);
  const fade = 1 - t ** 3;
  for (let i = 2; i >= 0; i--) {
    ctx.save();
    ctx.translate(x - Math.min(span, 27 + 39 * i), y + i * 3);
    ctx.globalAlpha = fade * (0.80 - i * 0.20) * (echo ? 0.70 : 1);
    drawPixelCharacter(ctx, skin, 45, { anim: 'cast', silhouetteColor: i === 0 ? '#371859' : '#160e2b', time: sim.time });
    ctx.restore();
  }
  for (let i = 0; i < 5; i++) {
    const beat = t * 6 - i;
    if (beat < 0 || beat > 2.3) continue;
    const strikeX = x - Math.min(span, beat * 82);
    const strikeY = y + (seed(i + 10) - 0.5) * 62;
    const angle = i % 2 ? 0.64 : -0.72;
    ctx.globalAlpha = (1 - beat / 2.3) * fade;
    blade(ctx, strikeX, strikeY, echo ? 67 : 108, angle, i % 2 ? 27 : -26);
    if (i % 2 === 0) blade(ctx, strikeX, strikeY, 61, -angle, 0);
  }
}

function drawAuthority(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number): void {
  const fade = 1 - t ** 2;
  shadow(ctx, x, y, r * 1.30, fade * 0.56);
  const edge = ctx.createLinearGradient(x - r, y, x + r, y);
  edge.addColorStop(0, '#32197b00');
  edge.addColorStop(0.52, '#7857ea');
  edge.addColorStop(1, '#8bebff');
  ctx.strokeStyle = edge;
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = fade * (1 - i * 0.17);
    ctx.lineWidth = 5 - i;
    ctx.beginPath();
    ctx.ellipse(x - i * 24, y, r * (0.35 + i * 0.06), r * (0.91 - i * 0.13), -0.12, -2.1, 1.92);
    ctx.stroke();
  }
}

function drawLegionBeam(ctx: CanvasRenderingContext2D, left: number, x: number, y: number, r: number, t: number): void {
  const span = x - left;
  const fade = Math.min(1, (1 - t) * 4);
  const core = ctx.createLinearGradient(0, y - r, 0, y + r);
  core.addColorStop(0, '#5c1c9200');
  core.addColorStop(0.24, '#7629bc6b');
  core.addColorStop(0.44, '#d9a2ff');
  core.addColorStop(0.50, '#10051c');
  core.addColorStop(0.59, '#7025a4');
  core.addColorStop(0.79, '#4b2bc48c');
  core.addColorStop(1, '#30135b00');
  ctx.globalAlpha = fade;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.moveTo(left, y - 17);
  ctx.quadraticCurveTo(left + span * 0.29, y - r * 0.92, x, y - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(left + span * 0.27, y + r * 0.96, left, y + 17);
  ctx.fill();
  for (let i = 0; i < 26; i++) {
    const s = (seed(i * 3) + t * 2.4) % 1;
    const dy = (seed(i + 17) - 0.5) * 1.8 * r * (0.3 + s * 0.7);
    const start = left + span * s;
    ctx.globalAlpha = fade * (0.25 + seed(i) * 0.56);
    ctx.strokeStyle = i % 4 ? '#c793ff' : '#d2f9ff';
    ctx.lineWidth = 1 + seed(i + 8) * 2.1;
    ctx.beginPath();
    ctx.moveTo(start, y + dy);
    ctx.lineTo(Math.min(x + r, start + 28 + seed(i) * 92), y + dy * 1.13);
    ctx.stroke();
  }
}

export function drawJinwooSkill(
  ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, effect: SkillEffect, camera: number,
): boolean {
  const material = effect.material;
  if (!material?.startsWith('jinwoo-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const r = effect.shape.radius;
  ctx.save();
  if (material === 'jinwoo-daggers' || material === 'jinwoo-echo') {
    drawKnives(ctx, sim, skin, effect, camera, t);
  } else if (effect.stage === 'warning') {
    const t = clamp(effect.age / effect.delay);
    shadow(ctx, effect.origin.x - camera, -effect.origin.y, 23 + t * 43, t * 0.71);
    ctx.globalAlpha = t;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(effect.origin.x - camera, -effect.origin.y, 11 + t * 22, 13 + t * 23, t, 0, TAU);
    ctx.stroke();
  } else if (material === 'jinwoo-authority') {
    drawAuthority(ctx, effect.shape.to.x - camera, -effect.shape.to.y, r, t);
  } else {
    drawLegionBeam(ctx, effect.shape.from.x - camera, effect.shape.to.x - camera, -effect.shape.to.y, r, t);
  }
  ctx.restore();
  return true;
}

export function drawJinwooCrush(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, progress: number): void {
  ctx.save();
  const width = Math.max(13, w * (0.60 + progress * 0.28));
  const top = y - h - 11;
  ctx.globalAlpha = 0.75 + progress * 0.19;
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i === 1 ? '#d5f8ff' : '#8968fa';
    ctx.lineWidth = 3.4 - i * 0.55;
    ctx.beginPath();
    ctx.ellipse(x, top - i * 6, width + i * 6, 7 + i * 3.3, -0.09, 0, TAU);
    ctx.stroke();
  }
  const down = ctx.createLinearGradient(0, top, 0, y + 5);
  down.addColorStop(0, '#b7eeffba');
  down.addColorStop(1, '#6235a800');
  ctx.fillStyle = down;
  ctx.fillRect(x - width * 0.68, top, width * 1.36, y - top + 3);
  ctx.restore();
}

function drawMinion(ctx: CanvasRenderingContext2D, minion: ShadowMinion, sim: SimulationState, camera: number): void {
  const bug = minion.kind === 'beru';
  const hit = minion.strike;
  const recoil = hit ? clamp((sim.time - hit.at) / 0.23) : 1;
  const dive = hit && bug ? Math.sin(recoil * Math.PI) * 0.76 : 0;
  const x = minion.x + ((hit?.x ?? minion.x) - minion.x) * dive - camera;
  const y = -(minion.y + ((hit?.y ?? minion.y) - minion.y) * dive);
  const step = Math.sin(sim.time * 19);
  const wing = Math.sin(sim.time * 17) * 13;
  ctx.save();
  shadow(ctx, x, y, 53, 0.78);
  ctx.globalAlpha = 0.96;
  ctx.translate(x, y);
  ctx.strokeStyle = bug ? '#46b9eb' : '#a078ee';
  ctx.fillStyle = '#09090b';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  if (bug) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(-39, -31 * side - wing, -52, -23 * side - wing);
      ctx.lineTo(-31, 10 * side);
      ctx.lineTo(-10, 7 * side);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.beginPath();
  ctx.moveTo(-12, -9);
  ctx.lineTo(-12, -19);
  ctx.lineTo(bug ? -21 : -15, -31);
  ctx.lineTo(0, -24);
  ctx.lineTo(bug ? 17 : 9, -33);
  ctx.lineTo(13, -13);
  ctx.lineTo(21, -3);
  ctx.lineTo(9, 9);
  ctx.lineTo(8 + step * 7, 22);
  ctx.lineTo(-3 + step * 7, 22);
  ctx.lineTo(-6, 8);
  ctx.lineTo(-13 - step * 7, 23);
  ctx.lineTo(-22 - step * 7, 23);
  ctx.lineTo(-16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d6faff';
  ctx.fillRect(0, -17, 10, 2.2);
  if (!bug) {
    ctx.strokeStyle = '#c8a5fd';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(12, 3);
    ctx.lineTo(42, -30 + step * 8);
    ctx.stroke();
  }
  if (hit && recoil < 1) {
    ctx.globalAlpha = 1 - recoil;
    const dx = hit.x - camera - x;
    const dy = -hit.y - y;
    if (bug) {
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.quadraticCurveTo(dx * 0.46 + 25, dy * 0.28 - 18, dx, dy);
      ctx.strokeStyle = '#64ceff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    blade(ctx, dx, dy, bug ? 34 : 62, bug ? 0.86 : -0.68, bug ? -16 : 27);
    if (bug) blade(ctx, dx, dy - 7, 37, -0.64, 13);
  }
  ctx.restore();
}

export function drawJinwooShadows(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const runtime = sim.signature;
  if (runtime?.skinId !== 'jinwoo') return;
  const p = sim.player;
  ctx.save();
  for (const minion of runtime.shadowMinions ?? []) drawMinion(ctx, minion, sim, camera);
  for (const soul of runtime.shadowSouls ?? []) {
    const t = clamp((sim.time - soul.at) / JINWOO.knives.soulTravel);
    const x = soul.x + (p.x + p.size * 0.5 - soul.x) * t - camera;
    const y = -(soul.y + (p.y + p.height * 0.54 - soul.y) * t) - Math.sin(t * Math.PI) * 43;
    shadow(ctx, x, y, 20 - t * 9, 1 - t * 0.51);
    ctx.fillStyle = '#b885ff';
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  ctx.restore();
}

export function drawJinwooEyes(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const runtime = sim.signature;
  if (runtime?.skinId !== 'jinwoo' || (sim.invincibleTimer <= 0 && runtime.cast?.slot !== 'Q')) return;
  const p = sim.player;
  const x = p.x + p.size * 0.61 - camera;
  const y = -p.y - p.height * 0.72;
  const samples = runtime.shadowEyes ?? [];
  const older = samples[0];
  ctx.save();
  const line = ctx.createLinearGradient(older ? older.x - camera : x - 63, y, x + 20, y);
  line.addColorStop(0, '#1d4ed800');
  line.addColorStop(0.61, '#38bdf8ad');
  line.addColorStop(0.87, '#e0f7ff');
  line.addColorStop(1, '#38bdf800');
  ctx.beginPath();
  if (older) {
    ctx.moveTo(older.x - camera, -older.y);
    for (const p of samples.slice(1)) ctx.lineTo(p.x - camera, -p.y);
  } else {
    ctx.moveTo(x - 59, y + 2);
  }
  ctx.lineTo(x, y);
  ctx.lineTo(x + (runtime.cast?.slot === 'Q' ? 35 : 10), y - 1);
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#e5fbff';
  ctx.fillRect(x - 2, y - 1.6, 5, 3.2);
  ctx.restore();
}

export function drawJinwooAura(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const x = p.x + p.size * 0.5 - camera;
  const y = -p.y - p.height * 0.44;
  const fade = Math.min(1, sim.invincibleTimer * 2);
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const life = (sim.time * 1.2 + i / 7) % 1;
    const dx = Math.sin(sim.time * 4 + i * 2.4) * (13 + life * 18);
    shadow(ctx, x + dx - life * 24, y + 14 - life * 48, 18 + life * 18, fade * (1 - life) * 0.71);
  }
  ctx.restore();
}

export function drawJinwooNight(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, ground: number): void {
  const fade = Math.min(0.88, sim.invincibleTimer * 2);
  const night = ctx.createLinearGradient(0, 0, 0, ground);
  night.addColorStop(0, '#080819');
  night.addColorStop(0.52, '#160d30');
  night.addColorStop(1, '#492277');
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, width, ground);
  for (let i = 0; i < 32; i++) {
    const n = seed(i + 9);
    const life = (sim.time * (0.20 + n * 0.16) + n) % 1;
    const x = seed(i * 2 + 6) * width - life * 38;
    const y = ground - life * (ground * (0.42 + n * 0.55));
    ctx.globalAlpha = Math.sin(life * Math.PI) * fade;
    ctx.fillStyle = i % 5 ? '#9b64ed' : '#58d6f7';
    ctx.fillRect(x, y, 1.5 + n * 2.3, 2 + n * 3);
  }
  ctx.restore();
}

export function drawJinwooArise(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number, ground: number): void {
  const started = sim.signature?.shadowAriseAt;
  if (started === undefined) return;
  const age = sim.time - started;
  if (age >= JINWOO.legion.intro) return;
  const t = clamp(age / JINWOO.legion.intro);
  const fade = 1 - clamp((t - 0.62) / 0.38);
  ctx.save();
  ctx.globalAlpha = fade * 0.7;
  ctx.fillStyle = '#090715';
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 13; i++) {
    shadow(ctx, width * 0.22 + i * width * 0.055, ground - t * (22 + i * 2), 20 + t * (34 + seed(i) * 24), fade * 0.84);
  }
  ctx.globalAlpha = fade;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `950 ${Math.min(74, width * 0.15)}px system-ui`;
  ctx.shadowBlur = 22;
  ctx.shadowColor = '#7c3aed';
  ctx.fillStyle = '#efe5ff';
  ctx.fillText('TRỖI DẬY', width * 0.5, height * 0.44);
  ctx.restore();
}
