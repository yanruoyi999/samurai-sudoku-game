import { expect, it } from 'vitest';
import { boards, checkLoop } from './masyu';
import { edges } from './shingoki/board';

it('enumerates every simple cycle on the 4 by 4 board and proves both puzzles unique', () => {
  const cycles = new Set<string>();
  function walk(start: number, path: number[], lines: string[]) {
    const from = path[path.length - 1];
    for (const {id,a,b} of edges) {
      if (from !== a && from !== b) continue;
      const next = from === a ? b : a;
      if (next === start && path.length >= 4) cycles.add([...lines, id].sort().join(','));
      if (next > start && !path.includes(next)) walk(start, [...path, next], [...lines, id]);
    }
  }
  for (let i = 0; i < 16; i++) walk(i, [i], []);
  expect(cycles.size).toBe(213);
  expect(boards.map(board => [...cycles].filter(c => checkLoop(board, c.split(',')) === 'solved')
    .map(c => c.split(',').length))).toEqual([[8],[12]]);
});
it('rejects incomplete drawings, duplicated edges, branches and isolated loops', () => {
  expect(checkLoop(boards[0], [])).toBe('missing');
  expect(checkLoop(boards[0], ['A1-B1','A1-B1'])).toBe('degree');
  expect(checkLoop(boards[0], ['A1-B1','B1-C1','B1-B2'])).toBe('degree');
  expect(checkLoop(boards[0], ['A1-B1','B1-C1','B2-B3'])).toBe('open');
  expect(checkLoop(boards[1], 'A1-B1 B1-C1 C1-C2 B2-C2 A2-B2 A1-A2 B3-C3 C3-C4 B4-C4 B3-B4'.split(' '))).toBe('multiple');
});
