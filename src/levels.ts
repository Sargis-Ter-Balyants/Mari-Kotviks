export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Point {
  x: number;
  y: number;
}
export interface Lift extends Rect {
  dx: number;
  dy: number;
  period: number;
}
export interface Checkpoint extends Point {
  id: string;
}
export interface Hazard extends Rect {
  kind: 'spikes' | 'drone';
  travel?: number;
}
export interface Level {
  id: string;
  title: string;
  description: string;
  art: string;
  color: string;
  stone: string;
  accent: string;
  width: number;
  start: Point;
  exit: Point;
  platforms: Rect[];
  lifts: Lift[];
  hazards: Hazard[];
  coins: Point[];
  stars: Point[];
  checkpoints: Checkpoint[];
  signs: (Point & { text: string })[];
  reward: number;
  xp: number;
}

const floor = (x: number, w: number, y = 480): Rect => ({
  x,
  y,
  w,
  h: 600 - y,
});
const ledge = (x: number, y: number, w: number): Rect => ({ x, y, w, h: 22 });
const spike = (x: number, y: number, w: number): Hazard => ({
  x,
  y: y - 23,
  w,
  h: 23,
  kind: 'spikes',
});
const drone = (x: number, y: number, travel: number): Hazard => ({
  x,
  y,
  w: 35,
  h: 24,
  kind: 'drone',
  travel,
});
const row = (x: number, y: number, count: number): Point[] =>
  Array.from({ length: count }, (_, i) => ({ x: x + i * 29, y }));
const point = (x: number, y: number): Point => ({ x, y });
export const LEVELS: Level[] = [
  {
    id: 'station',
    title: 'Space Station',
    description:
      'Learn the ropes, test your jet boots, and reach the launch bay.',
    art: 'station',
    color: '#b58dff',
    stone: '#282542',
    accent: '#8decf1',
    width: 2450,
    start: point(105, 480),
    exit: point(2315, 480),
    reward: 12,
    xp: 40,
    platforms: [
      floor(0, 570),
      floor(645, 485),
      floor(1240, 470),
      floor(1840, 610),
      ledge(232, 386, 140),
      ledge(924, 386, 120),
      ledge(1450, 382, 132),
      ledge(1975, 390, 155),
    ],
    lifts: [],
    hazards: [spike(1600, 480, 46)],
    coins: [
      ...row(225, 450, 5),
      ...row(656, 450, 5),
      ...row(936, 355, 4),
      ...row(1290, 450, 4),
      ...row(1990, 359, 5),
    ],
    stars: [point(310, 345), point(993, 344), point(2068, 346)],
    checkpoints: [
      { id: 'airlock', ...point(782, 480) },
      { id: 'launch-bay', ...point(1927, 480) },
    ],
    signs: [
      { ...point(94, 375), text: 'Move · A / D or ◀ ▶' },
      { ...point(468, 380), text: 'Hold jump to go higher' },
      { ...point(789, 365), text: 'Touch beacons to save' },
      { ...point(1350, 302), text: 'Spikes cost a heart' },
      { ...point(2250, 352), text: 'Step into the portal' },
    ],
  },
  {
    id: 'meadows',
    title: 'Moonlight Meadows',
    description: 'Follow firefly trails across soft hills and nectar thorns.',
    art: 'meadows',
    color: '#f4a3f1',
    stone: '#35244f',
    accent: '#fea9df',
    width: 3035,
    start: point(90, 480),
    exit: point(2910, 480),
    reward: 16,
    xp: 55,
    platforms: [
      floor(0, 405),
      floor(508, 345, 454),
      floor(970, 430),
      floor(1542, 450, 440),
      floor(2100, 406),
      floor(2655, 380),
      ledge(222, 392, 121),
      ledge(645, 364, 125),
      ledge(1168, 384, 137),
      ledge(1717, 345, 122),
      ledge(2280, 380, 138),
      ledge(2744, 386, 116),
    ],
    lifts: [],
    hazards: [
      spike(736, 454, 53),
      spike(1252, 480, 58),
      spike(1835, 440, 67),
      spike(2349, 480, 53),
    ],
    coins: [
      ...row(175, 447, 5),
      ...row(525, 422, 4),
      ...row(649, 333, 4),
      ...row(1005, 448, 5),
      ...row(1584, 404, 5),
      ...row(2290, 348, 4),
      ...row(2720, 445, 5),
    ],
    stars: [point(286, 350), point(1777, 303), point(2800, 344)],
    checkpoints: [
      { id: 'grove', ...point(1050, 480) },
      { id: 'ridge', ...point(2180, 480) },
    ],
    signs: [
      { ...point(218, 316), text: 'Three trail stars hide in every world' },
    ],
  },
  {
    id: 'caverns',
    title: 'Crystal Caverns',
    description:
      'Ride drifting crystal slabs over chasms and dodge roaming sentries.',
    art: 'caverns',
    color: '#a391ff',
    stone: '#312451',
    accent: '#a29dff',
    width: 3405,
    start: point(84, 480),
    exit: point(3290, 456),
    reward: 20,
    xp: 75,
    platforms: [
      floor(0, 392),
      floor(520, 296, 444),
      floor(1066, 365, 480),
      floor(1555, 347, 420),
      floor(2131, 416, 464),
      floor(2700, 325, 416),
      floor(3136, 269, 456),
      ledge(217, 382, 105),
      ledge(630, 351, 124),
      ledge(1225, 385, 103),
      ledge(1710, 326, 112),
      ledge(2270, 363, 121),
      ledge(2830, 326, 110),
    ],
    lifts: [
      { ...ledge(850, 428, 114), dx: 80, dy: -28, period: 2.7 },
      { ...ledge(1932, 403, 108), dx: 63, dy: 35, period: 2.9 },
    ],
    hazards: [
      spike(697, 444, 63),
      drone(1158, 413, 95),
      spike(1771, 420, 61),
      drone(2350, 391, 70),
      spike(2908, 416, 58),
    ],
    coins: [
      ...row(170, 448, 6),
      ...row(545, 412, 4),
      ...row(652, 321, 4),
      ...row(1080, 447, 4),
      ...row(1578, 385, 4),
      ...row(2150, 431, 4),
      ...row(2720, 384, 5),
      ...row(3153, 423, 4),
    ],
    stars: [point(276, 339), point(1777, 283), point(2885, 282)],
    checkpoints: [
      { id: 'geode', ...point(1121, 480) },
      { id: 'shelf', ...point(2190, 464) },
    ],
    signs: [
      { ...point(613, 280), text: 'Time your jump onto the drifting slab' },
    ],
  },
  {
    id: 'forest',
    title: 'Cosmic Forest',
    description:
      'Cross a canopy of wandering mushrooms to bring the starlight home.',
    art: 'forest',
    color: '#79ead5',
    stone: '#173748',
    accent: '#78f5d5',
    width: 3860,
    start: point(82, 480),
    exit: point(3710, 480),
    reward: 24,
    xp: 95,
    platforms: [
      floor(0, 412),
      floor(548, 293, 431),
      floor(991, 329, 480),
      floor(1462, 290, 414),
      floor(1990, 390, 453),
      floor(2525, 366, 405),
      floor(3130, 245, 454),
      floor(3522, 338),
      ledge(245, 384, 104),
      ledge(624, 338, 103),
      ledge(1082, 381, 105),
      ledge(1608, 320, 106),
      ledge(2180, 359, 107),
      ledge(2671, 313, 107),
      ledge(3232, 359, 101),
      ledge(3620, 384, 112),
    ],
    lifts: [
      { ...ledge(1790, 419, 107), dx: 60, dy: -43, period: 2.8 },
      { ...ledge(2921, 419, 108), dx: 58, dy: 27, period: 2.35 },
    ],
    hazards: [
      spike(721, 431, 59),
      drone(1115, 428, 105),
      spike(1600, 414, 61),
      drone(2200, 387, 91),
      spike(2740, 405, 75),
      drone(3190, 395, 68),
      spike(3537, 480, 36),
    ],
    coins: [
      ...row(190, 447, 5),
      ...row(570, 400, 5),
      ...row(1030, 446, 5),
      ...row(1487, 382, 4),
      ...row(2010, 420, 5),
      ...row(2539, 374, 5),
      ...row(3148, 422, 5),
      ...row(3623, 352, 4),
    ],
    stars: [point(678, 294), point(2233, 314), point(3674, 341)],
    checkpoints: [
      { id: 'lantern', ...point(1040, 480) },
      { id: 'canopy', ...point(2041, 453) },
      { id: 'glade', ...point(3160, 454) },
    ],
    signs: [{ ...point(229, 300), text: 'Watch where the sentries turn' }],
  },
];

export function levelAt(index: number): Level {
  const level = LEVELS[index];
  if (!level) throw new RangeError('Unknown destination');
  return level;
}
