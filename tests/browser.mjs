import assert from 'node:assert/strict';
import { URL } from 'node:url';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium, devices } from 'playwright';

const base = process.env.MARI_TEST_URL ?? 'http://127.0.0.1:4174/';
const capture = process.argv.includes('--capture');
const target = 'docs/media';
const key = 'mari-kotvik.profile';
const routes = JSON.parse(
  await readFile(new URL('./flights.json', import.meta.url), 'utf8'),
);
const levels = [
  'Space Station',
  'Moonlight Meadows',
  'Crystal Caverns',
  'Cosmic Forest',
];
const errors = [];
const browser = await chromium.launch(
  process.env.MARI_CHROME === 'bundled' ? {} : { channel: 'chrome' },
);
const desktop = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: 'reduce',
  acceptDownloads: true,
});
const mobile = await browser.newContext({
  ...devices['iPhone 13'],
  reducedMotion: 'reduce',
});
if (capture) await mkdir(target, { recursive: true });

function monitor(page) {
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + ' ' + response.url());
  });
}
async function clock(page) {
  await page.addInitScript(() => {
    let sequence = 0;
    let now = performance.now();
    const callbacks = new Map();
    window.requestAnimationFrame = (fn) => {
      callbacks.set(++sequence, fn);
      return sequence;
    };
    window.cancelAnimationFrame = (id) => {
      callbacks.delete(id);
    };
    window.__advanceFlight = (frames) => {
      for (let i = 0; i < frames; i++) {
        now += 1000 / 60;
        const frame = [...callbacks.entries()];
        for (const [id, fn] of frame) if (callbacks.delete(id)) fn(now);
      }
    };
  });
}
const tick = (page, count) =>
  page.evaluate((n) => window.__advanceFlight(n), count);
const show = (page, action) =>
  page
    .locator('button[data-action="' + action + '"]:visible')
    .first()
    .dispatchEvent('click');
const loaded = (page) =>
  page.locator('#level-loading').waitFor({ state: 'hidden' });
const readSave = (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const shot = async (page, name) => {
  if (capture)
    await page.screenshot({
      path: `${target}/${name}.jpg`,
      type: 'jpeg',
      quality: 90,
      scale: 'css',
    });
};
const pauseTitle = (page, title) =>
  page.getByRole('dialog').getByRole('heading', { name: title }).waitFor();

async function drive(page, route, hook = async () => {}) {
  let horizontal = 0;
  let jump = false;
  let elapsed = 0;
  const movement = (direction) => (direction === 1 ? 'KeyD' : 'KeyA');
  for (const [direction, pressed, ticks] of route) {
    if (direction !== horizontal) {
      if (horizontal) await page.keyboard.up(movement(horizontal));
      if (direction) await page.keyboard.down(movement(direction));
    }
    if (pressed !== jump) {
      if (pressed) await page.keyboard.down('Space');
      else await page.keyboard.up('Space');
    }
    horizontal = direction;
    jump = pressed;
    elapsed += ticks;
    await tick(page, ticks);
    await hook(elapsed);
  }
  if (horizontal) await page.keyboard.up(movement(horizontal));
  if (jump) await page.keyboard.up('Space');
}

try {
  const page = await desktop.newPage();
  monitor(page);
  await clock(page);
  await page.addInitScript(() => {
    window.__audioNodes = 0;
    const createOscillator = window.AudioContext.prototype.createOscillator;
    window.AudioContext.prototype.createOscillator = function () {
      window.__audioNodes++;
      return createOscillator.call(this);
    };
  });
  await page.goto(base, { waitUntil: 'networkidle' });
  assert.equal(await page.evaluate(() => window.__audioNodes), 0);
  assert.equal(await page.locator('.destination:disabled').count(), 3);
  assert.equal(
    await page
      .locator('.destination-art img')
      .evaluateAll((images) =>
        images.every((image) => image.complete && image.naturalWidth > 0),
      ),
    true,
  );
  await shot(page, 'flight-deck');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.waitForFunction(() => window.__audioNodes > 0, undefined, {
    polling: 50,
  });
  await tick(page, 2);
  assert.ok(await page.evaluate(() => window.__audioNodes >= 5));
  await page
    .locator('[data-setting="muted"]')
    .setChecked(true, { force: true });
  await page.locator('[data-setting="quality"]').selectOption('low');
  await show(page, 'profile');
  await page.getByRole('textbox', { name: 'Pilot name' }).fill('Pilot Paws');
  await page.getByRole('textbox', { name: 'Pilot name' }).press('Enter');
  assert.equal((await readSave(page)).name, 'Pilot Paws');
  await show(page, 'deck');
  await show(page, 'play');
  await loaded(page);
  await tick(page, 1);

  for (const [index, route] of routes.entries()) {
    assert.equal(
      await page.locator('.game-head h1').textContent(),
      levels[index],
    );
    let captured = false;
    await drive(page, route, async (elapsed) => {
      if (capture && !captured && elapsed >= 45) {
        captured = true;
        await shot(
          page,
          [
            'space-station',
            'moonlight-meadows',
            'crystal-caverns',
            'cosmic-forest',
          ][index],
        );
      }
    });
    await pauseTitle(
      page,
      index === 3 ? 'Starlight brought home!' : 'Flight complete!',
    );
    assert.equal(
      await page.locator('.result-stars [aria-label="3 of 3 stars"]').count(),
      1,
    );
    const values = Object.values((await readSave(page)).levels);
    assert.equal(values.length, index + 1);
    assert.ok(values.every((entry) => entry.cleared && entry.stars === 3));
    console.log(
      `Cleared ${levels[index]} with 3 stars and ${values[index].coins.length} coins.`,
    );
    if (index < 3) {
      await show(page, 'next');
      await loaded(page);
    }
  }
  await shot(page, 'victory');
  await show(page, 'map');
  assert.equal(await page.locator('.destination:disabled').count(), 0);
  await shot(page, 'star-map');

  const wallet = (await readSave(page)).coins;
  await show(page, 'shop');
  await page.locator('[data-id="nova"]').dispatchEvent('click');
  await show(page, 'buy');
  await pauseTitle(page, 'Confirm purchase');
  await show(page, 'close');
  assert.equal((await readSave(page)).coins, wallet);
  await show(page, 'buy');
  await show(page, 'confirm-buy');
  await show(page, 'equip');
  assert.equal((await readSave(page)).equipped.suit, 'nova');
  assert.equal((await readSave(page)).coins, wallet - 28);
  await shot(page, 'outfit-shop');
  await show(page, 'wardrobe');
  assert.match(
    await page.locator('[data-id="nova"]').textContent(),
    /Equipped/,
  );
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal((await readSave(page)).name, 'Pilot Paws');
  assert.equal((await readSave(page)).equipped.suit, 'nova');
  assert.equal((await readSave(page)).preferences.quality, 'low');

  await show(page, 'settings');
  const downloadEvent = page.waitForEvent('download');
  await show(page, 'export');
  const download = await downloadEvent;
  assert.equal(download.suggestedFilename(), 'mari-kotvik-save.json');
  const backup = await readFile(await download.path());
  await show(page, 'reset');
  await show(page, 'close');
  assert.equal((await readSave(page)).name, 'Pilot Paws');
  await show(page, 'reset');
  await show(page, 'confirm-reset');
  assert.equal((await readSave(page)).name, 'Explorer');
  await show(page, 'settings');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'pilot.json',
    mimeType: 'application/json',
    buffer: backup,
  });
  await pauseTitle(page, 'Restore a save?');
  await show(page, 'confirm-import');
  assert.equal((await readSave(page)).name, 'Pilot Paws');
  assert.equal((await readSave(page)).equipped.suit, 'nova');

  await show(page, 'map');
  await page.locator('[data-index="0"]').dispatchEvent('click');
  await loaded(page);
  await tick(page, 1);
  await drive(page, routes[0].slice(0, 8));
  assert.equal((await readSave(page)).expedition?.checkpoint, 'airlock');
  const checkpointCoins = (await readSave(page)).expedition.coins.length;
  await page.keyboard.press('Escape');
  await pauseTitle(page, 'Flight paused');
  await tick(page, 90);
  await show(page, 'settings');
  await show(page, 'return-flight');
  await loaded(page);
  await page.reload({ waitUntil: 'networkidle' });
  await show(page, 'play');
  await loaded(page);
  assert.equal(
    await page.locator('.run-coins span').textContent(),
    String(checkpointCoins),
  );
  await show(page, 'pause');
  await show(page, 'restart');
  await loaded(page);
  await tick(page, 1);
  await page.keyboard.down('KeyD');
  await tick(page, 560);
  await page.keyboard.up('KeyD');
  await pauseTitle(page, 'Out of hearts');
  await show(page, 'restart');
  await loaded(page);
  assert.equal(
    await page.locator('.health').getAttribute('aria-label'),
    '3 hearts',
  );
  await page.close();

  const phone = await mobile.newPage();
  monitor(phone);
  await clock(phone);
  await phone.goto(base, { waitUntil: 'networkidle' });
  assert.equal(
    await phone.evaluate(
      () => document.documentElement.scrollWidth === innerWidth,
    ),
    true,
  );
  await shot(phone, 'mobile-title');
  await phone.getByRole('button', { name: /^▶.*Play$/ }).tap();
  await loaded(phone);
  await tick(phone, 1);
  const client = await mobile.newCDPSession(phone);
  async function touchPoint(action, id) {
    const rect = await phone
      .locator('[data-control="' + action + '"]')
      .boundingBox();
    assert.ok(rect);
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id };
  }
  const right = await touchPoint('right', 1);
  const jump = await touchPoint('jump', 2);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [right],
  });
  await tick(phone, 18);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [right, jump],
  });
  await tick(phone, 32);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchEnd',
    touchPoints: [],
  });
  assert.equal(
    await phone.locator('#game-hud [aria-label="1 of 3 stars"]').count(),
    1,
  );
  assert.equal(
    await phone.locator('.health').getAttribute('aria-label'),
    '3 hearts',
  );
  await shot(phone, 'mobile-gameplay');
  const beforeResize = await phone.locator('.run-coins span').textContent();
  await phone.setViewportSize({ width: 844, height: 390 });
  await tick(phone, 1);
  assert.equal(
    await phone.locator('.run-coins span').textContent(),
    beforeResize,
  );
  assert.equal(await phone.locator('[data-control="jump"]').isVisible(), true);
  await shot(phone, 'mobile-landscape');
  await phone.getByRole('button', { name: 'Pause', exact: false }).tap();
  await pauseTitle(phone, 'Flight paused');
  await phone.close();

  assert.deepEqual(errors, []);
  console.log(
    'Production browser checks passed on desktop and touch emulation.',
  );
} finally {
  await browser.close();
}
