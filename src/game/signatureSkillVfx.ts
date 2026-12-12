import { PIXELS_PER_METER } from './physics';
import type { CubeSkin, SimulationState } from './types';
import type { SkillEffect } from './signatureSkills';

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
    if (!warning && ['sphere', 'crystal', 'fire', 'arc'].includes(effect.style) && effect.duration < 1) {
      ctx.save();
      ctx.translate(x2, -to.y);
      ctx.rotate(effect.age * (effect.style === 'arc' ? 15 : 3));
      ctx.fillStyle = core;
      ctx.beginPath();
      const vertices = effect.style === 'fire' ? 10 : effect.style === 'crystal' ? 6 : 4;
      for (let i = 0; i < vertices; i += 1) {
        const angle = i * 2 * Math.PI / vertices - Math.PI / 2;
        const scale = i % 2 ? 0.34 : 0.78;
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
  }
  ctx.restore();
}

export function drawSignatureSkills(ctx: CanvasRenderingContext2D, sim: SimulationState, skin: CubeSkin, cameraX: number): void {
  const runtime = sim.signature;
  const kit = skin.skills;
  if (!runtime || !kit) return;
  const p = sim.player;
  const centerX = p.x + p.size / 2 - cameraX;
  const centerY = -(p.y + p.height / 2);
  const accent = runtime.cast?.slot === 'F' ? kit.beamColor : kit.orbColor;
  const core = runtime.cast?.slot === 'F' ? '#eafbff' : kit.orbCoreTint;
  for (const effect of runtime.effects) drawEffect(ctx, effect, cameraX, accent, core);

  ctx.save();
  if (runtime.movement?.style === 'rope') {
    const target = runtime.movement.points[runtime.movement.leg];
    ctx.strokeStyle = core;
    ctx.lineWidth = 2;
    if (runtime.movement.elapsed < 0) ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(target.x - cameraX, -target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(target.x - cameraX, -target.y, 8, 0, 2 * Math.PI);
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
