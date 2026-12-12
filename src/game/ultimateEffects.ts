import type { CubeSkin, HollowPurpleState } from './types';
import type { SkillShape } from './signatureSkills';
import { isUltimateShowcase } from './ultimateShowcase';

type Motif = 'uppercut' | 'crystal' | 'sunstar' | 'impact' | 'target' | 'storm' | 'petals' | 'vortex' | 'blade' | 'triad' | 'ink' | 'arrow' | 'crown' | 'cable' | 'eclipse' | 'comet' | 'beam' | 'shock' | 'ember' | 'rupture' | 'steam' | 'ranks' | 'spectrum';

interface Direction {
  motif: Motif;
  tones: readonly [string, string, string];
  spread: number;
  angle: number;
}

// Each entry has its own silhouette and motion, alongside the palette.
const DIRECTIONS: Readonly<Record<string, Direction>> = {
  'dan-brawler': { motif: 'uppercut', tones: ['#ef2d36', '#ff8a2b', '#fff4a8'], spread: 0.87, angle: -1.1 },
  'steve-miner': { motif: 'crystal', tones: ['#2563eb', '#22d3ee', '#e0faff'], spread: 0.97, angle: -1.57 },
  'plumber-hero': { motif: 'sunstar', tones: ['#ef291b', '#fb923c', '#fff5a3'], spread: 0.99, angle: -0.14 },
  luffy: { motif: 'impact', tones: ['#881337', '#fb3950', '#fff4dc'], spread: 1.03, angle: -0.10 },
  'cyber-agent': { motif: 'target', tones: ['#073acf', '#00ecff', '#ddffff'], spread: 1.00, angle: -1.57 },
  zenitsu: { motif: 'storm', tones: ['#965816', '#ffcf2f', '#fffbd3'], spread: 0.98, angle: -0.22 },
  tanjiro: { motif: 'petals', tones: ['#b21b27', '#ff5429', '#ffed9b'], spread: 0.98, angle: -0.45 },
  naruto: { motif: 'vortex', tones: ['#1464c8', '#55f2ff', '#f3ffff'], spread: 1.03, angle: -0.1 },
  'shadow-ninja': { motif: 'blade', tones: ['#45197d', '#b081ff', '#eaf6ff'], spread: 0.96, angle: -0.34 },
  zoro: { motif: 'triad', tones: ['#065f56', '#52ff9a', '#e7fff3'], spread: 1.06, angle: -0.3 },
  ichigo: { motif: 'ink', tones: ['#211432', '#cc7cff', '#fff1ff'], spread: 1.05, angle: -0.32 },
  sasuke: { motif: 'arrow', tones: ['#4a1ccd', '#b299ff', '#defdff'], spread: 1.02, angle: 0.29 },
  'gold-knight': { motif: 'crown', tones: ['#aa5000', '#ffd250', '#fffce0'], spread: 1.03, angle: -1.18 },
  levi: { motif: 'cable', tones: ['#145650', '#4de2ae', '#dafff0'], spread: 0.94, angle: -0.28 },
  gojo: { motif: 'eclipse', tones: ['#6227ff', '#e342ff', '#fce5ff'], spread: 1.13, angle: -0.08 },
  goku: { motif: 'comet', tones: ['#2563e9', '#44d7ff', '#f1ffff'], spread: 1.08, angle: 1.42 },
  vegeta: { motif: 'beam', tones: ['#c97004', '#ffe23b', '#fffde4'], spread: 1.09, angle: 0 },
  saitama: { motif: 'shock', tones: ['#87544e', '#ffa884', '#fff5df'], spread: 1.09, angle: -0.06 },
  sukuna: { motif: 'ember', tones: ['#811531', '#ff4720', '#ffde96'], spread: 1.03, angle: -0.08 },
  eren: { motif: 'rupture', tones: ['#12652b', '#92ff49', '#ffffb6'], spread: 1.04, angle: -1.39 },
  armin: { motif: 'steam', tones: ['#be4436', '#ff985e', '#fff8e4'], spread: 1.10, angle: -1.57 },
  jinwoo: { motif: 'ranks', tones: ['#382481', '#a154ff', '#e3d6ff'], spread: 1.04, angle: -0.18 },
  'prism-king': { motif: 'spectrum', tones: ['#4952df', '#bd69fb', '#f7fdff'], spread: 1.12, angle: -0.2 },
};

export type UltimateTiming = Pick<HollowPurpleState, 'elapsed' | 'chargeDuration' | 'duration' | 'phase'>;
export const hasUltimateArt = (skinId: string): boolean => Object.hasOwn(DIRECTIONS, skinId);

const TAU = 2 * Math.PI;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const spectrum = ['#ff3b8c', '#ff7242', '#ffe244', '#4dffbc', '#42b5ff', '#b879ff'];

function line(ctx: CanvasRenderingContext2D, points: readonly number[]): void {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.stroke();
}

function polygon(ctx: CanvasRenderingContext2D, sides: number, r: number, rotation: number, inner = r): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const theta = rotation + TAU * i / sides;
    const radius = i % 2 ? inner : r;
    const x = Math.cos(theta) * radius;
    const y = Math.sin(theta) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function arc(ctx: CanvasRenderingContext2D, rx: number, ry: number, offset: number, length: number): void {
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, offset, offset + length);
  ctx.stroke();
}

function branch(ctx: CanvasRenderingContext2D, x: number, y: number, span: number, t: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i <= 12; i += 1) {
    const f = i / 12;
    ctx.lineTo(x + f * span, y + Math.sin(f * Math.PI) * Math.sin(i * 21 + t * 4) * span * 0.13);
  }
  ctx.stroke();
}

// Drawn in normalized coordinates so the same original choreography can read
// behind the arena and around a world-space hit without affecting collision.
function drawMotif(ctx: CanvasRenderingContext2D, design: Direction, t: number, force: number): void {
  const [deep, edge, core] = design.tones;
  ctx.strokeStyle = edge;
  ctx.fillStyle = deep;
  ctx.lineWidth = 0.014;
  ctx.lineJoin = 'round';
  const spin = t * 1.75;
  switch (design.motif) {
    case 'uppercut':
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-0.95, 0.43 - i * 0.12);
        ctx.bezierCurveTo(-0.35, -0.4 - i * 0.12, 0.03, 0.65, 0.94, -0.3 + i * 0.11);
        ctx.stroke();
      }
      polygon(ctx, 8, 0.24 + force * 0.15, spin, 0.13); ctx.stroke();
      break;
    case 'crystal':
      for (let i = -4; i <= 4; i += 1) {
        ctx.save(); ctx.translate(i * 0.18, 0.38 + Math.abs(i) * 0.045); ctx.rotate(i * 0.27);
        line(ctx, [-0.08, 0, -0.13, -0.32, 0, -0.6 + Math.abs(i) * 0.07, 0.14, -0.29, 0.08, 0, -0.08, 0]);
        line(ctx, [0, -0.58 + Math.abs(i) * 0.07, 0.04, -0.18, 0.08, 0]); ctx.restore();
      }
      break;
    case 'sunstar':
      polygon(ctx, 10, 0.76, -Math.PI / 2 + spin * 0.16, 0.30); ctx.stroke();
      for (let i = 0; i < 3; i += 1) arc(ctx, 0.88 - i * 0.09, 0.68 - i * 0.05, spin * (1 + i * 0.1) + i, 3.4);
      break;
    case 'impact':
      for (let i = 0; i < 12; i += 1) {
        const a = i * TAU / 12;
        ctx.save(); ctx.rotate(a); line(ctx, [0.36, 0, 0.58, -0.028, 0.79, 0.012, 1, 0]); ctx.restore();
      }
      ctx.strokeStyle = core;
      line(ctx, [-0.6, 0.38, -0.32, 0.1, -0.3, -0.27, -0.13, -0.38, 0.08, -0.34, 0.29, -0.25, 0.42, -0.02, 0.26, 0.25, -0.05, 0.33]);
      break;
    case 'target':
      for (const r of [0.34, 0.57, 0.81]) { polygon(ctx, 6, r, Math.PI / 6 + spin * 0.1); ctx.stroke(); }
      for (let i = 0; i < 4; i += 1) {
        ctx.save(); ctx.rotate(i * Math.PI / 2); line(ctx, [0.63, 0, 0.94, 0]); ctx.restore();
      }
      break;
    case 'storm':
      for (let i = -2; i <= 2; i += 1) branch(ctx, -0.98, i * 0.22, 1.97, t + i * 0.13);
      break;
    case 'petals':
      for (let i = 0; i < 8; i += 1) {
        ctx.save(); ctx.rotate(i * TAU / 8 + spin * 0.38);
        ctx.beginPath(); ctx.moveTo(0.24, 0);
        ctx.bezierCurveTo(0.23, -0.32, 0.81, -0.39, 0.89, 0.08);
        ctx.bezierCurveTo(0.62, -0.09, 0.52, 0.24, 0.24, 0); ctx.stroke(); ctx.restore();
      }
      break;
    case 'vortex':
      for (let i = 0; i < 4; i += 1) {
        ctx.save(); ctx.rotate(i * TAU / 4 + spin * 2);
        ctx.beginPath(); ctx.moveTo(0.09, 0.08); ctx.quadraticCurveTo(0.64, 0.62, 0.92, -0.18);
        ctx.quadraticCurveTo(0.38, 0.23, 0.09, 0.08); ctx.stroke(); ctx.restore();
      }
      arc(ctx, 0.45, 0.45, spin, TAU * 0.92);
      break;
    case 'blade':
      polygon(ctx, 8, 0.86, spin * 2.7, 0.21); ctx.stroke();
      polygon(ctx, 8, 0.51, spin * 2.7 + 0.10, 0.13); ctx.stroke();
      arc(ctx, 0.94, 0.94, spin * 2.7, 2.6);
      break;
    case 'triad':
      for (const [dy, angle] of [[-0.42, 0.18], [0, -0.25], [0.42, 0.24]]) {
        ctx.save(); ctx.translate(0, dy); ctx.rotate(angle);
        line(ctx, [-0.91, 0.14, -0.36, -0.13, 0.32, -0.13, 0.95, -0.29, 0.26, 0.05, -0.91, 0.14]); ctx.restore();
      }
      break;
    case 'ink':
      ctx.fillStyle = '#120917';
      for (let i = 0; i < 7; i += 1) {
        const dy = (i - 3) * 0.13;
        ctx.beginPath(); ctx.moveTo(-1, 0.42 + dy); ctx.quadraticCurveTo(0.12, dy, 0.96, dy - 0.39);
        ctx.quadraticCurveTo(0.35, dy + 0.18, -1, 0.42 + dy); ctx.fill(); ctx.stroke();
      }
      break;
    case 'arrow':
      line(ctx, [-0.86, 0, 0.88, 0, 0.43, -0.28, 0.61, 0, 0.43, 0.28, 0.88, 0]);
      for (const y of [-0.21, 0.21]) branch(ctx, -0.82, y, 1.32, t + y);
      break;
    case 'crown':
      line(ctx, [-0.91, 0.28, -0.56, -0.16, -0.34, 0.07, 0, -0.72, 0.33, 0.07, 0.56, -0.16, 0.91, 0.28, -0.91, 0.28]);
      line(ctx, [0, -0.72, 0, 0.69]);
      for (const r of [0.48, 0.77]) arc(ctx, r, r * 0.72, Math.PI + 0.22, Math.PI * 0.95);
      break;
    case 'cable':
      for (let i = 0; i < 6; i += 1) {
        const dy = (i - 2.5) * 0.18;
        ctx.beginPath(); ctx.moveTo(-0.97, dy + 0.16); ctx.quadraticCurveTo(0.07, -dy - 0.33, 0.9, dy - 0.13); ctx.stroke();
      }
      break;
    case 'eclipse':
      for (let i = 0; i < 5; i += 1) {
        ctx.save(); ctx.rotate(i * Math.PI * 0.24 + spin * 0.3);
        ctx.strokeStyle = i % 2 ? '#8bc2ff' : '#fd79ff';
        arc(ctx, 0.84, 0.26 + i * 0.08, -spin, TAU * 0.86); ctx.restore();
      }
      ctx.strokeStyle = core; arc(ctx, 0.40, 0.40, 0, TAU);
      break;
    case 'comet':
      for (let i = 0; i < 5; i += 1) {
        const r = 0.32 + i * 0.12;
        arc(ctx, r, r * 0.64, -spin + i * 0.25, 4.15);
        line(ctx, [-1, (i - 2) * 0.15, -0.5, (i - 2) * 0.12, -r * 0.35, (i - 2) * 0.07]);
      }
      break;
    case 'beam':
      for (let i = -3; i <= 3; i += 1) {
        const dy = i * 0.17;
        line(ctx, [-1, dy * 0.28, -0.38, dy * 0.57, 0.52, dy, 1, dy * 1.10]);
      }
      for (const dy of [-0.52, 0.52]) branch(ctx, -0.94, dy, 1.91, t);
      break;
    case 'shock':
      for (let i = 0; i < 4; i += 1) {
        ctx.save(); ctx.translate(-0.72 + i * 0.48, 0); arc(ctx, 0.16 + 0.03 * i, 0.3 + 0.1 * i, -1.48, 2.96); ctx.restore();
      }
      break;
    case 'ember':
      for (let i = 0; i < 5; i += 1) {
        const dy = (i - 2) * 0.19;
        ctx.beginPath(); ctx.moveTo(-1, dy + 0.19); ctx.quadraticCurveTo(0.25, dy * 0.3, 0.98, -0.02);
        ctx.quadraticCurveTo(0.18, dy - 0.15, -0.78, dy - 0.07); ctx.stroke();
      }
      break;
    case 'rupture':
      for (let i = 0; i < 6; i += 1) {
        ctx.save(); ctx.rotate((i - 2.5) * 0.28); branch(ctx, -0.9, 0.03 * i, 1.63, t + i); ctx.restore();
      }
      break;
    case 'steam':
      for (let i = -3; i <= 3; i += 1) {
        const x = i * 0.24;
        ctx.beginPath(); ctx.moveTo(x * 0.35, 0.79);
        ctx.bezierCurveTo(x + Math.sin(spin + i) * 0.31, 0.22, x * 1.4 - 0.18, -0.32, x * 1.4, -0.83); ctx.stroke();
      }
      break;
    case 'ranks':
      for (let i = -3; i <= 3; i += 1) {
        const x = i * 0.24;
        const y = Math.abs(i) * 0.09;
        line(ctx, [x - 0.10, 0.51, x - 0.085, y - 0.01, x, y - 0.17, x + 0.085, y - 0.01, x + 0.10, 0.51]);
        line(ctx, [x - 0.041, y - 0.03, x + 0.042, y - 0.03]);
      }
      break;
    case 'spectrum':
      polygon(ctx, 3, 0.48, -Math.PI / 2 + spin * 0.19); ctx.stroke();
      for (let i = 0; i < spectrum.length; i += 1) {
        ctx.strokeStyle = spectrum[i];
        const y = (i - 2.5) * 0.19;
        line(ctx, [-0.93, 0.13, -0.25, 0.13, 0.31, y * 0.68, 0.98, y]);
      }
      break;
  }
}

export function ultimateEnvelope(timing: UltimateTiming): { anticipation: number; release: number; body: number } {
  const age = Math.max(0, timing.elapsed);
  const charge = Math.max(0.01, timing.chargeDuration);
  const sinceRelease = age - charge;
  const fade = clamp((timing.duration - age) / 0.24);
  if (timing.phase === 'charge') {
    const anticipation = clamp(age / charge);
    return { anticipation, release: 0, body: anticipation * 0.5 * fade };
  }
  const onset = clamp((sinceRelease + 0.015) / 0.075);
  return { anticipation: 1, release: onset * Math.exp(-Math.max(0, sinceRelease) * 3.9) * fade, body: onset * fade };
}

export function drawUltimateAtmosphere(
  ctx: CanvasRenderingContext2D, width: number, ground: number, skin: CubeSkin, timing: UltimateTiming,
): void {
  const direction = DIRECTIONS[skin.id];
  if (!direction || width <= 0 || ground <= 0) return;
  const envelope = ultimateEnvelope(timing);
  if (envelope.body <= 0) return;
  const [deep, edge, core] = direction.tones;
  const time = timing.elapsed;
  const compact = width < 640;
  ctx.save();
  // A color wash lives behind the arena. The foreground cut-in and obstacles
  // retain their own contrast and the release never flashes the whole screen.
  const wash = ctx.createLinearGradient(0, 0, width * 0.9, Math.max(1, ground));
  wash.addColorStop(0, `${deep}00`);
  wash.addColorStop(0.5, `${deep}c4`);
  wash.addColorStop(0.82, `${edge}7a`);
  wash.addColorStop(1, `${deep}00`);
  ctx.globalAlpha = envelope.body * 0.48;
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, ground);
  if (isUltimateShowcase(skin.id)) {
    // The trial effects put their shapes in the world instead of using a sky emblem.
    ctx.restore();
    return;
  }
  ctx.beginPath(); ctx.rect(0, 0, width, ground * 0.99); ctx.clip();

  ctx.save();
  ctx.translate(width * (compact ? 0.62 : 0.64), ground * 0.48);
  ctx.scale(width * 0.47 * direction.spread, ground * (compact ? 0.42 : 0.46));
  ctx.rotate(direction.angle * 0.28);
  ctx.globalAlpha = envelope.body * 0.34 + envelope.release * 0.19;
  drawMotif(ctx, direction, time, envelope.release);
  ctx.restore();

  // Long drifting highlights scale to the viewport instead of the hitbox.
  const count = compact ? 14 : 24;
  for (let i = 0; i < count; i += 1) {
    const a = (((i * 73) % 101) / 101 + time * (0.16 + (i % 4) * 0.035)) % 1;
    const x = width * a;
    const y = ground * (0.16 + ((i * 31) % 79) / 100);
    const length = width * (0.014 + (i % 7) * 0.009);
    ctx.strokeStyle = direction.motif === 'spectrum' ? spectrum[i % spectrum.length] : i % 3 ? edge : core;
    ctx.lineWidth = i % 5 === 0 ? 2.2 : 0.9;
    ctx.globalAlpha = envelope.body * (0.23 + (i % 4) * 0.07) * Math.sin(a * Math.PI);
    line(ctx, [x, y, x - length * Math.cos(direction.angle), y - length * Math.sin(direction.angle)]);
  }
  ctx.restore();
}

export function drawUltimateWorldAccent(
  ctx: CanvasRenderingContext2D, skin: CubeSkin, timing: UltimateTiming, region: SkillShape, cameraX: number,
): void {
  const direction = DIRECTIONS[skin.id];
  if (!direction) return;
  const envelope = ultimateEnvelope(timing);
  if (envelope.body <= 0) return;
  const { from, to, radius } = region;
  const size = timing.phase === 'charge'
    ? Math.min(220, Math.max(56, radius * 1.38))
    : Math.min(285, Math.max(88, radius * 1.85));
  const dx = to.x - from.x;
  const dy = from.y - to.y;
  const length = Math.hypot(dx, dy);
  const [deep, edge, core] = direction.tones;
  ctx.save();
  ctx.translate((from.x + to.x) / 2 - cameraX, -(from.y + to.y) / 2);
  if (length > 2) ctx.rotate(Math.atan2(dy, dx));
  const span = Math.max(size, length * 0.57);
  ctx.scale(span, size);
  if (timing.phase !== 'charge') {
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    halo.addColorStop(0, `${core}cf`);
    halo.addColorStop(0.31, `${edge}94`);
    halo.addColorStop(0.62, `${deep}73`);
    halo.addColorStop(1, `${deep}00`);
    ctx.globalAlpha = envelope.body * 0.32;
    ctx.fillStyle = halo;
    ctx.fillRect(-1, -1, 2, 2);
  }
  ctx.globalAlpha = envelope.body * (timing.phase === 'charge' ? 0.52 : 0.82);
  ctx.save();
  if (length < 2) ctx.rotate(direction.angle * 0.64);
  drawMotif(ctx, direction, timing.elapsed, envelope.release);
  ctx.restore();
  if (length < 2 && radius > 0) {
    ctx.strokeStyle = core;
    ctx.lineWidth = 0.023;
    ctx.globalAlpha = envelope.body * 0.7;
    const ring = radius / size;
    arc(ctx, ring, ring, timing.elapsed * 4, Math.PI * 0.76);
    arc(ctx, ring, ring, timing.elapsed * 4 + Math.PI, Math.PI * 0.76);
    // Release sparks fan beyond the core at low opacity. The inner moving rim
    // stays at the collision radius even while the decorative trails spread.
    ctx.strokeStyle = edge;
    ctx.lineWidth = 0.012;
    ctx.globalAlpha = envelope.release * 0.78;
    const travel = 1 - Math.exp(-Math.max(0, timing.elapsed - timing.chargeDuration) * 8);
    for (let i = 0; i < 12; i += 1) {
      const a = TAU * i / 12 + timing.elapsed * 0.42;
      const tail = ring * (0.72 + travel * (0.42 + (i % 3) * 0.15));
      const head = tail + (0.14 + (i % 4) * 0.055) * (1 - travel * 0.4);
      line(ctx, [Math.cos(a) * tail, Math.sin(a) * tail, Math.cos(a) * head, Math.sin(a) * head]);
    }
  }
  ctx.restore();
}
