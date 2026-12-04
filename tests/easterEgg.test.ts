import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { Box3, Mesh, Texture, Vector3, type MeshStandardMaterial, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EASTER_KEY, EGG, HATCH, crackGlow, crackStage, eggState, hatchPose, readEggHatched, rollWear, saveEggHatched } from '../src/core/easterEgg.ts';
import { RULES } from '../src/core/achievements.ts';
import { MESSAGES, type MessageKey } from '../src/core/i18n.ts';
import { EGG_PARTS, PropPhysics } from '../src/world/PropPhysics.ts';
import { rayHitsBox } from '../src/world/reveal.ts';

async function load(file: string): Promise<Object3D> {
  const data = await readFile(new URL(`../public/models/${file}`, import.meta.url));
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'EXT_texture_webp', loadTexture: () => Promise.resolve(new Texture()) }));
  return (await loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '')).scene;
}

const memory = () => {
  const store = new Map<string, string>();
  return { store, getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value) };
};

/** The game's camera looks along -(1, 0.95, 1) (the viewer's ROOM_VIEW). */
const TO_CAMERA = new Vector3(1, 0.95, 1).normalize();
/** The room's box: the platform under it up to the top of its two walls. */
const ROOM = { min: { x: -3.08, y: -0.12, z: -3.08 }, max: { x: 3.0, y: 3.5, z: 3.0 } };

test('easter.glb: the egg, its two halves and the silver board, small enough to load with the outside', async () => {
  const bytes = (await stat(new URL('../public/models/easter.glb', import.meta.url))).size;
  assert.ok(bytes < 180_000, `${bytes} bytes`);
  const scene = await load('easter.glb');
  scene.updateMatrixWorld(true);
  const spot = scene.getObjectByName('EasterEgg_Spot')!;
  assert.ok(spot, 'the spot');
  assert.equal(spot.userData.kicks, EGG.kicks);
  const [height, radius] = spot.userData.egg as number[];
  const egg = scene.getObjectByName('EasterEgg') as Mesh;
  const box = new Box3().setFromObject(egg);
  assert.ok(Math.abs(box.min.y) < 0.01 && Math.abs(box.max.y - height) < 0.01, 'its base on the ground, as tall as said');
  assert.ok(box.max.x < radius * 1.2 && box.max.x > radius * 0.9, 'as wide as said');
  // Wider below its middle than above it, like an egg.
  const position = egg.geometry.getAttribute('position');
  let low = 0;
  let high = 0;
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getZ(i));
    if (position.getY(i) < height / 2) low = Math.max(low, r);
    else high = Math.max(high, r);
  }
  assert.ok(low > high, 'wider at the bottom');
  assert.ok(egg.geometry.getAttribute('uv'), 'UVs for the painted pattern');
  for (const name of ['EasterShell_Bottom', 'EasterShell_Top']) {
    const shell = scene.getObjectByName(name)!;
    assert.ok(shell, name);
    // Two materials: loaded as a group of one mesh each.
    const materials: string[] = [];
    shell.traverse((object) => {
      if (object instanceof Mesh) materials.push((object.material as MeshStandardMaterial).name);
    });
    assert.deepEqual(materials.sort(), ['EasterEggInside', 'EasterEggShell'], `${name}: outside and inside`);
  }
  const board = scene.getObjectByName('SilverHoverboard')!;
  for (const name of ['Hoverboard_Foot_front', 'Hoverboard_Foot_back']) assert.ok(board.getObjectByName(name), name);
  const jets = [0, 1, 2, 3].map((i) => board.getObjectByName(`Hoverboard_Jet_${i}`)!);
  assert.ok(jets.every(Boolean), 'four jets');
  const front = board.getObjectByName('Hoverboard_Foot_front')!.getWorldPosition(new Vector3());
  assert.ok(front.z > 0, 'its nose towards +Z, like the snow board');
  for (const jet of jets) assert.ok(jet.getWorldPosition(new Vector3()).y < -0.05, 'the jets under the deck');
});

test('the egg stands behind the room\'s back corner, where the game\'s camera cannot see it', async () => {
  const scene = await load('easter.glb');
  scene.updateMatrixWorld(true);
  const spot = scene.getObjectByName('EasterEgg_Spot')!.getWorldPosition(new Vector3());
  const [height, radius] = scene.getObjectByName('EasterEgg_Spot')!.userData.egg as number[];
  assert.ok(spot.x < ROOM.min.x - radius && spot.z < ROOM.min.z - radius, 'outside the room, past both back walls');
  assert.ok(Math.abs(spot.y + 0.12) < 1e-6, 'on the outside ground');
  // Every point of its outline, from its foot to its top, is hidden by the room.
  for (let k = 0; k <= 8; k++) {
    const angle = (k / 8) * Math.PI * 2;
    for (const up of [0.1, 0.5, 0.95]) {
      const point = { x: spot.x + Math.cos(angle) * radius, y: spot.y + height * up, z: spot.z + Math.sin(angle) * radius };
      assert.ok(rayHitsBox(point, TO_CAMERA, ROOM), `hidden at ${angle.toFixed(2)} rad, ${up} up`);
    }
  }
});

test('each kick cracks it more, the fifth breaks it, and broken it stays broken', () => {
  assert.equal(EGG.kicks, 5);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9].map(crackStage), [0, 1, 2, 3, 4, 5, 5]);
  assert.deepEqual([0, 1, 4, 5].map((kicks) => eggState(kicks, false)), ['whole', 'cracked-1', 'cracked-4', 'hatched']);
  assert.equal(eggState(0, true), 'hatched');
  // Light shows through the cracks only from the third kick, brighter after.
  assert.equal(crackGlow(2), 0);
  assert.ok(crackGlow(3) > 0 && crackGlow(4) > crackGlow(3) && crackGlow(5) === 1);
  const storage = memory();
  assert.equal(readEggHatched(storage), false);
  saveEggHatched(storage);
  assert.equal(storage.store.get(EASTER_KEY), 'hatched');
  assert.equal(readEggHatched(storage), true);
  assert.equal(readEggHatched(undefined), false);
  const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  assert.equal(readEggHatched(blocked), false);
  assert.doesNotThrow(() => saveEggHatched(blocked));
});

test('the board comes out tiny, grows fast past its size and settles, rising and turning, its glow fading', () => {
  const start = hatchPose(0);
  assert.ok(Math.abs(start.scale - HATCH.start) < 1e-9 && start.lift === 0 && start.glow === 1);
  const scales = Array.from({ length: 50 }, (_, i) => hatchPose((i / 49) * HATCH.grow).scale);
  assert.ok(Math.max(...scales) > 1.02, 'overshoots a little');
  const end = hatchPose(HATCH.grow);
  assert.ok(Math.abs(end.scale - 1) < 1e-9 && Math.abs(end.lift - HATCH.rise) < 1e-9);
  assert.ok(Math.abs(end.turn - HATCH.turns * Math.PI * 2) < 1e-9);
  assert.equal(hatchPose(HATCH.glow + 1).glow, 0);
  assert.equal(hatchPose(HATCH.grow * 3).scale, 1, 'stays full size');
});

test('the egg rights itself when pushed; only kicks count, and broken halves lie still', async () => {
  const groundY = -0.12;
  const physics = await PropPhysics.load([], [], groundY);
  const spot = { x: -3.75, y: groundY, z: -3.75 };
  const upright = { x: 0, y: 0, z: 0, w: 1 };
  const egg = physics.addEggPart('egg', { position: spot, quaternion: upright });
  const kicks: { x: number; y: number; z: number }[] = [];
  physics.onEggKick = (point) => kicks.push(point);
  const from = { x: spot.x - 0.7, z: spot.z };
  const foot = { x: spot.x - 0.3, y: groundY + 0.27, z: spot.z };
  // A punch moves it but does not crack it; a kick does, once per blow.
  assert.equal(physics.strike(from, { ...foot, y: groundY + 0.6 }, { x: 1, z: 0 }, 1, false), 1);
  assert.equal(kicks.length, 0);
  for (let t = 0; t < 4; t += 1 / 60) physics.step(1 / 60, undefined);
  const now = physics.eggPose(egg).position;
  const reach = { x: now.x - 0.3, y: groundY + 0.27, z: now.z };
  assert.equal(physics.strike({ x: now.x - 0.7, z: now.z }, reach, { x: 1, z: 0 }, 1, true), 1);
  assert.equal(kicks.length, 1);
  // A full kick only rolls the heavy egg a little, and it ends up standing.
  for (let t = 0; t < 8; t += 1 / 60) physics.step(1 / 60, undefined);
  const pose = physics.eggPose(egg);
  const q = pose.quaternion;
  const upY = 1 - 2 * (q.x * q.x + q.z * q.z);
  assert.ok(upY > 0.97, `upright (${upY.toFixed(3)})`);
  assert.ok(Math.abs(pose.position.y - groundY) < 0.03, `standing on its base (${pose.position.y.toFixed(3)})`);
  assert.ok(Math.hypot(pose.position.x - spot.x, pose.position.z - spot.z) < 4, 'not sent flying');
  // Restablecer puts it back on its spot.
  physics.reset();
  assert.ok(Math.hypot(physics.eggPose(egg).position.x - spot.x, physics.eggPose(egg).position.z - spot.z) < 1e-6);
  // Broken: the halves fly off and come to rest on the ground, the bottom like a bowl.
  physics.removeEggPart(egg);
  const bottom = physics.addEggPart('bottom', { position: spot, quaternion: upright }, { x: 0.8, y: 1.2, z: 0 }, { x: 0, y: 0, z: 2 });
  const top = physics.addEggPart('top', { position: spot, quaternion: upright }, { x: 1.6, y: 4.2, z: 1.4 }, { x: 7, y: 3, z: 0 });
  for (let t = 0; t < 12; t += 1 / 60) physics.step(1 / 60, undefined);
  assert.equal(physics.active, false, 'both asleep');
  const bowl = physics.eggPose(bottom).quaternion;
  assert.ok(1 - 2 * (bowl.x * bowl.x + bowl.z * bowl.z) > 0.9, 'the bottom half upright');
  assert.ok(physics.eggPose(top).position.y > groundY - 0.05, 'the top half above the ground');
  assert.equal(EGG_PARTS.egg.low < EGG_PARTS.egg.spheres[0][1], true, 'weight below the lower ball\'s middle');
});

test('the easter egg sticker opens the album\'s fourth section and is earned when the egg breaks', () => {
  assert.equal(RULES['easter-egg']({ easter: 'cracked-4' }, { signs: [] }), false);
  assert.equal(RULES['easter-egg']({ easter: 'hatched' }, { signs: [] }), true);
  for (const language of ['es', 'en'] as const) {
    for (const key of ['stamps.easter-egg.name', 'stamps.easter-egg.hint', 'stamps.easter-egg.how', 'album.section.extra', 'album.sectionCopy.extra', 'album.endpaper'] as MessageKey[]) {
      assert.ok(MESSAGES[language][key], `${language} ${key}`);
    }
  }
});

test('moving the egg wears it too, far more slowly than kicking it', () => {
  // Breaking it by moving it takes EGG.kicks × EGG.roll metres: much longer than five kicks.
  assert.ok(EGG.roll >= 5);
  // Pushed along at walking speed for a second: 1.6 m wears a fifth of a kick.
  let wear = 0;
  for (let k = 0; k < 60; k++) wear += rollWear(1.6 / 60, 0, 1 / 60);
  assert.ok(Math.abs(wear - 1.6 / EGG.roll) < 1e-9);
  // Walking it the whole way breaks it, the same as five kicks.
  let walked = 0;
  for (let k = 0; k < EGG.kicks * EGG.roll * 60 / 1.6 + 1; k++) walked += rollWear(0, 1.6 / 60, 1 / 60);
  assert.equal(crackStage(walked), EGG.kicks);
  // Wobbling in place as it rights itself wears nothing, and neither does being put back by Restablecer.
  assert.equal(rollWear(0.001, 0.001, 1 / 60), 0);
  assert.equal(rollWear(3, 2, 1 / 60), 0);
  assert.equal(rollWear(0.05, 0, 0), 0);
});
