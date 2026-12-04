/**
 * The snow hoverboard is a seasonal prize: once every snowman has been destroyed it stays unlocked for the rest of that
 * Christmas season (kept in localStorage as the season's year) and is locked again the next one.
 */
export const HOVERBOARD_KEY = 'simulation-3d:hoverboard';

/** The season a date belongs to: the year of the December it started in (5 January 2027 belongs to 2026). */
export function seasonId(date: Date = new Date()): string {
  return String(date.getMonth() < 6 ? date.getFullYear() - 1 : date.getFullYear());
}

export function readBoardUnlocked(storage: Pick<Storage, 'getItem'> | undefined, date: Date = new Date()): boolean {
  try {
    return storage?.getItem(HOVERBOARD_KEY) === seasonId(date);
  } catch {
    return false;
  }
}

export function saveBoardUnlocked(storage: Pick<Storage, 'setItem'> | undefined, date: Date = new Date()): void {
  try {
    storage?.setItem(HOVERBOARD_KEY, seasonId(date));
  } catch {
    // Blocked storage: the board stays unlocked for this visit only.
  }
}

/** The two hoverboards: the snow one (Christmas, this season) and the silver one (the easter egg's, for good). */
export type BoardKind = 'snow' | 'silver';
export const BOARD_KINDS: readonly BoardKind[] = ['snow', 'silver'];
/** Which board H calls when both can be ridden: chosen in the menu, or the last one unlocked. */
export const BOARD_CHOICE_KEY = 'simulation-3d:board-choice';

export const isBoardKind = (value: unknown): value is BoardKind => value === 'snow' || value === 'silver';

/** The boards that can be ridden now: the snow one only while Christmas is on and once it is unlocked this season. */
export function availableBoards(state: { christmas: boolean; snow: boolean; silver: boolean }): BoardKind[] {
  return BOARD_KINDS.filter((kind) => (kind === 'snow' ? state.christmas && state.snow : state.silver));
}

/** The board H calls: the chosen one when it can be ridden, else the first that can (none: undefined). */
export function pickBoard(choice: BoardKind | undefined, available: readonly BoardKind[]): BoardKind | undefined {
  return choice && available.includes(choice) ? choice : available[0];
}

export function readBoardChoice(storage: Pick<Storage, 'getItem'> | undefined): BoardKind | undefined {
  try {
    const value = storage?.getItem(BOARD_CHOICE_KEY);
    return isBoardKind(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function saveBoardChoice(storage: Pick<Storage, 'setItem'> | undefined, kind: BoardKind): void {
  try {
    storage?.setItem(BOARD_CHOICE_KEY, kind);
  } catch {
    // Blocked storage: the choice lasts for this visit only.
  }
}
