import type { Controls } from './physics.ts';
import type { Preferences } from './progression.ts';

type Key = 'left' | 'right' | 'jump';
const bindings: Record<string, Key> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
};
export class Input {
  private readonly sources = new Map<string, Key>();
  private freshJump = false;
  private padPause = false;
  set(source: string, key: Key) {
    if (key === 'jump' && !this.down('jump')) this.freshJump = true;
    this.sources.set(source, key);
  }
  release(source: string) {
    this.sources.delete(source);
  }
  clear() {
    this.sources.clear();
    this.freshJump = false;
  }
  private down(key: Key) {
    return [...this.sources.values()].includes(key);
  }
  keyboard(
    code: string,
    pressed: boolean,
    scheme: Preferences['keys'],
    repeat = false,
  ) {
    const key = bindings[code];
    const arrows = code.startsWith('Arrow');
    const letters = code.startsWith('Key');
    if (
      !key ||
      (scheme === 'letters' && arrows) ||
      (scheme === 'arrows' && letters)
    )
      return false;
    if (!pressed) this.release(code);
    else if (!repeat) this.set(code, key);
    return true;
  }
  gamepad(pad?: Pick<Gamepad, 'axes' | 'buttons'>) {
    const axis = pad?.axes[0] ?? 0;
    const toggle = (key: Key, held: boolean) =>
      held ? this.set('pad-' + key, key) : this.release('pad-' + key);
    toggle('left', axis < -0.35 || !!pad?.buttons[14]?.pressed);
    toggle('right', axis > 0.35 || !!pad?.buttons[15]?.pressed);
    toggle('jump', !!pad?.buttons[0]?.pressed);
    const pause = !!pad?.buttons[9]?.pressed;
    const edge = pause && !this.padPause;
    this.padPause = pause;
    return edge;
  }
  read(): Controls {
    const pressed = this.freshJump;
    this.freshJump = false;
    return {
      direction: Number(this.down('right')) - Number(this.down('left')),
      jump: this.down('jump') || pressed,
      pressed,
    };
  }
}
