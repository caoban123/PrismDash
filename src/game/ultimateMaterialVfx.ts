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
  heat: ['#fff0c4', '#ff5932', '#7d251a'],
  haki: ['#fff0e5', '#ee5062', '#681526'],
  ion: ['#eaffff', '#34edff', '#193b8c'],
  thunder: ['#fff9ce', '#f9d23d', '#634ab0'],
  sun: ['#fff5a9', '#ff7135', '#8b2319'],
  wind: ['#ecffff', '#73eefe', '#286899'],
  steel: ['#f1f4ff', '#9eb2d5', '#3a2d62'],
  jade: ['#e5ffdb', '#70e67c', '#215b43'],
  ink: ['#ead6fd', '#a46bbd', '#1e121f'],
  indra: ['#edf7ff', '#aa88ff', '#3a216f'],
  gold: ['#fffee4', '#ffd467', '#805434'],
  cables: ['#effdf0', '#91d9cc', '#325c59'],
  genki: ['#f2feff', '#64dcff', '#224c9c'],
  pressure: ['#fff6e8', '#e1b39b', '#58443c'],
  fuga: ['#fff0bd', '#ff5831', '#521321'],
  rupture: ['#f5ffd5', '#a3ee66', '#435338'],
  steam: ['#fffbf1', '#ffc4a1', '#6e4b48'],
  shadows: ['#e5d3ff', '#a373ef', '#24163c'],
  prism: ['#f8ffff', '#b5b5ff', '#403c85'],
  rubber: ['#ffe6c5', '#f4824b', '#8e392c'],
  'luffy-impact': ['#fff1e5', '#fd4e65', '#561322'],
  'luffy-bounce': ['#fffef6', '#dde7ff', '#6c7ba6'],
  'luffy-gatling': ['#ffe4e6', '#ef4444', '#111827'],
  'luffy-roc': ['#fff0bf', '#f97316', '#111827'],
  'luffy-whip': ['#ffffff', '#fef3c7', '#b3bfd9'],
  'luffy-kaminari': ['#ffffff', '#fde047', '#f59e0b'],
  'luffy-thunder': ['#ffffff', '#fde047', '#fff2ab'],
  'tanjiro-wheel': ['#f0f9ff', '#0ea5e9', '#0f172a'],
  'tanjiro-waltz': ['#fff1ad', '#f59e0b', '#dc2626'],
  'tanjiro-water-dragon': ['#f0f9ff', '#0ea5e9', '#0f172a'],
  'tanjiro-sun-dragon': ['#fff4c2', '#f59e0b', '#dc2626'],
  'tanjiro-foam': ['#ffffff', '#7dd3fc', '#0e7490'],
  'tanjiro-sunburst': ['#fffbeb', '#f59e0b', '#dc2626'],
  'tanjiro-scorch': ['#fff1ad', '#f59e0b', '#7f1d1d'],
  'tanjiro-mark': ['#fffbeb', '#fb923c', '#dc2626'],
  'naruto-clone': ['#eaffff', '#64edff', '#115fb2'],
  'naruto-massive': ['#fff6d4', '#60e7ff', '#f59e0b'],
  'naruto-smoke': ['#ffffff', '#e2e8f0', '#94a3b8'],
  'naruto-rasengan-burst': ['#eaffff', '#38bdf8', '#115fb2'],
  'naruto-wind': ['#eaffff', '#64edff', '#115fb2'],
  'naruto-vortex': ['#eaffff', '#64edff', '#115fb2'],
  'naruto-bomb': ['#f3d5ff', '#581c87', '#110821'],
  'naruto-bomb-blast': ['#fff6c9', '#ac63ee', '#581c87'],
  'naruto-fox': ['#fff6c9', '#ffb239', '#b83916'],
  'zoro-cannon': ['#edfff3', '#35e591', '#082d24'],
  'zoro-asura': ['#f6e8ff', '#9678f3', '#28164a'],
  'zoro-haki': ['#fff0d5', '#f64c63', '#430d25'],
  'zoro-king': ['#edfff3', '#35e591', '#082d24'],
  'saitama-combo': ['#fff1cc', '#d9533d', '#9a2927'],
  'saitama-serious': ['#fffdf2', '#ffe1b9', '#76504b'],
  'saitama-serious-powered': ['#fffdf2', '#f88a69', '#883928'],
  'saitama-flip': ['#fff4ce', '#f5a771', '#774236'],
  'sukuna-sweep': ['#fff4ee', '#ff3d60', '#3d1026'],
  'sukuna-world': ['#ede1ff', '#a96cff', '#150d23'],
  'sukuna-arrow': ['#fff6c9', '#ffcf60', '#b92318'],
  'sukuna-hell-arrow': ['#fff6c9', '#ffad43', '#96192a'],
  'sukuna-column': ['#fff5af', '#ffaf53', '#c8331b'],
  'sukuna-hell-column': ['#fff5af', '#f8873f', '#96192a'],
  'sukuna-scorch': ['#fff0a4', '#f46933', '#ae321e'],
  'sukuna-shock': ['#ffde9a', '#ff8a43', '#ae321e'],
  'armin-spear': ['#f1fff2', '#2ecc71', '#708285'],
  'armin-spear-blast': ['#fff8e2', '#ffc19b', '#ef7346'],
  'armin-sweep': ['#ffe4af', '#e87353', '#71192c'],
  'armin-steam': ['#fff5e8', '#ffc19b', '#aa342c'],
  'jinwoo-daggers': ['#e7f7ff', '#38bdf8', '#371859'],
  'jinwoo-echo': ['#e7f7ff', '#902ef0', '#160e2b'],
  'jinwoo-authority': ['#8bebff', '#7857ea', '#32197b'],
  'jinwoo-legion-beam': ['#d2f9ff', '#c793ff', '#30135b'],
  'goku-ki': ['#fffefa', '#facc15', '#d97706'],
  'goku-kamehameha': ['#ffffff', '#00e5ff', '#2567cf'],
  'goku-instinct-beam': ['#ffffff', '#60a5fa', '#6678de'],
  'goku-warp': ['#f5fbff', '#e2e8f0', '#60a5fa'],
  'levi-spin': ['#f8fafc', '#79c69e', '#15803d'],
  'levi-crescent': ['#f8fafc', '#79c69e', '#52756a'],
  'steve-pickaxe': ['#f0fdff', '#22d3ee', '#a855f7'],
  'steve-tnt': ['#fff1f2', '#ef4444', '#991b1b'],
  'steve-fuse': ['#ffffff', '#f87171', '#991b1b'],
  'steve-fill': ['#ecfeff', '#22d3ee', '#0e7490'],
  'steve-summon': ['#ffffff', '#22d3ee', '#ef4444'],
  'steve-lightning': ['#ffffff', '#67e8f9', '#a855f7'],
  'mario-fire': ['#fff4b1', '#ff6b00', '#e52521'],
  'mario-rainbow-fire': ['#fff4b1', '#f472b6', '#a855f7'],
  'mario-shell': ['#effbff', '#5ac8ff', '#2563eb'],
  'mario-dive': ['#effbff', '#60a5fa', '#143ba4'],
  'mario-wave': ['#effbff', '#38bdf8', '#2563eb'],
  'mario-mega': ['#ffffff', '#fb7185', '#3b82f6'],
  'sasuke-spear': ['#ffffff', '#38bdf8', '#1e40af'],
  'sasuke-chain': ['#ffffff', '#7dd3fc', '#2563eb'],
  'sasuke-amaterasu': ['#dc2626', '#581c87', '#09090b'],
  'sasuke-gaze': ['#ffd1d1', '#dc2626', '#09090b'],
  'sasuke-crescent': ['#f3e8ff', '#c084fc', '#7e22ce'],
  'sasuke-arrow': ['#ffffff', '#73beff', '#7e22ce'],
  'sasuke-voltage': ['#e0f2fe', '#a78bfa', '#581c87'],
  'gojo-blue': ['#ffffff', '#38bdf8', '#1d4ed8'],
  'gojo-red': ['#fff0ef', '#ef4444', '#9f1239'],
  'gojo-reversal': ['#fff0ef', '#ef4444', '#9f1239'],
  'gojo-purple': ['#ffffff', '#a855f7', '#581c87'],
  'gojo-purple-max': ['#ffffff', '#c084fc', '#581c87'],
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
  if (material === 'shards' || from === to) {
    ctx.beginPath();
    ctx.arc(x, y, radius, Math.PI, TAU);
    ctx.stroke();
    stroke(ctx, [x - radius, y, x + radius, y]);
    ctx.setLineDash([]);
    stroke(ctx, [x - 12, y, x, y - 11, x + 12, y]);
    return;
  }
  if (material === 'flash' || ['ion', 'gold', 'ink', 'jade', 'sun', 'prism'].includes(material)) {
    const dx = end - x;
    const dy = from.y - to.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.roundRect(-radius, -radius, Math.hypot(dx, dy) + radius * 2, radius * 2, radius);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);
    glow(ctx, x + 6, y, 38 + 54 * time, palette);
    return;
  }
  if (material === 'rupture' || material === 'steam') {
    ctx.strokeRect(x - radius, -to.y, radius * 2, to.y - from.y);
    ctx.setLineDash([]);
    glow(ctx, x, y, 36 + time * 36, palette);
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

export function drawMaterialDust(ctx: CanvasRenderingContext2D, fromX: number, y: number, span: number, size: number, time: number, opacity: number): void {
  const texture = getDustTexture();
  if (!texture) return;
  const count = Math.min(18, Math.max(4, Math.ceil(span / 80)));
  for (let i = 0; i < count; i += 1) {
    const p = noise(i * 9);
    const x = fromX + span * (i + p) / count + time * (20 + p * 39);
    const drift = time * (12 + p * 45);
    const scale = Math.max(8, size * (0.5 + p * 0.75 + time * 0.45));
    ctx.globalAlpha = opacity * (0.42 + p * 0.58);
    ctx.drawImage(texture, x - scale, y - scale - drift, scale * 2, scale * (1.3 + p * 0.6));
  }
}

// Shared light and dust with material-specific cores and motion, all anchored to
// the simulation's line or projectile instead of a symbol painted on the sky.
function drawMaterialCore(ctx: CanvasRenderingContext2D, material: ShowcaseMaterial, shape: SkillShape, age: number, t: number): void {
  const palette = PALETTES[material];
  const r = shape.radius;
  const dx = shape.to.x - shape.from.x;
  const dy = shape.from.y - shape.to.y;
  const length = Math.hypot(dx, dy);
  const fade = 1 - 0.55 * t;
  if (length > 2) ctx.rotate(Math.atan2(dy, dx));
  drawMaterialDust(ctx, length > 2 ? 0 : -r, r * 0.65, Math.max(r * 2, length), r * 0.71, age, fade * 0.55);
  ctx.globalAlpha = fade;
  if (length > 2) {
    const gradient = ctx.createLinearGradient(0, -r, 0, r);
    gradient.addColorStop(0, palette[2] + '00');
    gradient.addColorStop(0.23, palette[1] + '99');
    gradient.addColorStop(0.48, material === 'ink' ? '#180d20' : palette[0]);
    gradient.addColorStop(0.65, material === 'ink' ? '#210d27' : palette[1]);
    gradient.addColorStop(1, palette[2] + '00');
    ctx.strokeStyle = gradient;
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 2;
    stroke(ctx, [0, 0, length, 0]);
    ctx.strokeStyle = palette[0];
    ctx.lineWidth = Math.max(1.4, r * 0.075);
    if (material === 'ion' || material === 'indra' || material === 'thunder' || material === 'rupture') {
      for (const side of [-1, 1]) lightning(ctx, length, r * 0.35 * side, r * 0.9, Math.floor(age * 35) + side);
      if (material === 'ion') {
        ctx.strokeStyle = palette[1];
        for (let i = 0; i < 7; i += 1) {
          ctx.beginPath(); ctx.ellipse(length * (i + age % 0.15) / 7, 0, r * 0.21, r * 0.78, 0, 0, TAU); ctx.stroke();
        }
      }
    } else if (material === 'steam') {
      for (let i = -3; i <= 3; i += 1) {
        const offset = i * r * 0.23;
        ctx.globalAlpha = 0.25 + noise(i + 10) * 0.29;
        ctx.lineWidth = 3 + noise(i) * 5;
        ctx.beginPath(); ctx.moveTo(0, offset * 0.2);
        ctx.bezierCurveTo(length * 0.38, offset - Math.sin(age * 12 + i) * r * 0.37,
          length * 0.66, offset + Math.cos(age * 10 + i) * r * 0.26, length, offset * 1.15);
        ctx.stroke();
      }
    } else if (material === 'prism') {
      for (const [i, color] of ['#ff558d', '#ffe59e', '#6cf5c3', '#a992ff'].entries()) {
        ctx.strokeStyle = color;
        stroke(ctx, [0, (i - 1.5) * r * 0.27, length, (i - 1.5) * r * 0.35]);
      }
    } else {
      for (let i = 0; i < 3; i += 1) {
        const y = (i - 1) * r * 0.52;
        ctx.beginPath(); ctx.moveTo(0, y);
        ctx.quadraticCurveTo(length * 0.48, y - r * (0.22 + i * 0.12), length, y + r * 0.10);
        ctx.stroke();
      }
    }
    return;
  }

  glow(ctx, 0, 0, r * 1.7, palette);
  if (material === 'shadows') {
    face(ctx, '#1b132e', [-r * 0.77, r, -r * 0.59, -r * 0.20, -r * 0.32, -r * 0.65, -r * 0.26, -r * 0.92,
      r * 0.34, -r, r * 0.51, -r * 0.45, r * 0.75, -r * 0.14, r * 0.87, r]);
    ctx.strokeStyle = palette[0]; ctx.lineWidth = 2;
    stroke(ctx, [-r * 0.32, -r * 0.54, -r * 0.09, -r * 0.55]);
    stroke(ctx, [r * 0.14, -r * 0.58, r * 0.35, -r * 0.68]);
  } else if (material === 'steel') {
    ctx.save(); ctx.rotate(age * 20);
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      face(ctx, i % 2 ? '#d2e2fa' : '#8aa1bd', [0, -r, r * 0.45, 0, r * 0.18, r * 0.48, -r * 0.09, 0]);
    }
    ctx.restore();
  } else if (material === 'haki') {
    face(ctx, '#331e29', [-r * 1.5, r * 0.54, -r * 0.54, -r * 0.62, r * 0.06, -r * 0.84, r * 0.66, -r * 0.61,
      r * 0.94, -r * 0.02, r * 0.74, r * 0.54, -r * 0.18, r * 0.75]);
    ctx.strokeStyle = palette[1]; ctx.lineWidth = 2;
    lightning(ctx, r * 1.15, -r * 0.46, r * 0.8, Math.floor(age * 30));
  } else if (material === 'fuga' || material === 'indra') {
    const points = [r * 0.94, 0, r * 0.15, -r * 0.55, r * 0.36, -r * 0.18, -r * 2.5, 0,
      r * 0.36, r * 0.18, r * 0.15, r * 0.55];
    face(ctx, palette[0], points);
    ctx.strokeStyle = palette[1]; ctx.lineWidth = 2;
    if (material === 'indra') lightning(ctx, r * 2.4, -r * 0.32, r * 1.2, Math.floor(age * 35));
    else {
      ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.33);
      ctx.bezierCurveTo(-r * 1.55, r * 1.05, -r * 2.15, r * 0.68, -r * 3.2, -r * 0.33); ctx.stroke();
    }
  } else if (material === 'genki') {
    const core = ctx.createRadialGradient(-r * 0.25, -r * 0.26, 0, 0, 0, r);
    core.addColorStop(0, '#f2feff'); core.addColorStop(0.37, '#b8f4ff');
    core.addColorStop(0.72, '#55ccf8ac'); core.addColorStop(1, '#367cf000');
    ctx.fillStyle = core; ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeStyle = palette[0]; ctx.lineWidth = 1.75;
    for (let i = 0; i < 14; i += 1) {
      const spin = (age * 3 + noise(i + 68)) % 1;
      const angle = noise(i * 7) * TAU + age * 1.8;
      const distance = r * (0.64 + spin * 0.56);
      ctx.globalAlpha = (1 - spin) * 0.87;
      stroke(ctx, [Math.cos(angle) * distance, Math.sin(angle) * distance,
        Math.cos(angle - 0.12) * (distance + 11), Math.sin(angle - 0.12) * (distance + 11) - 6]);
    }
  } else {
    // Elliptical compression fronts for Rasenshuriken, the Spirit Bomb, or a traveling pressure wave.
    for (let i = 0; i < 4; i += 1) {
      const angle = age * (material === 'wind' ? 17 : 6) + i * Math.PI * 0.53;
      ctx.strokeStyle = palette[i % 2]; ctx.lineWidth = 1 + r * 0.024;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * (0.72 + i * 0.11), r * (0.27 + i * 0.17), material === 'pressure' ? Math.PI / 2 : angle, angle, angle + 3.7);
      ctx.stroke();
    }
  }
}

export function drawShowcaseRegion(ctx: CanvasRenderingContext2D, material: ShowcaseMaterial, shape: SkillShape, camera: number, elapsed: number, warning = false): void {
  ctx.save();
  if (warning) drawWarning(ctx, shape, material, camera, PALETTES[material], elapsed, Math.max(0.32, elapsed));
  else {
    ctx.translate(shape.from.x - camera, -shape.from.y);
    if (material === 'rupture' || material === 'steam') {
      ctx.beginPath();
      ctx.rect(-shape.radius, shape.from.y - shape.to.y, shape.radius * 2, shape.to.y - shape.from.y);
      ctx.clip();
    }
    drawMaterialCore(ctx, material, shape, elapsed, Math.min(0.9, elapsed));
  }
  ctx.restore();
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
    if (material === 'indra' || material === 'fuga') ctx.rotate(effect.travelAngle ?? 0);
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
      default: drawMaterialCore(ctx, material, effect.shape, age, t); break;
    }
  }
  ctx.restore();
  return true;
}
