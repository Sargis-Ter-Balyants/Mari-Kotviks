import { LEVELS, levelAt } from './levels.ts';

export type Slot = 'suit' | 'helmet' | 'accessory';
export interface Cosmetic {
  id: string;
  slot: Slot;
  name: string;
  detail: string;
  price: number;
  color: string;
  accent: string;
}
export const CATALOG: Cosmetic[] = [
  {
    id: 'lunar',
    slot: 'suit',
    name: 'Lunar Explorer',
    detail: 'The original flight suit.',
    price: 0,
    color: '#ffe6bb',
    accent: '#7651af',
  },
  {
    id: 'tide',
    slot: 'suit',
    name: 'Tidal Scout',
    detail: 'Mint fabric with deep-sea boots.',
    price: 18,
    color: '#6be4cf',
    accent: '#226783',
  },
  {
    id: 'nova',
    slot: 'suit',
    name: 'Nova Pilot',
    detail: 'A sunset-pink flight suit.',
    price: 28,
    color: '#ffa5c2',
    accent: '#952d74',
  },
  {
    id: 'clear',
    slot: 'helmet',
    name: 'Bubble Visor',
    detail: 'Clear glass for a view of the stars.',
    price: 0,
    color: '#e6d6ff',
    accent: '#915dba',
  },
  {
    id: 'aurora',
    slot: 'helmet',
    name: 'Aurora Visor',
    detail: 'A glimmer of green around the glass.',
    price: 22,
    color: '#89f5dc',
    accent: '#277e94',
  },
  {
    id: 'eclipse',
    slot: 'helmet',
    name: 'Eclipse Visor',
    detail: 'A warm amber tint and brass rim.',
    price: 34,
    color: '#ffc57d',
    accent: '#8a492d',
  },
  {
    id: 'ember',
    slot: 'accessory',
    name: 'Ember Scarf',
    detail: 'Mari’s trusty orange scarf.',
    price: 0,
    color: '#fba047',
    accent: '#ba4928',
  },
  {
    id: 'comet',
    slot: 'accessory',
    name: 'Comet Ribbon',
    detail: 'A silvery-blue ribbon with a star pin.',
    price: 16,
    color: '#91cbff',
    accent: '#5275d2',
  },
  {
    id: 'petal',
    slot: 'accessory',
    name: 'Moon Petal',
    detail: 'A pink scarf from the lunar gardens.',
    price: 26,
    color: '#ffa0e9',
    accent: '#b05cb7',
  },
];
export const SLOTS: Slot[] = ['suit', 'helmet', 'accessory'];
export const BASE_KIT: Record<Slot, string> = {
  suit: 'lunar',
  helmet: 'clear',
  accessory: 'ember',
};
export const itemById = (id: string) => CATALOG.find((item) => item.id === id);
export const RANK_XP = 100;
export interface Completion {
  cleared: boolean;
  stars: number;
  coins: number[];
}
export interface Expedition {
  level: number;
  checkpoint: string;
  health: number;
  coins: number[];
  stars: number[];
}
export interface Preferences {
  music: number;
  sfx: number;
  muted: boolean;
  reduced: boolean;
  quality: 'high' | 'low';
  controls: 'auto' | 'always';
  keys: 'both' | 'arrows' | 'letters';
}
export interface Profile {
  version: 1;
  name: string;
  coins: number;
  xp: number;
  levels: Record<string, Completion>;
  owned: string[];
  equipped: Record<Slot, string>;
  achievements: string[];
  preferences: Preferences;
  expedition: Expedition | null;
}
export const ACHIEVEMENTS = [
  {
    id: 'launch',
    name: 'First Flight',
    description: 'Complete Space Station.',
  },
  {
    id: 'constellation',
    name: 'Constellation',
    description: 'Complete a world with all three stars.',
  },
  {
    id: 'stylist',
    name: 'New Threads',
    description: 'Buy your first cosmetic.',
  },
  {
    id: 'home',
    name: 'Starlight Home',
    description: 'Complete Cosmic Forest.',
  },
  {
    id: 'atlas',
    name: 'Star Cartographer',
    description: 'Collect every trail star in the first four worlds.',
  },
  {
    id: 'sunrise',
    name: 'Sunrise Pilot',
    description: 'Complete Solar Ruins.',
  },
  {
    id: 'outer-atlas',
    name: 'Outer Star Cartographer',
    description: 'Collect every trail star on the expanded Star Map.',
  },
];
export const freshProfile = (): Profile => ({
  version: 1,
  name: 'Explorer',
  coins: 0,
  xp: 0,
  levels: {},
  owned: Object.values(BASE_KIT),
  equipped: { ...BASE_KIT },
  achievements: [],
  expedition: null,
  preferences: {
    music: 0.55,
    sfx: 0.72,
    muted: false,
    reduced: false,
    quality: 'high',
    controls: 'auto',
    keys: 'both',
  },
});
export const rank = (xp: number) => 1 + Math.floor(xp / RANK_XP);
export const unlocked = (state: Profile, index: number) =>
  Number.isInteger(index) &&
  index >= 0 &&
  index < LEVELS.length &&
  (index === 0 || !!state.levels[levelAt(index - 1).id]?.cleared);
export function nextLevel(state: Profile) {
  const next = LEVELS.findIndex((level) => !state.levels[level.id]?.cleared);
  return next < 0 ? LEVELS.length - 1 : next;
}
export function checkAchievements(state: Profile) {
  const earned = [
    state.levels.station?.cleared,
    Object.values(state.levels).some((level) => level.stars === 3),
    state.owned.length > SLOTS.length,
    state.levels.forest?.cleared,
    LEVELS.slice(0, 4).every((level) => state.levels[level.id]?.stars === 3),
    state.levels.solar?.cleared,
    LEVELS.every((level) => state.levels[level.id]?.stars === 3),
  ];
  ACHIEVEMENTS.forEach(({ id }, index) => {
    if (earned[index] && !state.achievements.includes(id))
      state.achievements.push(id);
  });
}

export function validIds(values: unknown, limit: number) {
  if (!Array.isArray(values)) return [];
  return [
    ...new Set(
      values.filter(
        (value): value is number =>
          Number.isInteger(value) && value >= 0 && value < limit,
      ),
    ),
  ].sort((a, b) => a - b);
}

export function complete(
  state: Profile,
  index: number,
  coins: number[],
  stars: number[],
) {
  if (!unlocked(state, index)) return null;
  const level = levelAt(index);
  const previous = state.levels[level.id] ?? {
    cleared: false,
    stars: 0,
    coins: [],
  };
  const allCoins = validIds([...previous.coins, ...coins], level.coins.length);
  const earnedStars = validIds(stars, level.stars.length).length;
  const bestStars = Math.max(previous.stars, earnedStars);
  const newCoins = allCoins.length - previous.coins.length;
  const improved = bestStars - previous.stars;
  const reward =
    newCoins * 2 + improved * 2 + (previous.cleared ? 0 : level.reward);
  const xp = newCoins + improved * 10 + (previous.cleared ? 0 : level.xp);
  state.levels[level.id] = { cleared: true, stars: bestStars, coins: allCoins };
  state.coins += reward;
  state.xp += xp;
  if (state.expedition?.level === index) state.expedition = null;
  checkAchievements(state);
  return { reward, xp, earnedStars, bestStars, newCoins };
}

export function purchase(state: Profile, id: string) {
  const item = itemById(id);
  if (!item) return 'invalid';
  if (state.owned.includes(id)) return 'owned';
  if (state.coins < item.price) return 'balance';
  state.coins -= item.price;
  state.owned.push(id);
  checkAchievements(state);
  return 'bought';
}
export function equip(state: Profile, id: string) {
  const item = itemById(id);
  if (!item || !state.owned.includes(id)) return false;
  state.equipped[item.slot] = item.id;
  return true;
}
