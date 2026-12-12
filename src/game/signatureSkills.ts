import type { InputCommand } from './gestureController';
import { getObstacleDynamicY, isDestructibleObstacle, PIXELS_PER_METER } from './physics';
import type { GameEvent, Obstacle, SimulationState } from './types';

export const SIGNATURE_KITS: Readonly<Record<string, { fire: string; ultimate: string; form: number }>> = {
  'steve-miner': { fire: '12m · quay về', ultimate: '14m · điểm rơi', form: 8 },
  'plumber-hero': { fire: '16m · nảy sàn', ultimate: '20m · vùng lửa', form: 6 },
  levi: { fire: '12m · cần điểm móc', ultimate: '24m · tối đa 3 móc', form: 7 },
  gojo: { fire: '8m · đẩy lùi', ultimate: '60m · tạo đất', form: 5 },
  goku: { fire: '20m · tia xuyên', ultimate: '24m · điểm rơi', form: 7 },
};

interface Point { x: number; y: number }
export interface SkillShape {
  from: Point;
  to: Point;
  radius: number;
}

type SkillSlot = 'F' | 'Q';
type EffectStyle = 'arc' | 'bolt' | 'crystal' | 'fire' | 'impact' | 'rope' | 'sphere' | 'beam';

export interface SkillEffect {
  style: EffectStyle;
  shape: SkillShape;
  stage: 'warning' | 'active';
  remaining: number;
  delay: number;
  duration: number;
  age: number;
  track: (t: number, sim: SimulationState) => SkillShape | null;
  onHit?: (target: Obstacle, sim: SimulationState, hit: Point, events: GameEvent[]) => void;
  onEnd?: (hit: Point) => void;
  pierces: boolean;
  seen: Set<string>;
  pitSweep?: boolean;
}

interface Movement {
  points: Point[];
  targets: (Obstacle | undefined)[];
  leg: number;
  elapsed: number;
  duration: number;
  height: number;
  style: 'rope' | 'arc';
  started: boolean;
  from: Point;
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
  if (sim.signature?.skinId === skinId) return;
  if (!SIGNATURE_KITS[skinId] && !sim.signature) return;
  sim.signature = SIGNATURE_KITS[skinId]
    ? { skinId, effects: [], cast: null, movement: null, charges: 0, ignored: new Set() }
    : undefined;
  sim.kamehameha = null;
  sim.hollowPurple = null;
  sim.invincibleTimer = 0;
  sim.titanFormTimer = 0;
}

function addEffect(
  runtime: SignatureRuntime,
  style: EffectStyle,
  preview: SkillShape,
  delay: number,
  duration: number,
  track = (_t: number, _sim: SimulationState): SkillShape | null => preview,
  options: Partial<Pick<SkillEffect, 'pierces' | 'onHit' | 'onEnd' | 'pitSweep'>> = {},
): void {
  runtime.effects.push({
    style, shape: preview, delay, duration, track, age: 0, remaining: delay + duration,
    stage: delay > 0 ? 'warning' : 'active', pierces: true, seen: new Set(), ...options,
  });
}

function safeTarget(sim: SimulationState, obstacle: Obstacle): boolean {
  if (obstacle.destroyed || !isDestructibleObstacle(obstacle)) return false;
  const { player } = sim;
  const top = getObstacleDynamicY(obstacle, sim.time) + obstacle.h;
  return obstacle.kind !== 'block' || player.y < top - 3 ||
    player.x + player.size <= obstacle.x || player.x >= obstacle.x + obstacle.w;
}

function breakObstacle(sim: SimulationState, obstacle: Obstacle, events: GameEvent[]): void {
  if (!safeTarget(sim, obstacle)) return;
  const impact = positionOf(obstacle, sim);
  obstacle.destroyed = true;
  sim.obstaclesDestroyed += 1;
  events.push({ type: 'obstacle_destroy', ...impact, w: obstacle.w, h: obstacle.h, detail: obstacle.kind });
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
    effect.age += dt;
    effect.remaining = Math.max(0, effect.delay + effect.duration - effect.age);
    if (effect.age < effect.delay) continue;
    const wasActive = effect.stage === 'active';
    effect.stage = 'active';
    const next = effect.track(Math.min(1, (effect.age - effect.delay) / effect.duration), sim);
    if (!next) { effect.remaining = 0; continue; }
    const previous = wasActive ? effect.shape.to : (effect.track(0, sim)?.to ?? next.to);
    const moving = next.from === next.to;
    const sweep = moving ? shape(previous, next.to, next.radius) : next;
    effect.shape = next;
    if (effect.pitSweep) fillTouchedPits(sim, sweep, events);
    const contacts: { obstacle: Obstacle; at: number }[] = [];
    for (const obstacle of sim.obstacles) {
      if (!safeTarget(sim, obstacle) || effect.seen.has(obstacle.id)) continue;
      const at = contactAt(sweep, obstacle.x, getObstacleDynamicY(obstacle, sim.time), obstacle.w, obstacle.h);
      if (Number.isFinite(at)) contacts.push({ obstacle, at });
    }
    contacts.sort((a, b) => a.at - b.at || a.obstacle.x - b.obstacle.x);
    for (const { obstacle, at } of contacts) {
      effect.seen.add(obstacle.id);
      const hit = mix(sweep.from, sweep.to, at);
      if (effect.onHit) effect.onHit(obstacle, sim, hit, events);
      else breakObstacle(sim, obstacle, events);
      if (!effect.pierces) {
        effect.shape = circle(hit, effect.shape.radius);
        effect.remaining = 0;
        break;
      }
    }
    if (contacts.length && (effect.style === 'impact' || effect.style === 'crystal')) {
      sim.hitstopTimer = Math.max(sim.hitstopTimer, 0.025);
    }
    if (effect.remaining <= 0) effect.onEnd?.(effect.shape.to);
  }
  runtime.effects = runtime.effects.filter((effect) => effect.remaining > 0);
}

function chooseAnchors(sim: SimulationState, origin: Point, range: number, maximum: number): Obstacle[] {
  return sim.obstacles.filter((obstacle) => {
    if (obstacle.destroyed || !['block', 'moving_platform', 'sawblade'].includes(obstacle.kind)) return false;
    const target = positionOf(obstacle, sim);
    return target.x > origin.x + 12 && target.x - origin.x <= range && target.y > origin.y + 10;
  }).sort((a, b) => a.x - b.x).slice(0, maximum);
}

function startRope(sim: SimulationState, runtime: SignatureRuntime, origin: Point, slot: SkillSlot): boolean {
  const anchors = chooseAnchors(sim, origin, meters(slot === 'Q' ? 24 : 12), slot === 'Q' ? 3 : 1);
  if (!anchors.length) return false;
  const delay = slot === 'Q' ? 0.32 : 0;
  const hero = sim.player;
  const endpoints = anchors.map((obstacle) => {
    const center = positionOf(obstacle, sim);
    return point(center.x + hero.size / 2, center.y + obstacle.h / 2 + 8);
  });
  runtime.movement = {
    points: endpoints, targets: anchors, leg: 0, elapsed: -delay, duration: 0.26,
    height: 46, style: 'rope', started: false, from: point(hero.x, hero.y),
  };
  return true;
}

export function advanceSignatureMovement(
  sim: SimulationState, runtime: SignatureRuntime, dt: number, input: InputCommand, events: GameEvent[],
): boolean {
  const move = runtime.movement;
  if (!move || dt <= 0) return false;
  const p = sim.player;
  if (move.started && input.jumpPressed && runtime.skinId === 'levi') {
    runtime.movement = null;
    p.vy = Math.max(p.vy, 260);
    return false;
  }
  move.elapsed += dt;
  if (move.elapsed < 0) return false;
  if (!move.started) {
    move.started = true;
    move.from = point(p.x, p.y);
    if (sim.invincibleTimer > 0 && runtime.skinId === 'levi') p.airJumpAvailable = true;
  }
  const oldY = p.y;
  const t = Math.min(1, move.elapsed / move.duration);
  const end = move.points[move.leg];
  const next = mix(move.from, end, t);
  const lift = Math.sin(t * Math.PI) * move.height;
  p.x = Math.max(p.x, next.x);
  p.y = next.y + lift;
  p.vy = (p.y - oldY) / dt;
  p.grounded = false;
  const target = move.targets[move.leg];
  if (target?.kind === 'sawblade' && p.x + p.size >= target.x && p.x <= target.x + target.w) {
    breakObstacle(sim, target, events);
  }
  if (t === 1) {
    move.leg += 1;
    move.elapsed = 0;
    move.from = point(p.x, p.y);
    if (move.leg >= move.points.length) runtime.movement = null;
    else if (sim.invincibleTimer > 0 && runtime.skinId === 'levi') p.airJumpAvailable = true;
  }
  return true;
}

function castSkill(sim: SimulationState, runtime: SignatureRuntime, slot: SkillSlot): boolean {
  const origin = point(sim.player.x + sim.player.size, sim.player.y + sim.player.height * 0.55);
  const { skinId } = runtime;
  const delay = slot === 'Q' ? (skinId === 'goku' ? 0.6 : 0.32) : 0;
  let duration = 0.45;
  const horizontal = (distance: number, elevation = 0) => point(origin.x + meters(distance), origin.y + elevation);
  if (skinId === 'levi') {
    if (!startRope(sim, runtime, origin, slot)) return false;
    duration = 0.26 * (runtime.movement?.points.length ?? 1);
  } else if (skinId === 'steve-miner' && slot === 'F') {
    duration = 0.7;
    addEffect(runtime, 'arc', circle(origin, 19), 0, duration, (t, state) => {
      const outbound = t < 0.5;
      const apex = horizontal(12, 24);
      const start = outbound ? origin : apex;
      const end = outbound ? apex : playerCenter(state);
      const leg = outbound ? t * 2 : (t - 0.5) * 2;
      const p = mix(start, end, leg);
      return circle(point(p.x, p.y + Math.sin(leg * Math.PI) * (outbound ? 16 : 76)), 19);
    });
  } else if ((skinId === 'steve-miner' || skinId === 'goku') && slot === 'Q') {
    const landing = point(horizontal(skinId === 'goku' ? 24 : 14).x, 0);
    const radius = meters(skinId === 'goku' ? 7 : 5);
    const style = skinId === 'goku' ? 'sphere' : 'crystal';
    const fallTime = 0.28;
    duration = fallTime + 0.35;
    addEffect(runtime, style, circle(landing, radius), delay, fallTime,
      (t) => circle(point(landing.x, 310 * (1 - t * t)), 22), { onHit: () => {} });
    addEffect(runtime, 'impact', circle(landing, radius), delay + fallTime, 0.35,
      (t) => circle(landing, radius * Math.min(1, 0.28 + t * 4)));
  } else if (skinId === 'plumber-hero' && slot === 'F') {
    duration = 0.82;
    for (let n = 0; n < 3; n += 1) {
      addEffect(runtime, 'fire', circle(origin, 13), n * 0.11, 0.6, (t, state) => {
        const position = point(origin.x + meters(16) * t, 13 + Math.abs(Math.sin(t * Math.PI * 3)) * 41);
        return terrainAt(position, state) ? null : circle(position, 13);
      }, { pierces: false });
    }
  } else if (skinId === 'plumber-hero') {
    duration = 1.72;
    addEffect(runtime, 'fire', shape(origin, horizontal(20), 32), delay, 0.52,
      (t) => circle(mix(origin, horizontal(20), t), 32), {
        pierces: false,
        onEnd: (hit) => addEffect(runtime, 'fire', circle(hit, meters(4)), 0, 1.2),
      });
  } else if (skinId === 'gojo' && slot === 'F') {
    addEffect(runtime, 'impact', shape(origin, horizontal(8), 25), 0, 0.26, undefined, {
      onHit: (obstacle, state, _hit, events) => {
        if (obstacle.kind === 'sawblade' || obstacle.kind.endsWith('spike')) {
          obstacle.x += meters(3);
          events.push({ type: 'kamehameha', ...positionOf(obstacle, state) });
        } else breakObstacle(state, obstacle, events);
      },
    });
  } else if (skinId === 'gojo') {
    duration = 1.35;
    const ultimateY = Math.max(44, origin.y);
    const start = point(origin.x, ultimateY);
    const end = point(origin.x + meters(60) - 204, ultimateY);
    addEffect(runtime, 'sphere', shape(start, end, 45), delay, 1.35,
      (t) => circle(mix(start, end, t), 56 + 148 * t), { pitSweep: true });
  } else if (skinId === 'goku') {
    addEffect(runtime, 'beam', shape(origin, horizontal(20), 40), 0, 0.45);
  } else {
    return false;
  }
  runtime.cast = { slot, elapsed: 0, chargeDuration: delay, duration: delay + duration, phase: delay ? 'charge' : 'beam' };
  return true;
}

export function stepSignatureSkills(sim: SimulationState, input: InputCommand, dt: number, events: GameEvent[]): void {
  const runtime = sim.signature;
  if (!runtime) return;
  const { skinId } = runtime;
  const kit = SIGNATURE_KITS[skinId];
  if (sim.invincibleTimer > 0) {
    sim.invincibleTimer = Math.max(0, sim.invincibleTimer - dt);
    if (sim.invincibleTimer === 0) {
      runtime.charges = 0;
      events.push({ type: 'invincible_end', ...playerCenter(sim) });
    }
  }
  if (input.invinciblePressed && sim.energy >= sim.maxEnergy && sim.invincibleTimer === 0) {
    sim.energy = 0;
    sim.invincibleDuration = kit.form;
    sim.invincibleTimer = kit.form;
    sim.invincibleUsed += 1;
    runtime.charges = skinId === 'steve-miner' || skinId === 'goku' ? 2 : 0;
    events.push({ type: 'invincible_start', ...playerCenter(sim) });
  }
  if (skinId === 'gojo' && sim.invincibleTimer > 0) {
    const center = playerCenter(sim);
    for (const obstacle of sim.obstacles) {
      const at = positionOf(obstacle, sim);
      if (obstacle.destroyed || !['moving_platform', 'sawblade'].includes(obstacle.kind) ||
          Math.hypot(center.x - at.x, center.y - at.y) > meters(10)) continue;
      obstacle.motionLag = (obstacle.motionLag ?? 0) + dt * 0.75;
    }
  }
  if (runtime.cast) {
    runtime.cast.elapsed += dt;
    runtime.cast.phase = runtime.cast.elapsed < runtime.cast.chargeDuration ? 'charge' : 'beam';
    if (runtime.cast.elapsed >= runtime.cast.duration && !runtime.movement) runtime.cast = null;
  }
  const wantsUltimate = input.hollowPurplePressed || input.hollowPurpleHeld;
  if (!runtime.cast && !runtime.movement) {
    const slot = wantsUltimate && sim.ammo >= 5 ? 'Q' : input.firePressed && sim.ammo >= 3 ? 'F' : null;
    if (slot && castSkill(sim, runtime, slot)) {
      if (!sim.isTraining) sim.ammo -= slot === 'Q' ? 5 : 3;
      if (slot === 'Q') sim.hollowPurpleFired += 1;
      else sim.kamehamehaFired += 1;
      events.push({ type: slot === 'Q' ? 'hollow_purple_charge' : 'kamehameha', ...playerCenter(sim), detail: 'signature' });
    }
  }
  if (runtime.cast?.slot === 'Q' && runtime.cast.elapsed >= runtime.cast.chargeDuration &&
      runtime.cast.elapsed - dt < runtime.cast.chargeDuration) {
    events.push({ type: 'hollow_purple', ...playerCenter(sim), detail: 'signature' });
  }
  advanceEffects(sim, runtime, dt, events);
}

export function absorbSignatureHit(
  sim: SimulationState, obstacle: Obstacle, prevX: number, events: GameEvent[],
): boolean {
  const runtime = sim.signature;
  if (!runtime) return false;
  if (runtime.ignored.has(obstacle.id)) return true;
  if (sim.invincibleTimer <= 0) return false;
  if (runtime.skinId === 'plumber-hero' && (obstacle.kind === 'sawblade' || obstacle.kind.endsWith('spike'))) {
    breakObstacle(sim, obstacle, events);
    return true;
  }
  if (!runtime.charges || (runtime.skinId !== 'steve-miner' && runtime.skinId !== 'goku')) return false;
  const p = sim.player;
  if (obstacle.kind === 'overhead_beam' || prevX + p.size / 2 > obstacle.x + obstacle.w / 2) return false;
  runtime.charges -= 1;
  runtime.ignored.add(obstacle.id);
  p.flashTimer = 0.14;
  if (runtime.skinId === 'goku') p.vy = Math.max(p.vy, 390);
  sim.shakeTrauma = Math.max(sim.shakeTrauma, 0.24);
  events.push({ type: 'invincible_start', ...playerCenter(sim), detail: 'guard' });
  return true;
}
