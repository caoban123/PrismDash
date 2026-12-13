import test from 'node:test';
import assert from 'node:assert/strict';
import type { InputCommand } from './gestureController';
import { createSimulation, stepSimulation } from './physics';
import { CUBE_SKINS } from './levels';
import { selectSignatureSkin, SIGNATURE_KITS } from './signatureSkills';
import type { Obstacle, SimulationState } from './types';
import { drawUltimateAtmosphere, drawUltimateWorldAccent, hasUltimateArt, ultimateEnvelope } from './ultimateEffects';
import { drawShowcaseEffect, drawShowcaseRegion } from './ultimateMaterialVfx';
import { ULTIMATE_SHOWCASE, usesLegacyFireAndForm } from './ultimateShowcase';
import { LUFFY } from './luffy';
import { drawLuffyGear, drawLuffyIntro, drawLuffySkill, drawLuffySky, drawLuffyToonPuff, luffyToonPose } from './luffyVfx';
import { ZENITSU } from './zenitsu';
import { drawZenitsuSkills } from './zenitsuVfx';
import { TANJIRO } from './tanjiro';
import { drawTanjiroEmbers, drawTanjiroIntro, drawTanjiroNight, drawTanjiroSkill, drawTanjiroThreads } from './tanjiroVfx';
import { NARUTO } from './naruto';
import { SASUKE } from './sasuke';
import { GOJO } from './gojo';
import { drawGojoDomain, drawGojoInfinity, drawGojoIntro, drawGojoSkill, gojoDistortionPose } from './gojoVfx';
import { drawSasukeArmor, drawSasukeSkill, drawSasukeSky } from './sasukeVfx';
import { drawNarutoCloak, drawNarutoSkill, drawNarutoSky, drawNarutoTailStrikes } from './narutoVfx';
import { ZORO } from './zoro';
import { drawZoroHaki, drawZoroSkill } from './zoroVfx';
import { SAITAMA } from './saitama';
import { drawSaitamaFocus, drawSaitamaSkill } from './saitamaVfx';
import { SUKUNA } from './sukuna';
import { drawSukunaAura, drawSukunaCuts, drawSukunaScreen, drawSukunaShrine, drawSukunaSkill } from './sukunaVfx';
import { ARMIN } from './armin';
import { drawArminBurst, drawArminGrapple, drawArminHeat, drawArminSkill } from './arminVfx';
import { getPlayfieldFrame } from './playfield';
import { drawColossalTitanForm } from './erenVfx';
import { JINWOO } from './jinwoo';
import { GOKU } from './goku';
import { drawGokuAura, drawGokuAwaken, drawGokuSkill, drawGokuSky } from './gokuVfx';
import { LEVI } from './levi';
import { STEVE } from './steve';
import { MARIO } from './mario';
import { drawMarioSkill, drawMarioStarSky, drawMarioWorld } from './marioVfx';
import { drawPixelCharacter } from './pixelCharacter';
import { drawSteveCreative, drawSteveSkill, drawSteveWorld } from './steveVfx';
import { drawLeviBlitz, drawLeviScreen, drawLeviSkill, drawLeviWind } from './leviVfx';
import { drawJinwooArise, drawJinwooAura, drawJinwooCrush, drawJinwooEyes, drawJinwooNight, drawJinwooShadows, drawJinwooSkill } from './jinwooVfx';

const idle: InputCommand = {
  jumpPressed: false, doubleJumpPressed: false, jumpHeld: false, duckHeld: false,
  activeGestureAction: 0, activeGestureName: 'run',
};
const fire = { ...idle, firePressed: true };
const ultimate = { ...idle, hollowPurplePressed: true };
const form = { ...idle, invinciblePressed: true };
const strongest = { ...idle, strongestSkillPressed: true };

function fixture(id: string, ...obstacles: Obstacle[]): SimulationState {
  const state = createSimulation(0);
  state.obstacles = obstacles;
  state.speed = state.baseSpeed = 0;
  state.ammo = 15;
  state.energy = state.maxEnergy;
  state.isErenSkin = id === 'eren';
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

test('Priority skill casts only B, Q, or F in that order for both skill implementations', () => {
  for (const skin of ['zoro', 'vegeta']) {
    const state = fixture(skin);
    stepSimulation(state, 0.05, strongest);
    assert.equal(state.invincibleUsed, 1);
    assert.equal(state.ammo, 15);
    assert.equal(state.hollowPurpleFired, 0);
    assert.equal(state.kamehamehaFired, 0);

    stepSimulation(state, 0.05, strongest);
    assert.equal(state.hollowPurpleFired, 1);
    assert.equal(state.ammo, 10);
    state.ammo = 4;
    stepSimulation(state, 0.05, strongest);
    assert.equal(state.kamehamehaFired, 0, 'A running Q blocks a new F');

    advance(state, 2);
    stepSimulation(state, 0.05, strongest);
    assert.equal(state.kamehamehaFired, 1);
    assert.equal(state.ammo, 1);
  }
});

test('Priority skill respects disabled skills, empty resources, and simultaneous manual input', () => {
  const state = fixture('zoro');
  state.skillsDisabled = true;
  advance(state, 0, strongest);
  assert.equal(state.invincibleUsed, 0);
  assert.equal(state.ammo, 15);
  state.skillsDisabled = false;
  advance(state, 0, { ...strongest, firePressed: true });
  assert.equal(state.invincibleUsed, 0);
  assert.equal(state.kamehamehaFired, 1);
  advance(state, 1);
  state.energy = 0;
  state.ammo = 2;
  advance(state, 0, strongest);
  assert.equal(state.hollowPurpleFired, 0);
  assert.equal(state.kamehamehaFired, 1);
  assert.equal(state.ammo, 2);
});

for (const id of Object.keys(SIGNATURE_KITS)) {
  test(`${id} binds F/Q/B, consumes the shared costs, and resets casts on skin switch`, () => {
    const anchor = target('anchor', 182, 66, 'moving_platform');
    const first = fixture(id, anchor);
    advance(first, 0, fire);
    assert.equal(first.ammo, 12);
    if (usesLegacyFireAndForm(id)) assert.ok(first.kamehameha?.active);
    else assert.equal(first.signature?.cast?.slot, 'F');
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

test('Steve cracks ground and air hazards in pickaxe range, then collects XP', () => {
  const spike = target('spike', 100);
  const saw = target('saw', 44 + STEVE.pickaxe.reach * 24 - 1, 86, 'sawblade');
  const far = target('far', saw.x + 3);
  const steve = fixture('steve-miner', spike, saw, far);
  steve.energy = 0;
  advance(steve, 0.03, fire);
  assert.equal(steve.signature?.steveCracks?.length, 2);
  assert.ok(!spike.destroyed && !saw.destroyed);
  advance(steve, 0.08);
  assert.ok(spike.destroyed && saw.destroyed && !far.destroyed);
  assert.equal(steve.signature?.steveXp?.length, 5);
  assert.equal(steve.energy, 0);
  advance(steve, 1.5);
  assert.equal(steve.signature?.steveXp?.length, 0);
  assert.equal(steve.energy, 5 * STEVE.xp.energy);
});

test('Steve floats in Creative, breaks repeated contact hazards, and previews fill air', () => {
  const steve = fixture('steve-miner');
  advance(steve, 0, form);
  assert.equal(steve.invincibleTimer, STEVE.creative.duration);
  assert.equal(steve.player.y, STEVE.creative.lift);
  for (const [index, kind] of (['spike', 'sawblade', 'block', 'overhead_beam'] as const).entries()) {
    const hazard = target(`contact-${index}`, 24, 16, kind);
    steve.obstacles = [hazard];
    advance(steve, 0.02);
    assert.ok(hazard.destroyed, kind);
    assert.equal(steve.status, 'running');
  }
  const inside = target('inside', 44 + STEVE.fill.reach * 24 - 3, 80, 'overhead_beam');
  const outside = target('outside', inside.x + 6);
  steve.obstacles = [inside, outside];
  advance(steve, 0.1, fire);
  assert.ok(!inside.destroyed);
  advance(steve, 0.1);
  assert.ok(inside.destroyed && !outside.destroyed);
});

test('Mario throws two bouncing fireballs that pop coins and stop at unsupported landings', () => {
  const beyond = target('beyond', 300);
  const pit = { ...target('pit', 110, -150, 'pit'), w: 95 };
  const fireballs = fixture('plumber-hero', beyond, pit);
  advance(fireballs, 0, fire);
  const pair = fireballs.signature?.effects;
  assert.ok(pair);
  assert.equal(pair.length, 2);
  const shot = pair[0];
  assert.ok(shot);
  const empty = fixture('plumber-hero');
  const end = shot.track(1, empty);
  assert.ok(end);
  assert.equal(end.to.x + end.radius - shot.origin.x, MARIO.fire.reach * 24);
  for (const [i, ball] of pair.entries()) {
    const hops = 2 + i;
    for (let bounce = 0; bounce < hops; bounce++) {
      const ground = MARIO.fire.drop + (1 - MARIO.fire.drop) * bounce / hops;
      const apex = ground + (1 - MARIO.fire.drop) * 0.5 / hops;
      assert.ok(Math.abs((ball.track(ground, empty)?.to.y ?? 0) - MARIO.fire.radius) < 0.001);
      assert.ok((ball.track(apex, empty)?.to.y ?? 0) > MARIO.fire.radius + 20);
    }
  }
  assert.equal(shot.track(MARIO.fire.drop, fireballs), null);
  advance(fireballs, 0.8);
  assert.ok(!beyond.destroyed);

  const spike = target('spike', 105);
  const runner = fixture('plumber-hero', spike);
  runner.energy = 0;
  advance(runner, 0.2, fire);
  assert.ok(spike.destroyed);
  assert.equal(runner.signature?.marioCoins?.length, 1);
  assert.equal(runner.energy, MARIO.fire.coinEnergy);
  assert.equal(runner.signature?.marioLaunches, undefined);
});

test('Super Star lasts ten seconds, flings every contact hazard and empowers F and Q', () => {
  const mario = fixture('plumber-hero');
  advance(mario, 0, form);
  assert.equal(mario.invincibleTimer, MARIO.star.duration);
  for (const [i, kind] of (['spike', 'sawblade', 'block', 'overhead_beam'] as const).entries()) {
    const hazard = target(`contact-${i}`, 24, 15, kind);
    mario.obstacles = [hazard];
    advance(mario, 0);
    assert.ok(hazard.destroyed && mario.status === 'running', kind);
  }
  assert.deepEqual(mario.signature?.marioLaunches?.map((launch) => launch.obstacle.kind), ['spike', 'sawblade', 'block', 'overhead_beam']);
  advance(mario, 0, fire);
  assert.equal(mario.signature?.effects.filter((effect) => effect.material === 'mario-rainbow-fire' && effect.stage === 'active').length, 3);
  advance(mario, 0.8);
  const high = target('high', 234, 138, 'overhead_beam');
  const far = target('far', 890, 0, 'block');
  mario.obstacles = [high, far];
  advance(mario, 0, ultimate);
  assert.equal(mario.signature?.effects.find((effect) => effect.material === 'mario-mega')?.shape.radius, MARIO.shell.radius * MARIO.star.shellScale);
  advance(mario, 0.5);
  assert.ok(high.destroyed && far.destroyed);
  advance(mario, 9);
  assert.equal(mario.invincibleTimer, 0);
});

test('Levi F spins without an anchor and holds only his altitude for a quarter second', () => {
  const pit = { ...target('pit', 38, -150, 'pit'), w: 320 };
  const saw = target('saw', 380, 122, 'sawblade');
  const state = fixture('levi', pit, saw);
  state.speed = state.baseSpeed = 240;
  state.player.y = 108;
  state.player.vy = -320;
  state.player.grounded = false;
  advance(state, LEVI.spin.duration, fire);
  assert.equal(state.player.y, 108);
  assert.ok(Math.abs(state.player.x - 240 * LEVI.spin.duration) < 1e-8);
  assert.equal(state.ammo, 12);
  assert.ok(saw.destroyed);
  advance(state, 0.06);
  assert.ok(state.player.y < 108);
  assert.ok(!pit.bridged);
  const far = target('at-24m', 44 + LEVI.spin.reach * 24 - 5, 25, 'sawblade');
  const outside = target('beyond-24m', 44 + LEVI.spin.reach * 24 + 4, 25, 'sawblade');
  advance(fixture('levi', far, outside), 0.26, fire);
  assert.ok(far.destroyed && !outside.destroyed);
});

test('Levi Q traces six targets without moving his hitbox and shatters them together after the blitz', () => {
  const obstacles = Array.from({ length: 8 }, (_, i) =>
    target(`mark-${i}`, 380 + i * 112, i % 2 ? 102 : 0, i === 3 ? 'overhead_beam' : 'sawblade'));
  const state = fixture('levi', ...obstacles);
  const baseline = fixture('levi');
  state.speed = state.baseSpeed = baseline.speed = baseline.baseSpeed = 270;
  const jump = { ...idle, jumpPressed: true };
  advance(state, 0.27, { ...ultimate, jumpPressed: true });
  advance(baseline, 0.27, jump);
  assert.equal(state.player.x, baseline.player.x);
  assert.equal(state.player.y, baseline.player.y);
  assert.ok(obstacles.every((o) => !o.destroyed));
  const blitz = state.signature!.leviBlitzes![0];
  assert.equal(blitz.targets.length, 6);
  assert.ok(blitz.route.length > blitz.targets.length + 1);
  const cuts = [];
  for (let i = 0; i < 6; i++) {
    const frame = stepSimulation(state, 1 / 120, idle);
    const n = frame.filter((event) => event.type === 'levi_cut').length;
    if (n) cuts.push(n);
  }
  assert.deepEqual(cuts, [6]);
  assert.ok(obstacles.slice(0, 6).every((o) => o.destroyed));
  assert.ok(obstacles.slice(6).every((o) => !o.destroyed));
});

test('Levi Q grants 0.25s of hazard immunity and never teleports the hitbox', () => {
  const state = fixture('levi');
  advance(state, 0.07, ultimate);
  const unmarked = target('overlap', 17, 6, 'sawblade');
  state.obstacles = [unmarked];
  advance(state, 0.125);
  assert.equal(state.status, 'running');
  assert.equal(state.player.x, 0);
  assert.ok(!unmarked.destroyed);
  advance(state, 0.09);
  assert.equal(state.status, 'crashed');
});

test('Ackerman sweeps nearby hazards, doubles the spin and marks every visible target', () => {
  const behind = target('initial-gas', -23);
  const state = fixture('levi', behind);
  advance(state, 0, strongest);
  assert.equal(state.invincibleTimer, LEVI.awakening.duration);
  assert.ok(behind.destroyed);
  const counter = target('close', 112, 24, 'sawblade');
  const far = target('crescent', 44 + LEVI.crescent.reach * 24 - 5, 24, 'sawblade');
  state.obstacles = [counter, far];
  const frame = stepSimulation(state, 1 / 120, idle);
  assert.ok(frame.some((event) => event.type === 'levi_cut' && event.detail === 'counter'));
  advance(state, 0, fire);
  assert.equal(state.signature?.effects.find((effect) => effect.material === 'levi-spin')?.shape.radius, LEVI.spin.radius * 2);
  advance(state, 0.39);
  assert.ok(far.destroyed);

  state.viewport = { width: 560, height: 400 };
  const view = getPlayfieldFrame(state.viewport.width, state.viewport.height, state.player.x);
  const edge = view.cameraX + state.viewport.width / view.scale;
  const marked = Array.from({ length: 9 }, (_, i) => target(`visible-${i}`, -70 + i * 48, 84 + i * 5,
    i === 2 ? 'moving_platform' : i % 2 ? 'sawblade' : 'overhead_beam'));
  const outside = target('offscreen', edge + 6, 20, 'sawblade');
  const high = target('above-screen', 220, view.groundScreenY / view.scale + 5, 'sawblade');
  state.obstacles = [...marked, outside, high];
  advance(state, 0.27, ultimate);
  assert.equal(state.signature?.leviBlitzes?.[0].targets.length, marked.length);
  assert.ok(marked.every((o) => !o.destroyed));
  advance(state, 0.055);
  assert.ok(marked.every((o) => o.destroyed) && !outside.destroyed && !high.destroyed);
});

test('Levi spin, traces and Awakening draw finite, balanced Canvas geometry', () => {
  const state = fixture('levi', target('trace', 215, 86, 'overhead_beam'));
  const skin = CUBE_SKINS.find(({ id }) => id === 'levi')!;
  const materials = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    state.ammo = 15;
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 90; i++) {
      for (const effect of state.signature!.effects) {
        assert.equal(drawLeviSkill(ctx, effect, 25), true);
        if (effect.material) materials.add(effect.material);
      }
      drawLeviBlitz(ctx, state, skin, 25);
      drawLeviScreen(ctx, state, 960, 540);
      if (state.invincibleTimer) drawLeviWind(ctx, state, 960, 540);
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
  assert.deepEqual([...materials].sort(), ['levi-crescent', 'levi-spin']);
});

test('Blue pulls nearby hazards toward the travelling orb before erasing them', () => {
  const pulled = target('pull', 151);
  const saw = target('saw', 285, 71, 'sawblade');
  const far = target('outside', 44 + GOJO.blue.reach * 24 + 20);
  const gojo = fixture('gojo', pulled, saw, far);
  advance(gojo, 0, fire);
  const sphere = gojo.signature?.effects.find((effect) => effect.material === 'gojo-blue');
  assert.ok(sphere);
  assert.equal(sphere.duration, GOJO.blue.travel);
  assert.equal((sphere.track(1, gojo)?.to.x ?? 0) + sphere.shape.radius, 44 + GOJO.blue.reach * 24);
  advance(gojo, 0.09);
  const pull = gojo.signature?.gojoDistortions?.find((entry) => entry.target === pulled);
  assert.ok(pull && !pulled.destroyed);
  assert.ok(gojoDistortionPose(pull, gojo).scale < 0.9);
  advance(gojo, 0.31);
  assert.ok(pulled.destroyed && saw.destroyed && !far.destroyed);
});

test('Infinity suspends nearby traps for 100ms without permitting contact', () => {
  const saw = { ...target('saw', 81, 43, 'sawblade'), moveAmpY: 16, moveSpeed: 2 };
  const block = target('touching', 30, 0, 'block');
  const distant = { ...saw, id: 'distant', x: 850 };
  const domain = fixture('gojo', saw, block, distant);
  advance(domain, 0, form);
  assert.equal(domain.invincibleTimer, GOJO.domain.duration);
  advance(domain, 0.04);
  assert.ok(domain.signature?.gojoDistortions?.some((entry) => entry.target === saw && entry.mode === 'freeze'));
  assert.ok((saw.motionLag ?? 0) > 0.02);
  assert.ok(!saw.destroyed && !block.destroyed && domain.status === 'running');
  assert.equal(distant.motionLag, undefined);
  advance(domain, 0.08);
  assert.ok(saw.destroyed && block.destroyed && !distant.destroyed);
  advance(domain, 10);
  assert.equal(domain.invincibleTimer, 0);
});

test('Red propels hazards across the 45m lane and leaves flying silhouettes', () => {
  const beam = target('raised beam', 430, 181, 'overhead_beam');
  const low = target('low', 44 + GOJO.red.reach * 24 - 15);
  const outside = target('outside', low.x + 22);
  const gojo = fixture('gojo', beam, low, outside);
  advance(gojo, 0, form);
  advance(gojo, 0.09, fire);
  assert.ok(!beam.destroyed && !low.destroyed);
  assert.ok(gojo.signature?.effects.some((effect) => effect.material === 'gojo-red'));
  advance(gojo, 0.36);
  assert.ok(beam.destroyed && low.destroyed && !outside.destroyed);
  const launch = gojo.signature?.gojoDistortions?.find((entry) => entry.target === beam && entry.mode === 'launch');
  assert.ok(launch && gojoDistortionPose(launch, gojo).x > beam.x + 80);
});

test('Goku F fans three Ki Blasts from the ground to the elevated lane', () => {
  const straight = { ...target('straight', 470, 28), h: 12 };
  const up = target('up', 490, 81, 'sawblade');
  const down = { ...target('down', 510), h: 8 };
  const far = target('far', 44 + GOKU.ki.reach * 24 + 5);
  const state = fixture('goku', straight, up, down, far);
  const events = stepSimulation(state, 1 / 120, fire);
  assert.equal(state.signature?.effects.length, 3);
  for (let i = 0; i < 60; i++) events.push(...stepSimulation(state, 1 / 120, idle));
  assert.ok(straight.destroyed && up.destroyed && down.destroyed && !far.destroyed);
  assert.equal(events.filter((event) => event.type === 'goku_ki_impact').length, 3);
});

test('Kamehameha charges for 0.1s and follows the current height through a jump', () => {
  const near = target('low', 190);
  const end = target('edge', 44 + GOKU.beam.reach * 24 - 6, 34, 'overhead_beam');
  const beyond = target('outside', 44 + GOKU.beam.reach * 24 + 6, 34, 'overhead_beam');
  const high = target('high', 620, 129, 'sawblade');
  const state = fixture('goku', near, end, beyond, high);
  advance(state, 0.09, ultimate);
  assert.ok(!near.destroyed && !end.destroyed);
  advance(state, 0.045);
  assert.ok(near.destroyed && end.destroyed && !beyond.destroyed && !high.destroyed);
  const beam = state.signature!.effects[0];
  assert.equal(beam.duration, 0.6);
  assert.equal(beam.shape.radius, GOKU.beam.halfHeight);
  advance(state, 0.28, { ...idle, jumpPressed: true });
  assert.ok(high.destroyed);
  assert.equal(beam.shape.from.y, state.player.y + state.player.height * 0.55);
  advance(state, 0.42);
  assert.equal(state.signature!.effects.length, 0);
});

test('Ultra Instinct bursts nearby obstacles and counters every ordinary trap without consuming charges', () => {
  const near = target('burst', 87);
  const state = fixture('goku', near);
  const awaken = stepSimulation(state, 1 / 120, strongest);
  assert.equal(state.invincibleTimer, 10);
  assert.ok(near.destroyed && awaken.some((event) => event.type === 'goku_instinct'));
  const counters: string[] = [];
  for (const kind of ['spike', 'sawblade', 'overhead_beam', 'block'] as const) {
    const obstacle = target(kind, 17, kind === 'spike' || kind === 'block' ? 0 : 17, kind);
    state.obstacles = [obstacle];
    counters.push(...stepSimulation(state, 1 / 120, idle).map((event) => event.type));
    assert.equal(obstacle.destroyed, true);
    assert.equal(state.status, 'running');
  }
  assert.equal(counters.filter((type) => type === 'goku_counter').length, 4);
  assert.equal(state.signature?.charges, 0);
  const pit = { ...target('pit', -100, -200, 'pit'), w: 400 };
  const fall = fixture('goku', pit);
  advance(fall, 0.65, form);
  assert.equal(fall.status, 'running');
  assert.ok((fall.skillPitShieldTimer ?? 0) > 0 && fall.player.y >= 0);
});

test('Goku warps with a 35m punch and instantly fires a twice-thick 0.8s silver beam', () => {
  const inside = target('inside', 44 + GOKU.warp.reach * 24 - 6);
  const outside = target('outside', 44 + GOKU.warp.reach * 24 + 6);
  const state = fixture('goku', inside, outside);
  advance(state, 0, form);
  advance(state, 0, fire);
  assert.equal(state.player.x, GOKU.warp.dash * 24);
  assert.ok(inside.destroyed && !outside.destroyed);
  advance(state, 0.40);
  const above = target('above', state.player.x + 140, 84, 'overhead_beam');
  state.obstacles = [above];
  const released = stepSimulation(state, 1 / 120, ultimate);
  const beam = state.signature!.effects.find((effect) => effect.material === 'goku-instinct-beam');
  assert.ok(beam && released.some((e) => e.type === 'goku_kamehameha'));
  assert.equal(beam.stage, 'active');
  assert.equal(beam.delay, 0);
  assert.equal(beam.duration, GOKU.beam.instinctDuration);
  assert.equal(beam.shape.radius, GOKU.beam.halfHeight * 2);
  assert.ok(above.destroyed);

  const pit = { ...target('pit', 195, -200, 'pit'), w: 120 };
  const ledge = fixture('goku', pit);
  advance(ledge, 0, form);
  advance(ledge, 0, fire);
  assert.ok(ledge.player.x > 0 && ledge.player.x + ledge.player.size < pit.x);
  assert.equal(ledge.status, 'running');
});

test('Goku’s Ki, beams and silver effects draw finite and balanced Canvas geometry', () => {
  const state = fixture('goku');
  const skin = CUBE_SKINS.find(({ id }) => id === 'goku')!;
  let depth = 0;
  const materials = new Set<string>();
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    state.ammo = 15;
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 110; i++) {
      for (const effect of state.signature!.effects) {
        assert.equal(drawGokuSkill(ctx, effect, 25), true);
        if (effect.material) materials.add(effect.material);
      }
      if (state.invincibleTimer > 0) drawGokuSky(ctx, state, 960, 410);
      drawGokuAura(ctx, state, skin, 25);
      drawGokuAwaken(ctx, state, 25, 0.85, 410);
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
  assert.deepEqual([...materials].sort(), ['goku-instinct-beam', 'goku-kamehameha', 'goku-ki', 'goku-warp']);
});

test('Brawler punches break blocks, lasers, and platforms and lifts his body on the uppercut', () => {
  const block = target('block', 100, 0, 'block');
  const beam = target('beam', 110, 32, 'overhead_beam');
  const plat = target('plat', 120, 12, 'moving_platform');
  const brawler = fixture('dan-brawler', block, beam, plat);
  advance(brawler, 0.22, fire);
  assert.equal(block.destroyed, true);
  assert.equal(beam.destroyed, true);
  assert.equal(plat.destroyed, true);
  const uppercut = fixture('dan-brawler');
  advance(uppercut, 0.47, ultimate);
  assert.ok(uppercut.player.y > 85);
});

test('Luffy respects Gatling range and jumps higher in Gear 5', () => {
  const near = target('near', 310);
  const far = target('far', 44 + LUFFY.jet.reach * 24 + 5);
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

test('One clone charges up to 24m, stops at first contact and bursts after the pull', () => {
  const first = target('first', 214);
  const nearby = target('nearby', 282, 58, 'sawblade');
  const outside = target('outside', 540);
  const naruto = fixture('naruto', first, nearby, outside);
  advance(naruto, 0, fire);
  const clone = naruto.signature?.effects.find((effect) => effect.material === 'naruto-clone');
  assert.ok(clone);
  assert.equal(clone.shape.to.x + clone.shape.radius, 44 + NARUTO.rasengan.reach * 24);
  assert.equal(naruto.signature?.effects.filter((effect) => effect.material === 'naruto-clone').length, 1);
  advance(naruto, 0.17);
  assert.ok(naruto.signature?.effects.some((effect) => effect.material === 'naruto-rasengan-burst' && effect.stage === 'warning'));
  assert.ok(!first.destroyed && !nearby.destroyed);
  advance(naruto, 0.27);
  assert.ok(first.destroyed && nearby.destroyed && !outside.destroyed);
  assert.equal(naruto.player.x, 0);
});

test('Rasenshuriken pierces small traps before a raised beam triggers a 0.25s dome', () => {
  const first = target('first', 172);
  const low = target('low', 650);
  const high = target('high', 658, 182, 'sawblade');
  const beam = target('beam', 620, 176, 'overhead_beam');
  const outside = target('outside', 900);
  const state = fixture('naruto', first, low, high, beam, outside);
  advance(state, 0.38, ultimate);
  assert.ok(first.destroyed);
  const dome = state.signature?.effects.find((effect) => effect.material === 'naruto-vortex');
  assert.ok(dome);
  assert.equal(dome.duration, NARUTO.wind.blastDuration);
  assert.equal(dome.track(0, state)?.radius, NARUTO.wind.domeStart);
  assert.equal(dome.track(1, state)?.radius, NARUTO.wind.domeRadius);
  assert.ok(state.shakeTrauma > 0);
  advance(state, 0.3);
  assert.ok(low.destroyed && high.destroyed && beam.destroyed && !outside.destroyed);
});

test('Rasenshuriken flies 75m and opens a dome without a stopping obstacle', () => {
  const edge = 44 + NARUTO.wind.reach * 24;
  const hit = target('inside dome', edge + 67, 27, 'sawblade');
  const miss = target('outside', edge + 155);
  const state = fixture('naruto', hit, miss);
  advance(state, 0, ultimate);
  const disc = state.signature?.effects[0];
  assert.ok(disc);
  assert.equal(disc.shape.to.x + disc.shape.radius, edge);
  advance(state, 0.85);
  assert.ok(hit.destroyed && !miss.destroyed);
});

test('Kurama lasts ten seconds, intercepts hazards and empowers Rasengan to three times its size', () => {
  const near = target('entry', 106);
  const state = fixture('naruto', near);
  advance(state, 0, form);
  assert.equal(state.energy, 0);
  assert.equal(state.invincibleTimer, NARUTO.cloak.duration);
  assert.ok(near.destroyed);
  for (const kind of ['sawblade', 'overhead_beam', 'block'] as const) {
    const incoming = target(kind, 83, 15, kind);
    state.obstacles = [incoming];
    advance(state, 0);
    assert.ok(incoming.destroyed && state.status === 'running', kind);
  }
  assert.equal(state.signature?.narutoTailHits?.length, 4);
  const edge = target('edge', 44 + NARUTO.rasengan.massiveReach * 24 - 12);
  const far = target('past', edge.x + 20);
  state.obstacles = [edge, far];
  advance(state, 0, fire);
  assert.equal(state.signature?.effects.find((effect) => effect.material === 'naruto-massive')?.shape.radius, NARUTO.rasengan.radius * 3);
  advance(state, 0.6);
  assert.ok(edge.destroyed && !far.destroyed);
  advance(state, NARUTO.cloak.duration);
  assert.equal(state.invincibleTimer, 0);
  advance(state, 0, fire);
  assert.ok(state.signature?.effects.some((effect) => effect.material === 'naruto-clone'));
});

test('Beast Bomb detonates on contact and clears the viewport ahead without consuming coins', () => {
  const state = fixture('naruto');
  const width = 640;
  const height = 420;
  state.viewport = { width, height };
  const frame = getPlayfieldFrame(width, height, state.player.x);
  const right = frame.cameraX + width / frame.scale;
  const first = target('contact', 235, 110, 'overhead_beam');
  const high = target('edge', right - 20, 197, 'sawblade');
  const floor = target('floor', right - 75);
  const coin = target('coin', 288, 25, 'coin');
  const beyond = target('outside', right + 3);
  state.obstacles = [first, high, floor, coin, beyond];
  advance(state, 0, form);
  advance(state, 0.1, ultimate);
  assert.ok(!first.destroyed && !high.destroyed);
  advance(state, 0.22);
  assert.ok(first.destroyed && high.destroyed && floor.destroyed && !coin.destroyed && !beyond.destroyed);
  const column = state.signature?.effects.find((effect) => effect.material === 'naruto-bomb-blast');
  assert.ok(column);
  assert.ok(column.origin.x < first.x);
});

test('Naruto effects and cloak draw finite and balanced Canvas paths', () => {
  const skin = CUBE_SKINS.find(({ id }) => id === 'naruto')!;
  const state = fixture(skin.id, target('clone-contact', 216));
  const materials = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth += 1;
        if (name === 'restore') depth -= 1;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    if (command === form) state.obstacles = [target('tail-trigger', 100)];
    if (command === ultimate) state.ammo = 15;
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 224; i += 1) {
      for (const effect of state.signature!.effects) {
        assert.equal(drawNarutoSkill(ctx, state, skin, effect, 25), true);
        if (effect.stage === 'active' && effect.material) materials.add(effect.material);
      }
      if (state.invincibleTimer > 0) {
        drawNarutoCloak(ctx, state, 25);
        drawNarutoSky(ctx, state, 560, 410);
        drawNarutoTailStrikes(ctx, state, 25);
      }
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
  assert.deepEqual([...materials].sort(), ['naruto-bomb', 'naruto-bomb-blast', 'naruto-clone', 'naruto-fox',
    'naruto-massive', 'naruto-rasengan-burst', 'naruto-smoke', 'naruto-vortex', 'naruto-wind']);
});

test('Chidori stops at its first trap and arcs to just two nearby hazards', () => {
  const first = target('first', 230);
  const highSaw = target('saw', 252, 94, 'sawblade');
  const next = target('next', 300);
  const third = target('third', 350);
  const downstream = target('downstream', 525);
  const sasuke = fixture('sasuke', downstream, third, highSaw, next, first);
  advance(sasuke, 0, fire);
  assert.ok(first.destroyed && highSaw.destroyed && next.destroyed);
  assert.ok(!third.destroyed && !downstream.destroyed);
  assert.equal(sasuke.signature?.effects.filter((effect) => effect.material === 'sasuke-chain').length, SASUKE.spear.chain);
  const empty = fixture('sasuke');
  const far = target('past spear', 44 + SASUKE.spear.reach * 24 + 2);
  empty.obstacles = [far];
  advance(empty, 0, fire);
  const spear = empty.signature?.effects.find((effect) => effect.material === 'sasuke-spear');
  assert.ok(spear);
  assert.equal(spear.shape.to.x - spear.shape.from.x, SASUKE.spear.reach * 24);
  assert.ok(!far.destroyed);
});

test('Amaterasu burns the 70m strip immediately and catches new hazards for 0.7s', () => {
  const low = target('low', 282);
  const high = target('beam', 1120, 172, 'overhead_beam');
  const coin = target('coin', 658, 32, 'coin');
  const outside = target('outside', 44 + SASUKE.flame.reach * 24 + 6);
  const sasuke = fixture('sasuke', low, high, coin, outside);
  advance(sasuke, 0, ultimate);
  assert.ok(low.destroyed && high.destroyed && !coin.destroyed && !outside.destroyed);
  const zone = sasuke.signature?.effects.find((effect) => effect.material === 'sasuke-amaterasu');
  assert.ok(zone);
  assert.equal(zone.duration, SASUKE.flame.duration);
  advance(sasuke, 0.31);
  const entering = target('entering', 740, 106, 'sawblade');
  sasuke.obstacles.push(entering);
  advance(sasuke, 0);
  assert.ok(entering.destroyed);
  advance(sasuke, 0.48);
  const later = target('late', 830);
  sasuke.obstacles.push(later);
  advance(sasuke, 0);
  assert.ok(!later.destroyed);
});

test('Susanoo protects and sweeps both height lanes for ten seconds', () => {
  const first = target('burst', 131);
  const sasuke = fixture('sasuke', first);
  advance(sasuke, 0, form);
  assert.ok(first.destroyed);
  assert.equal(sasuke.invincibleTimer, SASUKE.armor.duration);
  const overhead = target('armor contact', 79, 105, 'overhead_beam');
  const pit = { ...target('pit', -100, -180, 'pit'), w: 280 };
  sasuke.obstacles = [overhead, pit];
  advance(sasuke, 0.25);
  assert.ok(overhead.destroyed && sasuke.status === 'running');
  assert.equal(sasuke.player.y, 0);
  const low = target('sword-low', 770);
  const high = target('sword-high', 44 + SASUKE.sword.reach * 24 - 4, 136, 'sawblade');
  const far = target('outside', high.x + 12, 0, 'block');
  sasuke.obstacles = [low, high, far];
  advance(sasuke, 0.55, fire);
  assert.ok(low.destroyed && high.destroyed && !far.destroyed);
  advance(sasuke, 10);
  assert.equal(sasuke.invincibleTimer, 0);
});

test('Indra clears the visible lane ahead and voltage catches a late hazard', () => {
  const sasuke = fixture('sasuke');
  const width = 840;
  const height = 420;
  sasuke.viewport = { width, height };
  const frame = getPlayfieldFrame(width, height, sasuke.player.x);
  const edge = frame.cameraX + width / frame.scale;
  const low = target('ground', 380);
  const high = target('roof', edge - 24, frame.groundScreenY / frame.scale - 31, 'overhead_beam');
  const coin = target('coin', 420, 45, 'coin');
  const beyond = target('outside', edge + 8);
  sasuke.obstacles = [low, high, coin, beyond];
  advance(sasuke, 0, form);
  advance(sasuke, 0.49, ultimate);
  assert.ok(low.destroyed && high.destroyed && !coin.destroyed && !beyond.destroyed);
  assert.ok(sasuke.signature?.effects.some((effect) => effect.material === 'sasuke-voltage'));
  const incoming = target('voltage', edge - 70, 93, 'sawblade');
  sasuke.obstacles.push(incoming);
  advance(sasuke, 0);
  assert.ok(incoming.destroyed);
});

test('Sasuke draws the seven skill materials and translucent armor with balanced Canvas state', () => {
  const sasuke = fixture('sasuke', target('shaft', 226), target('arc', 281, 70, 'sawblade'));
  const seen = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    sasuke.ammo = 15;
    stepSimulation(sasuke, 1 / 120, command);
    for (let i = 0; i < 98; i++) {
      for (const effect of sasuke.signature?.effects ?? []) {
        assert.ok(drawSasukeSkill(ctx, sasuke, effect, 20));
        if (effect.material) seen.add(effect.material);
      }
      if (sasuke.invincibleTimer > 0) {
        drawSasukeArmor(ctx, sasuke, 20);
        drawSasukeSky(ctx, sasuke, 600, 400);
      }
      assert.equal(depth, 0);
      stepSimulation(sasuke, 1 / 120, idle);
    }
  }
  assert.deepEqual([...seen].sort(), ['sasuke-amaterasu', 'sasuke-arrow', 'sasuke-chain', 'sasuke-crescent',
    'sasuke-gaze', 'sasuke-spear', 'sasuke-voltage']);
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
  const low = target('low', 465);
  const high = target('high', 462, 119);
  const beyond = target('beyond', 44 + ZORO.cannon.reach * 24 + 4);
  const zoro = fixture('zoro', low, high, beyond);
  advance(zoro, 0.54, fire);
  assert.ok(low.destroyed && !high.destroyed);
  advance(zoro, 0.32);
  assert.ok(high.destroyed && !beyond.destroyed);
});

test('Zoro uses energy for King of Hell and widens the next Asura cuts during Haki', () => {
  const start = fixture('zoro').player.size / 2;
  const edge = target('king-edge', start + ZORO.king.reach * 24 - 6, 25, 'sawblade');
  const outside = target('beyond-king', start + ZORO.king.reach * 24 + 5, 25, 'sawblade');
  const powered = fixture('zoro', edge, outside);
  advance(powered, 0.38, form);
  assert.ok(!edge.destroyed);
  assert.equal(powered.energy, 0);
  assert.equal(powered.ammo, 15);
  advance(powered, 1.10);
  assert.ok(edge.destroyed && !outside.destroyed);

  const normal = fixture('zoro');
  for (const [state, material, radius] of [
    [normal, 'zoro-asura', ZORO.asura.radius],
    [powered, 'zoro-haki', ZORO.asura.hakiRadius],
  ] as const) {
    advance(state, 0, ultimate);
    assert.equal(state.signature?.effects.length, 3);
    assert.ok(state.signature?.effects.every((effect) =>
      effect.material === material && effect.shape.radius === radius &&
      effect.shape.to.x + radius - effect.origin.x === ZORO.asura.reach * 24));
    const converged = state.signature!.effects.map((effect) => effect.track(1, state)!.to.y);
    assert.ok(Math.max(...converged) - Math.min(...converged) < 1e-8);
  }
  advance(powered, ZORO.king.duration);
  advance(powered, 0, ultimate);
  assert.equal(powered.signature?.effects.length, 3);
  assert.ok(powered.signature.effects.every((effect) => effect.material === 'zoro-asura'));
});

test('Zoro sword paths, Asura spirits and Haki aura draw finite Canvas geometry', () => {
  const state = fixture('zoro');
  const skin = CUBE_SKINS.find(({ id }) => id === state.signature!.skinId)!;
  const materials = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth += 1;
        if (name === 'restore') depth -= 1;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, ultimate]) {
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 190; i += 1) {
      for (const effect of state.signature!.effects) {
        assert.equal(drawZoroSkill(ctx, state, skin, effect, 25), true);
        if (effect.stage === 'active' && effect.material) materials.add(effect.material);
      }
      if (state.invincibleTimer > 0) drawZoroHaki(ctx, state, 25);
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
  assert.deepEqual([...materials].sort(), ['zoro-asura', 'zoro-cannon', 'zoro-haki', 'zoro-king']);
});

test('Saitama combo staggers three punch lanes and preserves targets beyond its reach', () => {
  const low = target('low', 558);
  const high = target('high', 552, 105, 'sawblade');
  const far = target('far', 44 + SAITAMA.combo.reach * 24 + 4);
  const state = fixture('saitama', low, high, far);
  advance(state, 0.48, fire);
  assert.ok(low.destroyed && !high.destroyed);
  advance(state, 0.35);
  assert.ok(high.destroyed && !far.destroyed);
  assert.equal(state.ammo, 12);
});

test('Saitama flips the ground with B and widens the next Serious Punch during focus', () => {
  const edge = target('edge', 44 + SAITAMA.flip.reach * 24 - 6, 74, 'sawblade');
  const far = target('far', 44 + SAITAMA.flip.reach * 24 + 6, 74, 'sawblade');
  const powered = fixture('saitama', edge, far);
  advance(powered, 0.36, strongest);
  assert.equal(powered.energy, 0);
  assert.equal(powered.ammo, 15);
  assert.ok(!edge.destroyed);
  advance(powered, 1.25);
  assert.ok(edge.destroyed && !far.destroyed);

  for (const [state, boosted] of [[fixture('saitama'), false], [powered, true]] as const) {
    const high = target('high', 1680, 144, 'sawblade');
    const edge = target('edge', 44 + SAITAMA.serious.reach * 24 - 6, 25, 'sawblade');
    const far = target('far', 44 + SAITAMA.serious.reach * 24 + 6, 25, 'sawblade');
    state.obstacles = [high, edge, far];
    advance(state, 1.46, ultimate);
    assert.equal(high.destroyed === true, boosted);
    assert.ok(edge.destroyed && !far.destroyed);
  }
});

test('Saitama pressure rings and terrain debris draw balanced Canvas paths', () => {
  const state = fixture('saitama');
  const materials = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth += 1;
        if (name === 'restore') depth -= 1;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, ultimate]) {
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 190; i++) {
      for (const effect of state.signature!.effects) {
        assert.equal(drawSaitamaSkill(ctx, state, effect, 25), true);
        if (effect.stage === 'active' && effect.material) materials.add(effect.material);
      }
      if (state.invincibleTimer > 0) drawSaitamaFocus(ctx, state, 25);
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
  assert.deepEqual([...materials].sort(), ['saitama-combo', 'saitama-flip', 'saitama-serious', 'saitama-serious-powered']);
});

test('Sukuna F cuts immediately, alternates patterns, breaks overhead beams, and replaces generic debris with fragments', () => {
  const saw = target('saw', 260, 55, 'sawblade');
  const spike = target('spike', 430);
  const outside = target('outside', 44 + SUKUNA.slash.reach * 24 + 4);
  const beam = target('beam', 290, 70, 'overhead_beam');
  const state = fixture('sukuna', saw, spike, outside, beam);
  const events = stepSimulation(state, 1 / 120, fire);
  assert.ok(saw.destroyed && spike.destroyed && beam.destroyed && !outside.destroyed);
  assert.equal(state.hitstopTimer, 0.02);
  assert.equal(state.obstaclesDestroyed, 3);
  assert.equal(events.some((event) => event.type === 'obstacle_destroy'), false);
  assert.deepEqual(state.signature?.sukunaCuts?.map((cut) => cut.pattern), ['down', 'down', 'down']);
  for (const pattern of ['up', 'cross', 'down']) {
    advance(state, 0.23);
    assert.equal(stepSimulation(state, 1 / 120, fire).find((event) => event.type === 'sukuna_slice')?.detail, pattern);
  }
});

test('Fuga pierces hazards, detonates on a large block, and rises to hit high targets', () => {
  const spike = target('spike', 220);
  const saw = target('saw', 304, 40, 'sawblade');
  const tall = { ...target('block', 440, 0, 'block'), h: 85, w: 84 };
  const aerial = target('air', 450, 460, 'sawblade');
  const safe = target('past-column', 610);
  const state = fixture('sukuna', spike, saw, tall, aerial, safe);
  advance(state, 0.14, ultimate);
  assert.ok(!spike.destroyed && !saw.destroyed);
  assert.equal(state.signature?.effects[0].stage, 'warning');
  advance(state, 0.36);
  assert.ok(spike.destroyed && saw.destroyed && tall.destroyed && aerial.destroyed && !safe.destroyed);
  const col = state.signature?.effects.find((effect) => effect.material === 'sukuna-column');
  assert.ok(col && col.origin.x < tall.x && col.origin.x > tall.x - 40);

  const open = fixture('sukuna');
  advance(open, 0.63, ultimate);
  const end = open.signature?.effects.find((effect) => effect.material === 'sukuna-column');
  assert.equal(end?.origin.x, 44 + SUKUNA.fuga.reach * 24 - SUKUNA.fuga.radius);
});

test('Sukuna Domain has automatic near cuts, World Slash breaks overhead beams, and Hell Fuga is instant', () => {
  const nearby = target('nearby', 135);
  const beam = target('beam', 1030, 84, 'overhead_beam');
  const state = fixture('sukuna', nearby, beam);
  advance(state, 0, strongest);
  assert.equal(state.invincibleTimer, SUKUNA.domain.duration);
  assert.ok(nearby.destroyed && !beam.destroyed);
  advance(state, 0.15, fire);
  assert.ok(beam.destroyed);
  assert.equal(state.signature?.sukunaCuts?.find((cut) => cut.x === beam.x)?.pattern, 'world');
  const block = { ...target('block', 420, 0, 'block'), w: 83, h: 67 };
  const distant = target('shock', 1440);
  state.obstacles = [block, distant];
  advance(state, 0, ultimate);
  assert.equal(state.signature?.cast?.chargeDuration, 0);
  assert.equal(state.signature?.effects.find((effect) => effect.material === 'sukuna-hell-arrow')?.stage, 'active');
  advance(state, 0.62);
  assert.ok(block.destroyed && distant.destroyed);
  const hell = state.signature?.effects.find((effect) => effect.material === 'sukuna-hell-column');
  assert.equal(hell?.shape.radius, SUKUNA.fuga.domainColumn * 24);
  const after = target('after', 125);
  state.obstacles = [after];
  state.invincibleTimer = 0.001;
  advance(state, 0.05);
  assert.ok(!after.destroyed);
});

test('Sukuna fragments, Fuga and Domain draw finite, balanced Canvas geometry', () => {
  const state = fixture('sukuna', target('slice', 215));
  let depth = 0;
  const materials = new Set<string>();
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth += 1;
        if (name === 'restore') depth -= 1;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    state.ammo = 15;
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 190; i++) {
      for (const effect of state.signature!.effects) {
        assert.equal(drawSukunaSkill(ctx, effect, 25), true);
        if (effect.material) materials.add(effect.material);
      }
      drawSukunaCuts(ctx, state, 25);
      drawSukunaScreen(ctx, state, 950, 540);
      if (state.invincibleTimer > 0) {
        drawSukunaShrine(ctx, state, 950, 540, 400);
        drawSukunaAura(ctx, state, 25);
      }
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
  assert.deepEqual([...materials].sort(), ['sukuna-arrow', 'sukuna-column', 'sukuna-hell-arrow', 'sukuna-hell-column',
    'sukuna-scorch', 'sukuna-shock', 'sukuna-sweep', 'sukuna-world']);
});

test('Armin holds his height for 0.15s, then grapples the nearest obstacle and spins through it', () => {
  const near = target('near', 286, 70, 'sawblade');
  const far = target('far', 489, 74, 'sawblade');
  const armin = fixture('armin', near, far);
  armin.player.y = 105;
  armin.player.vy = -300;
  armin.player.grounded = false;
  advance(armin, ARMIN.grapple.hang, fire);
  assert.equal(armin.player.y, 105);
  assert.equal(armin.player.x, 0);
  assert.equal(armin.signature?.movement?.armin?.anchor.x, near.x);
  assert.ok(!near.destroyed);
  advance(armin, 0.34);
  assert.ok(armin.player.x > 180 && near.destroyed && !far.destroyed);
  assert.equal(armin.isColossal, false);

  const open = fixture('armin');
  advance(open, 0, fire);
  assert.equal(open.signature?.movement?.armin?.anchor.x, 44 + ARMIN.grapple.reach * 24);
});

test('Armin Q throws two parallel spears, pins before exploding and breaks overhead beams without transforming', () => {
  const block = { ...target('block', 330, 0, 'block'), h: 46 };
  const beam = target('beam', 330, 69, 'overhead_beam');
  const saw = target('near-blast', 384, 42, 'sawblade');
  const state = fixture('armin', block, beam, saw);
  advance(state, 0.21, ultimate);
  const effects = state.signature!.effects.filter((effect) => effect.material === 'armin-spear-blast');
  assert.equal(effects.length, 2);
  assert.ok(effects.every((effect) => effect.stage === 'warning' && effect.delay === ARMIN.spear.fuse));
  assert.ok(!block.destroyed && !beam.destroyed && !saw.destroyed);
  advance(state, 0.31);
  assert.ok(block.destroyed && beam.destroyed && saw.destroyed);
  assert.equal(state.isColossal, false);
  assert.equal(state.titanFormTimer, 0);
  assert.equal(state.hollowPurple, null);

  const open = fixture('armin');
  advance(open, 0.57, ultimate);
  const pins = open.signature!.effects.filter((effect) => effect.material === 'armin-spear-blast');
  assert.equal(pins.length, 2);
  assert.ok(pins.every((effect) => effect.origin.x === 44 + ARMIN.spear.reach * 24 - 13));
});

test('Armin B clears only visible destructible obstacles, enlarges the body, and has two distinct Titan attacks', () => {
  const screen = { width: 560, height: 400 };
  const frame = getPlayfieldFrame(screen.width, screen.height, 0);
  const edge = frame.cameraX + screen.width / frame.scale;
  const visible = target('visible', edge - 5, 125, 'overhead_beam');
  const platform = target('platform', 290, 115, 'moving_platform');
  const hidden = target('outside', edge + 4);
  const above = target('above', 250, frame.groundScreenY / frame.scale + 4);
  const coin = target('coin', 200, 10, 'coin');
  const state = fixture('armin', visible, platform, hidden, above, coin);
  state.viewport = screen;
  state.speed = state.baseSpeed = 200;
  advance(state, 0, strongest);
  assert.equal(state.isColossal, true);
  assert.equal(state.player.height, 44 * 5);
  assert.equal(state.player.size, state.player.height);
  assert.ok(state.speed < state.baseSpeed);
  assert.equal(state.invincibleTimer, ARMIN.titan.duration);
  assert.ok(visible.destroyed && platform.destroyed && !hidden.destroyed && !above.destroyed && !coin.destroyed);

  state.speed = state.baseSpeed = 0;
  const body = target('body', state.player.x + 151, 168, 'overhead_beam');
  const hand = target('hand', state.player.x + state.player.size * 0.8 + ARMIN.sweep.reach * 24 - 8, 128, 'sawblade');
  const ground = target('ground', state.player.x + 670);
  state.obstacles = [body, hand, ground];
  advance(state, 0.73, fire);
  assert.ok(body.destroyed && hand.destroyed && ground.destroyed);
  assert.equal(state.status, 'running');

  const steam = target('steam', state.player.x + state.player.size + ARMIN.steam.reach * 24 - 8, 146, 'sawblade');
  const beam = target('steam-beam', state.player.x + 1520, 92, 'overhead_beam');
  const steamGround = target('steam-ground', state.player.x + 1240);
  state.obstacles = [steam, beam, steamGround];
  advance(state, 0.79, ultimate);
  assert.ok(steam.destroyed && beam.destroyed && steamGround.destroyed);
  assert.equal(state.signature?.effects.find((effect) => effect.material === 'armin-steam')?.duration, 0.8);
  selectSignatureSkin(state, 'adam');
  assert.equal(state.isColossal, false);
  assert.equal(state.player.size, 44);
});

test('Armin effects draw balanced Canvas geometry and cap the white flash at 0.12s', () => {
  const state = fixture('armin');
  let depth = 0;
  let alpha = 1;
  const ctx = new Proxy({}, {
    set(_target, name, value) {
      if (name === 'globalAlpha') alpha = value;
      return true;
    },
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        if (name === 'fillRect' && args[0] === 0 && args[1] === 0 && args[2] === 960 && args[3] === 540) {
          assert.ok(state.time - state.signature!.arminBurst!.at < ARMIN.titan.flash);
          assert.ok(alpha <= 0.70);
        }
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    state.ammo = 15;
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 158; i++) {
      for (const effect of state.signature!.effects) assert.equal(drawArminSkill(ctx, effect, 25), true);
      drawArminGrapple(ctx, state, 25);
      if (state.isColossal) {
        drawArminHeat(ctx, state, 960, 410);
        drawColossalTitanForm(ctx, 165, state.player.y, state.player.size, 'run', state.time,
          state.invincibleTimer, ARMIN.titan.duration, false, true);
      }
      drawArminBurst(ctx, state, 960, 540, 25, 0.85, 410);
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
});

test('Jin-Woo collects each shadow once, while the powered daggers double the strike range', () => {
  const first = target('first', 265);
  const last = target('edge', 44 + JINWOO.knives.reach * 24 - 6, 25, 'sawblade');
  const far = target('far', 44 + JINWOO.knives.reach * 24 + 6, 25);
  const normal = fixture('jinwoo', first, last, far);
  normal.energy = 0;
  advance(normal, JINWOO.knives.duration + 0.01, fire);
  assert.ok(first.destroyed && last.destroyed && !far.destroyed);
  assert.equal(normal.signature?.shadowSouls?.length, 2);
  assert.equal(normal.energy, 0);
  advance(normal, JINWOO.knives.soulTravel);
  assert.equal(normal.energy, 2 * JINWOO.knives.soulEnergy);

  const targetAtDoubleRange = target('double', 44 + JINWOO.knives.reach * 48 - 6, 25, 'sawblade');
  const powered = fixture('jinwoo', targetAtDoubleRange);
  advance(powered, 0, form);
  advance(powered, 0, fire);
  assert.equal(powered.signature?.effects.filter((effect) => effect.material === 'jinwoo-echo').length, 2);
  advance(powered, 0.16);
  assert.ok(targetAtDoubleRange.destroyed);
  assert.equal(powered.signature?.shadowSouls?.length, 1);
  advance(powered, JINWOO.knives.soulTravel);
  assert.equal(powered.energy, JINWOO.knives.soulEnergy);
});

test('Ruler’s Authority disarms and flattens an overhead beam before counting its destruction', () => {
  const beam = target('beam', 255, 82, 'overhead_beam');
  const beyond = target('beyond', 44 + JINWOO.authority.reach * 24 + 6, 25, 'sawblade');
  const state = fixture('jinwoo', beam, beyond);
  const fired = stepSimulation(state, 1 / 120, ultimate);
  for (let i = 0; i < 47; i++) {
    if (beam.shadowCrushUntil !== undefined) break;
    fired.push(...stepSimulation(state, 1 / 120, idle));
  }
  assert.equal(fired.filter((event) => event.type === 'jinwoo_authority').length, 1);
  assert.ok(beam.shadowCrushUntil !== undefined && !beam.destroyed);
  assert.ok(Math.abs(beam.shadowCrushUntil - state.time - JINWOO.authority.crush) < 1e-8);
  assert.equal(state.obstaclesDestroyed, 0);
  advance(state, 0.09);
  assert.ok(!beam.destroyed);
  const finished = stepSimulation(state, 1 / 120, idle);
  finished.push(...stepSimulation(state, 1 / 120, idle));
  assert.equal(finished.filter((event) => event.type === 'jinwoo_dust').length, 1);
  assert.ok(beam.destroyed && !beyond.destroyed);
  assert.equal(state.obstaclesDestroyed, 1);
});

test('Arise spawns two lane-specific shadows and gives Q a beam ending at the right edge of the view', () => {
  const low = target('low', 136);
  const above = target('above', 221, 124, 'overhead_beam');
  const outside = target('outside', 215, 290, 'sawblade');
  const state = fixture('jinwoo', low, above, outside);
  state.viewport = { width: 740, height: 480 };
  const deployed = stepSimulation(state, 1 / 120, strongest);
  assert.equal(state.invincibleTimer, 10);
  assert.deepEqual(state.signature?.shadowMinions?.map(({ kind, x }) => [kind, x]), [['igris', 120], ['beru', 200]]);
  assert.deepEqual(deployed.filter((event) => event.type === 'jinwoo_minion').map((event) => event.detail), ['igris', 'beru']);
  assert.ok(low.destroyed && above.destroyed && !outside.destroyed);

  const frame = getPlayfieldFrame(state.viewport.width, state.viewport.height, state.player.x);
  const right = frame.cameraX + state.viewport.width / frame.scale;
  const nearEdge = target('near-edge', right - 6, 25, 'sawblade');
  const offscreen = target('offscreen', right + 6, 25);
  state.obstacles = [nearEdge, offscreen];
  advance(state, 0.24, ultimate);
  assert.ok(nearEdge.destroyed && !offscreen.destroyed);
  assert.ok(state.signature?.effects.some((effect) => effect.material === 'jinwoo-legion-beam'));
  assert.equal(state.signature?.shadowEyes?.length, 8);
  state.invincibleTimer = 0.001;
  advance(state, 0.01);
  assert.equal(state.signature?.shadowMinions, undefined);
  assert.equal(state.signature?.shadowEyes, undefined);
});

test('Jin-Woo renders souls, shadows, eye traces, crush rings and each skill with finite Canvas geometry', () => {
  const obstacle = target('shadow', 555);
  const state = fixture('jinwoo', obstacle);
  const skin = CUBE_SKINS.find(({ id }) => id === 'jinwoo')!;
  const materials = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    state.ammo = 15;
    stepSimulation(state, 1 / 120, command);
    for (let i = 0; i < 145; i++) {
      for (const effect of state.signature!.effects) {
        assert.equal(drawJinwooSkill(ctx, state, skin, effect, 25), true);
        if (effect.material) materials.add(effect.material);
      }
      drawJinwooShadows(ctx, state, 25);
      drawJinwooEyes(ctx, state, 25);
      drawJinwooCrush(ctx, 330, -18, 120, 44, 0.55);
      if (state.invincibleTimer > 0) {
        drawJinwooAura(ctx, state, 25);
        drawJinwooNight(ctx, state, 960, 410);
        drawJinwooArise(ctx, state, 960, 540, 410);
      }
      assert.equal(depth, 0);
      stepSimulation(state, 1 / 120, idle);
    }
  }
  assert.deepEqual([...materials].sort(), ['jinwoo-authority', 'jinwoo-daggers', 'jinwoo-echo', 'jinwoo-legion-beam']);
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

test('TNT arcs, bounces once, then fuses before breaking ground and overhead traps', () => {
  const center = 44 + STEVE.tnt.reach * 24 - STEVE.tnt.body;
  const hit = target('inside', center - 44, 0, 'sawblade');
  const beam = target('beam', center + 30, 64, 'overhead_beam');
  const miss = target('outside', center + STEVE.tnt.blast * 24 + 5);
  const steve = fixture('steve-miner', hit, beam, miss);
  const step = 1 / 120;
  stepSimulation(steve, step, ultimate);
  let bounces = 0;
  let maxY = 0;
  for (let i = 1; i < 77; i++) {
    const events = stepSimulation(steve, step, idle);
    bounces += events.filter((event) => event.type === 'steve_bounce').length;
    const flying = steve.signature?.effects.find((effect) => effect.material === 'steve-tnt');
    maxY = Math.max(maxY, flying?.shape.to.y ?? 0);
  }
  assert.equal(bounces, 1);
  assert.ok(maxY > 100);
  assert.ok(steve.signature?.effects.some((effect) => effect.material === 'steve-fuse' && effect.stage === 'warning'));
  assert.ok(!hit.destroyed && !beam.destroyed);
  advance(steve, 0.15);
  assert.ok(hit.destroyed && beam.destroyed && !miss.destroyed);
});

test('TNT drops onto all four spike variants below the arc and destroys the nearby cluster', () => {
  for (const kind of ['spike', 'double_spike', 'triple_spike', 'tall_spike'] as const) {
    const spike = target(kind, 570, 0, kind);
    const neighbor = target('neighbor', 642, 0, 'double_spike');
    const distant = target('distant', 900);
    const steve = fixture('steve-miner', spike, neighbor, distant);
    advance(steve, 0.3, ultimate);
    const fuse = steve.signature?.effects.find((effect) => effect.material === 'steve-fuse');
    assert.ok(fuse, kind);
    assert.equal(fuse.shape.to.y, spike.h);
    assert.ok(!spike.destroyed, kind);
    advance(steve, 0.3);
    assert.ok(spike.destroyed && neighbor.destroyed && !distant.destroyed, kind);
  }
});

test('A large solid block stops TNT before it can bounce', () => {
  const block = { ...target('solid', 415, 0, 'block'), w: 92, h: 135 };
  const nearby = target('saw', 465, 85, 'sawblade');
  const end = target('end', 1540);
  const steve = fixture('steve-miner', block, nearby, end);
  const step = 1 / 120;
  stepSimulation(steve, step, ultimate);
  for (let i = 0; i < 27; i++) {
    assert.ok(!stepSimulation(steve, step, idle).some((event) => event.type === 'steve_bounce'));
  }
  assert.ok(steve.signature?.effects.some((effect) => effect.material === 'steve-fuse' && effect.stage === 'warning'));
  assert.ok(!block.destroyed);
  advance(steve, 0.5);
  assert.ok(block.destroyed && nearby.destroyed && !end.destroyed);
});

test('Creative summon drops three TNT charges and clears the visible viewport', () => {
  const steve = fixture('steve-miner');
  const width = 560;
  const height = 400;
  steve.viewport = { width, height };
  const { cameraX, scale, groundScreenY } = getPlayfieldFrame(width, height, steve.player.x);
  const edge = cameraX + width / scale;
  const spike = target('near', 125);
  const beam = target('beam', edge - 45, 115, 'overhead_beam');
  const entering = target('entering viewport after cast', edge + 5);
  const beyond = target('outside', edge + 55);
  const above = target('above', 125, groundScreenY / scale + 8, 'sawblade');
  steve.obstacles = [spike, beam, entering, beyond, above];
  advance(steve, 0, form);
  advance(steve, 0.2, ultimate);
  assert.equal(steve.signature?.effects.filter((effect) => effect.material === 'steve-summon').length, 3);
  assert.ok(!spike.destroyed && !beam.destroyed);
  steve.player.x += 30;
  advance(steve, 0.5);
  assert.ok(spike.destroyed && beam.destroyed && entering.destroyed && !beyond.destroyed && !above.destroyed);
});

test('Steve renders each skill phase, Creative chat, and the armor glint with finite Canvas geometry', () => {
  const seen = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({ globalAlpha: 1 }, {
    get(values, name) {
      if (name === 'globalAlpha') return values.globalAlpha;
      return (...args: unknown[]) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { width: 120, addColorStop() {} };
      };
    },
  }) as unknown as CanvasRenderingContext2D;
  for (const powered of [false, true]) {
    for (const command of [fire, ultimate]) {
      const steve = fixture('steve-miner', target('spike', 122));
      if (powered) {
        advance(steve, 0, form);
        drawSteveCreative(ctx, steve, 560, 400);
        const skin = CUBE_SKINS.find((candidate) => candidate.id === 'steve-miner');
        assert.ok(skin);
        drawPixelCharacter(ctx, skin, 44, { anim: 'run', time: 0.68, invincible: true });
      }
      advance(steve, 0, command);
      for (let i = 0; i < 100; i++) {
        for (const effect of steve.signature?.effects ?? []) {
          assert.equal(drawSteveSkill(ctx, steve, effect, 10), true);
          seen.add(`${effect.material}:${effect.stage}`);
        }
        drawSteveWorld(ctx, steve, 10);
        advance(steve, 0);
      }
      assert.equal(depth, 0);
    }
  }
  assert.equal(seen.size, 11);
});

test('Blue shell bowls through low traps, scores a combo and dives before blasting ground and air', () => {
  const low = [160, 238, 310, 398].map((x) => target(`low-${x}`, x));
  const beam = target('beam', 560, 145, 'overhead_beam');
  const saw = target('saw', 614, 102, 'sawblade');
  const floor = target('floor', 660);
  const outside = target('outside', 910);
  const mario = fixture('plumber-hero', ...low, beam, saw, floor, outside);
  const combo: string[] = [];
  for (let i = 0; i < 42; i++) {
    const events = stepSimulation(mario, 1 / 120, i === 0 ? ultimate : idle);
    for (const event of events) if (event.type === 'mario_launch' && event.detail) combo.push(event.detail);
  }
  assert.deepEqual(combo, ['+200', '+400', '+800', '1-UP!']);
  assert.ok(mario.signature?.effects.some((effect) => effect.material === 'mario-dive'));
  assert.ok(!beam.destroyed && !saw.destroyed && !floor.destroyed);
  advance(mario, 0.25);
  assert.ok(beam.destroyed && saw.destroyed && floor.destroyed && !outside.destroyed);
  assert.ok(mario.signature?.effects.some((effect) => effect.material === 'mario-wave'));
});

test('A shell with a clear path reaches 75m before diving', () => {
  const mario = fixture('plumber-hero');
  advance(mario, 0, ultimate);
  const shell = mario.signature?.effects[0];
  assert.ok(shell);
  assert.equal(shell.shape.to.x + shell.shape.radius - shell.origin.x, MARIO.shell.reach * 24);
  advance(mario, MARIO.shell.charge + MARIO.shell.travel + 0.03);
  assert.ok(mario.signature?.effects.some((effect) => effect.material === 'mario-dive'));
  advance(mario, MARIO.shell.dive);
  assert.ok(mario.signature?.effects.some((effect) => effect.material === 'mario-wave'));
});

test('Mario effects render finite geometry and balance Canvas state', () => {
  const seen = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth++;
        if (name === 'restore') depth--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const powered of [false, true]) {
    for (const command of [fire, ultimate]) {
      const mario = fixture('plumber-hero', target('spike', 120), target('beam', 400, 90, 'overhead_beam'));
      if (powered) {
        advance(mario, 0, form);
        drawMarioStarSky(ctx, mario, 580, 420);
      }
      advance(mario, 0, command);
      for (let i = 0; i < 125; i++) {
        for (const effect of mario.signature?.effects ?? []) {
          assert.equal(drawMarioSkill(ctx, mario, effect, -30), true);
          seen.add(effect.material ?? '');
        }
        drawMarioWorld(ctx, mario, -30);
        advance(mario, 0);
      }
    }
  }
  assert.equal(seen.size, 6);
  assert.equal(depth, 0);
});

test('Hollow Purple merges for 150ms, erases an 80m path and preserves the untouched pit', () => {
  const range = ULTIMATE_SHOWCASE.gojo.reach * 24;
  const inside = { ...target('inside', 44 + range - 4, 43), w: 2 };
  const outside = { ...target('outside', 44 + range + 4, 43), w: 2 };
  const coin = target('coin', 1320, 48, 'coin');
  const beam = target('overhead', 750, 172, 'overhead_beam');
  const pit = { ...target('pit', 120, -200, 'pit'), w: 2250 };
  const gojo = fixture('gojo', inside, outside, pit, coin, beam);
  advance(gojo, 0.1, ultimate);
  const orb = gojo.signature?.effects.find((effect) => effect.material === 'gojo-purple');
  assert.ok(orb && orb.stage === 'warning');
  assert.equal(orb.delay, GOJO.purple.charge);
  assert.ok(!gojo.obstacles.some((obstacle) => obstacle.bridged));
  const events = [];
  for (let i = 0; i < 105; i++) events.push(...stepSimulation(gojo, 1 / 120, idle));
  assert.equal(inside.destroyed, true);
  assert.ok(beam.destroyed && !outside.destroyed && !coin.destroyed);
  assert.equal(events.filter((event) => event.type === 'gojo_skill' && event.detail === 'purple-dust').length, 2);
  assert.ok(!events.some((event) => event.type === 'obstacle_destroy'));
  const lastBridgeEdge = Math.max(...gojo.obstacles.filter((o) => o.kind === 'pit' && o.bridged).map((o) => o.x + o.w));
  assert.ok(lastBridgeEdge > 44 + 60 * 24 && lastBridgeEdge <= 44 + range);
  assert.ok(gojo.obstacles.some((o) => o.kind === 'pit' && !o.bridged && o.x + o.w === 2370));
});

test('Hollow Purple 200% skips fusion and sweeps ground and sky in Domain', () => {
  const gojo = fixture('gojo');
  gojo.viewport = { width: 2900, height: 400 };
  const frame = getPlayfieldFrame(2900, 400, gojo.player.x);
  const edge = frame.cameraX + 2900 / frame.scale;
  const ground = target('ground', 650);
  const high = target('sky', edge - 18, frame.groundScreenY / frame.scale - 20, 'sawblade');
  const above = target('above', 590, frame.groundScreenY / frame.scale + 20, 'sawblade');
  const beyond = target('outside', edge + 16);
  gojo.obstacles = [ground, high, above, beyond];
  advance(gojo, 0, form);
  advance(gojo, 0, ultimate);
  const orb = gojo.signature?.effects.find((effect) => effect.material === 'gojo-purple-max');
  assert.ok(orb && orb.stage === 'active');
  assert.equal(orb.delay, 0);
  assert.equal(orb.shape.radius, 2 * GOJO.purple.radius);
  advance(gojo, 0.6);
  assert.ok(ground.destroyed && high.destroyed && !above.destroyed && !beyond.destroyed);
});

test('Gojo draws all five materials and the Domain with balanced Canvas state', () => {
  const seen = new Set<string>();
  let saves = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') saves++;
        if (name === 'restore') saves--;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  const gojo = fixture('gojo', target('spike', 199));
  for (const command of [fire, ultimate, form, fire, ultimate]) {
    gojo.ammo = 15;
    advance(gojo, 0, command);
    for (let i = 0; i < 114; i++) {
      for (const effect of gojo.signature?.effects ?? []) {
        assert.ok(drawGojoSkill(ctx, gojo, effect, 15));
        if (effect.material) seen.add(effect.material);
      }
      if (gojo.invincibleTimer > 0) {
        drawGojoDomain(ctx, gojo, 680, 400);
        drawGojoInfinity(ctx, gojo, 15);
        drawGojoIntro(ctx, gojo, 680, 400);
      }
      assert.equal(saves, 0);
      advance(gojo, 0);
    }
  }
  assert.deepEqual([...seen].sort(), ['gojo-blue', 'gojo-purple', 'gojo-purple-max', 'gojo-red', 'gojo-reversal']);
});

test('Final Flash locks height for 0.65s and only hits its 78m corridor', () => {
  const range = ULTIMATE_SHOWCASE.vegeta.reach * 24;
  const first = target('near', 447, 24);
  const distal = { ...target('distal', 44 + range - 5, 24), w: 2 };
  const above = target('above', 380, 108, 'sawblade');
  const beyond = { ...target('beyond', 44 + range + 3, 24), w: 2 };
  const vegeta = fixture('vegeta', first, distal, above, beyond);
  advance(vegeta, 0.4, ultimate);
  const flash = vegeta.signature?.effects[0];
  assert.ok(flash);
  assert.equal(flash.delay, 0.65);
  assert.equal(flash.shape.radius, 72);
  assert.equal(flash.shape.to.x + flash.shape.radius - flash.shape.from.x, range);
  assert.ok(!first.destroyed);
  advance(vegeta, 0.3, { ...idle, jumpPressed: true });
  assert.ok(vegeta.player.y > 0);
  assert.equal(first.destroyed, true);
  assert.equal(distal.destroyed, true);
  assert.ok(!above.destroyed && !beyond.destroyed);
});

test('Showcase materials draw warnings and active textures with finite Canvas geometry', () => {
  const materials = new Set<string>();
  for (const id of Object.keys(ULTIMATE_SHOWCASE)) {
    if (['dan-brawler', 'levi', 'luffy', 'steve-miner', 'plumber-hero', 'zenitsu', 'tanjiro', 'eren', 'armin', 'naruto', 'sasuke', 'gojo', 'zoro', 'saitama', 'sukuna', 'jinwoo', 'goku'].includes(id)) continue;
    const state = fixture(id);
    const warnings = new Set<string>();
    stepSimulation(state, 1 / 120, ultimate);
    for (let i = 0; i < 245; i += 1) {
      for (const effect of state.signature?.effects ?? []) {
        if (!effect.material || (effect.stage === 'warning' ? warnings : materials).has(effect.material)) continue;
        let depth = 0;
        const ctx = new Proxy({}, {
          get(_target, name) {
            return (...args: unknown[]) => {
              if (name === 'save') depth += 1;
              if (name === 'restore') depth -= 1;
              assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), `${effect.material}: ${String(name)}`);
              return { addColorStop() {} };
            };
          },
        }) as CanvasRenderingContext2D;
        assert.equal(drawShowcaseEffect(ctx, effect, 90), true);
        assert.equal(depth, 0);
        (effect.stage === 'warning' ? warnings : materials).add(effect.material);
      }
      stepSimulation(state, 1 / 120, idle);
    }
    assert.ok(warnings.size > 0);
  }
  assert.deepEqual([...materials].sort(), ['flash', 'gold', 'ink', 'ion',
    'prism', 'steel']);

  for (const material of ['heat', 'cables', 'thunder', 'rupture', 'steam'] as const) {
    let depth = 0;
    const ctx = new Proxy({}, {
      get(_target, name) {
        return (...args: unknown[]) => {
          if (name === 'save') depth += 1;
          if (name === 'restore') depth -= 1;
          assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), `${material}: ${String(name)}`);
          return { addColorStop() {} };
        };
      },
    }) as CanvasRenderingContext2D;
    const from = { x: 20, y: 0 };
    const to = { x: 20, y: 90 };
    drawShowcaseRegion(ctx, material, { from, to, radius: 34 }, 2, 0.1, true);
    drawShowcaseRegion(ctx, material, { from, to, radius: 34 }, 2, 0.2);
    assert.equal(depth, 0);
  }
});

test('Eren Titan expansion uses the configured height and radius and preserves terrain during charge', () => {
  {
    const id = 'eren';
    const spec = ULTIMATE_SHOWCASE[id];
    const near = target('near', 22 + spec.reach * 24 - 4, spec.height * 24 - 2);
    const above = target('above', 40, spec.height * 24 + 3);
    const beyond = target('beyond', 22 + spec.reach * 24 + 3, 60);
    const support = target('platform', 160, 80, 'moving_platform');
    const pit = { ...target('pit', 90, -160, 'pit'), w: 110 };
    const state = fixture(id, near, above, beyond, support, pit);
    advance(state, 0.25, ultimate);
    assert.ok(!near.destroyed && !pit.bridged);
    assert.equal(state.hollowPurple?.maxRangePx, spec.reach * 48);
    assert.equal(state.hollowPurple?.halfHeightPx, spec.height * 24);
    advance(state, 0.2);
    assert.equal(near.destroyed, true);
    assert.equal(support.destroyed, true);
    // The separate Titan body can smash nearby blocks after transformation.
    assert.ok(!above.destroyed && !beyond.destroyed && !pit.bridged);
  }
});

test('Long-range cuts reach the new end and preserve a target beyond it', () => {
  const range = ULTIMATE_SHOWCASE.ichigo.reach * 24;
  const inside = { ...target('inside', 44 + range - 3, 22), w: 2 };
  const outside = target('outside', 44 + range + 3, 22);
  const above = target('above', 700, 103);
  const ichigo = fixture('ichigo', inside, outside, above);
  advance(ichigo, 0.56, ultimate);
  assert.equal(inside.destroyed, true);
  assert.ok(!outside.destroyed && !above.destroyed);
});

test('Jet Gatling delivers seven punches to low and middle lanes within 25m', () => {
  const spike = target('low', 150);
  const air = target('mid', 44 + LUFFY.jet.reach * 24 - 8, 105, 'sawblade');
  const above = target('above', 310, 154, 'sawblade');
  const block = target('block', 446, 0, 'block');
  const luffy = fixture('luffy', spike, air, above, block);
  const events = stepSimulation(luffy, 1 / 120, fire);
  for (let i = 0; i < 30; i++) events.push(...stepSimulation(luffy, 1 / 120, idle));
  assert.equal(events.filter((event) => event.type === 'rubber_release').length, LUFFY.jet.punchCount);
  assert.ok(spike.destroyed && air.destroyed && block.destroyed && !above.destroyed);
});

test('Red Roc pierces obstacles to 70m, detonates once and recoils without another hit', () => {
  const low = target('low', 360);
  const block = target('block', 668, 0, 'block');
  const beam = target('beam', 910, 190, 'overhead_beam');
  const blast = target('blast', 1630, 165, 'sawblade');
  const distant = target('outside', 1890);
  const luffy = fixture('luffy', low, block, beam, blast, distant);
  const events = stepSimulation(luffy, 1 / 120, ultimate);
  const warning = luffy.signature?.effects.find((effect) => effect.material === 'luffy-roc');
  assert.ok(warning);
  assert.equal(warning.shape.to.x + warning.shape.radius, 44 + ULTIMATE_SHOWCASE.luffy.reach * 24);
  for (let i = 0; i < 62; i++) events.push(...stepSimulation(luffy, 1 / 120, idle));
  assert.equal(events.filter((event) => event.type === 'haki_impact').length, 1);
  assert.ok(low.destroyed && block.destroyed && beam.destroyed && blast.destroyed && !distant.destroyed);
  const x = warning.shape.to.x;
  const late = target('late', 825);
  luffy.obstacles.push(late);
  advance(luffy, 0.07);
  assert.ok(warning.shape.to.x < x);
  advance(luffy, 0.3);
  assert.ok(!late.destroyed);
});

test('Gear 5 rubberizes contact hazards and Dawn Whip flattens its 45m sweep', () => {
  const luffy = fixture('luffy');
  advance(luffy, 0, form);
  assert.equal(luffy.invincibleTimer, LUFFY.gear.duration);
  for (const kind of ['spike', 'sawblade', 'overhead_beam', 'block'] as const) {
    const trap = target(kind, 24, 15, kind);
    luffy.obstacles = [trap];
    advance(luffy, 0);
    assert.ok(trap.destroyed && luffy.status === 'running', kind);
  }
  const contact = luffy.signature?.luffyToonHits?.[0];
  assert.ok(contact?.launch);
  const compressed = luffyToonPose(contact, contact.at + 0.063);
  const rebounded = luffyToonPose(contact, contact.at + 0.13);
  assert.ok(compressed.sy < 0.35 && rebounded.sy > 1.4 && rebounded.dx > 0);
  const near = target('beam', 44 + LUFFY.whip.reach * 24 - 4, 99, 'overhead_beam');
  const far = target('far', near.x + 10);
  luffy.obstacles = [near, far];
  advance(luffy, 0.32, fire);
  assert.ok(near.destroyed && !far.destroyed);
  assert.ok(luffy.signature?.luffyToonHits?.some((hit) => hit.obstacle.id === near.id && !hit.launch));
});

test('Kaminari clears the visible lane ahead from ground to sky', () => {
  const luffy = fixture('luffy');
  const width = 600;
  const height = 420;
  luffy.viewport = { width, height };
  const frame = getPlayfieldFrame(width, height, luffy.player.x);
  const right = frame.cameraX + width / frame.scale;
  const floor = target('floor', 95);
  const air = target('air', right - 20, frame.groundScreenY / frame.scale - 30, 'overhead_beam');
  const outside = target('outside', right + 5, 65, 'block');
  const above = target('above', 235, frame.groundScreenY / frame.scale + 10, 'sawblade');
  luffy.obstacles = [floor, air, outside, above];
  advance(luffy, 0, form);
  advance(luffy, 0.1, ultimate);
  assert.ok(!floor.destroyed && !air.destroyed);
  advance(luffy, 0.46);
  assert.ok(floor.destroyed && air.destroyed && !above.destroyed && !outside.destroyed);
  assert.ok(luffy.signature?.effects.some((effect) => effect.material === 'luffy-thunder'));
});

test('Gear 5 emits one floor pulse per takeoff and grants post-skill pit shield across open pits', () => {
  const first = target('bounce', 124);
  const luffy = fixture('luffy', first);
  advance(luffy, 0, form);
  const jump = { ...idle, jumpPressed: true };
  const events = stepSimulation(luffy, 1 / 120, jump);
  for (let i = 0; i < 47; i += 1) events.push(...stepSimulation(luffy, 1 / 120, jump));
  assert.equal(events.filter((event) => event.type === 'gear_bounce').length, 1);
  assert.equal(first.destroyed, true);
  assert.ok(luffy.player.y > 0);
  const pit = { ...target('pit', -100, -200, 'pit'), w: 400 };
  const cross = fixture('luffy', pit);
  advance(cross, 0.65, form);
  assert.equal(cross.status, 'running');
  assert.ok((cross.skillPitShieldTimer ?? 0) > 0 && cross.player.y >= 0);
});

test('Luffy effect animation renders a complete and bounded canvas pass', () => {
  const seen = new Set<string>();
  let depth = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') depth += 1;
        if (name === 'restore') depth -= 1;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  for (const gear of [false, true]) {
    const luffy = fixture('luffy', target('spike', 166));
    if (gear) advance(luffy, 0, form);
    for (const command of [fire, ultimate, { ...idle, jumpPressed: true }]) {
      stepSimulation(luffy, 1 / 120, command);
      for (let i = 0; i < 155; i += 1) {
        for (const effect of luffy.signature!.effects) {
          if (!effect.material) continue;
          assert.equal(drawLuffySkill(ctx, luffy, effect, 20), true);
          seen.add(effect.material);
        }
        if (gear) {
          drawLuffyGear(ctx, luffy, 20);
          drawLuffyIntro(ctx, luffy, 640, 420);
          drawLuffySky(ctx, luffy, 640, 420);
          drawLuffyToonPuff(ctx, 160, -24, i / 120);
        }
        assert.equal(depth, 0);
        stepSimulation(luffy, 1 / 120, idle);
      }
    }
  }
  assert.deepEqual([...seen].sort(), ['luffy-bounce', 'luffy-gatling', 'luffy-impact', 'luffy-kaminari', 'luffy-roc', 'luffy-thunder', 'luffy-whip']);
});

test('Zenitsu has one real path for Flash and three distinct cuts for Thunder God', () => {
  const low = target('forward', 154, 0);
  const high = target('above', 164, 107, 'sawblade');
  const flash = fixture('zenitsu', low, high);
  const flashEvents = stepSimulation(flash, 1 / 120, fire);
  assert.equal(flash.player.x, 0);
  assert.ok(!low.destroyed);
  for (let i = 0; i < 34; i += 1) flashEvents.push(...stepSimulation(flash, 1 / 120, idle));
  assert.equal(flashEvents.filter((event) => event.type === 'zenitsu_cut').length, 1);
  assert.ok(low.destroyed && !high.destroyed);
  assert.equal(flash.player.x + ZENITSU.flash.radius, ZENITSU.flash.reach * 24);

  const dragon = fixture('zenitsu');
  const events = stepSimulation(dragon, 1 / 120, ultimate);
  let highestY = 0;
  for (let i = 0; i < 126; i += 1) {
    events.push(...stepSimulation(dragon, 1 / 120, idle));
    highestY = Math.max(highestY, dragon.player.y);
  }
  assert.deepEqual(events.filter((event) => event.type === 'zenitsu_cut').map((event) => event.detail), ['1', '2', '3']);
  assert.ok(highestY >= 95);
  assert.equal(dragon.player.x + ZENITSU.dragon.radius, ZENITSU.dragon.reach * 24);
});

test('Zenitsu turns a completed Gear dodge into one longer Thunderclap', () => {
  const dash = { ...idle, duckHeld: true };
  const zenitsu = fixture('zenitsu');
  advance(zenitsu, 0, form);
  assert.equal(zenitsu.signature?.dodgeReady, true);
  advance(zenitsu, 0.14, dash);
  assert.equal(zenitsu.signature?.dodgeReady, false);
  assert.equal(zenitsu.signature?.zenitsuCounterReady, true);
  const origin = zenitsu.player.x;
  advance(zenitsu, 0.27, fire);
  assert.equal(zenitsu.player.x - origin + 23, ZENITSU.flash.counterReach * 24);
  assert.equal(zenitsu.signature?.zenitsuCounterReady, false);
  advance(zenitsu, 0.27, fire);
  assert.equal(zenitsu.player.x - origin - (ZENITSU.flash.counterReach * 24 - 23) + ZENITSU.flash.radius, ZENITSU.flash.reach * 24);
  assert.equal(zenitsu.ammo, 9);

  const pit = { ...target('pit', -100, -200, 'pit'), w: 450 };
  const crossing = fixture('zenitsu', pit);
  advance(crossing, 0.65, form);
  assert.equal(crossing.status, 'running');
  assert.ok((crossing.skillPitShieldTimer ?? 0) > 0 && crossing.player.y >= 0);
});

test('Zenitsu VFX draws charge, traces and form without leaking Canvas state', () => {
  const zenitsu = fixture('zenitsu');
  let saves = 0;
  let edges = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') saves += 1;
        if (name === 'restore') saves -= 1;
        if (name === 'lineTo') edges += 1;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  advance(zenitsu, 0, form);
  stepSimulation(zenitsu, 1 / 120, ultimate);
  for (let i = 0; i < 151; i += 1) {
    drawZenitsuSkills(ctx, zenitsu, 20);
    assert.equal(saves, 0);
    stepSimulation(zenitsu, 1 / 120, idle);
  }
  assert.ok(edges > 800);
});

test('Water Wheel marks the nearest trap before cutting and sweeps 24m', () => {
  const nearest = target('nearest', 158);
  const saw = target('saw', 365, 54, 'sawblade');
  const far = target('outside', 44 + TANJIRO.wheel.reach * 24 + 6);
  const state = fixture('tanjiro', far, saw, nearest);
  advance(state, 0.05, fire);
  assert.equal(state.signature?.tanjiroThreads?.length, 1);
  assert.equal(state.signature?.tanjiroThreads?.[0].target, nearest);
  assert.ok(!nearest.destroyed && !saw.destroyed);
  advance(state, 0.06);
  assert.ok(nearest.destroyed && !saw.destroyed);
  assert.ok(state.signature?.tanjiroThreads?.[0].severedAt !== undefined);
  advance(state, 0.55);
  assert.ok(saw.destroyed && !far.destroyed);
});

test('Constant Flux follows a growing sinusoid to 75m and leaves a foam burst', () => {
  const low = target('low', 268, 0, 'triple_spike');
  const saw = target('saw', 1120, 107, 'sawblade');
  const beam = target('beam', 1430, 155, 'overhead_beam');
  const outside = target('outside', 44 + TANJIRO.dragon.reach * 24 + 6);
  const state = fixture('tanjiro', low, saw, beam, outside);
  advance(state, 0, ultimate);
  const dragon = state.signature?.effects[0];
  assert.ok(dragon);
  assert.equal(dragon.shape.to.x + dragon.shape.radius, 44 + TANJIRO.dragon.reach * 24);
  const crest = dragon.track(0.125, state);
  const trough = dragon.track(0.375, state);
  assert.ok(crest && trough);
  assert.ok(crest.to.y - trough.to.y > 90 && trough.radius > crest.radius);
  advance(state, 0.89);
  assert.ok(low.destroyed && saw.destroyed && beam.destroyed && !outside.destroyed);
  assert.ok(state.signature?.effects.some((effect) => effect.material === 'tanjiro-foam'));
});

test('Ten-second Hinokami marks incoming hazards and switches F to a 40m fire wheel', () => {
  const close = target('activation', 92);
  const incoming = target('incoming', 112, 0, 'sawblade');
  const state = fixture('tanjiro', close);
  advance(state, 0, form);
  assert.equal(state.energy, 0);
  assert.equal(state.ammo, 15);
  assert.equal(state.invincibleTimer, TANJIRO.mark.duration);
  assert.ok(close.destroyed);
  state.obstacles = [incoming];
  advance(state, 0.03);
  assert.ok(state.signature?.tanjiroThreads?.some((thread) => thread.target === incoming && thread.fire));
  assert.ok(!incoming.destroyed);
  incoming.x = 77;
  advance(state, 0.12);
  assert.ok(incoming.destroyed && state.status === 'running');
  const beam = target('waltz', 44 + TANJIRO.wheel.sunReach * 24 - 10, 114, 'overhead_beam');
  const beyond = target('beyond', 44 + TANJIRO.wheel.sunReach * 24 + 8);
  state.obstacles = [beam, beyond];
  advance(state, 0.54, fire);
  assert.ok(beam.destroyed && !beyond.destroyed);
  assert.ok(state.signature?.effects.some((effect) => effect.material === 'tanjiro-scorch'));
  advance(state, 10);
  assert.equal(state.invincibleTimer, 0);
});

test('Solar Heat Haze doubles the dragon radius and clears high traps across a wide viewport', () => {
  const state = fixture('tanjiro');
  state.viewport = { width: 2700, height: 620 };
  const frame = getPlayfieldFrame(2700, 620, state.player.x);
  const right = frame.cameraX + 2700 / frame.scale;
  const high = target('high', right - 28, frame.groundScreenY / frame.scale - 30, 'overhead_beam');
  const ground = target('ground', 1036);
  const outside = target('outside', right + 5);
  state.obstacles = [ground, high, outside];
  advance(state, 0, form);
  advance(state, 0, ultimate);
  const dragon = state.signature?.effects.find((effect) => effect.material === 'tanjiro-sun-dragon');
  assert.ok(dragon);
  assert.equal(dragon.track(0, state)?.radius, TANJIRO.dragon.radius * 2);
  advance(state, 0.85);
  assert.ok(ground.destroyed && high.destroyed && !outside.destroyed);
  assert.ok(state.signature?.effects.some((effect) => effect.material === 'tanjiro-sunburst'));
});

test('Tanjiro water, sun, and opening threads produce finite balanced Canvas paths', () => {
  let saves = 0;
  const ctx = new Proxy({}, {
    get(_target, name) {
      return (...args: unknown[]) => {
        if (name === 'save') saves += 1;
        if (name === 'restore') saves -= 1;
        assert.ok(args.every((arg) => typeof arg !== 'number' || Number.isFinite(arg)), String(name));
        return { addColorStop() {} };
      };
    },
  }) as CanvasRenderingContext2D;
  const rendered = new Set<string>();
  for (const marked of [false, true]) {
    const state = fixture('tanjiro', target('thread', 180));
    if (marked) advance(state, 0, form);
    for (const command of [fire, ultimate]) {
      stepSimulation(state, 1 / 120, command);
      for (let i = 0; i < 146; i++) {
        for (const effect of state.signature!.effects) {
          assert.equal(drawTanjiroSkill(ctx, state, effect, 9), true);
          if (effect.stage === 'active' && effect.material) rendered.add(effect.material);
        }
        drawTanjiroThreads(ctx, state, 9);
        if (marked) {
          drawTanjiroEmbers(ctx, state, 9);
          drawTanjiroNight(ctx, state, 580, 420);
          drawTanjiroIntro(ctx, state, 580, 420);
        }
        assert.equal(saves, 0);
        stepSimulation(state, 1 / 120, idle);
      }
    }
  }
  assert.deepEqual([...rendered].sort(), ['tanjiro-foam', 'tanjiro-mark', 'tanjiro-scorch', 'tanjiro-sun-dragon',
    'tanjiro-sunburst', 'tanjiro-waltz', 'tanjiro-water-dragon', 'tanjiro-wheel']);
});

test('Every playable skill hero destroys all five destructible obstacle families with F and survives/breaks them in B form', () => {
  const kinds: Obstacle['kind'][] = ['spike', 'sawblade', 'block', 'overhead_beam', 'moving_platform'];
  const allSkillIds = CUBE_SKINS.filter((skin) => skin.skills).map((skin) => skin.id);
  assert.equal(allSkillIds.length, 23);

  for (const id of allSkillIds) {
    for (const kind of kinds) {
      const fObs = target(`${id}-f-${kind}`, 100, 20, kind);
      const fState = fixture(id, fObs);
      advance(fState, 0.85, fire);
      assert.equal(fObs.destroyed, true, `${id} [F] must destroy ${kind}`);

      const bObs = target(`${id}-b-${kind}`, 24, 16, kind);
      const bState = fixture(id, bObs);
      advance(bState, 0, form);
      advance(bState, 0.15);
      assert.equal(bState.status, 'running', `${id} [B] must survive contacting ${kind}`);
      assert.equal(bObs.destroyed, true, `${id} [B] must destroy ${kind} on contact`);
    }
  }
});

test('Casting F, Q, or B grants a temporary protective pit shield that safely crosses open pits and expires afterward', () => {
  for (const [skinId, cmd] of [
    ['goku', fire],
    ['luffy', ultimate],
    ['vegeta', fire],
    ['sukuna', form],
    ['eren', fire],
  ] as const) {
    const pit = { ...target('chasm', 40, -160, 'pit'), w: 320 };
    const state = fixture(skinId, pit);
    state.speed = state.baseSpeed = 320;
    advance(state, 1.2, cmd);
    assert.equal(state.status, 'running', `${skinId} must safely cross pit with post-skill protective ring`);
    assert.ok(state.player.x > pit.x + pit.w, `${skinId} must finish crossing past the far edge of the pit`);
    assert.ok(state.player.y >= 0);
    assert.ok(!pit.bridged, 'Protective ring moves with the character without mutating pit.bridged');
  }

  // Once the protective ring expires, open pits become lethal again
  const latePit = { ...target('late-pit', 1200, -160, 'pit'), w: 360 };
  const state = fixture('goku', latePit);
  state.speed = state.baseSpeed = 350;
  advance(state, 3.2, fire);
  assert.equal(state.skillPitShieldTimer, 0);
  state.player.x = latePit.x + 20;
  state.player.y = 0;
  advance(state, 0.8);
  assert.equal(state.status, 'crashed', 'Open pit must be lethal again after protective ring expires');
});
