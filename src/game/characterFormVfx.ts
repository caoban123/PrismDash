/**
 * Bespoke [B] Transformation Entity Overlays & Full-Screen Domain/Cinema Backdrops
 * so EVERY unlockable character has an unmistakable visual identity during [B] & [Q]!
 */

import type { CubeSkin, SimulationState } from './types';

function drawMiniLightning(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  amp: number,
  seed: number
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const tick = Math.floor(seed * 24);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    const jit = Math.sin(i * 17.3 + tick * 7.1) * amp * Math.sin(t * Math.PI);
    ctx.lineTo(x0 + dx * t + nx * jit, y0 + dy * t + ny * jit);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/**
 * Draws the character-unique [B] 10-second transformation entity right around the player
 * in world-camera space (`sx` = screen-x of player center, `syCenter` = negative world y center).
 */
export function drawCharacterFormOverlay(
  ctx: CanvasRenderingContext2D,
  skin: CubeSkin,
  sx: number,
  syCenter: number,
  playerY: number,
  playerSize: number,
  time: number,
  beatPulse: number,
  invincibleTimer: number
): void {
  const isWarn = invincibleTimer < 2.5;
  const ringAlpha = isWarn && Math.floor(time * 16) % 2 === 0 ? 0.35 : 0.92;
  const r = playerSize * 0.98 + beatPulse * 4.5;

  ctx.save();
  ctx.globalAlpha = ringAlpha;

  switch (skin.variant) {
    case 'sasuke': {
      // SUSANOO RIBCAGE: Translucent glowing royal-violet skeletal ribcage arching around Sasuke!
      ctx.save();
      ctx.translate(sx, syCenter + 4);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(124, 58, 237, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.18, r * 1.28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glowing violet Susanoo curved ribs (3 pairs embracing the character)
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 4.2;
      for (let i = -1; i <= 1; i++) {
        const ry = i * r * 0.34;
        const rw = r * (1.06 - Math.abs(i) * 0.12);
        ctx.beginPath();
        ctx.ellipse(0, ry, rw, r * 0.22, 0, -Math.PI * 0.15, Math.PI * 1.15);
        ctx.stroke();
      }
      // Spine aura column behind Sasuke
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, -r * 0.85);
      ctx.quadraticCurveTo(-r * 1.05, 0, -r * 0.72, r * 0.85);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'luffy': {
      // GEAR 5 NIKA: Celestial billowing white cloud scarf (Hagoromo) + bouncy rubber ground wave!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      // Floating circular cloud puffs forming the iconic Nika cloud sash arching over shoulders
      for (let i = 0; i < 7; i++) {
        const t = (i / 6) * Math.PI;
        const cx = -Math.cos(t) * r * 0.96 - r * 0.15;
        const cy = -Math.sin(t) * r * 0.92 + Math.sin(time * 9 + i) * 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 8.5 + (i % 2) * 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Rubberized undulating ground wave rippling beneath Luffy's feet!
      if (playerY < 70) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let i = -5; i <= 5; i++) {
          const gx = sx + i * 16;
          const gy = -2 - Math.sin(i * 0.9 - time * 18) * 7 * (1 - Math.abs(i) / 6);
          if (i === -5) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'gojo': {
      // LIMITLESS INFINITY: Crystal cyan-violet barrier + glowing Six Eyes Infinity lemniscate!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, time * 5, time * 5 + Math.PI * 1.6);
      ctx.stroke();

      // Luminous ∞ symbol floating behind Gojo
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const denom = 1 + Math.sin(a) * Math.sin(a);
        const ix = (Math.cos(a) * r * 0.86) / denom;
        const iy = (Math.sin(a) * Math.cos(a) * r * 0.86) / denom - r * 0.82;
        if (i === 0) ctx.moveTo(ix, iy);
        else ctx.lineTo(ix, iy);
      }
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'sukuna': {
      // MALEVOLENT SHRINE AURA: Translucent crimson torii silhouette + auto-flickering Cleave slashes!
      ctx.save();
      ctx.translate(sx - 18, syCenter - 6);
      ctx.fillStyle = 'rgba(159, 18, 57, 0.34)';
      ctx.strokeStyle = '#ff1e56';
      ctx.lineWidth = 2.2;
      // Stylized curved Shrine roof behind Sukuna
      ctx.beginPath();
      ctx.moveTo(-r * 1.25, -r * 0.52);
      ctx.quadraticCurveTo(0, -r * 0.88, r * 1.25, -r * 0.52);
      ctx.lineTo(r * 0.95, -r * 0.3);
      ctx.lineTo(-r * 0.95, -r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-r * 0.65, -r * 0.3, 6, r * 1.15);
      ctx.fillRect(r * 0.65 - 6, -r * 0.3, 6, r * 1.15);

      // Flickering crimson Cleave cuts slicing around Sukuna
      ctx.globalCompositeOperation = 'lighter';
      const tick = Math.floor(time * 18);
      for (let i = 0; i < 3; i++) {
        const a = ((tick * 1.3 + i * 2.1) % Math.PI) - Math.PI * 0.5;
        const ox = Math.cos(a * 2 + i) * r * 0.9;
        const oy = Math.sin(a * 2 + i) * r * 0.7;
        ctx.strokeStyle = i === 0 ? '#ffffff' : '#ff1e56';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ox - Math.cos(a) * 20, oy - Math.sin(a) * 20);
        ctx.lineTo(ox + Math.cos(a) * 20, oy + Math.sin(a) * 20);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'jinwoo': {
      // SHADOW MONARCH: Creeping obsidian shadow pool on floor + 3 pairs of glowing cyan Shadow Soldier eyes!
      ctx.save();
      ctx.fillStyle = 'rgba(9, 5, 24, 0.82)';
      ctx.beginPath();
      ctx.ellipse(sx - 34, -2, r * 2.2, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 3 rising shadow-soldier flame wisps with glowing cyan eyes trailing behind Jin-Woo!
      for (let i = 0; i < 3; i++) {
        const bx = sx - 32 - i * 26;
        const by = -18 - Math.sin(time * 8 + i * 2) * 8 - (i === 1 ? 14 : 0);
        ctx.fillStyle = 'rgba(15, 7, 36, 0.85)';
        ctx.beginPath();
        ctx.arc(bx, by, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx - 1, by - 3, 5, 2.5);
        ctx.fillRect(bx + 5, by - 3, 5, 2.5);
      }
      ctx.restore();
      break;
    }

    case 'zoro': {
      // KING OF HELL: Rising emerald-black Enma spirit flames + green Conqueror's Haki lightning!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const p = (time * 3.8 + i / 6) % 1;
        const fx = (i - 2.5) * 14 + Math.sin(time * 12 + i) * 5;
        const fy = r * 0.65 - p * r * 1.9;
        const fr = (1 - p) * 13 + 3;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 197, 94, 0.72)' : 'rgba(168, 85, 247, 0.58)';
        ctx.beginPath();
        ctx.arc(fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.8;
      drawMiniLightning(ctx, -r * 0.9, r * 0.4, r * 0.8, -r * 0.7, 14, time * 1.7);
      ctx.restore();
      break;
    }

    case 'goku': {
      // MASTERED ULTRA INSTINCT: Flowing silver-white-azure DBS heat aura + ascending star motes!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const wave = Math.sin(time * 14 + i * 2.1) * 5;
        ctx.strokeStyle = i === 0 ? 'rgba(255, 255, 255, 0.88)' : 'rgba(125, 211, 252, 0.72)';
        ctx.lineWidth = 3 - i * 0.6;
        ctx.beginPath();
        ctx.ellipse(0, -4, r * (0.9 + i * 0.14) + wave * 0.3, r * (1.22 + i * 0.12), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let m = 0; m < 8; m++) {
        const mp = (time * 2.8 + m / 8) % 1;
        const mx = Math.sin(m * 4.3 + time * 5) * r * 0.95;
        const my = r * 0.8 - mp * r * 2.1;
        ctx.fillStyle = m % 2 === 0 ? '#ffffff' : '#bae6fd';
        ctx.beginPath();
        ctx.arc(mx, my, (1 - mp) * 3.5 + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'vegeta': {
      // SSJ BLUE EVOLUTION: Royal sapphire crystalline flame ring + sparkling blue stardust!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2;
      drawMiniLightning(ctx, -r, -r * 0.3, r, r * 0.4, 15, time * 2);
      for (let s = 0; s < 6; s++) {
        const sp = (time * 3.2 + s / 6) % 1;
        const ax = Math.cos(s * 2.1 + time * 4) * r * 1.1;
        const ay = r * 0.6 - sp * r * 1.8;
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(ax - 2.5, ay - 2.5, 5, 5);
      }
      ctx.restore();
      break;
    }

    case 'zenitsu': {
      // GODSPEED THUNDERCLAP: Golden lightning bolts crackling straight along the ground behind Zenitsu!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4.2;
      drawMiniLightning(ctx, sx - 96, -8, sx + 14, syCenter, 16, time * 2.8);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      drawMiniLightning(ctx, sx - 72, syCenter + 6, sx + 18, syCenter - 10, 12, time * 3.1 + 2);
      ctx.restore();
      break;
    }

    case 'tanjiro': {
      // DEMON SLAYER MARK: Intertwined Sun-Fire (red-gold) & Water-Dragon (cyan) double helix rings!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.02, time * 8, time * 8 + Math.PI * 1.2);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, time * 8 + Math.PI, time * 8 + Math.PI * 2.2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'levi': {
      // ACKERMAN AWAKENING: Twin razor-sharp spinning steel ODM blade arcs guarding Levi!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 2; b++) {
        const a = time * 18 + b * Math.PI;
        ctx.strokeStyle = b === 0 ? '#ffffff' : '#34d399';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.06, a, a + 1.35);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'ichigo': {
      // BANKAI TENSA ZANGETSU: Whipping pitch-black/crimson reiatsu ribbons + dark-steel chain trail!
      ctx.save();
      ctx.strokeStyle = '#ff1e56';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(sx - 6, syCenter);
      ctx.quadraticCurveTo(sx - 44, syCenter - Math.sin(time * 22) * 18, sx - 86, syCenter + 6);
      ctx.stroke();
      ctx.strokeStyle = '#09090f';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'saitama': {
      // SERIOUS MODE: High-contrast black-white manga action speed-lines + red aura burst!
      ctx.save();
      ctx.translate(sx, syCenter);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.sin(time * 20) * 0.08;
        ctx.strokeStyle = i % 2 === 0 ? '#ffffff' : '#ef4444';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'gold_knight': {
      // HOLY SERAPHIM WINGS: Radiant golden light wings spread behind Gold Knight!
      ctx.save();
      ctx.translate(sx - 12, syCenter - 6);
      ctx.globalCompositeOperation = 'lighter';
      const flap = Math.sin(time * 10) * 8;
      ctx.fillStyle = 'rgba(250, 204, 21, 0.42)';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.8, dir * (r * 0.85 + flap), -r * 1.35, dir * (r * 0.35 + flap));
        ctx.quadraticCurveTo(-r * 0.7, dir * r * 0.15, 0, dir * 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'cyber_agent': {
      // HOLOGRAPHIC HEXAGONAL ION SHIELD rotating around Cyber Agent!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.rotate(time * 3.5);
      ctx.strokeStyle = '#00f0ff';
      ctx.fillStyle = 'rgba(0, 240, 255, 0.14)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const hx = Math.cos(a) * r * 1.12;
        const hy = Math.sin(a) * r * 1.12;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'ninja': {
      // SHADOW CLONE PHANTOMS flanking above & below!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const dir of [-1, 1]) {
        const cy = syCenter + dir * r * 0.85;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx - 18, cy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'prism_king': {
      // 4 ORBITING PRISMATIC CRYSTALS + rainbow crown halo!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      const cols = ['#facc15', '#00f0ff', '#a855f7', '#f472b6'];
      for (let i = 0; i < 4; i++) {
        const a = time * 5.5 + (i * Math.PI) / 2;
        const cx = Math.cos(a) * r * 1.15;
        const cy = Math.sin(a) * r * 0.95;
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx + 6, cy);
        ctx.lineTo(cx, cy + 8);
        ctx.lineTo(cx - 6, cy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    case 'miner': {
      // ORBITING PIXEL DIAMOND ARMOR BLOCKS!
      ctx.save();
      ctx.translate(sx, syCenter);
      for (let i = 0; i < 4; i++) {
        const a = time * 4.6 + (i * Math.PI) / 2;
        const bx = Math.cos(a) * r * 1.08;
        const by = Math.sin(a) * r * 0.9;
        ctx.fillStyle = '#22d3ee';
        ctx.strokeStyle = '#ecfeff';
        ctx.lineWidth = 1.8;
        ctx.fillRect(bx - 5, by - 5, 10, 10);
        ctx.strokeRect(bx - 5, by - 5, 10, 10);
      }
      ctx.restore();
      break;
    }

    case 'plumber': {
      // CLASSIC 7-COLOR FLASHING SUPER STAR RAINBOW RING!
      const cols = ['#fef08a', '#fb923c', '#f43f5e', '#38bdf8', '#4ade80', '#c084fc'];
      const col = cols[Math.floor(time * 16) % cols.length];
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'brawler': {
      // CLASSIC ARCADE FIGHTING-GAME FIERY KI FLAMES rising straight up!
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const p = (time * 5 + i / 5) % 1;
        const fx = (i - 2) * 11;
        const fy = r * 0.7 - p * r * 1.85;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(239, 68, 68, 0.72)' : 'rgba(250, 204, 21, 0.72)';
        ctx.beginPath();
        ctx.arc(fx, fy, (1 - p) * 11 + 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    default: {
      // Naruto & fallback: classic rotating energy ring + Senjutsu orbs
      const formRingColor = skin.skills?.formAuraHex ?? '#facc15';
      ctx.save();
      ctx.translate(sx, syCenter);
      ctx.strokeStyle = isWarn ? '#fef08a' : formRingColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, -time * 6, -time * 6 + Math.PI * 1.65);
      ctx.stroke();
      if (skin.variant === 'naruto') {
        for (let k = 0; k < 3; k++) {
          const ang = time * 5.2 + (k * Math.PI * 2) / 3;
          ctx.fillStyle = k === 0 ? '#fde047' : '#ef4444';
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * r * 0.92, Math.sin(ang) * r * 0.92, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}

/**
 * Full-screen atmospheric Domain / Cinema VFX layer (screen-space, drawn right over world):
 *  - Gojo [B]: Unlimited Void cosmic event horizon ring + subtle radial star-streaks
 *  - Sukuna [B]/[Q]: Malevolent Shrine dark-crimson aura vignette
 *  - Saitama [Q] impact burst: Iconic black-and-white high-contrast manga impact speed-lines!
 *  - Zenitsu [F] initial flash: Brief dramatic dark-night snap so the golden thunderbolt pops!
 *  - Ichigo [Q] Mugetsu: Pitch-black Final Getsuga eclipse sky darkening!
 */
export function drawCharacterDomainBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  skin: CubeSkin,
  sim: SimulationState,
  time: number
): void {
  const isB = sim.invincibleTimer > 0;
  const hp = sim.hollowPurple;
  const bm = sim.kamehameha;

  // 1. Gojo [B]: Unlimited Void cosmic ring in upper background
  if (skin.variant === 'gojo' && isB) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    const cx = width * 0.72;
    const cy = height * 0.3;
    const rr = Math.min(width, height) * 0.26;
    const g = ctx.createRadialGradient(cx, cy, rr * 0.35, cx, cy, rr * 1.45);
    g.addColorStop(0, '#020617');
    g.addColorStop(0.55, 'rgba(56, 189, 248, 0.75)');
    g.addColorStop(0.75, 'rgba(168, 85, 247, 0.55)');
    g.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rr * 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Sukuna [B]: Malevolent Shrine crimson vignette
  if (skin.variant === 'sukuna' && isB) {
    ctx.save();
    const g = ctx.createRadialGradient(width * 0.5, height * 0.5, width * 0.28, width * 0.5, height * 0.5, width * 0.72);
    g.addColorStop(0, 'rgba(159, 18, 57, 0)');
    g.addColorStop(1, 'rgba(159, 18, 57, 0.26)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 3. Saitama [B] or [Q] Serious Punch: Iconic black & white manga radial speed-lines around screen border!
  if (skin.variant === 'saitama' && (isB || (hp && hp.active && hp.phase === 'beam'))) {
    const isUltBurst = Boolean(hp && hp.active && hp.phase === 'beam' && hp.elapsed - hp.chargeDuration < 0.16);
    ctx.save();
    if (isUltBurst) {
      // Brief iconic black-and-white manga impact flash!
      const ft = 1 - (hp!.elapsed - hp!.chargeDuration) / 0.16;
      ctx.fillStyle = `rgba(255, 255, 255, ${(ft * 0.52).toFixed(3)})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.strokeStyle = isUltBurst ? 'rgba(9, 9, 11, 0.78)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = isUltBurst ? 3.5 : 1.8;
    const cx = width * 0.45;
    const cy = height * 0.55;
    const maxR = Math.hypot(width, height) * 0.75;
    const innerR = Math.min(width, height) * (isUltBurst ? 0.32 : 0.44);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24 + Math.sin(time * 24 + i) * 0.02;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Zenitsu [F]: Dramatic brief night-darken flash so the blinding golden thunderbolt POPS!
  if (skin.variant === 'zenitsu' && bm && bm.active && bm.elapsed < 0.16) {
    const t = 1 - bm.elapsed / 0.16;
    ctx.save();
    ctx.fillStyle = `rgba(4, 7, 18, ${(t * 0.48).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 5. Ichigo [Q] Mugetsu: Pitch-black eclipse darkening upper sky!
  if (skin.variant === 'ichigo' && hp && hp.active && hp.phase === 'beam') {
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, 0, height * 0.65);
    g.addColorStop(0, 'rgba(4, 1, 8, 0.55)');
    g.addColorStop(1, 'rgba(4, 1, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height * 0.65);
    ctx.restore();
  }
}
