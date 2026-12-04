import { AdditiveBlending, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, RingGeometry, Vector3 } from 'three';
import { SILVER_NEON } from './silverBoardLook.ts';

/** The rings under the silver hoverboard: how many at most, how often one starts, how long it lasts and how far it spreads. */
export const RIPPLE = {
  count: 6,
  every: 0.35,
  life: 1.2,
  /** Radius (m) when a ring starts and when it has faded. */
  from: 0.25,
  to: 1.15,
  /** Brightness of a new ring right under a board at its hover height, and the height (m) past which they are faintest. */
  strength: 0.3,
  high: 1.6,
} as const;

/** How bright a ring of age `age` (s) is, under a board floating `height` m up: fading as it spreads, fainter higher up. */
export function rippleLevel(age: number, height: number): number {
  if (age < 0 || age >= RIPPLE.life) return 0;
  const t = age / RIPPLE.life;
  const fade = (1 - t) * (1 - t) * Math.min(1, t * 8);
  const lift = 1 - Math.min(1, Math.max(0, height) / RIPPLE.high) * 0.75;
  return RIPPLE.strength * fade * lift;
}

/** The radius (m) of a ring of age `age`: fast at first, slowing as it spreads. */
export function rippleRadius(age: number): number {
  const t = Math.min(Math.max(age / RIPPLE.life, 0), 1);
  return RIPPLE.from + (RIPPLE.to - RIPPLE.from) * (1 - (1 - t) * (1 - t));
}

type Ripple = { age: number; x: number; y: number; z: number; height: number };

/**
 * Discreet rings of electric blue spreading on the ground under the silver hoverboard while it is ridden, as if its
 * levitation pressed the air down: one starts every RIPPLE.every seconds where the board is and stays there as it
 * spreads and fades, so a moving board leaves a short wake of them. One instanced, additive draw call.
 */
export class HoverRipples {
  readonly mesh: InstancedMesh;
  private readonly ripples: Ripple[] = [];
  private next = 0;
  private readonly matrix = new Matrix4();
  private readonly flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
  private readonly color = new Color();
  private readonly base = new Color(SILVER_NEON);

  constructor() {
    const geometry = new RingGeometry(0.95, 1, 64);
    const material = new MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false });
    this.mesh = new InstancedMesh(geometry, material, RIPPLE.count);
    this.mesh.name = 'HoverRipples';
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    for (let i = 0; i < RIPPLE.count; i++) {
      this.ripples.push({ age: RIPPLE.life, x: 0, y: 0, z: 0, height: 0 });
      this.mesh.setColorAt(i, this.color.setRGB(0, 0, 0));
    }
    this.mesh.count = 0;
  }

  /**
   * Age the rings and, while `board` is given (the board ridden: where it is over the ground, its deck's height over
   * it and how fast it goes, 0…1), start new ones under it.
   */
  update(delta: number, board: { x: number; y: number; z: number; height: number; speed: number } | undefined): void {
    for (const ripple of this.ripples) ripple.age += delta;
    if (board) {
      this.next -= delta;
      if (this.next <= 0) {
        // Faster, the rings come a little more often so the wake stays even.
        this.next = RIPPLE.every / (1 + board.speed * 0.6);
        const free = this.ripples.reduce((oldest, ripple) => (ripple.age > oldest.age ? ripple : oldest));
        Object.assign(free, { age: 0, x: board.x, y: board.y + 0.015, z: board.z, height: board.height });
      }
    } else this.next = 0;
    let shown = 0;
    for (const ripple of this.ripples) {
      const level = rippleLevel(ripple.age, ripple.height);
      if (level <= 0.002) continue;
      const radius = rippleRadius(ripple.age);
      this.matrix.compose(new Vector3(ripple.x, ripple.y, ripple.z), this.flat, new Vector3(radius, radius, radius));
      this.mesh.setMatrixAt(shown, this.matrix);
      this.mesh.setColorAt(shown, this.color.copy(this.base).multiplyScalar(level));
      shown++;
    }
    this.mesh.count = shown;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /** No rings (the board went away). */
  clear(): void {
    for (const ripple of this.ripples) ripple.age = RIPPLE.life;
    this.next = 0;
    this.mesh.count = 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshBasicMaterial).dispose();
  }
}
