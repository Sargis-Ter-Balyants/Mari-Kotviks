import assert from 'node:assert/strict';
import { URL } from 'node:url';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { bodyAt, STEP, stepBody } from '../src/physics.ts';
import { Input } from '../src/input.ts';
import { LEVELS } from '../src/levels.ts';
import { Loop } from '../src/loop.ts';
import { Run } from '../src/simulation.ts';
import {
  CATALOG,
  complete,
  equip,
  freshProfile,
  nextLevel,
  purchase,
  unlocked,
} from '../src/progression.ts';
import { decode, SAVE_KEY, SaveStore } from '../src/save.ts';

const routes = JSON.parse(
  readFileSync(new URL('./flights.json', import.meta.url), 'utf8'),
);
const still = { direction: 0, jump: false, pressed: false };
const slab = { x: 0, y: 400, w: 200, h: 45 };
const advance = (body, ctrl, platforms = [], lifts = []) =>
  stepBody(body, ctrl, platforms, lifts, 1000, STEP);
const drop = (run, count = 160) => {
  for (let i = 0; i < count; i++) run.update(still, STEP);
};

test('solid platforms land, stop horizontal movement, and block jumps from below', () => {
  const body = bodyAt(110, 390);
  for (let i = 0; i < 60; i++) advance(body, still, [slab]);
  assert.equal(body.y + body.h, 400);
  assert.equal(body.grounded, true);
  const side = bodyAt(237, 480);
  for (let i = 0; i < 22; i++)
    advance(side, { ...still, direction: -1 }, [{ ...slab, h: 180 }]);
  assert.equal(side.x, 200);
  const head = bodyAt(100, 510);
  head.grounded = true;
  for (let i = 0; i < 7; i++)
    advance(head, { ...still, jump: true, pressed: i === 0 }, [slab]);
  assert.ok(head.y >= 445);
});

test('coyote time, pre-landing jump buffering, and variable height', () => {
  const coyote = bodyAt(218, 401);
  coyote.coyote = 0.09;
  advance(coyote, { ...still, jump: true, pressed: true });
  assert.ok(coyote.vy < 0);
  const buffer = bodyAt(120, 378);
  buffer.vy = 180;
  advance(buffer, { ...still, jump: true, pressed: true }, [slab]);
  let bounced = false;
  for (let i = 0; i < 10; i++) {
    advance(buffer, { ...still, jump: true }, [slab]);
    if (buffer.vy < 0) bounced = true;
  }
  assert.ok(bounced);
  const top = (hold) => {
    const body = bodyAt(120, 400);
    body.grounded = true;
    let y = body.y;
    for (let i = 0; i < 62; i++) {
      advance(body, { ...still, pressed: i === 0, jump: i < hold }, [slab]);
      y = Math.min(y, body.y);
    }
    return y;
  };
  assert.ok(top(35) < top(4) - 25);
});

test('moving slabs carry passengers and remain one-way', () => {
  const body = bodyAt(115, 400);
  body.lift = 0;
  body.grounded = true;
  advance(body, still, [], [{ ...slab, x: 5, y: 396, dx: 5, dy: -4 }]);
  assert.equal(body.x + body.w / 2, 120);
  assert.equal(body.y + body.h, 396);
  const below = bodyAt(110, 460);
  below.grounded = true;
  for (let i = 0; i < 8; i++)
    advance(
      below,
      { ...still, jump: true, pressed: i === 0 },
      [],
      [{ ...slab, dx: 0, dy: 0 }],
    );
  assert.ok(below.y < 400);
});

test('each authored mission reaches its portal with all three stars and all hearts', () => {
  let total = 0;
  for (const [index, level] of LEVELS.entries()) {
    const run = new Run(level);
    let prev = false;
    let finishCount = 0;
    for (const [direction, jump, ticks] of routes[index]) {
      for (let t = 0; t < ticks; t++) {
        const events = run.update(
          { direction, jump, pressed: jump && !prev && t === 0 },
          STEP,
        );
        finishCount += events.filter(({ kind }) => kind === 'win').length;
      }
      prev = jump;
    }
    assert.equal(run.status, 'won', level.title);
    assert.equal(run.health, 3, level.title);
    assert.equal(run.stars.size, 3, level.title);
    assert.ok(run.coins.size >= 10, level.title);
    assert.equal(finishCount, 1);
    assert.deepEqual(run.update(still, STEP), []);
    total += run.stars.size;
  }
  assert.equal(total, LEVELS.length * 3);
});

test('checkpoint heals, snapshot resumes, and losing all hearts ends the run', () => {
  const level = LEVELS[0];
  const run = new Run(level);
  run.health = 1;
  run.player = bodyAt(782, 480);
  assert.ok(run.update(still, STEP).some(({ kind }) => kind === 'checkpoint'));
  assert.equal(run.health, 3);
  run.coins.add(5);
  const snap = run.snapshot(0);
  const restored = new Run(level, snap);
  assert.equal(restored.player.x + restored.player.w / 2, 782);
  assert.deepEqual([...restored.coins], snap.coins);
  assert.ok(restored.coins.has(5));
  for (let i = 0; i < 3; i++) {
    restored.player.y = 610;
    drop(restored, 1);
  }
  assert.equal(restored.status, 'lost');
  assert.deepEqual(restored.update(still, STEP), []);
});

test('sequential unlocks and completion awards are monotonic and idempotent', () => {
  const state = freshProfile();
  assert.equal(complete(state, 1, [], []), null);
  assert.equal(unlocked(state, 1), false);
  const first = complete(state, 0, [3, 3, -1, 900], [0, 0]);
  assert.deepEqual(first, {
    reward: 16,
    xp: 51,
    earnedStars: 1,
    bestStars: 1,
    newCoins: 1,
  });
  assert.equal(unlocked(state, 1), true);
  assert.equal(nextLevel(state), 1);
  assert.ok(state.achievements.includes('launch'));
  assert.equal(complete(state, 0, [3], [0]).reward, 0);
  const improved = complete(state, 0, [3, 4], [0, 1, 2]);
  assert.equal(improved.reward, 6);
  assert.equal(improved.bestStars, 3);
  assert.ok(state.achievements.includes('constellation'));
  assert.equal(complete(state, 0, [], []).bestStars, 3);
});

test('cosmetic prices are reachable, purchase accepts exact balance, and equipment validates ownership', () => {
  const all = freshProfile();
  LEVELS.forEach((level, index) =>
    complete(
      all,
      index,
      level.coins.map((_, i) => i),
      [0, 1, 2],
    ),
  );
  assert.ok(all.achievements.includes('atlas'));
  assert.ok(
    all.coins >= CATALOG.reduce((total, item) => total + item.price, 0),
  );
  const state = freshProfile();
  assert.equal(equip(state, 'comet'), false);
  state.coins = 16;
  assert.equal(purchase(state, 'comet'), 'bought');
  assert.equal(state.coins, 0);
  assert.equal(purchase(state, 'comet'), 'owned');
  assert.equal(purchase(state, 'nova'), 'balance');
  assert.equal(equip(state, 'comet'), true);
  assert.equal(state.equipped.accessory, 'comet');
});

test('save restoration validates invalid values, rejects incompatible versions, and preserves preferences', () => {
  const storage = new Map();
  const io = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  const store = new SaveStore(io);
  store.state.name = 'Pilot Paws';
  store.state.coins = 18;
  purchase(store.state, 'tide');
  equip(store.state, 'tide');
  store.state.preferences = {
    ...store.state.preferences,
    muted: true,
    keys: 'arrows',
    reduced: true,
  };
  store.state.expedition = {
    level: 0,
    checkpoint: 'airlock',
    health: 3,
    coins: [0],
    stars: [0],
  };
  store.flush();
  assert.deepEqual(new SaveStore(io).state, store.state);
  const otherTab = new SaveStore(io);
  store.state.preferences.sfx = 0.5;
  store.flush();
  otherTab.state.coins = 500;
  otherTab.flush();
  assert.match(otherTab.message, /Another tab/);
  assert.equal(new SaveStore(io).state.coins, 0);
  assert.throws(() => store.import('{"version":2}'));
  assert.equal(store.state.name, 'Pilot Paws');
  const invalid = decode(
    JSON.stringify({
      ...store.state,
      coins: -9,
      equipped: { suit: 'aurora' },
      owned: ['bad', 'tide', 'tide'],
    }),
  );
  assert.equal(invalid.equipped.suit, 'lunar');
  assert.equal(invalid.coins, 0);
  assert.deepEqual(invalid.owned, ['lunar', 'clear', 'ember', 'tide']);
  storage.set(SAVE_KEY, 'broken json');
  assert.equal(new SaveStore(io).state.name, 'Explorer');
  assert.equal(storage.get(SAVE_KEY), 'broken json');
  assert.ok(new SaveStore(io).message);
  store.reset();
  assert.deepEqual(new SaveStore(io).state, freshProfile());
  const blocked = new SaveStore({
    getItem: () => null,
    setItem: () => {
      throw Error('storage blocked');
    },
  });
  blocked.flush();
  assert.match(blocked.message, /Autosave is unavailable/);
});

test('input merges keys, pointer and gamepad, and yields jump edges only once', () => {
  const input = new Input();
  assert.equal(input.keyboard('KeyD', true, 'arrows'), false);
  input.keyboard('KeyD', true, 'both');
  input.set('touch-right', 'right');
  input.keyboard('KeyD', false, 'both');
  assert.equal(input.read().direction, 1);
  input.set('touch-jump', 'jump');
  input.release('touch-jump');
  assert.equal(input.read().pressed, true);
  assert.equal(input.read().pressed, false);
  input.clear();
  assert.deepEqual(input.read(), still);
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
  buttons[0].pressed = true;
  buttons[9].pressed = true;
  assert.equal(input.gamepad({ axes: [-0.8], buttons }), true);
  assert.equal(input.gamepad({ axes: [-0.8], buttons }), false);
  assert.deepEqual(input.read(), { direction: -1, jump: true, pressed: true });
  input.gamepad();
  assert.deepEqual(input.read(), still);
});

test('the fixed step loop starts once, cleans up, and resets time after suspension', () => {
  const callbacks = new Map();
  const mockRAF = (func) => {
    const id = (mockRAF.id ?? 0) + 1;
    mockRAF.id = id;
    callbacks.set(id, func);
    return id;
  };
  const native = {
    raf: globalThis.requestAnimationFrame,
    caf: globalThis.cancelAnimationFrame,
  };
  globalThis.requestAnimationFrame = mockRAF;
  globalThis.cancelAnimationFrame = (id) => callbacks.delete(id);
  let updates = 0;
  let paints = 0;
  const loop = new Loop(
    () => updates++,
    () => paints++,
  );
  const tick = (ms) => {
    const [id, func] = callbacks.entries().next().value;
    callbacks.delete(id);
    func(ms);
  };
  try {
    loop.start();
    loop.start();
    assert.equal(callbacks.size, 1);
    tick(0);
    tick(1000 / 30);
    assert.equal(updates, 2);
    assert.equal(paints, 2);
    loop.stop();
    assert.equal(callbacks.size, 0);
    loop.start();
    tick(5000);
    assert.equal(updates, 2);
  } finally {
    loop.stop();
    globalThis.requestAnimationFrame = native.raf;
    globalThis.cancelAnimationFrame = native.caf;
  }
});

test('first-campaign saves retain rewards and unlock the first expansion world', () => {
  const pilot = freshProfile();
  for (const [index] of LEVELS.slice(0, 4).entries())
    complete(pilot, index, [], [0, 1, 2]);
  const restored = decode(JSON.stringify(pilot));
  assert.equal(restored.coins, pilot.coins);
  assert.deepEqual(restored.levels, pilot.levels);
  assert.ok(restored.achievements.includes('atlas'));
  assert.ok(!restored.achievements.includes('outer-atlas'));
  assert.equal(nextLevel(restored), 4);
  assert.equal(unlocked(restored, 4), true);
  assert.equal(unlocked(restored, 5), false);
});

test('ice preserves momentum and asteroid jumps remain airborne longer', () => {
  const levelFor = (id) => LEVELS.find((level) => level.id === id);
  const normal = bodyAt(75, 400);
  normal.grounded = true;
  normal.vx = 230;
  const icy = { ...normal };
  advance(normal, still, [slab]);
  stepBody(icy, still, [slab], [], 1000, STEP, levelFor('frozen').movement);
  assert.ok(icy.vx > normal.vx);
  const earth = bodyAt(75, 400);
  earth.grounded = true;
  const orbit = { ...earth };
  for (let i = 0; i < 51; i++) {
    const control = { ...still, jump: true, pressed: i === 0 };
    advance(earth, control, [slab]);
    stepBody(
      orbit,
      control,
      [slab],
      [],
      1000,
      STEP,
      levelFor('asteroid').movement,
    );
  }
  assert.ok(earth.grounded);
  assert.ok(!orbit.grounded);
});
