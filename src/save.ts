import { LEVELS, levelAt } from './levels.ts';
import {
  BASE_KIT,
  equip,
  freshProfile,
  itemById,
  SLOTS,
  unlocked,
  validIds,
  checkAchievements,
  type Profile,
} from './progression.ts';

export const SAVE_KEY = 'mari-kotvik.profile';
const MAX_SAVE = 32000;
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const int = (value: unknown, max: number) =>
  typeof value === 'number' && Number.isInteger(value)
    ? Math.min(max, Math.max(0, value))
    : 0;
const volume = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;
export const playerName = (value: string) =>
  [...value.trim().replace(/\s+/gu, ' ')].slice(0, 24).join('') || 'Explorer';

export function decode(raw: string): Profile {
  if (raw.length > MAX_SAVE) throw new Error('This save file is too large.');
  const value = object(JSON.parse(raw));
  if (
    value.version !== 1 ||
    typeof value.name !== 'string' ||
    typeof value.coins !== 'number' ||
    typeof value.xp !== 'number' ||
    !Array.isArray(value.owned)
  )
    throw new Error('This save format is unsupported.');
  const state = freshProfile();
  state.name = playerName(value.name);
  state.coins = int(value.coins, 10000);
  state.xp = int(value.xp, 10000);
  const levels = object(value.levels);
  for (const level of LEVELS) {
    const entry = object(levels[level.id]);
    if (entry.cleared !== true) break;
    state.levels[level.id] = {
      cleared: true,
      stars: int(entry.stars, 3),
      coins: validIds(entry.coins, level.coins.length),
    };
  }
  state.owned = [
    ...new Set([
      ...Object.values(BASE_KIT),
      ...value.owned.filter(
        (id): id is string => typeof id === 'string' && !!itemById(id),
      ),
    ]),
  ];
  const equipped = object(value.equipped);
  for (const slot of SLOTS) {
    const id = equipped[slot];
    if (typeof id === 'string' && itemById(id)?.slot === slot) equip(state, id);
  }
  const preferences = object(value.preferences);
  const defaults = state.preferences;
  state.preferences = {
    music: volume(preferences.music, defaults.music),
    sfx: volume(preferences.sfx, defaults.sfx),
    muted: preferences.muted === true,
    reduced: preferences.reduced === true,
    quality: preferences.quality === 'low' ? 'low' : 'high',
    controls: preferences.controls === 'always' ? 'always' : 'auto',
    keys:
      preferences.keys === 'arrows' || preferences.keys === 'letters'
        ? preferences.keys
        : 'both',
  };
  const active = object(value.expedition);
  if (typeof active.level === 'number' && unlocked(state, active.level)) {
    const level = levelAt(active.level);
    const checkpoint = level.checkpoints.find(
      ({ id }) => id === active.checkpoint,
    );
    if (checkpoint)
      state.expedition = {
        level: active.level,
        checkpoint: checkpoint.id,
        health: Math.max(1, int(active.health, 3)),
        coins: validIds(active.coins, level.coins.length),
        stars: validIds(active.stars, level.stars.length),
      };
  }
  checkAchievements(state);
  return state;
}

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export class SaveStore {
  state: Profile = freshProfile();
  message = '';
  private readonly storage?: SaveStorage;
  private lastSeen: string | null = null;
  constructor(storage?: SaveStorage) {
    this.storage = storage;
    try {
      if (!storage) throw new Error();
      this.lastSeen = storage.getItem(SAVE_KEY);
      if (this.lastSeen) this.state = decode(this.lastSeen);
    } catch {
      this.message =
        'The local save could not be read. You can start fresh or import a backup.';
    }
  }
  flush(replace = false) {
    try {
      if (!this.storage) throw new Error();
      if (!replace && this.storage.getItem(SAVE_KEY) !== this.lastSeen) {
        this.message =
          'Another tab changed this save. Export a backup before reloading.';
        return;
      }
      const snapshot = JSON.stringify(this.state);
      this.storage.setItem(SAVE_KEY, snapshot);
      this.lastSeen = snapshot;
      this.message = '';
    } catch {
      this.message =
        'Autosave is unavailable here. Export a backup in Settings.';
    }
  }
  import(raw: string) {
    const restored = decode(raw);
    this.state = restored;
    this.flush(true);
  }
  reset() {
    this.state = freshProfile();
    this.flush(true);
  }
}

export function browserStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
