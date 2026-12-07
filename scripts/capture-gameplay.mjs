import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { chromium } from 'playwright';

const url = process.env.MARI_TEST_URL ?? 'http://127.0.0.1:4174/';
const routes = JSON.parse(
  await readFile(new URL('../tests/flights.json', import.meta.url), 'utf8'),
);
const browser = await chromium.launch(
  process.env.MARI_CHROME === 'bundled' ? {} : { channel: 'chrome' },
);
const context = await browser.newContext({
  viewport: { width: 1152, height: 800 },
  recordVideo: {
    dir: 'test-results/video',
    size: { width: 1152, height: 800 },
  },
});
try {
  const page = await context.newPage();
  const video = page.video();
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window);
    let then = performance.now();
    let route = [];
    let direction = 0;
    let jump = false;
    let tick = 0;
    let elapsed = 0;
    window.__recordRoute = (steps) => {
      route = steps;
      tick = 0;
      elapsed = 0;
      direction = 0;
      jump = false;
    };
    function key(code, down) {
      window.dispatchEvent(
        new KeyboardEvent(down ? 'keydown' : 'keyup', {
          code,
          cancelable: true,
        }),
      );
    }
    const move = (side) => (side === 1 ? 'KeyD' : 'KeyA');
    window.requestAnimationFrame = (fn) =>
      frame(() => {
        const segment = route[tick];
        if (segment) {
          const [next, held, duration] = segment;
          if (direction !== next) {
            if (direction) key(move(direction), false);
            if (next) key(move(next), true);
            direction = next;
          }
          if (held !== jump) {
            key('Space', held);
            jump = held;
          }
          if (++elapsed === duration) {
            tick++;
            elapsed = 0;
          }
        } else if (direction || jump) {
          if (direction) key(move(direction), false);
          if (jump) key('Space', false);
          direction = 0;
          jump = false;
        }
        then += 1000 / 60;
        fn(then);
      });
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(650);
  await page.getByRole('button', { name: /^▶.*Play$/ }).click();
  await page.locator('#level-loading').waitFor({ state: 'hidden' });
  await page.waitForTimeout(400);
  await page.evaluate((flight) => window.__recordRoute(flight), routes[0]);
  await page.getByRole('heading', { name: 'Flight complete!' }).waitFor();
  await page.waitForTimeout(1700);
  await context.close();
  await video.saveAs('docs/media/gameplay.webm');
} finally {
  await browser.close();
}
