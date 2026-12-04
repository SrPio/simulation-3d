/**
 * How the gamepad's cursor on the DevOS desktop moves and scrolls (pure; VirtualCursor.ts sends the events).
 */
export const CURSOR = {
  /** Pixels a second at full tilt. */
  speed: 1250,
  /** Tilt is raised to this power, so a light push moves it slowly and precisely. */
  curve: 1.8,
  /** Pixels a second the right stick scrolls at full tilt. */
  scroll: 1300,
  /** Two clicks this close in time (ms) and space (px) make a double click. */
  doubleTime: 450,
  doubleSlop: 8,
} as const;

/** The pointer id of the gamepad's cursor (a real mouse is 1). */
export const PAD_POINTER = 4747;

export type Point = { x: number; y: number };
export type Bounds = { left: number; top: number; right: number; bottom: number };

/** Where the cursor goes after `dt` seconds with the stick at `stick` (each axis -1…1, y down), kept inside `bounds`. */
export function cursorStep(at: Point, stick: Point, dt: number, bounds: Bounds): Point {
  const tilt = Math.min(1, Math.hypot(stick.x, stick.y));
  if (tilt === 0) return { ...at };
  const speed = CURSOR.speed * tilt ** CURSOR.curve / tilt;
  return {
    x: Math.min(bounds.right - 1, Math.max(bounds.left, at.x + stick.x * speed * dt)),
    y: Math.min(bounds.bottom - 1, Math.max(bounds.top, at.y + stick.y * speed * dt)),
  };
}

/** Pixels the right stick scrolls in `dt` seconds (same curve as the cursor). */
export function scrollStep(stick: Point, dt: number): Point {
  const tilt = Math.min(1, Math.hypot(stick.x, stick.y));
  if (tilt === 0) return { x: 0, y: 0 };
  const speed = CURSOR.scroll * tilt ** CURSOR.curve / tilt;
  return { x: stick.x * speed * dt, y: stick.y * speed * dt };
}

/** Pointer capture that tolerates the gamepad's cursor, which the browser does not know as an active pointer. */
export function capturePointer(element: Element, pointerId: number): void {
  if (pointerId === PAD_POINTER) return;
  try {
    element.setPointerCapture(pointerId);
  } catch {
    // The pointer went away before the capture.
  }
}
