import { describe, expect, it } from 'vitest';

import { getMonthlyPuzzleIds, getNearbyPuzzles, getPrimaryPrintablePuzzle } from './puzzle-links';

const puzzles = [
  { id: '2026-01-05' },
  { id: '2026-01-04' },
  { id: '2026-01-03' },
  { id: '2026-01-02' },
  { id: '2026-01-01' },
];

describe('getNearbyPuzzles', () => {
  it('returns the closest newer and older puzzles around the current puzzle', () => {
    expect(getNearbyPuzzles(puzzles, '2026-01-03', 4).map((puzzle) => puzzle.id)).toEqual([
      '2026-01-04',
      '2026-01-02',
      '2026-01-05',
      '2026-01-01',
    ]);
  });

  it('keeps the oldest puzzle connected to its nearest neighbors', () => {
    expect(getNearbyPuzzles(puzzles, '2026-01-01', 3).map((puzzle) => puzzle.id)).toEqual([
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
    ]);
  });

  it('falls back to the newest puzzles when the current ID is absent', () => {
    expect(getNearbyPuzzles(puzzles, 'missing', 2)).toEqual(puzzles.slice(0, 2));
  });
});

describe('getPrimaryPrintablePuzzle', () => {
  it('uses the latest daily puzzle instead of the first starter-pack puzzle', () => {
    const latest = { id: '2026-01-06' };

    expect(getPrimaryPrintablePuzzle(latest, puzzles)?.id).toBe('2026-01-06');
  });

  it('falls back to the starter pack when no daily puzzle is available', () => {
    expect(getPrimaryPrintablePuzzle(undefined, puzzles)?.id).toBe('2026-01-05');
  });
});

describe('getMonthlyPuzzleIds', () => {
  it('links the first real puzzle for each month, including a partial oldest month', () => {
    const days = [
      { id: '2026-02-03' },
      { id: '2025-10-27' },
      { id: '2026-01-31' },
      { id: '2026-01-01' },
      { id: '2026-02-01' },
    ];
    expect(getMonthlyPuzzleIds(days)).toEqual(['2026-02-01', '2026-01-01', '2025-10-27']);
  });

  it('respects gaps, the selected difficulty and the year on a leap day', () => {
    const days = [
      { id: '2025-02-07', difficulty: 'hard' },
      { id: '2025-02-01', difficulty: 'easy' },
      { id: '2024-03-01', difficulty: 'easy' },
      { id: '2024-02-29', difficulty: 'hard' },
    ];
    expect(getMonthlyPuzzleIds(days.filter(day => day.difficulty === 'hard')))
      .toEqual(['2025-02-07', '2024-02-29']);
  });

  it('does not create dates or link to invalid puzzle IDs', () => {
    expect(getMonthlyPuzzleIds([])).toEqual([]);
    expect(getMonthlyPuzzleIds([{ id: '2025-02-29' }, { id: 'preview' }])).toEqual([]);
  });
});
