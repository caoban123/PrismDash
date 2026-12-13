import type { SkillEffect } from './signatureSkills';
import type { SimulationState } from './types';
import { SUKUNA, type SukunaCut } from './sukuna';
import { PIXELS_PER_METER } from './physics';

type Point = [number, number];
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

function noise(seed: number): number {
  const value = Math.sin(seed * 17.51 + 3.4) * 43758.54;
  return value - Math.floor(value);
}

function polygon(ctx: CanvasRenderingContext2D, points: Point[]): void {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.closePath();
}

function outline(cut: SukunaCut): Point[] {
  if (cut.kind === 'sawblade') {
    return Array.from({ length: 24 }, (_, i) => {
      const a = i * TAU / 24;
      const r = i % 2 ? 0.41 : 0.5;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
  }
  if (cut.kind.endsWith('spike')) {
    const teeth = cut.kind === 'triple_spike' ? 3 : cut.kind === 'double_spike' ? 2 : 1;
    const points: Point[] = [[-0.5, 0.5]];
    for (let i = 0; i < teeth; i++) {
      points.push([(i + 0.5) / teeth - 0.5, -0.5], [(i + 1) / teeth - 0.5, 0.5]);
    }
    return points;
  }
  return [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
}

function clipHalf(points: Point[], slope: number, side: number): Point[] {
  const result: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[(i + 1) % points.length];
    const d = side * (y - slope * x);
    const nd = side * (ny - slope * nx);
    if (d >= 0) result.push([x, y]);
    if ((d > 0 && nd < 0) || (d < 0 && nd > 0)) {
      const t = d / (d - nd);
      result.push([x + (nx - x) * t, y + (ny - y) * t]);
    }
  }
  return result;
}

function lightSlash(ctx: CanvasRenderingContext2D, from: Point, to: Point, width: number, world: boolean): void {
  const edge = ctx.createLinearGradient(...from, ...to);
  edge.addColorStop(0, world ? '#b279ff00' : '#e8284a00');
  edge.addColorStop(0.15, world ? '#a96cff' : '#a11c3b');
  edge.addColorStop(0.52, world ? '#ede1ff' : '#ff3d60');
  edge.addColorStop(0.84, world ? '#9b5dea' : '#a92342');
  edge.addColorStop(1, '#ffedf300');
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.strokeStyle = world ? '#150d23' : '#3d1026';
  ctx.lineWidth = width * 2.8;
  ctx.stroke();
  ctx.strokeStyle = edge;
  ctx.lineWidth = width * 1.55;
  ctx.stroke();
  ctx.strokeStyle = '#fff4ee';
  ctx.lineWidth = width * 0.43;
  ctx.stroke();
}

export function drawSukunaCuts(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  for (const cut of sim.signature?.sukunaCuts ?? []) {
    const age = sim.time - cut.at;
    const slide = clamp(age / SUKUNA.slash.fragmentSlide);
    const fade = 1 - clamp((age - SUKUNA.slash.fragmentSlide) / (SUKUNA.slash.fragmentLife - SUKUNA.slash.fragmentSlide));
    const world = cut.pattern === 'world';
    const slopes = cut.pattern === 'cross' || world ? [0.76, -0.83] : [cut.pattern === 'up' ? -0.78 : 0.78];
    const silhouette = outline(cut);
    let pieces = [silhouette];
    for (const slope of slopes) {
      pieces = pieces.flatMap((points) => [-1, 1].map((side) => clipHalf(points, slope, side)).filter((part) => part.length >= 3));
    }
    ctx.save();
    ctx.translate(cut.x + cut.w * 0.5 - camera, -cut.y - cut.h * 0.5);
    const scalePoints = (points: Point[]): Point[] => points.map(([x, y]) => [x * cut.w, y * cut.h]);
    for (const piece of pieces) {
      const center = piece.reduce(([x, y], [a, b]): Point => [x + a / piece.length, y + b / piece.length], [0, 0] as Point);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(center[0] * slide * 35, center[1] * slide * 30);
      ctx.rotate(center[0] * slide * 0.3);
      ctx.fillStyle = cut.kind === 'sawblade' ? '#782344' : '#37182e';
      ctx.strokeStyle = world ? '#d99bff' : '#ff6f90';
      ctx.lineWidth = 1.6;
      polygon(ctx, scalePoints(piece));
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = 1 - clamp(age / 0.16);
    polygon(ctx, scalePoints(silhouette));
    ctx.clip();
    for (const [i, slope] of (slopes.length === 1 ? [slopes[0], slopes[0]] : [...slopes, slopes[0]]).entries()) {
      const offset = i === 0 ? -0.06 : i === 1 ? 0.06 : 0.19;
      lightSlash(ctx, [-cut.w * 0.58, cut.h * (-slope * 0.58 + offset)],
        [cut.w * 0.58, cut.h * (slope * 0.58 + offset)], 2.5, world);
    }
    ctx.restore();
    if (age > SUKUNA.slash.fragmentSlide) {
      for (let i = 0; i < 16; i++) {
        const n = noise(i + cut.w);
        const x = (n - 0.5) * (cut.w + (1 - fade) * 48);
        const y = (noise(i * 9) - 0.5) * cut.h - (1 - fade) * (9 + 29 * n);
        ctx.globalAlpha = fade * (0.45 + n * 0.52);
        ctx.fillStyle = i % 3 ? '#150e1b' : '#fa3954';
        ctx.fillRect(x, y, 2.5 + 5 * n, 1.4 + n * 4);
      }
    }
    ctx.restore();
  }
}

function drawScorch(ctx: CanvasRenderingContext2D, left: number, right: number, t: number): void {
  const fade = 1 - t;
  if (right <= left) return;
  const heat = ctx.createLinearGradient(left, 0, right, 0);
  heat.addColorStop(0, '#e3632100');
  heat.addColorStop(0.32, '#ae321e7a');
  heat.addColorStop(1, '#ff8c4dd9');
  ctx.globalAlpha = fade;
  ctx.fillStyle = heat;
  ctx.fillRect(left, -5, right - left, 8);
  for (let i = 0; i < 28; i++) {
    const n = noise(i * 4 + 2);
    const x = left + n * (right - left) - t * (52 + 160 * noise(i));
    const y = -3 - t * (18 + 90 * n);
    ctx.fillStyle = i % 3 ? '#f46933' : '#fff0a4';
    ctx.globalAlpha = fade * (0.3 + n * 0.67);
    ctx.fillRect(x, y, 3 + n * 12, 1 + n * 2.5);
  }
}

function drawFire(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, hell: boolean): void {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
  halo.addColorStop(0, '#fff7b2ec');
  halo.addColorStop(0.2, '#ffb83bca');
  halo.addColorStop(0.54, hell ? '#fb562b62' : '#f8783061');
  halo.addColorStop(1, '#b8261600');
  ctx.fillStyle = halo;
  ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  const shaft = ctx.createLinearGradient(x - r * 8, y, x + r, y);
  shaft.addColorStop(0, '#b9231800');
  shaft.addColorStop(0.5, '#f05d29');
  shaft.addColorStop(0.87, '#ffcf60');
  shaft.addColorStop(1, '#fff6c9');
  ctx.fillStyle = shaft;
  for (let i = 0; i < 10; i++) {
    const n = noise(i + 1);
    const dy = (i - 4.5) * r * 0.19;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.bezierCurveTo(x - r * 0.6, y + dy * 1.4, x - r * 2.3, y + dy * 1.9,
      x - r * (2.4 + 5 * n), y + dy + Math.sin(t * 26 + i) * r * 0.49);
    ctx.quadraticCurveTo(x - r * 1.2, y + dy * 0.2, x + r, y);
    ctx.fill();
  }
}

function drawColumn(ctx: CanvasRenderingContext2D, x: number, r: number, t: number, hell: boolean): void {
  const height = SUKUNA.fuga.height * clamp(0.05 + t * 7.6);
  const fade = (1 - t) ** 0.68;
  const flame = ctx.createLinearGradient(x - r, 0, x + r, 0);
  flame.addColorStop(0, '#c8331b00');
  flame.addColorStop(0.24, '#e23a29a5');
  flame.addColorStop(0.45, '#ffaf53');
  flame.addColorStop(0.53, '#fff5af');
  flame.addColorStop(0.72, '#f8873f');
  flame.addColorStop(1, '#96192a00');
  ctx.fillStyle = flame;
  ctx.globalAlpha = fade * 0.86;
  for (let i = 0; i < (hell ? 9 : 6); i++) {
    const spread = (i - (hell ? 4 : 2.5)) / (hell ? 5 : 3);
    const dx = spread * r * 0.76;
    const tip = x + dx + Math.sin(i * 1.63 + t * 19) * r * 0.36;
    const top = -height * (0.65 + noise(i) * 0.45);
    ctx.beginPath();
    ctx.moveTo(x + dx - r * 0.39, 3);
    ctx.bezierCurveTo(x + dx - r * 0.29, top * 0.50, tip + r * 0.14, top * 0.71, tip, top);
    ctx.bezierCurveTo(tip + r * 0.54, top * 0.65, x + dx + r * 0.14, top * 0.22, x + dx + r * 0.40, 0);
    ctx.fill();
  }
  ctx.strokeStyle = '#ffe2a5';
  ctx.lineWidth = 2 + 4 * fade;
  ctx.beginPath();
  ctx.ellipse(x, -8, r * (0.68 + t), Math.max(5, r * 0.18 * (1 + t)), 0, 0, TAU);
  ctx.stroke();
}

export function drawSukunaSkill(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('sukuna-')) return false;
  const t = clamp((effect.age - effect.delay) / effect.duration);
  const x = effect.stage === 'warning' ? effect.origin.x - camera : effect.shape.to.x - camera;
  const y = effect.stage === 'warning' ? -effect.origin.y : -effect.shape.to.y;
  const left = effect.origin.x - camera;
  const r = effect.shape.radius;
  ctx.save();
  if (material === 'sukuna-sweep' || material === 'sukuna-world') {
    const world = material === 'sukuna-world';
    ctx.globalAlpha = (1 - t) ** 1.2 * (world ? 1 : 0.75);
    lightSlash(ctx, [left, y + r * 0.65], [x, y - r * 0.64], world ? 12 : 3, world);
    lightSlash(ctx, [left + (x - left) * 0.16, y - r * 0.49], [x - 12, y + r * 0.5], world ? 6 : 2, world);
  } else if (effect.stage === 'warning') {
    const charge = clamp(effect.age / effect.delay);
    ctx.globalAlpha = charge;
    ctx.strokeStyle = '#ffd88c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x - 10, y, 29, 48, -0.18, -1.4, 1.32);
    ctx.stroke();
    drawFire(ctx, x + 16, y, 8 + 13 * charge, charge, false);
    ctx.globalAlpha = charge * 0.80;
    ctx.fillStyle = '#ffcc87';
    ctx.font = '900 20px system-ui';
    ctx.fillText('KHAI', x - 12, y - 47);
  } else if (material === 'sukuna-arrow' || material === 'sukuna-hell-arrow') {
    drawScorch(ctx, left, x, 0.25);
    ctx.globalAlpha = 1;
    drawFire(ctx, x, y, r, t, material === 'sukuna-hell-arrow');
  } else if (material === 'sukuna-column' || material === 'sukuna-hell-column') {
    drawColumn(ctx, x, r, t, material === 'sukuna-hell-column');
  } else if (material === 'sukuna-scorch') {
    drawScorch(ctx, left, x, t);
  } else {
    ctx.globalAlpha = (1 - t) * 0.78;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffde9a';
    ctx.beginPath();
    ctx.ellipse(x, y, 31 + t * 24, r * 0.94, -0.14, -2.05, 1.9);
    ctx.stroke();
    drawScorch(ctx, Math.max(left, x - 390), x, t);
  }
  ctx.restore();
  return true;
}

export function drawSukunaShrine(
  ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number, ground: number,
): void {
  const fade = Math.min(1, sim.invincibleTimer * 2.3);
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#050209');
  sky.addColorStop(0.44, '#240713');
  sky.addColorStop(0.78, '#750b2b');
  sky.addColorStop(1, '#1b0610');
  ctx.save();
  ctx.globalAlpha = fade * 0.95;
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  const travel = sim.player.x - (sim.signature?.sukunaDomainX ?? sim.player.x);
  const horizon = width * 0.73 - travel * 0.061;
  const s = Math.min(1.85, Math.min(width, height) / 420);
  ctx.translate(horizon, ground + 13);
  ctx.scale(s, s);
  const halo = ctx.createRadialGradient(0, -148, 12, 0, -148, 233);
  halo.addColorStop(0, '#e9524b73');
  halo.addColorStop(0.48, '#ba193651');
  halo.addColorStop(1, '#4a0a1b00');
  ctx.fillStyle = halo;
  ctx.fillRect(-235, -382, 470, 468);
  ctx.fillStyle = '#10050d';
  ctx.fillRect(-91, -141, 182, 151);
  ctx.fillRect(-57, -194, 114, 52);
  for (let i = 0; i < 3; i++) {
    const roofY = -209 + i * 54;
    const span = 82 + i * 32;
    ctx.beginPath();
    ctx.moveTo(-span, roofY - 21);
    ctx.quadraticCurveTo(-span * 0.52, roofY - 13, 0, roofY - 47);
    ctx.quadraticCurveTo(span * 0.52, roofY - 13, span, roofY - 21);
    ctx.lineTo(span * 0.86, roofY + 4);
    ctx.quadraticCurveTo(0, roofY - 8, -span * 0.86, roofY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9c2941';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.fillStyle = '#3b1724';
  for (const pillar of [-84, -52, 52, 84]) {
    ctx.fillRect(pillar - 4, -105, 8, 104);
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(pillar, -23 - j * 18, 8, 4, 0.15, 0, TAU);
      ctx.fill();
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (15 + i * 17);
      ctx.fillStyle = '#65404d';
      ctx.beginPath();
      ctx.ellipse(x, -57 - (i % 2) * 7, 7, 8, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#16060f';
      ctx.fillRect(x - 4, -59 - (i % 2) * 7, 3, 3);
      ctx.fillRect(x + 1, -59 - (i % 2) * 7, 3, 3);
    }
  }
  ctx.restore();
}

export function drawSukunaAura(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const r = SUKUNA.domain.radius * PIXELS_PER_METER;
  const time = sim.time;
  ctx.save();
  ctx.translate(p.x + p.size * 0.5 - camera, -p.y - p.height * 0.5);
  ctx.globalAlpha = Math.min(1, sim.invincibleTimer * 2);
  const veil = ctx.createRadialGradient(0, 0, 8, 0, 0, r);
  veil.addColorStop(0, '#4a0a23ab');
  veil.addColorStop(0.44, '#8e1f4745');
  veil.addColorStop(1, '#55032300');
  ctx.fillStyle = veil;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.strokeStyle = '#f35a746f';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(0, p.height * 0.5 - 3, r, 16, 0, -0.12 + time * 1.1, Math.PI * 1.4 + time * 1.1);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const cycle = (time * 2.6 + i / 3) % 1;
    const a = time * 1.7 + i * 2.1;
    const x = Math.cos(a) * (44 + r * 0.4 * cycle);
    const y = Math.sin(a) * (34 + 36 * cycle);
    ctx.globalAlpha = Math.min(1, sim.invincibleTimer * 2) * (1 - cycle) * 0.65;
    lightSlash(ctx, [x - 29, y + 16], [x + 29, y - 16], 2.2, false);
  }
  ctx.restore();
}

export function drawSukunaScreen(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  const impact = sim.signature?.effects.find((effect) =>
    (effect.material === 'sukuna-column' || effect.material === 'sukuna-hell-column') && effect.age < 0.23);
  const elapsed = SUKUNA.domain.duration - sim.invincibleTimer;
  const intro = sim.invincibleTimer > 0 && elapsed < SUKUNA.domain.intro;
  if (!impact && !intro) return;
  ctx.save();
  if (impact) {
    const strength = impact.material === 'sukuna-hell-column' ? 0.37 : 0.27;
    ctx.globalAlpha = (1 - impact.age / 0.23) ** 2 * strength;
    ctx.fillStyle = '#ff8a43';
    ctx.fillRect(0, 0, width, height);
  }
  if (intro) {
    const t = clamp(elapsed / SUKUNA.domain.intro);
    const fade = 1 - clamp((t - 0.66) / 0.34);
    ctx.globalAlpha = fade * 0.72;
    ctx.fillStyle = '#10050e';
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = fade;
    const y = height * 0.49;
    const band = ctx.createLinearGradient(0, y - 51, width, y + 51);
    band.addColorStop(0, '#410819');
    band.addColorStop(0.54, '#86401b');
    band.addColorStop(0.76, '#72142a');
    band.addColorStop(1, '#30050c');
    polygon(ctx, [[0, y - 43], [width, y - 53], [width, y + 43], [0, y + 53]]);
    ctx.fillStyle = band;
    ctx.fill();
    ctx.strokeStyle = '#e85366';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.min(47, width * 0.065)}px system-ui`;
    ctx.fillStyle = '#fff2e3';
    ctx.fillText('PHỤC MA NGỰ TRÙ TỬ', width * 0.5, y);
  }
  ctx.restore();
}
