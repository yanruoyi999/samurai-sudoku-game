import { isPuzzleId } from './puzzle-id';

interface PuzzleLinkItem {
  id: string;
}

// Keep the first published puzzle per month stable as newer days arrive.
export function getMonthlyPuzzleIds(puzzles: readonly PuzzleLinkItem[]): string[] {
  const first = new Map<string, string>();
  for (const { id } of puzzles) {
    if (!isPuzzleId(id)) continue;
    const month = id.slice(0, 7);
    const earliest = first.get(month);
    if (!earliest || id < earliest) first.set(month, id);
  }
  return [...first.values()].sort().reverse();
}

export function getPrimaryPrintablePuzzle<T extends PuzzleLinkItem>(
  latestPuzzle: T | null | undefined,
  starterPuzzles: readonly T[],
): T | undefined {
  return latestPuzzle ?? starterPuzzles[0];
}

export function getNearbyPuzzles<T extends PuzzleLinkItem>(
  puzzles: T[],
  currentId: string,
  limit = 6,
): T[] {
  if (limit <= 0) return [];

  const currentIndex = puzzles.findIndex((puzzle) => puzzle.id === currentId);
  if (currentIndex < 0) return puzzles.slice(0, limit);

  return puzzles
    .map((puzzle, index) => ({
      puzzle,
      index,
      distance: Math.abs(index - currentIndex),
    }))
    .filter(({ index }) => index !== currentIndex)
    .sort((left, right) => left.distance - right.distance || left.index - right.index)
    .slice(0, limit)
    .map(({ puzzle }) => puzzle);
}
