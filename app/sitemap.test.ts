import { describe, expect, it } from 'vitest';

import { getPuzzleIndex } from '@/lib/puzzles';
import type { Difficulty } from '@/lib/sudoku/types';
import sitemap from './sitemap';

const KIDS_SUDOKU_PATHS = [
  '/sudoku-for-kids',
  '/sudoku-for-kids/printable',
  '/sudoku-for-kids/answers',
  '/sudoku-for-kids/6x6',
  '/sudoku-for-kids/worksheet-generator',
  '/sudoku-for-kids/resources',
] as const;

describe('sitemap', () => {
  it('lists each bilingual logic lesson exactly once per locale', async () => {
    const paths = (await sitemap()).map(entry => new URL(entry.url).pathname);
    for (const slug of ['star-battle-puzzle', 'train-tracks-puzzle', 'suguru-puzzle', 'shingoki-puzzle']) {
      for (const locale of ['en', 'zh']) {
        expect(paths.filter(path => path === '/' + locale + '/' + slug)).toHaveLength(1);
      }
    }
  });

  it("uses each difficulty archive's newest puzzle date as lastModified", async () => {
    const entries = await sitemap();
    const index = await getPuzzleIndex();
    const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'evil'];

    for (const difficulty of difficulties) {
      const latestPuzzleId = index.puzzles
        .filter((puzzle) => puzzle.difficulty === difficulty)
        .reduce<string | undefined>(
          (latest, puzzle) => (!latest || puzzle.id > latest ? puzzle.id : latest),
          undefined,
        );
      const entry = entries.find(
        (item) => item.url === `https://www.samuraisudoku.net/en/games/samurai/difficulty/${difficulty}`,
      );

      expect(latestPuzzleId).toBeDefined();
      expect(entry?.lastModified).toBeInstanceOf(Date);
      expect((entry?.lastModified as Date).toISOString()).toBe(
        new Date(`${latestPuzzleId}T00:00:00.000Z`).toISOString(),
      );
    }
  });

  it('includes high-intent long-tail, kids, and methodology pages', async () => {
    const entries = await sitemap();
    const urls = new Set(entries.map((entry) => entry.url));

    expect(urls.has('https://www.samuraisudoku.net/en/games/samurai/common-mistakes')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/games/samurai/common-mistakes')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/games/samurai/printable-practice-plan')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/games/samurai/printable-practice-plan')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/about/puzzle-methodology')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/about/puzzle-methodology')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/sudoku-cross-hatching')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/sudoku-cross-hatching')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/sudoku-naked-triple')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/sudoku-naked-triple')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/sudoku-swordfish')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/sudoku-swordfish')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/killer-sudoku-cheat-sheet')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/killer-sudoku-cheat-sheet')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/printable-sudoku')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/printable-sudoku')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/blank-sudoku-grid-printable')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/blank-sudoku-grid-printable')).toBe(true);

    for (const locale of ['en', 'zh']) {
      expect(entries.filter(entry => entry.url === `https://www.samuraisudoku.net/${locale}/meowdoku-rules`)).toHaveLength(1);
      expect(entries.filter(entry => entry.url === `https://www.samuraisudoku.net/${locale}/16x16-sudoku`)).toHaveLength(1);
      const killer = entries.filter(entry => entry.url === `https://www.samuraisudoku.net/${locale}/killer-sudoku`);
      expect(killer).toHaveLength(1);
      expect(killer[0].alternates?.languages).toEqual({
        en: 'https://www.samuraisudoku.net/en/killer-sudoku',
        zh: 'https://www.samuraisudoku.net/zh/killer-sudoku',
        'x-default': 'https://www.samuraisudoku.net/en/killer-sudoku',
      });
      for (const path of KIDS_SUDOKU_PATHS) {
        expect(urls.has(`https://www.samuraisudoku.net/${locale}${path}`)).toBe(true);
      }
    }
  });

  it('lists both canonical 9×9 solver locales separately from the Samurai solver', async () => {
    const base = 'https://www.samuraisudoku.net';
    const entries = await sitemap();
    for (const locale of ['en', 'zh']) {
      const tools = entries.filter(entry => entry.url === `${base}/${locale}/sudoku-solver`);
      expect(tools).toHaveLength(1);
      expect(tools[0].alternates?.languages).toEqual({
        en: `${base}/en/sudoku-solver`,
        zh: `${base}/zh/sudoku-solver`,
        'x-default': `${base}/en/sudoku-solver`,
      });
      expect(entries.some(entry => entry.url === `${base}/${locale}/games/samurai/solver`)).toBe(true);
    }
  });

  it('uses printable-samurai-sudoku as the canonical printable resource page', async () => {
    const entries = await sitemap();
    const urls = new Set(entries.map((entry) => entry.url));

    expect(urls.has('https://www.samuraisudoku.net/en/printable-samurai-sudoku')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/zh/printable-samurai-sudoku')).toBe(true);
    expect(urls.has('https://www.samuraisudoku.net/en/games/samurai/printable')).toBe(false);
    expect(urls.has('https://www.samuraisudoku.net/zh/games/samurai/printable')).toBe(false);
    expect(urls.has('https://www.samuraisudoku.net/en/games/samurai/pdf')).toBe(false);
    expect(urls.has('https://www.samuraisudoku.net/zh/games/samurai/pdf')).toBe(false);
    expect(urls.has('https://www.samuraisudoku.net/en/games/samurai/pdf/sample')).toBe(false);
    expect(urls.has('https://www.samuraisudoku.net/zh/games/samurai/pdf/sample')).toBe(false);
  });

  it('keeps low-search-intent trust pages out of the XML sitemap', async () => {
    const entries = await sitemap();
    const urls = new Set(entries.map((entry) => entry.url));

    for (const locale of ['en', 'zh']) {
      expect(urls.has(`https://www.samuraisudoku.net/${locale}/about`)).toBe(false);
      expect(urls.has(`https://www.samuraisudoku.net/${locale}/contact`)).toBe(false);
      expect(urls.has(`https://www.samuraisudoku.net/${locale}/privacy`)).toBe(false);
      expect(urls.has(`https://www.samuraisudoku.net/${locale}/support`)).toBe(false);
      expect(urls.has(`https://www.samuraisudoku.net/${locale}/terms`)).toBe(false);
    }
  });
});
