import { MAX_SIDE } from './solver';

export type Clues = { rows: number[][]; columns: number[][] };

export const clueLinkPrefix = '#clues=';
const maxFragmentLength = 4096;

export function encodeClueLink({ rows, columns }: Clues): string {
  return clueLinkPrefix + encodeURIComponent(JSON.stringify({ v: 1, rows, columns }));
}

function isAxis(value: unknown): value is number[][] {
  return Array.isArray(value) && value.length > 0 && value.length <= MAX_SIDE &&
    value.every((line) => Array.isArray(line) && line.length <= MAX_SIDE &&
      line.every((n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= MAX_SIDE));
}

export function decodeClueLink(hash: string): Clues | null {
  if (!hash.startsWith(clueLinkPrefix) || hash.length > maxFragmentLength) return null;
  try {
    const value = JSON.parse(decodeURIComponent(hash.slice(clueLinkPrefix.length)));
    if (typeof value !== 'object' || !value || Object.keys(value).length !== 3) return null;
    const { v, rows, columns } = value;
    return v === 1 && isAxis(rows) && isAxis(columns) ? { rows, columns } : null;
  } catch {
    return null;
  }
}
