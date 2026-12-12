/**
 * Newly separated & choreographed [F] & [Q] signature VFX so NO classic hero shares
 * generic templates with another hero:
 *  - Hiệp Sĩ Hoàng Kim: [F] Thánh Thương Xung Kích (holy_lances) / [Q] Thánh Kiếm Excalibur bổ từ trời (excalibur_sky_cleave)
 *  - Đặc Vụ Pha Lê:     [Q] Pháo Ion Vệ Tinh bắn dọc từ vũ trụ (orbital_ion_strike)
 *  - Võ Sĩ Phố:         [Q] Siêu Quyền Shoryuken Rồng Lửa xoắn lên trời (shoryuken_dragon)
 *  - Thợ Mỏ Kim Cương:  [Q] Địa Chấn Kim Cương — 8 trụ tinh thể trồi từ mặt đất (diamond_quake)
 *  - Ninja Bóng Đêm:    [Q] Đại Phong Ma Kiếm tách 4 phi tiêu quỹ đạo số 8 (shadow_shuriken)
 */

import type { HollowPurpleState } from './types';

/** HIỆP SĨ HOÀNG KIM [F]: 3 Ngọn Thánh Thương Ánh Sáng lao thành đội hình mũi tên! */
export function drawHolyLances(
  ctx: CanvasRenderingContext2D,
  startX: number,
  endX: number,
  centerY: number,
  halfH: number,
  len: number,
  time: number,
  fadeScale: number
): void {
  // Golden sanctuary light corridor
  const lane = ctx.createLinearGradient(startX, centerY, endX, centerY);
  lane.addColorStop(0, 'rgba(250, 204, 21, 0.14)');
  lane.addColorStop(0.65, 'rgba(254, 240, 138, 0.36)');
  lane.addColorStop(1, 'rgba(255, 255, 255, 0.72)');
  ctx.fillStyle = lane;
  ctx.fillRect(startX, centerY - halfH * 0.9, len, halfH * 1.8);

  // Sacred golden magic launch circle rotating vertically at startX
  ctx.save();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 3 * fadeScale;
  ctx.beginPath();
  ctx.ellipse(startX + 10, centerY, 12, halfH * 0.92, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3 staggered Holy Light Spears in arrowhead formation (top, lead center, bottom)
  const spears = [
    { dy: -0.58, lag: 0.16, scale: 0.84 },
    { dy: 0, lag: 0, scale: 1.08 },
    { dy: 0.58, lag: 0.16, scale: 0.84 },
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < spears.length; i++) {
    const sp = spears[i];
    const sy = centerY + sp.dy * halfH;
    const tipX = endX - sp.lag * len * 0.45;
    const tailX = Math.max(startX, tipX - len * 0.82);
    const w = 13 * sp.scale * fadeScale;

    // Radiant golden spear shaft
    const sg = ctx.createLinearGradient(tailX, sy, tipX, sy);
    sg.addColorStop(0, 'rgba(202, 138, 4, 0)');
    sg.addColorStop(0.35, '#facc15');
    sg.addColorStop(0.85, '#fef9c3');
    sg.addColorStop(1, '#ffffff');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(tailX, sy);
    ctx.lineTo(tipX - w * 3.4, sy - w * 0.52);
    ctx.lineTo(tipX - w * 2.2, sy - w * 1.35); // crossguard wing
    ctx.lineTo(tipX, sy);
    ctx.lineTo(tipX - w * 2.2, sy + w * 1.35);
    ctx.lineTo(tipX - w * 3.4, sy + w * 0.52);
    ctx.closePath();
    ctx.fill();

    // Pure white inner spear spine
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, w * 0.36);
    ctx.beginPath();
    ctx.moveTo(tailX + 24, sy);
    ctx.lineTo(tipX - 2, sy);
    ctx.stroke();

    // Halo ring encircling each spearhead
    const rp = (time * 6 + i * 0.33) % 1;
    const rx = tipX - w * 2.6 - rp * 80;
    if (rx > startX) {
      ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - rp * 0.7).toFixed(2)})`;
      ctx.lineWidth = 2.4 * fadeScale;
      ctx.beginPath();
      ctx.ellipse(rx, sy, 6, w * 1.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** HIỆP SĨ HOÀNG KIM [Q]: Thánh Kiếm Excalibur khổng lồ giáng dọc từ đỉnh trời bổ xuống mặt đất! */
export function drawExcaliburSkyCleave(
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
    // Golden pillar of heaven opening directly overhead!
    const w = 24 + chargeT * 90;
    const hg = ctx.createLinearGradient(orbX - w, 0, orbX + w, 0);
    hg.addColorStop(0, 'rgba(250, 204, 21, 0)');
    hg.addColorStop(0.5, 'rgba(254, 249, 195, 0.92)');
    hg.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(orbX - w, orbY - 420, w * 2, 460);
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.5);
  const span = Math.max(40, orbX - startX);

  // Golden scorched holy ground fissure wave racing forward across 60m!
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gWave = ctx.createLinearGradient(0, orbY - r * 1.1, 0, 12);
  gWave.addColorStop(0, 'rgba(250, 204, 21, 0)');
  gWave.addColorStop(0.55, 'rgba(250, 204, 21, 0.55)');
  gWave.addColorStop(0.88, 'rgba(254, 249, 195, 0.92)');
  gWave.addColorStop(1, '#ffffff');
  ctx.fillStyle = gWave;
  ctx.fillRect(startX, orbY - r * 0.9, span + r * 0.6, Math.max(40, r * 1.9));

  // COLOSSAL GOLDEN EXCALIBUR GREATSWORD descending from the sky & sweeping forward!
  ctx.save();
  ctx.translate(orbX, orbY);
  const swingTilt = 0.24 + Math.sin(time * 12) * 0.04;
  ctx.rotate(swingTilt);
  const bladeH = r * 2.4;
  const bladeW = r * 0.36;

  // Blazing solar aura around the greatsword blade
  const swG = ctx.createLinearGradient(-bladeW * 2, 0, bladeW * 2, 0);
  swG.addColorStop(0, 'rgba(250, 204, 21, 0)');
  swG.addColorStop(0.32, 'rgba(250, 204, 21, 0.78)');
  swG.addColorStop(0.5, '#ffffff');
  swG.addColorStop(0.68, 'rgba(250, 204, 21, 0.78)');
  swG.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = swG;
  ctx.fillRect(-bladeW * 2, -bladeH, bladeW * 4, bladeH * 1.55);

  // Sculpted Excalibur blade
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.92); // tip plunging into ground
  ctx.lineTo(bladeW, r * 0.35);
  ctx.lineTo(bladeW * 0.85, -bladeH * 0.65);
  ctx.lineTo(-bladeW * 0.85, -bladeH * 0.65);
  ctx.lineTo(-bladeW, r * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ornate golden crossguard high in the sky
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-bladeW * 2.4, -bladeH * 0.72, bladeW * 4.8, bladeW * 0.55);
  ctx.fillStyle = '#00f0ff';
  ctx.beginPath();
  ctx.arc(0, -bladeH * 0.65, bladeW * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Radiant rising holy light-fountains erupting along the cleaved floor!
  for (let i = 0; i < 6; i++) {
    const px = startX + ((i + 0.5) / 6) * span;
    const ph = r * (0.8 + Math.sin(time * 14 + i * 2) * 0.35);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.62)' : 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(px - 10, -ph, 20, ph + 4);
  }
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** ĐẶC VỤ PHA LÊ [Q]: Pháo Ion Vệ Tinh — khóa vòng ngắm mặt đất & bắn chùm laser dọc từ vệ tinh vũ trụ! */
export function drawOrbitalIonStrike(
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
    // Rotating sci-fi orbital target reticle locking onto the track ahead!
    ctx.save();
    ctx.translate(orbX, 0);
    const rr = 140 * (1.2 - chargeT * 0.45);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -4, rr, rr * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -440);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.5);
  const span = Math.max(30, orbX - startX);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Scorched glowing cyan ion trench left behind on the floor as the satellite beam sweeps forward
  ctx.fillStyle = 'rgba(0, 240, 255, 0.36)';
  ctx.fillRect(startX, -22, span + r * 0.5, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(startX, -5, span + r * 0.5, 6);

  // TOWERING VERTICAL ORBITAL SATELLITE ION LASER COLUMN firing straight down from space!
  const colW = r * 1.05;
  const colG = ctx.createLinearGradient(orbX - colW, 0, orbX + colW, 0);
  colG.addColorStop(0, 'rgba(0, 240, 255, 0)');
  colG.addColorStop(0.22, 'rgba(2, 132, 199, 0.72)');
  colG.addColorStop(0.42, 'rgba(0, 240, 255, 0.92)');
  colG.addColorStop(0.5, '#ffffff');
  colG.addColorStop(0.58, 'rgba(0, 240, 255, 0.92)');
  colG.addColorStop(0.78, 'rgba(2, 132, 199, 0.72)');
  colG.addColorStop(1, 'rgba(0, 240, 255, 0)');
  ctx.fillStyle = colG;
  ctx.fillRect(orbX - colW, orbY - r * 2.8, colW * 2, r * 4.2);

  // Horizontal holographic containment rings sliding DOWN the orbital laser column!
  for (let k = 0; k < 5; k++) {
    const kp = (time * 4.6 + k / 5) % 1;
    const ky = orbY - r * 2.2 + kp * r * 3.1;
    ctx.strokeStyle = k % 2 === 0 ? '#ffffff' : '#00f0ff';
    ctx.lineWidth = 3.5 * fadeScale;
    ctx.beginPath();
    ctx.ellipse(orbX, ky, colW * (0.95 + kp * 0.25), 18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Blinding ground impact hemisphere dome where the orbital beam scorches the floor
  const impG = ctx.createRadialGradient(orbX, -4, 10, orbX, -4, r * 1.38);
  impG.addColorStop(0, '#ffffff');
  impG.addColorStop(0.45, 'rgba(0, 240, 255, 0.82)');
  impG.addColorStop(1, 'rgba(2, 132, 199, 0)');
  ctx.fillStyle = impG;
  ctx.beginPath();
  ctx.arc(orbX, -4, r * 1.38, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.75 + fadeT * 1.35), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** VÕ SĨ PHỐ [Q]: Siêu Quyền Shoryuken Rồng Lửa — lốc xoáy lửa rực rỡ vút chéo lên trời (khác hẳn Luffy)! */
export function drawShoryukenDragon(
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
  ctx.globalCompositeOperation = 'lighter';

  // Rising diagonal arcade Shoryuken Flame Dragon vortex cone!
  const vg = ctx.createLinearGradient(0, r * 1.15, 0, -r * 1.45);
  vg.addColorStop(0, 'rgba(220, 38, 38, 0.92)');
  vg.addColorStop(0.45, 'rgba(249, 115, 22, 0.88)');
  vg.addColorStop(0.8, 'rgba(254, 240, 138, 0.94)');
  vg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, r * 1.05);
  ctx.lineTo(-r * 1.15, -r * 1.35);
  ctx.lineTo(r * 1.15, -r * 1.35);
  ctx.lineTo(r * 0.55, r * 1.05);
  ctx.closePath();
  ctx.fill();

  // Twin rising flame-helix tornado ribbons spiraling UPWARD around the uppercut!
  for (let s = 0; s < 2; s++) {
    ctx.strokeStyle = s === 0 ? '#fef08a' : '#ef4444';
    ctx.lineWidth = Math.max(5, r * 0.08);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const y = r * 1.05 - t * r * 2.35;
      const w = r * (0.45 + t * 0.68);
      const x = Math.sin(t * Math.PI * 5 - time * 28 + s * Math.PI) * w;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Blazing upward red-gloved uppercut silhouette at the crown of the vortex!
  ctx.fillStyle = '#ef4444';
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -r * 0.38, r * 0.48, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Arcade comic starburst flares bursting off the Shoryuken flame column!
  for (let k = 0; k < 5; k++) {
    const a = time * 8 + (k * Math.PI * 2) / 5;
    const sx = Math.cos(a) * r * 0.92;
    const sy = Math.sin(a) * r * 0.92;
    const sr = r * 0.22;
    ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#fef08a';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const pa = (p * Math.PI) / 5 + time * 6;
      const rad = p % 2 === 0 ? sr : sr * 0.36;
      if (p === 0) ctx.moveTo(sx + Math.cos(pa) * rad, sy + Math.sin(pa) * rad);
      else ctx.lineTo(sx + Math.cos(pa) * rad, sy + Math.sin(pa) * rad);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = (1 - fadeT) * 12 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** THỢ MỎ KIM CƯƠNG [Q]: Địa Chấn Kim Cương — 8 trụ tinh thể kim cương khổng lồ trồi nối tiếp từ mặt đất! */
export function drawDiamondQuakeEruption(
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
    // Glowing cyan fissures cracking the ground right beneath Steve's pickaxe!
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(orbX, -2);
      ctx.lineTo(orbX + i * 38 * chargeT, -28 * chargeT);
      ctx.stroke();
    }
    return;
  }

  const startX = Math.min(launchX, orbX - r * 0.6);
  const span = Math.max(60, orbX - startX + r * 0.8);
  const spireCount = 8;

  // Cascading wave of 8 towering faceted Minecraft-styled Diamond Crystal Spires erupting from the floor!
  for (let i = 0; i < spireCount; i++) {
    const u = (i + 0.5) / spireCount;
    const sx = startX + u * span;
    const prox = 1 - Math.min(1, Math.abs(sx - orbX) / Math.max(120, r * 2.1));
    const h = r * (0.72 + prox * 1.38) * (0.88 + Math.sin(time * 12 + i * 1.4) * 0.12);
    const w = Math.max(18, r * (0.22 + prox * 0.14));
    const lean = (i % 2 === 0 ? 0.14 : -0.1) * h;

    // Outer cyan glow halo
    ctx.fillStyle = 'rgba(34, 211, 238, 0.34)';
    ctx.beginPath();
    ctx.moveTo(sx - w * 1.35, 4);
    ctx.lineTo(sx + lean, -h * 1.08);
    ctx.lineTo(sx + w * 1.35, 4);
    ctx.closePath();
    ctx.fill();

    // Faceted left & right diamond spire faces
    ctx.fillStyle = '#0891b2';
    ctx.beginPath();
    ctx.moveTo(sx - w, 4);
    ctx.lineTo(sx + lean, -h);
    ctx.lineTo(sx + lean * 0.2, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(sx + lean * 0.2, 4);
    ctx.lineTo(sx + lean, -h);
    ctx.lineTo(sx + w, 4);
    ctx.closePath();
    ctx.fill();

    // Bright specular crystal ridge & pixel glints
    ctx.strokeStyle = '#ecfeff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - w, 4);
    ctx.lineTo(sx + lean, -h);
    ctx.lineTo(sx + w, 4);
    ctx.stroke();

    // Floating pixel diamond voxel cubes tossed upward by the quake!
    const vp = (time * 3.5 + i * 0.19) % 1;
    const vy = -h * (0.4 + vp * 0.9);
    ctx.fillStyle = i % 2 === 0 ? '#a5f3fc' : '#ffffff';
    ctx.fillRect(sx + lean * 0.5 - 6, vy, 12, 12);
  }

  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = (1 - fadeT) * 10 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.75 + fadeT * 1.35), 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** NINJA BÓNG ĐÊM [Q]: Đại Phong Ma Kiếm tách 4 phi tiêu khổng lồ xoay quỹ đạo số 8 (tách hẳn khỏi Naruto)! */
export function drawShadowFumaSwarm(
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

  // Swirling dark-violet ninja smoke veil
  const smoke = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.42);
  smoke.addColorStop(0, 'rgba(30, 27, 75, 0.85)');
  smoke.addColorStop(0.55, 'rgba(126, 34, 206, 0.55)');
  smoke.addColorStop(1, 'rgba(88, 28, 135, 0)');
  ctx.fillStyle = smoke;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.42, 0, Math.PI * 2);
  ctx.fill();

  // Luminous neon-fuchsia Figure-8 Infinity Orbit Path tracing the 4 shadow shurikens!
  ctx.strokeStyle = 'rgba(232, 121, 249, 0.72)';
  ctx.lineWidth = Math.max(3, r * 0.035);
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const lx = Math.cos(a) * r * 1.05;
    const ly = Math.sin(a * 2) * r * 0.68;
    if (i === 0) ctx.moveTo(lx, ly);
    else ctx.lineTo(lx, ly);
  }
  ctx.closePath();
  ctx.stroke();

  // 4 Giant Phantom Fuma Shurikens racing along the figure-8 web!
  for (let s = 0; s < 4; s++) {
    const a = time * 5.2 + (s * Math.PI) / 2;
    const sx = Math.cos(a) * r * 1.02;
    const sy = Math.sin(a * 2) * r * 0.66;
    const sr = r * 0.48;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 26 + s);
    ctx.fillStyle = '#0f0a24';
    ctx.strokeStyle = s % 2 === 0 ? '#e879f9' : '#c084fc';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const ba = (k * Math.PI) / 2;
      ctx.lineTo(Math.cos(ba) * sr * 1.22, Math.sin(ba) * sr * 1.22);
      ctx.lineTo(Math.cos(ba + 0.52) * sr * 0.34, Math.sin(ba + 0.52) * sr * 0.34);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, sr * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  if (hp.phase === 'fade') {
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = (1 - fadeT) * 11 + 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius * (0.8 + fadeT * 1.4), 0, Math.PI * 2);
    ctx.stroke();
  }
}
