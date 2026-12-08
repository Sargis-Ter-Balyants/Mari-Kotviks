import './style.css';
import { preview } from './art.ts';
import { AudioDirector } from './audio.ts';
import { Input } from './input.ts';
import { LEVELS, levelAt } from './levels.ts';
import { Loop } from './loop.ts';
import { STEP } from './physics.ts';
import {
  CATALOG,
  complete,
  equip,
  itemById,
  nextLevel,
  purchase,
  unlocked,
  type Preferences,
} from './progression.ts';
import { loadScenery, Renderer } from './render.ts';
import { browserStorage, playerName, SaveStore } from './save.ts';
import { Run } from './simulation.ts';
import {
  atelier,
  button,
  deck,
  game,
  map,
  profile,
  settings,
  stars,
  type Page,
} from './ui.ts';

const screen = document.querySelector<HTMLElement>('#screen')!;
const dialog = document.querySelector<HTMLDialogElement>('#dialog')!;
const notice = document.querySelector<HTMLElement>('#notice')!;
const store = new SaveStore(browserStorage());
const audio = new AudioDirector(store.state.preferences);
const input = new Input();
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let page: Page = 'deck';
let selected = 'lunar';
let flight: { index: number; run: Run; paused: boolean } | null = null;
let renderer: Renderer | null = null;
let mountVersion = 0;
let hudState = '';
let pendingImport = '';
let noticeTimer = 0;
let unsavedProgress = false;

function prefs() {
  return store.state.preferences;
}
function updatePreferences() {
  document.documentElement.dataset.motion =
    prefs().reduced || motion.matches ? 'reduce' : 'full';
  document.documentElement.dataset.touch = prefs().controls;
  audio.apply(prefs());
}
motion.addEventListener('change', updatePreferences);

function announce(message: string) {
  window.clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.classList.add('shown');
  noticeTimer = window.setTimeout(() => notice.classList.remove('shown'), 4300);
}
function persist() {
  store.flush();
  unsavedProgress = Boolean(store.message);
  if (store.message) announce(store.message);
}
function updateHeader() {
  document.querySelector('#wallet')!.textContent = String(store.state.coins);
  for (const btn of document.querySelectorAll('.nav button')) {
    if ((btn as HTMLElement).dataset.action === page)
      btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }
  document.body.classList.toggle('in-flight', page === 'game');
}
function close() {
  if (dialog.open) dialog.close();
}
function modal(kind: string, title: string, body: string, actions: string) {
  dialog.dataset.kind = kind;
  dialog.innerHTML = `<div class="dialog-body"><h2 id="dialog-title">${title}</h2>${body}<div class="dialog-actions">${actions}</div></div>`;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector<HTMLButtonElement>('button')?.focus();
}

function detachFlight() {
  renderer?.dispose();
  renderer = null;
  input.clear();
  mountVersion++;
}
function drawMenu(focus = true) {
  const state = store.state;
  switch (page) {
    case 'deck':
      screen.innerHTML = deck(state);
      break;
    case 'map':
      screen.innerHTML = map(state);
      break;
    case 'profile':
      screen.innerHTML = profile(state);
      break;
    case 'settings':
      screen.innerHTML = settings(state, flight !== null, store.message);
      break;
    case 'shop':
    case 'wardrobe': {
      const choice = itemById(selected) ?? CATALOG[0];
      screen.innerHTML = atelier(state, page, choice);
      break;
    }
  }
  const canvas = screen.querySelector<HTMLCanvasElement>('#outfit-preview');
  if (canvas) {
    const kit = { ...state.equipped };
    const item = itemById(selected);
    if (page !== 'profile' && item) kit[item.slot] = item.id;
    preview(canvas, kit);
  }
  updateHeader();
  if (focus) screen.querySelector('h1')?.focus({ preventScroll: true });
}
function menu(next: Exclude<Page, 'game'>) {
  close();
  detachFlight();
  if (next !== 'settings') flight = null;
  else if (flight) flight.paused = true;
  if (next === 'wardrobe' && !store.state.owned.includes(selected))
    selected = store.state.equipped.suit;
  page = next;
  audio.scene(false);
  drawMenu();
  window.scrollTo(0, 0);
}
function hud() {
  if (!flight) return;
  const run = flight.run;
  const key = [run.health, run.coins.size, run.stars.size].join(':');
  if (hudState === key) return;
  hudState = key;
  const health = Array.from({ length: 3 }, (_, index) =>
    index < run.health ? '♥' : '♡',
  ).join('');
  const hud = screen.querySelector('#game-hud');
  if (hud)
    hud.innerHTML = `<span class="health" aria-label="${run.health} hearts">${health}</span><span class="run-coins" title="Coins collected this run"><i class="coin" aria-hidden="true">✦</i> <span aria-label="${run.coins.size} trail coins">${run.coins.size}</span></span>${stars(run.stars.size)}`;
}

async function mountGame() {
  if (!flight) return;
  const session = flight;
  const version = ++mountVersion;
  page = 'game';
  screen.innerHTML = game(session.index);
  updateHeader();
  hudState = '';
  hud();
  window.scrollTo(0, 0);
  screen
    .querySelector<HTMLElement>('#game-layout')
    ?.focus({ preventScroll: true });
  const art = await loadScenery(session.run.level);
  if (version !== mountVersion || page !== 'game' || flight !== session) return;
  const state = store.state;
  renderer = new Renderer(
    screen.querySelector<HTMLCanvasElement>('#game-canvas')!,
    session.run,
    art,
    state,
  );
  renderer.draw(0);
  screen.querySelector('#level-loading')?.remove();
  audio.scene(!session.paused);
}
function start(index: number, resume = false) {
  if (!unlocked(store.state, index)) return;
  close();
  detachFlight();
  const saved = store.state.expedition;
  const matches = saved?.level === index;
  if (!resume && matches) {
    store.state.expedition = null;
    persist();
  }
  flight = {
    index,
    run: new Run(levelAt(index), resume && matches ? saved : null),
    paused: false,
  };
  void mountGame();
}
function pause() {
  if (
    !flight ||
    page !== 'game' ||
    flight.run.status !== 'playing' ||
    flight.paused
  )
    return;
  flight.paused = true;
  input.clear();
  audio.scene(false);
  modal(
    'pause',
    'Flight paused',
    '<p>Take a breather. Your flight is waiting.</p>',
    button('Resume', 'resume', 'primary') +
      button('Restart', 'restart') +
      button('Settings', 'settings') +
      button('Star Map', 'map') +
      '<a class="allmighties-back" href="https://www.allmighties.com/" aria-label="Back to AllMighties" title="Back to AllMighties"></a>',
  );
}
function resume() {
  if (!flight || flight.run.status !== 'playing') return;
  close();
  input.clear();
  flight.paused = false;
  if (page !== 'game') void mountGame();
  audio.scene(true);
  screen
    .querySelector<HTMLElement>('#game-layout')
    ?.focus({ preventScroll: true });
}
function finish(won: boolean) {
  if (!flight) return;
  const { index, run } = flight;
  input.clear();
  audio.scene(false);
  if (!won) {
    if (store.state.expedition?.level === index) store.state.expedition = null;
    persist();
    modal(
      'lose',
      'Out of hearts',
      '<p>Mari is back aboard. Give this route another try.</p>',
      button('Retry flight', 'restart', 'primary') + button('Star Map', 'map'),
    );
    return;
  }
  const reward = complete(store.state, index, [...run.coins], [...run.stars]);
  if (!reward) return;
  persist();
  updateHeader();
  const final = index === LEVELS.length - 1;
  const text = final
    ? 'Mari brought the starlight home. Revisit any world to find what you missed.'
    : `${levelAt(index + 1).title} is now open.`;
  modal(
    'win',
    final ? 'Starlight brought home!' : 'Flight complete!',
    `<div class="result-stars">${stars(reward.earnedStars)}</div>
    <p>${text}</p><div class="result-earnings"><span>+${reward.reward} coins</span><span>+${reward.xp} XP</span></div>`,
    (final
      ? button('Star Map', 'map', 'primary')
      : button('Next world', 'next', 'primary') + button('Star Map', 'map')) +
      button('Replay', 'restart'),
  );
}
const loop = new Loop(
  () => {
    if (!flight || page !== 'game' || !renderer) return;
    const pad =
      navigator.getGamepads?.().find((item) => item?.connected) ?? undefined;
    if (input.gamepad(pad)) {
      if (flight.paused && dialog.dataset.kind === 'pause') resume();
      else pause();
    }
    if (flight.paused || flight.run.status !== 'playing') return;
    const events = flight.run.update(input.read(), STEP);
    for (const event of events) {
      audio.effect(event.kind);
      renderer.burst(event);
      if (event.kind === 'checkpoint' || event.kind === 'hurt') {
        const snapshot = flight.run.snapshot(flight.index);
        if (snapshot) {
          store.state.expedition = snapshot;
          persist();
        }
        if (event.kind === 'checkpoint') {
          const hint = screen.querySelector('#game-hint');
          if (hint) hint.textContent = 'Checkpoint saved · Hearts restored';
          announce('Checkpoint saved · Hearts restored');
        }
      }
      if (event.kind === 'win' || event.kind === 'lose')
        finish(event.kind === 'win');
    }
    if (events.length) hud();
  },
  (dt) => {
    audio.tick();
    if (
      page === 'game' &&
      flight &&
      !flight.paused &&
      (flight.run.status === 'playing' || renderer?.hasEffects)
    )
      renderer?.draw(dt);
  },
);

function touch(e: PointerEvent, startTouch: boolean) {
  if (
    !flight ||
    page !== 'game' ||
    flight.paused ||
    flight.run.status !== 'playing'
  )
    return;
  const target = (e.target as HTMLElement).closest<HTMLButtonElement>(
    'button[data-control]',
  );
  if (!target) return;
  const movement = target.dataset.control;
  if (movement !== 'left' && movement !== 'right' && movement !== 'jump')
    return;
  const source = 'touch-' + e.pointerId;
  if (startTouch) {
    e.preventDefault();
    target.setPointerCapture(e.pointerId);
    void audio.unlock();
    input.set(source, movement);
  } else input.release(source);
}
screen.addEventListener('pointerdown', (e) => touch(e, true));
for (const type of [
  'pointerup',
  'pointercancel',
  'lostpointercapture',
] as const)
  screen.addEventListener(type, (e) => touch(e, false));
window.addEventListener('keydown', (e) => {
  if (e.code === 'Tab' || e.altKey || e.metaKey || e.ctrlKey) return;
  if (page !== 'game' || !flight) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (e.repeat) return;
    if (flight.run.status !== 'playing') return;
    e.preventDefault();
    if (flight.paused && dialog.dataset.kind === 'pause') resume();
    else if (!dialog.open) pause();
    return;
  }
  if (
    flight.paused ||
    dialog.open ||
    (e.target instanceof Element && e.target.closest('button, a'))
  )
    return;
  if (input.keyboard(e.code, true, prefs().keys, e.repeat)) {
    e.preventDefault();
    void audio.unlock();
  }
});
window.addEventListener('keyup', (e) => {
  input.keyboard(e.code, false, prefs().keys);
});
window.addEventListener('blur', () => {
  input.clear();
});
document.addEventListener('visibilitychange', () => {
  const visible = !document.hidden;
  document.documentElement.classList.toggle('backgrounded', !visible);
  audio.visibility(visible);
  if (visible) loop.start();
  else {
    pause();
    input.clear();
    loop.stop();
  }
});
document.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (
    !(event.target instanceof Element) ||
    !event.target.closest('a.allmighties-back')
  )
    return;
  if (unsavedProgress) persist();
  const warning = unsavedProgress
    ? 'Your latest progress could not be saved. Return to AllMighties anyway?'
    : flight?.run.status === 'playing'
      ? 'Leave this flight and return to AllMighties? Any saved checkpoints will still be available.'
      : undefined;
  if (warning && !window.confirm(warning)) event.preventDefault();
});
window.addEventListener('pagehide', () => {
  pause();
  input.clear();
  loop.stop();
});
window.addEventListener('pageshow', () => {
  if (!document.hidden) loop.start();
});

dialog.addEventListener('cancel', (e) => {
  if (dialog.dataset.kind === 'pause') {
    e.preventDefault();
    resume();
  }
  if (dialog.dataset.kind === 'win' || dialog.dataset.kind === 'lose') {
    e.preventDefault();
    menu('map');
  }
});
function fullscreen() {
  const error = () =>
    announce('Fullscreen is unavailable in this browser or container.');
  if (document.fullscreenElement) void document.exitFullscreen().catch(error);
  else if (document.documentElement.requestFullscreen)
    void document.documentElement.requestFullscreen().catch(error);
  else error();
}
function exportSave() {
  const file = new Blob([JSON.stringify(store.state, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'mari-kotvik-save.json';
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener('click', (e) => {
  const target = (e.target as HTMLElement).closest<HTMLButtonElement>(
    'button[data-action]',
  );
  if (!target || target.disabled) return;
  const action = target.dataset.action;
  void audio.unlock().then(() => audio.effect('menu'));
  switch (action) {
    case 'deck':
    case 'map':
    case 'shop':
    case 'wardrobe':
    case 'profile':
    case 'settings':
      menu(action);
      break;
    case 'level': {
      const index = Number(target.dataset.index);
      if (store.state.expedition?.level === index) start(index, true);
      else start(index);
      break;
    }
    case 'play':
      start(store.state.expedition?.level ?? nextLevel(store.state), true);
      break;
    case 'pause':
      pause();
      break;
    case 'resume':
    case 'return-flight':
      resume();
      break;
    case 'restart':
      if (flight) start(flight.index);
      break;
    case 'next':
      if (flight) start(flight.index + 1);
      break;
    case 'select-item': {
      if (!target.dataset.id) return;
      selected = target.dataset.id;
      drawMenu(false);
      screen
        .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
        ?.focus({ preventScroll: true });
      break;
    }
    case 'buy': {
      const item = itemById(selected);
      if (!item || store.state.owned.includes(item.id)) return;
      if (item.price > store.state.coins) {
        announce('Earn more flight coins to buy this item.');
        return;
      }
      modal(
        'buy',
        'Confirm purchase',
        `<p>Buy ${item.name} for ${item.price} coins?</p>`,
        button('Cancel', 'close') +
          button('Buy item', 'confirm-buy', 'primary'),
      );
      dialog.dataset.item = item.id;
      break;
    }
    case 'confirm-buy': {
      const id = dialog.dataset.item;
      close();
      if (id && purchase(store.state, id) === 'bought') {
        persist();
        drawMenu(false);
        screen
          .querySelector<HTMLButtonElement>('[data-action="equip"]')
          ?.focus();
        announce('Item added to your wardrobe.');
      }
      break;
    }
    case 'equip':
      if (equip(store.state, selected)) {
        persist();
        drawMenu(false);
        screen
          .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
          ?.focus();
        announce('Outfit updated.');
      }
      break;
    case 'fullscreen':
      fullscreen();
      break;
    case 'export':
      exportSave();
      break;
    case 'import':
      screen.querySelector<HTMLInputElement>('#save-file')?.click();
      break;
    case 'confirm-import':
      try {
        store.import(pendingImport);
        flight = null;
        updatePreferences();
        menu('settings');
        announce(store.message || 'Save restored.');
      } catch {
        close();
        announce('This save could not be read. Your progress is still here.');
      }
      pendingImport = '';
      break;
    case 'reset':
      modal(
        'reset',
        'Reset your progress?',
        '<p>This clears your pilot, flight records, outfits, and settings in this browser.</p>',
        button('Cancel', 'close') +
          button('Reset progress', 'confirm-reset', 'danger'),
      );
      break;
    case 'confirm-reset':
      store.reset();
      flight = null;
      selected = 'lunar';
      updatePreferences();
      menu('deck');
      announce(store.message || 'Progress reset.');
      break;
    case 'close':
      close();
      pendingImport = '';
      break;
  }
});
screen.addEventListener('submit', (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement) || form.id !== 'name-form') return;
  e.preventDefault();
  store.state.name = playerName(String(new FormData(form).get('pilot') ?? ''));
  persist();
  drawMenu(false);
  screen
    .querySelector<HTMLInputElement>('#pilot-name')
    ?.focus({ preventScroll: true });
  announce('Pilot name saved.');
});
function changeSetting(e: Event) {
  const control = e.target;
  if (!(
    control instanceof HTMLInputElement || control instanceof HTMLSelectElement
  ))
    return;
  const id = control.dataset.setting;
  switch (id) {
    case 'music':
    case 'sfx':
      prefs()[id] = Number(control.value) / 100;
      screen.querySelector(`#${id}-value`)!.textContent = control.value + '%';
      break;
    case 'muted':
    case 'reduced':
      if (control instanceof HTMLInputElement) prefs()[id] = control.checked;
      break;
    case 'quality':
      prefs().quality = control.value === 'low' ? 'low' : 'high';
      break;
    case 'controls':
      prefs().controls = control.value === 'always' ? 'always' : 'auto';
      break;
    case 'keys':
      prefs().keys = control.value as Preferences['keys'];
      input.clear();
      break;
    default:
      return;
  }
  updatePreferences();
  if (e.type === 'change') persist();
}
screen.addEventListener('input', changeSetting);
screen.addEventListener('change', (e) => {
  changeSetting(e);
  const target = e.target;
  if (!(target instanceof HTMLInputElement) || target.id !== 'save-file')
    return;
  const file = target.files?.[0];
  target.value = '';
  if (!file) return;
  if (file.size > 32000) {
    announce('This save file is too large.');
    return;
  }
  void file
    .text()
    .then((raw) => {
      if (page !== 'settings') return;
      pendingImport = raw;
      modal(
        'import',
        'Restore a save?',
        '<p>Importing this file replaces the progress currently stored in this browser.</p>',
        button('Cancel', 'close') +
          button('Restore save', 'confirm-import', 'primary'),
      );
    })
    .catch(() => announce('The file could not be opened.'));
});

updatePreferences();
drawMenu(false);
if (store.message) announce(store.message);
if (!document.hidden) loop.start();
