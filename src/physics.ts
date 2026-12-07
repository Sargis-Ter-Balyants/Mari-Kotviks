import type { Level, Rect } from './levels.ts';

export const STEP = 1 / 60;
export const WIDTH = 31;
export const HEIGHT = 47;
export const COYOTE = 0.115;
export const BUFFER = 0.135;
const SPEED = 318;
const GRAVITY = 1550;
const JUMP = 625;

export interface Controls {
  direction: number;
  jump: boolean;
  pressed: boolean;
}
export interface Body extends Rect {
  vx: number;
  vy: number;
  grounded: boolean;
  coyote: number;
  buffer: number;
  lift: number;
  facing: number;
}
export interface Surface extends Rect {
  dx: number;
  dy: number;
}
export const overlap = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const approach = (from: number, to: number, amount: number) =>
  from < to ? Math.min(from + amount, to) : Math.max(from - amount, to);
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

export function bodyAt(x: number, y: number): Body {
  return {
    x: x - WIDTH / 2,
    y: y - HEIGHT,
    w: WIDTH,
    h: HEIGHT,
    vx: 0,
    vy: 0,
    grounded: false,
    coyote: 0,
    buffer: 0,
    lift: -1,
    facing: 1,
  };
}

export function stepBody(
  body: Body,
  controls: Controls,
  solids: Rect[],
  lifts: Surface[],
  worldWidth: number,
  dt: number,
  movement?: Level['movement'],
) {
  const rider = lifts[body.lift];
  const wasGrounded = body.grounded;
  if (rider) {
    body.x += rider.dx;
    body.y += rider.dy;
  }
  if (controls.direction) body.facing = Math.sign(controls.direction);
  body.buffer = controls.pressed ? BUFFER : Math.max(0, body.buffer - dt);
  body.coyote = wasGrounded ? COYOTE : Math.max(0, body.coyote - dt);
  body.vx = approach(
    body.vx,
    controls.direction * SPEED,
    (wasGrounded ? (movement?.groundAcceleration ?? 2500) : 1760) * dt,
  );
  if (body.buffer > 0 && body.coyote > 0) {
    body.vy = -(movement?.jumpSpeed ?? JUMP);
    body.buffer = 0;
    body.coyote = 0;
    body.grounded = false;
  }
  if (!controls.jump && body.vy < -280) body.vy = -280;
  body.vy = Math.min(950, body.vy + (movement?.gravity ?? GRAVITY) * dt);
  const beforeX = body.x;
  body.x = clamp(body.x + body.vx * dt, 0, worldWidth - body.w);
  for (const solid of solids) {
    if (!overlap(body, solid)) continue;
    if (beforeX + body.w <= solid.x + 0.01) body.x = solid.x - body.w;
    else if (beforeX >= solid.x + solid.w - 0.01) body.x = solid.x + solid.w;
    else continue;
    body.vx = 0;
  }
  const beforeTop = body.y;
  const beforeFoot = body.y + body.h;
  body.y += body.vy * dt;
  body.grounded = false;
  body.lift = -1;
  if (body.vy >= 0) {
    let top = Infinity;
    let lift = -1;
    const landsOn = (rect: Rect, previousTop: number) =>
      body.x + body.w > rect.x &&
      body.x < rect.x + rect.w &&
      beforeFoot <= Math.max(previousTop, rect.y) + 0.05 &&
      body.y + body.h >= rect.y &&
      rect.y < top;
    for (const solid of solids) {
      if (landsOn(solid, solid.y)) {
        top = solid.y;
        lift = -1;
      }
    }
    lifts.forEach((rect, i) => {
      if (landsOn(rect, rect.y - rect.dy)) {
        top = rect.y;
        lift = i;
      }
    });
    if (top !== Infinity) {
      body.y = top - body.h;
      body.vy = 0;
      body.grounded = true;
      body.lift = lift;
    }
  } else {
    for (const solid of solids) {
      if (solid.y + solid.h <= beforeTop + 0.05 && overlap(body, solid)) {
        body.y = solid.y + solid.h;
        body.vy = 0;
      }
    }
  }
}
