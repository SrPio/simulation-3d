import { SOUND_FILES, type RecordedSound } from './soundFiles.ts';

/** Sounds made in the browser instead of recorded: the swing of a blow, a chick's cheep, a bottle popping, a Rubik's cube
 * layer clicking round, a neon sign lighting; for Halloween a pumpkin bursting, a candy ticking on the ground and the
 * cauldron's brew bubbling as the rider pops in or out; for Christmas a snowball bursting, a snowman crumbling, the
 * sleigh's bells and footsteps crunching in the snow or tapping on the frozen pond; the easter egg's shell cracking and
 * the sparkle of the board coming out of it. */
export type SynthSound = 'whoosh' | 'chirp' | 'pop' | 'twist' | 'neon' | 'splat' | 'candy' | 'bubble' | 'jingle' | 'stepSnow' | 'bark' | 'crack' | 'chime' | 'whum';
export type SoundName = RecordedSound | SynthSound;
/** Continuous sounds whose level and pitch follow something: the office chair's casters, the soda fizzing, the hoverboard's hum. */
export type LoopName = 'rolling' | 'fizz' | 'hover' | 'hoverSilver';

/**
 * How a sound plays. `velocity` is what the caller passes (an impact speed in m/s, a blow's power 0…1):
 * below `velocityMin` it stays silent, above it the volume grows by `velocityMultiplier` per unit within `volume`,
 * then squared (loudness is heard roughly as the square of the amplitude). Each play picks a random pitch in `rate`.
 * The same sound never plays again within `minDelta` ms (a pile of bricks settling is one clatter, not fifty).
 */
export type SoundDef = { minDelta: number; velocityMin: number; velocityMultiplier: number; volume: [number, number]; rate: [number, number] };

const fixed = (volume: number, rate: [number, number] = [0.95, 1.05], minDelta = 60): SoundDef =>
  ({ minDelta, velocityMin: 0, velocityMultiplier: 0, volume: [volume, volume], rate });
const impact = (velocityMin: number, velocityMultiplier: number, volume: [number, number], rate: [number, number], minDelta = 60): SoundDef =>
  ({ minDelta, velocityMin, velocityMultiplier, volume, rate });

export const SOUNDS: Record<SoundName, SoundDef> = {
  // Pieces, by what they are made of; velocity is the impact speed along the contact normal.
  brick: impact(1, 0.75, [0.2, 0.85], [0.5, 0.75], 100),
  wood: impact(0.7, 0.22, [0.15, 0.85], [0.9, 1.2]),
  woodHeavy: impact(1.5, 0.2, [0.4, 1], [0.8, 1], 120),
  pin: impact(0.6, 0.25, [0.25, 1], [0.95, 1.3], 30),
  ball: impact(0.6, 0.2, [0.3, 1], [0.55, 0.7], 80),
  cardboard: impact(0.7, 0.25, [0.15, 0.8], [0.9, 1.15]),
  plastic: impact(0.7, 0.28, [0.15, 0.75], [1, 1.3]),
  metal: impact(0.7, 0.2, [0.15, 0.8], [0.8, 1.1], 80),
  rubber: impact(0.9, 0.2, [0.2, 0.8], [0.6, 0.8], 80),
  laptop: impact(0.7, 0.22, [0.2, 0.85], [0.95, 1.2], 80),
  crash: impact(0.8, 0.22, [0.3, 1], [0.8, 1], 150),
  // The character; for a blow, velocity is its power 0…1.
  punch: impact(0, 0.8, [0.55, 1], [0.9, 1.1], 50),
  whoosh: impact(0, 0.7, [0.35, 0.85], [0.9, 1.1], 50),
  stepWood: fixed(0.42, [0.9, 1.1], 120),
  stepGround: fixed(0.38, [0.9, 1.1], 120),
  stepGrass: fixed(0.4, [0.9, 1.1], 120),
  cloth: fixed(0.55, [0.9, 1.1], 150),
  // Seats and the laptop.
  creak: fixed(0.6, [0.9, 1.1], 200),
  lidOpen: fixed(0.65),
  lidClose: fixed(0.7),
  key: fixed(0.38, [0.9, 1.25], 40),
  // The world.
  // The floor keys are keys of one keyboard: the same keystroke at the same pitch for all four.
  floorKey: fixed(0.85, [1, 1], 60),
  zone: fixed(0.55, [1, 1], 150),
  open: fixed(0.75, [1, 1], 150),
  reset: fixed(0.7, [1, 1], 150),
  beep: fixed(0.55, [1, 1], 100),
  beepGo: fixed(0.65, [1, 1], 100),
  lap: fixed(0.75, [1, 1], 200),
  best: fixed(0.85, [1, 1], 200),
  bell: impact(0, 1, [0.5, 1], [0.95, 1.05], 150),
  konami: fixed(0.85, [1, 1], 500),
  chirp: fixed(0.45, [0.85, 1.25], 70),
  pop: fixed(0.9, [0.9, 1.1], 150),
  twist: fixed(0.4, [0.85, 1.2], 60),
  neon: fixed(0.5, [1, 1], 800),
  // The easter egg: its shell cracking (louder with each kick) and the sparkle when the board comes out.
  crack: impact(0, 1, [0.45, 1], [0.9, 1.15], 80),
  chime: fixed(0.6, [1, 1], 800),
  // The silver hoverboard settling onto its cushion of air after a hop or getting on.
  whum: fixed(0.55, [0.92, 1.08], 120),
  splat: impact(0, 0.15, [0.55, 1], [0.85, 1.1], 80),
  candy: impact(0.6, 0.3, [0.1, 0.45], [0.9, 1.4], 35),
  bubble: fixed(0.7, [0.9, 1.1], 200),
  // Snow breaking: low, earthy thuds (a snowman's ball, a snowball).
  snowBreak: fixed(0.9, [0.62, 0.78], 120),
  snowSplat: impact(0, 0.12, [0.45, 0.9], [0.7, 0.88], 70),
  jingle: impact(0, 1, [0.2, 0.7], [0.94, 1.06], 90),
  stepSnow: fixed(0.4, [0.85, 1.15], 120),
  // Canela: a short happy woof (twice when she comes).
  bark: fixed(0.55, [0.92, 1.12], 400),
  ui: fixed(0.45, [1, 1], 40),
};

/** The volume a sound plays at for a velocity, 0 when it should stay silent. */
export function soundGain(def: SoundDef, velocity: number): number {
  if (def.velocityMin > 0 && velocity < def.velocityMin) return 0;
  const raw = (velocity - def.velocityMin) * def.velocityMultiplier;
  const volume = Math.min(def.volume[1], Math.max(def.volume[0], raw));
  return volume * volume;
}

/** Quieter with distance from the listener (the character): full up to 5 m, silent past 35 m. */
export function distanceGain(distance: number): number {
  if (distance <= 5) return 1;
  if (distance >= 35) return 0;
  return 1 / (1 + (distance - 5) / 6);
}

const isRecorded = (name: SoundName): name is RecordedSound => name in SOUND_FILES;

/**
 * The page's sound effects on the Web Audio API. Nothing is created until `unlock` (START, a user gesture), then the
 * recorded files load in the background; a sound asked for before its file arrives is skipped. Muting and a hidden
 * page silence the master gain.
 */
export class Sounds {
  private context?: AudioContext;
  private master?: GainNode;
  private readonly buffers = new Map<RecordedSound, AudioBuffer[]>();
  private readonly last = new Map<SoundName, number>();
  private noise?: AudioBuffer;
  private crackle?: AudioBuffer;
  private muted: boolean;
  private hidden = false;
  private readonly base: string;
  private readonly loops = new Map<LoopName, { gain: GainNode; filter: BiquadFilterNode; source: AudioBufferSourceNode }>();
  /** The last sound played, for tests. */
  onPlay?: (name: SoundName) => void;

  constructor(options: { muted: boolean; base: string }) {
    this.muted = options.muted;
    this.base = options.base;
  }

  get unlocked(): boolean {
    return this.context !== undefined;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Create the audio context (allowed from a user gesture) and start fetching the files. */
  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    this.context = new Context();
    this.master = this.context.createGain();
    this.master.connect(this.context.destination);
    this.applyLevel();
    this.noise = this.makeNoise(1.5, () => Math.random() * 2 - 1);
    // Fizz: a hiss with sparse sharp pops of bursting bubbles.
    this.crackle = this.makeNoise(2, () => (Math.random() < 0.012 ? (Math.random() * 2 - 1) * 1.6 : (Math.random() * 2 - 1) * 0.18));
    void this.loadAll();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyLevel();
    if (muted) void this.context?.suspend();
    else if (!this.hidden) void this.context?.resume();
  }

  /** A hidden page goes quiet and comes back as it was. */
  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    this.applyLevel();
  }

  private applyLevel(): void {
    if (!this.master || !this.context) return;
    this.master.gain.setTargetAtTime(this.muted || this.hidden ? 0 : 0.8, this.context.currentTime, 0.03);
  }

  private async loadAll(): Promise<void> {
    const context = this.context;
    if (!context) return;
    await Promise.all(Object.entries(SOUND_FILES).map(async ([name, files]) => {
      const buffers = await Promise.all(files.map(async (file) => {
        try {
          const response = await fetch(`${this.base}sounds/${file}`);
          if (!response.ok) return undefined;
          return await context.decodeAudioData(await response.arrayBuffer());
        } catch {
          return undefined;
        }
      }));
      const loaded = buffers.filter((buffer): buffer is AudioBuffer => buffer !== undefined);
      if (loaded.length) this.buffers.set(name as RecordedSound, loaded);
    }));
  }

  private makeNoise(seconds: number, sample: () => number): AudioBuffer | undefined {
    if (!this.context) return undefined;
    const buffer = this.context.createBuffer(1, Math.round(this.context.sampleRate * seconds), this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = sample();
    return buffer;
  }

  /**
   * Play a sound for a velocity (see SoundDef), quieter with `distance` from the character. Returns whether it played.
   */
  play(name: SoundName, velocity = 0, distance = 0): boolean {
    const context = this.context;
    const master = this.master;
    if (!context || !master || this.muted || this.hidden || context.state !== 'running') return false;
    const def = SOUNDS[name];
    const now = performance.now();
    if (now - (this.last.get(name) ?? -Infinity) < def.minDelta) return false;
    const volume = soundGain(def, velocity) * distanceGain(distance);
    if (volume <= 0.001) return false;
    const rate = def.rate[0] + Math.random() * (def.rate[1] - def.rate[0]);
    if (isRecorded(name)) {
      const variants = this.buffers.get(name);
      if (!variants) return false;
      const source = context.createBufferSource();
      source.buffer = variants[Math.floor(Math.random() * variants.length)];
      source.playbackRate.value = rate;
      const gain = context.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(master);
      source.start();
    } else this.synth(name, volume, rate);
    this.last.set(name, now);
    this.onPlay?.(name);
    return true;
  }

  private synth(name: SynthSound, volume: number, rate: number): void {
    const context = this.context!;
    const master = this.master!;
    const t = context.currentTime;
    const gain = context.createGain();
    gain.connect(master);
    if (name === 'whoosh' && this.noise) {
      // Air rushing past: band-passed noise sweeping up and fading.
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(380 * rate, t);
      filter.frequency.exponentialRampToValueAtTime(2200 * rate, t + 0.22);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      source.connect(filter).connect(gain);
      source.start(t, Math.random() * 0.5, 0.32);
    } else if (name === 'bark') {
      // A small dog's woof: a buzzy tone falling in pitch through a voice-like band, with a breath of noise, twice.
      for (const [offset, level] of [[0, 1], [0.2, 0.8]]) {
        const osc = context.createOscillator();
        const voice = context.createBiquadFilter();
        const note = context.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520 * rate, t + offset);
        osc.frequency.exponentialRampToValueAtTime(300 * rate, t + offset + 0.11);
        voice.type = 'bandpass';
        voice.frequency.value = 1100 * rate;
        voice.Q.value = 1.6;
        note.gain.setValueAtTime(0.0001, t + offset);
        note.gain.exponentialRampToValueAtTime(volume * level, t + offset + 0.015);
        note.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.13);
        osc.connect(voice).connect(note).connect(master);
        osc.start(t + offset);
        osc.stop(t + offset + 0.15);
      }
    } else if (name === 'chirp') {
      // Two quick rising cheeps.
      for (const offset of [0, 0.11]) {
        const osc = context.createOscillator();
        const note = context.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2300 * rate, t + offset);
        osc.frequency.exponentialRampToValueAtTime(3600 * rate, t + offset + 0.05);
        osc.frequency.exponentialRampToValueAtTime(2800 * rate, t + offset + 0.08);
        note.gain.setValueAtTime(0.0001, t + offset);
        note.gain.exponentialRampToValueAtTime(volume * 0.6, t + offset + 0.012);
        note.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.09);
        osc.connect(note).connect(master);
        osc.start(t + offset);
        osc.stop(t + offset + 0.1);
      }
    } else if (name === 'pop' && this.noise) {
      // A bottle bursting open: a sharp crack of noise over a low thump.
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1200;
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      source.connect(filter).connect(gain);
      source.start(t, 0, 0.14);
      const osc = context.createOscillator();
      const thump = context.createGain();
      osc.frequency.setValueAtTime(190 * rate, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.16);
      thump.gain.setValueAtTime(volume * 0.9, t);
      thump.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(thump).connect(master);
      osc.start(t);
      osc.stop(t + 0.2);
    } else if (name === 'twist' && this.noise) {
      // A plastic layer snapping into place: two short clicks of band-passed noise.
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2600 * rate;
      filter.Q.value = 2.5;
      filter.connect(gain);
      for (const [offset, level] of [[0, 1], [0.045, 0.6]]) {
        const source = context.createBufferSource();
        source.buffer = this.noise;
        const click = context.createGain();
        click.gain.setValueAtTime(volume * level, t + offset);
        click.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.03);
        source.connect(click).connect(filter);
        source.start(t + offset, Math.random() * 0.5, 0.035);
      }
    } else if (name === 'splat' && this.noise) {
      // A pumpkin bursting: a wet, low-passed crunch of noise over a dull thud.
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400 * rate, t);
      filter.frequency.exponentialRampToValueAtTime(300, t + 0.25);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      source.connect(filter).connect(gain);
      source.start(t, Math.random() * 0.5, 0.32);
      const osc = context.createOscillator();
      const thud = context.createGain();
      osc.frequency.setValueAtTime(140 * rate, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.2);
      thud.gain.setValueAtTime(volume, t);
      thud.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(thud).connect(master);
      osc.start(t);
      osc.stop(t + 0.24);
    } else if (name === 'candy') {
      // A hard candy ticking on the ground: a short high blip.
      const osc = context.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(3200 * rate, t);
      osc.frequency.exponentialRampToValueAtTime(1800 * rate, t + 0.04);
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.06);
    } else if (name === 'bubble') {
      // A thick brew blurping: a few rising sine blips, one after another.
      for (const [offset, pitch] of [[0, 1], [0.07, 1.3], [0.15, 0.85], [0.22, 1.5]]) {
        const osc = context.createOscillator();
        const blip = context.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220 * pitch * rate, t + offset);
        osc.frequency.exponentialRampToValueAtTime(640 * pitch * rate, t + offset + 0.06);
        blip.gain.setValueAtTime(0.0001, t + offset);
        blip.gain.exponentialRampToValueAtTime(volume * 0.7, t + offset + 0.01);
        blip.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.07);
        osc.connect(blip).connect(master);
        osc.start(t + offset);
        osc.stop(t + offset + 0.08);
      }
    } else if (name === 'stepSnow' && this.noise) {
      // A step in snow: a short, crunchy squeak of band-passed noise.
      const length = 0.11;
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.2;
      filter.frequency.setValueAtTime(1600 * rate, t);
      filter.frequency.exponentialRampToValueAtTime(500, t + length);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      source.connect(filter).connect(gain);
      source.start(t, Math.random() * 0.5, length + 0.02);
    } else if (name === 'jingle') {
      // Sleigh bells: a cluster of small bells, each a bright tone with an inharmonic partial, ringing a little apart.
      for (let k = 0; k < 4; k++) {
        const offset = k * 0.028 + Math.random() * 0.02;
        const base = (2600 + Math.random() * 900) * rate;
        for (const [ratio, level] of [[1, 1], [2.76, 0.4]]) {
          const osc = context.createOscillator();
          const ring = context.createGain();
          osc.type = 'sine';
          osc.frequency.value = base * ratio;
          ring.gain.setValueAtTime(0.0001, t + offset);
          ring.gain.exponentialRampToValueAtTime(volume * 0.22 * level, t + offset + 0.004);
          ring.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.28);
          osc.connect(ring).connect(master);
          osc.start(t + offset);
          osc.stop(t + offset + 0.3);
        }
      }
    } else if (name === 'crack' && this.noise) {
      // An eggshell giving way: a few dry ticks of bright noise close together, over a small knock.
      for (const [offset, level, pitch] of [[0, 1, 1], [0.035, 0.6, 1.25], [0.07, 0.75, 0.85], [0.11, 0.35, 1.4]]) {
        const source = context.createBufferSource();
        source.buffer = this.noise;
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 3400 * rate * pitch;
        filter.Q.value = 1.4;
        const tick = context.createGain();
        tick.gain.setValueAtTime(volume * level, t + offset);
        tick.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.03);
        source.connect(filter).connect(tick).connect(master);
        source.start(t + offset, Math.random() * 0.5, 0.04);
      }
      const osc = context.createOscillator();
      osc.frequency.setValueAtTime(420 * rate, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.06);
      gain.gain.setValueAtTime(volume * 0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.09);
    } else if (name === 'whum' && this.noise) {
      // A cushion of air taking the weight: a low sine that drops in pitch under a soft, dark breath of noise.
      const osc = context.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150 * rate, t);
      osc.frequency.exponentialRampToValueAtTime(55 * rate, t + 0.22);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume * 0.9, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.32);
      const source = context.createBufferSource();
      source.buffer = this.noise;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900 * rate, t);
      filter.frequency.exponentialRampToValueAtTime(200, t + 0.25);
      const breath = context.createGain();
      breath.gain.setValueAtTime(0.0001, t);
      breath.gain.exponentialRampToValueAtTime(volume * 0.35, t + 0.03);
      breath.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      source.connect(filter).connect(breath).connect(master);
      source.start(t, Math.random() * 0.5, 0.3);
    } else if (name === 'chime') {
      // Something magical appearing: a quick rising arpeggio of bell-like notes with a shimmer on top.
      for (const [index, note] of [1046.5, 1318.5, 1568, 2093, 2637].entries()) {
        const offset = index * 0.065;
        for (const [ratio, level] of [[1, 1], [2.01, 0.3], [3.02, 0.12]]) {
          const osc = context.createOscillator();
          const ring = context.createGain();
          osc.type = 'sine';
          osc.frequency.value = note * ratio * rate;
          ring.gain.setValueAtTime(0.0001, t + offset);
          ring.gain.exponentialRampToValueAtTime(volume * 0.28 * level, t + offset + 0.006);
          ring.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.9 - index * 0.08);
          osc.connect(ring).connect(master);
          osc.start(t + offset);
          osc.stop(t + offset + 0.95);
        }
      }
    } else if (name === 'neon') {
      // A neon tube striking: a low electric hum that stutters on, then settles.
      const osc = context.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 100 * rate;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      gain.gain.setValueAtTime(0.0001, t);
      for (const [at, level] of [[0.02, 1], [0.08, 0.1], [0.14, 0.9], [0.2, 0.15], [0.27, 0.8]]) gain.gain.linearRampToValueAtTime(volume * level * 0.5, t + at);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osc.connect(filter).connect(gain);
      osc.start(t);
      osc.stop(t + 0.72);
    }
  }

  /**
   * Set a continuous sound's level (0 stops it) and brightness (0…1): the casters rolling (low rumble that rises with
   * speed) or the soda fizzing (a crackling hiss).
   */
  loop(name: LoopName, level: number, brightness = 0.5): void {
    const context = this.context;
    if (!context || !this.master) return;
    let loop = this.loops.get(name);
    if (!loop && level <= 0.001) return;
    if (!loop) {
      const buffer = name === 'fizz' ? this.crackle : this.noise;
      if (!buffer) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = name === 'fizz' ? 'highpass' : name === 'hover' || name === 'hoverSilver' ? 'bandpass' : 'lowpass';
      // The snow hoverboard's hum is a narrow band of air: a soft, steady whirr. The silver one's band is narrower and
      // higher: an electric whine.
      if (name === 'hover') filter.Q.value = 6;
      if (name === 'hoverSilver') filter.Q.value = 16;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(this.master);
      source.start();
      loop = { gain, filter, source };
      this.loops.set(name, loop);
    }
    const t = context.currentTime;
    // The casters stay a soft, dark rumble: a low ceiling on the filter and a quiet level even at full speed.
    const frequency = name === 'fizz' ? 2200 + brightness * 2600 : name === 'hover' ? 240 + brightness * 520
      : name === 'hoverSilver' ? 620 + brightness * 1100 : 120 + brightness * 480;
    loop.filter.frequency.setTargetAtTime(frequency, t, 0.05);
    const volume = name === 'fizz' || name === 'hover' ? 0.5 : name === 'hoverSilver' ? 0.6 : 0.22;
    loop.gain.gain.setTargetAtTime(Math.max(0, level) * volume, t, 0.06);
  }

  dispose(): void {
    for (const loop of this.loops.values()) loop.source.stop();
    this.loops.clear();
    void this.context?.close();
    this.context = undefined;
  }
}
