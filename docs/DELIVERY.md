# Mari Kotvik’s Adventures — delivery report

## Star Map expansion

The current build adds Frozen Planet, Asteroid Fields, and Solar Ruins, bringing the total to seven worlds and 21 collectible trail stars. Cosmic Forest now leads to Frozen Planet, and Solar Ruins hosts the finale. Version 1 profiles keep their progress and first-campaign achievements. The release report below records the original four-world delivery and its original performance measurements.

Chrome replay completed all seven worlds with three stars each. The expansion routes collected 18 coins in Frozen Planet, 16 in Asteroid Fields, and 26 in Solar Ruins. All 12 simulation and state tests passed, including the original save migration and the new movement rules.

[Current world list](../README.md#worlds-and-progression) · [Frozen Planet](media/frozen-planet.jpg) · [Asteroid Fields](media/asteroid-fields.jpg) · [Solar Ruins](media/solar-ruins.jpg)

## Original four-world delivery

### Short description

A cozy browser platformer about a curious astronaut cat collecting lost starlight and earning new outfits across four illustrated worlds.

### Catalog description

Join Mari on her first flight from the Space Station. Leap over nectar thorns in Moonlight Meadows, ride drifting slabs through Crystal Caverns, and dodge sentries beneath the glowing canopy of Cosmic Forest. Recover 12 trail stars, spend earned flight coins on suits, visors, and scarves, and pick up from your last checkpoint on desktop or touchscreens.

## Playable release

| Destination       | Finished gameplay                                                                                       | Browser replay          |
| ----------------- | ------------------------------------------------------------------------------------------------------- | ----------------------- |
| Space Station     | Tutorial course with movement signs, raised ledges, safe practice gaps, checkpoints, and a final portal | 3 stars, 18 trail coins |
| Moonlight Meadows | Raised landing areas, longer gaps, nectar thorns, and optional elevated pickups                         | 3 stars, 19 trail coins |
| Crystal Caverns   | Oscillating crystal platforms, a pair of chasms, and patrolling sentries                                | 3 stars, 21 trail coins |
| Cosmic Forest     | Combined moving-platform and sentry sequences, checkpoint recovery, and the final return portal         | 3 stars, 21 trail coins |

Each world above starts at its actual spawn and ends at a completion portal. The browser replay used normal keyboard input through production code, earned all 12 stars, and unlocked the whole map. The four other slots from the original eight-slot concept are outside this release.

Movement includes acceleration, variable jump height, a 115 ms coyote window, and a 135 ms jump buffer. Mari has three hearts, and activating a checkpoint restores them. There are pause, resume, restart, failure, and victory screens. The game supports keyboard and simultaneous touch inputs, and polls standard gamepad movement, jump, and pause controls.

## Progression and customization

- Clearing a new world opens the next route. Best ratings, achievements, coins, XP, and pilot levels remain on the profile.
- The wallet pays out first-clear rewards, previously unbanked trail coins, and improved star ratings. A repeated finish with the same record pays zero. All cosmetic items can be earned through play.
- The wardrobe combines one of three suits, three visors, and three accessories. Shop purchase confirmation, ownership, equip validation, and real-time previews share the same catalog. Mari’s equipped pieces appear in gameplay and on the pilot profile.
- Versioned browser saves cover progression, the current saved checkpoint, outfit, name, sound, graphics quality, reduced motion, and control settings. Settings provides export, validated import, and confirmed reset. Recoverable bad values are normalized and unreadable saves fall back to a fresh profile.
- Currency is earned in-game. The static build contains no account service, payment flow, advertising SDK, or analytics integration.

## Technology, audit, and bugs fixed

The production build uses Vite, strict TypeScript, Canvas 2D, Web Audio, semantic HTML, and CSS. A capped accumulator drives 60 Hz simulation independently of display refresh. Input, collisions, level data, rendering, progression, save validation, audio, and interface are separate modules. Canvas terrain is cached per scene, and the character’s reusable vector paths allow tintable outfit layers without per-outfit image downloads. Vite emits a relative-path build for static hosts.

The original checkout at `bc14bbe` contained 16 shop cards and eight level selectors. I ran the existing prototype in local Chrome. Opening the shop and map through their existing handlers exposed the screens, but selecting a level reached no playable world. Seven numbered level folders were empty and the tutorial was an empty HTML shell. Browser events reported a 404 for `levels_section_melody.wav` and playback errors. The original money, XP, and profile values were hardcoded.

The replacement removes the duplicated movement intervals and jQuery, makes Play available by click or tap, fixes purchases at exact balance, and prevents duplicate purchases and completion awards. A shared player store replaces stale balance, preview, and equipment values. Profile names are rendered as text. Canvas resizing preserves run state, and a background tab suspends the animation loop and audio.

## Performance

Measurements were taken against the Vite production preview served on loopback, with the HTTP cache disabled, on an Apple-silicon Mac running macOS 27.2.1 and headless Chrome 158.0.8127.108. The phone scenario uses Chrome’s iPhone 13 viewport/touch profile and 4× CPU throttling. Each scenario sampled about 7.5 s of movement and jumps in Space Station.

| Metric                                              | Desktop 1440 × 900 | Phone profile 390 × 664 |
| --------------------------------------------------- | -----------------: | ----------------------: |
| Sampled animation intervals                         |                451 |                     451 |
| Median / p95 frame interval                         |     16.7 / 16.7 ms |          16.7 / 16.8 ms |
| Main-thread animation callback p95                  |            0.70 ms |                 1.10 ms |
| Long tasks over 50 ms during sample                 |                  0 |                       0 |
| JavaScript heap used at end                         |           3.90 MiB |                3.88 MiB |
| Playfield RGBA backing estimate                     |           3.11 MiB |                2.24 MiB |
| Cold title largest contentful paint                 |             336 ms |                  260 ms |
| Play click to the next frame after scenery is ready |           355.8 ms |                 68.5 ms |
| Title document and resource transfer                |      432,078 bytes |           313,990 bytes |

The heap figures cover JavaScript only. The backing estimate is calculated from Canvas dimensions and excludes browser/GPU allocations. Loading times are single local samples for each profile and can vary with browser scheduling. The results do not establish device performance or production network latency. [Raw performance data](performance.json)

## Assets and media

- [Logo](../public/art/logo.png), [favicon](../public/art/favicon.png), and [1200 × 630 social preview](../public/art/social-preview.jpg)
- [Flight Deck](media/flight-deck.jpg), [Star Map](media/star-map.jpg), [Outfit Shop](media/outfit-shop.jpg), and [victory](media/victory.jpg)
- [Space Station](media/space-station.jpg), [Moonlight Meadows](media/moonlight-meadows.jpg), [Crystal Caverns](media/crystal-caverns.jpg), and [Cosmic Forest](media/cosmic-forest.jpg)
- [Mobile title](media/mobile-title.jpg), [portrait gameplay](media/mobile-gameplay.jpg), and [landscape gameplay](media/mobile-landscape.jpg)
- [Space Station gameplay clip](media/gameplay.webm), a browser recording with a three-star clear

All 69 tracked legacy images and recordings were reviewed and removed from the branch. New illustration sources are generated for this project, and the game’s drawn objects and synthesized score are project-authored. The shipped game has no externally fetched fonts or recording samples. The project owner’s distribution terms are still to be recorded before publication. [Asset inventory and provenance](ASSETS.md)

## Verification

- Prettier formatting, ESLint, strict TypeScript, and Vite production build passed.
- All 10 Node tests passed. They cover collision, coyote time and buffering, moving platforms, all four level routes, checkpoints and failure, duplicate rewards, unlocks, exact-balance purchases, equipment, saves, input, and loop cleanup.
- Playwright passed against Chrome’s production build at desktop and mobile widths. It exercised all four route clears, the star map, shop confirmation and cancel, wardrobe and profile, reload and checkpoint continuation, pause and restart, failure and retry, export/import/reset, sound activation after input, and simultaneous touch controls through a jump and resize.

A separate Chrome smoke test launched the production build from `/games/mari/` and loaded the title, scenery, and tutorial without request or page errors.

Physical phones, Safari, Firefox, gamepad hardware, and fullscreen in an AllMighties embed remain unverified. A direct hosted game link is the documented AllMighties integration path. The game ships in English and contains four completed destinations.

## Handoff

Branch `feature/mari-adventures-modernization`, based on `bc14bbe`. Use `git rev-parse HEAD` on the feature branch for its commit ID. The modernization is delivered locally. The default branch, remote, Vercel project, and AllMighties catalog require a separate publication decision.

Build with `npm ci` then `npm run build`. Serve `dist/` on a static host or use the Vercel Vite preset. An eventual AllMighties catalog entry can use slug `mari-kotviks-adventures`, the approved game URL, and the media above. The app stores progress under its hosting origin, so choose the permanent game origin before publishing, or communicate save export/import if it moves. [Local setup and deployment](../README.md)
