import type { SimulationState } from './types';
import type { ZenitsuTrace } from './zenitsu';
import { drawMaterialDust } from './ultimateMaterialVfx';

type Point = { x: number; y: number };
const TAU = Math.PI * 2;
const clamp = (t: number) => Math.max(0, Math.min(1, t));

function sparkNoise(x: number): number {
  const value = Math.sin(x * 41.93 + 10.4) * 41351.1;
  return value - Math.floor(value);
}

function stroke(ctx: CanvasRenderingContext2D, points: Point[]): void {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
}

function fork(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, angle: number, seed: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const points = [{ x: 0, y: 0 }];
  for (let i = 1; i < 8; i += 1) {
    const t = i / 8;
    const bend = (sparkNoise(seed + i * 27) - 0.5) * Math.sin(t * Math.PI) * length * 0.50;
    points.push({ x: t * length, y: bend });
    if (i === 3 || i === 5) {
      const sign = i === 3 ? -1 : 1;
      stroke(ctx, [{ x: t * length, y: bend }, { x: t * length + length * 0.12, y: bend + sign * length * 0.16 },
        { x: t * length + length * 0.27, y: bend + sign * length * 0.29 }]);
    }
  }
  points.push({ x: length, y: 0 });
  stroke(ctx, points);
  ctx.restore();
}

function drawDragonCrest(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, fade: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';
  const light = ctx.createRadialGradient(16, 0, 3, 16, 0, 144);
  light.addColorStop(0, '#fff3a8ca');
  light.addColorStop(0.34, '#ffaf4c71');
  light.addColorStop(1, '#684ef500');
  ctx.fillStyle = light;
  ctx.globalAlpha = fade * 0.72;
  ctx.fillRect(-136, -138, 296, 276);
  ctx.globalAlpha = fade;
  ctx.strokeStyle = '#fff2bf';
  ctx.lineWidth = 2.8;
  stroke(ctx, [{ x: -122, y: 31 }, { x: -85, y: 8 }, { x: -43, y: 15 }, { x: -14, y: -22 }, { x: -26, y: -47 },
    { x: 14, y: -34 }, { x: 37, y: -23 }, { x: 66, y: -19 }, { x: 82, y: -6 }, { x: 45, y: 4 }, { x: 66, y: 18 },
    { x: 32, y: 22 }, { x: 12, y: 9 }, { x: -17, y: 41 }, { x: -74, y: 65 }]);
  ctx.strokeStyle = '#67b7ff';
  ctx.lineWidth = 1.6;
  stroke(ctx, [{ x: -47, y: 2 }, { x: -32, y: -21 }, { x: -40, y: -48 }, { x: -67, y: -63 }]);
  stroke(ctx, [{ x: 20, y: -16 }, { x: 45, y: -13 }, { x: 57, y: -16 }]);
  for (let i = 0; i < 6; i += 1) {
    ctx.strokeStyle = i % 2 ? '#ffe586' : '#8f9dff';
    fork(ctx, -9, 3, 43 + sparkNoise(i) * 52, -2.17 + i * 0.89, 11 + i * 27);
  }
  ctx.restore();
}

function drawTrace(ctx: CanvasRenderingContext2D, trace: ZenitsuTrace, simTime: number, cameraX: number): void {
  if (trace.points.length < 2) return;
  const age = simTime - trace.updated;
  const trailLife = trace.mode === 'dragon' ? 0.47 : trace.mode === 'counter' ? 0.39 : 0.29;
  const fade = 1 - clamp(age / trailLife);
  if (fade <= 0) return;
  const points = trace.points.map((point) => ({ x: point.x - cameraX, y: -point.y }));
  const start = points[0];
  const end = points[points.length - 1];
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const finisher = trace.mode === 'dragon' && trace.leg === 2;
  const light = trace.mode === 'dodge' ? '#8faaff' : trace.leg === 1 ? '#82c8ff' : '#ffd451';
  ctx.save();
  if (trace.mode !== 'dodge') drawMaterialDust(ctx, start.x, start.y + 15, Math.max(12, end.x - start.x), finisher ? 29 : 16, age, 0.44 * fade);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = ctx.lineJoin = 'round';
  // A narrow white blade edge inside a blue/gold corona.
  for (const [width, color, opacity] of [
    [finisher ? 35 : 21, '#573aca', 0.19],
    [finisher ? 18 : 10, light, 0.34],
    [finisher ? 5 : 3, '#fff9d6', 0.92],
  ] as const) {
    ctx.globalAlpha = fade * opacity;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    stroke(ctx, points);
  }
  const seed = Math.floor(trace.started * 97);
  for (let i = 0; i < (finisher ? 24 : 15); i += 1) {
    const p = points[Math.min(points.length - 1, Math.floor(sparkNoise(seed + i * 18) * points.length))];
    const side = i % 2 ? -1 : 1;
    const distance = (14 + sparkNoise(i * 23 + seed) * (finisher ? 73 : 49)) * (1 + age * 0.7);
    ctx.strokeStyle = i % 3 === 0 ? '#a4ceff' : '#fff2ac';
    ctx.lineWidth = i % 3 === 0 ? 0.95 : 1.7;
    ctx.globalAlpha = fade * (0.36 + sparkNoise(i + 20) * 0.44);
    fork(ctx, p.x, p.y, distance, angle + side * (0.42 + sparkNoise(i * 31) * 2.14), seed + i * 17);
  }
  ctx.restore();
  if (finisher && length > 35) drawDragonCrest(ctx, end.x, end.y, angle * 0.48, fade);
}

export function drawZenitsuSkills(ctx: CanvasRenderingContext2D, sim: SimulationState, cameraX: number): void {
  const runtime = sim.signature;
  if (runtime?.skinId !== 'zenitsu') return;
  for (const trace of runtime.zenitsuTraces ?? []) drawTrace(ctx, trace, sim.time, cameraX);
  const move = runtime.movement;
  const p = sim.player;
  const x = p.x + p.size * 0.58 - cameraX;
  const y = -p.y - p.height * 0.46;
  ctx.save();
  if (move?.zenitsu && !move.started && move.elapsed <= 0) {
    const end = move.points[move.leg];
    const charge = clamp(1 + move.elapsed / (move.zenitsu === 'dragon' && move.leg === 0 ? 0.32 : 0.06));
    const target = { x: end.x + p.size / 2 - cameraX, y: -end.y - p.height / 2 };
    ctx.strokeStyle = '#ffdf76';
    ctx.lineWidth = 1.1;
    ctx.globalAlpha = 0.27 + charge * 0.48;
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + target.x) / 2, (y + target.y) / 2 - move.height, target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 34 + charge * 29);
    glow.addColorStop(0, '#fff9d1');
    glow.addColorStop(0.25, '#ffc85080');
    glow.addColorStop(1, '#7a44d000');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 62, y - 62, 124, 124);
    ctx.strokeStyle = '#fff6be';
    ctx.lineWidth = 1.65;
    for (let i = 0; i < 5; i += 1) fork(ctx, x, y, 19 + charge * 28, -TAU * i / 5 + charge, i * 17);
  }
  if (sim.invincibleTimer > 0) {
    const charged = runtime.zenitsuCounterReady;
    const color = charged ? '#ffe373' : runtime.dodgeReady ? '#b8dcff' : '#9291de';
    ctx.globalAlpha = charged ? 0.91 : 0.52;
    ctx.strokeStyle = color;
    ctx.lineWidth = charged ? 2.45 : 1.45;
    const orbit = sim.time * 5;
    ctx.beginPath();
    ctx.ellipse(x - 4, y + 15, 34 + Math.sin(orbit) * 4, 13, -0.11, Math.PI * 0.13, Math.PI * 0.91);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x - 4, y + 15, 35, 13, -0.11, Math.PI * 1.12, Math.PI * 1.77);
    ctx.stroke();
    if (charged) fork(ctx, x - 18, y - 3, 43, -0.61, Math.floor(sim.time * 15));
  }
  ctx.restore();
}
