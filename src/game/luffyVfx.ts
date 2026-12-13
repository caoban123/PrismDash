import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';
import { LUFFY, type LuffyToonHit } from './luffy';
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
  shade.addColorStop(0, coated ? '#252938' : gear ? '#ffffff' : '#f2ad71');
  shade.addColorStop(0.42, coated ? '#501d29' : gear ? '#fff8e3' : '#e18b54');
  shade.addColorStop(1, coated ? '#111827' : gear ? '#aebdd9' : '#9b3c31');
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
  ctx.strokeStyle = coated ? '#451321' : gear ? '#899abb' : '#713a32';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-len * 0.81, bend * 0.46 - width * 0.27);
  ctx.bezierCurveTo(-len * 0.50, bend - width * 0.24, -len * 0.22, bend - width * 0.10, -r * 0.73, -width * 0.42);
  ctx.strokeStyle = coated ? '#db5c5a' : gear ? '#ffffff' : '#ffd4a9';
  ctx.lineWidth = 1.35;
  ctx.stroke();
  ctx.restore();
}

function drawKnuckles(ctx: CanvasRenderingContext2D, r: number, coated: boolean, gear: boolean): void {
  const diffuse = ctx.createLinearGradient(-r * 0.42, -r, r * 0.55, r * 0.75);
  diffuse.addColorStop(0, coated ? '#c16d66' : gear ? '#ffffff' : '#ffe3ae');
  diffuse.addColorStop(0.38, coated ? '#403143' : gear ? '#fff8e3' : '#e79c67');
  diffuse.addColorStop(0.78, coated ? '#111827' : gear ? '#d9e5fe' : '#9d4d45');
  diffuse.addColorStop(1, coated ? '#472030' : gear ? '#a8b9da' : '#b9674b');
  ctx.beginPath();
  ctx.moveTo(-r * 0.83, -r * 0.54);
  ctx.bezierCurveTo(-r * 0.55, -r * 0.91, -r * 0.14, -r * 0.89, r * 0.24, -r * 0.77);
  ctx.bezierCurveTo(r * 0.69, -r * 0.85, r * 0.96, -r * 0.48, r * 0.98, -r * 0.14);
  ctx.bezierCurveTo(r * 1.12, r * 0.40, r * 0.87, r * 0.65, r * 0.53, r * 0.70);
  ctx.bezierCurveTo(-r * 0.05, r * 0.88, -r * 0.39, r * 0.68, -r * 0.75, r * 0.40);
  ctx.closePath();
  ctx.fillStyle = diffuse;
  ctx.fill();
  ctx.strokeStyle = coated ? '#321424' : gear ? '#9aabce' : '#713a30';
  ctx.lineWidth = Math.max(1.2, r * 0.065);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const y = (-0.59 + i * 0.32) * r;
    const x = (0.48 + Math.sin(i * 0.9) * 0.23) * r;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.36, y + r * 0.05);
    ctx.quadraticCurveTo(x - r * 0.02, y - r * 0.13, x + r * 0.20, y + r * 0.02);
    ctx.strokeStyle = coated ? '#ae7b81' : gear ? '#f6fbff' : '#ffd2a0';
    ctx.lineWidth = Math.max(0.9, r * 0.037);
    ctx.globalAlpha = 0.35 + i * 0.065;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(-r * 0.31, r * 0.41);
  ctx.bezierCurveTo(-r * 0.19, r * 0.12, r * 0.24, r * 0.03, r * 0.42, r * 0.29);
  ctx.bezierCurveTo(r * 0.49, r * 0.58, r * 0.11, r * 0.71, -r * 0.18, r * 0.69);
  ctx.fillStyle = coated ? '#604152' : gear ? '#dee9ff' : '#b8624c';
  ctx.fill();
}

function drawPunch(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): void {
  const p = sim.player;
  const shoulderX = p.x + p.size * 0.78 - camera;
  const shoulderY = -p.y - p.height * 0.60;
  const roc = effect.material === 'luffy-roc';
  const coated = !effect.gear;
  const charge = effect.stage === 'warning';
  const elapsed = Math.max(0, effect.age - effect.delay);
  const t = clamp(elapsed / effect.duration);
  const windup = charge ? clamp(effect.age / effect.delay) : 1;
  const r = effect.shape.radius * (charge ? 0.55 + windup * 0.45 : 1);
  const x = charge ? shoulderX - r * 0.39 : effect.shape.to.x - camera;
  const y = charge ? shoulderY - r * (roc ? 0.32 : 0.1) : -effect.shape.to.y;
  const length = Math.hypot(x - shoulderX, y - shoulderY);
  const angle = charge ? -0.15 : Math.atan2(y - shoulderY, x - shoulderX);
  if (charge && !roc) return;
  if (charge && roc) {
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
  if (roc) {
    const heat = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r * 1.9);
    heat.addColorStop(0, '#fff0aacc');
    heat.addColorStop(0.56, '#ff54168a');
    heat.addColorStop(1, '#a1231900');
    ctx.fillStyle = heat;
    ctx.fillRect(-r * 1.9, -r * 1.9, r * 3.8, r * 3.8);
    for (let i = 0; i < 18; i++) {
      const jitter = noise(i + 6);
      const back = r * 0.35 + noise(i + 37) * Math.max(r, length * 0.62);
      const yy = (jitter - 0.5) * r * 2.65;
      const wave = Math.sin(effect.age * 30 + i);
      ctx.globalAlpha = 0.3 + 0.70 * jitter;
      ctx.strokeStyle = i % 4 ? '#f97316' : '#fff0a0';
      ctx.lineWidth = 1.5 + jitter * 4;
      ctx.beginPath();
      ctx.moveTo(-back, yy);
      ctx.quadraticCurveTo(-back + r * 0.42, yy + wave * 14, -back + r * (0.53 + jitter), yy * 0.82);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  drawArm(ctx, 0, 0, length, r, Math.sin(t * Math.PI * (effect.gear ? 2.4 : 1)) * r * (effect.gear ? 0.56 : 0.22), coated, Boolean(effect.gear));
  drawKnuckles(ctx, r, coated, Boolean(effect.gear));
  if (coated || (!charge && t < 0.55)) {
    const count = roc ? 12 : 6;
    for (let i = 0; i < count; i += 1) {
      const a = (coated ? TAU : Math.PI * 0.8) * i / count + (coated ? effect.age * 3 : 2);
      ctx.strokeStyle = coated ? (i % 3 === 0 ? '#111827' : '#ef4444') : '#fef3c7';
      ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.05;
      ctx.globalAlpha = (charge ? windup : 1) * (0.28 + noise(i + 20) * 0.59);
      spark(ctx, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.72, r * (0.37 + noise(i) * 0.92), a, i * 7 + Math.floor(effect.age * 21));
    }
  }
}

function drawImpact(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): void {
  if (effect.stage === 'warning') return;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const bounce = effect.material === 'luffy-bounce';
  const thunder = effect.material === 'luffy-thunder';
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const r = effect.shape.radius;
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 4; i += 1) {
    ctx.strokeStyle = bounce ? '#f0f5ff' : thunder ? (i % 2 ? '#fde047' : '#ffffff')
      : (i % 2 ? '#111827' : '#ef4444');
    ctx.globalAlpha = (1 - t) * (1 - i * 0.16);
    ctx.lineWidth = (bounce ? 2.1 : 5.4) - i * 0.37;
    const size = r * (0.11 + t * (1.2 + i * 0.13));
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * (bounce ? 0.54 : 0.92), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  if (!bounce) {
    const burst = ctx.createRadialGradient(x, y, 1, x, y, r * (0.55 + t * 0.45));
    burst.addColorStop(0, '#ffffff');
    burst.addColorStop(0.45, thunder ? '#fde047cf' : '#ff7a21e0');
    burst.addColorStop(1, '#ef444400');
    ctx.globalAlpha = (1 - t) ** 2 * 0.82;
    ctx.fillStyle = burst;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    const firstShock = Math.max(0, 1 - t * 2.1);
    if (firstShock > 0) {
      ctx.globalAlpha = firstShock * 0.92;
      for (let i = 0; i < 12; i += 1) {
        ctx.strokeStyle = thunder ? (i % 2 ? '#fde047' : '#fffceb') : (i % 2 ? '#111827' : '#ef4444');
        ctx.lineWidth = 0.9 + noise(i + 10) * 2.2;
        spark(ctx, x, y, r * (0.55 + noise(i * 5)) * (0.44 + t), i * TAU / 12, i * 11);
      }
    }
  }
}

function drawKaminari(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): void {
  const charging = effect.stage === 'warning';
  const t = charging ? clamp(effect.age / effect.delay) : clamp((effect.age - effect.delay) / effect.duration);
  const tip = charging ? effect.origin : effect.shape.to;
  const x = tip.x - camera;
  const y = -tip.y - (charging ? (1 - t ** 1.5) * 440 : 0);
  ctx.translate(x, y);
  ctx.rotate(charging ? 1.3 - 1.1 * t : Math.sin(t * Math.PI * 2) * 0.16);
  const span = charging ? 108 + t * 53 : 148 + t * 57;
  for (let i = 0; i < 7; i++) {
    ctx.lineWidth = 2 + i % 2;
    ctx.strokeStyle = i % 3 ? '#fde047' : '#ffffff';
    ctx.globalAlpha = charging ? 0.38 + t * 0.5 : 0.48 + 0.36 * noise(i + 2);
    spark(ctx, -i * span * 0.09, (noise(i * 4) - 0.5) * 65, 38 + i * 12, Math.PI * (0.4 + i * 0.18), i * 19);
  }
  ctx.globalAlpha = 1;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#211b32';
  const gold = ctx.createLinearGradient(-span, -26, 8, 18);
  gold.addColorStop(0, '#f59e0b');
  gold.addColorStop(0.50, '#fde047');
  gold.addColorStop(1, '#fffbdb');
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(span * 0.19, 0);
  ctx.lineTo(-span * 0.35, 22);
  ctx.lineTo(-span * 0.25, 1);
  ctx.lineTo(-span * 0.72, 15);
  ctx.lineTo(-span * 0.65, -1);
  ctx.lineTo(-span, -15);
  ctx.lineTo(-span * 0.62, -34);
  ctx.lineTo(-span * 0.69, -15);
  ctx.lineTo(-span * 0.24, -29);
  ctx.lineTo(-span * 0.33, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawLuffySkill(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number): boolean {
  if (sim.signature?.skinId !== 'luffy') return false;
  const material = effect.material;
  if (!material?.startsWith('luffy-')) return false;
  ctx.save();
  if (material === 'luffy-gatling' || material === 'luffy-roc' || material === 'luffy-whip') drawPunch(ctx, sim, effect, camera);
  else if (material === 'luffy-kaminari') drawKaminari(ctx, effect, camera);
  else drawImpact(ctx, effect, camera);
  ctx.restore();
  return true;
}

export function luffyToonPose(hit: LuffyToonHit, time: number) {
  const age = Math.max(0, time - hit.at);
  const flatten = clamp(age / (hit.launch ? LUFFY.toon.squash * 0.53 : LUFFY.toon.squash));
  const release = hit.launch ? clamp((age - LUFFY.toon.squash * 0.53) / (LUFFY.toon.squash * 0.47)) : 0;
  const fly = hit.launch ? Math.max(0, age - LUFFY.toon.squash) : 0;
  const t = clamp(fly / (LUFFY.toon.life - LUFFY.toon.squash));
  return {
    sx: blend(blend(1, 1.6, flatten), 0.4 + 0.60 * t, release),
    sy: blend(blend(1, 0.3, flatten), 1.5 - 0.5 * t, release),
    dx: fly * 255, dy: -(190 * fly - 170 * fly * fly),
    angle: fly * 8.5,
    alpha: hit.launch ? 1 - t ** 1.8 : 1 - clamp((age - LUFFY.toon.squash) / 0.07),
  };
}

export function drawLuffyToonPuff(ctx: CanvasRenderingContext2D, x: number, y: number, age: number): void {
  const t = (age - LUFFY.toon.squash * 0.76) / (LUFFY.toon.life - LUFFY.toon.squash * 0.76);
  if (t < 0 || t >= 1) return;
  ctx.save();
  ctx.globalAlpha = (1 - t) * 0.92;
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9;
    const distance = 9 + t * (41 + noise(i) * 27);
    ctx.fillStyle = i % 3 ? '#fffff7' : '#e6ecff';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * distance, y + Math.sin(a) * distance * 0.72 - 21 * t, 5 + (1 - t) * (10 + i % 3), 0, TAU);
    ctx.fill();
    if (i % 2) {
      const starX = x + Math.cos(a) * (distance + 16);
      const starY = y + Math.sin(a) * (distance + 14);
      ctx.beginPath();
      for (let n = 0; n < 10; n++) {
        const angle = a + n * Math.PI / 5;
        const size = (n % 2 ? 4 : 9) * (1 - 0.65 * t);
        const sx = starX + Math.cos(angle) * size;
        const sy = starY + Math.sin(angle) * size;
        if (n === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = '#fde047';
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 14px monospace';
  ctx.strokeStyle = '#44435d';
  ctx.lineWidth = 3;
  ctx.strokeText('POOF!', x, y - 18 - t * 23);
  ctx.fillStyle = '#fffdf2';
  ctx.fillText('POOF!', x, y - 18 - t * 23);
  ctx.restore();
}

export function drawLuffySky(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  ctx.save();
  const day = ctx.createLinearGradient(0, 0, 0, height);
  day.addColorStop(0, '#fff5cd41');
  day.addColorStop(1, '#ffffff00');
  ctx.fillStyle = day;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 8; i++) {
    const x = width + 60 - ((sim.time * (88 + i % 3 * 37) + i * 177) % (width + 190));
    const y = height * (0.13 + i % 4 * 0.105);
    ctx.fillStyle = i % 2 ? '#eef6ff54' : '#fffdeb55';
    ctx.beginPath();
    ctx.ellipse(x, y, 34 + i % 3 * 13, 12, 0, 0, TAU);
    ctx.ellipse(x + 13, y - 8, 23, 14, 0, 0, TAU);
    ctx.ellipse(x - 17, y - 4, 24, 10, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLuffyIntro(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  const start = sim.signature?.luffyGearAt;
  if (start === undefined) return;
  const t = (sim.time - start) / LUFFY.gear.intro;
  if (t < 0 || t >= 1) return;
  ctx.save();
  ctx.globalAlpha = Math.sin(t * Math.PI * 2) ** 2 * (1 - t) * 0.24;
  ctx.fillStyle = '#ffefad';
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = Math.min(1, t * 7, (1 - t) * 5);
  ctx.textAlign = 'center';
  ctx.font = `italic 900 ${Math.max(24, Math.min(72, width * 0.095))}px sans-serif`;
  ctx.strokeStyle = '#352a48';
  ctx.fillStyle = '#fff8d7';
  ctx.lineWidth = 5;
  ctx.strokeText('GEAR 5', width * 0.5, height * 0.32);
  ctx.fillText('GEAR 5', width * 0.5, height * 0.32);
  ctx.restore();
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
