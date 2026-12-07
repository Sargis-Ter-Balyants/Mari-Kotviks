import type { Checkpoint, Level, Point, Rect } from './levels.ts';
import {
  bodyAt,
  overlap,
  stepBody,
  type Controls,
  type Surface,
} from './physics.ts';
import type { Expedition } from './progression.ts';

export type Event =
  | { kind: 'jump' | 'hurt' | 'land'; at: Point }
  | { kind: 'coin' | 'star'; at: Point; index: number }
  | { kind: 'checkpoint'; at: Point; id: string }
  | { kind: 'win' | 'lose'; at: Point };

export function liftAt(lift: Level['lifts'][number], time: number) {
  const phase = (1 - Math.cos((time / lift.period) * Math.PI * 2)) / 2;
  return { ...lift, x: lift.x + lift.dx * phase, y: lift.y + lift.dy * phase };
}

export class Run {
  readonly coins = new Set<number>();
  readonly stars = new Set<number>();
  readonly lifts: Surface[];
  readonly hazards: Level['hazards'];
  player;
  time = 0;
  health = 3;
  status: 'playing' | 'won' | 'lost' = 'playing';
  checkpoint: Checkpoint | undefined;
  immunity = 0;

  readonly level: Level;

  constructor(level: Level, saved?: Expedition | null) {
    this.level = level;
    this.checkpoint = level.checkpoints.find(
      ({ id }) => id === saved?.checkpoint,
    );
    const spawn = this.checkpoint ?? level.start;
    this.player = bodyAt(spawn.x, spawn.y);
    this.lifts = level.lifts.map(({ x, y, w, h }) => ({
      x,
      y,
      w,
      h,
      dx: 0,
      dy: 0,
    }));
    this.hazards = level.hazards.map((hazard) => ({ ...hazard }));
    if (this.checkpoint && saved) {
      this.health = saved.health;
      saved.coins.forEach((id) => this.coins.add(id));
      saved.stars.forEach((id) => this.stars.add(id));
    }
  }

  snapshot(level: number): Expedition | null {
    if (!this.checkpoint) return null;
    return {
      level,
      checkpoint: this.checkpoint.id,
      health: this.health,
      coins: [...this.coins],
      stars: [...this.stars],
    };
  }

  update(controls: Controls, dt: number): Event[] {
    if (this.status !== 'playing') return [];
    this.time += dt;
    this.immunity = Math.max(0, this.immunity - dt);
    this.level.lifts.forEach((lift, index) => {
      const surface = this.lifts[index];
      const next = liftAt(lift, this.time);
      surface.dx = next.x - surface.x;
      surface.dy = next.y - surface.y;
      surface.x = next.x;
      surface.y = next.y;
    });
    this.level.hazards.forEach((hazard, index) => {
      if (hazard.kind === 'drone') {
        this.hazards[index].x =
          hazard.x +
          (Math.sin(this.time * 2.45 + index) * (hazard.travel ?? 0)) / 2;
        this.hazards[index].y = hazard.y + Math.sin(this.time * 4 + index) * 6;
      }
    });
    const grounded = this.player.grounded;
    const previousVy = this.player.vy;
    stepBody(
      this.player,
      controls,
      this.level.platforms,
      this.lifts,
      this.level.width,
      dt,
      this.level.movement,
    );
    const { x, y, w, h } = this.player;
    const at = { x: x + w / 2, y: y + h };
    const events: Event[] = [];
    if (previousVy >= -280 && this.player.vy < -280)
      events.push({ kind: 'jump', at });
    if (!grounded && this.player.grounded && previousVy > 175)
      events.push({ kind: 'land', at });
    if (
      y > 578 ||
      (this.immunity === 0 &&
        this.hazards.some((hazard) => overlap(this.player, hazard)))
    ) {
      this.health--;
      if (this.health === 0) {
        this.status = 'lost';
        events.push({ kind: 'lose', at });
      } else {
        const spawn = this.checkpoint ?? this.level.start;
        this.player = bodyAt(spawn.x, spawn.y);
        this.immunity = 1.2;
        events.push({ kind: 'hurt', at });
      }
      return events;
    }
    const near = (point: Point, size: number) =>
      overlap(this.player, {
        x: point.x - size,
        y: point.y - size,
        w: size * 2,
        h: size * 2,
      });
    const collect = (
      kind: 'coin' | 'star',
      points: Point[],
      taken: Set<number>,
      size: number,
    ) => {
      points.forEach((point, index) => {
        if (!taken.has(index) && near(point, size)) {
          taken.add(index);
          events.push({ kind, at: point, index });
        }
      });
    };
    collect('coin', this.level.coins, this.coins, 11);
    collect('star', this.level.stars, this.stars, 16);
    const current = this.checkpoint
      ? this.level.checkpoints.indexOf(this.checkpoint)
      : -1;
    const checkpoint = this.level.checkpoints.find(
      (point, index) =>
        index > current && near({ x: point.x, y: point.y - 20 }, 27),
    );
    if (checkpoint) {
      this.health = 3;
      this.checkpoint = checkpoint;
      events.push({ kind: 'checkpoint', at: checkpoint, id: checkpoint.id });
    }
    const portal: Rect = {
      x: this.level.exit.x - 27,
      y: this.level.exit.y - 96,
      w: 54,
      h: 96,
    };
    if (overlap(this.player, portal)) {
      this.status = 'won';
      events.push({ kind: 'win', at });
    }
    return events;
  }
}
