import { BASE_KIT, itemById, type Slot } from './progression.ts';

type Canvas = CanvasRenderingContext2D;

export const artUrl = (name: string) =>
  import.meta.env.BASE_URL + 'art/' + name;
export function sparkle(
  ctx: Canvas,
  x: number,
  y: number,
  outer: number,
  inner: number,
  color: string,
  points = 4,
  rotation = 0,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 ? inner : outer;
    const angle = (i * Math.PI) / points - Math.PI / 2 + rotation;
    const px = x + Math.cos(angle) * radius,
      py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function ellipse(
  ctx: Canvas,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  rotation = 0,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

const paths = {
  tail: new Path2D(
    'M-10 -15 Q-26 -19 -31 -35 Q-36 -40 -39 -34 Q-40 -13 -17 -7Z',
  ),
  cover: new Path2D('M-37 -35 Q-39 -29 -35 -23 L-28 -27 Q-32 -30 -32 -36Z'),
  body: new Path2D(
    'M-16 -35 Q-23 -28 -18 -12 Q-13 -4 -2 -7 Q13 -6 15 -18 L13 -33Z',
  ),
  scarf: new Path2D(
    'M-15 -33 Q0 -24 16 -34 L17 -28 Q3 -20 -14 -26 Q-21 -17 -29 -18 L-27 -24 L-32 -26 Q-23 -27 -17 -34Z',
  ),
  head: new Path2D(
    'M-17 -49 L-20 -67 Q-21 -71 -16 -69 L-7 -61 Q1 -64 10 -61 L21 -69 Q25 -70 24 -64 L21 -49 Q24 -39 16 -35 Q2 -29 -11 -35 Q-21 -39 -17 -49Z',
  ),
  patch: new Path2D(
    'M-17 -48 L-20 -67 Q-21 -71 -16 -69 L-7 -61 Q-1 -63 6 -62 Q3 -54 -4 -53 L-8 -45 Q-13 -42 -17 -45Z',
  ),
  patch2: new Path2D(
    'M16 -60 L22 -68 Q24 -69 24 -65 L21 -49 Q21 -45 17 -44 Q14 -49 12 -54Z',
  ),
};

export function drawMari(
  ctx: Canvas,
  x: number,
  y: number,
  scale: number,
  kit: Record<Slot, string>,
  pose = {
    time: 0,
    speed: 0,
    air: false,
    facing: 1,
    reduced: false,
  },
) {
  const suit = itemById(kit.suit) ?? itemById(BASE_KIT.suit)!;
  const helmet = itemById(kit.helmet) ?? itemById(BASE_KIT.helmet)!;
  const accessory = itemById(kit.accessory) ?? itemById(BASE_KIT.accessory)!;
  const activity = pose.reduced ? 0 : Math.min(1, Math.abs(pose.speed) / 235);
  const step = pose.air ? 4 : Math.sin(pose.time * 19) * 5 * activity;
  const bob = pose.air
    ? -2
    : pose.reduced
      ? 0
      : -Math.abs(step) * 0.45 + Math.sin(pose.time * 3.2) * 0.7;
  ctx.save();
  ctx.translate(x, y + bob * scale);
  ctx.scale(scale * pose.facing, scale);
  ctx.lineWidth = 2.3;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#282044';
  ctx.fillStyle = '#ec9c67';
  ctx.fill(paths.tail);
  ctx.stroke(paths.tail);
  ctx.fillStyle = '#fff1c8';
  ctx.fill(paths.cover);
  ellipse(ctx, -11 + step, -5, 7, 5, suit.accent);
  ellipse(ctx, 8 - step, -5, 8, 5, suit.accent);
  ellipse(ctx, -10 + step, -7, 5, 1.7, helmet.color);
  ellipse(ctx, 8 - step, -7, 5, 1.7, helmet.color);
  ctx.fillStyle = suit.color;
  ctx.fill(paths.body);
  ctx.stroke(paths.body);
  ellipse(ctx, -15 - step * 0.5, -19, 5.2, 8, suit.accent, -0.3);
  ellipse(ctx, 15 + step * 0.45, -19, 5, 7, suit.color, 0.35);
  ctx.fillStyle = suit.accent;
  ctx.beginPath();
  ctx.roundRect(-4, -23, 14, 12, 3);
  ctx.fill();
  sparkle(ctx, 3, -17, 4, 1.9, '#fff0ad');
  ctx.fillStyle = accessory.color;
  ctx.fill(paths.scarf);
  ctx.stroke(paths.scarf);
  ctx.save();
  ctx.translate(0, -1);
  ellipse(ctx, 1, -52, 30, 26, '#23163f');
  ellipse(ctx, 1, -52, 27, 23, helmet.color);
  ellipse(ctx, 1, -53, 23.5, 20.5, helmet.accent);
  ctx.fillStyle = '#ffebc4';
  ctx.fill(paths.head);
  ctx.stroke(paths.head);
  ctx.fillStyle = '#e48b50';
  ctx.fill(paths.patch);
  ctx.fillStyle = '#a85646';
  ctx.fill(paths.patch2);
  ellipse(ctx, -15, -62, 2.2, 5, '#eea29d', -0.45);
  ellipse(ctx, 20, -62, 2.1, 5, '#eea29d', 0.42);
  const blink = !pose.reduced && pose.time % 5.3 > 5.12;
  ellipse(ctx, -6, -47, 2.6, blink ? 0.55 : 3.5, '#37213c', -0.1);
  ellipse(ctx, 13, -47, 2.6, blink ? 0.55 : 3.5, '#37213c', 0.1);
  if (!blink) {
    ellipse(ctx, -5.4, -48.2, 0.83, 1, '#fff5e0');
    ellipse(ctx, 13.6, -48.2, 0.83, 1, '#fff5e0');
  }
  ellipse(ctx, 4, -43, 2.3, 1.4, '#ba566d');
  ellipse(ctx, -11, -41, 3.3, 1.4, '#f2b0a2');
  ellipse(ctx, 18, -41, 3, 1.4, '#f2b0a2');
  ctx.beginPath();
  ctx.moveTo(1, -40);
  ctx.quadraticCurveTo(4, -37, 7, -40);
  ctx.strokeStyle = '#68415a';
  ctx.lineWidth = 1;
  ctx.stroke();
  ellipse(ctx, -18, -65, 6, 2, '#ffffffa0', -0.58);
  ellipse(ctx, 19, -39, 4, 1.5, '#ffffff55', -0.55);
  ellipse(ctx, -26, -49, 4, 6, '#66d4d5', -0.12);
  ctx.restore();
  ctx.restore();
}

export function preview(
  canvas: HTMLCanvasElement,
  kit: Record<Slot, string>,
  small = false,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const x = canvas.width / 2,
    y = canvas.height * 0.85;
  if (!small) {
    ellipse(ctx, x, y + 3, canvas.width * 0.32, 11, '#d8bcff23');
    sparkle(ctx, x * 0.36, y * 0.41, 8, 2, '#e1b9ff');
    sparkle(ctx, x * 1.73, y * 0.51, 5, 1.8, '#ffe3aa');
  }
  drawMari(ctx, x + 3, y, canvas.height / (small ? 95 : 102), kit, {
    time: 0,
    speed: 0,
    air: false,
    facing: 1,
    reduced: true,
  });
}
