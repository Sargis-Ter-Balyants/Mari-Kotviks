# Artwork, audio, and licensing

## Production assets

| Asset                                                                         | Provenance and use                                                                                                                                                                          |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/art/hero.webp`, `hero-pocket.webp`, `mascot.webp`, `favicon.png`      | New original brief and OpenAI image generation for this project. The responsive hero crop, menu mark, and favicon derive from the same image. No external character reference was supplied. |
| `public/art/station.webp`, `meadows.webp`, `caverns.webp`, `forest.webp`      | Four panels cropped and compressed from a new image generated for this project. Used in destination cards and the Canvas background.                                                        |
| `public/art/frozen.webp`, `asteroid.webp`, `solar.webp`                       | New original ImageGen landscape panels cropped to 768 × 512 and compressed as WebP. Used by the expansion’s destination cards and Canvas scenery.                                           |
| `public/art/logo.png`, `social-preview.jpg`                                   | Game wordmark and social card assembled from the new artwork and the interface typography.                                                                                                  |
| Mari, cosmetics, terrain, particles, coins, stars, sentries, beacons, portals | Project-authored Canvas shapes and procedural textures in `src/art.ts` and `src/render.ts`. The same character renderer draws gameplay, wardrobe, and profile.                              |
| Menu planets and ornament                                                     | Project-authored CSS gradients and shapes.                                                                                                                                                  |
| Music and sound effects                                                       | Original Web Audio sequences and oscillator envelopes in `src/audio.ts`. No recorded samples or music files ship.                                                                           |
| Fonts                                                                         | Installed platform fonts selected by the CSS stack. No font files are redistributed or requested from an external font service.                                                             |
| Screenshots in `docs/media/`                                                  | Captured from the production build through Playwright.                                                                                                                                      |

The working tree has no Creative Commons or open-source grant for the game artwork. Keep the project owner’s intended distribution terms with any eventual release. Generated artwork provenance is recorded here for the owner’s review.

## Legacy audit

I reviewed the prototype’s tracked media, still frames of the animations, HTML/CSS references, remote font URLs, and audio references at `bc14bbe`. The 68 checked-in images and one MP3 had no documented redistribution clearance in the checkout. The set included recognizable material such as Mewtwo and a GitHub-style avatar, along with stock watermarks or metadata. All 69 tracked legacy assets were removed from the feature branch and production output. Git history retains the original source for review. The original Google Fonts requests and the reference to missing `Sounds/levels_section_melody.wav` were also removed.

### Removed asset inventory

| Original path                                                                                                                                 | Observed content or use                        |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `Images/Levels/3d-computer-graphics-number-clip-art-1.jpg`                                                                                    | Number clip art                                |
| `Images/Levels/cat-gif-png-6.gif`                                                                                                             | Animated cat artwork                           |
| `Images/Levels/cat-png-gif.gif`                                                                                                               | Animated cat artwork                           |
| `Images/Levels/d2ic4ls-610bc809-ab11-4b03-8937-46c71bbd5dc8.gif`                                                                              | Animated cat artwork                           |
| `Images/Levels/hearts_icon.png`                                                                                                               | Pixel heart                                    |
| `Images/Levels/images.jpg`                                                                                                                    | Platformer reference                           |
| `Images/Levels/item12.gif`                                                                                                                    | Animated cat artwork                           |
| `Images/Levels/item18.gif`                                                                                                                    | Animated cat artwork                           |
| `Images/Levels/item9.gif`                                                                                                                     | Animated cat artwork                           |
| `Images/Levels/level_section_background_1.png`                                                                                                | Illustrated level map                          |
| `Images/Levels/png-transparent-art-platform-game-level-video-game-design-text-video-game-isometric-graphics-in-video-games-and-pixel-art.png` | Tilesheet with provenance unresolved           |
| `Images/Levels/prev2_orig.png`                                                                                                                | Illustrated level map                          |
| `Images/Levels/safe_image.gif`                                                                                                                | Animated cat artwork                           |
| `Images/Levels/settings_icon.png`                                                                                                             | Settings icon                                  |
| `Images/Levels/star.jpg`                                                                                                                      | Star icon                                      |
| `Images/Levels/star.png`                                                                                                                      | Star icon                                      |
| `Images/Levels/star2.png`                                                                                                                     | Star icon                                      |
| `Images/Levels/star3.png`                                                                                                                     | Star icon                                      |
| `Images/Levels/tile-set-for-platformer-game-seamless-vector-ground-blocks-games-design-G5G8WP.jpg`                                            | Stock-marked platform tileset                  |
| `Images/Levels/uncollected_star.png`                                                                                                          | Uncollected star icon                          |
| `Images/Levels/vobshm.jpg`                                                                                                                    | Platformer preview with Dreamstime EXIF credit |
| `Images/Levels/vobshm_n_2.jpg`                                                                                                                | Platformer preview                             |
| `Images/Levels/winter_tileset.jpg`                                                                                                            | Stock-marked winter tileset                    |
| `Images/Mewtwo.png`                                                                                                                           | Mewtwo from Pokémon                            |
| `Images/Shop Items/avatar.png`                                                                                                                | GitHub-style cat avatar                        |
| `Images/Shop Items/item1.png`                                                                                                                 | Shop avatar artwork                            |
| `Images/Shop Items/item10.png`                                                                                                                | Shop avatar artwork                            |
| `Images/Shop Items/item11.gif`                                                                                                                | Shop avatar animation                          |
| `Images/Shop Items/item12.png`                                                                                                                | Shop avatar artwork                            |
| `Images/Shop Items/item13.png`                                                                                                                | Shop avatar artwork                            |
| `Images/Shop Items/item14.png`                                                                                                                | Shop avatar artwork                            |
| `Images/Shop Items/item15.png`                                                                                                                | Shop avatar artwork                            |
| `Images/Shop Items/item16.png`                                                                                                                | Shop avatar artwork                            |
| `Images/Shop Items/item17.gif`                                                                                                                | Shop avatar animation                          |
| `Images/Shop Items/item2.png`                                                                                                                 | Shop avatar artwork                            |
| `Images/Shop Items/item3.png`                                                                                                                 | Shop avatar artwork                            |
| `Images/Shop Items/item4.png`                                                                                                                 | Shop avatar artwork                            |
| `Images/Shop Items/item5.png`                                                                                                                 | Shop avatar artwork                            |
| `Images/Shop Items/item6.png`                                                                                                                 | Shop avatar artwork                            |
| `Images/Shop Items/item7.gif`                                                                                                                 | Shop avatar animation                          |
| `Images/Shop Items/item8.png`                                                                                                                 | Shop avatar artwork                            |
| `Images/Shop Items/item9.gif`                                                                                                                 | Shop avatar animation                          |
| `Images/animated-gif-transparent-cat-free-download-cat-png-gif-258_232.gif`                                                                   | Animated cat artwork                           |
| `Images/astronaut_cat.png`                                                                                                                    | Astronaut cat illustration                     |
| `Images/astronaut_cat_2.png`                                                                                                                  | Astronaut cat illustration                     |
| `Images/astronaut_cat_3.png`                                                                                                                  | Astronaut cat illustration                     |
| `Images/astronaut_cat_4.jpg`                                                                                                                  | Astronaut cat illustration                     |
| `Images/astronaut_cat_4.png`                                                                                                                  | Astronaut cat illustration                     |
| `Images/background.jpg`                                                                                                                       | Nebula background                              |
| `Images/cat-png-gif.gif`                                                                                                                      | Animated cat artwork                           |
| `Images/cat_chilling_near_sun.jpg`                                                                                                            | Cat photograph composite                       |
| `Images/cat_chilling_near_sun.png`                                                                                                            | Cat photograph cutout                          |
| `Images/cat_coin.png`                                                                                                                         | Cat coin illustration                          |
| `Images/coin.png`                                                                                                                             | Pixel coin                                     |
| `Images/earth.png`                                                                                                                            | Earth image                                    |
| `Images/edit_icon.png`                                                                                                                        | Edit icon                                      |
| `Images/favicon.png`                                                                                                                          | Legacy favicon                                 |
| `Images/full-screen.png`                                                                                                                      | Fullscreen icon                                |
| `Images/giphy.gif`                                                                                                                            | Animated cat artwork                           |
| `Images/inventory_background.jpg`                                                                                                             | Inventory landscape                            |
| `Images/moon.png`                                                                                                                             | Moon image                                     |
| `Images/music_icon.png`                                                                                                                       | Music icon                                     |
| `Images/preloader.gif`                                                                                                                        | Preloader artwork                              |
| `Images/previous.png`                                                                                                                         | Back icon                                      |
| `Images/sfx_icon.png`                                                                                                                         | Sound icon                                     |
| `Images/shop_background.jpg`                                                                                                                  | Shop landscape                                 |
| `Images/sun.gif`                                                                                                                              | Animated sun                                   |
| `Images/sun.png`                                                                                                                              | Sun illustration                               |
| `Sounds/background_song.mp3`                                                                                                                  | Background music MP3                           |
