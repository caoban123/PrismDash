import type { SkillEffect, SkillShape } from './signatureSkills';
import type { ShowcaseMaterial } from './ultimateShowcase';

const TAU = Math.PI * 2;
const PALETTES = {
  void: ['#f2cbff', '#be50ff', '#412083'],
  star: ['#fffbc9', '#ff9c39', '#881f13'],
  embers: ['#ffe3a5', '#ff7629', '#75140e'],
  meteor: ['#e6fcff', '#46d7fd', '#143b63'],
  shards: ['#dafbff', '#43cff4', '#153f65'],
  flash: ['#fffde8', '#ffd84f', '#98632a'],
} as const;

type Palette = readonly [string, string, string];
let dustTexture: HTMLCanvasElement | undefined;

function noise(n: number): number {
  const x = Math.sin(n * 78.233 + 19.13) * 43758.5453;
  return x - Math.floor(x);
}

// Bake one small, irregular dust texture and reuse it for every cloud.
function getDustTexture(): HTMLCanvasElement | undefined {
  if (dustTexture || typeof document === 'undefined') return dustTexture;
  const side = 80;
  const texture = document.createElement('canvas');
  texture.width = texture.height = side;
  const ctx = texture.getContext('2d');
  if (!ctx) return;
  const pixels = ctx.createImageData(side, side);
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const u = (x / (side - 1) - 0.5) * 2;
      const v = (y / (side - 1) - 0.5) * 2;
      const cloud = 0.16 * Math.sin(u * 12 + Math.sin(v * 10)) * Math.cos(v * 9 - u * 3)
        + 0.08 * Math.cos(u * 24 - v * 22) * Math.sin(v * 19);
      const opacity = Math.max(0, 1 - Math.hypot(u, v) * 1.45 + cloud) ** 1.7;
      const i = (y * side + x) * 4;
      const ash = 78 + Math.round((cloud + 0.24) * 96 + noise(i) * 17);
      pixels.data[i] = ash + 12;
      pixels.data[i + 1] = ash + 7;
      pixels.data[i + 2] = ash + 11;
      pixels.data[i + 3] = Math.round(208 * Math.min(1, opacity));
    }
  }
  ctx.putImageData(pixels, 0, 0);
  dustTexture = texture;
  return dustTexture;
}

function path(ctx: CanvasRenderingContext2D, points: readonly number[]): void {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
}

function stroke(ctx: CanvasRenderingContext2D, points: readonly number[]): void {
  path(ctx, points);
  ctx.stroke();
}

function face(ctx: CanvasRenderingContext2D, color: string, points: readonly number[]): void {
  ctx.fillStyle = color;
  path(ctx, points);
  ctx.closePath();
  ctx.fill();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, [core, middle, dark]: Palette): void {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, core + 'de');
  light.addColorStop(0.23, middle + '88');
  light.addColorStop(0.55, dark + '43');
  light.addColorStop(1, dark + '00');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function lightning(ctx: CanvasRenderingContext2D, length: number, y: number, spread: number, seed: number): void {
  const segments = Math.min(25, Math.max(5, Math.round(length / 55)));
  const points = [0, y];
  for (let i = 1; i < segments; i += 1) {
    const x = length * i / segments;
    const offset = (noise(seed + i * 31) - 0.5) * spread;
    points.push(x, y + offset);
    if (i % 4 === 1) stroke(ctx, [x, y + offset, x + 14, y + offset * 1.8 + 9, x + 33, y + offset * 2.1 + 3]);
  }
  points.push(length, y);
  stroke(ctx, points);
}

function drawWarning(ctx: CanvasRenderingContext2D, shape: SkillShape, material: ShowcaseMaterial, camera: number, palette: Palette, time: number, delay: number): void {
  if (material === 'meteor') return; // The impact owns the ground marker.
  const { from, to, radius } = shape;
  const x = from.x - camera;
  const y = -from.y;
  const end = to.x - camera;
  ctx.strokeStyle = palette[1];
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 7]);
  if (material === 'shards') {
    ctx.beginPath();
    ctx.arc(x, y, radius, Math.PI, TAU);
    ctx.stroke();
    stroke(ctx, [x - radius, y, x + radius, y]);
    ctx.setLineDash([]);
    stroke(ctx, [x - 12, y, x, y - 11, x + 12, y]);
    return;
  }
  if (material === 'flash') {
    ctx.beginPath();
    ctx.roundRect(x - radius, y - radius, end - x + radius * 2, radius * 2, radius);
    ctx.stroke();
    ctx.setLineDash([]);
    glow(ctx, x + 6, y, 38 + 54 * time, palette);
    return;
  }
  ctx.lineWidth = 1;
  stroke(ctx, [x, y, end, y]);
  ctx.setLineDash([]);
  if (material === 'void') {
    const gather = Math.max(0, 1 - time / delay);
    glow(ctx, x + 9, y - 36 * gather, 35, ['#ecfaff', '#5097ff', '#234390']);
    glow(ctx, x + 9, y + 36 * gather, 35, ['#ffdde7', '#ec335e', '#862642']);
  } else {
    glow(ctx, x, y, 44, palette);
  }
}

function drawFlash(ctx: CanvasRenderingContext2D, length: number, radius: number, t: number): void {
  const live = Math.min(1, t * 25 + 0.32) * Math.min(1, (1 - t) * 4 + 0.1);
  const beam = ctx.createLinearGradient(0, -radius, 0, radius);
  beam.addColorStop(0, '#ff8b1d00');
  beam.addColorStop(0.19, '#ffae49bd');
  beam.addColorStop(0.43, '#ffeb8b');
  beam.addColorStop(0.50, '#fffdf0');
  beam.addColorStop(0.64, '#ffe783');
  beam.addColorStop(0.83, '#e9a22dc5');
  beam.addColorStop(1, '#ffe86300');
  ctx.lineCap = 'round';
  ctx.globalAlpha = live;
  ctx.strokeStyle = beam;
  ctx.lineWidth = radius * 2;
  stroke(ctx, [0, 0, length, 0]);
  ctx.lineWidth = radius * 0.2;
  ctx.strokeStyle = '#ffffec';
  stroke(ctx, [0, 0, length, 0]);
  ctx.globalAlpha = live * 0.76;
  ctx.strokeStyle = '#8ecfff';
  ctx.lineWidth = 1.7;
  for (const sign of [-1, 1]) lightning(ctx, length, sign * radius * 0.64, radius * 0.63, Math.floor(t * 28) * 26 + sign);
  ctx.globalAlpha = live * 0.86;
  glow(ctx, 0, 0, radius * 1.4, PALETTES.flash);
}

function drawVoid(ctx: CanvasRenderingContext2D, radius: number, time: number): void {
  glow(ctx, 0, 0, radius * 1.32, PALETTES.void);
  const well = ctx.createRadialGradient(-radius * 0.18, -radius * 0.2, 0, 0, 0, radius);
  well.addColorStop(0, '#321941');
  well.addColorStop(0.52, '#161021');
  well.addColorStop(0.82, '#582373');
  well.addColorStop(0.95, '#e084ff');
  well.addColorStop(1, '#892dcb44');
  ctx.fillStyle = well;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, TAU);
  ctx.fill();
  for (let band = 0; band < 4; band += 1) {
    ctx.strokeStyle = ['#97b8ff', '#ffd1ef', '#ee71fd', '#eeddff'][band];
    ctx.lineWidth = 1.4 + radius * 0.008;
    for (let n = 0; n < 26; n += 1) {
      const angle = time * (2.7 + band * 0.8) + n * 0.17 + band * TAU / 4;
      const r = radius * (0.30 + n * 0.025 + 0.047 * Math.sin(n * 1.9 + band));
      ctx.globalAlpha = 0.22 + n * 0.019;
      stroke(ctx, [Math.cos(angle) * r, Math.sin(angle) * r, Math.cos(angle + 0.19) * (r + 3), Math.sin(angle + 0.19) * (r + 3)]);
    }
  }
  for (let i = 0; i < 16; i += 1) {
    const cycle = (time * 2.1 + noise(i * 7)) % 1;
    const distance = radius * (1.62 - cycle * 1.06);
    const angle = TAU * noise(i + 37) + time * 1.8;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const chip = 1.3 + noise(i + 91) * 4.8;
    ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.82;
    face(ctx, i % 3 === 0 ? '#ad8acf' : '#403049', [x - chip, y - chip, x + chip, y - 1, x + 2, y + chip, x - chip, y + 2]);
  }
}

function drawStar(ctx: CanvasRenderingContext2D, radius: number, time: number): void {
  glow(ctx, 0, 0, radius * 2.1, PALETTES.star);
  const heat = ctx.createLinearGradient(-radius * 2.9, 0, radius, 0);
  heat.addColorStop(0, '#5c1a1400');
  heat.addColorStop(0.38, '#b92b13bb');
  heat.addColorStop(0.78, '#ff8f28');
  heat.addColorStop(1, '#fff4bc');
  ctx.fillStyle = heat;
  for (let i = 0; i < 13; i += 1) {
    const spread = (i / 12 - 0.5) * radius * 1.6;
    const skew = Math.sin(time * 12 + i * 1.7) * radius * 0.34;
    ctx.globalAlpha = 0.53 + noise(i + 27) * 0.32;
    ctx.beginPath();
    ctx.moveTo(radius * 0.65, spread * 0.42);
    ctx.bezierCurveTo(-radius * 0.48, spread - skew, -radius * 1.4, spread + skew, -radius * (1.7 + noise(i) * 1.25), spread + skew * 0.6);
    ctx.quadraticCurveTo(-radius * 1.18, spread + radius * 0.26, radius * 0.55, spread * 0.52 + radius * 0.15);
    ctx.fill();
  }
  ctx.globalAlpha = 0.94;
  const points: number[] = [];
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + i * TAU / 10 + time * 0.5;
    const r = radius * (i % 2 ? 0.31 : 0.79);
    points.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  face(ctx, '#fff7b0', points);
}

function facet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, seed: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const a = -0.26 - noise(seed) * 0.18;
  face(ctx, '#194e74', [-r * 0.69, r * a, r * 0.16, -r, r * 0.66, -r * 0.2, r * 0.15, r * 0.86]);
  face(ctx, '#68dcf7', [-r * 0.69, r * a, r * 0.16, -r, r * 0.09, r * 0.27]);
  face(ctx, '#c4f4ff', [r * 0.16, -r, r * 0.66, -r * 0.2, r * 0.09, r * 0.27]);
  ctx.strokeStyle = '#e9fbff';
  ctx.lineWidth = Math.max(0.6, r * 0.05);
  stroke(ctx, [-r * 0.69, r * a, r * 0.16, -r, r * 0.66, -r * 0.2]);
  ctx.restore();
}

function drawDebris(ctx: CanvasRenderingContext2D, material: 'embers' | 'shards', radius: number, t: number, age: number): void {
  const smoke = getDustTexture();
  const crystal = material === 'shards';
  if (smoke) {
    for (let i = 0; i < 12; i += 1) {
      const anchor = (noise(i + 16) - 0.5) * radius * (0.85 + t * 1.14);
      const rise = -(i % 5) * radius * 0.042 - t * radius * (0.22 + noise(i) * 0.37);
      const size = radius * (0.33 + noise(i + 35) * 0.22 + t * 0.57);
      ctx.globalAlpha = (1 - t) * (crystal ? 0.33 : 0.55);
      ctx.drawImage(smoke, anchor - size, rise - size, size * 2, size * 1.7);
    }
  }
  ctx.globalAlpha = (1 - t) * 0.68;
  glow(ctx, 0, -7, Math.max(1, radius * 1.4), PALETTES[material]);
  for (let i = 0; i < 32; i += 1) {
    const side = i % 2 ? 1 : -1;
    const speed = 30 + noise(i + 6) * (crystal ? 290 : 106);
    const x = (0.12 + t * 0.86) * (0.16 + noise(i + 58) * 0.91) * radius * side;
    const y = Math.min(-1, -speed * age + (crystal ? 235 : 38) * age * age);
    const opacity = (1 - t) * (0.5 + noise(i * 8) * 0.5);
    ctx.globalAlpha = opacity;
    if (crystal && i % 3 !== 1) {
      facet(ctx, x, y, 4 + noise(i * 21) * 12, age * (4 + noise(i) * 12) * side, i);
    } else {
      ctx.strokeStyle = PALETTES[material][i % 3 === 0 ? 0 : 1];
      ctx.lineWidth = 1 + noise(i) * 1.7;
      stroke(ctx, [x - side * (2 + 7 * opacity), y + 7 * opacity, x, y]);
    }
  }
}

export function drawShowcaseEffect(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material) return false;
  const palette = PALETTES[material];
  const { from, to, radius } = effect.shape;
  ctx.save();
  if (effect.stage === 'warning') {
    drawWarning(ctx, effect.shape, material, camera, palette, effect.age, effect.delay);
  } else {
    const age = Math.max(0, effect.age - effect.delay);
    const t = Math.min(1, age / effect.duration);
    const span = to.x - from.x;
    const lightWidth = Math.max(radius * 1.65, span * 0.5);
    const center = (from.x + to.x) * 0.5 - camera;
    const reflected = ctx.createLinearGradient(center - lightWidth, 0, center + lightWidth, 0);
    reflected.addColorStop(0, palette[1] + '00');
    reflected.addColorStop(0.5, palette[1]);
    reflected.addColorStop(1, palette[1] + '00');
    ctx.fillStyle = reflected;
    ctx.globalAlpha = Math.max(0, 1 - from.y / 360) * (1 - t * 0.55) * 0.24;
    ctx.fillRect(center - lightWidth, -3, lightWidth * 2, 11);
    ctx.globalAlpha = 1;
    ctx.translate(from.x - camera, -from.y);
    switch (material) {
      case 'void': drawVoid(ctx, radius, age); break;
      case 'star': drawStar(ctx, radius, age); break;
      case 'flash': drawFlash(ctx, to.x - from.x, radius, t); break;
      case 'meteor':
        glow(ctx, 0, -18, radius * 2.2, PALETTES.meteor);
        ctx.strokeStyle = PALETTES.meteor[1];
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 6; i += 1) stroke(ctx, [i * 7 - 18, -50 - noise(i) * 68, i * 6 - 16, -11]);
        facet(ctx, 0, 0, radius * 1.15, age * 5 - 0.3, 8);
        break;
      case 'shards':
      case 'embers': drawDebris(ctx, material, radius, t, age); break;
    }
  }
  ctx.restore();
  return true;
}
