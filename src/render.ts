import { artUrl, drawMari, ellipse, sparkle } from './art.ts';
import type { Level, Point, Rect } from './levels.ts';
import { clamp } from './physics.ts';
import type { Profile } from './progression.ts';
import type { Event, Run } from './simulation.ts';

type Context = CanvasRenderingContext2D;
const WORLD_HEIGHT = 560;
const bgCache = new Map<string, Promise<HTMLImageElement | null>>();
export function loadScenery(level: Level) {
  const cached = bgCache.get(level.art);
  if (cached) return cached;
  const load = new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => {
      bgCache.delete(level.art);
      resolve(null);
    };
    image.src = artUrl(level.art + '.webp');
  });
  bgCache.set(level.art, load);
  return load;
}

function random(seed: number) {
  const a = Math.sin(seed * 947.13 + 13.71) * 42117.37;
  return a - Math.floor(a);
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}
interface Tile {
  surface: Rect;
  image: HTMLCanvasElement;
}
const visible = (rect: Rect, camera: number, width: number) =>
  rect.x + rect.w >= camera - 55 && rect.x < camera + width + 55;

function terrain(
  ctx: Context,
  rect: Rect,
  level: Level,
  seed: number,
  lift = false,
) {
  const { x, y, w, h } = rect;
  const machine = level.id === 'station';
  const ground = h > 50;
  const gradient = ctx.createLinearGradient(0, y, 0, y + h);
  gradient.addColorStop(0, level.stone);
  gradient.addColorStop(1, '#10132b');
  ctx.beginPath();
  ctx.moveTo(x, y + 7);
  ctx.quadraticCurveTo(x + 2, y, x + 10, y);
  ctx.lineTo(x + w - 10, y);
  ctx.quadraticCurveTo(x + w - 2, y, x + w, y + 8);
  ctx.lineTo(x + w, y + h - 8);
  ctx.lineTo(x + w - 12, y + h);
  ctx.lineTo(x + 13, y + h);
  ctx.lineTo(x, y + h - 8);
  ctx.closePath();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
  if (machine) {
    for (let i = 12; i < w; i += 46) {
      ctx.strokeStyle = '#b0a6d845';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + i, y + 11, 33, ground ? 26 : 5);
      if (ground) {
        ctx.fillStyle = '#8de8f05e';
        ctx.fillRect(x + i + 6, y + 18, 15, 2);
      }
    }
    if (ground) {
      ctx.fillStyle = '#16182c';
      ctx.fillRect(x, y + 42, w, 6);
      ctx.fillStyle = '#5d507c';
      ctx.fillRect(x, y + 50, w, 1);
    }
  } else {
    for (let i = 0; i < w; i += 17) {
      const v = random(seed + i);
      ctx.fillStyle = i % 3 === 0 ? level.color + '45' : '#0a0c2455';
      ctx.beginPath();
      ctx.moveTo(x + i - 3, y + 10 + v * 6);
      ctx.lineTo(x + i + 13, y + 7);
      ctx.lineTo(x + i + 6, y + 16 + v * (ground ? 20 : 5));
      ctx.fill();
      if (!ground) continue;
      ctx.strokeStyle = level.color + '26';
      ctx.beginPath();
      ctx.moveTo(x + i, y + 44 + v * 36);
      ctx.lineTo(x + i + 6, y + 39 + v * 36);
      ctx.lineTo(x + i + 17, y + 42 + v * 36);
      ctx.stroke();
    }
  }
  ctx.fillStyle = lift ? '#76f3e3' : level.color;
  ctx.fillRect(x, y, w, 3);
  ctx.fillStyle = level.color + '67';
  ctx.fillRect(x, y + 3, w, 5);
  ctx.restore();
  if (ground && !machine) {
    for (let i = 16; i < w - 10; i += 11) {
      const v = random(seed + i);
      if (v < 0.28) continue;
      ctx.strokeStyle = level.accent + (v > 0.8 ? 'a5' : '65');
      ctx.beginPath();
      ctx.moveTo(x + i, y + 2);
      ctx.quadraticCurveTo(
        x + i - 1,
        y - 5,
        x + i + (v - 0.5) * 10,
        y - v * 11,
      );
      ctx.stroke();
      if (v > 0.82) ellipse(ctx, x + i + 3, y - v * 11, 2.4, 2, level.color);
    }
  }
}
function bake(level: Level): Tile[] {
  return level.platforms.map((surface, index) => {
    const image = document.createElement('canvas');
    image.width = surface.w;
    image.height = surface.h + 16;
    const ctx = image.getContext('2d')!;
    terrain(ctx, { ...surface, x: 0, y: 16 }, level, index * 19);
    return { surface, image };
  });
}

export class Renderer {
  private readonly ctx: Context;
  private readonly tiles: Tile[];
  private readonly particles: Particle[] = [];
  private readonly observer: ResizeObserver;
  private scale = 1;
  private ratio = 1;
  private width = 960;
  private height = 560;
  private offset = 0;
  private camera = 0;
  private cameraReady = false;
  get hasEffects() {
    return this.particles.length > 0;
  }
  private get reduced() {
    return document.documentElement.dataset.motion === 'reduce';
  }
  private quality: Profile['preferences']['quality'];
  private readonly skyShade: CanvasGradient;
  private readonly pitShade: CanvasGradient;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly run: Run,
    private readonly art: HTMLImageElement | null,
    private readonly state: Profile,
  ) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.quality = state.preferences.quality;
    this.tiles = bake(run.level);
    this.skyShade = this.ctx.createLinearGradient(0, 0, 0, 560);
    this.skyShade.addColorStop(0, '#100b2c21');
    this.skyShade.addColorStop(0.65, '#1109230a');
    this.skyShade.addColorStop(1, '#10091da6');
    this.pitShade = this.ctx.createLinearGradient(0, 462, 0, 560);
    this.pitShade.addColorStop(0, '#07081700');
    this.pitShade.addColorStop(1, '#070817b3');
    this.observer = new ResizeObserver(() => {
      this.resize();
      this.draw(0);
    });
    this.observer.observe(canvas);
    this.resize();
  }
  dispose() {
    this.observer.disconnect();
    this.particles.length = 0;
  }
  private resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const oldWidth = this.width;
    this.ratio = Math.min(
      devicePixelRatio || 1,
      this.state.preferences.quality === 'high' ? 1.75 : 1,
    );
    this.quality = this.state.preferences.quality;
    this.scale = Math.min(width / 320, height / WORLD_HEIGHT);
    this.width = width / this.scale;
    this.height = height / this.scale;
    this.offset = (this.height - WORLD_HEIGHT) / 2;
    this.canvas.width = Math.round(width * this.ratio);
    this.canvas.height = Math.round(height * this.ratio);
    if (Math.abs(oldWidth - this.width) > 1) this.cameraReady = false;
  }

  burst(event: Event) {
    if (this.reduced || event.kind === 'jump') return;
    const sparkleEvent = ['star', 'coin', 'win', 'checkpoint'].includes(
      event.kind,
    );
    const count =
      this.quality === 'low'
        ? 3
        : event.kind === 'win'
          ? 34
          : sparkleEvent
            ? 12
            : 6;
    const limit = 110;
    for (let i = 0; i < count && this.particles.length < limit; i++) {
      this.particles.push({
        x: event.at.x,
        y: event.at.y,
        vx: (Math.random() - 0.5) * 200,
        vy: -25 - Math.random() * 150,
        life: 0.26 + Math.random() * 0.62,
        color: sparkleEvent ? '#ffe39b' : this.run.level.color,
      });
    }
  }

  draw(dt: number) {
    if (!this.canvas.width || !this.canvas.height) return;
    if (this.quality !== this.state.preferences.quality) this.resize();
    const { ctx, run, width, height } = this;
    const level = run.level;
    const time = this.reduced ? 0 : run.time;
    const destination = clamp(
      run.player.x - width * 0.36,
      0,
      Math.max(0, level.width - width),
    );
    this.camera =
      !this.cameraReady || this.reduced
        ? destination
        : this.camera + (destination - this.camera) * Math.min(1, dt * 10);
    this.cameraReady = true;
    const camera = this.camera;
    const scale = this.scale * this.ratio;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = '#11132c';
    ctx.fillRect(0, 0, width, height);
    ctx.translate(0, this.offset);
    const image = this.art;
    if (image) {
      const drawWidth = Math.max(width * 1.13, WORLD_HEIGHT * 1.5);
      const drawHeight = drawWidth * (image.height / image.width);
      const travel =
        (drawWidth - width) *
        (0.16 + (0.8 * camera) / Math.max(1, level.width - width));
      ctx.drawImage(
        image,
        -travel,
        (WORLD_HEIGHT - drawHeight) * 0.5,
        drawWidth,
        drawHeight,
      );
    }
    ctx.fillStyle = this.skyShade;
    ctx.fillRect(0, 0, width, 560);
    const tint = level.id === 'forest' ? '#87efdf' : '#d1b6f1';
    const amount = this.quality === 'low' ? 20 : 46;
    for (let i = 0; i < amount; i++) {
      const x = (random(i + 66) * (width + 35) - camera * 0.19) % (width + 35);
      const y = 110 + random(i + 19) * 397 + Math.sin(time * 0.6 + i) * 7;
      const opacity = 0.17 + (Math.sin(i + time) * 0.5 + 0.5) * 0.36;
      ctx.globalAlpha = opacity;
      ellipse(ctx, x < 0 ? x + width + 35 : x, y, i % 7 === 0 ? 2 : 1, 1, tint);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.pitShade;
    ctx.fillRect(0, 462, width, 98);
    ctx.translate(-camera, 0);
    for (const { surface, image } of this.tiles) {
      if (visible(surface, camera, width))
        ctx.drawImage(image, surface.x, surface.y - 16);
    }
    run.lifts.forEach((lift, index) => {
      if (visible(lift, camera, width)) {
        terrain(ctx, lift, level, index, true);
        ellipse(ctx, lift.x + lift.w / 2, lift.y + 15, 12, 2, '#95f9e7b5');
      }
    });
    run.hazards.forEach((hazard) => {
      if (!visible(hazard, camera, width)) return;
      const { x, y, w, h } = hazard;
      if (hazard.kind === 'spikes') {
        const teeth = Math.max(2, Math.round(w / 15));
        for (let i = 0; i < teeth; i++) {
          const a = x + (w * i) / teeth,
            b = x + (w * (i + 1)) / teeth;
          ctx.beginPath();
          ctx.moveTo(a, y + h);
          ctx.lineTo((a + b) / 2, y + (i % 2) * 3);
          ctx.lineTo(b, y + h);
          ctx.closePath();
          ctx.fillStyle = i % 2 ? '#c34683' : '#f083ac';
          ctx.fill();
        }
      } else {
        ellipse(ctx, x + w / 2, y + h / 2, w / 2 + 5, 13, '#ec7ad32e');
        ellipse(ctx, x + w / 2, y + h / 2, w / 2, 11, '#fac2e3');
        ellipse(ctx, x + w / 2, y + h / 2, w / 2 - 3, 7, '#5e3375');
        ellipse(
          ctx,
          x + w / 2 + Math.sin(time * 2) * 5,
          y + h / 2,
          3,
          4,
          '#ffacab',
        );
        ctx.fillStyle = '#ffa6cd';
        ctx.fillRect(x + 6, y + 21, 23, 2);
      }
    });
    const renderPickup = (point: Point, index: number, star: boolean) => {
      const { x } = point;
      if (x < camera - 35 || x > camera + width + 35) return;
      const y =
        point.y +
        Math.sin(time * (star ? 3 : 4) + index * 0.8) * (star ? 3 : 2.2);
      if (star) {
        ellipse(ctx, x, y, 20, 20, '#ffd9752d');
        ellipse(ctx, x, y, 14, 14, '#ffdf8938');
        sparkle(ctx, x, y, 15, 7, '#ffbf53', 5);
        sparkle(ctx, x, y - 1, 11, 5, '#fff39c', 5);
        return;
      }
      const rx = 7.1 + Math.sin(time * 4 + index) * 1.2;
      ellipse(ctx, x, y, rx + 2, 10, '#6e3e4b');
      ellipse(ctx, x, y, rx, 8, '#ffc461');
      ellipse(ctx, x, y - 1, Math.max(2, rx - 2.7), 5.4, '#e3963e');
      sparkle(ctx, x, y - 1, 4.5, 1.8, '#fff2a2');
    };
    level.coins.forEach((point, index) => {
      if (!run.coins.has(index)) renderPickup(point, index, false);
    });
    level.stars.forEach((point, index) => {
      if (!run.stars.has(index)) renderPickup(point, index, true);
    });
    const beaconIndex = level.checkpoints.indexOf(run.checkpoint!);
    level.checkpoints.forEach((point, index) => {
      if (point.x < camera - 40 || point.x > camera + width + 40) return;
      const lit = index <= beaconIndex;
      const color = lit ? '#9cf8db' : '#bfa4e9';
      ctx.fillStyle = '#292145';
      ctx.fillRect(point.x - 15, point.y - 9, 30, 9);
      ctx.fillStyle = color + '48';
      ctx.fillRect(point.x - 3, point.y - 43, 6, 36);
      ellipse(ctx, point.x, point.y - 48, 13, 13, color + '35');
      sparkle(ctx, point.x, point.y - 46, 12, 6, color);
      sparkle(ctx, point.x, point.y - 46, 6, 2, '#ffffff');
    });
    for (const sign of level.signs) {
      if (sign.x < camera - 170 || sign.x > camera + width + 170) continue;
      ctx.font = '600 13px system-ui';
      ctx.textAlign = 'center';
      const w = ctx.measureText(sign.text).width + 18;
      ctx.fillStyle = '#1b153ae8';
      ctx.beginPath();
      ctx.roundRect(sign.x - w / 2, sign.y - 16, w, 27, 5);
      ctx.fill();
      ctx.strokeStyle = '#b8a5f06c';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fff2e5';
      ctx.fillText(sign.text, sign.x, sign.y + 2);
    }
    const exit = level.exit;
    if (exit.x > camera - 75 && exit.x < camera + width + 75) {
      const { x, y } = exit;
      ellipse(ctx, x, y - 47, 48, 57, '#6cfce923');
      ellipse(ctx, x, y - 46, 33, 47, '#b0f9ec');
      ellipse(ctx, x, y - 46, 29, 43, '#4167a2');
      ellipse(ctx, x, y - 46, 25, 38, '#332857');
      ellipse(ctx, x, y - 46, 17 + Math.sin(time * 3) * 3, 30, '#7759b9');
      sparkle(ctx, x, y - 46, 17, 5, '#c0fff0', 4, time * 0.25);
      ctx.fillStyle = '#c4fae8';
      ctx.fillRect(x - 35, y - 5, 70, 5);
    }
    const player = run.player;
    const foot = player.y + player.h;
    ctx.globalAlpha =
      run.immunity > 0 && !this.reduced
        ? 0.58 + 0.42 * Math.abs(Math.sin(time * 24))
        : 1;
    if (player.grounded)
      ellipse(ctx, player.x + player.w / 2, foot - 1, 22, 5, '#060716a0');
    drawMari(
      ctx,
      player.x + player.w / 2,
      foot + 2,
      0.76,
      this.state.equipped,
      {
        time,
        speed: player.vx,
        air: !player.grounded,
        facing: player.facing,
        reduced: this.reduced,
      },
    );
    ctx.globalAlpha = 1;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 170 * dt;
      ctx.globalAlpha = Math.min(1, p.life * 3);
      sparkle(ctx, p.x, p.y, 3, 1.2, p.color, 4, time * 2);
    }
    ctx.globalAlpha = 1;
  }
}
