import { describe, expect, it } from 'vitest';
import { challenge } from './practice';
import { solveNonogram } from './solver';

describe('independent correction challenge', () => {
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
