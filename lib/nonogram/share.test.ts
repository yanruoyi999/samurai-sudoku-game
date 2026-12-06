import { describe, expect, it } from 'vitest';
import { decodeClueLink, encodeClueLink, type Clues } from './share';
import { challenge, tutorial } from './practice';
import { solveNonogram } from './solver';

describe('local clue links', () => {
  it('round trips a valid, unsatisfiable clue set', () => {
    const clueSet: Clues = tutorial;
    expect(decodeClueLink(encodeClueLink(clueSet))).toEqual(clueSet);
    expect(solveNonogram(clueSet.rows, clueSet.columns)).toMatchObject({ kind: 'none' });
  });

  it('rejects malformed fragments, unexpected fields and oversized boards', () => {
    const hash = (value: unknown) => '#clues=' + encodeURIComponent(JSON.stringify(value));
    for (const invalid of [
      '#clues=%', '#clues=' + 'a'.repeat(4097), hash({ v: 2, ...tutorial }),
      hash({ v: 1, ...tutorial, answer: [1] }),
      hash({ v: 1, rows: [[0]], columns: [[1]] }),
      hash({ v: 1, rows: Array.from({ length: 16 }, () => []), columns: [[]] }),
      hash({ v: 1, rows: [], columns: [[]] }),
      hash({ v: 1, rows: [['1']], columns: [[1]] }),
    ]) {
      expect(decodeClueLink(invalid)).toBeNull();
    }
  });

  it('admits exactly one single-row repair with the locked challenge columns', () => {
    const repairs: Array<{ row: number; clue: number[] }> = [];
    const length = challenge.columns.length;
    const lines = new Map<string, number[]>();
    for (let bits = 0; bits < (1 << length); bits++) {
      const pattern = Array.from({ length }, (_, i) => (bits & (1 << i)) ? '1' : '0').join('');
      const clue = (pattern.match(/1+/g) ?? []).map((run) => run.length);
      lines.set(clue.join(','), clue);
    }
    for (let row = 0; row < challenge.rows.length; row++) {
      for (const clue of lines.values()) {
        if (clue.join(',') === challenge.rows[row].join(',')) continue;
        const rows = challenge.rows.map((line, index) => index === row ? clue : line);
        if (solveNonogram(rows, challenge.columns).kind === 'unique') repairs.push({ row, clue });
      }
    }
    expect(repairs).toHaveLength(1);
  });
});
