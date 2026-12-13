import { drawPixelCharacter } from './pixelCharacter';
import { NARUTO } from './naruto';
import type { SkillEffect } from './signatureSkills';
import type { CubeSkin, SimulationState } from './types';

const TAU = Math.PI * 2;
const wind = ['#eaffff', '#64edff', '#115fb2'] as const;
const gold = ['#fff6c9', '#ffb239', '#b83916'] as const;
const fusion = ['#fffbe8', '#7deaff', '#f59e0b'] as const;
type ChakraColors = readonly [string, string, string];

function chakra(ctx: CanvasRenderingContext2D, radius: number, turn: number, colors: ChakraColors): void {
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.8);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.29, colors[0]);
  glow.addColorStop(0.48, colors[1]);
  glow.addColorStop(0.63, `${colors[2]}90`);
  glow.addColorStop(1, `${colors[2]}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(-radius * 1.8, -radius * 1.8, radius * 3.6, radius * 3.6);
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i += 1) {
    const angle = turn * (i % 2 ? 1 : -1) + i * TAU / 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.82, radius * (0.23 + i * 0.14), angle, 0, Math.PI * 1.55);
    ctx.stroke();
  }
}

function smoke(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number): void {
  ctx.save();
  ctx.globalAlpha = (1 - t) ** 1.65 * 0.95;
  for (let i = 0; i < 5; i++) {
    const angle = i * TAU / 5;
    const radius = r * (0.38 + (i % 3) * 0.10 + t * 0.39);
    ctx.fillStyle = i % 3 === 0 ? '#cbd5e1' : '#f1f5f9';
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * r * (0.45 + t), y + Math.sin(angle) * r * (0.28 + t * 0.76) - t * 16, radius, 0, TAU);
    ctx.fill();
  }
  ctx.textAlign = 'center';
  ctx.font = 'italic 900 14px monospace';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.strokeText('BÙP!', x, y - r - 16 * t);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('BÙP!', x, y - r - 16 * t);
  ctx.restore();
}

function drawClone(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, effect: SkillEffect, camera: number, t: number): void {
  if (effect.stage === 'warning') return;
  const massive = effect.material === 'naruto-massive';
  const x = effect.shape.to.x - camera;
  const y = -effect.shape.to.y;
  const r = effect.shape.radius;
  ctx.globalAlpha = 0.93;
  const wake = ctx.createLinearGradient(x - 142, y, x, y);
  wake.addColorStop(0, '#42d5ef00');
  wake.addColorStop(0.72, '#4fe1ff94');
  wake.addColorStop(1, '#eaffff');
  ctx.strokeStyle = wake;
  const cos = Math.cos(effect.travelAngle ?? 0);
  const sin = Math.sin(effect.travelAngle ?? 0);
  for (let i = 0; i < 6; i += 1) {
    const offset = (i - 2) * 6;
    ctx.lineWidth = 1 + i % 3;
    ctx.beginPath();
    ctx.moveTo(x - (80 + i * 11) * cos, y + offset - (80 + i * 11) * sin);
    ctx.lineTo(x - 14, y + offset * 0.48);
    ctx.stroke();
  }
  for (const [index, dy] of (massive ? [-33, 26] : [2]).entries()) {
    ctx.save();
    ctx.translate(x - r * (0.83 + index * 0.20), y + dy);
    drawPixelCharacter(ctx, skin, 44, { anim: t > 0.76 ? 'cast' : 'run', time: sim.time + index * 0.07, invincible: massive });
    ctx.restore();
  }
  ctx.translate(x, y);
  chakra(ctx, r * 0.81, t * 16, massive ? fusion : wind);
}

function drawShuriken(ctx: CanvasRenderingContext2D, radius: number, turn: number, colors: ChakraColors): void {
  ctx.save();
  ctx.rotate(turn);
  ctx.scale(1, 0.76);
  const blade = ctx.createLinearGradient(0, -radius, 0, radius);
  blade.addColorStop(0, `${colors[1]}00`);
  blade.addColorStop(0.48, colors[1]);
  blade.addColorStop(0.73, colors[0]);
  blade.addColorStop(1, '#ffffff');
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#eaffff';
  ctx.fillStyle = blade;
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(TAU / 4);
    ctx.beginPath();
    ctx.moveTo(radius * 0.23, 0);
    ctx.bezierCurveTo(radius * 0.67, radius * 0.04, radius * 1.28, -radius * 0.68, radius * 1.23, -radius * 1.05);
    ctx.bezierCurveTo(radius * 1.13, -radius * 0.25, radius * 0.66, radius * 0.51, radius * 0.16, radius * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  chakra(ctx, radius * 0.64, -turn, colors);
}

function drawVortex(ctx: CanvasRenderingContext2D, effect: SkillEffect, t: number, colors: ChakraColors): void {
  const r = effect.shape.radius;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  light.addColorStop(0, `${colors[0]}e0`);
  light.addColorStop(0.21, `${colors[1]}a0`);
  light.addColorStop(0.68, `${colors[2]}57`);
  light.addColorStop(0.80, `${colors[1]}42`);
  light.addColorStop(1, `${colors[0]}00`);
  ctx.globalAlpha = (1 - Math.max(0, (t - 0.60) / 0.40) ** 2) * 0.91;
  ctx.fillStyle = light;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.lineCap = 'round';
  for (let i = 0; i < 35; i += 1) {
    const a = i * 2.39996 + t * (9 + i % 3);
    const radius = r * (0.24 + (i % 8) * 0.105);
    ctx.lineWidth = 0.65 + (i % 5) * 0.34;
    ctx.strokeStyle = i % 3 ? colors[0] : colors[1];
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * (0.41 + 0.11 * (i % 4)), a * 0.28, a, a + 0.78 + 0.15 * (i % 4));
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors[0];
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, t * 3, t * 3 + TAU * 0.85);
  ctx.stroke();
}

function drawFoxWave(ctx: CanvasRenderingContext2D, sim: SimulationState, effect: SkillEffect, camera: number, t: number): void {
  const r = effect.shape.radius * (0.62 + t * 0.31);
  const p = sim.player;
  const x = p.x + p.size * 0.50 - camera;
  const y = -p.y - p.height * 0.50;
  ctx.translate(x, y);
  ctx.globalAlpha = (1 - t) * 0.76;
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 6 * (1 - t) + 1;
  ctx.beginPath();
  ctx.ellipse(0, p.height * 0.49, 18 + r * t * 1.7, 8 + r * t * 0.46, 0, 0, TAU);
  ctx.stroke();
  ctx.translate(-r * 0.43, -r * 0.89);
  const light = ctx.createLinearGradient(-r, 0, r, -40);
  light.addColorStop(0, '#c8431800');
  light.addColorStop(0.34, '#e970324e');
  light.addColorStop(0.74, '#facc15');
  light.addColorStop(1, '#fff3b1');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(-r * 0.83, r * 0.54);
  ctx.quadraticCurveTo(-r * 0.98, -r * 0.88, -r * 0.74, -r * 1.09);
  ctx.lineTo(-r * 0.28, -r * 0.63);
  ctx.lineTo(-r * 0.05, -r * 1.0);
  ctx.lineTo(r * 0.26, -r * 0.48);
  ctx.quadraticCurveTo(r * 0.45, -r * 0.40, r * 0.49, -r * 0.28);
  ctx.lineTo(r, -r * 0.07);
  ctx.lineTo(r * 0.48, r * 0.17);
  ctx.lineTo(r * (0.74 + t * 0.20), r * (0.31 + t * 0.11));
  ctx.lineTo(-r * 0.43, r * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff5be';
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.fillStyle = '#882211';
  ctx.beginPath();
  ctx.moveTo(-r * 0.16, -r * 0.29);
  ctx.lineTo(r * 0.39, -r * 0.25);
  ctx.lineTo(r * 0.12, -r * 0.12);
  ctx.fill();
}

function drawRasenganBurst(ctx: CanvasRenderingContext2D, effect: SkillEffect, t: number): void {
  if (effect.stage === 'active') {
    drawVortex(ctx, effect, t, wind);
    return;
  }
  const phase = Math.min(1, effect.age / effect.delay);
  const r = effect.shape.radius;
  ctx.strokeStyle = '#b9faff';
  for (let i = 0; i < 17; i++) {
    const angle = i * 2.39996 + phase * 1.8;
    const dist = r * (0.24 + (1 - phase) * (0.54 + i % 4 * 0.11));
    ctx.globalAlpha = 0.28 + phase * 0.45;
    ctx.lineWidth = 1.4 + i % 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * dist, Math.sin(angle) * dist);
    ctx.lineTo(Math.cos(angle + 0.14) * dist * 0.67, Math.sin(angle + 0.14) * dist * 0.67);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  chakra(ctx, 14 + phase * 11, phase * 10, wind);
}

function drawBomb(ctx: CanvasRenderingContext2D, radius: number, turn: number): void {
  const shade = ctx.createRadialGradient(-radius * 0.22, -radius * 0.29, 1, 0, 0, radius * 1.3);
  shade.addColorStop(0, '#110821');
  shade.addColorStop(0.55, '#1d0a32');
  shade.addColorStop(0.72, '#581c87');
  shade.addColorStop(0.81, '#d8b1ff');
  shade.addColorStop(1, '#581c8700');
  ctx.fillStyle = shade;
  ctx.fillRect(-radius * 1.3, -radius * 1.3, radius * 2.6, radius * 2.6);
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = i % 2 ? '#f9d77b' : '#cf8aff';
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * (0.86 + i * 0.07), radius * (0.34 + i * 0.095), turn + i * 0.62, 0.4, 4.96);
    ctx.stroke();
  }
}

function drawBombBlast(ctx: CanvasRenderingContext2D, effect: SkillEffect, camera: number, t: number): void {
  const x = effect.origin.x - camera;
  const y = -effect.origin.y;
  const r = effect.shape.radius * (0.30 + 0.85 * Math.sin(Math.PI * Math.min(0.5, t * 2.5)));
  ctx.globalAlpha = (1 - t) ** 0.85;
  const column = ctx.createLinearGradient(x - r, 0, x + r, 0);
  column.addColorStop(0, '#581c8700');
  column.addColorStop(0.30, '#6918a3');
  column.addColorStop(0.46, '#c084fc');
  column.addColorStop(0.51, '#fff5b8');
  column.addColorStop(0.58, '#facc15');
  column.addColorStop(0.70, '#7e22ce');
  column.addColorStop(1, '#581c8700');
  ctx.fillStyle = column;
  ctx.beginPath();
  ctx.moveTo(x - r, y + 50);
  ctx.bezierCurveTo(x - r * 0.65, y - 95, x - r * 0.28, y - 410, x - r * 0.38, y - 1020);
  ctx.lineTo(x + r * 0.44, y - 1020);
  ctx.bezierCurveTo(x + r * 0.35, y - 410, x + r * 0.70, y - 138, x + r, y + 50);
  ctx.closePath();
  ctx.fill();
  const far = effect.shape.to.x - camera;
  ctx.strokeStyle = '#ffdc77';
  ctx.lineWidth = 2.5 + 9 * (1 - t);
  ctx.beginPath();
  ctx.ellipse((x + far) * 0.5, y + 43, Math.max(r * 0.72, ((far - x) * 0.53 + r) * (0.25 + t)), 12 + r * t * 0.5, 0, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < 16; i++) {
    const spread = (i - 7.5) * r * 0.19;
    const rise = 40 + (i % 7) * 42;
    ctx.strokeStyle = i % 3 ? '#d8b4fe' : '#fff4ac';
    ctx.lineWidth = 1.3 + i % 4;
    ctx.beginPath();
    ctx.moveTo(x + spread * (1 + t), y + 45);
    ctx.quadraticCurveTo(x + spread * 1.25, y - rise * 0.52, x + spread * 0.55, y - rise - t * 170);
    ctx.stroke();
  }
}

export function drawNarutoSkill(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, effect: SkillEffect, camera: number): boolean {
  const material = effect.material;
  if (!material?.startsWith('naruto-')) return false;
  const t = Math.max(0, Math.min(1, (effect.age - effect.delay) / effect.duration));
  ctx.save();
  if (material === 'naruto-clone' || material === 'naruto-massive') {
    drawClone(ctx, sim, skin, effect, camera, t);
  } else if (material === 'naruto-smoke') {
    const x = effect.origin.x - camera;
    const y = -effect.origin.y;
    smoke(ctx, x - (effect.gear ? 25 : 0), y + (effect.gear ? 20 : 0), effect.shape.radius * 0.79, t);
    if (effect.gear) smoke(ctx, x + 14, y - 19, effect.shape.radius * 0.67, t);
  } else if (material === 'naruto-fox') {
    drawFoxWave(ctx, sim, effect, camera, t);
  } else if (material === 'naruto-vortex' || material === 'naruto-rasengan-burst') {
    ctx.translate(effect.shape.to.x - camera, -effect.shape.to.y);
    if (material === 'naruto-vortex') drawVortex(ctx, effect, t, wind);
    else {
      drawRasenganBurst(ctx, effect, t);
    }
  } else if (material === 'naruto-bomb-blast') {
    drawBombBlast(ctx, effect, camera, t);
  } else if (effect.stage === 'warning') {
    const charge = effect.age / effect.delay;
    ctx.translate(effect.origin.x - camera, -effect.origin.y);
    const radius = effect.shape.radius * (0.15 + 0.82 * charge);
    if (material === 'naruto-bomb') drawBomb(ctx, radius, charge * 8);
    else drawShuriken(ctx, radius, charge * 10, wind);
  } else {
    for (let i = 3; i >= 0; i -= 1) {
      const sample = effect.track(Math.max(0, t - i * 0.086), sim)?.to ?? effect.shape.to;
      ctx.save();
      ctx.globalAlpha = i ? 0.25 / i : 1;
      ctx.translate(sample.x - camera, -sample.y);
      const radius = effect.shape.radius * (1 - i * 0.092);
      if (material === 'naruto-bomb') drawBomb(ctx, radius, t * 12 - i);
      else drawShuriken(ctx, radius, t * 32 - i, wind);
      ctx.restore();
    }
  }
  ctx.restore();
  return true;
}

export function drawNarutoCloak(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const p = sim.player;
  const time = sim.time;
  ctx.save();
  ctx.translate(p.x + p.size * 0.52 - camera, -p.y - p.height * 0.50);
  const light = ctx.createLinearGradient(-150, -100, 22, 25);
  light.addColorStop(0, '#dd420e00');
  light.addColorStop(0.37, '#ed602878');
  light.addColorStop(0.76, '#ffaf35cb');
  light.addColorStop(1, gold[0]);
  ctx.globalAlpha = Math.min(0.92, sim.invincibleTimer * 1.5);
  ctx.fillStyle = light;
  ctx.strokeStyle = '#f7aa43';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 4; i++) {
    const angle = 1.65 + i * 0.40;
    const length = 74 + 30 * Math.sin(i * Math.PI / 10);
    const x = Math.cos(angle) * length * 1.42;
    const y = -Math.sin(angle) * length + 19 * Math.sin(time * 6 + i * 0.72);
    ctx.beginPath();
    ctx.moveTo(-13, 21);
    ctx.bezierCurveTo(x * 0.24, -27, x * 0.77 - 29, y * 0.38, x, y);
    ctx.bezierCurveTo(x * 0.80 + 20, y * 0.65 - 5, -4, 8, 11, 22);
    ctx.fill();
    if (i % 2 === 0) ctx.stroke();
  }
  ctx.restore();
}

export function drawNarutoTailStrikes(ctx: CanvasRenderingContext2D, sim: SimulationState, camera: number): void {
  const hits = sim.signature?.narutoTailHits;
  if (!hits?.length) return;
  const p = sim.player;
  const x = p.x + p.size * 0.4 - camera;
  const y = -p.y - p.height * 0.55;
  ctx.save();
  ctx.lineCap = 'round';
  for (const hit of hits) {
    const t = Math.max(0, Math.min(1, (sim.time - hit.at) / NARUTO.cloak.tailLife));
    const reach = t < 0.28 ? 0.56 + t / 0.28 * 0.44 : 1 - 0.35 * ((t - 0.28) / 0.72) ** 2;
    const dx = (hit.x - camera - x) * reach;
    const dy = (-hit.y - y) * reach;
    ctx.globalAlpha = (1 - t) ** 1.15;
    for (const offset of [-28, -5, 17]) {
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 9);
      ctx.bezierCurveTo(x + dx * 0.32 - 42, y + dy * 0.12 + offset * (1 + t),
        x + dx * 0.73, y + dy * 0.76 + offset * 1.32, x + dx, y + dy + offset * 0.18);
      ctx.strokeStyle = '#f59e0b';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 9;
      ctx.lineWidth = 11 - t * 7;
      ctx.stroke();
      ctx.strokeStyle = '#fff0aa';
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    const tx = hit.x - camera;
    const ty = -hit.y;
    ctx.strokeStyle = '#fff5b9';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 7; i++) {
      const a = i * TAU / 7 + t;
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(a) * (4 + t * 8), ty + Math.sin(a) * (4 + t * 8));
      ctx.lineTo(tx + Math.cos(a) * (15 + t * 31), ty + Math.sin(a) * (15 + t * 31));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawNarutoSky(ctx: CanvasRenderingContext2D, sim: SimulationState, width: number, height: number): void {
  ctx.save();
  const mist = ctx.createLinearGradient(0, 0, 0, height);
  mist.addColorStop(0, '#58231741');
  mist.addColorStop(0.52, '#f59e0b2e');
  mist.addColorStop(1, '#ffcf3e25');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 27; i++) {
    const x = width - ((i * 83 + sim.time * (140 + (i % 7) * 21)) % (width + 35));
    const y = (i * 57 + sim.time * (16 + i % 6)) % Math.max(1, height * 0.79);
    ctx.globalAlpha = 0.28 + (i % 5) * 0.13;
    ctx.fillStyle = i % 3 ? '#facc15' : '#fff2ae';
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + i % 4, 1 + (i % 2) * 0.8, 0.24, 0, TAU);
    ctx.fill();
  }
  const at = sim.signature?.narutoCloakAt;
  const intro = at === undefined ? 1 : (sim.time - at) / NARUTO.cloak.intro;
  if (intro >= 0 && intro < 1) {
    ctx.globalAlpha = Math.sin(intro * Math.PI) * 0.13;
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}
