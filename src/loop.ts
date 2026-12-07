import { STEP } from './physics.ts';

const MAX_FRAME = 0.1;
export class Loop {
  private frame = 0;
  private time: number | null = null;
  private accumulated = 0;
  private running = false;
  private readonly update: () => void;
  private readonly paint: (dt: number) => void;
  constructor(update: () => void, paint: (dt: number) => void) {
    this.update = update;
    this.paint = paint;
  }
  private tick = (ms: number) => {
    this.frame = 0;
    if (!this.running) return;
    const dt =
      this.time === null ? 0 : Math.min(MAX_FRAME, (ms - this.time) / 1000);
    this.time = ms;
    this.accumulated += dt;
    while (this.accumulated + 1e-9 >= STEP && this.running) {
      this.accumulated -= STEP;
      this.update();
    }
    this.paint(dt);
    if (this.running) this.frame = requestAnimationFrame(this.tick);
  };
  resetTime() {
    this.time = null;
    this.accumulated = 0;
  }
  start() {
    if (this.running) return;
    this.running = true;
    this.resetTime();
    this.frame = requestAnimationFrame(this.tick);
  }
  stop() {
    this.running = false;
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.resetTime();
  }
}
