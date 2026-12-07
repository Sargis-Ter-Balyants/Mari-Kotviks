import type { Preferences } from './progression.ts';

const pulse = [
  62, 69, 74, 76, 57, 64, 69, 71, 59, 66, 71, 74, 55, 62, 67, 69, 62, 69, 74,
  78, 57, 64, 69, 76, 55, 62, 67, 74, 57, 64, 72, 76,
];
const chords = [
  [50, 57, 62, 66],
  [45, 52, 57, 64],
  [47, 54, 59, 62],
  [43, 50, 55, 59],
];
const sounds: Record<string, [number, number, number]> = {
  coin: [72, 84, 0.12],
  star: [75, 91, 0.38],
  jump: [49, 61, 0.12],
  land: [42, 37, 0.09],
  hurt: [62, 45, 0.3],
  checkpoint: [57, 76, 0.38],
  win: [64, 88, 0.64],
  lose: [64, 40, 0.7],
  menu: [67, 72, 0.1],
};
export class AudioDirector {
  private context?: AudioContext;
  private music?: GainNode;
  private effects?: GainNode;
  private next = 0;
  private beat = 0;
  private visible = true;
  private playing = false;
  constructor(private prefs: Preferences) {}
  async unlock() {
    try {
      if (!this.context) {
        const ctx = new AudioContext();
        this.music = ctx.createGain();
        this.music.connect(ctx.destination);
        this.effects = ctx.createGain();
        this.effects.connect(ctx.destination);
        this.context = ctx;
        this.apply(this.prefs);
        this.next = ctx.currentTime + 0.025;
      }
      if (this.visible && this.context.state !== 'running')
        await this.context.resume();
    } catch {
      /* Browser audio can remain unavailable. */
    }
  }
  apply(prefs: Preferences) {
    this.prefs = prefs;
    if (!this.context || !this.music || !this.effects) return;
    const now = this.context.currentTime;
    this.music.gain.setTargetAtTime(
      prefs.muted ? 0 : prefs.music * (this.playing ? 0.34 : 0.23),
      now,
      0.085,
    );
    this.effects.gain.setTargetAtTime(
      prefs.muted ? 0 : prefs.sfx * 0.45,
      now,
      0.025,
    );
  }
  scene(playing: boolean) {
    this.playing = playing;
    this.apply(this.prefs);
  }
  visibility(visible: boolean) {
    this.visible = visible;
    if (!visible) void this.context?.suspend().catch(() => {});
    else if (this.context) void this.unlock();
  }
  private note(
    target: GainNode,
    time: number,
    midi: number,
    end: number,
    duration: number,
    volume: number,
    type: OscillatorType,
  ) {
    const ctx = this.context!;
    const wave = ctx.createOscillator();
    const gain = ctx.createGain();
    const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
    wave.type = type;
    wave.frequency.setValueAtTime(hz(midi), time);
    if (midi !== end)
      wave.frequency.exponentialRampToValueAtTime(
        hz(end),
        time + duration * 0.78,
      );
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(
      volume,
      time + Math.min(0.06, duration * 0.2),
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    wave.connect(gain);
    gain.connect(target);
    wave.start(time);
    wave.stop(time + duration + 0.01);
    wave.onended = () => {
      wave.disconnect();
      gain.disconnect();
    };
  }
  effect(kind: string) {
    const sound = sounds[kind];
    if (
      this.context?.state !== 'running' ||
      !this.effects ||
      !sound ||
      this.prefs.muted ||
      !this.prefs.sfx
    )
      return;
    this.note(
      this.effects,
      this.context.currentTime,
      ...sound,
      kind === 'land' ? 0.09 : 0.24,
      kind === 'hurt' ? 'triangle' : 'sine',
    );
  }
  tick() {
    if (
      !this.visible ||
      this.context?.state !== 'running' ||
      !this.music ||
      this.prefs.muted ||
      !this.prefs.music
    )
      return;
    const now = this.context.currentTime;
    if (this.next < now - 0.2) this.next = now + 0.015;
    while (this.next < now + 0.115) {
      const melody = pulse[this.beat % pulse.length];
      this.note(this.music, this.next, melody, melody, 0.46, 0.17, 'sine');
      if (this.beat % 4 === 0) {
        const chord = chords[Math.floor(this.beat / 4) % chords.length];
        chord.forEach((tone, index) =>
          this.note(
            this.music!,
            this.next,
            tone,
            tone,
            1.65,
            index === 0 ? 0.12 : 0.058,
            'triangle',
          ),
        );
      }
      this.beat++;
      this.next += this.playing ? 0.29 : 0.36;
    }
  }
}
