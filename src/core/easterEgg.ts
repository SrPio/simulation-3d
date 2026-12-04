/**
 * The easter egg hidden behind the room: every kick cracks it a little more and the fifth breaks it, letting out the
 * silver hoverboard. Moving it wears it too, far more slowly: every EGG.roll metres it is pushed or rolls count as one
 * kick. Once broken it stays broken (localStorage), on every visit and through Restablecer: its two halves
 * lie where it stood and the board is the player's for good. Pure, no three.js.
 */
export const EASTER_KEY = 'simulation-3d:easter-egg';

export const EGG = {
  /** Kicks it takes: the last one breaks it. */
  kicks: 5,
  /** From this many kicks on, warm light shows through the cracks. */
  glowFrom: 3,
  /** Metres it has to be pushed or roll to crack as much as one kick (so EGG.kicks × roll to break it that way). */
  roll: 8,
  /** Slower than this (m/s) its base is only wobbling as it rights itself, which wears nothing. */
  rollMin: 0.15,
  /** Farther than this in one frame (m) it was put back (Restablecer), not moved. */
  rollJump: 0.5,
  /** For this long after a kick (s), the roll the kick gave it wears nothing: the kick already cracked it. */
  kickRoll: 1.5,
};

/**
 * How much the egg wears (in kicks) when its base moves (dx, dz) metres on the ground in `dt` seconds: the distance
 * over EGG.roll, or nothing while it only wobbles in place or when it was put back.
 */
export function rollWear(dx: number, dz: number, dt: number): number {
  const distance = Math.hypot(dx, dz);
  if (!(dt > 0) || distance > EGG.rollJump || distance / dt < EGG.rollMin) return 0;
  return distance / EGG.roll;
}

/**
 * The board coming out of the broken egg: it starts `start` of its size at the egg's middle, grows to full size over
 * `grow` seconds (overshooting a little), rises `rise` metres while turning `turns` times round, and its glow fades
 * over `glow` seconds. Then it floats there with a slow bob until the character goes `leave` metres away.
 */
export const HATCH = { start: 0.05, grow: 0.7, rise: 0.55, turns: 1, glow: 1.2, leave: 10, shrink: 0.4 };

export type EggState = 'whole' | `cracked-${number}` | 'hatched';

export function readEggHatched(storage: Pick<Storage, 'getItem'> | undefined): boolean {
  try {
    return storage?.getItem(EASTER_KEY) === 'hatched';
  } catch {
    return false;
  }
}

export function saveEggHatched(storage: Pick<Storage, 'setItem'> | undefined): void {
  try {
    storage?.setItem(EASTER_KEY, 'hatched');
  } catch {
    // Blocked storage: the egg is back whole on the next visit.
  }
}

/** How cracked the egg is after `kicks` kicks, rolling wear included (0 whole … EGG.kicks broken). */
export function crackStage(kicks: number): number {
  return Math.max(0, Math.min(EGG.kicks, Math.floor(kicks)));
}

export function eggState(kicks: number, hatched: boolean): EggState {
  if (hatched || crackStage(kicks) >= EGG.kicks) return 'hatched';
  const stage = crackStage(kicks);
  return stage ? `cracked-${stage}` : 'whole';
}

/** How much the cracks glow (0…1) at a stage: none before EGG.glowFrom, brighter towards the last kick. */
export function crackGlow(stage: number): number {
  if (stage < EGG.glowFrom) return 0;
  return Math.min(1, (stage - EGG.glowFrom + 1) / (EGG.kicks - EGG.glowFrom));
}

const easeOutBack = (t: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/**
 * The board coming out, `time` seconds after the egg broke: its size (fraction of full), how far it has risen over the
 * egg's middle (m), how far it has turned (rad) and its glow (0…1).
 */
export function hatchPose(time: number): { scale: number; lift: number; turn: number; glow: number } {
  const t = Math.max(0, Math.min(1, time / HATCH.grow));
  const scale = HATCH.start + (1 - HATCH.start) * easeOutBack(t);
  return {
    scale,
    lift: HATCH.rise * easeInOut(t),
    turn: HATCH.turns * Math.PI * 2 * (1 - (1 - t) ** 3),
    glow: Math.max(0, 1 - Math.max(0, time) / HATCH.glow),
  };
}
