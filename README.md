# Mari Kotvik’s Adventures

Mari is a curious astronaut cat on a seven-world platforming adventure. Hop across starry worlds, recover lost starlight, and bring home enough flight coins for a new outfit.

![Flight Deck, showing the title screen and astronaut cat Mari](docs/media/flight-deck.jpg)

## Run locally

Use Node.js 22.13 or later on the 22.x line, or Node.js 24 or later.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Choose **Play** to launch the Space Station tutorial or **Continue** to resume a saved checkpoint or go to your next destination. The Star Map shows each world’s prerequisites and best rating.

## Controls

| Input            | Move                          | Jump                             | Pause            |
| ---------------- | ----------------------------- | -------------------------------- | ---------------- |
| Keyboard         | **A/D** or **←/→**            | **Space**, **W** or **↑**        | **Esc** or **P** |
| Touch            | Hold the left or right button | Hold **Jump** alongside movement | Tap **Pause**    |
| Standard gamepad | Left stick or D-pad           | Bottom face button               | **Start**        |

Hold jump to gain more height. You can jump a fraction of a second after leaving an edge or press just before landing. A new checkpoint refills your three hearts and records the flight. Falls, thorns, and sentries cost one heart. Reach a portal to complete the world.

## Worlds and progression

| World                 | What you do                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| **Space Station**     | Learn movement, jumping, checkpoints, hazards, and portals in a real tutorial.                   |
| **Moonlight Meadows** | Cross wider gaps, follow coin trails, and jump across nectar thorns.                             |
| **Crystal Caverns**   | Ride moving slabs across chasms and time jumps around sentries.                                  |
| **Cosmic Forest**     | Link elevated routes and moving platforms across the canopy and open the route to Frozen Planet. |
| **Frozen Planet**     | Brake early on icy shelves and cross glacial crevasses under an aurora.                          |
| **Asteroid Fields**   | Use longer low-gravity jumps and drifting rocks to cross open space.                             |
| **Solar Ruins**       | Ascend the temple terraces, time moving platforms, and light the final beacon.                   |

Each world has three trail stars, for 21 across the Star Map. Existing pilots who cleared Cosmic Forest can continue directly to Frozen Planet. A clear awards a first-flight bonus, credits newly banked trail coins, and earns extra rewards for improving the best star rating. Trail coins from an unfinished flight stay with its checkpoint until a clear. Replaying can improve an earlier route, earn remaining coins and stars, or simply revisit a world. Every 100 XP advances your pilot level.

The shop and wardrobe share one wallet, ownership list, and equipped kit. Each kit has a suit, a visor, and an accessory. The starter kit is free and all six additional items are purchasable with ordinary gameplay coins. Seven achievements reward progression and exploration.

## Save and settings

The browser saves the pilot name, wallet, XP, level results, cosmetics, achievements, preferences, and one active checkpoint in a versioned local save. Settings supports JSON backup, import, and confirmed reset. Copies of the game on different origins have separate saves. Use the export/import controls to transfer between them. Stale copies in another tab ask you to back up and reload before writing.

Settings includes separate music and effects controls, mute, graphics quality, reduced motion, keyboard layout, touch-button visibility, fullscreen where supported, and a control reference. Music starts after interaction. A hidden tab pauses active gameplay and suspends audio.

## Architecture

- **Simulation.** `src/loop.ts` runs a fixed 60 Hz step. `physics.ts`, `simulation.ts`, and `levels.ts` own collisions, hazards, pickups, and map geometry.
- **Presentation.** `render.ts` draws the world and parallax layers. `art.ts` renders Mari’s equipped pieces in game and in previews. Static terrain is baked once per scene, offscreen elements are culled, and particles and pixel density are capped.
- **Input and interface.** `input.ts` combines keyboard, independent touch pointers, and standard gamepads. `main.ts` owns scene lifecycles. `ui.ts` and `style.css` implement semantic DOM screens and dialogs.
- **Progress and audio.** `progression.ts` owns rewards and purchases. `save.ts` validates boundaries and restores state. `audio.ts` synthesizes the score and effects via Web Audio.
- **Build.** Vite bundles strict TypeScript, Canvas 2D, and CSS into a portable static build with zero runtime package dependencies.

Phaser was evaluated for its mature, integrated scene, input, and physics systems. PixiJS was evaluated for GPU-based rendering. For these small worlds, a fixed-step Canvas engine keeps the collision and checkpoint rules easy to exercise in Node and lets gameplay and previews reuse one character renderer. Plain DOM keeps menus, forms, dialogs, and keyboard navigation native. [Phaser](https://docs.phaser.io/phaser/getting-started/what-is-phaser) · [PixiJS](https://pixijs.com/8.x/guides/getting-started/intro)

## Verify

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run preview -- --port 4174 --strictPort
```

With the production preview running, open a second terminal.

```sh
npm run test:browser
npm run test:browser -- --capture
node scripts/measure.mjs
node scripts/capture-gameplay.mjs
```

Browser automation uses installed Chrome by default. To use Playwright Chromium, run `npx playwright install chromium` and set `MARI_CHROME=bundled`. For video capture with system Chrome, install Playwright FFmpeg using `npx playwright install ffmpeg` if needed. Override the preview URL with `MARI_TEST_URL`.

The deterministic browser replay drives all seven worlds through normal input handlers. The separate performance script samples real animation frames with the production build. See [asset provenance](docs/ASSETS.md), [performance data](docs/performance.json), and the [delivery report](docs/DELIVERY.md).

## Static hosting and AllMighties

Run `npm ci` and `npm run build`, then serve `dist/` over HTTP or HTTPS. On Vercel, choose the Vite preset with build command `npm run build` and output directory `dist`. The application uses relative asset paths and works at a site root or at a dedicated path prefix. There are no backend services, environment variables, or service credentials. [Vite static hosting guide](https://vite.dev/guide/static-deploy.html)

For a future AllMighties catalog listing, use the name **Mari Kotvik’s Adventures**, the slug `mari-kotviks-adventures`, the web platform, and the eventual approved game URL. A direct **Play on web** link keeps saves on the game’s origin. Catalog artwork is in `public/art/` and real screenshots are in `docs/media/`. Set the social image to an absolute public URL once the final hosting URL is approved. The AllMighties checkout was read for catalog compatibility and the integration remains a future publication step.
