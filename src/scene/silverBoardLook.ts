import { CanvasTexture, Mesh, MeshStandardMaterial, PMREMGenerator, SRGBColorSpace, type Object3D, type Texture, type WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** The silver hoverboard's neon (its edge line and the jets underneath): electric blue. */
export const SILVER_NEON = '#2ad4ff';

/** A small seeded random generator (mulberry32), so the circuit is the same on every visit. */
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

/**
 * The deck's top (u across, v from nose to tail): brushed silver with circuit traces etched in a darker grey (straight
 * runs that turn at 45°, ending in pads and vias), and the same traces, a few of them lit, as the glow map.
 */
export function paintCircuit(width = 256, height = 712): { map: HTMLCanvasElement; glow: HTMLCanvasElement } {
  const map = document.createElement('canvas');
  const glow = document.createElement('canvas');
  map.width = glow.width = width;
  map.height = glow.height = height;
  const ctx = map.getContext('2d')!;
  const light = glow.getContext('2d')!;
  const random = seeded(2027);
  // Brushed metal: a light grey with fine lengthwise streaks.
  const base = ctx.createLinearGradient(0, 0, width, 0);
  base.addColorStop(0, '#8d939c');
  base.addColorStop(0.5, '#b8bec6');
  base.addColorStop(1, '#878d97');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 420; i++) {
    const x = random() * width;
    ctx.strokeStyle = `rgba(${random() < 0.5 ? '255,255,255' : '90,96,108'},${0.05 + random() * 0.1})`;
    ctx.lineWidth = 0.6 + random();
    ctx.beginPath();
    ctx.moveTo(x, random() * height);
    ctx.lineTo(x + (random() - 0.5) * 2, random() * height);
    ctx.stroke();
  }
  light.fillStyle = '#000';
  light.fillRect(0, 0, width, height);
  // A grip panel down the middle: a slightly darker inset with a thin border.
  const inset = 26;
  ctx.fillStyle = 'rgba(40,46,58,0.16)';
  ctx.fillRect(inset, 60, width - 2 * inset, height - 120);
  ctx.strokeStyle = 'rgba(30,36,48,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, 60, width - 2 * inset, height - 120);
  // Traces: runs along the deck that step sideways at 45°, with a pad at each end.
  const grid = 14;
  const lanes = Math.floor((width - 2 * inset) / grid) - 1;
  for (let i = 0; i < 26; i++) {
    let x = inset + grid * (1 + Math.floor(random() * lanes));
    let y = 70 + random() * (height - 140);
    const points: [number, number][] = [[x, y]];
    const steps = 2 + Math.floor(random() * 4);
    const down = random() < 0.5 ? 1 : -1;
    for (let s = 0; s < steps; s++) {
      y += down * (20 + random() * 80);
      points.push([x, y]);
      if (random() < 0.6) {
        const side = random() < 0.5 ? -1 : 1;
        const nx = Math.min(width - inset - grid, Math.max(inset + grid, x + side * grid));
        y += down * Math.abs(nx - x);
        x = nx;
        points.push([x, y]);
      }
    }
    if (points.some(([, py]) => py < 64 || py > height - 64)) continue;
    const lit = random() < 0.3;
    for (const [context, color, widthLine] of [[ctx, 'rgba(48,54,66,0.85)', 2.2], [ctx, 'rgba(255,255,255,0.35)', 0.8], ...(lit ? [[light, SILVER_NEON, 2.4]] : [])] as [CanvasRenderingContext2D, string, number][]) {
      context.strokeStyle = color;
      context.lineWidth = widthLine;
      context.lineJoin = 'round';
      context.beginPath();
      points.forEach(([px, py], k) => (k ? context.lineTo(px, py) : context.moveTo(px, py)));
      context.stroke();
    }
    for (const [px, py] of [points[0], points[points.length - 1]]) {
      ctx.fillStyle = 'rgba(48,54,66,0.9)';
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8ebef';
      ctx.beginPath();
      ctx.arc(px, py, 1.5, 0, Math.PI * 2);
      ctx.fill();
      if (lit) {
        light.fillStyle = SILVER_NEON;
        light.beginPath();
        light.arc(px, py, 3.6, 0, Math.PI * 2);
        light.fill();
      }
    }
  }
  // Chevrons at the nose and tail, etched.
  for (const [y, turn] of [[30, 1], [height - 30, -1]] as const) {
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = 'rgba(40,46,58,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 34, y + turn * (k * 9 + 10));
      ctx.lineTo(width / 2, y + turn * k * 9);
      ctx.lineTo(width / 2 + 34, y + turn * (k * 9 + 10));
      ctx.stroke();
    }
  }
  return { map, glow };
}

let environment: Texture | undefined;

/**
 * Dresses the silver hoverboard: the painted circuit on the deck, a small room reflection for its metal (a flat metal
 * face with nothing to mirror looks black), and its neon edge and jets in electric blue. Returns the materials whose
 * glow the viewer drives (the jets pulse with the speed).
 */
export function dressSilverBoard(board: Object3D, renderer: WebGLRenderer | undefined): { jets: MeshStandardMaterial[]; neon: MeshStandardMaterial[] } {
  if (!environment && renderer) {
    const generator = new PMREMGenerator(renderer);
    environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    generator.dispose();
  }
  const { map, glow } = paintCircuit();
  const jets: MeshStandardMaterial[] = [];
  const neon: MeshStandardMaterial[] = [];
  board.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials as MeshStandardMaterial[]) {
      const name = material.name;
      if (name.startsWith('SilverDeck')) {
        material.map = new CanvasTexture(map);
        material.map.colorSpace = SRGBColorSpace;
        material.map.flipY = false;
        material.map.anisotropy = 4;
        material.emissiveMap = new CanvasTexture(glow);
        material.emissiveMap.colorSpace = SRGBColorSpace;
        material.emissiveMap.flipY = false;
        material.emissive.set('#ffffff');
        material.emissiveIntensity = 1.2;
        material.color.set('#ffffff');
        material.metalness = 0.9;
        material.roughness = 0.36;
      }
      if (name.startsWith('SilverNeon')) {
        material.color.set(SILVER_NEON);
        material.emissive.set(SILVER_NEON);
        material.emissiveIntensity = 2.2;
        neon.push(material);
      }
      if (name.startsWith('SilverJet') && !name.startsWith('SilverJetCup')) {
        material.color.set(SILVER_NEON);
        material.emissive.set(SILVER_NEON);
        material.emissiveIntensity = 2.6;
        jets.push(material);
      }
      if (environment && (name.startsWith('SilverDeck') || name.startsWith('SilverBelly') || name.startsWith('SilverEdge') || name.startsWith('SilverJetCup'))) {
        material.envMap = environment;
        material.envMapIntensity = name.startsWith('SilverDeck') ? 0.55 : 0.75;
      }
      material.needsUpdate = true;
    }
  });
  return { jets, neon };
}
