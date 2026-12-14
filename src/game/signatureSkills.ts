import type { InputCommand } from './gestureController';
import {
  getObstacleDynamicY,
  grantSkillPitShield,
  isDestructibleObstacle,
  PIXELS_PER_METER,
  PLAYER_SIZE,
  SKILL_PIT_SHIELD_B_TAIL_DURATION,
  SKILL_PIT_SHIELD_F_DURATION,
  SKILL_PIT_SHIELD_Q_DURATION,
} from './physics';
import type { GameEvent, Obstacle, SimulationState } from './types';
import { LUFFY, type LuffyToonHit } from './luffy';
import { ZENITSU, type ZenitsuStep, type ZenitsuTrace } from './zenitsu';
import { TANJIRO, type TanjiroThread } from './tanjiro';
import { NARUTO, type NarutoTailHit } from './naruto';
import { SASUKE } from './sasuke';
import { GOJO, type GojoDistortion } from './gojo';
import { ZORO } from './zoro';
import { SAITAMA } from './saitama';
import { SUKUNA, type SukunaCut, type SukunaCutPattern } from './sukuna';
import { ARMIN } from './armin';
import { getPlayfieldFrame } from './playfield';
import { JINWOO, type ShadowMinion, type ShadowSample } from './jinwoo';
import { GOKU, type GokuAfterimage } from './goku';
import { LEVI, type LeviBlitz } from './levi';
import { STEVE, type SteveCrack, type SteveXp } from './steve';
import { MARIO, marioFireBounce, marioShellStops, type MarioLaunch } from './mario';
import { isUltimateShowcase, ULTIMATE_SHOWCASE, usesLegacyFireAndForm, type ShowcaseMaterial } from './ultimateShowcase';

export const SIGNATURE_KITS: Readonly<Record<string, { fire: string; ultimate: string; form: number }>> = {
  'steve-miner': { fire: `${STEVE.pickaxe.reach}m · hút XP`, ultimate: `${STEVE.tnt.reach}m · TNT nảy`, form: STEVE.creative.duration },
  'plumber-hero': { fire: `${MARIO.fire.reach}m · bật xu`, ultimate: `${MARIO.shell.reach}m · bổ nhào`, form: MARIO.star.duration },
  levi: { fire: `${LEVI.spin.reach}m · giữ độ cao`, ultimate: `${LEVI.blitz.reach}m · tối đa ${LEVI.blitz.maxTargets} mục tiêu`, form: LEVI.awakening.duration },
  gojo: { fire: `${GOJO.blue.reach}m · hút nghiền`, ultimate: `${GOJO.purple.reach}m · xóa sổ`, form: GOJO.domain.duration },
  goku: { fire: `${GOKU.ki.reach}m · ba quả Ki`, ultimate: `${GOKU.beam.reach}m · tia bám độ cao`, form: GOKU.instinct.duration },
  vegeta: { fire: '20m', ultimate: `${ULTIMATE_SHOWCASE.vegeta.reach}m · tia xuyên`, form: 10 },
  'dan-brawler': { fire: '4m · ba cú đấm', ultimate: `${ULTIMATE_SHOWCASE['dan-brawler'].reach}m · thăng quyền`, form: 7 },
  luffy: { fire: `${LUFFY.jet.reach}m · ${LUFFY.jet.punchCount} cú đấm`, ultimate: `${LUFFY.roc.reach}m · Red Roc`, form: LUFFY.gear.duration },
  'cyber-agent': { fire: '18m · đánh dấu', ultimate: `${ULTIMATE_SHOWCASE['cyber-agent'].reach}m · pháo từ trên`, form: 8 },
  zenitsu: { fire: `${ZENITSU.flash.reach}m · phản kích ${ZENITSU.flash.counterReach}m`, ultimate: `${ZENITSU.dragon.reach}m · ba nhịp lướt`, form: ZENITSU.form.duration },
  tanjiro: { fire: `${TANJIRO.wheel.reach}m · Thủy Xa`, ultimate: `${TANJIRO.dragon.reach}m · Rồng Nước`, form: TANJIRO.mark.duration },
  naruto: {
    fire: `${NARUTO.rasengan.reach}m · 1 phân thân`,
    ultimate: `${NARUTO.wind.reach}m · vòm gió ${NARUTO.wind.blastDuration}s`,
    form: NARUTO.cloak.duration,
  },
  'shadow-ninja': { fire: '12m · ba phi tiêu', ultimate: `${ULTIMATE_SHOWCASE['shadow-ninja'].reach}m · quay về`, form: 7 },
  zoro: { fire: `${ZORO.cannon.reach}m · ba cao độ`, ultimate: `${ZORO.asura.reach}m · ba đường giao nhau`, form: ZORO.king.duration },
  ichigo: { fire: '20m', ultimate: `${ULTIMATE_SHOWCASE.ichigo.reach}m · vết chém`, form: 10 },
  sasuke: { fire: `${SASUKE.spear.reach}m · sét lan`, ultimate: `${SASUKE.flame.reach}m · lửa đen`, form: SASUKE.armor.duration },
  'gold-knight': { fire: '20m', ultimate: `${ULTIMATE_SHOWCASE['gold-knight'].reach}m · cung quét`, form: 10 },
  saitama: { fire: `${SAITAMA.combo.reach}m · ba cú đấm`, ultimate: `${SAITAMA.serious.reach}m · sóng áp lực`, form: SAITAMA.flip.duration },
  sukuna: {
    fire: `${SUKUNA.slash.reach}m · Trảm Giới ${SUKUNA.world.reach}m`,
    ultimate: `${SUKUNA.fuga.reach}m · cột lửa`,
    form: SUKUNA.domain.duration,
  },
  armin: { fire: `${ARMIN.grapple.reach}m · móc đôi`, ultimate: `${ARMIN.spear.reach}m · hai thương`, form: ARMIN.titan.duration },
  jinwoo: { fire: `${JINWOO.knives.reach}m · thu bóng`, ultimate: `${JINWOO.authority.reach}m · ép bẹp`, form: JINWOO.legion.duration },
  'prism-king': { fire: '20m', ultimate: `${ULTIMATE_SHOWCASE['prism-king'].reach}m · ba dải`, form: 10 },
};

interface Point { x: number; y: number }
export interface SkillShape {
  from: Point;
  to: Point;
  radius: number;
}

type SkillSlot = 'F' | 'Q';
type EffectStyle = 'arc' | 'bolt' | 'crystal' | 'fire' | 'impact' | 'sphere' | 'beam' | 'slash' | 'lightning' | 'water' | 'shadow' | 'fist';

export interface SkillEffect {
  style: EffectStyle;
  shape: SkillShape;
  origin: Point;
  stage: 'warning' | 'active';
  remaining: number;
  delay: number;
  duration: number;
  age: number;
  track: (t: number, sim: SimulationState) => SkillShape | null;
  onHit?: (target: Obstacle, sim: SimulationState, hit: Point, events: GameEvent[]) => void;
  onStart?: (sim: SimulationState, events: GameEvent[]) => void;
  onEnd?: (hit: Point, sim: SimulationState, events: GameEvent[]) => void;
  pierces: boolean;
  followBeam?: boolean;
  stopsOn?: (obstacle: Obstacle) => boolean;
  seen: Set<string>;
  pitSweep?: boolean;
  targetable?: (obstacle: Obstacle) => boolean;
  material?: ShowcaseMaterial;
  travelAngle?: number;
  strikeEnd?: number;
  gear?: boolean;
}

interface Movement {
  points: Point[];
  leg: number;
  elapsed: number;
  duration: number;
  height: number;
  started: boolean;
  from: Point;
  strikeRadius?: number;
  shockOnLanding?: boolean;
  zenitsu?: ZenitsuStep;
  armin?: { anchor: Point; hang: number };
}

interface ActiveCast {
  slot: SkillSlot;
  elapsed: number;
  chargeDuration: number;
  duration: number;
  phase: 'charge' | 'beam' | 'fade';
}

export interface SignatureRuntime {
  skinId: string;
  effects: SkillEffect[];
  cast: ActiveCast | null;
  movement: Movement | null;
  charges: number;
  ignored: Set<string>;
  mark: (Point & { expires: number }) | null;
  dodgeReady: boolean;
  duckWasHeld: boolean;
  landingImpact?: boolean;
  luffyBounceReady?: boolean;
  luffyBounceAt?: number;
  luffyGearAt?: number;
  luffyToonHits?: LuffyToonHit[];
  tanjiroMarkAt?: number;
  tanjiroThreads?: TanjiroThread[];
  narutoCloakAt?: number;
  narutoTailHits?: NarutoTailHit[];
  sasukeArmorAt?: number;
  gojoDomainAt?: number;
  gojoDistortions?: GojoDistortion[];
  zenitsuTraces?: ZenitsuTrace[];
  zenitsuCounterReady?: boolean;
  zenitsuDodgeAt?: number;
  sukunaCombo?: number;
  sukunaCuts?: SukunaCut[];
  sukunaDomainX?: number;
  arminBurst?: Point & { at: number };
  arminStepAt?: number;
  shadowMinions?: ShadowMinion[];
  shadowSouls?: ShadowSample[];
  shadowEyes?: ShadowSample[];
  shadowAriseAt?: number;
  gokuAwaken?: Point & { at: number };
  gokuImages?: GokuAfterimage[];
  leviHang?: { y: number; vy: number; remaining: number };
  leviBlitzes?: LeviBlitz[];
  leviAwakenAt?: number;
  leviCounters?: Array<Point & { at: number }>;
  steveXp?: SteveXp[];
  steveCracks?: SteveCrack[];
  steveMining?: Obstacle[];
  steveCreativeAt?: number;
  marioStarAt?: number;
  marioLaunches?: MarioLaunch[];
  marioCoins?: Array<Point & { at: number }>;
}

const point = (x: number, y: number): Point => ({ x, y });
const shape = (from: Point, to: Point, radius: number): SkillShape => ({ from, to, radius });
const circle = (position: Point, radius: number): SkillShape => shape(position, position, radius);
const mix = (from: Point, to: Point, t: number): Point =>
  point(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);

function meters(n: number): number { return n * PIXELS_PER_METER; }
function playerCenter(sim: SimulationState): Point {
  return point(sim.player.x + sim.player.size / 2, sim.player.y + sim.player.height / 2);
}
function positionOf(obstacle: Obstacle, sim: SimulationState): Point {
  return point(obstacle.x + obstacle.w / 2, getObstacleDynamicY(obstacle, sim.time) + obstacle.h / 2);
}

export function selectSignatureSkin(sim: SimulationState, skinId: string): void {
  sim.titanUltimate = skinId === 'eren' ? ULTIMATE_SHOWCASE.eren : undefined;
  if (sim.signature?.skinId === skinId) return;
  if (!SIGNATURE_KITS[skinId] && !sim.signature) return;
  sim.signature = SIGNATURE_KITS[skinId]
    ? { skinId, effects: [], cast: null, movement: null, charges: 0, ignored: new Set(), mark: null, dodgeReady: false, duckWasHeld: false }
    : undefined;
  sim.kamehameha = null;
  sim.hollowPurple = null;
  sim.invincibleTimer = 0;
  sim.titanFormTimer = 0;
  sim.skillPitShieldTimer = 0;
  sim.skillPitShieldDuration = 0;
  sim.trainingCycleStep = 0;
  if (sim.isColossal) {
    sim.isColossal = false;
    sim.player.size = PLAYER_SIZE;
    sim.player.height = PLAYER_SIZE;
  }
}

function addEffect(
  runtime: SignatureRuntime,
  style: EffectStyle,
  preview: SkillShape,
  delay: number,
  duration: number,
  track = (_t: number, _sim: SimulationState): SkillShape | null => preview,
  options: Partial<Pick<SkillEffect, 'pierces' | 'followBeam' | 'stopsOn' | 'onHit' | 'onStart' | 'onEnd' | 'pitSweep' | 'targetable' | 'material' | 'strikeEnd' | 'gear'>> = {},
): void {
  runtime.effects.push({
    style, shape: preview, origin: preview.from, delay, duration, track, age: 0, remaining: delay + duration,
    stage: delay > 0 ? 'warning' : 'active', pierces: true, seen: new Set(), ...options,
  });
}

function safeTarget(sim: SimulationState, obstacle: Obstacle, platforms = true): boolean {
  if (obstacle.destroyed || !isDestructibleObstacle(obstacle, platforms)) return false;
  const { player } = sim;
  const top = getObstacleDynamicY(obstacle, sim.time) + obstacle.h;
  return (obstacle.kind !== 'block' && obstacle.kind !== 'moving_platform') || player.y < top - 3 ||
    player.x + player.size <= obstacle.x || player.x >= obstacle.x + obstacle.w;
}

function markDestroyed(sim: SimulationState, obstacle: Obstacle, events: GameEvent[], showDebris = true): void {
  obstacle.destroyed = true;
  sim.obstaclesDestroyed += 1;
  if (showDebris) {
    events.push({ type: 'obstacle_destroy', ...positionOf(obstacle, sim), w: obstacle.w, h: obstacle.h, detail: obstacle.kind });
  }
}

function breakObstacle(sim: SimulationState, obstacle: Obstacle, events: GameEvent[], showDebris = true, platforms = true): boolean {
  if (!safeTarget(sim, obstacle, platforms)) return false;
  markDestroyed(sim, obstacle, events, showDebris);
  return true;
}

function startArminColossal(sim: SimulationState, runtime: SignatureRuntime, events: GameEvent[]): void {
  const origin = playerCenter(sim);
  runtime.arminBurst = { ...origin, at: sim.time };
  runtime.arminStepAt = sim.time + ARMIN.titan.step;
  runtime.movement = null;
  runtime.cast = null;
  sim.isColossal = true;
  sim.player.size = sim.player.height = PLAYER_SIZE * ARMIN.titan.scale;
  sim.player.ducking = false;
  sim.speed *= ARMIN.titan.speed;
  sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.95);

  const { width, height } = sim.viewport ?? { width: 960, height: 540 };
  const { cameraX, groundScreenY, scale } = getPlayfieldFrame(width, height, sim.player.x);
  const right = cameraX + width / scale;
  const top = groundScreenY / scale;
  const bottom = (groundScreenY - height) / scale;
  for (const obstacle of sim.obstacles) {
    if (obstacle.destroyed || !isDestructibleObstacle(obstacle, true) ||
        obstacle.x + obstacle.w <= cameraX || obstacle.x >= right) continue;
    const y = getObstacleDynamicY(obstacle, sim.time);
    if (y >= top || y + obstacle.h <= bottom) continue;
    markDestroyed(sim, obstacle, events, false);
  }
}

function blastArminObstacle(sim: SimulationState, obstacle: Obstacle, events: GameEvent[], impulse: number): void {
  if (!breakObstacle(sim, obstacle, events, false)) return;
  events.push({ type: 'obstacle_destroy', ...positionOf(obstacle, sim), w: obstacle.w, h: obstacle.h, detail: obstacle.kind, impulse });
}

function cutSukunaRegion(
  sim: SimulationState, runtime: SignatureRuntime, centerY: number, left: number, right: number, halfHeight: number,
  pattern: SukunaCutPattern, events: GameEvent[], automatic = false,
): void {
  let heavy = false;
  for (const obstacle of sim.obstacles) {
    if (obstacle.destroyed || obstacle.x >= right || obstacle.x + obstacle.w <= left) continue;
    const y = getObstacleDynamicY(obstacle, sim.time);
    if (y >= centerY + halfHeight || y + obstacle.h <= centerY - halfHeight ||
        !breakObstacle(sim, obstacle, events, false, true)) continue;
    (runtime.sukunaCuts ??= []).push({ x: obstacle.x, y, w: obstacle.w, h: obstacle.h, at: sim.time, kind: obstacle.kind, pattern });
    heavy ||= obstacle.kind === 'sawblade' || obstacle.kind === 'tall_spike' ||
      (obstacle.kind.endsWith('spike') && (obstacle.w >= 44 || obstacle.h >= 44));
  }
  if (heavy && !automatic) sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.02);
}

// Swept capsule vs the obstacle bounds. The rectangle sides and corner circles
// together form the exact rounded rectangle swept by the capsule's center.
function contactAt(sweep: SkillShape, x: number, y: number, w: number, h: number): number {
  const { from, to, radius } = sweep;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  function rectHit(left: number, bottom: number, right: number, top: number): number {
    let enter = 0;
    let exit = 1;
    for (const [origin, delta, low, high] of [[from.x, dx, left, right], [from.y, dy, bottom, top]]) {
      if (Math.abs(delta) < 0.00001) {
        if (origin < low || origin > high) return Infinity;
      } else {
        const a = (low - origin) / delta;
        const b = (high - origin) / delta;
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
        if (enter > exit) return Infinity;
      }
    }
    return enter;
  }
  let first = Math.min(rectHit(x - radius, y, x + w + radius, y + h), rectHit(x, y - radius, x + w, y + h + radius));
  const a = dx * dx + dy * dy;
  for (const cx of [x, x + w]) {
    for (const cy of [y, y + h]) {
      const ox = from.x - cx;
      const oy = from.y - cy;
      const c = ox * ox + oy * oy - radius * radius;
      if (c <= 0) return 0;
      const b = ox * dx + oy * dy;
      const discriminant = b * b - a * c;
      if (!a || discriminant < 0) continue;
      const t = (-b - Math.sqrt(discriminant)) / a;
      if (t >= 0 && t <= 1) first = Math.min(first, t);
    }
  }
  return first;
}

function terrainAt(p: Point, sim: SimulationState): boolean {
  return sim.obstacles.some((o) => o.kind === 'pit' && !o.bridged && p.x > o.x && p.x < o.x + o.w);
}

function fillTouchedPits(sim: SimulationState, sweep: SkillShape, events: GameEvent[]): void {
  const minX = Math.min(sweep.from.x, sweep.to.x) - sweep.radius;
  const maxX = Math.max(sweep.from.x, sweep.to.x) + sweep.radius;
  const originalLength = sim.obstacles.length;
  for (let i = 0; i < originalLength; i += 1) {
    const pit = sim.obstacles[i];
    if (pit.kind !== 'pit' || pit.bridged || pit.w <= 0 || !Number.isFinite(contactAt(sweep, pit.x, -1, pit.w, 1))) continue;
    const centerY = sweep.to.y;
    if (Math.abs(centerY) >= sweep.radius) continue;
    const floorRadius = Math.sqrt(sweep.radius ** 2 - centerY ** 2);
    const left = Math.max(pit.x, minX + sweep.radius - floorRadius);
    const right = Math.min(pit.x + pit.w, maxX - sweep.radius + floorRadius);
    if (right - left < 1) continue;
    const existing = sim.obstacles.find((o) => o.kind === 'pit' && o.bridged && o.x + o.w === left);
    const bridge: Obstacle = { ...pit, id: `${pit.id}-bridge`, x: left, w: right - left, bridged: true, bridgedAt: sim.time, bridgeStyle: 'purple' };
    if (existing) existing.w += bridge.w;
    else sim.obstacles.push(bridge);
    const end = pit.x + pit.w;
    if (left > pit.x && right < end) {
      sim.obstacles.push({ ...pit, id: `${pit.id}-right`, x: right, w: end - right });
      pit.w = left - pit.x;
    } else if (left > pit.x) {
      pit.w = left - pit.x;
    } else if (right < end) {
      pit.x = right;
      pit.w = end - right;
    } else {
      // Keep array indexes stable while walking this frame's original pits.
      pit.destroyed = true;
      pit.w = 0;
    }
    events.push({ type: 'pit_bridge', x: (left + right) / 2, y: 0, w: right - left, color: '#c084fc', detail: 'purple' });
  }
  sim.obstacles = sim.obstacles.filter((obstacle) => obstacle.kind !== 'pit' || obstacle.w > 0);
}

function advanceEffects(sim: SimulationState, runtime: SignatureRuntime, dt: number, events: GameEvent[]): void {
  for (const effect of [...runtime.effects]) {
    if (effect.followBeam) continue;
    const previousAge = effect.age;
    effect.age += dt;
    effect.remaining = Math.max(0, effect.delay + effect.duration - effect.age);
    if (effect.age < effect.delay) continue;
    const wasActive = effect.stage === 'active';
    effect.stage = 'active';
    if (!wasActive) effect.onStart?.(sim, events);
    const next = effect.track(Math.min(1, (effect.age - effect.delay) / effect.duration), sim);
    if (!next) { effect.remaining = 0; continue; }
    if (!wasActive && (effect.material === 'tanjiro-wheel' || effect.material === 'tanjiro-waltz' ||
        effect.material === 'tanjiro-water-dragon' || effect.material === 'tanjiro-sun-dragon')) {
      events.push({ type: 'tanjiro_sword', ...next.from, detail: effect.material });
    }
    if (!wasActive && (effect.material === 'naruto-wind' || effect.material === 'naruto-bomb')) {
      events.push({ type: 'naruto_chakra', ...next.from, detail: effect.material });
    }
    if (!wasActive && effect.material?.startsWith('zoro-')) {
      events.push({ type: 'zoro_sword', ...next.from, detail: effect.material });
    }
    if (!wasActive && effect.material?.startsWith('saitama-')) {
      const heavy = effect.material !== 'saitama-combo';
      if (heavy) sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.48);
      events.push({ type: 'saitama_punch', ...effect.origin, detail: effect.material });
    }
    if (!wasActive && effect.material === 'sukuna-arrow') {
      events.push({ type: 'sukuna_fire', ...effect.origin });
    }
    if (!wasActive && effect.material?.startsWith('armin-')) {
      const type = effect.material === 'armin-spear-blast' ? 'armin_blast' : effect.material === 'armin-spear' ? 'armin_spear'
        : effect.material === 'armin-sweep' ? 'armin_sweep' : 'armin_steam';
      if (type === 'armin_blast') sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.54);
      events.push({ type, ...effect.origin });
    }
    if (!wasActive && (effect.material === 'jinwoo-authority' || effect.material === 'jinwoo-legion-beam')) {
      const beam = effect.material === 'jinwoo-legion-beam';
      sim.shakeTrauma = Math.max(sim.shakeTrauma, beam ? 0.53 : 0.31);
      events.push({ type: beam ? 'jinwoo_beam' : 'jinwoo_authority', ...effect.origin });
    }
    const previous = wasActive && previousAge > 0 ? effect.shape.to : (effect.track(0, sim)?.to ?? next.to);
    const moving = next.from === next.to;
    const strikeEndsAt = effect.strikeEnd === undefined ? Infinity : effect.delay + effect.duration * effect.strikeEnd;
    const lastStrike = effect.strikeEnd !== undefined && previousAge < strikeEndsAt && effect.age > strikeEndsAt
      ? effect.track(effect.strikeEnd, sim) : null;
    const sweep = moving ? shape(previous, lastStrike?.to ?? next.to, lastStrike?.radius ?? next.radius) : next;
    if (moving && (previous.x !== next.to.x || previous.y !== next.to.y)) {
      effect.travelAngle = Math.atan2(previous.y - next.to.y, next.to.x - previous.x);
    }
    effect.shape = next;
    if (effect.pitSweep) fillTouchedPits(sim, sweep, events);
    const contacts: { obstacle: Obstacle; at: number; sweep: SkillShape }[] = [];
    for (const obstacle of sim.obstacles) {
      if (previousAge >= strikeEndsAt) break;
      if (!safeTarget(sim, obstacle, true) ||
          effect.seen.has(obstacle.id) || effect.targetable?.(obstacle) === false) continue;
      const y = getObstacleDynamicY(obstacle, sim.time);
      const top = y + obstacle.h;
      // TNT drops onto spike tips below its arc so the fuse lands where the blast can reach the trap.
      let hitSweep = sweep;
      if (effect.material === 'steve-tnt' && obstacle.kind.endsWith('spike')) {
        hitSweep = shape(point(sweep.from.x, Math.min(sweep.from.y, top)), point(sweep.to.x, Math.min(sweep.to.y, top)), sweep.radius);
      } else if (effect.material === 'mario-mega' || (effect.material === 'mario-shell' && marioShellStops(obstacle)) ||
          effect.material === 'gojo-reversal' || effect.material === 'gojo-purple-max' ||
          (effect.material === 'gojo-purple' && obstacle.kind === 'overhead_beam') ||
          effect.material === 'sasuke-crescent' || effect.material === 'sasuke-arrow' ||
          (effect.material === 'naruto-wind' && narutoWindStops(obstacle)) || effect.material === 'naruto-bomb' ||
          effect.material === 'luffy-kaminari' || effect.material === 'luffy-whip' ||
          effect.material === 'tanjiro-sun-dragon' || effect.material === 'tanjiro-waltz' ||
          (effect.material === 'tanjiro-water-dragon' && (obstacle.kind.endsWith('spike') || obstacle.kind === 'overhead_beam')) ||
          (effect.material === 'luffy-roc' && obstacle.kind === 'overhead_beam')) {
        const fitY = (height: number) => Math.max(y, Math.min(top, height));
        hitSweep = shape(point(sweep.from.x, fitY(sweep.from.y)), point(sweep.to.x, fitY(sweep.to.y)), sweep.radius);
      }
      const at = effect.material === 'sasuke-amaterasu' || effect.material === 'sasuke-voltage'
        ? touchesBeam(hitSweep, obstacle, sim) ? 0 : Infinity
        : contactAt(hitSweep, obstacle.x, y, obstacle.w, obstacle.h);
      if (Number.isFinite(at)) contacts.push({ obstacle, at, sweep: hitSweep });
    }
    contacts.sort((a, b) => a.at - b.at || a.obstacle.x - b.obstacle.x);
    for (const { obstacle, at, sweep: hitSweep } of contacts) {
      effect.seen.add(obstacle.id);
      const hit = mix(hitSweep.from, hitSweep.to, at);
      if (effect.onHit) effect.onHit(obstacle, sim, hit, events);
      else breakObstacle(sim, obstacle, events);
      if (!effect.pierces || effect.stopsOn?.(obstacle)) {
        effect.shape = circle(hit, effect.shape.radius);
        effect.remaining = 0;
        break;
      }
    }
    if (effect.material === 'steve-tnt' && effect.remaining > 0) {
      const bounce = effect.delay + effect.duration * STEVE.tnt.bounceAt;
      if (previousAge < bounce && effect.age >= bounce) {
        const at = effect.track(STEVE.tnt.bounceAt, sim)?.to;
        if (at && !terrainAt(at, sim)) events.push({ type: 'steve_bounce', ...at });
      }
    }
    if (contacts.length && (effect.style === 'impact' || effect.style === 'crystal')) {
      sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.025);
    }
    if (effect.remaining <= 0) effect.onEnd?.(effect.shape.to, sim, events);
  }
  runtime.effects = runtime.effects.filter((effect) => effect.remaining > 0);
}

export function advanceSignatureMovement(
  sim: SimulationState, runtime: SignatureRuntime, dt: number, events: GameEvent[],
): boolean {
  const move = runtime.movement;
  if (!move || dt <= 0) return false;
  const p = sim.player;
  move.elapsed += dt;
  if (move.elapsed < 0) return false;
  if (!move.started) {
    move.started = true;
    move.from = point(p.x, p.y);
    if (move.zenitsu) {
      (runtime.zenitsuTraces ??= []).push({ mode: move.zenitsu, leg: move.leg, started: sim.time, updated: sim.time, points: [playerCenter(sim)] });
      events.push({ type: 'zenitsu_cut', ...playerCenter(sim), detail: move.zenitsu === 'dragon' ? String(move.leg + 1) : move.zenitsu });
    }
  }
  const oldCenter = playerCenter(sim);
  const oldY = p.y;
  const t = Math.min(1, move.elapsed / move.duration);
  const end = move.points[move.leg];
  const progress = move.armin ? Math.max(0, (move.elapsed - move.armin.hang) / (move.duration - move.armin.hang))
    : move.zenitsu ? 1 - (1 - t) ** 1.6 : t;
  const clamped = Math.min(1, progress);
  const next = mix(move.from, end, clamped);
  const lift = Math.sin(clamped * Math.PI) * move.height;
  p.x = Math.max(p.x, next.x);
  p.y = next.y + lift;
  p.vy = (p.y - oldY) / dt;
  p.grounded = false;
  if (move.zenitsu) {
    const trace = runtime.zenitsuTraces?.at(-1);
    if (trace) {
      const center = playerCenter(sim);
      const previous = trace.points[trace.points.length - 1];
      if (Math.hypot(center.x - previous.x, center.y - previous.y) >= 10 || t === 1) trace.points.push(center);
      trace.updated = sim.time;
    }
    if (move.zenitsu === 'dodge') runtime.zenitsuDodgeAt = sim.time;
  }
  if (move.strikeRadius && (!move.armin || clamped > 0)) {
    const strike = shape(oldCenter, playerCenter(sim), Math.max(move.strikeRadius, p.size * 0.5));
    for (const obstacle of sim.obstacles) {
      if (safeTarget(sim, obstacle) && Number.isFinite(contactAt(strike, obstacle.x, getObstacleDynamicY(obstacle, sim.time), obstacle.w, obstacle.h))) {
        breakObstacle(sim, obstacle, events);
        if (move.zenitsu && (move.zenitsu === 'counter' || (move.zenitsu === 'dragon' && move.leg === 2))) {
          sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.026);
          sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.34);
        }
      }
    }
  }
  if (t === 1) {
    if (move.armin) p.vy = Math.max(-100, Math.min(135, p.vy));
    move.leg += 1;
    move.elapsed = 0;
    move.from = point(p.x, p.y);
    if (move.leg >= move.points.length) {
      runtime.landingImpact = move.shockOnLanding;
      runtime.movement = null;
      if (move.zenitsu === 'dodge' && sim.invincibleTimer > 0) runtime.zenitsuCounterReady = true;
    } else if (move.zenitsu === 'dragon') {
      move.elapsed = -ZENITSU.dragon.gap;
      move.started = false;
    }
  }
  return true;
}

function dash(sim: SimulationState, runtime: SignatureRuntime, offsets: Point[], delay: number, seconds: number, height = 0, strikeRadius = 0, shockOnLanding = false): void {
  const from = point(sim.player.x, sim.player.y);
  runtime.movement = {
    from, points: offsets.map((offset) => point(from.x + offset.x, Math.max(0, from.y + offset.y))),
    leg: 0, elapsed: -delay, duration: seconds, height, started: false,
    strikeRadius, shockOnLanding,
  };
}

export function signatureLanded(sim: SimulationState): void {
  const runtime = sim.signature;
  if (!runtime) return;
  if (runtime.skinId === 'zenitsu' && sim.invincibleTimer > 0) runtime.dodgeReady = true;
  if (runtime.skinId === 'luffy' && sim.invincibleTimer > 0) runtime.luffyBounceReady = true;
  if (!runtime.landingImpact) return;
  runtime.landingImpact = false;
  const center = point(playerCenter(sim).x, sim.player.y);
  addEffect(runtime, 'impact', circle(center, meters(ULTIMATE_SHOWCASE['dan-brawler'].radius)), 0, 0.22, undefined, { material: 'heat' });
}

export function takeLuffyBounce(sim: SimulationState, events: GameEvent[]): boolean {
  const runtime = sim.signature;
  if (runtime?.skinId !== 'luffy' || !runtime.luffyBounceReady || sim.invincibleTimer <= 0 || !sim.player.grounded) return false;
  runtime.luffyBounceReady = false;
  runtime.luffyBounceAt = sim.time;
  const origin = point(playerCenter(sim).x, sim.player.y + 11);
  const radius = 24;
  const end = point(origin.x + meters(LUFFY.gear.bounceReach) - radius, origin.y);
  addEffect(runtime, 'impact', circle(origin, radius), 0, LUFFY.gear.pulseDuration, (t, state) => {
    const center = mix(origin, end, t);
    return terrainAt(center, state) ? null : circle(center, radius);
  }, { material: 'luffy-bounce', gear: true,
    onHit: (target, state, _at, impacts) => toonLuffyObstacle(state, runtime, target, impacts, true) });
  events.push({ type: 'gear_bounce', ...origin });
  return true;
}

function shot(
  runtime: SignatureRuntime, style: EffectStyle, start: Point, end: Point, radius: number,
  delay: number, duration: number, options?: Parameters<typeof addEffect>[6],
): void {
  addEffect(runtime, style, shape(start, end, radius), delay, duration,
    (t) => circle(mix(start, end, t), radius), { pierces: false, ...options });
}

function takeMark(runtime: SignatureRuntime): Point | null {
  const mark = runtime.mark;
  runtime.mark = null;
  return mark;
}

function castSukuna(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const powered = sim.invincibleTimer > 0;
  if (slot === 'F') {
    const { reach, halfHeight } = powered ? SUKUNA.world : SUKUNA.slash;
    const combo = runtime.sukunaCombo ?? 0;
    const pattern = powered ? 'world' : (['down', 'up', 'cross'] as const)[combo];
    if (!powered) runtime.sukunaCombo = (combo + 1) % 3;
    const end = point(origin.x + meters(reach), origin.y);
    cutSukunaRegion(sim, runtime, origin.y, origin.x, end.x, halfHeight, pattern, events);
    addEffect(runtime, 'slash', shape(origin, end, halfHeight), 0, powered ? 0.27 : 0.19, undefined,
      { material: powered ? 'sukuna-world' : 'sukuna-sweep', targetable: () => false });
    events.push({ type: 'sukuna_slice', ...origin, detail: pattern });
    return SUKUNA.slash.recovery;
  }

  const spec = SUKUNA.fuga;
  const radius = powered ? spec.domainRadius : spec.radius;
  const end = point(origin.x + meters(spec.reach) - radius, origin.y);
  if (powered) events.push({ type: 'sukuna_fire', ...origin, detail: 'hell' });
  shot(runtime, 'fire', origin, end, radius, delay, spec.travel, {
    pierces: true,
    stopsOn: (target) => (target.kind === 'block' || target.kind === 'overhead_beam') && (target.w >= 60 || target.h >= 60),
    material: powered ? 'sukuna-hell-arrow' : 'sukuna-arrow',
    onEnd: (at, state, impacts) => {
      const columnRadius = meters(powered ? spec.domainColumn : spec.column);
      state.shakeTrauma = Math.max(state.shakeTrauma, powered ? 0.85 : 0.69);
      impacts.push({ type: 'sukuna_burst', x: at.x, y: 0, detail: powered ? 'hell' : undefined });
      const base = point(at.x, 0);
      addEffect(runtime, 'fire', shape(base, point(at.x, spec.height), columnRadius), 0, spec.burn,
        (t) => shape(base, point(at.x, spec.height * Math.min(1, 0.05 + t * 7.6)), columnRadius),
        { material: powered ? 'sukuna-hell-column' : 'sukuna-column' });
      addEffect(runtime, 'fire', shape(point(origin.x, 0), point(at.x, 0), 12), 0, spec.burn, undefined,
        { material: 'sukuna-scorch', targetable: () => false });
      if (powered) {
        const shockStart = point(origin.x, Math.max(36, origin.y));
        const shockEnd = point(origin.x + meters(spec.reach) - 93, shockStart.y);
        shot(runtime, 'fire', shockStart, shockEnd, 93, 0, 0.36, { material: 'sukuna-shock', pierces: true });
      }
    },
  });
  return spec.travel + 0.22;
}

function castArmin(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const p = sim.player;
  if (!sim.isColossal && slot === 'F') {
    const { reach, hang, travel, radius } = ARMIN.grapple;
    const target = sim.obstacles.filter((obstacle) =>
      !obstacle.destroyed && isDestructibleObstacle(obstacle, true) &&
      obstacle.x > origin.x + 12 && obstacle.x - origin.x <= meters(reach),
    ).sort((a, b) => a.x - b.x)[0];
    const anchor = target ? point(target.x, getObstacleDynamicY(target, sim.time) + target.h * 0.67)
      : point(origin.x + meters(reach), p.y + 108);
    const from = point(p.x, p.y);
    const airHang = p.grounded ? 0 : hang;
    const end = point(anchor.x - p.size * 0.68, Math.max(p.y * 0.66, anchor.y - 30, 9));
    runtime.movement = {
      from, points: [end], leg: 0, elapsed: 0, duration: travel + airHang,
      height: p.grounded ? 33 : 22, started: false, strikeRadius: radius, armin: { anchor, hang: airHang },
    };
    events.push({ type: 'armin_grapple', ...origin });
    return travel + airHang;
  }
  if (sim.isColossal && slot === 'F') {
    const { reach, windup, travel } = ARMIN.sweep;
    const shoulder = p.height * 0.63;
    const swingLift = 28;
    const radius = Math.max(ARMIN.sweep.radius, shoulder + swingLift - 12);
    const start = point(p.x + p.size * 0.8, p.y + shoulder);
    const end = point(start.x + meters(reach) - radius, start.y);
    addEffect(runtime, 'impact', shape(start, end, radius), windup, travel, (t) => {
      const at = mix(start, end, t);
      return circle(point(at.x, at.y + swingLift * Math.sin(t * Math.PI)), radius);
    }, { material: 'armin-sweep', onHit: (target, state, _hit, impacts) => blastArminObstacle(state, target, impacts, 730) });
    return windup + travel;
  }
  if (sim.isColossal) {
    const { reach, duration } = ARMIN.steam;
    const corridor = (state: SimulationState, t: number) => {
      const mouth = state.player.height * 0.72;
      const radius = Math.max(ARMIN.steam.radius, mouth - 12);
      const start = point(state.player.x + state.player.size, state.player.y + mouth);
      const end = point(start.x + (meters(reach) - radius) * Math.min(1, 0.10 + t * 5.5), start.y);
      return shape(start, end, radius);
    };
    addEffect(runtime, 'water', corridor(sim, 1), delay, duration, (t, state) => corridor(state, t),
      { material: 'armin-steam', onHit: (target, state, _hit, impacts) => blastArminObstacle(state, target, impacts, 410) });
    return duration;
  }

  const spec = ARMIN.spear;
  for (const lift of [3, 50]) {
    const radius = 13;
    const start = point(origin.x, origin.y + lift);
    const end = point(origin.x + meters(spec.reach) - radius, start.y);
    shot(runtime, 'bolt', start, end, radius, delay, spec.travel, {
      material: 'armin-spear',
      onHit: (target) => { runtime.ignored.add(target.id); },
      onEnd: (at, _state, impacts) => {
        const r = meters(spec.blast);
        impacts.push({ type: 'armin_spear', ...at, detail: 'pin' });
        addEffect(runtime, 'impact', circle(at, r), spec.fuse, spec.linger, (t) =>
          circle(at, r * Math.min(1, 0.45 + t * 3.3)), {
          material: 'armin-spear-blast',
          onHit: (target, state, _hit, hits) => blastArminObstacle(state, target, hits, target.x + target.w / 2 < at.x ? -310 : 310),
        });
      },
    });
  }
  return spec.travel + spec.fuse + spec.linger;
}

function updateShadowLegion(sim: SimulationState, runtime: SignatureRuntime, events: GameEvent[]): void {
  if (runtime.shadowSouls?.length) {
    runtime.shadowSouls = runtime.shadowSouls.filter((soul) => {
      if (sim.time - soul.at < JINWOO.knives.soulTravel) return true;
      sim.energy = Math.min(sim.maxEnergy, sim.energy + JINWOO.knives.soulEnergy);
      return false;
    });
  }
  if (!runtime.shadowMinions?.length) return;
  const p = sim.player;
  const eyes = runtime.shadowEyes ??= [];
  if (!eyes.length || sim.time - eyes[eyes.length - 1].at >= 1 / 60) {
    eyes.push({ x: p.x + p.size * 0.61, y: p.y + p.height * 0.72, at: sim.time });
    if (eyes.length > 8) eyes.shift();
  }

  for (const minion of runtime.shadowMinions) {
    const ground = minion.kind === 'igris';
    const x = p.x + (ground ? JINWOO.igris.x : JINWOO.beru.x);
    const y = ground ? 25 + Math.sin(sim.time * 18) * 3 : 123 + p.y * 0.22 + Math.sin(sim.time * 7.5) * 21;
    const sweep = shape(point(minion.x, minion.y), point(x, y), minion.radius);
    minion.x = x;
    minion.y = y;
    for (const obstacle of sim.obstacles) {
      if (!safeTarget(sim, obstacle)) continue;
      const bottom = getObstacleDynamicY(obstacle, sim.time);
      const low = bottom < 54 && obstacle.kind !== 'overhead_beam';
      if (low !== ground || !Number.isFinite(contactAt(sweep, obstacle.x, bottom, obstacle.w, obstacle.h))) continue;
      if (!breakObstacle(sim, obstacle, events, false)) continue;
      minion.strike = { ...positionOf(obstacle, sim), at: sim.time };
      events.push({ type: 'jinwoo_minion', ...minion.strike, w: obstacle.w, h: obstacle.h, detail: minion.kind });
    }
  }
}

function castJinwoo(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const powered = sim.invincibleTimer > 0;
  if (slot === 'F') {
    const { reach, duration, radius } = JINWOO.knives;
    const endX = origin.x + meters(powered ? reach * 2 : reach) - radius;
    const collect = (obstacle: Obstacle, state: SimulationState, _hit: Point, impacts: GameEvent[]) => {
      if (!breakObstacle(state, obstacle, impacts, false)) return;
      (runtime.shadowSouls ??= []).push({ ...positionOf(obstacle, state), at: state.time });
    };
    for (const lift of powered ? [0, 61, -44] : [0]) {
      const start = point(origin.x, Math.max(12, origin.y + lift));
      const end = point(endX, start.y);
      shot(runtime, 'slash', start, end, radius, 0, duration, {
        material: lift ? 'jinwoo-echo' : 'jinwoo-daggers', pierces: true, onHit: collect,
      });
    }
    events.push({ type: 'jinwoo_daggers', ...origin, detail: powered ? 'legion' : undefined });
    return duration;
  }
  if (powered) {
    const { width, height } = sim.viewport ?? { width: 960, height: 540 };
    const { cameraX, scale } = getPlayfieldFrame(width, height, sim.player.x);
    const { beamRadius: radius, beamDuration: duration } = JINWOO.legion;
    const end = point(Math.max(origin.x, cameraX + width / scale - radius), origin.y);
    addEffect(runtime, 'beam', shape(origin, end, radius), delay, duration, undefined, { material: 'jinwoo-legion-beam' });
    return duration;
  }
  const { reach, radius, travel, crush } = JINWOO.authority;
  const end = point(origin.x + meters(reach) - radius, origin.y);
  shot(runtime, 'shadow', origin, end, radius, delay, travel, {
    material: 'jinwoo-authority', pierces: true,
    onHit: (target, state) => { target.shadowCrushUntil = state.time + crush; },
  });
  return travel + crush;
}

function touchesBeam(beam: SkillShape, obstacle: Obstacle, state: SimulationState): boolean {
  const bottom = getObstacleDynamicY(obstacle, state.time);
  return obstacle.x < beam.to.x && obstacle.x + obstacle.w > beam.from.x &&
    bottom < beam.from.y + beam.radius && bottom + obstacle.h > beam.from.y - beam.radius;
}

export function advanceGokuBeam(sim: SimulationState, runtime: SignatureRuntime, dt: number, events: GameEvent[]): void {
  const beam = runtime.effects.find((effect) => effect.followBeam);
  if (!beam || dt <= 0) return;
  const launching = beam.age === 0 || beam.age < beam.delay;
  beam.age += dt;
  beam.remaining = Math.max(0, beam.delay + beam.duration - beam.age);
  beam.shape = beam.track(0, sim) ?? beam.shape;
  if (beam.age < beam.delay) return;
  beam.stage = 'active';
  if (launching) events.push({ type: 'goku_kamehameha', ...beam.shape.from, detail: beam.material });
  sim.shakeTrauma = Math.max(sim.shakeTrauma, beam.material === 'goku-instinct-beam' ? 0.32 : 0.23);
  for (const obstacle of sim.obstacles) {
    if (safeTarget(sim, obstacle) && touchesBeam(beam.shape, obstacle, sim)) breakObstacle(sim, obstacle, events);
  }
  if (beam.remaining <= 0) runtime.effects = runtime.effects.filter((effect) => effect !== beam);
}

function castGoku(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const instinct = sim.invincibleTimer > 0;
  if (slot === 'Q') {
    const { halfHeight, reach, duration, instinctDuration } = GOKU.beam;
    const radius = halfHeight * (instinct ? 2 : 1);
    const line = (_t: number, state: SimulationState) => {
      const p = state.player;
      const start = point(p.x + p.size, p.y + p.height * 0.55);
      const { width, height } = state.viewport ?? { width: 960, height: 540 };
      const frame = getPlayfieldFrame(width, height, p.x);
      const right = Math.max(start.x + meters(reach), frame.cameraX + width / frame.scale);
      return shape(start, point(right, start.y), radius);
    };
    const sustain = instinct ? instinctDuration : duration;
    addEffect(runtime, 'beam', line(0, sim), delay, sustain, line,
      { followBeam: true, material: instinct ? 'goku-instinct-beam' : 'goku-kamehameha' });
    return sustain;
  }

  if (instinct) {
    const p = sim.player;
    const { reach, dash, halfHeight, duration } = GOKU.warp;
    const end = point(origin.x + meters(reach), origin.y);
    const area = shape(origin, end, halfHeight);
    (runtime.gokuImages ??= []).push({ ...playerCenter(sim), at: sim.time, kind: 'warp' });
    const pits = sim.obstacles.filter((obstacle) => obstacle.kind === 'pit' && !obstacle.bridged)
      .sort((a, b) => b.x - a.x);
    let landingX = p.x + meters(dash);
    for (const pit of pits) {
      if (landingX < pit.x + pit.w && landingX + p.size > pit.x) {
        landingX = Math.max(p.x, pit.x - p.size - 3);
      }
    }
    for (const obstacle of sim.obstacles) {
      if (safeTarget(sim, obstacle) && touchesBeam(area, obstacle, sim)) breakObstacle(sim, obstacle, events);
    }
    p.x = landingX;
    const punch = shape(point(p.x + p.size, origin.y), end, halfHeight);
    addEffect(runtime, 'impact', punch, 0, duration, undefined, { material: 'goku-warp', targetable: () => false });
    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.48);
    events.push({ type: 'goku_warp', ...playerCenter(sim) });
    return duration;
  }

  const { reach, radius, stagger, travel } = GOKU.ki;
  for (const [i, lift] of [0, 87, -27].entries()) {
    const start = point(origin.x, origin.y + Math.sign(lift) * 5);
    const end = point(origin.x + meters(reach) - radius, Math.max(9, origin.y + lift));
    shot(runtime, 'bolt', start, end, radius, stagger * i, travel, {
      material: 'goku-ki',
      pierces: true,
      onHit: (target, state, at, impacts) => {
        if (breakObstacle(state, target, impacts, false, true)) impacts.push({ type: 'goku_ki_impact', ...at });
      },
    });
  }
  events.push({ type: 'goku_ki', ...origin });
  return travel + stagger * 2;
}

function awakenGoku(sim: SimulationState, runtime: SignatureRuntime, events: GameEvent[]): void {
  const center = playerCenter(sim);
  runtime.gokuAwaken = { ...center, at: sim.time };
  const wave = circle(center, GOKU.instinct.burstRadius);
  for (const obstacle of sim.obstacles) {
    if (safeTarget(sim, obstacle) && Number.isFinite(contactAt(wave, obstacle.x, getObstacleDynamicY(obstacle, sim.time), obstacle.w, obstacle.h))) {
      breakObstacle(sim, obstacle, events);
    }
  }
  sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.45);
}

function cutLeviObstacle(sim: SimulationState, obstacle: Obstacle, events: GameEvent[], detail: string): void {
  markDestroyed(sim, obstacle, events, false);
  const impact = positionOf(obstacle, sim);
  if (detail === 'counter' && sim.signature) (sim.signature.leviCounters ??= []).push({ ...impact, at: sim.time });
  events.push({ type: 'levi_cut', ...impact, w: obstacle.w, h: obstacle.h, detail });
}

function isLeviMarked(runtime: SignatureRuntime, obstacle: Obstacle): boolean {
  return runtime.leviBlitzes?.some((cast) => !cast.shattered && cast.targets.includes(obstacle)) ?? false;
}

function castLevi(sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, events: GameEvent[]): number {
  const powered = sim.invincibleTimer > 0;
  if (slot === 'F') {
    const { reach, duration } = LEVI.spin;
    const radius = LEVI.spin.radius * (powered ? 2 : 1);
    const player = sim.player;
    if (!player.grounded) runtime.leviHang = { y: player.y, vy: player.vy, remaining: duration };
    const track = (t: number, state: SimulationState) => {
      const center = playerCenter(state);
      const front = point(center.x + (meters(reach) + state.player.size * 0.5 - radius) * Math.min(1, 0.26 + t * 2.2), center.y);
      return shape(center, front, radius);
    };
    addEffect(runtime, 'slash', track(0, sim), 0, duration, track, {
      material: 'levi-spin',
      targetable: (target) => !isLeviMarked(runtime, target),
      onHit: (target, state, _at, impacts) => cutLeviObstacle(state, target, impacts, 'spin'),
    });
    if (powered) {
      const { reach, radius, duration } = LEVI.crescent;
      const end = point(origin.x + meters(reach) - radius, origin.y);
      shot(runtime, 'slash', origin, end, radius, 0, duration, {
        material: 'levi-crescent', pierces: true,
        targetable: (target) => !isLeviMarked(runtime, target),
        onHit: (target, state, _at, impacts) => cutLeviObstacle(state, target, impacts, 'crescent'),
      });
    }
    events.push({ type: 'levi_spin', ...origin, detail: powered ? 'powered' : undefined });
    return duration;
  }

  const { width, height } = sim.viewport ?? { width: 960, height: 540 };
  const { cameraX, scale, groundScreenY } = getPlayfieldFrame(width, height, sim.player.x);
  const left = powered ? cameraX : origin.x;
  const right = powered ? cameraX + width / scale : origin.x + meters(LEVI.blitz.reach);
  const targets = sim.obstacles.filter((target) => {
    if (target.destroyed || !isDestructibleObstacle(target, true) || isLeviMarked(runtime, target) ||
        target.x >= right || target.x + target.w <= left) return false;
    if (!powered) return safeTarget(sim, target, true);
    const y = getObstacleDynamicY(target, sim.time);
    return y < groundScreenY / scale && y + target.h > (groundScreenY - height) / scale;
  }).sort((a, b) => a.x - b.x);
  if (!powered) targets.length = Math.min(targets.length, LEVI.blitz.maxTargets);
  const route = [playerCenter(sim)];
  targets.forEach((obstacle, i) => {
    const from = route[route.length - 1];
    const to = positionOf(obstacle, sim);
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance > 18) {
      const bend = Math.min(57, 14 + distance * 0.11) * (i % 2 ? -1 : 1);
      route.push(point((from.x + to.x) * 0.5, Math.max(6, (from.y + to.y) * 0.5 + bend)));
    }
    route.push(to);
  });
  if (!targets.length) route.push(point(origin.x + meters(5), origin.y + 54), point(origin.x + meters(14), origin.y + 4));
  (runtime.leviBlitzes ??= []).push({ at: sim.time, powered, targets, route, shattered: false });
  events.push({ type: 'levi_blitz', ...origin });
  return LEVI.blitz.breakAt;
}

function advanceLevi(sim: SimulationState, runtime: SignatureRuntime, events: GameEvent[]): void {
  if (runtime.leviCounters?.length) runtime.leviCounters = runtime.leviCounters.filter((cut) => sim.time - cut.at < 0.18);
  if (runtime.leviBlitzes?.length) {
    for (const blitz of runtime.leviBlitzes) {
      if (blitz.shattered || sim.time - blitz.at + 1e-8 < LEVI.blitz.breakAt) continue;
      blitz.shattered = true;
      for (const target of blitz.targets) {
        if (!target.destroyed && isDestructibleObstacle(target, true)) cutLeviObstacle(sim, target, events, 'blitz');
      }
      const last = blitz.route[blitz.route.length - 1];
      events.push({ type: 'levi_break', ...last, detail: blitz.powered ? 'powered' : undefined });
      sim.shakeTrauma = Math.max(sim.shakeTrauma, blitz.powered ? 0.46 : 0.28);
    }
    runtime.leviBlitzes = runtime.leviBlitzes.filter((blitz) => sim.time - blitz.at < LEVI.blitz.travel + LEVI.blitz.fade);
  }
  if (sim.invincibleTimer <= 0) return;
  const p = sim.player;
  const from = point(p.x + p.size * 0.62, p.y + p.height * 0.45);
  const area = shape(from, point(from.x + meters(LEVI.awakening.counterReach), from.y), LEVI.awakening.counterHeight);
  for (const obstacle of sim.obstacles) {
    if (safeTarget(sim, obstacle) && !isLeviMarked(runtime, obstacle) && touchesBeam(area, obstacle, sim)) {
      cutLeviObstacle(sim, obstacle, events, 'counter');
    }
  }
}

function breakSteveBlock(
  sim: SimulationState, runtime: SignatureRuntime, obstacle: Obstacle, events: GameEvent[], mode: 'mine' | 'touch' | 'fill' | 'tnt',
): void {
  if (obstacle.destroyed || !isDestructibleObstacle(obstacle, true)) return;
  markDestroyed(sim, obstacle, events, false);
  const center = positionOf(obstacle, sim);
  events.push({ type: 'steve_block', ...center, w: obstacle.w, h: obstacle.h, detail: mode });
  if (mode === 'mine' || mode === 'touch') {
    const count = Math.round(obstacle.x) % 2 === 0 ? 2 : 3;
    for (let i = 0; i < count; i++) {
      (runtime.steveXp ??= []).push({ ...center, age: 0, vx: (i - (count - 1) / 2) * 112, vy: 114 + i * 28 });
    }
  }
}

function advanceSteve(sim: SimulationState, runtime: SignatureRuntime, dt: number, events: GameEvent[]): void {
  if (runtime.steveCracks?.length) runtime.steveCracks = runtime.steveCracks.filter((crack) => sim.time - crack.at < STEVE.pickaxe.crack);
  if (!runtime.steveXp?.length) return;
  const center = playerCenter(sim);
  let collected = 0;
  runtime.steveXp = runtime.steveXp.filter((orb) => {
    const drifting = Math.max(0, Math.min(dt, STEVE.xp.scatter - orb.age));
    orb.age += dt;
    if (drifting) {
      orb.x += orb.vx * drifting;
      orb.vy -= 840 * drifting;
      orb.y = Math.max(6, orb.y + orb.vy * drifting);
    }
    const chasing = dt - drifting;
    if (chasing <= 0) return true;
    const dx = center.x - orb.x;
    const dy = center.y - orb.y;
    const distance = Math.hypot(dx, dy);
    const speed = Math.min(1440, Math.max(STEVE.xp.initialSpeed, Math.hypot(orb.vx, orb.vy)) + STEVE.xp.acceleration * chasing);
    if (distance <= speed * chasing + 5) {
      collected += 1;
      return false;
    }
    orb.vx = dx / distance * speed;
    orb.vy = dy / distance * speed;
    orb.x += orb.vx * chasing;
    orb.y += orb.vy * chasing;
    return true;
  });
  if (collected) {
    sim.energy = Math.min(sim.maxEnergy, sim.energy + collected * STEVE.xp.energy);
    events.push({ type: 'steve_xp', ...center });
  }
}

function armSteveTnt(runtime: SignatureRuntime, impact: Point, sector?: number): void {
  const { blast, fuse, smoke } = STEVE.tnt;
  const radius = meters(blast);
  const blastShape = circle(impact, radius);
  const summoned = sector !== undefined;
  addEffect(runtime, 'fire', blastShape, fuse, smoke, undefined, {
    material: summoned ? 'steve-lightning' : 'steve-fuse',
    targetable: () => false,
    onStart: (state, events) => {
      const { left, right, top, bottom } = getSteveViewport(state);
      const span = right - left;
      for (const target of state.obstacles) {
        const y = getObstacleDynamicY(target, state.time);
        if (summoned) {
          if (target.x + target.w <= left || target.x >= right || y >= top || y + target.h <= bottom) continue;
          const column = Math.max(0, Math.min(2, Math.floor((target.x + target.w * 0.5 - left) * 3 / span)));
          if (column !== sector) continue;
        } else if (!safeTarget(state, target) || !Number.isFinite(contactAt(blastShape, target.x, y, target.w, target.h))) {
          continue;
        }
        breakSteveBlock(state, runtime, target, events, 'tnt');
      }
      state.shakeTrauma = Math.max(state.shakeTrauma, summoned ? 0.88 : 0.70);
      events.push({ type: 'steve_blast', ...impact, detail: summoned ? 'summon' : undefined });
    },
  });
}

function getSteveViewport(state: SimulationState) {
  const { width, height } = state.viewport ?? { width: 960, height: 540 };
  const { cameraX, groundScreenY, scale } = getPlayfieldFrame(width, height, state.player.x);
  return { left: cameraX, right: cameraX + width / scale, top: groundScreenY / scale, bottom: (groundScreenY - height) / scale };
}

function castSteve(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const creative = sim.invincibleTimer > 0;
  if (slot === 'F') {
    const spec = creative ? STEVE.fill : STEVE.pickaxe;
    const box = shape(origin, point(origin.x + meters(spec.reach), origin.y), spec.halfHeight);
    if (creative) {
      addEffect(runtime, 'crystal', box, STEVE.fill.preview, 0.23, undefined, {
        material: 'steve-fill', targetable: () => false,
        onStart: (state, impacts) => {
          for (const obstacle of state.obstacles) {
            if (touchesBeam(box, obstacle, state)) breakSteveBlock(state, runtime, obstacle, impacts, 'fill');
          }
        },
      });
      events.push({ type: 'steve_command', ...origin, detail: 'fill' });
      return STEVE.fill.preview + 0.23;
    }

    const targets = sim.obstacles.filter((obstacle) => safeTarget(sim, obstacle, true) &&
      touchesBeam(box, obstacle, sim));
    runtime.steveMining = targets;
    runtime.steveCracks = targets.map((obstacle) => ({
      ...positionOf(obstacle, sim), w: obstacle.w, h: obstacle.h, at: sim.time,
    }));
    addEffect(runtime, 'crystal', box, STEVE.pickaxe.crack, STEVE.pickaxe.duration - STEVE.pickaxe.crack, undefined, {
      material: 'steve-pickaxe', targetable: () => false,
      onStart: (state, impacts) => {
        for (const target of targets) breakSteveBlock(state, runtime, target, impacts, 'mine');
        runtime.steveMining = undefined;
      },
    });
    events.push({ type: 'steve_pickaxe', ...origin });
    return STEVE.pickaxe.duration;
  }

  const spec = STEVE.tnt;
  if (creative) {
    const { left, right, top } = getSteveViewport(sim);
    for (const [sector, offset] of [0.26, 0.54, 0.83].entries()) {
      const start = point(left + (right - left) * offset, top + 44);
      const end = point(start.x, spec.body);
      addEffect(runtime, 'fire', shape(start, end, spec.body), 0, STEVE.summon.fall, (t) => circle(mix(start, end, t ** 1.38), spec.body),
        { material: 'steve-summon', targetable: () => false, onEnd: (at) => armSteveTnt(runtime, at, sector) });
    }
    events.push({ type: 'steve_command', ...origin, detail: 'summon' });
    return STEVE.summon.fall + spec.fuse + 0.12;
  }

  const end = point(origin.x + meters(spec.reach) - spec.body, spec.body);
  const touchdown = point(origin.x + (end.x - origin.x) * spec.bounceAt, 0);
  const canBounce = !terrainAt(touchdown, sim);
  addEffect(runtime, 'fire', shape(origin, end, spec.body), delay, spec.travel, (t) => {
    const x = mix(origin, end, t).x;
    if (t <= spec.bounceAt) {
      const u = t / spec.bounceAt;
      return circle(point(x, origin.y * (1 - u) + spec.body * u + 396 * u * (1 - u)), spec.body);
    }
    const u = (t - spec.bounceAt) / (1 - spec.bounceAt);
    return circle(point(x, spec.body + (canBounce ? 132 * u * (1 - u) : -86 * u * u)), spec.body);
  }, {
    material: 'steve-tnt', pierces: false,
    onHit: () => {},
    onEnd: (at) => armSteveTnt(runtime, at),
  });
  events.push({ type: 'steve_tnt', ...origin });
  return spec.travel + spec.fuse + 0.12;
}

function launchMarioObstacle(
  sim: SimulationState, runtime: SignatureRuntime, obstacle: Obstacle, events: GameEvent[], detail?: string,
): boolean {
  if (obstacle.destroyed || !isDestructibleObstacle(obstacle, true)) return false;
  const at = positionOf(obstacle, sim);
  const snapshot = { ...obstacle, y: at.y - obstacle.h / 2, moveAmpY: 0 };
  markDestroyed(sim, obstacle, events, false);
  (runtime.marioLaunches ??= []).push({ obstacle: snapshot, at: sim.time, vx: 195 + Math.min(150, sim.speed * 0.28), spin: 12 });
  events.push({ type: 'mario_launch', ...at, detail });
  return true;
}

function castMario(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const powered = sim.invincibleTimer > 0;
  if (slot === 'F') {
    const { reach, radius, delay: stagger, travel, drop, coinEnergy } = MARIO.fire;
    const count = powered ? 3 : 2;
    const r = powered ? radius * 1.5 : radius;
    for (let i = 0; i < count; i++) {
      const end = point(origin.x + meters(reach) - r, r);
      const bounceCount = i === 0 ? 3 : 4;
      const peak = powered ? 38 + i * 29 : 24 + i * 12;
      addEffect(runtime, 'fire', shape(origin, end, r), powered ? 0 : i * stagger, travel + i * 0.025, (t, state) => {
        const x = mix(origin, end, t).x;
        if (t < drop) return circle(point(x, r + Math.max(10, origin.y - r) * (1 - (t / drop) ** 1.45)), r);
        const bounce = marioFireBounce(t, bounceCount);
        const lastGround = mix(origin, end, drop + Math.floor(bounce) * (1 - drop) / (bounceCount - 1));
        if (terrainAt(lastGround, state)) return null;
        const u = bounce % 1;
        return circle(point(x, r + 4 * peak * u * (1 - u)), r);
      }, {
        material: powered ? 'mario-rainbow-fire' : 'mario-fire', pierces: true,
        onHit: (target, state, _at, impacts) => {
          if (!breakObstacle(state, target, impacts, false, true)) return;
          state.energy = Math.min(state.maxEnergy, state.energy + coinEnergy);
          const coin = positionOf(target, state);
          (runtime.marioCoins ??= []).push({ ...coin, at: state.time });
          impacts.push({ type: 'mario_coin', ...coin, detail: '+100' });
        },
      });
    }
    events.push({ type: 'mario_fire', ...origin });
    return travel + (count - 1) * (0.025 + (powered ? 0 : stagger));
  }

  const { reach, radius, travel, dive, blast, wave } = MARIO.shell;
  const { width, height } = sim.viewport ?? { width: 960, height: 540 };
  const frame = getPlayfieldFrame(width, height, sim.player.x);
  const maxY = frame.groundScreenY / frame.scale;
  const r = powered ? radius * MARIO.star.shellScale : radius;
  const start = point(origin.x, powered ? 66 : 24);
  const end = point(Math.max(origin.x + meters(reach), powered ? frame.cameraX + width / frame.scale : 0) - r, start.y);
  let hits = 0;
  const launch = (target: Obstacle, state: SimulationState, impacts: GameEvent[]) => {
    const label = ['+200', '+400', '+800', '1-UP!'][Math.min(hits, 3)];
    if (launchMarioObstacle(state, runtime, target, impacts, label)) hits++;
  };
  addEffect(runtime, 'fire', shape(start, end, r), delay, travel, (t) => circle(mix(start, end, t), r), {
    material: powered ? 'mario-mega' : 'mario-shell',
    targetable: (target) => getObstacleDynamicY(target, sim.time) < maxY,
    stopsOn: !powered ? marioShellStops : undefined,
    onHit: (target, state, _at, impacts) => {
      if (powered || !marioShellStops(target)) launch(target, state, impacts);
    },
    onEnd: powered ? undefined : (at) => {
      const landing = point(at.x + 22, Math.max(44, at.y * 0.44));
      addEffect(runtime, 'fire', shape(at, landing, r), 0, dive, (t) =>
        circle(point(mix(at, landing, t).x, Math.max(26, mix(at, landing, t).y) + 82 * Math.sin(Math.PI * t)), r), {
        material: 'mario-dive', targetable: () => false,
        onEnd: (impact, state, impacts) => {
          const pulse = circle(impact, meters(blast));
          const targets = state.obstacles.filter((target) => !target.destroyed && isDestructibleObstacle(target, true) &&
            Number.isFinite(contactAt(pulse, target.x, getObstacleDynamicY(target, state.time), target.w, target.h)));
          targets.sort((a, b) => a.x - b.x);
          for (const target of targets) launch(target, state, impacts);
          state.shakeTrauma = Math.max(0.55, state.shakeTrauma);
          impacts.push({ type: 'mario_wave', ...impact });
          addEffect(runtime, 'impact', pulse, 0, wave, undefined, { material: 'mario-wave', targetable: () => false });
        },
      });
    },
  });
  events.push({ type: 'mario_shell', ...start, detail: powered ? 'mega' : undefined });
  return travel + (powered ? 0 : dive + 0.17);
}

function toonLuffyObstacle(
  sim: SimulationState, runtime: SignatureRuntime, target: Obstacle, events: GameEvent[], launch: boolean,
): boolean {
  if (target.destroyed || !isDestructibleObstacle(target, true)) return false;
  const center = positionOf(target, sim);
  const obstacle = { ...target, y: center.y - target.h * 0.5, moveAmpY: 0 };
  markDestroyed(sim, target, events, false);
  (runtime.luffyToonHits ??= []).push({ obstacle, at: sim.time, launch });
  events.push({ type: 'luffy_toon', ...center, detail: launch ? 'bounce' : 'flatten' });
  return true;
}

function distortGojoTrap(
  sim: SimulationState, runtime: SignatureRuntime, target: Obstacle, mode: GojoDistortion['mode'], focus: Point,
): void {
  const center = positionOf(target, sim);
  const artwork = { ...target, y: center.y - target.h * 0.5, moveAmpY: 0 };
  (runtime.gojoDistortions ??= []).push({ target, artwork, at: sim.time, playerX: sim.player.x, ...focus, mode });
}

function eraseGojoTrap(sim: SimulationState, target: Obstacle, events: GameEvent[], detail: string, at = positionOf(target, sim)): void {
  if (target.destroyed || !isDestructibleObstacle(target, true)) return;
  markDestroyed(sim, target, events, false);
  events.push({ type: 'gojo_skill', ...at, w: target.w, h: target.h, detail });
}

function freezeGojoTrap(sim: SimulationState, runtime: SignatureRuntime, target: Obstacle): boolean {
  if (!isDestructibleObstacle(target, true)) return false;
  if (!target.destroyed && !runtime.gojoDistortions?.some((entry) => entry.target === target)) {
    distortGojoTrap(sim, runtime, target, 'freeze', positionOf(target, sim));
  }
  return true;
}

function advanceGojo(sim: SimulationState, runtime: SignatureRuntime, dt: number, events: GameEvent[]): void {
  const blue = runtime.effects.find((effect) => effect.material === 'gojo-blue');
  if (runtime.gojoDistortions?.length) {
    runtime.gojoDistortions = runtime.gojoDistortions.filter((entry) => {
      const elapsed = sim.time - entry.at;
      if (entry.mode === 'launch') return elapsed < GOJO.red.launch;
      if (entry.target.destroyed) return false;
      if (entry.mode === 'pull' && blue) {
        entry.x = blue.shape.to.x;
        entry.y = blue.shape.to.y;
      }
      if (entry.mode === 'freeze' && entry.target.moveAmpY) {
        entry.target.motionLag = (entry.target.motionLag ?? 0) + dt * 0.9;
      }
      if (elapsed + 0.000001 < (entry.mode === 'pull' ? GOJO.blue.pull : GOJO.domain.freeze)) return true;
      const x = entry.x + (entry.mode === 'freeze' ? (sim.player.x - entry.playerX) * 0.9 : 0);
      eraseGojoTrap(sim, entry.target, events, 'blue-dust', point(x, entry.y));
      return false;
    });
  }
  if (sim.invincibleTimer <= 0) return;
  const guard = circle(playerCenter(sim), GOJO.domain.guard);
  for (const target of sim.obstacles) {
    if (safeTarget(sim, target, true) &&
        Number.isFinite(contactAt(guard, target.x, getObstacleDynamicY(target, sim.time), target.w, target.h))) {
      freezeGojoTrap(sim, runtime, target);
    }
  }
}

function castGojo(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const domain = sim.invincibleTimer > 0;
  if (slot === 'F' && !domain) {
    const { reach, travel, radius, pull } = GOJO.blue;
    const start = point(origin.x, Math.max(31, origin.y));
    const end = point(start.x + meters(reach) - radius, start.y);
    addEffect(runtime, 'sphere', shape(start, end, radius), 0, travel, (t) => {
      const tip = mix(start, end, t);
      return circle(point(tip.x, tip.y + 14 * Math.sin(t * Math.PI)), radius);
    }, {
      material: 'gojo-blue',
      targetable: (target) => target.x + target.w > start.x,
      onHit: (target, state, at) => {
        if (!runtime.gojoDistortions?.some((entry) => entry.target === target)) distortGojoTrap(state, runtime, target, 'pull', at);
      },
    });
    events.push({ type: 'gojo_skill', ...start, detail: 'blue' });
    return travel + pull;
  }

  const { width, height } = sim.viewport ?? { width: 960, height: 540 };
  const frame = getPlayfieldFrame(width, height, sim.player.x);
  const roof = frame.groundScreenY / frame.scale;
  if (slot === 'F') {
    const { reach, travel, wave, radius } = GOJO.red;
    const start = point(origin.x, Math.max(53, origin.y));
    const burst = point(start.x + meters(3.5), start.y);
    const end = point(start.x + meters(reach) - radius, start.y);
    addEffect(runtime, 'sphere', shape(start, burst, 28), 0, travel, (t) => circle(mix(start, burst, t), 28), {
      material: 'gojo-red',
      targetable: () => false,
      onEnd: (at, state, impacts) => {
        state.shakeTrauma = Math.max(state.shakeTrauma, 0.62);
        impacts.push({ type: 'gojo_skill', ...at, detail: 'red-burst' });
        addEffect(runtime, 'sphere', shape(at, end, radius), 0, wave, (t) => circle(mix(at, end, t), radius), {
          material: 'gojo-reversal',
          targetable: (target) => target.x + target.w > start.x && getObstacleDynamicY(target, state.time) < roof,
          onHit: (target, current, _hit, hits) => {
            distortGojoTrap(current, runtime, target, 'launch', positionOf(target, current));
            eraseGojoTrap(current, target, hits, 'red-hit');
          },
        });
      },
    });
    events.push({ type: 'gojo_skill', ...start, detail: 'red' });
    return travel + wave + 0.035;
  }

  const { reach, radius: base, travel, poweredTravel } = GOJO.purple;
  const radius = domain ? Math.max(base * 2, roof * 0.44) : base;
  const length = Math.max(meters(reach), domain ? frame.cameraX + width / frame.scale - origin.x : 0);
  const start = point(origin.x, Math.max(domain ? radius * 0.78 : 59, origin.y + 15));
  const end = point(start.x + length - radius, start.y);
  const duration = domain ? poweredTravel : travel;
  addEffect(runtime, 'sphere', shape(start, end, radius), delay, duration, (t) => circle(mix(start, end, t), radius), {
    material: domain ? 'gojo-purple-max' : 'gojo-purple',
    pitSweep: true,
    targetable: (target) => target.x + target.w > start.x && getObstacleDynamicY(target, sim.time) < roof,
    onHit: (target, state, _at, impacts) => eraseGojoTrap(state, target, impacts, 'purple-dust'),
    onStart: (state, impacts) => {
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.66);
      impacts.push({ type: 'gojo_skill', ...start, detail: 'purple' });
    },
  });
  if (domain) {
    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.78);
    events.push({ type: 'gojo_skill', ...start, detail: 'purple-max' });
  } else {
    events.push({ type: 'gojo_skill', ...start, detail: 'merge' });
  }
  return duration;
}

function breakSasukeTrap(sim: SimulationState, target: Obstacle, events: GameEvent[], detail: string): boolean {
  if (target.destroyed || !isDestructibleObstacle(target, true)) return false;
  const center = positionOf(target, sim);
  markDestroyed(sim, target, events, false);
  events.push({ type: 'sasuke_skill', ...center, w: target.w, h: target.h, detail });
  return true;
}

function castSasuke(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const armored = sim.invincibleTimer > 0;
  const { width, height } = sim.viewport ?? { width: 960, height: 540 };
  const frame = getPlayfieldFrame(width, height, sim.player.x);
  const roof = frame.groundScreenY / frame.scale;
  const burn = (target: Obstacle, state: SimulationState, _at: Point, impacts: GameEvent[]) =>
    breakSasukeTrap(state, target, impacts, 'burn');
  const arc = (target: Obstacle, state: SimulationState, _at: Point, impacts: GameEvent[]) =>
    breakSasukeTrap(state, target, impacts, 'armor-hit');

  if (slot === 'F' && !armored) {
    const { reach, radius, life, chain, chainRadius, chainLife } = SASUKE.spear;
    const start = point(origin.x, Math.max(37, origin.y));
    const end = point(start.x + meters(reach), start.y);
    const corridor = shape(start, end, radius);
    let first: Obstacle | undefined;
    let earliest = Infinity;
    for (const target of sim.obstacles) {
      if (!safeTarget(sim, target, true) || target.x >= end.x || target.x + target.w <= start.x) continue;
      const at = contactAt(corridor, target.x, getObstacleDynamicY(target, sim.time), target.w, target.h);
      if (at < earliest || (at === earliest && Number.isFinite(at) && target.x < (first?.x ?? Infinity))) {
        earliest = at;
        first = target;
      }
    }
    const center = first ? positionOf(first, sim) : end;
    const tip = point(Math.min(center.x, end.x), center.y);
    addEffect(runtime, 'lightning', shape(start, tip, radius), 0, life, undefined,
      { material: 'sasuke-spear', targetable: () => false });
    events.push({ type: 'sasuke_skill', ...start, detail: 'chidori' });
    if (!first || !breakSasukeTrap(sim, first, events, 'chidori-hit')) return life;
    const nearby = sim.obstacles.filter((target) => safeTarget(sim, target, true) && target.x + target.w > origin.x)
      .map((target) => {
        const at = positionOf(target, sim);
        return { target, at, distance: Math.hypot(at.x - center.x, at.y - center.y) };
      })
      .filter((target) => target.distance < chainRadius)
      .sort((a, b) => a.distance - b.distance || a.target.x - b.target.x)
      .slice(0, chain);
    for (const { target, at } of nearby) {
      breakSasukeTrap(sim, target, events, 'chidori-hit');
      addEffect(runtime, 'lightning', shape(center, at, 9), 0, chainLife, undefined,
        { material: 'sasuke-chain', targetable: () => false });
    }
    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.23);
    return life;
  }

  if (slot === 'F') {
    const { reach, radius, travel, charge } = SASUKE.sword;
    const start = point(origin.x, Math.max(58, origin.y));
    const end = point(start.x + meters(reach) - radius, start.y);
    addEffect(runtime, 'slash', shape(start, end, radius), charge, travel, (t) => {
      const head = mix(start, end, 1 - (1 - t) ** 2);
      return circle(point(head.x, head.y + 33 * Math.sin(t * Math.PI)), radius);
    }, {
      material: 'sasuke-crescent',
      targetable: (target) => getObstacleDynamicY(target, sim.time) < Math.min(roof, 235),
      onHit: arc,
    });
    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.32);
    events.push({ type: 'sasuke_skill', ...start, detail: 'sword' });
    return charge + travel;
  }

  if (!armored) {
    const { reach, duration, gaze, drift } = SASUKE.flame;
    const castX = sim.player.x;
    const halfHeight = Math.max(135, roof * 0.5);
    const zone = (dx: number) => shape(point(origin.x + dx, halfHeight), point(origin.x + dx + meters(reach), halfHeight), halfHeight);
    addEffect(runtime, 'fire', zone(0), 0, duration, (_t, state) => zone((state.player.x - castX) * drift),
      { material: 'sasuke-amaterasu', onHit: burn });
    addEffect(runtime, 'shadow', circle(origin, 26), 0, gaze, undefined,
      { material: 'sasuke-gaze', targetable: () => false });
    events.push({ type: 'sasuke_skill', ...origin, detail: 'amaterasu' });
    return duration;
  }

  const { travel, radius, wake } = SASUKE.arrow;
  const edge = (state: SimulationState) => {
    const view = state.viewport ?? { width, height };
    const camera = getPlayfieldFrame(view.width, view.height, state.player.x);
    return { right: Math.max(origin.x + radius, camera.cameraX + view.width / camera.scale), top: camera.groundScreenY / camera.scale };
  };
  const start = point(origin.x, Math.max(80, origin.y + 35));
  let visible = edge(sim);
  addEffect(runtime, 'lightning', shape(start, point(visible.right - radius, start.y), radius), delay, travel, (t, state) => {
    visible = edge(state);
    return circle(mix(start, point(visible.right - radius, start.y), t), radius);
  }, {
    material: 'sasuke-arrow',
    targetable: (target) => getObstacleDynamicY(target, sim.time) < visible.top && target.x + target.w > start.x,
    onHit: arc,
    onStart: (state, impacts) => {
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.55);
      impacts.push({ type: 'sasuke_skill', ...start, detail: 'indra' });
    },
    onEnd: (at, state) => {
      const view = edge(state);
      const zap = shape(point(start.x, view.top * 0.5), point(view.right, view.top * 0.5), view.top * 0.5);
      addEffect(runtime, 'lightning', zap, 0, wake, undefined, { material: 'sasuke-voltage', onHit: arc });
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.71);
    },
  });
  return travel + wake;
}

function narutoWindStops(target: Obstacle): boolean {
  return target.kind === 'overhead_beam' || target.kind === 'block' || target.kind === 'triple_spike' ||
    target.kind === 'tall_spike' || (target.kind === 'sawblade' && Math.max(target.w, target.h) >= 80);
}

function narutoTailStrike(sim: SimulationState, runtime: SignatureRuntime, target: Obstacle, events: GameEvent[]): boolean {
  if (target.destroyed || !isDestructibleObstacle(target, true)) return false;
  const at = positionOf(target, sim);
  markDestroyed(sim, target, events, false);
  (runtime.narutoTailHits ??= []).push({ ...at, at: sim.time });
  events.push({ type: 'naruto_chakra', ...at, detail: 'naruto-tail' });
  return true;
}

function castNaruto(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const powered = sim.invincibleTimer > 0;
  if (slot === 'F') {
    const { reach, massiveReach, radius, charge, travel, pull, blast, burst, smoke } = NARUTO.rasengan;
    const size = powered ? radius * 3 : radius;
    const start = point(origin.x + 5, Math.max(powered ? 54 : 26, origin.y));
    const end = point(origin.x + meters(powered ? massiveReach : reach) - size, start.y);
    const puff = (at: Point, cues: GameEvent[]) => {
      addEffect(runtime, 'shadow', circle(at, powered ? 42 : 24), 0, smoke, undefined,
        { material: 'naruto-smoke', gear: powered, targetable: () => false });
      cues.push({ type: 'naruto_chakra', ...at, detail: 'naruto-smoke' });
    };
    puff(start, events);
    let impacted = false;
    addEffect(runtime, 'shadow', shape(start, end, size), charge, travel, (t) => {
      const p = mix(start, end, 1 - (1 - t) ** 1.24);
      return circle(point(p.x, p.y + 15 * Math.sin(t * Math.PI)), size);
    }, {
      material: powered ? 'naruto-massive' : 'naruto-clone',
      pierces: powered,
      targetable: (target) => target.x + target.w > origin.x - 8,
      onHit: (target, state, at, events) => {
        impacted = true;
        if (!powered) runtime.ignored.add(target.id);
        if (powered && breakObstacle(state, target, events, true, true)) {
          events.push({ type: 'naruto_chakra', ...at, detail: 'naruto-rasengan-hit' });
        }
      },
      onEnd: (at, _state, cues) => {
        if (powered || !impacted) {
          puff(at, cues);
          return;
        }
        addEffect(runtime, 'impact', circle(at, blast), pull, burst, (t) => circle(at, blast * (0.32 + 0.68 * Math.min(1, t * 2.5))), {
          material: 'naruto-rasengan-burst',
          onStart: (state, events) => {
            puff(at, events);
            state.shakeTrauma = Math.max(state.shakeTrauma, 0.48);
            events.push({ type: 'naruto_chakra', ...at, detail: 'naruto-rasengan-burst' });
          },
        });
      },
    });
    return charge + travel + (powered ? 0 : pull + 0.15);
  }

  const { width, height } = sim.viewport ?? { width: 960, height: 540 };
  const frame = getPlayfieldFrame(width, height, sim.player.x);
  const start = point(origin.x, Math.max(powered ? 58 : 46, origin.y));
  const spec = powered ? NARUTO.bomb : NARUTO.wind;
  const limit = powered ? frame.cameraX + width / frame.scale : origin.x + meters(NARUTO.wind.reach);
  const roof = frame.groundScreenY / frame.scale;
  const end = point(Math.max(start.x, limit - spec.radius), start.y);
  addEffect(runtime, 'arc', shape(start, end, spec.radius), delay, spec.travel,
    (t) => circle(mix(start, end, t), spec.radius), {
      material: powered ? 'naruto-bomb' : 'naruto-wind',
      targetable: (target) => getObstacleDynamicY(target, sim.time) < (powered ? roof : Math.min(roof, 245)),
      pierces: !powered,
      stopsOn: powered ? undefined : narutoWindStops,
      onHit: (target, state, _at, events) => {
        if (!powered && !narutoWindStops(target)) breakObstacle(state, target, events);
      },
      onEnd: (at, state, events) => {
        if (powered) {
          const current = state.viewport ?? { width, height };
          const visible = getPlayfieldFrame(current.width, current.height, state.player.x);
          const right = visible.cameraX + current.width / visible.scale;
          const top = visible.groundScreenY / visible.scale;
          const left = state.player.x + state.player.size * 0.5;
          for (const target of state.obstacles) {
            const y = getObstacleDynamicY(target, state.time);
            if (target.x < right && target.x + target.w > left && y < top && y + target.h > 0) {
              breakObstacle(state, target, events, true, true);
            }
          }
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.91);
          events.push({ type: 'naruto_chakra', ...at, detail: 'naruto-bomb-blast' });
          addEffect(runtime, 'impact', shape(at, point(Math.max(at.x, right), at.y), 160), 0, NARUTO.bomb.blast, undefined,
            { material: 'naruto-bomb-blast', targetable: () => false });
          return;
        }
        const { domeStart, domeRadius, blastDuration } = NARUTO.wind;
        const center = point(at.x, Math.max(45, Math.min(110, at.y)));
        events.push({ type: 'naruto_chakra', ...center, detail: 'naruto-vortex' });
        addEffect(runtime, 'impact', circle(center, domeStart), 0, blastDuration,
          (t) => circle(center, domeStart + (domeRadius - domeStart) * (1 - (1 - t) ** 2.6)),
          { material: 'naruto-vortex', onHit: (target, state, _at, impacts) => { breakObstacle(state, target, impacts, true, true); } });
      },
    });
  return spec.travel + (powered ? 0.21 : NARUTO.wind.blastDuration);
}

function cutTanjiro(
  sim: SimulationState, runtime: SignatureRuntime, target: Obstacle, events: GameEvent[], fire: boolean, thread = false,
): boolean {
  if (target.destroyed || !isDestructibleObstacle(target, true)) return false;
  const at = positionOf(target, sim);
  markDestroyed(sim, target, events, false);
  const opening = runtime.tanjiroThreads?.find((line) => line.target === target && line.severedAt === undefined);
  if (opening) opening.severedAt = sim.time;
  else if (thread) (runtime.tanjiroThreads ??= []).push({ target, at: sim.time, fire, mode: 'guard', severedAt: sim.time });
  events.push({ type: 'tanjiro_cut', ...at, w: target.w, h: target.h, detail: fire ? 'sun' : 'water' });
  return true;
}

function advanceTanjiroMark(sim: SimulationState, runtime: SignatureRuntime, events: GameEvent[]): void {
  const marked = sim.invincibleTimer > 0;
  if (runtime.tanjiroThreads?.length) {
    runtime.tanjiroThreads = runtime.tanjiroThreads.filter((thread) => thread.severedAt !== undefined
      ? sim.time - thread.severedAt < TANJIRO.thread.sever
      : !thread.target.destroyed && (thread.mode === 'guard' ? marked : sim.time - thread.at < TANJIRO.wheel.charge + 0.04));
  }
  if (!marked) return;
  const center = playerCenter(sim);
  const detect = circle(center, TANJIRO.mark.detect);
  const guard = circle(center, TANJIRO.mark.guard);
  const threads = runtime.tanjiroThreads ??= [];
  for (const target of sim.obstacles) {
    if (!safeTarget(sim, target, true)) continue;
    const y = getObstacleDynamicY(target, sim.time);
    if (!Number.isFinite(contactAt(detect, target.x, y, target.w, target.h))) continue;
    let thread = threads.find((line) => line.target === target && line.mode === 'guard');
    if (!thread) {
      thread = { target, at: sim.time, fire: true, mode: 'guard' };
      threads.push(thread);
    }
    if (sim.time - thread.at >= TANJIRO.thread.warning &&
        Number.isFinite(contactAt(guard, target.x, y, target.w, target.h))) {
      cutTanjiro(sim, runtime, target, events, true, true);
    }
  }
  runtime.tanjiroThreads = threads.filter((thread) => thread.mode === 'wheel' || thread.severedAt !== undefined ||
    Number.isFinite(contactAt(detect, thread.target.x, getObstacleDynamicY(thread.target, sim.time), thread.target.w, thread.target.h)));
}

function castTanjiro(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number,
): number {
  const fire = sim.invincibleTimer > 0;
  if (slot === 'F') {
    const { reach, sunReach, radius, sunRadius, charge, travel, wake } = TANJIRO.wheel;
    const size = fire ? sunRadius : radius;
    const low = point(origin.x, Math.max(32, origin.y - 9));
    const right = low.x + meters(fire ? sunReach : reach);
    const end = point(right - size, low.y);
    const band = shape(point(low.x, low.y + 12), point(right, low.y + 12), size);
    const opening = !fire ? sim.obstacles.reduce<Obstacle | undefined>((nearest, target) =>
      safeTarget(sim, target, true) && touchesBeam(band, target, sim) &&
      (!nearest || target.x < nearest.x) ? target : nearest, undefined) : undefined;
    if (opening) (runtime.tanjiroThreads ??= []).push({ target: opening, at: sim.time, fire: false, mode: 'wheel' });
    addEffect(runtime, fire ? 'fire' : 'water', shape(low, end, size), charge, travel, (t) =>
      circle(point(mix(low, end, t).x, low.y + Math.sin(t * Math.PI) * (fire ? 34 : 22)), size), {
        material: fire ? 'tanjiro-waltz' : 'tanjiro-wheel',
        targetable: fire ? (target) => getObstacleDynamicY(target, sim.time) < low.y + size * 1.75 : undefined,
        onStart: (state, events) => { if (opening) cutTanjiro(state, runtime, opening, events, false); },
        onHit: (target, state, _at, events) => { cutTanjiro(state, runtime, target, events, fire); },
        onEnd: fire ? () => addEffect(runtime, 'fire', shape(point(low.x, 5), point(right, 5), size), 0, wake, undefined,
          { material: 'tanjiro-scorch', targetable: () => false }) : undefined,
      });
    return charge + travel;
  }

  const { reach, travel, radius, height, amplitude, splash } = TANJIRO.dragon;
  const size = radius * (fire ? 2 : 1);
  const { width, height: screenH } = sim.viewport ?? { width: 960, height: 540 };
  const frame = getPlayfieldFrame(width, screenH, sim.player.x);
  const maxY = fire ? frame.groundScreenY / frame.scale : Math.min(210, frame.groundScreenY / frame.scale);
  const endSize = size * 1.19;
  const span = Math.max(meters(reach), fire ? frame.cameraX + width / frame.scale - origin.x : 0);
  const base = height + Math.max(0, origin.y - 24) * 0.27;
  const source = point(origin.x, base);
  const end = point(origin.x + span - endSize, base);
  addEffect(runtime, fire ? 'fire' : 'water', shape(source, end, endSize), delay, travel, (t) =>
    circle(point(mix(source, end, t).x, base + Math.sin(t * Math.PI * 4) * amplitude), size * (1 + 0.19 * t)), {
      material: fire ? 'tanjiro-sun-dragon' : 'tanjiro-water-dragon',
      targetable: (target) => getObstacleDynamicY(target, sim.time) < maxY,
      onHit: (target, state, _at, events) => { cutTanjiro(state, runtime, target, events, fire); },
      onEnd: (at, state, events) => {
        state.shakeTrauma = Math.max(state.shakeTrauma, fire ? 0.66 : 0.36);
        events.push({ type: 'tanjiro_cut', ...at, detail: fire ? 'sun-burst' : 'water-burst' });
        addEffect(runtime, 'impact', circle(at, endSize * 1.16), 0, splash, undefined,
          { material: fire ? 'tanjiro-sunburst' : 'tanjiro-foam', targetable: () => false });
      },
    });
  return travel + 0.18;
}

function castLuffy(
  sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number, events: GameEvent[],
): number {
  const gear = sim.invincibleTimer > 0;
  if (slot === 'F' && !gear) {
    const { reach, punchCount, burst, hold, width } = LUFFY.jet;
    const lanes = [16, 86, 46, 110, 23, 67, 48];
    for (let i = 0; i < punchCount; i++) {
      const y = Math.max(16, origin.y - 24 + lanes[i]);
      const end = point(origin.x + meters(reach), y);
      const band = shape(point(origin.x - 8, y), end, width);
      const r = 16 + i % 3 * 2;
      const windup = 0.012 + (burst - 0.012) * i / (punchCount - 1);
      addEffect(runtime, 'fist', shape(origin, end, r), windup, hold, (t) => {
        const reachRatio = 1 - Math.abs(2 * t - 1) ** 2.2;
        return circle(mix(origin, point(end.x - r, y), reachRatio), r);
      }, {
        material: 'luffy-gatling', targetable: () => false,
        onStart: (state, impacts) => {
          for (const target of state.obstacles) {
            if (!touchesBeam(band, target, state)) continue;
            if (breakObstacle(state, target, impacts, true, true)) {
              impacts.push({ type: 'luffy_punch', ...positionOf(target, state), detail: 'hit' });
            }
          }
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.13);
          impacts.push({ type: 'rubber_release', ...origin });
        },
      });
    }
    return burst + hold;
  }

  if (slot === 'F') {
    const { reach, radius, height, travel } = LUFFY.whip;
    const end = point(origin.x + meters(reach) - radius, Math.max(43, origin.y));
    addEffect(runtime, 'fist', shape(origin, end, radius), 0, travel, (t) => {
      const at = mix(origin, end, 1 - (1 - t) ** 2.4);
      return circle(point(at.x, at.y + 24 * Math.sin(t * Math.PI)), radius);
    }, {
      material: 'luffy-whip', gear: true,
      targetable: (target) => getObstacleDynamicY(target, sim.time) < origin.y + height,
      onHit: (target, state, _at, impacts) => {
        if (toonLuffyObstacle(state, runtime, target, impacts, false)) state.shakeTrauma = Math.max(state.shakeTrauma, 0.31);
      },
    });
    events.push({ type: 'luffy_punch', ...origin, detail: 'whip' });
    return travel;
  }

  if (gear) {
    const { travel, radius, linger } = LUFFY.lightning;
    const edge = (state: SimulationState) => {
      const { width, height } = state.viewport ?? { width: 960, height: 540 };
      const frame = getPlayfieldFrame(width, height, state.player.x);
      return { x: Math.max(origin.x, frame.cameraX + width / frame.scale - radius), top: frame.groundScreenY / frame.scale };
    };
    const lead = point(origin.x, Math.max(69, origin.y + 20));
    addEffect(runtime, 'lightning', shape(lead, point(edge(sim).x, lead.y), radius), delay, travel,
      (t, state) => circle(mix(lead, point(edge(state).x, lead.y), t), radius), {
        material: 'luffy-kaminari', gear: true,
        targetable: (target) => getObstacleDynamicY(target, sim.time) < edge(sim).top,
        onStart: (state, impacts) => {
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.43);
          impacts.push({ type: 'luffy_lightning', ...lead, detail: 'throw' });
        },
        onHit: (target, state, _at, impacts) => toonLuffyObstacle(state, runtime, target, impacts, true),
        onEnd: (at, state, impacts) => {
          state.shakeTrauma = Math.max(state.shakeTrauma, 0.68);
          impacts.push({ type: 'luffy_lightning', ...at, detail: 'impact' });
          addEffect(runtime, 'impact', circle(at, 134), 0, linger, undefined, { material: 'luffy-thunder', targetable: () => false });
        },
      });
    return travel + 0.16;
  }

  const { reach, outbound, recoil, radius, blast, linger } = LUFFY.roc;
  const duration = outbound + recoil;
  const apex = outbound / duration;
  const end = point(origin.x + meters(reach) - radius, Math.max(54, origin.y + 13));
  addEffect(runtime, 'fist', shape(origin, end, radius), delay, duration, (t, state) => {
    if (t <= apex) {
      const forward = t / apex;
      return circle(mix(origin, end, forward ** 1.38), radius);
    }
    const p = state.player;
    const shoulder = point(p.x + p.size * 0.78, p.y + p.height * 0.60);
    const back = (t - apex) / (1 - apex);
    const at = mix(end, shoulder, back ** 0.85);
    return circle(at, radius * (1 - 0.82 * back));
  }, {
    material: 'luffy-roc', strikeEnd: apex,
    onStart: (_state, impacts) => impacts.push({ type: 'luffy_punch', ...origin, detail: 'roc' }),
    onHit: (target, state, _at, impacts) => {
      if (breakObstacle(state, target, impacts)) impacts.push({ type: 'luffy_punch', ...positionOf(target, state), detail: 'hit' });
    },
  });
  const pulse = circle(end, meters(blast));
  addEffect(runtime, 'impact', pulse, delay + outbound, linger, undefined, {
    material: 'luffy-impact', targetable: () => false,
    onStart: (state, impacts) => {
      for (const target of state.obstacles) {
        if (Number.isFinite(contactAt(pulse, target.x, getObstacleDynamicY(target, state.time), target.w, target.h))) {
          breakObstacle(state, target, impacts);
        }
      }
      state.shakeTrauma = Math.max(state.shakeTrauma, 0.79);
      impacts.push({ type: 'haki_impact', ...end });
    },
  });
  return outbound + Math.max(recoil, linger);
}

function castSecondWave(sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, origin: Point, delay: number): number {
  const isF = slot === 'F';
  const powered = sim.invincibleTimer > 0;
  const aim = (distance: number, dy = 0) => point(origin.x + meters(distance), origin.y + dy);
  const band = (style: EffectStyle, end: Point, at: number, radius = 14, start = origin, targetable?: (o: Obstacle) => boolean, material?: ShowcaseMaterial) =>
    addEffect(runtime, style, shape(start, end, radius), at, 0.14, undefined, { targetable, material });
  const markHit = (target: Obstacle, state: SimulationState, at: Point, events: GameEvent[]) => {
    runtime.mark ??= { ...at, expires: state.time + 6 };
    breakObstacle(state, target, events);
  };

  switch (runtime.skinId) {
    case 'dan-brawler':
      if (!isF) {
        const end = point(meters(ULTIMATE_SHOWCASE['dan-brawler'].reach) - 30, 35);
        dash(sim, runtime, [end], delay, 0.32, 105, 30, true);
        return 0.58;
      }
      for (let i = 0; i < 3; i += 1) {
        band('fist', aim(4), i * 0.15, 20, origin);
      }
      if (powered) band('impact', point(aim(6).x, 12), 0.43, 28, point(origin.x, 12));
      return 0.58;
    case 'cyber-agent':
      if (isF) {
        const closest = sim.obstacles.filter((o) => safeTarget(sim, o, true) && o.x >= origin.x && o.x - origin.x <= meters(18))
          .sort((a, b) => a.x - b.x)[0];
        const endpoint = closest ? positionOf(closest, sim) : aim(18);
        runtime.mark = null;
        for (let i = -1; i <= 1; i += 1) {
          shot(runtime, 'bolt', point(origin.x, origin.y + 28 * i), endpoint, 13, (i + 1) * 0.14, 0.36, { pierces: true, onHit: markHit });
        }
        return 0.65;
      }
      {
        const mark = takeMark(runtime);
        const limit = aim(ULTIMATE_SHOWCASE['cyber-agent'].reach).x;
        const at = mark && mark.x >= origin.x && mark.x <= limit ? mark : point(limit, 0);
        band('beam', point(at.x, 0), delay, meters(ULTIMATE_SHOWCASE['cyber-agent'].radius), point(at.x, Math.max(270, at.y + 180)), undefined, 'ion');
        return 0.4;
      }
    case 'zenitsu':
      if (isF) {
        const counter = powered && runtime.zenitsuCounterReady;
        const reach = counter ? ZENITSU.flash.counterReach : ZENITSU.flash.reach;
        const radius = counter ? 23 : ZENITSU.flash.radius;
        runtime.zenitsuCounterReady = false;
        dash(sim, runtime, [point(meters(reach) - radius, 0)], ZENITSU.flash.charge, ZENITSU.flash.duration, 0, radius);
        runtime.movement!.zenitsu = counter ? 'counter' : 'flash';
        return ZENITSU.flash.charge + ZENITSU.flash.duration;
      }
      dash(sim, runtime, [point(meters(11), 0), point(meters(22), 95), point(meters(ZENITSU.dragon.reach) - ZENITSU.dragon.radius, 0)],
        delay, ZENITSU.dragon.durationPerCut, 16, ZENITSU.dragon.radius);
      runtime.movement!.zenitsu = 'dragon';
      return ZENITSU.dragon.durationPerCut * 3 + ZENITSU.dragon.gap * 2;
    case 'shadow-ninja':
      if (isF) {
        runtime.mark = null;
        for (const dy of [-52, 0, 65]) shot(runtime, 'slash', origin, aim(12, dy), 10, 0, 0.35, { pierces: true, onHit: markHit });
        return 0.35;
      }
      {
        const end = aim(ULTIMATE_SHOWCASE['shadow-ninja'].reach);
        const mark = takeMark(runtime) ?? point(aim(10).x, origin.y + 90);
        addEffect(runtime, 'arc', shape(origin, end, 24), delay, 0.82, (t, state) => {
          const result = t < 0.5 ? mix(origin, end, t * 2)
            : t < 0.75 ? mix(end, mark, (t - 0.5) * 4) : mix(mark, playerCenter(state), (t - 0.75) * 4);
          return circle(result, 24);
        }, { material: 'steel' });
        return 0.82;
      }
    case 'zoro': {
      const spec = isF ? ZORO.cannon : ZORO.asura;
      const radius = !isF && powered ? ZORO.asura.hakiRadius : spec.radius;
      const low = Math.max(19, origin.y - 10);
      const levels = isF ? [0, 53, 106] : [8, 131, 68];
      levels.forEach((height, i) => {
        const start = point(origin.x, isF ? low : low + height);
        const end = point(aim(spec.reach - radius / PIXELS_PER_METER).x, low + (isF ? height : 40));
        const charge = (isF ? spec.charge : delay) + i * spec.stagger;
        addEffect(runtime, 'slash', shape(start, end, radius), charge, spec.travel, (t) => {
          const p = mix(start, end, t);
          const bend = isF ? [4, 26, 45][i] : [-13, 41, 15][i];
          return circle(point(p.x, p.y + bend * Math.sin(t * Math.PI)), radius);
        }, { material: isF ? 'zoro-cannon' : powered ? 'zoro-haki' : 'zoro-asura' });
      });
      return (isF ? spec.charge : 0) + (levels.length - 1) * spec.stagger + spec.travel;
    }
    case 'saitama': {
      if (isF) {
        const { reach, radius, charge, stagger, travel } = SAITAMA.combo;
        const lanes = [-12, 34, 86];
        lanes.forEach((height, i) => {
          const end = point(aim(reach - radius / PIXELS_PER_METER).x, Math.max(16, origin.y + height));
          addEffect(runtime, 'fist', shape(origin, end, radius), charge + i * stagger, travel,
            (t) => circle(mix(origin, end, t), radius), { material: 'saitama-combo' });
        });
        return charge + (lanes.length - 1) * stagger + travel;
      }
      const { reach, radius, poweredRadius, travel, linger } = SAITAMA.serious;
      const maxRadius = powered ? poweredRadius : radius;
      const end = aim(reach - maxRadius / PIXELS_PER_METER);
      addEffect(runtime, 'impact', shape(origin, end, maxRadius), delay, travel + linger, (t) => {
        const flight = Math.min(1, t * (travel + linger) / travel);
        const radius = maxRadius * (0.42 + 0.58 * Math.sin(flight * Math.PI / 2));
        return circle(mix(origin, end, flight), radius);
      }, { material: powered ? 'saitama-serious-powered' : 'saitama-serious' });
      return travel + linger;
    }
    default:
      return 0;
  }
}

function castLegacyHeroUltimate(sim: SimulationState, runtime: SignatureRuntime, origin: Point, delay: number): number {
  const aim = (m: number, y = origin.y) => point(origin.x + meters(m), y);
  switch (runtime.skinId) {
    case 'ichigo': {
      const { reach, radius } = ULTIMATE_SHOWCASE.ichigo;
      addEffect(runtime, 'slash', shape(origin, aim(reach - radius), meters(radius)), delay, 0.37, undefined, { material: 'ink' });
      return 0.37;
    }
    case 'gold-knight': {
      const { reach, radius } = ULTIMATE_SHOWCASE['gold-knight'];
      const tip = aim(reach - radius, origin.y + 240);
      addEffect(runtime, 'slash', shape(origin, tip, meters(radius)), delay, 0.62,
        (t) => shape(origin, point(tip.x, origin.y + 240 - t * 300), meters(radius)), { material: 'gold' });
      return 0.62;
    }
    case 'prism-king': {
      const { reach } = ULTIMATE_SHOWCASE['prism-king'];
      for (let i = 0; i < 3; i += 1) {
        const y = Math.max(24, origin.y + i * 72);
        const start = point(origin.x + i * 46, y);
        addEffect(runtime, 'beam', shape(start, aim(reach - 38 / 24, y), 38), delay + i * 0.16, 0.29, undefined, { material: 'prism' });
      }
      return 0.61;
    }
    default: return 0;
  }
}

function castSkill(sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot, events: GameEvent[]): boolean {
  const origin = point(sim.player.x + sim.player.size, sim.player.y + sim.player.height * 0.55);
  const { skinId } = runtime;
  const instant = slot === 'F' || ((skinId === 'sukuna' || skinId === 'goku' || skinId === 'steve-miner' ||
    skinId === 'plumber-hero' || skinId === 'gojo') && sim.invincibleTimer > 0);
  const delay = instant ? 0 : skinId === 'luffy' && sim.invincibleTimer > 0 ? LUFFY.lightning.charge
    : skinId === 'tanjiro' && sim.invincibleTimer > 0 ? TANJIRO.dragon.sunCharge
    : skinId === 'naruto' && sim.invincibleTimer > 0 ? NARUTO.bomb.charge
    : skinId === 'sasuke' && sim.invincibleTimer > 0 ? SASUKE.arrow.charge
    : sim.isColossal ? ARMIN.steam.charge
    : skinId === 'jinwoo' && sim.invincibleTimer > 0 ? JINWOO.legion.beamCharge
    : isUltimateShowcase(skinId) ? ULTIMATE_SHOWCASE[skinId].charge : 0.32;
  let duration = 0.45;
  const horizontal = (distance: number, elevation = 0) => point(origin.x + meters(distance), origin.y + elevation);
  if (skinId === 'luffy') {
    duration = castLuffy(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'tanjiro') {
    duration = castTanjiro(sim, runtime, slot, origin, delay);
  } else if (skinId === 'naruto') {
    duration = castNaruto(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'sasuke') {
    duration = castSasuke(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'gojo') {
    duration = castGojo(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'sukuna') {
    duration = castSukuna(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'armin') {
    duration = castArmin(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'jinwoo') {
    duration = castJinwoo(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'goku') {
    duration = castGoku(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'levi') {
    duration = castLevi(sim, runtime, slot, origin, events);
  } else if (skinId === 'steve-miner') {
    duration = castSteve(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'plumber-hero') {
    duration = castMario(sim, runtime, slot, origin, delay, events);
  } else if (skinId === 'vegeta') {
    if (slot !== 'Q') return false;
    const { reach, radius } = ULTIMATE_SHOWCASE.vegeta;
    const corridor = shape(origin, horizontal(reach - radius), meters(radius));
    duration = 0.52;
    addEffect(runtime, 'beam', corridor, delay, duration, undefined, { material: 'flash' });
  } else if (usesLegacyFireAndForm(skinId)) {
    if (slot !== 'Q') return false;
    duration = castLegacyHeroUltimate(sim, runtime, origin, delay);
    if (!duration) return false;
  } else {
    duration = castSecondWave(sim, runtime, slot, origin, delay);
    if (!duration) return false;
  }
  runtime.cast = { slot, elapsed: 0, chargeDuration: delay, duration: delay + duration, phase: delay ? 'charge' : 'beam' };
  return true;
}

export function stepSignatureSkills(sim: SimulationState, input: InputCommand, dt: number, events: GameEvent[]): void {
  const runtime = sim.signature;
  if (!runtime) return;
  const { skinId } = runtime;
  const kit = SIGNATURE_KITS[skinId];
  if (runtime.zenitsuTraces) runtime.zenitsuTraces = runtime.zenitsuTraces.filter((trace) => sim.time - trace.updated < 0.48);
  if (runtime.mark && runtime.mark.expires <= sim.time) runtime.mark = null;
  const legacyControls = usesLegacyFireAndForm(skinId);
  if (!legacyControls && sim.invincibleTimer > 0) {
    sim.invincibleTimer = Math.max(0, sim.invincibleTimer - dt);
    if (sim.invincibleTimer === 0) {
      runtime.charges = 0;
      runtime.dodgeReady = false;
      runtime.luffyBounceReady = false;
      runtime.zenitsuCounterReady = false;
      if (skinId === 'jinwoo') {
        runtime.shadowMinions = undefined;
        runtime.shadowEyes = undefined;
        runtime.shadowAriseAt = undefined;
      }
      if (skinId === 'armin') {
        sim.isColossal = false;
        sim.player.size = sim.player.height = PLAYER_SIZE;
        if (runtime.effects.some((effect) => effect.material === 'armin-sweep' || effect.material === 'armin-steam')) {
          runtime.cast = null;
          runtime.effects = runtime.effects.filter((effect) => effect.material !== 'armin-sweep' && effect.material !== 'armin-steam');
        }
      }
      if (sim.isTraining) {
        sim.trainingCycleStep = 0;
      }
      events.push({ type: 'invincible_end', ...playerCenter(sim) });
    }
  }
  if (!legacyControls && input.invinciblePressed && sim.energy >= sim.maxEnergy && sim.invincibleTimer === 0) {
    sim.energy = 0;
    sim.invincibleDuration = kit.form;
    sim.invincibleTimer = kit.form;
    sim.invincibleUsed += 1;
    grantSkillPitShield(sim, kit.form + SKILL_PIT_SHIELD_B_TAIL_DURATION);
    runtime.charges = skinId === 'cyber-agent' || skinId === 'shadow-ninja' ? 1 : 0;
    runtime.dodgeReady = skinId === 'zenitsu' && sim.player.grounded;
    runtime.luffyBounceReady = skinId === 'luffy' && sim.player.grounded;
    if (skinId === 'sukuna') runtime.sukunaDomainX = sim.player.x;
    if (skinId === 'armin') startArminColossal(sim, runtime, events);
    if (skinId === 'goku') awakenGoku(sim, runtime, events);
    if (skinId === 'steve-miner') runtime.steveCreativeAt = sim.time;
    if (skinId === 'plumber-hero') runtime.marioStarAt = sim.time;
    if (skinId === 'levi') {
      runtime.leviAwakenAt = sim.time;
      const pulse = circle(playerCenter(sim), LEVI.awakening.burst);
      for (const obstacle of sim.obstacles) {
        if (safeTarget(sim, obstacle) && !isLeviMarked(runtime, obstacle) &&
            Number.isFinite(contactAt(pulse, obstacle.x, getObstacleDynamicY(obstacle, sim.time), obstacle.w, obstacle.h))) {
          cutLeviObstacle(sim, obstacle, events, 'awaken');
        }
      }
    }
    if (skinId === 'jinwoo') {
      runtime.shadowAriseAt = sim.time;
      runtime.shadowMinions = [
        { kind: 'igris', x: sim.player.x + JINWOO.igris.x, y: 25, radius: JINWOO.igris.radius },
        { kind: 'beru', x: sim.player.x + JINWOO.beru.x, y: 123 + sim.player.y * 0.22, radius: JINWOO.beru.radius },
      ];
    }
    if (skinId === 'luffy') {
      runtime.luffyBounceAt = sim.time;
      runtime.luffyGearAt = sim.time;
    }
    if (skinId === 'tanjiro') {
      runtime.tanjiroMarkAt = sim.time;
      const pulse = circle(playerCenter(sim), TANJIRO.mark.burst);
      for (const target of sim.obstacles) {
        if (safeTarget(sim, target, true) &&
            Number.isFinite(contactAt(pulse, target.x, getObstacleDynamicY(target, sim.time), target.w, target.h))) {
          cutTanjiro(sim, runtime, target, events, true);
        }
      }
      addEffect(runtime, 'impact', pulse, 0, TANJIRO.mark.intro, undefined, { material: 'tanjiro-mark', targetable: () => false });
      sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.42);
    }
    if (skinId === 'naruto') {
      runtime.narutoCloakAt = sim.time;
      const center = playerCenter(sim);
      const pulse = circle(center, NARUTO.cloak.burst);
      for (const target of sim.obstacles) {
        if (safeTarget(sim, target, true) &&
            Number.isFinite(contactAt(pulse, target.x, getObstacleDynamicY(target, sim.time), target.w, target.h))) {
          narutoTailStrike(sim, runtime, target, events);
        }
      }
      addEffect(runtime, 'impact', pulse, 0, NARUTO.cloak.intro, undefined, { material: 'naruto-fox', targetable: () => false });
      sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.50);
    }
    if (skinId === 'sasuke') {
      runtime.sasukeArmorAt = sim.time;
      const center = playerCenter(sim);
      const wave = circle(center, SASUKE.armor.burst);
      for (const target of sim.obstacles) {
        if (safeTarget(sim, target, true) &&
            Number.isFinite(contactAt(wave, target.x, getObstacleDynamicY(target, sim.time), target.w, target.h))) {
          breakSasukeTrap(sim, target, events, 'armor-hit');
        }
      }
      sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.46);
    }
    if (skinId === 'gojo') {
      runtime.gojoDomainAt = sim.time;
      sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.37);
    }
    if (skinId === 'zoro') {
      const { reach, radius, charge, travel, linger } = ZORO.king;
      const start = playerCenter(sim);
      const end = point(start.x + meters(reach) - radius, start.y + 7);
      addEffect(runtime, 'slash', shape(start, end, radius), charge, travel + linger, (t) => {
        const flight = Math.min(1, t * (travel + linger) / travel);
        const p = mix(start, end, flight);
        return circle(point(p.x, p.y + 39 * Math.sin(flight * Math.PI)), radius);
      }, { material: 'zoro-king' });
    }
    if (skinId === 'saitama') {
      const { reach, radius, charge, travel, linger } = SAITAMA.flip;
      const left = sim.player.x + sim.player.size;
      const start = point(left, 23);
      const end = point(left + meters(reach) - radius, 76);
      addEffect(runtime, 'impact', shape(start, end, radius), charge, travel + linger, (t) => {
        const flight = Math.min(1, t * (travel + linger) / travel);
        return circle(mix(start, end, flight), radius * (0.32 + 0.68 * flight));
      }, { material: 'saitama-flip' });
    }
    const formEvent = skinId === 'luffy' ? 'gear_awaken' : skinId === 'zenitsu' ? 'zenitsu_focus'
      : skinId === 'tanjiro' ? 'tanjiro_dawn_charge' : skinId === 'naruto' ? 'naruto_chakra'
        : skinId === 'sasuke' ? 'sasuke_skill' : skinId === 'gojo' ? 'gojo_skill' : skinId === 'sukuna' ? 'sukuna_domain'
        : skinId === 'armin' ? 'armin_colossal' : skinId === 'jinwoo' ? 'jinwoo_arise'
          : skinId === 'goku' ? 'goku_instinct' : skinId === 'levi' ? 'levi_awaken'
            : skinId === 'steve-miner' ? 'steve_creative' : skinId === 'plumber-hero' ? 'mario_star' : 'invincible_start';
    events.push({ type: formEvent, ...playerCenter(sim), detail: skinId === 'naruto' ? 'naruto-fox'
      : skinId === 'sasuke' ? 'armor' : skinId === 'gojo' ? 'domain' : undefined });
  }
  if (skinId === 'zenitsu' && sim.invincibleTimer > 0 && runtime.dodgeReady && input.duckHeld &&
      !runtime.duckWasHeld && !runtime.cast && !runtime.movement) {
    runtime.dodgeReady = false;
    dash(sim, runtime, [point(meters(ZENITSU.form.dodgeReach), 0)], 0, ZENITSU.form.dodgeDuration);
    runtime.movement!.zenitsu = 'dodge';
  }
  runtime.duckWasHeld = input.duckHeld;
  if (runtime.cast) {
    runtime.cast.elapsed += dt;
    runtime.cast.phase = runtime.cast.elapsed < runtime.cast.chargeDuration ? 'charge' : 'beam';
    if (runtime.cast.elapsed >= runtime.cast.duration && !runtime.movement) runtime.cast = null;
  }
  const wantsUltimate = input.hollowPurplePressed || input.hollowPurpleHeld;
  if (!runtime.cast && !runtime.movement && !sim.kamehameha) {
    const slot = wantsUltimate && sim.ammo >= 5 ? 'Q'
      : !legacyControls && input.firePressed && sim.ammo >= 3 ? 'F' : null;
    if (slot && castSkill(sim, runtime, slot, events)) {
      if (!sim.isTraining) sim.ammo -= slot === 'Q' ? 5 : 3;
      if (slot === 'Q') sim.hollowPurpleFired += 1;
      else sim.kamehamehaFired += 1;
      grantSkillPitShield(sim, slot === 'Q' ? SKILL_PIT_SHIELD_Q_DURATION : SKILL_PIT_SHIELD_F_DURATION);
      if (skinId !== 'levi' && skinId !== 'steve-miner' && skinId !== 'plumber-hero' && skinId !== 'luffy' &&
          skinId !== 'tanjiro' && skinId !== 'naruto' && skinId !== 'sasuke' && skinId !== 'gojo' &&
          (slot === 'Q' || (skinId !== 'zenitsu' && skinId !== 'zoro' && skinId !== 'saitama' && skinId !== 'sukuna' && skinId !== 'armin' && skinId !== 'jinwoo' && skinId !== 'goku'))) {
        events.push({ type: slot === 'Q' ? 'hollow_purple_charge' : 'kamehameha', ...playerCenter(sim), detail: 'signature' });
      }
    }
  }
  if (skinId !== 'luffy' && skinId !== 'zenitsu' && skinId !== 'tanjiro' && skinId !== 'naruto' && skinId !== 'sasuke' && skinId !== 'gojo' &&
      skinId !== 'zoro' && skinId !== 'saitama' && skinId !== 'sukuna' && skinId !== 'armin' && skinId !== 'jinwoo' && skinId !== 'goku' &&
      skinId !== 'levi' && skinId !== 'steve-miner' && skinId !== 'plumber-hero' && runtime.cast?.slot === 'Q' && runtime.cast.elapsed >= runtime.cast.chargeDuration &&
      runtime.cast.elapsed - dt < runtime.cast.chargeDuration) {
    events.push({ type: 'hollow_purple', ...playerCenter(sim), detail: 'signature' });
  }
  advanceEffects(sim, runtime, dt, events);
  if (skinId === 'gojo') advanceGojo(sim, runtime, dt, events);
  if (skinId === 'sasuke' && sim.invincibleTimer > 0) {
    const center = playerCenter(sim);
    const armor = shape(center, point(center.x, center.y + SASUKE.armor.rise), SASUKE.armor.radius);
    for (const target of sim.obstacles) {
      if (safeTarget(sim, target, true) &&
          Number.isFinite(contactAt(armor, target.x, getObstacleDynamicY(target, sim.time), target.w, target.h))) {
        breakSasukeTrap(sim, target, events, 'armor-hit');
      }
    }
  }
  if (skinId === 'naruto') {
    if (runtime.effects.some((effect) => effect.material === 'naruto-vortex' && effect.stage === 'active')) {
      sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.42);
    }
    if (runtime.narutoTailHits?.length) {
      runtime.narutoTailHits = runtime.narutoTailHits.filter((hit) => sim.time - hit.at < NARUTO.cloak.tailLife);
    }
    if (sim.invincibleTimer > 0) {
      const guard = circle(playerCenter(sim), NARUTO.cloak.guard);
      for (const target of sim.obstacles) {
        if (safeTarget(sim, target, true) &&
            Number.isFinite(contactAt(guard, target.x, getObstacleDynamicY(target, sim.time), target.w, target.h))) {
          narutoTailStrike(sim, runtime, target, events);
        }
      }
    }
  }
  if (skinId === 'tanjiro') advanceTanjiroMark(sim, runtime, events);
  if (runtime.luffyToonHits?.length) runtime.luffyToonHits = runtime.luffyToonHits.filter((hit) => sim.time - hit.at < LUFFY.toon.life);
  if (skinId === 'steve-miner') advanceSteve(sim, runtime, dt, events);
  if (runtime.marioLaunches?.length) runtime.marioLaunches = runtime.marioLaunches.filter((launch) => sim.time - launch.at < MARIO.launch.life);
  if (runtime.marioCoins?.length) runtime.marioCoins = runtime.marioCoins.filter((coin) => sim.time - coin.at < MARIO.fire.coinLife);
  if (skinId === 'levi') advanceLevi(sim, runtime, events);
  if (runtime.gokuImages?.length) runtime.gokuImages = runtime.gokuImages.filter((image) => sim.time - image.at < GOKU.instinct.afterimage);
  if (skinId === 'jinwoo') updateShadowLegion(sim, runtime, events);
  if (sim.isColossal && runtime.arminStepAt !== undefined && sim.time >= runtime.arminStepAt && sim.player.grounded) {
    runtime.arminStepAt = sim.time + ARMIN.titan.step;
    if (sim.speed > 1) {
      sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.27);
      events.push({ type: 'armin_step', x: sim.player.x + sim.player.size * 0.5, y: sim.player.y });
    }
  }
  if (skinId === 'sukuna') {
    if (sim.invincibleTimer > 0) {
      const center = playerCenter(sim);
      const radius = meters(SUKUNA.domain.radius);
      cutSukunaRegion(sim, runtime, center.y, center.x - radius, center.x + radius, SUKUNA.domain.halfHeight, 'cross', events, true);
    }
    if (runtime.sukunaCuts?.length) {
      runtime.sukunaCuts = runtime.sukunaCuts.filter((cut) => sim.time - cut.at < SUKUNA.slash.fragmentLife);
    }
  }
}

export function absorbSignatureHit(
  sim: SimulationState, obstacle: Obstacle, _prevX: number, events: GameEvent[],
): boolean {
  const runtime = sim.signature;
  if (!runtime) return false;
  if (runtime.skinId === 'levi' && (isLeviMarked(runtime, obstacle) ||
      runtime.leviBlitzes?.some((blitz) => sim.time - blitz.at < LEVI.blitz.invulnerable))) return true;
  if (runtime.ignored.has(obstacle.id)) return true;
  if (runtime.steveMining?.includes(obstacle)) return true;
  if (runtime.gojoDistortions?.some((entry) => entry.target === obstacle && entry.mode !== 'launch')) return true;
  if (sim.invincibleTimer <= 0) return false;
  if (runtime.skinId === 'steve-miner' && isDestructibleObstacle(obstacle, true)) {
    breakSteveBlock(sim, runtime, obstacle, events, 'touch');
    return true;
  }
  if (runtime.skinId === 'goku') {
    if (!breakObstacle(sim, obstacle, events, false, true)) return false;
    (runtime.gokuImages ??= []).push({ ...playerCenter(sim), at: sim.time, kind: 'dodge' });
    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.33);
    events.push({ type: 'goku_counter', ...positionOf(obstacle, sim), w: obstacle.w, h: obstacle.h });
    return true;
  }
  if (runtime.skinId === 'plumber-hero') return launchMarioObstacle(sim, runtime, obstacle, events);
  if (runtime.skinId === 'luffy') return toonLuffyObstacle(sim, runtime, obstacle, events, true);
  if (runtime.skinId === 'tanjiro') return cutTanjiro(sim, runtime, obstacle, events, true, true);
  if (runtime.skinId === 'naruto') return narutoTailStrike(sim, runtime, obstacle, events);
  if (runtime.skinId === 'sasuke') return breakSasukeTrap(sim, obstacle, events, 'armor-hit');
  if (runtime.skinId === 'gojo') return freezeGojoTrap(sim, runtime, obstacle);
  if (runtime.skinId === 'sukuna' && isDestructibleObstacle(obstacle, true)) {
    const y = getObstacleDynamicY(obstacle, sim.time);
    markDestroyed(sim, obstacle, events, false);
    (runtime.sukunaCuts ??= []).push({ x: obstacle.x, y, w: obstacle.w, h: obstacle.h, at: sim.time, kind: obstacle.kind, pattern: 'cross' });
    return true;
  }
  if (runtime.skinId === 'levi' && isDestructibleObstacle(obstacle, true)) {
    cutLeviObstacle(sim, obstacle, events, 'counter');
    return true;
  }
  if (runtime.skinId === 'jinwoo' && isDestructibleObstacle(obstacle, true)) {
    const impact = positionOf(obstacle, sim);
    markDestroyed(sim, obstacle, events, false);
    events.push({ type: 'jinwoo_minion', ...impact, w: obstacle.w, h: obstacle.h, detail: 'igris' });
    return true;
  }
  if (runtime.skinId === 'zenitsu' || runtime.skinId === 'zoro' || runtime.skinId === 'saitama' || runtime.skinId === 'dan-brawler') {
    if (!isDestructibleObstacle(obstacle, true)) return false;
    markDestroyed(sim, obstacle, events, true);
    sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.24);
    return true;
  }
  if (!runtime.charges) return false;
  if (!isDestructibleObstacle(obstacle, true)) return false;
  const p = sim.player;
  if (runtime.skinId === 'cyber-agent') {
    const origin = playerCenter(sim);
    shot(runtime, 'bolt', origin, point(origin.x + meters(8), origin.y), 13, 0, 0.22, { pierces: true });
  }
  runtime.charges -= 1;
  runtime.ignored.add(obstacle.id);
  markDestroyed(sim, obstacle, events, true);
  p.flashTimer = 0.14;
  sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.24);
  events.push({ type: 'invincible_start', ...playerCenter(sim), detail: 'guard' });
  return true;
}
