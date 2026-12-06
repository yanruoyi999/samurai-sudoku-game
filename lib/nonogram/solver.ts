export const MAX_SIDE = 15;

export type Conflict = { row: number; column: number; rowFilled: boolean };
export type SolveResult =
  | { kind: 'unique' | 'multiple'; grid: boolean[][] }
  | { kind: 'none'; conflict?: Conflict }
  | { kind: 'invalid'; axis: 'row' | 'column'; line: number }
  | { kind: 'limit' };

export function parseClue(value: string): number[] | null {
  const line = value.trim();
  if (line === '' || line === '0') return [];
  if (!/^\d+(?:[\s,]+\d+)*$/.test(line)) return null;
  const run = line.split(/[\s,]+/).map(Number);
  return run.every((count) => count > 0 && count <= MAX_SIDE) ? run : null;
}

function lineOptions(size: number, blocks: number[]): number[] {
  const options: number[] = [];
  const spaces = [0];
  for (let i = blocks.length - 1; i >= 0; i--) {
    spaces[i] = blocks[i] + (i + 1 < blocks.length ? spaces[i + 1] + 1 : 0);
  }
  function place(index: number, from: number, line: number): void {
    if (index === blocks.length) {
      options.push(line);
      return;
    }
    const length = blocks[index];
    const bits = (1 << length) - 1;
    for (let start = from; start <= size - spaces[index]; start++) {
      place(index + 1, start + length + 1, line | (bits << start));
    }
  }
  place(0, 0, 0);
  return options;
}

function allowed(options: number[]) {
  let any = 0;
  let all = options[0];
  for (const mask of options) {
    all &= mask;
    any |= mask;
  }
  return { any, all };
}

function directConflict(rows: number[][], columns: number[][]): Conflict | undefined {
  const rowStates = rows.map(allowed);
  const columnStates = columns.map(allowed);
  for (const [row, state] of rowStates.entries()) {
    for (const [column, down] of columnStates.entries()) {
      const rowBit = 1 << row;
      const columnBit = 1 << column;
      if ((state.all & columnBit) && !(down.any & rowBit)) {
        return { row, column, rowFilled: true };
      }
      if ((down.all & rowBit) && !(state.any & columnBit)) {
        return { row, column, rowFilled: false };
      }
    }
  }
}

export function solveNonogram(rows: number[][], columns: number[][], maxSteps = 250_000): SolveResult {
  if (!rows.length || !columns.length || rows.length > MAX_SIDE || columns.length > MAX_SIDE) {
    return { kind: 'limit' };
  }
  for (const [axis, clues, size] of [['row', rows, columns.length], ['column', columns, rows.length]] as const) {
    const line = clues.findIndex((blocks) =>
      blocks.some((length) => !Number.isInteger(length) || length < 1) ||
      blocks.reduce((sum, length) => sum + length, Math.max(0, blocks.length - 1)) > size);
    if (line !== -1) return { kind: 'invalid', axis, line };
  }

  const rowOptions = rows.map((clue) => lineOptions(columns.length, clue));
  const columnOptions = columns.map((clue) => lineOptions(rows.length, clue));
  const conflict = directConflict(rowOptions, columnOptions);
  if (conflict) return { kind: 'none', conflict };

  let steps = 0;
  const solutions: number[][] = [];
  function restrict(lines: number[][], cross: number[][]): boolean {
    const states = cross.map(allowed);
    let updated = false;
    for (const [index, options] of lines.entries()) {
      const crossBit = 1 << index;
      let filled = 0;
      let possible = 0;
      for (const [cell, state] of states.entries()) {
        if (state.all & crossBit) filled |= 1 << cell;
        if (state.any & crossBit) possible |= 1 << cell;
      }
      const remaining = options.filter((mask) => (mask & filled) === filled && (mask & ~possible) === 0);
      steps += options.length;
      if (remaining.length !== options.length) {
        lines[index] = remaining;
        updated = true;
      }
    }
    return updated;
  }

  function search(r: number[][], c: number[][]): void {
    let changed = true;
    while (changed && steps < maxSteps) {
      const rowsChanged = restrict(r, c);
      if (r.some((line) => line.length === 0)) return;

      const columnsChanged = restrict(c, r);
      if (c.some((line) => line.length === 0)) return;
      changed = rowsChanged || columnsChanged;
    }
    if (steps >= maxSteps || solutions.length === 2) return;

    let best = -1;
    for (const [index, options] of r.entries()) {
      if (options.length > 1 && (best < 0 || options.length < r[best].length)) best = index;
    }
    if (best < 0) {
      solutions.push(r.map(([mask]) => mask));
      return;
    }

    for (const mask of r[best]) {
      const next = r.slice();
      next[best] = [mask];
      search(next, c.slice());
      if (steps >= maxSteps || solutions.length === 2) break;
    }
  }

  search(rowOptions, columnOptions);
  if (solutions.length === 0) return steps >= maxSteps ? { kind: 'limit' } : { kind: 'none' };
  if (solutions.length === 1 && steps >= maxSteps) return { kind: 'limit' };
  const grid = solutions[0].map((mask) => columns.map((_, column) => Boolean(mask & (1 << column))));
  return { kind: solutions.length === 1 ? 'unique' : 'multiple', grid };
}
