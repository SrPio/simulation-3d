import assert from 'node:assert/strict';
import test from 'node:test';
import { CURSOR, cursorStep, scrollStep } from '../src/home/desktop/cursorMotion.ts';

const screen = { left: 0, top: 0, right: 1280, bottom: 800 };

test('the gamepad cursor crosses the desktop in about a second at full tilt and creeps with a light push', () => {
  const full = cursorStep({ x: 0, y: 400 }, { x: 1, y: 0 }, 1, screen);
  assert.equal(full.x, CURSOR.speed);
  const light = cursorStep({ x: 0, y: 400 }, { x: 0.25, y: 0 }, 1, screen);
  assert.ok(light.x > 0 && light.x < CURSOR.speed * 0.15, `a light push is slow and precise (${light.x.toFixed(0)} px/s)`);
  // Diagonals keep the stick's direction.
  const diagonal = cursorStep({ x: 400, y: 400 }, { x: 0.5, y: 0.5 }, 0.1, screen);
  assert.ok(Math.abs((diagonal.x - 400) - (diagonal.y - 400)) < 1e-9);
});

test('the gamepad cursor stays on the screen and does not move with the stick at rest', () => {
  assert.deepEqual(cursorStep({ x: 10, y: 10 }, { x: -1, y: -1 }, 1, screen), { x: 0, y: 0 });
  assert.deepEqual(cursorStep({ x: 1270, y: 790 }, { x: 1, y: 1 }, 1, screen), { x: 1279, y: 799 });
  assert.deepEqual(cursorStep({ x: 300, y: 200 }, { x: 0, y: 0 }, 1, screen), { x: 300, y: 200 });
});

test('the right stick scrolls along its own axis, faster the further it is pushed', () => {
  const down = scrollStep({ x: 0, y: 1 }, 0.5);
  assert.equal(down.x, 0);
  assert.equal(down.y, CURSOR.scroll / 2);
  assert.ok(scrollStep({ x: 0, y: -0.4 }, 0.5).y > -CURSOR.scroll * 0.1);
  assert.deepEqual(scrollStep({ x: 0, y: 0 }, 1), { x: 0, y: 0 });
});
