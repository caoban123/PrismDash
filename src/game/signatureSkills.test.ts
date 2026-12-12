import test from 'node:test';
import assert from 'node:assert/strict';
import type { InputCommand } from './gestureController';
import { createSimulation, stepSimulation } from './physics';
import { CUBE_SKINS } from './levels';
import { selectSignatureSkin, SIGNATURE_KITS } from './signatureSkills';
import type { Obstacle, SimulationState } from './types';
import { drawUltimateAtmosphere, drawUltimateWorldAccent, hasUltimateArt, ultimateEnvelope } from './ultimateEffects';

const idle: InputCommand = {
  jumpPressed: false, doubleJumpPressed: false, jumpHeld: false, duckHeld: false,
  activeGestureAction: 0, activeGestureName: 'run',
};
const fire = { ...idle, firePressed: true };
const ultimate = { ...idle, hollowPurplePressed: true };
const form = { ...idle, invinciblePressed: true };

function fixture(id: string, ...obstacles: Obstacle[]): SimulationState {
  const state = createSimulation(0);
  state.obstacles = obstacles;
  state.speed = state.baseSpeed = 0;
  state.ammo = 15;
  state.energy = state.maxEnergy;
  selectSignatureSkin(state, id);
  return state;
}

function advance(state: SimulationState, seconds: number, command = idle): void {
  stepSimulation(state, 1 / 120, command);
  for (let i = 1; i < Math.ceil(seconds * 120); i += 1) stepSimulation(state, 1 / 120, idle);
}

function target(id: string, x: number, y = 0, kind: Obstacle['kind'] = 'spike'): Obstacle {
  return { id, x, y, kind, w: 26, h: 28 };
}

for (const id of Object.keys(SIGNATURE_KITS)) {
  test(`${id} binds F/Q/B, consumes the shared costs, and resets casts on skin switch`, () => {
    const anchor = target('anchor', 182, 66, 'moving_platform');
    const first = fixture(id, anchor);
    advance(first, 0, fire);
    assert.equal(first.ammo, 12);
    assert.equal(first.signature?.cast?.slot, 'F');
    const second = fixture(id, anchor);
    advance(second, 0, ultimate);
    assert.equal(second.ammo, 10);
    assert.equal(second.signature?.cast?.slot, 'Q');
    advance(second, 0, form);
    assert.equal(second.energy, 0);
    assert.equal(second.invincibleTimer, SIGNATURE_KITS[id].form);
    selectSignatureSkin(second, 'adam');
    assert.equal(second.invincibleTimer, 0);
    assert.equal(second.signature, undefined);
  });
}

test('Miner finds the high saw on return, drops a localized meteor, and spends two guards', () => {
  const high = target('saw', 160, 86, 'sawblade');
  const far = target('far', 415);
  const miner = fixture('steve-miner', high, far);
  advance(miner, 0.35, fire);
  assert.ok(!high.destroyed);
  advance(miner, 0.37);
  assert.equal(high.destroyed, true);
  assert.ok(!far.destroyed);

  const atDrop = target('drop', 380);
  const nearOrigin = target('origin', 108);
  const meteor = fixture('steve-miner', nearOrigin, atDrop);
  advance(meteor, 0.55, ultimate);
  assert.ok(!atDrop.destroyed);
  advance(meteor, 0.25);
  assert.equal(atDrop.destroyed, true);
  assert.ok(!nearOrigin.destroyed);
  advance(meteor, 0, form);
  for (const [index, x] of [24, 24, 24].entries()) {
    meteor.obstacles = [target(`guard-${index}`, x)];
    advance(meteor, 0);
    assert.equal(meteor.status, index < 2 ? 'running' : 'crashed');
  }
});

test('Plumber bouncing fire is blocked by a pit and the star burst persists at impact', () => {
  const beyond = target('beyond', 300);
  const pit = { ...target('pit', 110, -150, 'pit'), w: 95 };
  const fireballs = fixture('plumber-hero', beyond, pit);
  advance(fireballs, 0.8, fire);
  assert.ok(!beyond.destroyed);
  const first = target('first', 154);
  const second = target('second', 190);
  const far = target('far', 385);
  const star = fixture('plumber-hero', first, second, far);
  advance(star, 0.85, ultimate);
  assert.equal(first.destroyed, true);
  assert.equal(second.destroyed, true);
  assert.ok(!far.destroyed);
  assert.ok(star.signature?.effects.some((effect) => effect.duration === 1.2));
  const defense = fixture('plumber-hero', target('contact-spike', 24));
  advance(defense, 0, form);
  assert.equal(defense.obstacles[0].destroyed, true);
  defense.obstacles = [target('laser', 20, 15, 'overhead_beam')];
  advance(defense, 0);
  assert.equal(defense.status, 'crashed');
});

test('Levi requires an anchor and follows a safe rope path with an air jump refund', () => {
  const empty = fixture('levi');
  advance(empty, 0, fire);
  assert.equal(empty.ammo, 15);
  advance(empty, 0, ultimate);
  assert.equal(empty.ammo, 15);
  const anchor = target('anchor', 220, 105, 'moving_platform');
  const levi = fixture('levi', anchor);
  levi.player.airJumpAvailable = false;
  advance(levi, 0, form);
  levi.player.airJumpAvailable = false;
  advance(levi, 0.13, fire);
  assert.ok(levi.player.y > 50);
  assert.equal(levi.player.airJumpAvailable, true);
  assert.ok(!anchor.destroyed);
});

test('Gojo pushes hazards, slows moving objects, and creates ground only in the advancing sphere', () => {
  const pushed = target('push', 110);
  const gojo = fixture('gojo', pushed);
  advance(gojo, 0, fire);
  assert.equal(pushed.x, 182);
  assert.ok(!pushed.destroyed);
  const saw = { ...target('saw', 130, 65, 'sawblade'), moveAmpY: 20, moveSpeed: 2 };
  const distant = { ...saw, id: 'distant', x: 850 };
  const domain = fixture('gojo', saw, distant);
  advance(domain, 0.2, form);
  assert.ok((saw.motionLag ?? 0) > 0.14);
  assert.equal(distant.motionLag, undefined);
  const pit = { ...target('pit', 120, -200, 'pit'), w: 2000 };
  const purple = fixture('gojo', pit);
  advance(purple, 0.25, ultimate);
  assert.equal(purple.obstacles.length, 1);
  advance(purple, 0.6);
  assert.ok(purple.obstacles.some((obstacle) => obstacle.bridged));
  assert.ok(purple.obstacles.some((obstacle) => !obstacle.bridged && obstacle.x + obstacle.w === 2120));
});

test('Goku locks beam height, delays impact until the bomb lands, and cannot dodge pits', () => {
  const yIn = target('in', 220, 92);
  const ground = target('ground', 190);
  const beam = fixture('goku', yIn, ground);
  beam.player.y = 100;
  advance(beam, 0.2, fire);
  assert.equal(yIn.destroyed, true);
  assert.ok(!ground.destroyed);
  const atDrop = target('drop', 625);
  const bomb = fixture('goku', atDrop);
  advance(bomb, 0.7, ultimate);
  assert.ok(!atDrop.destroyed);
  advance(bomb, 0.35);
  assert.equal(atDrop.destroyed, true);
  const pit = { ...target('pit', -100, -200, 'pit'), w: 400 };
  const fall = fixture('goku', pit);
  advance(fall, 0.65, form);
  assert.equal(fall.status, 'crashed');
  assert.equal(fall.signature?.charges, 2);
});

test('Brawler needs the final punch for blocks and lifts his body on the uppercut', () => {
  const block = target('block', 100, 0, 'block');
  const brawler = fixture('dan-brawler', block);
  advance(brawler, 0.22, fire);
  assert.ok(!block.destroyed);
  advance(brawler, 0.18);
  assert.equal(block.destroyed, true);
  const uppercut = fixture('dan-brawler');
  advance(uppercut, 0.47, ultimate);
  assert.ok(uppercut.player.y > 85);
});

test('Luffy hits only along his reaching fist and jumps higher in Gear 5', () => {
  const near = target('near', 310);
  const far = target('far', 460);
  const luffy = fixture('luffy', near, far);
  advance(luffy, 0.48, fire);
  assert.equal(near.destroyed, true);
  assert.ok(!far.destroyed);
  const without = fixture('luffy');
  const gear = fixture('luffy');
  advance(gear, 0, form);
  const jump = { ...idle, jumpPressed: true };
  advance(without, 0.2, jump);
  advance(gear, 0.2, jump);
  assert.ok(gear.player.y > without.player.y + 38);
});

test('Cyber targets its plasma mark and spends a shield only on a saw or laser', () => {
  const agent = fixture('cyber-agent', target('designated', 185));
  advance(agent, 0.7, fire);
  const mark = agent.signature?.mark;
  assert.ok(mark && mark.x < 200);
  advance(agent, 0.1, ultimate);
  assert.equal(agent.signature?.mark, null);
  assert.equal(agent.signature?.effects[0].shape.from.x, mark.x);
  const defense = fixture('cyber-agent', target('laser', 20, 16, 'overhead_beam'));
  advance(defense, 0, form);
  assert.equal(defense.status, 'running');
  assert.equal(defense.signature?.charges, 0);
  defense.obstacles = [target('second-laser', -18, 16, 'overhead_beam')];
  advance(defense, 0);
  assert.equal(defense.status, 'crashed');
});

test('Zenitsu strikes a swept dash at high speed, reaching separate heights on Q', () => {
  const thin = { ...target('thin', 167), w: 2 };
  const high = target('high', 170, 125);
  const dash = fixture('zenitsu', thin, high);
  stepSimulation(dash, 0.05, fire);
  for (let i = 0; i < 4; i += 1) stepSimulation(dash, 0.05, idle);
  assert.equal(thin.destroyed, true);
  assert.ok(!high.destroyed);
  const ultimateDash = fixture('zenitsu');
  advance(ultimateDash, 0.61, ultimate);
  assert.ok(ultimateDash.player.y > 55);
});

test('Tanjiro can link F at the end of Q only while marked', () => {
  const normal = fixture('tanjiro');
  const marked = fixture('tanjiro');
  advance(marked, 0, form);
  for (const state of [normal, marked]) {
    advance(state, 0.74, ultimate);
    advance(state, 0, fire);
  }
  assert.equal(normal.ammo, 10);
  assert.equal(marked.ammo, 7);
  assert.ok(marked.signature?.effects.some((effect) => effect.style === 'fire'));
});

test('Naruto clones strike distinct lanes without moving the real player', () => {
  const low = target('low', 210);
  const high = target('high', 200, 68);
  const naruto = fixture('naruto', low, high);
  advance(naruto, 0, form);
  advance(naruto, 0.65, fire);
  assert.equal(low.destroyed, true);
  assert.equal(high.destroyed, true);
  assert.equal(naruto.player.x, 0);
});

test('Shadow Ninja consumes its mark and the double absorbs a single front hit', () => {
  const ninja = fixture('shadow-ninja', target('first', 195));
  advance(ninja, 0.45, fire);
  assert.ok(ninja.signature?.mark);
  advance(ninja, 0, ultimate);
  assert.equal(ninja.signature?.mark, null);
  const shield = fixture('shadow-ninja', target('spike', 24));
  advance(shield, 0, form);
  assert.equal(shield.status, 'running');
  assert.equal(shield.signature?.charges, 0);
});

test('Zoro reaches a high third lane that early strikes miss', () => {
  const high = target('high', 235, 104);
  const zoro = fixture('zoro', high);
  advance(zoro, 0.24, fire);
  assert.ok(!high.destroyed);
  advance(zoro, 0.14);
  assert.equal(high.destroyed, true);
});

test('Every playable ultimate draws its own atmosphere and impact at wide and compact sizes', () => {
  const visuals = new Set<string>();
  const timing = { elapsed: 0.54, chargeDuration: 0.32, duration: 1.2, phase: 'beam' as const };
  const activeSkins = CUBE_SKINS.filter((skin) => skin.skills);
  assert.equal(activeSkins.length, 23);
  for (const skin of CUBE_SKINS) assert.equal(hasUltimateArt(skin.id), Boolean(skin.skills));
  for (const skin of activeSkins) {
    for (const width of [450, 1280]) {
      const strokes: string[] = [];
      let saves = 0;
      const ctx = new Proxy({}, {
        get(_target, name) {
          return (...args: unknown[]) => {
            if (name === 'save') saves += 1;
            if (name === 'restore') saves -= 1;
            if (name === 'createRadialGradient' || name === 'createLinearGradient') return { addColorStop() {} };
            assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), `${skin.id} ${String(name)}`);
            if (name === 'lineTo' || name === 'ellipse' || name === 'bezierCurveTo') strokes.push(`${String(name)}:${args.join(',')}`);
          };
        },
      }) as CanvasRenderingContext2D;
      const position = { x: 280, y: 42 };
      drawUltimateAtmosphere(ctx, width, 320, skin, timing);
      drawUltimateWorldAccent(ctx, skin, timing, { from: position, to: position, radius: 70 }, 90);
      assert.equal(saves, 0, skin.id);
      assert.ok(strokes.length > 20, skin.id);
      if (width === 1280) visuals.add(strokes.join('|'));
    }
  }
  assert.equal(visuals.size, activeSkins.length);
  assert.equal(ultimateEnvelope({ ...timing, phase: 'charge', elapsed: 0 }).body, 0);
  assert.ok(ultimateEnvelope(timing).release > 0);
  assert.equal(ultimateEnvelope({ ...timing, phase: 'fade', elapsed: timing.duration }).body, 0);
});
