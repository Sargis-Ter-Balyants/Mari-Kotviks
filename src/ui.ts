import { artUrl } from './art.ts';
import { LEVELS, levelAt } from './levels.ts';
import {
  ACHIEVEMENTS,
  CATALOG,
  RANK_XP,
  nextLevel,
  rank,
  unlocked,
  type Cosmetic,
  type Profile,
} from './progression.ts';

export type Page =
  'deck' | 'map' | 'shop' | 'wardrobe' | 'profile' | 'settings' | 'game';
const htmlChars: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
export const escape = (value: string) =>
  value.replace(/[&<>"']/g, (char) => htmlChars[char]);
const coin = '<i class="coin" aria-hidden="true">✦</i>';
export const button = (label: string, action: string, kind = 'secondary') =>
  `<button type="button" class="button ${kind}" data-action="${action}">${label}</button>`;

export function stars(count: number) {
  return `<span class="ratings" role="img" aria-label="${count} of 3 stars">${[0, 1, 2].map((i) => `<span aria-hidden="true" class="${i < count ? 'earned' : ''}">★</span>`).join('')}</span>`;
}
function destination(state: Profile, index: number, overview: boolean) {
  const level = levelAt(index);
  const done = state.levels[level.id];
  const open = unlocked(state, index);
  const status = done?.cleared
    ? 'Complete'
    : open
      ? index === 0
        ? 'Tutorial'
        : 'Ready to explore'
      : 'Locked';
  return `<button type="button" class="destination ${open ? '' : 'locked'}" data-action="level" data-index="${index}" ${open ? '' : 'disabled'} style="--planet:${level.color}">
    <span class="destination-art">
      <img src="${artUrl(level.art + '.webp')}" alt="" width="768" height="512" loading="lazy" />
      <span class="destination-status">${status}</span>
      <span class="planet planet-${level.id}" aria-hidden="true"></span>
    </span>
    <span class="destination-info">
      <strong>${level.title}</strong>${stars(done?.stars ?? 0)}
      <span class="destination-copy">${open ? (overview ? level.description : index === 0 ? 'Pilot training' : level.description) : 'Clear ' + levelAt(index - 1).title + ' to unlock.'}</span>
    </span>
  </button>`;
}

export function deck(state: Profile) {
  const active = state.expedition;
  const next = levelAt(active?.level ?? nextLevel(state));
  const progress = Object.values(state.levels).filter(
    (level) => level.cleared,
  ).length;
  return `<section class="hero" aria-labelledby="hero-title">
    <picture class="hero-picture">
      <source media="(max-width:680px)" srcset="${artUrl('hero-pocket.webp')}" />
      <img src="${artUrl('hero.webp')}" fetchpriority="high" width="1536" height="1024" alt="" />
    </picture>
    <div class="hero-glow" aria-hidden="true">✦</div>
    <div class="hero-copy">
      <div class="hero-kicker"><span aria-hidden="true">✦</span> A cozy cosmic adventure</div>
      <h1 id="hero-title" tabindex="-1">Mari Kotvik’s<br /><em>Adventures</em></h1>
      <p>Hop across starry worlds, chase lost starlight, and dress up a very curious space cat.</p>
      <div class="hero-actions">${button(active || progress ? '▶ &nbsp; Continue' : '▶ &nbsp; Play', 'play', 'primary')}${button('◎ &nbsp; Star Map', 'map')}</div>
      <span class="hero-route"><span aria-hidden="true">✧</span> ${next.title}${active ? ' · Saved checkpoint' : progress === LEVELS.length ? ' · Revisit' : ' · Next destination'}</span>
    </div>
  </section>
  <section class="world-section" aria-labelledby="world-title">
    <div class="section-head"><div><h2 id="world-title">Choose a world</h2><p>${progress} of ${LEVELS.length} worlds explored</p></div>${button('View Star Map', 'map', 'quiet')}</div>
    <div class="destinations">${LEVELS.map((_, i) => destination(state, i, false)).join('')}</div>
  </section>
  <footer class="footer"><span>Mari Kotvik’s Adventures</span>${button('Controls & settings', 'settings', 'quiet')}</footer>`;
}

export function map(state: Profile) {
  const count = Object.values(state.levels).reduce(
    (total, entry) => total + entry.stars,
    0,
  );
  return `<section class="page-panel map-panel"><div class="section-head page-head">
    <div><h1 tabindex="-1">Star Map</h1><p>Clear a world to open the next flight path. Each world hides three trail stars.</p></div>
    <div class="meter-pill"><span aria-hidden="true">★</span> ${count} / ${LEVELS.length * 3} stars</div>
  </div><div class="destinations route-map">${LEVELS.map((_, i) => destination(state, i, true)).join('')}</div></section>`;
}

const slotLabel = { suit: 'Suit', helmet: 'Visor', accessory: 'Accessory' };
export function atelier(
  state: Profile,
  page: 'shop' | 'wardrobe',
  selected: Cosmetic,
) {
  const shop = page === 'shop';
  const items = CATALOG.filter(({ id }) => shop || state.owned.includes(id));
  const owned = state.owned.includes(selected.id);
  const active = state.equipped[selected.slot] === selected.id;
  const priceLabel = `${coin} ${selected.price}`;
  return `<section class="page-panel"><div class="page-head">
    <h1 tabindex="-1">${shop ? 'Outfit Shop' : 'Wardrobe'}</h1>
    <p>${shop ? 'Trade flight coins for new suits, visors, and accessories.' : 'Mix and match the pieces you’ve collected.'}</p>
  </div><div class="atelier">
    <div class="item-grid" aria-label="Customize Mari">${items
      .map((item) => {
        const ours = state.owned.includes(item.id);
        return `<button class="item-card" type="button" data-action="select-item" data-id="${item.id}" aria-pressed="${item.id === selected.id}">
        <span class="swatch" style="--swatch:${item.color};--accent:${item.accent}" aria-hidden="true">${item.slot === 'suit' ? '✦' : item.slot === 'helmet' ? '◉' : '✧'}</span>
        <strong>${item.name}</strong><small>${state.equipped[item.slot] === item.id ? 'Equipped' : ours ? 'Owned' : coin + ' ' + item.price}</small>
      </button>`;
      })
      .join('')}</div>
    <div class="preview-card">
      <div class="preview-stage"><canvas id="outfit-preview" width="270" height="240" role="img" aria-label="Mari wearing ${selected.name}"></canvas></div>
      <span class="eyebrow">${slotLabel[selected.slot]}</span><h2>${selected.name}</h2><p>${selected.detail}</p>
      ${active ? '<span class="equipped">✓ Equipped</span>' : owned ? button('Equip item', 'equip', 'primary') : button('Buy for ' + priceLabel, 'buy', 'primary')}
      ${!owned && selected.price > state.coins ? `<small class="subtle">Earn ${selected.price - state.coins} more coins to buy this item.</small>` : ''}
    </div>
  </div></section>`;
}

export function profile(state: Profile) {
  const name = escape(state.name);
  const progress = Object.values(state.levels).filter(
    (entry) => entry.cleared,
  ).length;
  const count = Object.values(state.levels).reduce(
    (total, entry) => total + entry.stars,
    0,
  );
  return `<section class="page-panel"><div class="page-head"><h1 tabindex="-1">Pilot Profile</h1><p>See what you’ve brought home from the stars.</p></div>
    <div class="profile-layout">
      <div class="preview-card"><div class="preview-stage"><canvas id="outfit-preview" width="270" height="240" role="img" aria-label="Mari in your equipped outfit"></canvas></div>
        <h2>${name}</h2><div class="eyebrow">Pilot level ${rank(state.xp)}</div>
        <progress value="${state.xp % RANK_XP}" max="${RANK_XP}" aria-label="Progress toward next pilot level"></progress>
        <p>${state.xp % RANK_XP} / ${RANK_XP} XP to next level</p>
        ${button('Open wardrobe', 'wardrobe')}
      </div>
      <div class="profile-details">
        <form id="name-form" class="settings-group"><label for="pilot-name">Pilot name</label><div class="inline-form">
          <input id="pilot-name" name="pilot" maxlength="24" value="${name}" required /><button class="button secondary" type="submit">Save name</button>
        </div></form>
        <div class="stats-row"><div><b>${state.coins}</b> Coins</div><div><b>${progress}/${LEVELS.length}</b> Worlds</div><div><b>${count}</b> Stars</div></div>
        <h2>Achievements</h2>
        <div class="achievement-list">${ACHIEVEMENTS.map((badge) => {
          const earned = state.achievements.includes(badge.id);
          return `<div class="achievement"><i class="${earned ? 'earned' : ''}" aria-hidden="true">${earned ? '★' : '☆'}</i><div><strong>${badge.name}</strong><small>${badge.description}</small></div><span>${earned ? 'Earned' : 'Locked'}</span></div>`;
        }).join('')}</div>
      </div>
    </div></section>`;
}

export function settings(state: Profile, hasRun: boolean, warning: string) {
  const p = state.preferences;
  const slider = (name: 'music' | 'sfx', label: string) =>
    `<label class="setting-line">${label}<input type="range" min="0" max="100" value="${Math.round(p[name] * 100)}" data-setting="${name}" /><output id="${name}-value">${Math.round(p[name] * 100)}%</output></label>`;
  return `<section class="page-panel"><div class="section-head page-head"><div><h1 tabindex="-1">Settings</h1><p>Set up your flight controls, sound and display.</p></div>${hasRun ? button('Return to flight', 'return-flight', 'primary') : ''}</div>
    <div class="settings-grid">
      <section class="settings-group"><h2>Audio</h2>${slider('music', 'Music')}${slider('sfx', 'Sound effects')}
      <label class="setting-line">Mute all <input type="checkbox" data-setting="muted" ${p.muted ? 'checked' : ''} /></label></section>
      <section class="settings-group"><h2>Display</h2>
      <label class="setting-line">Graphics quality <select data-setting="quality"><option value="high" ${p.quality === 'high' ? 'selected' : ''}>High</option><option value="low" ${p.quality === 'low' ? 'selected' : ''}>Low</option></select></label>
      <label class="setting-line">Reduced motion <input type="checkbox" data-setting="reduced" ${p.reduced ? 'checked' : ''} /></label>
      ${button('Toggle fullscreen', 'fullscreen')}</section>
      <section class="settings-group"><h2>Controls</h2>
      <label class="setting-line">Keyboard layout <select data-setting="keys"><option value="both" ${p.keys === 'both' ? 'selected' : ''}>Arrows and WASD</option><option value="arrows" ${p.keys === 'arrows' ? 'selected' : ''}>Arrows</option><option value="letters" ${p.keys === 'letters' ? 'selected' : ''}>WASD</option></select></label>
      <label class="setting-line">Touch buttons <select data-setting="controls"><option value="auto" ${p.controls === 'auto' ? 'selected' : ''}>Auto</option><option value="always" ${p.controls === 'always' ? 'selected' : ''}>Always show</option></select></label>
      <p>Move with A / D or ← / →. Jump with Space, W or ↑. Hold to jump higher. Press Esc or P to pause.</p>
      <p>On touchscreens, hold the movement and Jump buttons together. Gamepads use the stick or D-pad, the bottom face button, and Start.</p></section>
      <section class="settings-group"><h2>Save data</h2><p>Progress automatically saves to this browser at checkpoints and after each completed flight.</p>
      <div class="inline-form">${button('Export save', 'export')}${button('Import save', 'import')}</div>
      <input id="save-file" type="file" accept=".json,application/json" hidden />
      ${button('Reset progress', 'reset', 'danger')}
      ${warning ? `<p role="status">${escape(warning)}</p>` : ''}</section>
    </div></section>`;
}

export function game(index: number) {
  const level = levelAt(index);
  return `<section class="game-layout" aria-label="${level.title}" tabindex="-1" id="game-layout">
    <div class="game-head"><div><span class="eyebrow">${index === 0 ? 'Pilot training' : 'Flight ' + String(index + 1).padStart(2, '0')}</span><h1>${level.title}</h1></div>
      <div id="game-hud" class="game-hud"></div><button type="button" data-action="pause" class="button secondary pause-btn"><span aria-hidden="true">Ⅱ</span> Pause</button></div>
    <div class="game-frame"><canvas id="game-canvas" role="img" aria-label="Platforming playfield"></canvas>
      <div class="level-loading" id="level-loading" role="status">Preparing launch…</div>
      <div class="touch-controls" aria-label="Touch controls">
        <div><button type="button" data-control="left" aria-label="Move left">◀</button><button type="button" data-control="right" aria-label="Move right">▶</button></div>
        <button type="button" class="jump-button" data-control="jump" aria-label="Jump">↑ <span>Jump</span></button>
      </div>
    </div>
    <div class="game-caption"><span id="game-hint">${level.description}</span><span class="keyboard-hint"><kbd>A</kbd> <kbd>D</kbd> Move <kbd>Space</kbd> Jump <kbd>Esc</kbd> Pause</span></div>
  </section>`;
}
