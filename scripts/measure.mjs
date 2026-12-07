import { chromium, devices } from 'playwright';
import { setTimeout as delay } from 'node:timers/promises';

const url = process.env.MARI_TEST_URL ?? 'http://127.0.0.1:4174/';
const browser = await chromium.launch(
  process.env.MARI_CHROME === 'bundled' ? {} : { channel: 'chrome' },
);
const results = [];
const mean = (values) =>
  values.reduce((total, value) => total + value, 0) / values.length;
const rounded = (value) => Math.round(value * 100) / 100;
const percentile = (values, p) =>
  [...values].sort((a, b) => a - b)[
    Math.max(0, Math.ceil(values.length * p) - 1)
  ];

try {
  for (const scenario of [
    {
      label: 'Desktop 1440 × 900, native CPU',
      context: { viewport: { width: 1440, height: 900 } },
      cpu: 1,
    },
    {
      label: 'iPhone 13 profile in Chrome, 4× CPU throttling',
      context: devices['iPhone 13'],
      cpu: 4,
    },
  ]) {
    const context = await browser.newContext(scenario.context);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: scenario.cpu });
    await page.addInitScript(() => {
      window.__lcp = 0;
      new PerformanceObserver((list) => {
        window.__lcp = list.getEntries().at(-1)?.startTime ?? 0;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      const frame = window.requestAnimationFrame.bind(window);
      let callbacks = null;
      window.__measureCallbacks = (start) => {
        if (start) callbacks = [];
        else {
          const result = callbacks;
          callbacks = null;
          return result;
        }
      };
      window.requestAnimationFrame = (fn) =>
        frame((time) => {
          const start = performance.now();
          fn(time);
          if (callbacks) callbacks.push(performance.now() - start);
        });
      document.addEventListener(
        'click',
        (event) => {
          if (!event.target.closest('button[data-action="play"]')) return;
          const start = performance.now();
          const observer = new MutationObserver(() => {
            if (
              !document.querySelector('#game-canvas') ||
              document.querySelector('#level-loading')
            )
              return;
            observer.disconnect();
            frame(() => {
              window.__launchMs = performance.now() - start;
            });
          });
          observer.observe(document.querySelector('#screen'), {
            childList: true,
            subtree: true,
          });
        },
        { capture: true },
      );
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    const title = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const assets = performance.getEntriesByType('resource');
      return {
        domReadyMs: nav.domContentLoadedEventEnd,
        firstPaintMs:
          performance.getEntriesByName('first-contentful-paint')[0]
            ?.startTime ?? null,
        largestPaintMs: window.__lcp,
        documentAndResourceTransferBytes:
          nav.transferSize +
          assets.reduce((total, entry) => total + entry.transferSize, 0),
      };
    });
    const play = page.getByRole('button', { name: /^▶.*Play$/ });
    if (scenario.context.isMobile) await play.tap();
    else await play.click();
    await page.waitForFunction(() => typeof window.__launchMs === 'number');
    const launchMs = await page.evaluate(() => window.__launchMs);
    const sample = page.evaluate(
      () =>
        new Promise((resolve) => {
          const frameClock = requestAnimationFrame;
          window.__measureCallbacks(true);
          const times = [];
          const longTasks = [];
          const observer = new PerformanceObserver((list) =>
            longTasks.push(...list.getEntries().map((task) => task.duration)),
          );
          observer.observe({ type: 'longtask' });
          let first;
          let previous;
          function frame(time) {
            first ??= time;
            if (previous !== undefined) times.push(time - previous);
            previous = time;
            if (time - first >= 7500) {
              observer.disconnect();
              const canvas = document.querySelector('#game-canvas');
              resolve({
                times,
                callbacks: window.__measureCallbacks(false),
                longTasks,
                canvas: [canvas.width, canvas.height],
                viewport: [innerWidth, window.innerHeight],
              });
            } else frameClock(frame);
          }
          frameClock(frame);
        }),
    );
    for (let i = 0; i < 6; i++) {
      await page.keyboard.down('KeyD');
      await page.keyboard.down('Space');
      await delay(370);
      await page.keyboard.up('Space');
      await page.keyboard.up('KeyD');
      await delay(150);
      await page.keyboard.down('KeyA');
      await delay(360);
      await page.keyboard.up('KeyA');
      await delay(210);
    }
    const metrics = await sample;
    const heap = await cdp.send('Performance.getMetrics');
    const js = Object.fromEntries(
      heap.metrics.map(({ name, value }) => [name, value]),
    );
    results.push({
      scenario: scenario.label,
      viewportCssPx: metrics.viewport,
      title: {
        ...title,
        domReadyMs: rounded(title.domReadyMs),
        firstPaintMs:
          title.firstPaintMs === null ? null : rounded(title.firstPaintMs),
        largestPaintMs: rounded(title.largestPaintMs),
      },
      playClickToSceneryMs: rounded(launchMs),
      gameplay: {
        samples: metrics.times.length,
        meanMs: rounded(mean(metrics.times)),
        medianMs: rounded(percentile(metrics.times, 0.5)),
        p95Ms: rounded(percentile(metrics.times, 0.95)),
        maxMs: rounded(Math.max(...metrics.times)),
        animationCallbacksP95Ms: rounded(percentile(metrics.callbacks, 0.95)),
        longTasksOver50ms: metrics.longTasks.length,
        jsHeapUsedMiB: rounded(js.JSHeapUsedSize / 2 ** 20),
        canvasBackingRgbaMiB: rounded(
          (metrics.canvas[0] * metrics.canvas[1] * 4) / 2 ** 20,
        ),
      },
    });
    await context.close();
  }
  console.log(JSON.stringify({ browser: browser.version(), results }, null, 2));
} finally {
  await browser.close();
}
