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
  movement?: {
    groundAcceleration?: number;
    gravity?: number;
    jumpSpeed?: number;
  };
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
      'Cross a canopy of wandering mushrooms and find the route beyond the forest.',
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
  {
    id: 'frozen',
    title: 'Frozen Planet',
    description:
      'Slide across glacial shelves and jump the crevasses beneath an icy aurora.',
    art: 'frozen',
    color: '#9fe6fa',
    stone: '#25466a',
    accent: '#d7faff',
    movement: { groundAcceleration: 740 },
    width: 3640,
    reward: 28,
    xp: 105,
    start: point(90, 480),
    exit: point(3520, 456),
    platforms: [
      floor(0, 470),
      floor(584, 345, 456),
      floor(1060, 400, 480),
      floor(1600, 350, 442),
      floor(2100, 420, 480),
      floor(2680, 354, 424),
      floor(3160, 480, 456),
      ledge(256, 386, 130),
      ledge(731, 360, 101),
      ledge(1230, 389, 122),
      ledge(1720, 344, 110),
      ledge(2265, 385, 114),
      ledge(2800, 329, 105),
      ledge(3367, 364, 110),
    ],
    lifts: [{ ...ledge(2546, 451, 93), dx: 44, dy: -22, period: 2.8 }],
    hazards: [
      spike(766, 456, 51),
      spike(1358, 480, 61),
      drone(1812, 384, 70),
      spike(2342, 480, 56),
      spike(2930, 424, 58),
      drone(3270, 396, 87),
    ],
    coins: [
      ...row(190, 448, 5),
      ...row(602, 426, 5),
      ...row(1100, 450, 5),
      ...row(1618, 410, 5),
      ...row(2122, 447, 5),
      ...row(2715, 393, 5),
      ...row(3368, 332, 4),
    ],
    stars: [point(318, 344), point(1778, 302), point(3421, 321)],
    checkpoints: [
      { id: 'ice-cove', ...point(1104, 480) },
      { id: 'ice-lake', ...point(2145, 480) },
      { id: 'ice-tower', ...point(3197, 456) },
    ],
    signs: [{ ...point(183, 300), text: 'Ice is slippery · brake early' }],
  },
  {
    id: 'asteroid',
    title: 'Asteroid Fields',
    description:
      'Use low gravity to float between drifting rocks and reach the relay.',
    art: 'asteroid',
    color: '#c9a6ff',
    stone: '#413059',
    accent: '#e6bafc',
    movement: { gravity: 850, jumpSpeed: 505 },
    width: 4150,
    reward: 33,
    xp: 120,
    start: point(86, 480),
    exit: point(4010, 462),
    platforms: [
      floor(0, 380),
      floor(584, 259, 420),
      floor(1120, 270, 478),
      floor(1620, 257, 365),
      floor(2100, 292, 439),
      floor(2670, 291, 465),
      floor(3185, 284, 384),
      floor(3752, 398, 462),
      ledge(223, 363, 102),
      ledge(654, 303, 128),
      ledge(1245, 363, 100),
      ledge(1744, 260, 90),
      ledge(2230, 327, 112),
      ledge(2810, 354, 112),
      ledge(3315, 276, 112),
      ledge(3850, 349, 102),
    ],
    lifts: [
      { ...ledge(910, 434, 105), dx: 72, dy: -63, period: 2.9 },
      { ...ledge(2465, 412, 103), dx: 64, dy: 49, period: 2.7 },
      { ...ledge(3577, 422, 92), dx: 68, dy: -39, period: 2.8 },
    ],
    hazards: [
      drone(681, 357, 73),
      spike(1310, 478, 51),
      drone(1777, 299, 119),
      spike(2255, 439, 61),
      drone(2810, 403, 138),
      spike(3404, 384, 52),
      spike(3889, 462, 52),
    ],
    coins: [
      ...row(176, 444, 5),
      ...row(597, 390, 5),
      ...row(1140, 447, 5),
      ...row(1634, 332, 4),
      ...row(2120, 410, 5),
      ...row(2701, 435, 5),
      ...row(3214, 351, 5),
      ...row(3773, 428, 5),
    ],
    stars: [point(285, 323), point(1795, 217), point(3367, 233)],
    checkpoints: [
      { id: 'belt-marker', ...point(1162, 478) },
      { id: 'rock-relay', ...point(2150, 439) },
      { id: 'far-orbit', ...point(3227, 384) },
    ],
    signs: [
      { ...point(176, 285), text: 'Low gravity · hold jump to drift farther' },
    ],
  },
  {
    id: 'solar',
    title: 'Solar Ruins',
    description:
      'Ascend the sun temple, cross its moving masonry, and relight the last beacon.',
    art: 'solar',
    color: '#ffd18b',
    stone: '#53314d',
    accent: '#ffc58b',
    width: 4480,
    reward: 40,
    xp: 145,
    start: point(88, 480),
    exit: point(4320, 432),
    platforms: [
      floor(0, 402),
      floor(525, 311, 437),
      floor(1002, 343, 385),
      floor(1482, 304, 439),
      floor(2015, 346, 398),
      floor(2499, 333, 450),
      floor(3090, 293, 405),
      floor(3552, 270, 360),
      floor(4050, 430, 432),
      ledge(244, 381, 115),
      ledge(669, 342, 99),
      ledge(1153, 292, 93),
      ledge(1610, 341, 110),
      ledge(2180, 302, 103),
      ledge(2655, 353, 112),
      ledge(3240, 307, 101),
      ledge(3690, 266, 99),
      ledge(4188, 340, 101),
    ],
    lifts: [
      { ...ledge(1824, 427, 99), dx: 63, dy: -70, period: 2.5 },
      { ...ledge(2870, 427, 104), dx: 51, dy: -36, period: 2.45 },
      { ...ledge(3855, 382, 101), dx: 61, dy: 29, period: 2.8 },
    ],
    hazards: [
      spike(716, 437, 46),
      drone(1110, 337, 95),
      spike(1681, 439, 66),
      drone(2186, 341, 103),
      spike(2742, 450, 65),
      drone(3219, 348, 102),
      spike(3690, 360, 55),
      spike(4170, 432, 51),
    ],
    coins: [
      ...row(183, 449, 5),
      ...row(546, 405, 5),
      ...row(1038, 350, 5),
      ...row(1510, 408, 5),
      ...row(2038, 362, 5),
      ...row(2526, 418, 5),
      ...row(3120, 370, 5),
      ...row(3575, 329, 5),
      ...row(4090, 400, 5),
    ],
    stars: [point(1204, 252), point(2230, 261), point(3743, 224)],
    checkpoints: [
      { id: 'sun-court', ...point(1033, 385) },
      { id: 'sun-bridge', ...point(2050, 398) },
      { id: 'sun-vault', ...point(3133, 405) },
      { id: 'beacon-base', ...point(4075, 432) },
    ],
    signs: [
      { ...point(234, 303), text: 'Follow the beacon trail to the sun temple' },
    ],
  },
];

export function levelAt(index: number): Level {
  const level = LEVELS[index];
  if (!level) throw new RangeError('Unknown destination');
  return level;
}
