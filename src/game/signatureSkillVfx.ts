import { PIXELS_PER_METER } from './physics';
import type { CubeSkin, SimulationState } from './types';
import type { SkillEffect } from './signatureSkills';
import { drawUltimateWorldAccent, type UltimateTiming } from './ultimateEffects';
import { drawShowcaseEffect, drawShowcaseRegion } from './ultimateMaterialVfx';
import { drawLuffySkill } from './luffyVfx';
import { drawZenitsuSkills } from './zenitsuVfx';
import { drawTanjiroSkill, drawTanjiroThreads } from './tanjiroVfx';
import { drawNarutoSkill, drawNarutoTailStrikes } from './narutoVfx';
import { drawSasukeSkill } from './sasukeVfx';
import { drawGojoSkill } from './gojoVfx';
import { drawZoroSkill } from './zoroVfx';
import { drawSaitamaSkill } from './saitamaVfx';
import { drawSukunaCuts, drawSukunaSkill } from './sukunaVfx';
import { drawArminGrapple, drawArminSkill } from './arminVfx';
import { drawJinwooShadows, drawJinwooSkill } from './jinwooVfx';
import { drawGokuSkill } from './gokuVfx';
import { drawLeviBlitz, drawLeviSkill } from './leviVfx';
import { drawSteveSkill, drawSteveWorld } from './steveVfx';
import { drawMarioSkill, drawMarioWorld } from './marioVfx';

function drawEffect(ctx: CanvasRenderingContext2D, effect: SkillEffect, cameraX: number, accent: string, core: string): void {
  const { from, to, radius } = effect.shape;
  const x1 = from.x - cameraX;
  const x2 = to.x - cameraX;
  const warning = effect.stage === 'warning';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  if (!warning) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = Math.min(24, radius * 0.75);
  }
  if (from === to) {
    ctx.beginPath();
    ctx.arc(x2, -to.y, radius, 0, 2 * Math.PI);
    ctx.globalAlpha = warning ? 0.15 : 0.26;
    ctx.fill();
    ctx.globalAlpha = warning ? 0.85 : 0.94;
    if (warning) ctx.setLineDash([7, 7]);
    ctx.lineWidth = warning ? 2 : 3;
    ctx.stroke();
    if (!warning && ['sphere', 'crystal', 'fire', 'arc', 'fist', 'slash', 'bolt', 'water', 'shadow'].includes(effect.style)) {
      ctx.save();
      ctx.translate(x2, -to.y);
      ctx.rotate(effect.age * (effect.style === 'arc' ? 15 : 3));
      ctx.fillStyle = core;
      ctx.beginPath();
      const vertices = effect.style === 'fire' ? 10 : effect.style === 'crystal' ? 6 : effect.style === 'sphere' ? 24 : 4;
      for (let i = 0; i < vertices; i += 1) {
        const angle = i * 2 * Math.PI / vertices - Math.PI / 2;
        const scale = effect.style === 'sphere' ? 0.58 : i % 2 ? 0.34 : 0.78;
        const x = Math.cos(angle) * radius * scale;
        const y = Math.sin(angle) * radius * scale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(x1, -from.y);
    ctx.lineTo(x2, -to.y);
    ctx.globalAlpha = warning ? 0.12 : 0.58;
    ctx.lineWidth = radius * 2;
    ctx.stroke();
    ctx.globalAlpha = warning ? 0.92 : 0.98;
    if (warning) ctx.setLineDash([9, 8]);
    ctx.strokeStyle = warning ? accent : core;
    ctx.lineWidth = warning ? 2 : Math.max(3, radius * 0.3);
    ctx.stroke();
    if (!warning && ['slash', 'fire', 'lightning', 'water'].includes(effect.style)) {
      const dx = x2 - x1;
      const dy = from.y - to.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, -from.y);
      for (let i = 1; i < 12; i += 1) {
        const t = i / 12;
        const edge = Math.sin(t * Math.PI) * (i % 2 ? -0.55 : 0.55) * radius;
        ctx.lineTo(x1 + dx * t - dy * edge / length, -from.y + dy * t + dx * edge / length);
      }
      ctx.lineTo(x2, -to.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawSignatureSkills(
  ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, cameraX: number, ultimate: UltimateTiming | null,
): void {
  const runtime = sim.signature;
  const kit = skin.skills;
  if (!runtime || !kit) return;
  const p = sim.player;
  const centerX = p.x + p.size / 2 - cameraX;
  const centerY = -(p.y + p.height / 2);
  const accent = runtime.cast?.slot === 'F' ? kit.beamColor : kit.orbColor;
  const core = runtime.cast?.slot === 'F' ? '#eafbff' : kit.orbCoreTint;
  for (const effect of runtime.effects) {
    if (drawLuffySkill(ctx, sim, effect, cameraX)) continue;
    if (drawTanjiroSkill(ctx, sim, effect, cameraX)) continue;
    if (drawNarutoSkill(ctx, sim, skin, effect, cameraX)) continue;
    if (drawSasukeSkill(ctx, sim, effect, cameraX)) continue;
    if (drawGojoSkill(ctx, sim, effect, cameraX)) continue;
    if (drawZoroSkill(ctx, sim, skin, effect, cameraX)) continue;
    if (drawSaitamaSkill(ctx, sim, effect, cameraX)) continue;
    if (drawSukunaSkill(ctx, effect, cameraX)) continue;
    if (drawArminSkill(ctx, effect, cameraX)) continue;
    if (drawJinwooSkill(ctx, sim, skin, effect, cameraX)) continue;
    if (drawGokuSkill(ctx, effect, cameraX)) continue;
    if (drawSteveSkill(ctx, sim, effect, cameraX)) continue;
    if (drawMarioSkill(ctx, sim, effect, cameraX)) continue;
    if (drawLeviSkill(ctx, effect, cameraX)) continue;
    if (drawShowcaseEffect(ctx, effect, cameraX)) continue;
    drawEffect(ctx, effect, cameraX, accent, core);
    if (ultimate && effect.style !== 'bolt') drawUltimateWorldAccent(ctx, skin, ultimate, effect.shape, cameraX);
  }
  if (runtime.skinId === 'sukuna') drawSukunaCuts(ctx, sim, cameraX);
  if (runtime.skinId === 'armin') drawArminGrapple(ctx, sim, cameraX);
  if (runtime.skinId === 'jinwoo') drawJinwooShadows(ctx, sim, cameraX);
  if (runtime.skinId === 'levi') drawLeviBlitz(ctx, sim, skin, cameraX);
  if (runtime.skinId === 'steve-miner') drawSteveWorld(ctx, sim, cameraX);
  if (runtime.skinId === 'plumber-hero') drawMarioWorld(ctx, sim, cameraX);
  if (runtime.skinId === 'tanjiro') drawTanjiroThreads(ctx, sim, cameraX);
  if (runtime.skinId === 'naruto') drawNarutoTailStrikes(ctx, sim, cameraX);
  if (runtime.skinId === 'zenitsu') {
    drawZenitsuSkills(ctx, sim, cameraX);
    return;
  }
  if (ultimate && runtime.movement) {
    const target = runtime.movement.points[runtime.movement.leg];
    const origin = { x: p.x + p.size * 0.5, y: p.y + p.height * 0.5 };
    const charging = ultimate.phase === 'charge';
    const trail = { x: Math.max(runtime.movement.from.x, origin.x - 112), y: origin.y };
    drawShowcaseRegion(ctx, 'heat', {
      from: charging ? origin : trail, to: charging ? target : origin,
      radius: runtime.movement.strikeRadius ?? 16,
    }, cameraX, ultimate.elapsed, charging);
  }

  ctx.save();
  if (runtime.movement) {
    const move = runtime.movement;
    const target = move.points[move.leg];
    ctx.strokeStyle = accent;
    ctx.lineWidth = move.started ? 4 : 2;
    ctx.setLineDash(move.started ? [] : [7, 8]);
    ctx.beginPath();
    if (move.started) {
      ctx.moveTo(Math.max(move.from.x - cameraX, centerX - 56), centerY + 5);
      ctx.lineTo(centerX, centerY);
    } else {
      ctx.moveTo(centerX, centerY);
      ctx.quadraticCurveTo((centerX + target.x - cameraX) / 2, centerY - move.height, target.x - cameraX, -target.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (runtime.mark) {
    const { x, y } = runtime.mark;
    ctx.strokeStyle = kit.orbColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - cameraX, -y, 14, 0, 2 * Math.PI);
    ctx.moveTo(x - cameraX - 18, -y);
    ctx.lineTo(x - cameraX + 18, -y);
    ctx.moveTo(x - cameraX, -y - 18);
    ctx.lineTo(x - cameraX, -y + 18);
    ctx.stroke();
  }
  if (sim.invincibleTimer > 0) {
    ctx.strokeStyle = kit.formColor;
    ctx.lineWidth = 2;
    if (runtime.skinId === 'gojo') {
      ctx.globalAlpha = 0.38;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(centerX, centerY, PIXELS_PER_METER * 10, 0, 2 * Math.PI);
      ctx.stroke();
    }
    for (let i = 0; i < runtime.charges; i += 1) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, p.size * (0.73 + i * 0.16), -1.02, 1.02);
      ctx.stroke();
    }
  }
  ctx.restore();
}
