import { describe, expect, it } from 'vitest';
import { parseClue, solveNonogram } from './solver';

describe('Nonogram solver', () => {
  it('reads grouped and empty clues without accepting zero in a run', () => {
    expect(parseClue('2, 2')).toEqual([2, 2]);
    expect(parseClue(' 0 ')).toEqual([]);
    expect(parseClue('')).toEqual([]);
    expect(parseClue('1 0')).toBeNull();
    expect(parseClue('1.5')).toBeNull();
    expect(parseClue('9'.repeat(200))).toBeNull();
  });

  it('proves opposite requirements in the same cell using both nonempty clues', () => {
    const result = solveNonogram(
      [[2, 2], [1], [1], [1], [2]],
      [[1], [1], [5], [1], [1]],
    );
    expect(result).toEqual({
      kind: 'none',
      conflict: { row: 0, column: 2, rowFilled: false },
    });
  });

  it('retains exact counts for unique and ambiguous clue sets', () => {
    const cross = [[1], [1], [5], [1], [1]];
    expect(solveNonogram(cross, cross)).toMatchObject({
      kind: 'unique',
      grid: [
        [false, false, true, false, false],
        [false, false, true, false, false],
        [true, true, true, true, true],
        [false, false, true, false, false],
        [false, false, true, false, false],
      ],
    });
    expect(solveNonogram([[1], [1]], [[1], [1]])).toMatchObject({ kind: 'multiple' });
  });

  it('does not invent a cell proof for a later contradiction', () => {
    expect(solveNonogram([[], [], [], [2]], [[], [], [], [2]])).toEqual({ kind: 'none' });
  });

  it('rejects clues that cannot fit and never calls an incomplete search unique', () => {
    expect(solveNonogram([[2, 2], [], [], []], [[], [], [], []])).toMatchObject({
      kind: 'invalid',
      axis: 'row',
      line: 0,
    });
    expect(solveNonogram([[1], [1]], [[1], [1]], 1)).toEqual({ kind: 'limit' });
  });

  it('matches independent whole-grid enumeration for every 2×3 clue set', () => {
    const runs = (line: boolean[]) =>
      (line.map((filled) => filled ? '1' : '0').join('').match(/1+/g) ?? []).map((block) => block.length);
    const byClues = new Map<string, number>();
    for (let mask = 0; mask < 64; mask++) {
      const grid = Array.from({ length: 2 }, (_, row) =>
        Array.from({ length: 3 }, (_, column) => Boolean(mask & (1 << (row * 3 + column)))));
      const rows = grid.map(runs);
      const columns = grid[0].map((_, column) => runs(grid.map((row) => row[column])));
      const key = JSON.stringify([rows, columns]);
      byClues.set(key, (byClues.get(key) ?? 0) + 1);
    }
    const wideClues = [[], [1], [2], [3], [1, 1]];
    const tallClues = [[], [1], [2]];
    for (const first of wideClues) for (const second of wideClues) {
      for (const left of tallClues) for (const middle of tallClues) for (const right of tallClues) {
        const rows = [first, second];
        const columns = [left, middle, right];
        const count = byClues.get(JSON.stringify([rows, columns])) ?? 0;
        expect(solveNonogram(rows, columns).kind).toBe(
          count === 0 ? 'none' : count === 1 ? 'unique' : 'multiple',
        );
      }
    }
  });

  it('keeps solving affordable at the largest supported square', () => {
    const full = Array.from({ length: 15 }, () => [15]);
    expect(solveNonogram(full, full)).toMatchObject({ kind: 'unique' });
  });
});
