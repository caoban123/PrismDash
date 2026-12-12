/**
 * Bespoke procedural Canvas 2D [F] & [Q] skill VFX renderers for the 8 anime expansion heroes:
 *  1. Agatsuma Zenitsu  — [F] Phích Lịch Nhất Thiểm (thunder_flash)      / [Q] Thức 7: Hỏa Lôi Thần (thunder_dragon)
 *  2. Kamado Tanjiro    — [F] Hơi Thở Nước: Rồng Nước (water_dragon)      / [Q] Hỏa Thần Thần Lạc (sun_halo)
 *  3. Roronoa Zoro      — [F] 1080 Bàng Pháo (three_sword_slash)          / [Q] Diêm Vương: Tam Thiên (king_of_hell)
 *  4. Sasuke Uchiha     — [F] Thiên Điểu: Chidori (chidori_stream)        / [Q] Mũi Tên Indra (indra_arrow)
 *  5. Levi Ackerman     — [F] Vũ Điệu Cối Xay Gió (levi_spin_slash)       / [Q] Bão Kiếm Binh Trưởng (levi_blade_storm)
 *  6. Saitama           — [F] Liên Hoàn Đấm Thường (normal_punches)       / [Q] Cú Đấm Nghiêm Túc (serious_punch)
 *  7. Ryomen Sukuna     — [F] Giải & Bát (cleave_dismantle)               / [Q] Phục Ma · Khai Fuga (fuga_arrow)
 *  8. Sung Jin-Woo      — [F] Song Đao Đoạt Mệnh (shadow_daggers)         / [Q] Trỗi Dậy: Arise (shadow_arise)
 */

import { drawPixelCharacter } from './pixelCharacter';
import type { CubeSkin, HollowPurpleState, KamehamehaState } from './types';

function drawBolt(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  steps: number,
  amp: number,
  seed: number,
  outerColor: string,
  outerWidth: number,
  coreColor = '#ffffff',
  coreWidth = Math.max(1.5, outerWidth * 0.44)
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const tick = Math.floor(seed * 26);

  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const taper = Math.sin(t * Math.PI);
    const jit = Math.sin(i * 19.3 + tick * 7.9) * amp * taper;
    ctx.lineTo(x0 + dx * t + nx * jit, y0 + dy * t + ny * jit);
  }
  ctx.lineTo(x1, y1);

  ctx.strokeStyle = outerColor;
  ctx.lineWidth = outerWidth;
  ctx.stroke();

  ctx.strokeStyle = coreColor;
  ctx.lineWidth = coreWidth;
  ctx.stroke();
}

function drawAnimeFist(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  gloveColor: string,
  gloveDark: string,
  outline = '#140505'
): void {
  ctx.save();
  ctx.translate(cx, cy);
  const g = ctx.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r * 1.15);
  g.addColorStop(0, '#ff9a9a');
  g.addColorStop(0.32, gloveColor);
  g.addColorStop(0.78, gloveDark);
  g.addColorStop(1, '#450a0a');

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-r * 0.85, -r * 0.56);
  ctx.quadraticCurveTo(-r * 0.2, -r * 0.96, r * 0.5, -r * 0.84);
  ctx.quadraticCurveTo(r * 0.98, -r * 0.68, r * 0.98, -r * 0.16);
  ctx.lineTo(r * 0.98, r * 0.28);
  ctx.quadraticCurveTo(r * 0.9, r * 0.82, r * 0.35, r * 0.86);
  ctx.quadraticCurveTo(-r * 0.35, r * 0.9, -r * 0.85, r * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(2.4, r * 0.08);
  ctx.stroke();

  // Thumb + specular gleam
  ctx.fillStyle = gloveColor;
  ctx.beginPath();
  ctx.ellipse(r * 0.12, r * 0.54, r * 0.44, r * 0.26, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.08, -r * 0.44, r * 0.42, r * 0.16, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ============================================================================
//  [F] SIGNATURE SKILLS (20m EXACT 1:1 CAPSULE)
// ============================================================================

/** 1. ZENITSU [F]: Hơi Thở Sấm Sét · Phích Lịch Nhất Thiểm (Thunderclap and Flash!) */
export function drawZenitsuThunderFlash(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  originY: number,
  centerY: number,
  halfH: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  const outerH = halfH * 1.15;
  const g = ctx.createLinearGradient(0, centerY - outerH, 0, centerY + outerH);
  g.addColorStop(0, 'rgba(250, 204, 21, 0)');
  g.addColorStop(0.28, 'rgba(250, 204, 21, 0.42)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.92)');
  g.addColorStop(0.72, 'rgba(56, 189, 248, 0.42)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(startX, centerY - outerH, len, outerH * 2);

  // Blinding jagged golden-white Z-shaped Thunderclap bolt + flash-step speed silhouettes cutting across 20m!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const z1x = startX + len * 0.34;
  const z1y = centerY - halfH * 0.62;
  const z2x = startX + len * 0.68;
  const z2y = centerY + halfH * 0.56;
  // Iconic Z-path thunderclap flash!
  drawBolt(ctx, startX, originY, z1x, z1y, 8, 12 * fadeScale, time * 2.0, '#facc15', 14 * fadeScale, '#ffffff', 6 * fadeScale);
  drawBolt(ctx, z1x, z1y, z2x, z2y, 8, 12 * fadeScale, time * 2.2 + 2, '#fde047', 14 * fadeScale, '#ffffff', 6 * fadeScale);
  drawBolt(ctx, z2x, z2y, endX - 6, centerY, 8, 12 * fadeScale, time * 2.4 + 4, '#facc15', 14 * fadeScale, '#ffffff', 6 * fadeScale);
  drawBolt(ctx, startX, centerY, endX - 8, centerY, 16, halfH * 0.36 * fadeScale, time * 1.9 + 6, '#38bdf8', 5.5 * fadeScale, '#fef9c3', 2.4 * fadeScale);

  // 3 golden flash-step afterimage streaks along the Z-vertices
  for (const [ax, ay] of [
    [z1x, z1y],
    [z2x, z2y],
    [endX - 16, centerY],
  ]) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.beginPath();
    ctx.ellipse(ax, ay, 24 * fadeScale, 10 * fadeScale, -0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sonic boom thunderclap shock-rings bursting along the flash line
  for (let i = 0; i < 4; i++) {
    const p = (time * 7.5 + i / 4) % 1;
    const rx = startX + 24 + p * Math.max(12, len - 54);
    ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#fde047';
    ctx.lineWidth = (3.6 - p * 1.6) * fadeScale;
    ctx.beginPath();
    ctx.ellipse(rx, centerY, 9 + p * 8, halfH * (0.72 + p * 0.4), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Blinding lightning spearhead starburst at endX
  const tipX = endX - 10;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(tipX, centerY, halfH * 1.45, halfH * 0.15, 0, 0, Math.PI * 2);
  ctx.ellipse(tipX, centerY, halfH * 0.16, halfH * 1.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 2. TANJIRO [F]: Hơi Thở Nước · Sinh Sinh Lưu Chuyển (Ukiyo-e Water Dragon!) */
export function drawTanjiroWaterDragon(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  centerY: number,
  halfH: number,
  midArcX: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  // Deep Ukiyo-e Prussian-blue & azure undulating wave ribbon body
  const segs = 28;
  const shaft = Math.max(16, midArcX - startX);
  const waveGrad = ctx.createLinearGradient(startX, centerY, endX, centerY);
  waveGrad.addColorStop(0, 'rgba(29, 78, 216, 0.25)');
  waveGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.82)');
  waveGrad.addColorStop(1, 'rgba(186, 230, 253, 0.96)');

  ctx.fillStyle = waveGrad;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = startX + shaft * t;
    const und = Math.sin(t * Math.PI * 4.5 - time * 26) * halfH * 0.34;
    const w = halfH * (0.38 + t * 0.56);
    if (i === 0) ctx.moveTo(x, centerY + und - w);
    else ctx.lineTo(x, centerY + und - w);
  }
  ctx.arc(midArcX, centerY, halfH * 0.88, -Math.PI * 0.5, Math.PI * 0.5);
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const x = startX + shaft * t;
    const und = Math.sin(t * Math.PI * 4.5 - time * 26) * halfH * 0.34;
    const w = halfH * (0.38 + t * 0.56);
    ctx.lineTo(x, centerY + und + w);
  }
  ctx.closePath();
  ctx.fill();

  // Crisp Japanese Ukiyo-e woodblock dark-navy wave ink lines & frothy white foam crests!
  for (let s = 0; s < 3; s++) {
    ctx.strokeStyle = s === 0 ? '#ffffff' : s === 1 ? '#bae6fd' : '#1e3a8a';
    ctx.lineWidth = (s === 0 ? 4.2 : 2.6) * fadeScale;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = startX + shaft * t;
      const y =
        centerY +
        Math.sin(t * Math.PI * 4.5 - time * 26 + s * 0.7) * halfH * (0.42 + s * 0.12) +
        (s - 1) * halfH * 0.24;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Frothy white Ukiyo-e seafoam droplets & curling wave claws
  for (let d = 0; d < 14; d++) {
    const dp = (time * 5.2 + d / 14) % 1;
    const dx = startX + 12 + dp * Math.max(16, len - 28);
    const dy = centerY + Math.sin(dp * 12 - time * 22 + d) * halfH * 0.85;
    const dr = (3.5 + (d % 3) * 2.2) * fadeScale;
    ctx.fillStyle = d % 2 === 0 ? '#ffffff' : '#e0f2fe';
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted surging Water Dragon head right at midArcX!
  ctx.save();
  ctx.translate(midArcX + halfH * 0.08, centerY);
  const hr = halfH * 0.92;
  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 3 * fadeScale;
  ctx.beginPath();
  ctx.moveTo(-hr * 0.85, -hr * 0.62);
  ctx.quadraticCurveTo(0, -hr * 0.95, hr * 0.88, -hr * 0.18);
  ctx.lineTo(hr * 0.5, 0);
  ctx.lineTo(hr * 0.82, hr * 0.28);
  ctx.quadraticCurveTo(0, hr * 0.92, -hr * 0.85, hr * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fierce glowing white dragon eye & swirling water horns
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(hr * 0.18, -hr * 0.24, hr * 0.16, hr * 0.09, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 3.5 * fadeScale;
  ctx.beginPath();
  ctx.moveTo(-hr * 0.1, -hr * 0.65);
  ctx.quadraticCurveTo(-hr * 0.65, -hr * 1.15, -hr * 1.1, -hr * 0.72);
  ctx.stroke();
  ctx.restore();
}

/** 3. ZORO [F]: Tam Kiếm Phái · 1080 Bàng Pháo (Triple Spiral Santoryu Emerald Slashes!) */
export function drawZoroThreeSwordSlash(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  centerY: number,
  halfH: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  // Emerald-black Haki wind corridor
  const lane = ctx.createLinearGradient(startX, centerY, endX, centerY);
  lane.addColorStop(0, 'rgba(5, 46, 22, 0.25)');
  lane.addColorStop(0.65, 'rgba(34, 197, 94, 0.36)');
  lane.addColorStop(1, 'rgba(187, 247, 208, 0.72)');
  ctx.fillStyle = lane;
  ctx.fillRect(startX, centerY - halfH * 0.96, len, halfH * 1.92);

  // 3 intertwined spinning Santoryu emerald-black sword air-cannons!
  const offsets = [-0.52, 0, 0.52];
  for (let s = 0; s < 3; s++) {
    const sy = centerY + offsets[s] * halfH + Math.sin(time * 24 + s * 2.1) * 6 * fadeScale;
    ctx.strokeStyle = s === 1 ? '#ffffff' : s === 0 ? '#4ade80' : '#a855f7';
    ctx.lineWidth = (s === 1 ? 4.5 : 3.2) * fadeScale;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = startX + len * t;
      const y = sy + Math.sin(t * Math.PI * 5 - time * 36 + (s * Math.PI * 2) / 3) * (halfH * 0.24);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 3 towering razor Santoryu emerald-black crescent waves stacked at the front!
  for (let c = 0; c < 3; c++) {
    const cx = endX - halfH * (0.16 + c * 0.56);
    if (cx < startX + 18) continue;
    const ch = halfH * (1.06 - c * 0.12);
    const tilt = (c - 1) * 0.26;
    ctx.save();
    ctx.translate(cx, centerY);
    ctx.rotate(tilt);

    ctx.fillStyle = c === 2 ? '#a855f7' : '#22c55e';
    ctx.beginPath();
    ctx.moveTo(-ch * 0.75, -ch * 1.05);
    ctx.quadraticCurveTo(ch * 0.45, 0, -ch * 0.75, ch * 1.05);
    ctx.quadraticCurveTo(-ch * 0.18, 0, -ch * 0.75, -ch * 1.05);
    ctx.closePath();
    ctx.fill();

    // Pitch-black Armament Haki inner spine
    ctx.fillStyle = '#04120a';
    ctx.beginPath();
    ctx.moveTo(-ch * 0.62, -ch * 0.88);
    ctx.quadraticCurveTo(ch * 0.2, 0, -ch * 0.62, ch * 0.88);
    ctx.quadraticCurveTo(-ch * 0.22, 0, -ch * 0.62, -ch * 0.88);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#dcfce7';
    ctx.lineWidth = 3.2 * fadeScale;
    ctx.beginPath();
    ctx.moveTo(-ch * 0.7, -ch * 0.98);
    ctx.quadraticCurveTo(ch * 0.36, 0, -ch * 0.7, ch * 0.98);
    ctx.stroke();
    ctx.restore();
  }

  // Green Conqueror's Haki lightning bolts crackling behind the 3 blades
  drawBolt(ctx, startX + 20, centerY - halfH * 0.5, endX - 18, centerY - halfH * 0.2, 10, 14 * fadeScale, time * 1.5, '#22c55e', 5 * fadeScale, '#052e16', 2 * fadeScale);
  drawBolt(ctx, startX + 20, centerY + halfH * 0.5, endX - 18, centerY + halfH * 0.2, 10, 14 * fadeScale, time * 1.8 + 4, '#4ade80', 5 * fadeScale, '#052e16', 2 * fadeScale);
}

/** 4. SASUKE [F]: Thiên Điểu · Chidori Nagashi (High-Voltage Chidori Lightning Lance!) */
export function drawSasukeChidoriStream(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  originY: number,
  centerY: number,
  halfH: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  // Electric azure Chidori plasma aura
  const g = ctx.createLinearGradient(0, centerY - halfH, 0, centerY + halfH);
  g.addColorStop(0, 'rgba(56, 189, 248, 0)');
  g.addColorStop(0.32, 'rgba(56, 189, 248, 0.38)');
  g.addColorStop(0.5, 'rgba(224, 242, 254, 0.85)');
  g.addColorStop(0.68, 'rgba(99, 102, 241, 0.38)');
  g.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(startX, centerY - halfH, len, halfH * 2);

  // Blazing Chidori palm cluster right at startX
  const palmR = (42 + Math.sin(time * 60) * 10) * fadeScale;
  const pg = ctx.createRadialGradient(startX + 4, originY, 3, startX + 4, originY, palmR * 1.5);
  pg.addColorStop(0, '#ffffff');
  pg.addColorStop(0.35, '#bae6fd');
  pg.addColorStop(0.68, '#38bdf8');
  pg.addColorStop(1, 'rgba(59, 130, 246, 0)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(startX + 4, originY, palmR * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 5 wildly chirping Chidori lightning tendrils tearing down the 20m corridor!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  drawBolt(ctx, startX, originY, endX - 6, centerY, 18, halfH * 0.28 * fadeScale, time * 2.2, '#38bdf8', 11 * fadeScale, '#ffffff', 4.8 * fadeScale);
  for (let b = 0; b < 4; b++) {
    const sy = centerY + ((b - 1.5) / 1.5) * halfH * 0.84;
    const col = b % 2 === 0 ? '#60a5fa' : '#a855f7';
    drawBolt(ctx, startX + 10, originY, endX - 10, sy, 14, halfH * 0.45 * fadeScale, time * 2.5 + b * 3.7, col, 4.5 * fadeScale, '#e0f2fe', 2 * fadeScale);
  }

  // Piercing Chidori Eisō spear tip at endX
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(endX + 4, centerY);
  ctx.lineTo(endX - halfH * 0.85, centerY - halfH * 0.34);
  ctx.lineTo(endX - halfH * 0.55, centerY);
  ctx.lineTo(endX - halfH * 0.85, centerY + halfH * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 5. LEVI [F]: Vũ Điệu Cối Xay Gió (Hyper-Speed Ackerman Beyblade ODM Cyclone Slash!) */
export function drawLeviSpinSlash(
  ctx: CanvasRenderingContext2D,
  beam: KamehamehaState,
  startX: number,
  endX: number,
  originY: number,
  centerY: number,
  halfH: number,
  time: number,
  fadeScale: number,
  skin: CubeSkin
): void {
  const dur = Math.max(0.05, beam.duration);
  const progress = Math.max(0, Math.min(1, beam.elapsed / dur));
  const homeX = startX - 20;
  const reachX = Math.max(startX + 48, endX - 24);
  const dashX =
    progress < 0.34
      ? homeX + (reachX - homeX) * (1 - Math.pow(1 - progress / 0.34, 2.5))
      : progress < 0.72
        ? reachX - 16 + Math.sin(((progress - 0.34) / 0.38) * Math.PI * 4) * 42
        : reachX + (homeX - reachX) * Math.pow((progress - 0.72) / 0.28, 1.8);
  const dashY = centerY - Math.sin(progress * Math.PI) * 18;

  // Razor-dense silver-emerald hurricane corridor
  const corr = ctx.createLinearGradient(homeX, centerY, endX, centerY);
  corr.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
  corr.addColorStop(0.6, 'rgba(226, 232, 240, 0.38)');
  corr.addColorStop(1, 'rgba(52, 211, 153, 0.52)');
  ctx.fillStyle = corr;
  ctx.fillRect(homeX, centerY - halfH * 0.92, Math.max(20, endX - homeX), halfH * 1.84);

  // Twin steel grapple cables
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(dashX, dashY - 4);
  ctx.lineTo(endX + 8, centerY - halfH * 0.75);
  ctx.moveTo(dashX, dashY + 4);
  ctx.lineTo(homeX - 8, originY);
  ctx.stroke();

  // 11 rapid Ackerman cross-cut steel slash scars along the entire 20m corridor!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const span = Math.max(20, endX - startX);
  for (let i = 0; i < 11; i++) {
    const sx = startX + ((i + 0.5) / 11) * span;
    const tilt = i % 2 === 0 ? -0.78 : 0.78;
    const sLen = halfH * (0.85 + (i % 3) * 0.14);
    const dx = Math.cos(tilt) * sLen;
    const dy = Math.sin(tilt) * sLen;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.78)' : 'rgba(226, 232, 240, 0.82)';
    ctx.lineWidth = 6 * fadeScale;
    ctx.beginPath();
    ctx.moveTo(sx - dx, centerY - dy);
    ctx.lineTo(sx + dx, centerY + dy);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2 * fadeScale;
    ctx.stroke();
  }

  // Hyper-speed 4-ring circular Beyblade steel vortex centered on spinning Levi!
  ctx.translate(dashX, dashY);
  for (let r = 0; r < 4; r++) {
    const a0 = time * 48 + (r * Math.PI) / 2;
    ctx.strokeStyle = r % 2 === 0 ? '#ffffff' : '#34d399';
    ctx.lineWidth = (7 - r * 1.2) * fadeScale;
    ctx.beginPath();
    ctx.arc(0, 0, halfH * (1.16 - r * 0.15), a0, a0 + Math.PI * 1.35);
    ctx.stroke();
  }
  ctx.restore();

  // Live spinning Levi sprite!
  ctx.save();
  ctx.translate(dashX, dashY);
  ctx.rotate(time * 42);
  drawPixelCharacter(ctx, skin, 46, {
    anim: 'double_jump',
    time,
    invincible: false,
    castStyle: 'kamehameha',
  });
  ctx.restore();
}

/** 6. SAITAMA [F]: Liên Hoàn Đấm Thường (Consecutive Normal Punches — 18 Fists Barrage!) */
export function drawSaitamaNormalPunches(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  centerY: number,
  halfH: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  // Manga white-red pressure air-blur filling the entire 20m barrage zone
  const air = ctx.createLinearGradient(startX, centerY, endX, centerY);
  air.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  air.addColorStop(0.55, 'rgba(239, 68, 68, 0.24)');
  air.addColorStop(1, 'rgba(255, 255, 255, 0.52)');
  ctx.fillStyle = air;
  ctx.fillRect(startX, centerY - halfH, len, halfH * 2);

  // High-contrast black & white manga speed lines
  for (let s = 0; s < 12; s++) {
    const sp = (time * 16 + s * 0.13) % 1;
    const sx = startX + sp * Math.max(16, len - 70);
    const sy = centerY + ((s - 5.5) / 5.5) * halfH * 0.92;
    ctx.strokeStyle = s % 2 === 0 ? '#ffffff' : 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = s % 3 === 0 ? 3 : 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(Math.min(endX - 6, sx + 74), sy);
    ctx.stroke();
  }

  // Dense iconic 18 overlapping red-gloved Saitama normal punches!
  const count = 18;
  const lanes = [-0.66, 0.58, -0.22, 0.24, -0.5, 0.44, 0.0, -0.36, 0.64, -0.6, 0.14, -0.1, 0.48, -0.44, 0.32, -0.28, 0.06, -0.54];
  for (let i = 0; i < count; i++) {
    const p = (time * 9.5 + i / count) % 1;
    const r = (18 + (i % 3) * 4.5) * fadeScale;
    const px = startX + r + p * Math.max(16, len - r * 2);
    const py = centerY + lanes[i % lanes.length] * halfH * 0.86;

    // Punch air-blur cone behind glove
    const tail = Math.min(px - startX, 88 * fadeScale);
    const tg = ctx.createLinearGradient(px - tail, py, px, py);
    tg.addColorStop(0, 'rgba(239, 68, 68, 0)');
    tg.addColorStop(0.65, 'rgba(255, 255, 255, 0.62)');
    tg.addColorStop(1, '#fecaca');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(px - tail, py);
    ctx.lineTo(px, py - r * 0.62);
    ctx.lineTo(px, py + r * 0.62);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.globalAlpha *= 0.42 + p * 0.58;
    drawAnimeFist(ctx, px, py, r, '#ef4444', '#b91c1c');
    ctx.restore();
  }
}

/** 7. SUKUNA [F]: Giải & Bát (Cleave & Dismantle — Razor Crimson-White Spatial Slash Grid!) */
export function drawSukunaCleaveDismantle(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  centerY: number,
  halfH: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  // Ominous dark-crimson Malevolent Shrine slicing corridor
  const lane = ctx.createLinearGradient(startX, centerY, endX, centerY);
  lane.addColorStop(0, 'rgba(15, 2, 8, 0.32)');
  lane.addColorStop(0.55, 'rgba(159, 18, 57, 0.32)');
  lane.addColorStop(1, 'rgba(255, 30, 86, 0.46)');
  ctx.fillStyle = lane;
  ctx.fillRect(startX, centerY - halfH, len, halfH * 2);

  // Rapid flickering net of 18 razor-thin crisscrossing Cleave & Dismantle spatial cuts!
  const tick = Math.floor(time * 22);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const u = ((i * 0.618 + tick * 0.13) % 1);
    const sx = startX + 16 + u * Math.max(20, len - 32);
    const sy = centerY + Math.sin(i * 4.7 + tick * 1.9) * halfH * 0.68;
    const ang = (i % 3 === 0 ? 0.72 : i % 3 === 1 ? -0.72 : 0.15) + Math.sin(i + tick) * 0.2;
    const sl = halfH * (0.68 + (i % 3) * 0.22) * fadeScale;
    const dx = Math.cos(ang) * sl;
    const dy = Math.sin(ang) * sl;

    // Dark-crimson bleeding slash aura
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 30, 86, 0.88)' : 'rgba(220, 38, 38, 0.82)';
    ctx.lineWidth = (i % 3 === 0 ? 7.5 : 4.5) * fadeScale;
    ctx.beginPath();
    ctx.moveTo(sx - dx, sy - dy);
    ctx.lineTo(sx + dx, sy + dy);
    ctx.stroke();

    // Pitch-black void cut + blinding razor-white flash edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2 * fadeScale;
    ctx.beginPath();
    ctx.moveTo(sx - dx * 1.05, sy - dy * 1.05);
    ctx.lineTo(sx + dx * 1.05, sy + dy * 1.05);
    ctx.stroke();
  }

  // Crimson Dismantle crescent wave carving the front boundary at endX
  ctx.strokeStyle = '#ff1e56';
  ctx.lineWidth = 7 * fadeScale;
  ctx.beginPath();
  ctx.arc(endX - halfH * 0.4, centerY, halfH * 1.04, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.8 * fadeScale;
  ctx.stroke();
  ctx.restore();
}

/** 8. SUNG JIN-WOO [F]: Song Đao Đoạt Mệnh (Mutilate — Cyan-Violet Twin Shadow Dagger Flurry!) */
export function drawJinwooShadowDaggers(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  centerY: number,
  halfH: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  // Deep Shadow Monarch obsidian-violet corridor
  const lane = ctx.createLinearGradient(startX, centerY, endX, centerY);
  lane.addColorStop(0, 'rgba(9, 5, 24, 0.42)');
  lane.addColorStop(0.55, 'rgba(99, 102, 241, 0.34)');
  lane.addColorStop(1, 'rgba(56, 189, 248, 0.56)');
  ctx.fillStyle = lane;
  ctx.fillRect(startX, centerY - halfH * 0.96, len, halfH * 1.92);

  // Twin intertwined Kasaka (cyan) & Knight Killer (violet) curved dagger arcs slicing forward!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 8; i++) {
    const p = (time * 7.2 + i / 8) % 1;
    const cx = startX + 24 + p * Math.max(16, len - 44);
    const cy = centerY + (i % 2 === 0 ? -1 : 1) * halfH * 0.32;
    const r = halfH * (0.64 + (i % 2) * 0.24) * fadeScale;
    const isCyan = i % 2 === 0;

    ctx.strokeStyle = isCyan ? '#38bdf8' : '#a855f7';
    ctx.lineWidth = 7.5 * fadeScale;
    ctx.beginPath();
    ctx.arc(cx, cy, r, isCyan ? -1.15 : -0.85, isCyan ? 0.85 : 1.15);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6 * fadeScale;
    ctx.beginPath();
    ctx.arc(cx + 3, cy, r, isCyan ? -1.05 : -0.78, isCyan ? 0.78 : 1.05);
    ctx.stroke();
  }

  // Rising dark-violet Monarch shadow flame embers across the corridor
  for (let e = 0; e < 12; e++) {
    const ep = (time * 6 + e / 12) % 1;
    const ex = startX + ep * len;
    const ey = centerY + Math.sin(e * 5.4 + time * 14) * halfH * 0.9;
    ctx.fillStyle = e % 2 === 0 ? '#38bdf8' : '#7c3aed';
    ctx.beginPath();
    ctx.arc(ex, ey, (3.2 + (e % 3) * 1.8) * fadeScale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
//  [Q] COLOSSAL ULTIMATES (60m GIANT SCALE MATCHING HƯ THỨC: TỬ)
// ============================================================================

/** 1. ZENITSU [Q]: Thức Thứ 7 · Hỏa Lôi Thần (Flaming Thunder God Giant Lightning Dragon!) */
export function drawZenitsuThunderDragon(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  launchX: number,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'fade' ? fadeScale : 1));
  if (hp.phase === 'charge') {
    const cr = 26 + chargeT * 82;
    const g = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, cr * 1.8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#fde047');
    g.addColorStop(0.75, '#0284c7');
    g.addColorStop(1, 'rgba(2, 132, 199, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(orbX, orbY, cr * 1.8, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = time * 12 + (i * Math.PI) / 4;
      drawBolt(ctx, orbX, orbY, orbX + Math.cos(a) * cr * 1.7, orbY + Math.sin(a) * cr * 1.7, 6, 16, time + i, '#facc15', 5);
    }
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.6);
  const span = Math.max(40, orbX - startX);

  // Sinuous giant golden-azure lightning dragon body coiling from launchX to orbX!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const segs = 26;
  for (let layer = 0; layer < 3; layer++) {
    ctx.strokeStyle = layer === 0 ? 'rgba(250, 204, 21, 0.55)' : layer === 1 ? '#fde047' : '#ffffff';
    ctx.lineWidth = (layer === 0 ? r * 1.48 : layer === 1 ? r * 0.92 : r * 0.36);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const x = startX + span * t;
      const y = orbY + Math.sin(t * Math.PI * 3.5 - time * 18) * r * 0.42;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Crackling azure & gold lightning arcs sheathing the dragon body
  for (let b = 0; b < 4; b++) {
    const offY = (b - 1.5) * r * 0.55;
    drawBolt(ctx, startX, orbY + offY, orbX, orbY + offY * 0.5, 16, r * 0.25, time * 2 + b * 4, b % 2 === 0 ? '#38bdf8' : '#facc15', 7 * fadeScale);
  }

  // Roaring sculpted Flaming Thunder God Dragon Head right at orbX!
  ctx.translate(orbX, orbY);
  const hr = r * 1.18;
  const hg = ctx.createRadialGradient(0, 0, hr * 0.1, 0, 0, hr * 1.35);
  hg.addColorStop(0, '#ffffff');
  hg.addColorStop(0.45, '#fde047');
  hg.addColorStop(0.8, 'rgba(56, 189, 248, 0.72)');
  hg.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, 0, hr * 1.35, 0, Math.PI * 2);
  ctx.fill();

  // Upper & lower roaring dragon jaws
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(3, r * 0.04);
  ctx.beginPath();
  ctx.moveTo(-hr * 0.7, -hr * 0.65);
  ctx.lineTo(hr * 0.45, -hr * 0.72);
  ctx.lineTo(hr * 1.08, -hr * 0.14);
  ctx.lineTo(hr * 0.35, -hr * 0.08);
  ctx.lineTo(hr * 0.92, hr * 0.36);
  ctx.lineTo(hr * 0.25, hr * 0.68);
  ctx.lineTo(-hr * 0.7, hr * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Blazing electric-cyan dragon eye + golden lightning horns
  ctx.fillStyle = '#00f0ff';
  ctx.beginPath();
  ctx.ellipse(hr * 0.22, -hr * 0.32, hr * 0.18, hr * 0.09, -0.22, 0, Math.PI * 2);
  ctx.fill();
  drawBolt(ctx, -hr * 0.1, -hr * 0.64, -hr * 1.05, -hr * 1.18, 6, 18, time * 2, '#facc15', 8 * fadeScale);
  drawBolt(ctx, -hr * 0.2, hr * 0.56, -hr * 0.95, hr * 1.06, 6, 18, time * 2 + 5, '#38bdf8', 7 * fadeScale);
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** 2. TANJIRO [Q]: Hỏa Thần Thần Lạc · Bích La Chi Thiên (Hinokami Kagura Solar Fire Dragon Wheel!) */
export function drawTanjiroSunHalo(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'charge' ? 0.45 + chargeT * 0.6 : hp.phase === 'fade' ? fadeScale : 1));
  ctx.save();
  ctx.translate(orbX, orbY);

  // Blazing crimson-solar fire halo
  const halo = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.48);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(0.28, '#fef08a');
  halo.addColorStop(0.56, '#f97316');
  halo.addColorStop(0.82, '#dc2626');
  halo.addColorStop(1, 'rgba(153, 27, 27, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Rotating Hinokami Kagura Ring of Fire (12 curved Japanese flame tongues!)
  ctx.save();
  ctx.rotate(time * 9.5);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f97316';
    ctx.beginPath();
    ctx.moveTo(r * 0.62, -r * 0.22);
    ctx.quadraticCurveTo(r * 1.08, -r * 0.32, r * 1.28, r * 0.08);
    ctx.quadraticCurveTo(r * 0.96, r * 0.26, r * 0.62, r * 0.16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(r * 0.68, -r * 0.1);
    ctx.lineTo(r * 1.05, 0);
    ctx.lineTo(r * 0.68, r * 0.1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Inner spinning solar eclipse fire-ring & blazing core cross
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(4, r * 0.065);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = Math.max(3, r * 0.045);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.02, time * 12, time * 12 + Math.PI * 1.4);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.85, r * 0.13, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 0, r * 0.13, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.75 + fadeT * 1.45), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** 3. ZORO [Q]: Diêm Vương · Tam Thiên Thế Giới (King of Hell Colossal Emerald-Black Santoryu Cyclone!) */
export function drawZoroKingOfHell(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  launchX: number,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'charge' ? 0.45 + chargeT * 0.6 : hp.phase === 'fade' ? fadeScale : 1));
  if (hp.phase === 'charge') {
    // 3 green-black Haki flames spiraling inward
    for (let i = 0; i < 3; i++) {
      const a = time * 10 + (i * Math.PI * 2) / 3;
      const d = (1 - chargeT * 0.7) * 105;
      const sx = orbX + Math.cos(a) * d;
      const sy = orbY + Math.sin(a) * d;
      const g = ctx.createRadialGradient(sx, sy, 3, sx, sy, 48);
      g.addColorStop(0, '#dcfce7');
      g.addColorStop(0.5, '#22c55e');
      g.addColorStop(1, 'rgba(5, 46, 22, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 48, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Dark emerald-black King of Hell wake corridor
  const startX = Math.min(launchX, orbX - 40);
  const wg = ctx.createLinearGradient(startX, orbY, orbX + r, orbY);
  wg.addColorStop(0, 'rgba(2, 24, 12, 0)');
  wg.addColorStop(0.55, 'rgba(5, 46, 22, 0.58)');
  wg.addColorStop(1, 'rgba(34, 197, 94, 0.74)');
  ctx.fillStyle = wg;
  ctx.fillRect(startX, orbY - r * 1.15, Math.max(10, orbX - startX), r * 2.3);

  // Looming translucent 3-headed 6-armed ASURA Demon Aura silhouette behind Zoro's slashes!
  ctx.save();
  ctx.translate(orbX - r * 0.42, orbY - r * 0.15);
  ctx.globalAlpha *= 0.45;
  ctx.fillStyle = '#052e16';
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 4;
  // Center + left/right demon heads & horned halo
  for (const hx of [-r * 0.42, 0, r * 0.42]) {
    ctx.beginPath();
    ctx.arc(hx, -r * 0.62 + Math.abs(hx) * 0.25, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Piercing glowing crimson-emerald demon eyes
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(hx - 10, -r * 0.64 + Math.abs(hx) * 0.25, 20, 6);
    ctx.fillStyle = '#052e16';
  }
  // 6 fanning demon arms holding spectral emerald swords!
  for (let a = -2; a <= 2; a++) {
    if (a === 0) continue;
    const ang = a * 0.34;
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.1);
    ctx.lineTo(Math.cos(ang) * r * 1.15, Math.sin(ang) * r * 0.95);
    ctx.stroke();
  }
  ctx.restore();

  // 3 COLOSSAL intersecting emerald-black Haki Demon Slash crescents!
  const tilts = [-0.42, 0, 0.42];
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(orbX + (i === 1 ? r * 0.25 : -r * 0.12), orbY);
    ctx.rotate(tilts[i] + Math.sin(time * 9 + i) * 0.05);
    const bh = r * (i === 1 ? 1.14 : 0.96);

    ctx.fillStyle = i === 2 ? '#a855f7' : '#22c55e';
    ctx.beginPath();
    ctx.moveTo(-bh * 0.85, -bh * 1.18);
    ctx.quadraticCurveTo(bh * 0.62, 0, -bh * 0.85, bh * 1.18);
    ctx.quadraticCurveTo(-bh * 0.2, 0, -bh * 0.85, -bh * 1.18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#031208';
    ctx.beginPath();
    ctx.moveTo(-bh * 0.72, -bh * 1.02);
    ctx.quadraticCurveTo(bh * 0.36, 0, -bh * 0.72, bh * 1.02);
    ctx.quadraticCurveTo(-bh * 0.24, 0, -bh * 0.72, -bh * 1.02);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#dcfce7';
    ctx.lineWidth = Math.max(3, bh * 0.036);
    ctx.beginPath();
    ctx.moveTo(-bh * 0.76, -bh * 1.08);
    ctx.quadraticCurveTo(bh * 0.48, 0, -bh * 0.76, bh * 1.08);
    ctx.stroke();
    ctx.restore();
  }

  // Emerald Conqueror's Haki black-core lightning webs!
  for (let b = 0; b < 6; b++) {
    const a = time * (b % 2 === 0 ? 5 : -4) + (b * Math.PI) / 3;
    drawBolt(
      ctx,
      orbX + Math.cos(a) * r * 0.45,
      orbY + Math.sin(a) * r * 0.45,
      orbX + Math.cos(a + 0.2) * r * 1.55,
      orbY + Math.sin(a + 0.2) * r * 1.55,
      6,
      24,
      time + b * 2.7,
      '#22c55e',
      7.5,
      '#031208',
      3.4
    );
  }

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** 4. SASUKE [Q]: Mũi Tên Indra (Susanoo Colossal Violet-Azure Lightning Arrow!) */
export function drawSasukeIndraArrow(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  launchX: number,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'fade' ? fadeScale : 1));
  if (hp.phase === 'charge') {
    // Glowing violet Susanoo bow arc drawing back!
    ctx.save();
    ctx.translate(orbX, orbY);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(-40, 0, 110 * (0.5 + chargeT * 0.5), -Math.PI * 0.46, Math.PI * 0.46);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();
    drawBolt(ctx, -60, 0, 75, 0, 10, 14, time * 2, '#38bdf8', 7);
    ctx.restore();
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.8);
  const shaft = Math.max(40, orbX - startX);

  // Towering translucent ROYAL-VIOLET SUSANOO ARMORED GIANT looming at launchX drawing its celestial bow!
  ctx.save();
  ctx.translate(startX - 18, orbY - r * 0.48);
  ctx.globalAlpha *= 0.55;
  ctx.fillStyle = 'rgba(76, 29, 149, 0.58)';
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 5;
  // Susanoo horned tengu-samurai helmet & towering shoulders
  ctx.beginPath();
  ctx.moveTo(-r * 0.65, r * 0.95);
  ctx.lineTo(-r * 0.45, -r * 0.35);
  ctx.lineTo(-r * 0.12, -r * 0.85);
  ctx.lineTo(r * 0.22, -r * 0.55);
  ctx.lineTo(r * 0.58, r * 0.25);
  ctx.lineTo(r * 0.42, r * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Glowing yellow Susanoo eyes
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(r * 0.04, -r * 0.58, r * 0.18, r * 0.07);
  // Giant violet energy bow arc
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(r * 0.15, r * 0.25, r * 1.05, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  ctx.restore();

  // Colossal violet-azure Indra's Arrow shaft blasting 60m!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beamG = ctx.createLinearGradient(0, orbY - r * 1.15, 0, orbY + r * 1.15);
  beamG.addColorStop(0, 'rgba(124, 58, 237, 0)');
  beamG.addColorStop(0.24, 'rgba(139, 92, 246, 0.72)');
  beamG.addColorStop(0.5, 'rgba(224, 242, 254, 0.96)');
  beamG.addColorStop(0.76, 'rgba(56, 189, 248, 0.72)');
  beamG.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = beamG;
  ctx.fillRect(startX, orbY - r * 0.85, shaft, r * 1.7);

  // Crisp pure-white lightning arrow core
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(startX, orbY - r * 0.22, shaft, r * 0.44);

  // Colossal arrowhead spearpoint right at orbX!
  ctx.fillStyle = '#c084fc';
  ctx.beginPath();
  ctx.moveTo(orbX + r * 1.18, orbY);
  ctx.lineTo(orbX - r * 0.48, orbY - r * 1.05);
  ctx.lineTo(orbX - r * 0.08, orbY);
  ctx.lineTo(orbX - r * 0.48, orbY + r * 1.05);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(orbX + r * 0.96, orbY);
  ctx.lineTo(orbX - r * 0.24, orbY - r * 0.56);
  ctx.lineTo(orbX - r * 0.02, orbY);
  ctx.lineTo(orbX - r * 0.24, orbY + r * 0.56);
  ctx.closePath();
  ctx.fill();

  // Sky-to-arrow divine lightning strikes raining down along Indra's Arrow!
  for (let b = 0; b < 4; b++) {
    const bx = startX + ((b + 0.5) / 4) * shaft;
    drawBolt(ctx, bx - 30, orbY - r * 2.2, bx, orbY, 10, 22, time * 2.2 + b * 3, '#a855f7', 6.5 * fadeScale, '#e0f2fe', 2.8 * fadeScale);
  }
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** 5. LEVI [Q]: Bão Kiếm Binh Trưởng (Colossal Ackerman Hyper-Speed Steel Blade Storm Dome!) */
export function drawLeviBladeStorm(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'charge' ? 0.4 + chargeT * 0.65 : hp.phase === 'fade' ? fadeScale : 1));
  ctx.save();
  ctx.translate(orbX, orbY);

  // Swirling emerald-silver steel tempest dome
  const dome = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.38);
  dome.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  dome.addColorStop(0.45, 'rgba(52, 211, 153, 0.58)');
  dome.addColorStop(0.82, 'rgba(15, 23, 42, 0.45)');
  dome.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
  ctx.fill();

  // Spinning triple steel turbine rings
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 4; k++) {
    const a0 = time * (k % 2 === 0 ? 22 : -18) + (k * Math.PI) / 2;
    ctx.strokeStyle = k % 2 === 0 ? '#ffffff' : '#34d399';
    ctx.lineWidth = Math.max(3, r * (0.06 - k * 0.01));
    ctx.beginPath();
    ctx.arc(0, 0, r * (1.12 - k * 0.18), a0, a0 + Math.PI * 1.45);
    ctx.stroke();
  }

  // 14 hyper-speed Ackerman lattice sword slashes slicing straight through the dome!
  const tick = Math.floor(time * 24);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7 + tick * 0.35;
    const off = Math.sin(i * 3.1 + tick) * r * 0.45;
    const cx = -Math.sin(a) * off;
    const cy = Math.cos(a) * off;
    const dx = Math.cos(a) * r * 1.22;
    const dy = Math.sin(a) * r * 1.22;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.82)' : 'rgba(226, 232, 240, 0.88)';
    ctx.lineWidth = Math.max(2.5, r * 0.036);
    ctx.beginPath();
    ctx.moveTo(cx - dx, cy - dy);
    ctx.lineTo(cx + dx, cy + dy);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = (1 - fadeT) * 11 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** 6. SAITAMA [Q]: Cú Đấm Nghiêm Túc (Serious Punch — Iconic Black & White Manga Sky-Splitting Pressure Wave!) */
export function drawSaitamaSeriousPunch(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  launchX: number,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'fade' ? fadeScale : 1));
  if (hp.phase === 'charge') {
    // Dramatic black-and-white manga focus lines pulling into Saitama's serious red fist!
    ctx.save();
    ctx.translate(orbX, orbY);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16 + time * 1.5;
      ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#09090b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 165, Math.sin(a) * 165);
      ctx.lineTo(Math.cos(a) * (48 + (1 - chargeT) * 65), Math.sin(a) * (48 + (1 - chargeT) * 65));
      ctx.stroke();
    }
    drawAnimeFist(ctx, 0, 0, 32 + chargeT * 42, '#ef4444', '#b91c1c');
    ctx.restore();
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.6);
  const span = Math.max(40, orbX - startX);

  // Iconic manga high-contrast black-white-crimson sky-splitting shock canyon!
  const canyon = ctx.createLinearGradient(0, orbY - r * 1.3, 0, orbY + r * 1.3);
  canyon.addColorStop(0, 'rgba(9, 9, 11, 0)');
  canyon.addColorStop(0.18, 'rgba(9, 9, 11, 0.82)');
  canyon.addColorStop(0.36, 'rgba(239, 68, 68, 0.88)');
  canyon.addColorStop(0.5, '#ffffff');
  canyon.addColorStop(0.64, 'rgba(239, 68, 68, 0.88)');
  canyon.addColorStop(0.82, 'rgba(9, 9, 11, 0.82)');
  canyon.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = canyon;
  ctx.beginPath();
  ctx.moveTo(startX, orbY - r * 0.72);
  ctx.lineTo(orbX, orbY - r * 1.28);
  ctx.arc(orbX, orbY, r * 1.28, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.lineTo(startX, orbY + r * 0.72);
  ctx.closePath();
  ctx.fill();

  // Iconic One Punch Man SKY-SPLITTING PARTED CLOUD WALLS pushed violently above & below the Serious Punch!
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 3.5;
  for (const dir of [-1, 1]) {
    for (let c = 0; c < 6; c++) {
      const cx = startX + ((c + 0.5) / 6) * span;
      const cy = orbY + dir * (r * (1.28 + (c % 2) * 0.14));
      const cr = r * (0.28 + (c % 3) * 0.08);
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Sharp jagged manga speed-lines ripping horizontally across the shockwave
  for (let i = 0; i < 14; i++) {
    const offY = ((i - 6.5) / 6.5) * r * 1.15;
    ctx.strokeStyle = i % 3 === 0 ? '#09090b' : '#ffffff';
    ctx.lineWidth = i % 3 === 0 ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(startX + (i % 3) * 35, orbY + offY * 0.68);
    ctx.lineTo(orbX + r * 0.9, orbY + offY);
    ctx.stroke();
  }

  // Stacked white-black sonic pressure cones exploding off the Serious Fist!
  for (let k = 0; k < 5; k++) {
    const kp = (time * 5.8 + k / 5) % 1;
    const rx = orbX - kp * span * 0.82;
    ctx.strokeStyle = k % 2 === 0 ? '#ffffff' : '#09090b';
    ctx.lineWidth = Math.max(3, (8 - kp * 4) * fadeScale);
    ctx.beginPath();
    ctx.ellipse(rx, orbY, r * 0.16, r * (1.05 + kp * 0.35), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Colossal Serious Red Glove silhouette punching forward at orbX!
  drawAnimeFist(ctx, orbX - r * 0.12, orbY, r * 0.86, '#ef4444', '#991b1b', '#09090b');

  // Blinding front white-crimson shock arc
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(5, r * 0.075);
  ctx.beginPath();
  ctx.arc(orbX + r * 0.15, orbY, r * 1.12, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = (1 - fadeT) * 14 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.85 + fadeT * 1.5), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** 7. SUKUNA [Q]: Phục Ma · Khai Fuga (Furnace Mythic Flame Arrow + Cataclysmic Fire Pillar & Slashes!) */
export function drawSukunaFugaArrow(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  launchX: number,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'fade' ? fadeScale : 1));
  if (hp.phase === 'charge') {
    // Sukuna drawing the flaming Furnace bow between his hands!
    ctx.save();
    ctx.translate(orbX, orbY);
    const fg = ctx.createRadialGradient(0, 0, 4, 0, 0, 95);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.4, '#fef08a');
    fg.addColorStop(0.75, '#f97316');
    fg.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(0, 0, 95 * (0.5 + chargeT * 0.6), 0, Math.PI * 2);
    ctx.fill();
    // Blazing fire arrow shaft forming
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-80 * chargeT, 0);
    ctx.lineTo(80 * chargeT, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.6);
  const span = Math.max(40, orbX - startX);

  // Towering ominous Malevolent Shrine (Phục Ma Ngự Trù Tử) silhouette rising behind the Furnace fire pillar!
  ctx.save();
  ctx.translate(orbX - r * 0.3, 4);
  ctx.fillStyle = 'rgba(15, 2, 8, 0.72)';
  ctx.strokeStyle = '#ff1e56';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-r * 1.45, -r * 1.65);
  ctx.quadraticCurveTo(0, -r * 2.15, r * 1.45, -r * 1.65);
  ctx.lineTo(r * 1.15, -r * 1.35);
  ctx.lineTo(-r * 1.15, -r * 1.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-r * 0.82, -r * 1.35, r * 0.2, r * 1.35);
  ctx.fillRect(r * 0.62, -r * 1.35, r * 0.2, r * 1.35);
  ctx.restore();

  // Towering vertical thermobaric Furnace fire-pillar erupting around the arrow head!
  const pillar = ctx.createLinearGradient(orbX - r * 1.15, orbY, orbX + r * 1.15, orbY);
  pillar.addColorStop(0, 'rgba(153, 27, 27, 0)');
  pillar.addColorStop(0.25, 'rgba(220, 38, 38, 0.72)');
  pillar.addColorStop(0.5, 'rgba(254, 240, 138, 0.94)');
  pillar.addColorStop(0.75, 'rgba(220, 38, 38, 0.72)');
  pillar.addColorStop(1, 'rgba(153, 27, 27, 0)');
  ctx.fillStyle = pillar;
  ctx.fillRect(orbX - r * 1.15, orbY - r * 2.2, r * 2.3, r * 4.4);

  // Blazing horizontal Fuga flame-arrow shaft from launchX to orbX!
  const shaftG = ctx.createLinearGradient(0, orbY - r, 0, orbY + r);
  shaftG.addColorStop(0, 'rgba(153, 27, 27, 0)');
  shaftG.addColorStop(0.24, 'rgba(239, 68, 68, 0.85)');
  shaftG.addColorStop(0.5, '#fef08a');
  shaftG.addColorStop(0.76, 'rgba(239, 68, 68, 0.85)');
  shaftG.addColorStop(1, 'rgba(153, 27, 27, 0)');
  ctx.fillStyle = shaftG;
  ctx.fillRect(startX, orbY - r * 0.92, span, r * 1.84);

  // Incandescent white-gold mythic arrow spearhead!
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(orbX + r * 1.24, orbY);
  ctx.lineTo(orbX - r * 0.36, orbY - r * 0.96);
  ctx.lineTo(orbX - r * 0.04, orbY);
  ctx.lineTo(orbX - r * 0.36, orbY + r * 0.96);
  ctx.closePath();
  ctx.fill();

  // Malevolent Shrine crimson-black Cleave slashes ripping through the firestorm!
  const tick = Math.floor(time * 22);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + tick * 0.2;
    const sx = orbX + Math.cos(a) * r * 0.4;
    const sy = orbY + Math.sin(a) * r * 0.4;
    ctx.strokeStyle = i % 2 === 0 ? '#09090b' : '#ff1e56';
    ctx.lineWidth = 6 * fadeScale;
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(a) * r * 1.1, sy - Math.sin(a) * r * 1.1);
    ctx.lineTo(sx + Math.cos(a) * r * 1.1, sy + Math.sin(a) * r * 1.1);
    ctx.stroke();
  }

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = (1 - fadeT) * 14 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.85 + fadeT * 1.5), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** 8. SUNG JIN-WOO [Q]: Trỗi Dậy · Arise (Shadow Monarch Portal + Charging Shadow Army & Igris!) */
export function drawJinwooShadowArise(
  ctx: CanvasRenderingContext2D,
  hp: HollowPurpleState,
  launchX: number,
  orbX: number,
  orbY: number,
  radius: number,
  chargeT: number,
  fadeT: number,
  fadeScale: number,
  alpha: number,
  time: number
): void {
  ctx.globalAlpha = alpha;
  const r = Math.max(28, radius * (hp.phase === 'fade' ? fadeScale : 1));
  if (hp.phase === 'charge') {
    // Shadow Monarch dark-violet ground portal opening with rising amethyst flames!
    const pw = 45 + chargeT * 130;
    const pg = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, pw);
    pg.addColorStop(0, '#090517');
    pg.addColorStop(0.55, 'rgba(124, 58, 237, 0.85)');
    pg.addColorStop(0.82, 'rgba(56, 189, 248, 0.65)');
    pg.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(orbX, orbY, pw, 0, Math.PI * 2);
    ctx.fill();
    // Piercing glowing cyan Monarch eyes emerging from the shadow!
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(orbX - 24, orbY - 8, 16, 6);
    ctx.fillRect(orbX + 8, orbY - 8, 16, 6);
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.6);
  const span = Math.max(40, orbX - startX);

  // Dark obsidian-violet Shadow Army surge blanket + cracked Shadow Monarch ground portal across [startX, orbX]!
  const surge = ctx.createLinearGradient(startX, orbY, orbX + r, orbY);
  surge.addColorStop(0, 'rgba(9, 5, 24, 0)');
  surge.addColorStop(0.45, 'rgba(30, 27, 75, 0.72)');
  surge.addColorStop(0.82, 'rgba(124, 58, 237, 0.78)');
  surge.addColorStop(1, 'rgba(56, 189, 248, 0.55)');
  ctx.fillStyle = surge;
  ctx.fillRect(startX, orbY - r * 1.15, span + r * 0.5, r * 2.3);

  // Cracked ground Shadow Portal + grasping obsidian shadow hands erupting along the 60m track!
  ctx.fillStyle = 'rgba(9, 5, 24, 0.92)';
  ctx.fillRect(startX, -14, span + r * 0.6, 18);
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX, -14);
  ctx.lineTo(startX + span + r * 0.6, -14);
  ctx.stroke();

  for (let h = 0; h < 6; h++) {
    const hx = startX + ((h + 0.5) / 6) * span;
    const hh = r * (0.48 + (h % 2) * 0.24) + Math.sin(time * 12 + h) * 14;
    ctx.fillStyle = '#090517';
    ctx.strokeStyle = h % 2 === 0 ? '#7c3aed' : '#38bdf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hx - 14, 0);
    ctx.lineTo(hx - 8, -hh);
    ctx.lineTo(hx, -hh - 18);
    ctx.lineTo(hx + 10, -hh);
    ctx.lineTo(hx + 16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Billowing dark-violet shadow aura sphere at vanguard
  ctx.save();
  ctx.translate(orbX, orbY);
  const aura = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.42);
  aura.addColorStop(0, '#090517');
  aura.addColorStop(0.55, 'rgba(109, 40, 217, 0.85)');
  aura.addColorStop(0.84, 'rgba(56, 189, 248, 0.55)');
  aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2);
  ctx.fill();

  // Vanguard Shadow Knight IGRIS silhouette charging forward (black armor, crimson plume, glowing cyan eyes & greatsword!)
  const kr = r * 0.92;
  // Flowing crimson-violet Igris helmet plume
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.moveTo(-kr * 0.08, -kr * 0.68);
  ctx.quadraticCurveTo(-kr * 0.85, -kr * 1.05 + Math.sin(time * 18) * 18, -kr * 1.35, -kr * 0.42);
  ctx.quadraticCurveTo(-kr * 0.75, -kr * 0.45, -kr * 0.15, -kr * 0.35);
  ctx.closePath();
  ctx.fill();

  // Dark obsidian Igris knight body & horned helmet
  ctx.fillStyle = '#090517';
  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = Math.max(3, r * 0.032);
  ctx.beginPath();
  ctx.moveTo(-kr * 0.55, kr * 0.82);
  ctx.lineTo(-kr * 0.35, -kr * 0.32);
  ctx.lineTo(0, -kr * 0.72);
  ctx.lineTo(kr * 0.38, -kr * 0.42);
  ctx.lineTo(kr * 0.52, kr * 0.12);
  ctx.lineTo(kr * 0.35, kr * 0.82);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Piercing glowing cyan-white Shadow Knight visor eyes!
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(kr * 0.2, -kr * 0.38, kr * 0.15, kr * 0.06, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping glowing cyan-violet Shadow Greatsword crescent ahead of Igris!
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = Math.max(5, r * 0.075);
  ctx.beginPath();
  ctx.arc(kr * 0.18, 0, kr * 1.08, -Math.PI * 0.46, Math.PI * 0.46);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.5, r * 0.032);
  ctx.stroke();

  // 4 flanking shadow soldier silhouettes with glowing violet-cyan eyes charging behind Igris!
  for (let s = 0; s < 4; s++) {
    const sx = -r * (0.55 + s * 0.32);
    const sy = (s % 2 === 0 ? -1 : 1) * r * (0.45 + (s % 2) * 0.2);
    const sr = r * 0.34;
    ctx.fillStyle = '#090517';
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s % 2 === 0 ? '#38bdf8' : '#c084fc';
    ctx.fillRect(sx + sr * 0.1, sy - sr * 0.2, sr * 0.45, sr * 0.16);
  }
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}
