import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, Object3D, Points, PointsMaterial, Quaternion,
  SRGBColorSpace, Sprite, SpriteMaterial, Vector3, type WebGLRenderer,
} from 'three';
import { EGG, HATCH, crackGlow, crackStage, hatchPose } from '../core/easterEgg.ts';
import type { EggPart, EggPartKind, PropPhysics } from '../world/PropPhysics.ts';
import type { BlobShadows } from './BlobShadows.ts';
import { SILVER_NEON, dressSilverBoard } from './silverBoardLook.ts';

type Pose = { position: Vector3; quaternion: Quaternion };

/** What easter.glb holds: where the egg stands, its size and break line, the egg, its two halves and the silver board. */
export type EasterParts = {
  spot: Vector3;
  height: number;
  radius: number;
  /** The zigzag the egg breaks along: its middle angle from the bottom (rad), the zigzag's size (rad) and its crests. */
  cut: [number, number, number];
  egg: Mesh;
  bottom: Object3D;
  top: Object3D;
  board: Object3D;
};

/** Reads easter.glb's scene. */
export function takeEaster(scene: Object3D): EasterParts | undefined {
  scene.updateMatrixWorld(true);
  const spot = scene.getObjectByName('EasterEgg_Spot');
  const egg = scene.getObjectByName('EasterEgg');
  const bottom = scene.getObjectByName('EasterShell_Bottom');
  const top = scene.getObjectByName('EasterShell_Top');
  const board = scene.getObjectByName('SilverHoverboard');
  if (!spot || !(egg instanceof Mesh) || !bottom || !top || !board) return undefined;
  const extras = spot.userData as { egg?: number[]; cut?: number[] };
  return {
    spot: spot.getWorldPosition(new Vector3()),
    height: extras.egg?.[0] ?? 0.75,
    radius: extras.egg?.[1] ?? 0.275,
    cut: [extras.cut?.[0] ?? 1.72, extras.cut?.[1] ?? 0.16, extras.cut?.[2] ?? 7],
    egg, bottom, top, board,
  };
}

/** A small seeded random generator (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The egg's texture: u round it (one canvas width), v down from its top (the glTF convention, flipY off). */
const SIZE = { width: 1024, height: 512 };
const CRACK_DARK = '#2e1824';
const CRACK_GLOW = '#ffd27a';
/** How far round from the side facing the camera a crack may start (radians). */
const VISIBLE_SIDE = Math.PI / 3;

/** A crack: a polyline in canvas pixels, its width at the start (it tapers) and the stage it came with. */
type Crack = { points: [number, number][]; width: number };

/** Paints the easter pattern: pastel bands of zigzags, dots, waves and little flowers round the egg (seamless round it). */
function paintPattern(ctx: CanvasRenderingContext2D): void {
  const { width: W, height: H } = SIZE;
  const y = (up: number) => (1 - up) * H;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  // Pink background (the bands, dots and flowers keep their colours over it).
  sky.addColorStop(0, '#ffb3d6');
  sky.addColorStop(0.35, '#ff9fcb');
  sky.addColorStop(1, '#f98cbf');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // A pink band with zigzag edges near the bottom.
  const zigzag = (bottom: number, top: number, teeth: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    const step = W / teeth;
    ctx.moveTo(0, y(top));
    for (let k = 0; k <= teeth; k++) {
      ctx.lineTo(k * step, y(top));
      ctx.lineTo(k * step + step / 2, y(top) - 10);
    }
    ctx.lineTo(W, y(bottom));
    for (let k = teeth; k >= 0; k--) {
      ctx.lineTo(k * step + step / 2, y(bottom) + 10);
      ctx.lineTo(k * step, y(bottom));
    }
    ctx.closePath();
    ctx.fill();
  };
  zigzag(0.12, 0.2, 18, '#ff9ec7');
  const dots = (up: number, count: number, radius: number, color: string, shift = 0) => {
    ctx.fillStyle = color;
    for (let k = 0; k < count; k++) {
      ctx.beginPath();
      ctx.arc((k + 0.5 + shift) * W / count, y(up), radius, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  dots(0.28, 24, 9, '#ffcf4d');
  // A violet band with a white wave and white dots.
  ctx.fillStyle = '#a98cf0';
  ctx.fillRect(0, y(0.52), W, y(0.38) - y(0.52));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 4) ctx.lineTo(x, y(0.45) + Math.sin(x / W * Math.PI * 2 * 9) * 12);
  ctx.stroke();
  dots(0.405, 18, 4, '#ffffff', 0.25);
  dots(0.495, 18, 4, '#ffffff', 0.75);
  // Little flowers: five petals round a yellow middle.
  for (let k = 0; k < 14; k++) {
    const cx = (k + 0.5) * W / 14;
    const cy = y(0.6);
    ctx.fillStyle = '#ff7fae';
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd84d';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  zigzag(0.68, 0.74, 22, '#ffd35c');
  dots(0.83, 16, 5, '#ffffff');
  dots(0.92, 9, 4, '#ffffff', 0.5);
}

/**
 * The easter egg behind the room. Every kick adds cracks that branch out from where the foot touched it (dark lines with
 * a light chipped edge, painted on its texture); from the third kick warm light shows through them, and the fourth
 * starts the zigzag it will break along. The fifth breaks it: the halves fly apart (bodies of their own, `PropPhysics`)
 * and the silver hoverboard comes out of its middle, tiny, growing fast while it turns and rises in a burst of blue
 * light and sparkles, then floats there bobbing until the character walks away. Broken on an earlier visit, only the
 * halves lie where it stood.
 */
export class EasterEggView {
  readonly root = new Group();
  readonly parts: EasterParts;
  private readonly canvas = document.createElement('canvas');
  private readonly glowCanvas = document.createElement('canvas');
  private readonly pattern = document.createElement('canvas');
  private readonly map: CanvasTexture;
  private readonly glowMap: CanvasTexture;
  private readonly shell: MeshStandardMaterial;
  private readonly cracks: Crack[] = [];
  private stage = 0;
  private cutDrawn = 0;
  private readonly shadows: BlobShadows | undefined;
  private readonly shadowStart: number;
  private readonly meshes: Record<EggPartKind, Object3D>;
  private readonly board: Object3D;
  private readonly boardJets: MeshStandardMaterial[];
  private readonly halo: Sprite;
  private readonly sparkles: Points;
  private readonly sparkleSpeed: Float32Array;
  /** Seconds since the egg broke (undefined while whole or broken on an earlier visit), and the board's place. */
  private hatchTime: number | undefined;
  private boardBase = new Vector3();
  private boardShrink = 0;
  private boardState: 'none' | 'out' | 'floating' | 'leaving' | 'gone' = 'none';
  private shakeTime = 0;
  private clock = 0;

  constructor(parts: EasterParts, options: { renderer?: WebGLRenderer; shadows?: BlobShadows; shadowStart: number; hatched: boolean }) {
    this.parts = parts;
    this.shadows = options.shadows;
    this.shadowStart = options.shadowStart;
    this.root.name = 'EasterEgg';
    for (const canvas of [this.canvas, this.glowCanvas, this.pattern]) {
      canvas.width = SIZE.width;
      canvas.height = SIZE.height;
    }
    paintPattern(this.pattern.getContext('2d')!);
    this.map = new CanvasTexture(this.canvas);
    this.glowMap = new CanvasTexture(this.glowCanvas);
    for (const texture of [this.map, this.glowMap]) {
      texture.colorSpace = SRGBColorSpace;
      texture.flipY = false;
      texture.anisotropy = 4;
    }
    const source = parts.egg.material as MeshStandardMaterial;
    this.shell = source.clone();
    this.shell.name = 'EasterEggShell';
    this.shell.color.set('#ffffff');
    this.shell.map = this.map;
    this.shell.emissive.set('#ffffff');
    this.shell.emissiveMap = this.glowMap;
    this.shell.emissiveIntensity = 0;
    this.shell.roughness = 0.42;
    source.dispose();
    // A half has two materials, so it is loaded as a group of two meshes; the outside of each part takes the painted shell.
    const dress = (part: Object3D) => {
      part.removeFromParent();
      part.position.set(0, 0, 0);
      part.quaternion.identity();
      part.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        if ((object.material as MeshStandardMaterial).name.startsWith('EasterEggShell')) object.material = this.shell;
        object.frustumCulled = false;
      });
      this.root.add(part);
      return part;
    };
    this.meshes = { egg: dress(parts.egg), bottom: dress(parts.bottom), top: dress(parts.top) };
    this.board = parts.board;
    this.board.removeFromParent();
    // Kept in the scene, tiny and under the ground, so its shaders are compiled with the rest while loading.
    this.board.scale.setScalar(1e-4);
    this.board.position.copy(parts.spot).y -= 2;
    this.root.add(this.board);
    this.boardJets = dressSilverBoard(this.board, options.renderer).jets;
    // The burst of light round the board as it comes out, and the sparkles flying off it.
    const glow = document.createElement('canvas');
    glow.width = glow.height = 128;
    const g = glow.getContext('2d')!;
    const radial = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    radial.addColorStop(0, 'rgba(255,255,255,1)');
    radial.addColorStop(0.25, 'rgba(160,236,255,0.85)');
    radial.addColorStop(0.6, 'rgba(42,212,255,0.25)');
    radial.addColorStop(1, 'rgba(42,212,255,0)');
    g.fillStyle = radial;
    g.fillRect(0, 0, 128, 128);
    const glowTexture = new CanvasTexture(glow);
    this.halo = new Sprite(new SpriteMaterial({ map: glowTexture, blending: AdditiveBlending, depthWrite: false, transparent: true }));
    this.halo.visible = false;
    this.root.add(this.halo);
    const count = 36;
    const random = seeded(55);
    const positions = new Float32Array(count * 3);
    this.sparkleSpeed = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2;
      const up = random() * 0.9 + 0.2;
      const speed = 1.4 + random() * 2.2;
      this.sparkleSpeed.set([Math.cos(a) * speed, up * speed, Math.sin(a) * speed], i * 3);
    }
    const sparkleGeometry = new BufferGeometry();
    sparkleGeometry.setAttribute('position', new BufferAttribute(positions, 3));
    this.sparkles = new Points(sparkleGeometry, new PointsMaterial({ map: glowTexture, size: 0.16, color: '#ffffff', blending: AdditiveBlending, depthWrite: false, transparent: true }));
    this.sparkles.visible = false;
    this.sparkles.frustumCulled = false;
    this.root.add(this.sparkles);
    if (options.hatched) {
      // Broken on an earlier visit: cracks all over the halves and the zigzag they broke along.
      const scatter = seeded(7);
      for (let k = 0; k < 6; k++) this.addCracks(scatter(), 0.2 + scatter() * 0.6, 3, 300 + k);
      this.stage = EGG.kicks;
      this.cutDrawn = 1;
    }
    this.repaint();
    this.meshes.egg.visible = !options.hatched;
    this.meshes.bottom.visible = this.meshes.top.visible = options.hatched;
    this.placeAtRest();
  }

  /** Where each part lies at rest (its mesh's base and turn): the egg standing on the spot; after it broke, the bottom
   * half like a bowl on the spot and the top half upturned beside it. */
  restPose(kind: EggPartKind): Pose {
    const spot = this.parts.spot;
    if (kind === 'top') {
      // Upturned on its dome: the dome's top (the egg's top) on the ground, so the base is the egg's height above it.
      return { position: new Vector3(spot.x + 0.62, spot.y + this.parts.height, spot.z + 0.28), quaternion: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI) };
    }
    return { position: spot.clone(), quaternion: new Quaternion() };
  }

  private placeAtRest(): void {
    // Every part (the hidden ones too, so the halves start from where they lie if the physics never loads).
    for (const kind of ['egg', 'bottom', 'top'] as EggPartKind[]) {
      const pose = this.restPose(kind);
      this.meshes[kind].position.copy(pose.position);
      this.meshes[kind].quaternion.copy(pose.quaternion);
    }
    this.syncShadows();
  }

  /** The egg's radius (m). */
  get radius(): number {
    return this.parts.radius;
  }

  /** The middle of the egg as it stands now (where the board comes out). */
  middle(): Vector3 {
    const egg = this.meshes.egg;
    return new Vector3(0, this.parts.height / 2, 0).applyQuaternion(egg.quaternion).add(egg.position);
  }

  /** The egg's mesh pose now. */
  eggPose(): Pose {
    return { position: this.meshes.egg.position.clone(), quaternion: this.meshes.egg.quaternion.clone() };
  }

  /**
   * A kick reached the egg at `point` (world): new cracks branch out from there, turned towards `toCamera` (world) by
   * as much as it takes to keep them within VISIBLE_SIDE of the side facing it, since a kick from behind the egg would
   * otherwise crack only the side nobody can see.
   */
  crack(point: Vector3, kicks: number, toCamera?: Vector3): void {
    const stage = crackStage(kicks);
    if (stage <= this.stage || stage >= EGG.kicks) {
      this.stage = Math.max(this.stage, stage);
      return;
    }
    const egg = this.meshes.egg;
    egg.updateMatrixWorld(true);
    const local = egg.worldToLocal(point.clone());
    let angle = Math.atan2(local.x, local.z);
    if (toCamera) {
      const facing = egg.worldToLocal(egg.getWorldPosition(new Vector3()).add(toCamera));
      const front = Math.atan2(facing.x, facing.z);
      const off = Math.atan2(Math.sin(angle - front), Math.cos(angle - front));
      angle = front + Math.max(-VISIBLE_SIDE, Math.min(VISIBLE_SIDE, off));
    }
    const u = ((angle / (Math.PI * 2)) % 1 + 1) % 1;
    const v = Math.min(0.92, Math.max(0.08, local.y / this.parts.height));
    this.stage = stage;
    this.addCracks(u, v, stage, stage);
    // The fourth kick starts the zigzag it will break along, round from where the foot hit.
    if (stage >= EGG.kicks - 1) this.cutDrawn = 0.55;
    this.repaint();
    this.shakeTime = 0.45;
  }

  /** Cracks branching out from (u, v) (v up the egg), more and longer at later stages. */
  private addCracks(u: number, v: number, stage: number, seed: number): void {
    const random = seeded(1000 + seed * 7919);
    const x = u * SIZE.width;
    const y = (1 - v) * SIZE.height;
    const branches = 2 + stage;
    const reach = 90 + stage * 70;
    const walk = (fromX: number, fromY: number, angle: number, length: number, width: number, depth: number) => {
      const points: [number, number][] = [[fromX, fromY]];
      let px = fromX;
      let py = fromY;
      let a = angle;
      let travelled = 0;
      while (travelled < length) {
        const step = 10 + random() * 14;
        a += (random() - 0.5) * 1.1;
        px += Math.cos(a) * step;
        py += Math.sin(a) * step;
        travelled += step;
        points.push([px, py]);
        if (depth < 2 && random() < 0.16) walk(px, py, a + (random() < 0.5 ? -1 : 1) * (0.6 + random() * 0.6), (length - travelled) * 0.55, width * 0.6, depth + 1);
      }
      this.cracks.push({ points, width });
    };
    for (let k = 0; k < branches; k++) walk(x, y, (k / branches) * Math.PI * 2 + random() * 0.8, reach * (0.6 + random() * 0.7), 9, 0);
  }

  private repaint(): void {
    const { width: W, height: H } = SIZE;
    const ctx = this.canvas.getContext('2d')!;
    const glow = this.glowCanvas.getContext('2d')!;
    ctx.drawImage(this.pattern, 0, 0);
    glow.fillStyle = '#000';
    glow.fillRect(0, 0, W, H);
    const lines: Crack[] = [...this.cracks];
    if (this.cutDrawn > 0) {
      // The zigzag the egg breaks along (v up the egg = (1 - cos θ) / 2).
      const [middle, size, teeth] = this.parts.cut;
      const points: [number, number][] = [];
      const steps = 220;
      const span = Math.round(steps * this.cutDrawn);
      const start = this.cracks[0] ? Math.round((this.cracks[0].points[0][0] / W) * steps - span / 2) : 0;
      for (let k = start; k <= start + span; k++) {
        const phi = (k / steps) * Math.PI * 2;
        const wave = ((phi / (Math.PI * 2)) * teeth % 1 + 1) % 1;
        const theta = middle + size * (Math.abs(wave * 2 - 1) * 2 - 1);
        points.push([(k / steps) * W, (1 - (1 - Math.cos(theta)) / 2) * H]);
      }
      lines.push({ points, width: 6 });
    }
    for (const shift of [-W, 0, W]) {
      for (const crack of lines) {
        const { points } = crack;
        for (let k = 1; k < points.length; k++) {
          const width = Math.max(1.6, crack.width * (1 - k / (points.length + 2)));
          const [ax, ay] = points[k - 1];
          const [bx, by] = points[k];
          // The chipped edge: a pale line just below the dark one.
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = Math.max(1.2, width * 0.5);
          ctx.beginPath();
          ctx.moveTo(ax + shift + 2, ay + 2.8);
          ctx.lineTo(bx + shift + 2, by + 2.8);
          ctx.stroke();
          ctx.strokeStyle = CRACK_DARK;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ax + shift, ay);
          ctx.lineTo(bx + shift, by);
          ctx.stroke();
          glow.strokeStyle = CRACK_GLOW;
          glow.lineWidth = Math.max(1, width * 0.45);
          glow.lineCap = 'round';
          glow.beginPath();
          glow.moveTo(ax + shift, ay);
          glow.lineTo(bx + shift, by);
          glow.stroke();
        }
      }
    }
    this.map.needsUpdate = true;
    this.glowMap.needsUpdate = true;
    this.shell.emissiveIntensity = this.meshes?.egg.visible === false ? 0 : crackGlow(this.stage) * 1.4;
  }

  /**
   * The fifth kick: the egg is gone (its halves take over at `halves`), the board comes out of its middle. With reduced
   * motion the board is at once full size where it ends up, without the burst.
   */
  hatch(reducedMotion: boolean): void {
    const middle = this.middle();
    this.meshes.egg.visible = false;
    this.meshes.bottom.visible = this.meshes.top.visible = true;
    this.cutDrawn = 1;
    this.stage = EGG.kicks;
    this.repaint();
    this.shell.emissiveIntensity = 0;
    this.boardBase.copy(middle);
    this.board.visible = true;
    this.boardState = 'out';
    this.hatchTime = reducedMotion ? HATCH.grow + HATCH.glow : 0;
    this.halo.visible = !reducedMotion;
    this.sparkles.visible = !reducedMotion;
    const positions = this.sparkles.geometry.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < positions.count; i++) positions.setXYZ(i, middle.x, middle.y, middle.z);
    positions.needsUpdate = true;
  }

  /** Where the floating board is (for the viewer's board in phase B), or undefined once it has gone. */
  get floatingBoard(): Object3D | undefined {
    return this.boardState === 'out' || this.boardState === 'floating' ? this.board : undefined;
  }

  /** Takes the floating board away at once (the character got on it). */
  takeBoard(): void {
    this.board.visible = false;
    this.halo.visible = false;
    this.sparkles.visible = false;
    this.boardState = 'gone';
  }

  /** Each part's mesh follows its body. */
  sync(physics: PropPhysics | undefined): void {
    if (physics) {
      for (const part of physics.eggParts as EggPart[]) {
        const pose = physics.eggPose(part);
        const mesh = this.meshes[part.kind];
        mesh.position.set(pose.position.x, pose.position.y, pose.position.z);
        mesh.quaternion.set(pose.quaternion.x, pose.quaternion.y, pose.quaternion.z, pose.quaternion.w);
      }
    }
    this.syncShadows();
  }

  private syncShadows(): void {
    if (!this.shadows) return;
    const sizes: Record<EggPartKind, number> = { egg: 0.78, bottom: 0.66, top: 0.5 };
    (['egg', 'bottom', 'top'] as EggPartKind[]).forEach((kind, index) => {
      const mesh = this.meshes[kind];
      if (!mesh.visible) {
        this.shadows!.hide(this.shadowStart + index);
        return;
      }
      const middle = new Vector3(0, kind === 'top' ? 0.6 : 0.3, 0).applyQuaternion(mesh.quaternion).add(mesh.position);
      const size = sizes[kind];
      this.shadows!.set(this.shadowStart + index, middle.x, middle.z, 0, size, size, 0.45);
    });
  }

  /** The kicked egg's shiver, the board coming out and floating, and its going once the character is `leave` away. */
  update(delta: number, character: { x: number; z: number } | undefined, reducedMotion: boolean): void {
    this.clock += delta;
    if (this.shakeTime > 0 && this.meshes.egg.visible) {
      this.shakeTime = Math.max(0, this.shakeTime - delta);
      // A quick glow pulse with each kick on top of the cracks' glow.
      this.shell.emissiveIntensity = crackGlow(this.stage) * 1.4 + (reducedMotion ? 0 : this.shakeTime * 1.6 * (this.stage >= EGG.kicks - 1 ? 1.5 : 0.6));
    }
    if (this.hatchTime === undefined || this.boardState === 'none' || this.boardState === 'gone') return;
    this.hatchTime += delta;
    const pose = hatchPose(this.hatchTime);
    const bob = reducedMotion ? 0 : Math.sin(this.clock * 1.6) * 0.025;
    if (this.boardState === 'out' && this.hatchTime >= HATCH.grow) this.boardState = 'floating';
    if (this.boardState === 'floating' && character && Math.hypot(character.x - this.boardBase.x, character.z - this.boardBase.z) > HATCH.leave) {
      this.boardState = 'leaving';
      this.boardShrink = 0;
    }
    let scale = pose.scale;
    if (this.boardState === 'leaving') {
      this.boardShrink += delta / HATCH.shrink;
      scale *= Math.max(0, 1 - this.boardShrink);
      if (this.boardShrink >= 1) {
        this.takeBoard();
        return;
      }
    }
    this.board.scale.setScalar(Math.max(scale, 1e-3));
    this.board.position.set(this.boardBase.x, this.boardBase.y + pose.lift + bob, this.boardBase.z);
    this.board.rotation.set(Math.sin(this.clock * 1.1) * 0.04, pose.turn + (reducedMotion ? 0 : this.clock * 0.25), Math.sin(this.clock * 1.3) * 0.05);
    const glow = pose.glow;
    for (const jet of this.boardJets) jet.emissiveIntensity = 2.6 + glow * 4;
    this.halo.visible = glow > 0.01 && !reducedMotion;
    if (this.halo.visible) {
      this.halo.position.copy(this.board.position);
      this.halo.scale.setScalar(0.6 + 3.2 * Math.sin(Math.min(1, this.hatchTime / HATCH.glow) * Math.PI * 0.85));
      (this.halo.material as SpriteMaterial).opacity = Math.min(1, glow * 1.4);
    }
    this.sparkles.visible = glow > 0.01 && !reducedMotion;
    if (this.sparkles.visible) {
      const positions = this.sparkles.geometry.getAttribute('position') as BufferAttribute;
      const t = this.hatchTime;
      for (let i = 0; i < positions.count; i++) {
        positions.setXYZ(i, this.boardBase.x + this.sparkleSpeed[i * 3] * t, this.boardBase.y + this.sparkleSpeed[i * 3 + 1] * t - 2.2 * t * t, this.boardBase.z + this.sparkleSpeed[i * 3 + 2] * t);
      }
      positions.needsUpdate = true;
      const material = this.sparkles.material as PointsMaterial;
      material.opacity = glow;
      material.color.set(this.clock % 0.2 < 0.1 ? '#ffffff' : SILVER_NEON);
    }
  }

  dispose(): void {
    this.map.dispose();
    this.glowMap.dispose();
    this.shell.dispose();
    this.sparkles.geometry.dispose();
    (this.sparkles.material as PointsMaterial).dispose();
    (this.halo.material as SpriteMaterial).map?.dispose();
    (this.halo.material as SpriteMaterial).dispose();
    this.root.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
  }
}
