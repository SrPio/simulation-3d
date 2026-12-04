import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOARD, SILVER_BOARD, SNOW_BOARD, boardAt, boardSpeed, boardStep, deckHeight, riseStep, type BoardWorld } from '../src/world/boardDrive.ts';
import { BOARD_CHOICE_KEY, availableBoards, pickBoard, readBoardChoice, saveBoardChoice } from '../src/core/hoverboard.ts';
import { RUN_SPEED } from '../src/character/CharacterController.ts';
import { DRIVE, NITRO } from '../src/world/chairDrive.ts';
import { RIPPLE, rippleLevel, rippleRadius } from '../src/scene/HoverRipples.ts';
import { RULES } from '../src/core/achievements.ts';

const open: BoardWorld = { boxes: [], floor: { minX: -500, maxX: 500, minZ: -500, maxZ: 500 }, ground: () => 0 };
const ride = (state: ReturnType<typeof boardAt>, input: { x: number; z: number }, seconds: number, spec = SILVER_BOARD) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    boardStep(state, input, 1 / 60, open, spec);
    riseStep(state, 1 / 60, spec);
  }
};

test('the snow board keeps its numbers; the silver one floats higher with a softer bob', () => {
  assert.equal(BOARD, SNOW_BOARD);
  assert.equal(SNOW_BOARD.mount, SNOW_BOARD.hover, 'the snow board is at its height at once');
  assert.equal(SNOW_BOARD.riseTime, 0);
  assert.ok(SILVER_BOARD.hover > SNOW_BOARD.hover * 2);
  assert.ok(SILVER_BOARD.bob > SNOW_BOARD.bob && SILVER_BOARD.bob < 0.04, 'a small bob');
  assert.ok(SILVER_BOARD.bobRate < SNOW_BOARD.bobRate, 'slow and smooth');
  assert.equal(SILVER_BOARD.mount, SNOW_BOARD.hover, 'landed on at the snow board\'s height, like getting on it');
});

test('the silver board is much faster than running and than the office chair, even with its nitro', () => {
  const state = boardAt(0, 0, 0);
  ride(state, { x: 0, z: 1 }, 6);
  const top = boardSpeed(state);
  assert.ok(top > SILVER_BOARD.maxSpeed * 0.95 && top <= SILVER_BOARD.maxSpeed + 1e-6, `top speed ${top.toFixed(2)}`);
  assert.ok(top > RUN_SPEED * 2.5, 'far faster than running');
  assert.ok(top > DRIVE.maxSpeed * 2 && top > NITRO.maxSpeed * 1.3, 'faster than the chair and its nitro');
  const snow = boardAt(0, 0, 0);
  for (let t = 0; t < 6; t += 1 / 60) boardStep(snow, { x: 0, z: 1 }, 1 / 60, open);
  assert.ok(top > boardSpeed(snow) * 1.6, 'and than the snow board');
});

test('it holds its line better than the snow board in a hard turn', () => {
  const drift = (spec: typeof SNOW_BOARD | typeof SILVER_BOARD) => {
    const state = boardAt(0, 0, 0, spec.maxSpeed * 0.7);
    let most = 0;
    for (let t = 0; t < 1.2; t += 1 / 60) {
      boardStep(state, { x: 1, z: 0 }, 1 / 60, open, spec);
      most = Math.max(most, Math.abs(state.slide) / Math.max(boardSpeed(state), 1e-6));
    }
    return most;
  };
  assert.ok(drift(SILVER_BOARD) < drift(SNOW_BOARD), 'less sideways slide for its speed');
});

test('getting on, it lands at the snow board\'s height and rises smoothly to its hover, then bobs a little', () => {
  const state = boardAt(0, 0, 0);
  assert.ok(Math.abs(deckHeight(state, true, SILVER_BOARD) - SILVER_BOARD.mount) < 1e-9, 'starts at the mounting height');
  const heights: number[] = [];
  for (let t = 0; t < SILVER_BOARD.riseTime + 0.2; t += 1 / 60) {
    riseStep(state, 1 / 60, SILVER_BOARD);
    heights.push(deckHeight(state, true, SILVER_BOARD));
  }
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i] >= heights[i - 1] - 1e-9, 'only rises');
  assert.ok(Math.abs(heights.at(-1)! - SILVER_BOARD.hover) < 1e-9, 'reaches its hover');
  // Gently: never more than a few centimetres a frame.
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i] - heights[i - 1] < 0.02);
  const bobs: number[] = [];
  for (let t = 0; t < 5; t += 1 / 60) {
    state.clock += 1 / 60;
    bobs.push(deckHeight(state, false, SILVER_BOARD));
  }
  const swing = Math.max(...bobs) - Math.min(...bobs);
  assert.ok(swing > SILVER_BOARD.bob && swing <= SILVER_BOARD.bob * 2 + 1e-9, `bob ${swing.toFixed(3)} m`);
  // The snow board, with no rise, is at its height at once.
  const snow = boardAt(0, 0, 0);
  riseStep(snow, 1 / 60, SNOW_BOARD);
  assert.equal(snow.rise, 1);
});

test('one board slot: the chosen board when it can be ridden, else the other; the snow one only at Christmas', () => {
  assert.deepEqual(availableBoards({ christmas: false, snow: true, silver: false }), [], 'the snow board is Christmas only');
  assert.deepEqual(availableBoards({ christmas: false, snow: true, silver: true }), ['silver']);
  assert.deepEqual(availableBoards({ christmas: true, snow: true, silver: true }), ['snow', 'silver']);
  assert.equal(pickBoard(undefined, []), undefined);
  assert.equal(pickBoard('snow', ['silver']), 'silver', 'out of season, the silver one');
  assert.equal(pickBoard('silver', ['snow', 'silver']), 'silver');
  assert.equal(pickBoard('snow', ['snow', 'silver']), 'snow');
  const store = new Map<string, string>();
  const storage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value) };
  assert.equal(readBoardChoice(storage), undefined);
  saveBoardChoice(storage, 'silver');
  assert.equal(store.get(BOARD_CHOICE_KEY), 'silver');
  assert.equal(readBoardChoice(storage), 'silver');
  store.set(BOARD_CHOICE_KEY, 'rocket');
  assert.equal(readBoardChoice(storage), undefined, 'unknown boards are ignored');
  const blocked = { getItem: (): string | null => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  assert.equal(readBoardChoice(blocked), undefined);
  assert.doesNotThrow(() => saveBoardChoice(blocked, 'snow'));
});

test('the Christmas sticker is the snow board\'s only, whatever board is in the slot', () => {
  assert.equal(RULES.hoverboard({ board: 'ready', boardKind: 'silver', boardSnow: 'locked', boardSilver: 'unlocked' }, { signs: [] }), false);
  assert.equal(RULES.hoverboard({ board: 'ready', boardKind: 'snow', boardSnow: 'unlocked' }, { signs: [] }), true);
});

test('the rings under it spread and fade, and are fainter the higher it floats', () => {
  assert.equal(rippleLevel(-0.1, 0.45), 0);
  assert.equal(rippleLevel(RIPPLE.life, 0.45), 0);
  const levels = Array.from({ length: 20 }, (_, i) => rippleLevel(RIPPLE.life * (0.2 + i * 0.04), 0.45));
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i] <= levels[i - 1] + 1e-9, 'fading');
  assert.ok(Math.max(...levels) <= RIPPLE.strength, 'discreet');
  assert.ok(rippleLevel(0.3, 1.5) < rippleLevel(0.3, 0.45), 'fainter higher up');
  assert.ok(rippleLevel(0.3, 3) > 0, 'still a hint even high up');
  assert.ok(Math.abs(rippleRadius(0) - RIPPLE.from) < 1e-9 && Math.abs(rippleRadius(RIPPLE.life) - RIPPLE.to) < 1e-9);
  assert.ok(rippleRadius(RIPPLE.life * 0.25) - RIPPLE.from > (RIPPLE.to - RIPPLE.from) * 0.4, 'quick at first');
});
