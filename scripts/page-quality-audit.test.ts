import { describe, expect, it, vi } from 'vitest';

import { auditPageQuality, normalizeSitemapLocations, scoreHtmlPage } from './page-quality-audit';

const highQualityGuide = `
<!doctype html>
<html>
  <head>
    <title>Samurai Sudoku Printable Practice Plan</title>
    <meta name="description" content="A printable Samurai Sudoku practice plan with PDF puzzles, answer keys, and weekly paper solving steps." />
    <link rel="canonical" href="https://www.samuraisudoku.net/en/games/samurai/printable-practice-plan" />
    <script type="application/ld+json">{"@type":"Article"}</script>
    <script type="application/ld+json">{"@type":"FAQPage"}</script>
  </head>
  <body>
    <h1>Samurai Sudoku printable practice plan</h1>
    <article>
      <p>${'Printable practice with answer keys and overlap boxes. '.repeat(90)}</p>
      <a href="/en/games/samurai/printable">Printable puzzles</a>
      <a href="/en/games/samurai/pdf/sample">PDF sample</a>
      <a href="/en/games/samurai/archive">Archive</a>
      <button>Print</button>
    </article>
  </body>
</html>`;

const highQualityKidsPage = `
<html>
  <head>
    <title>Sudoku for Kids: Free Easy 4x4 Puzzle</title>
    <meta name="description" content="Play free easy Sudoku for kids with worksheets, answer checking, printable activities, and parent or teacher guidance." />
    <link rel="canonical" href="https://www.samuraisudoku.net/en/sudoku-for-kids" />
    <script type="application/ld+json">{"@type":"LearningResource"}</script>
  </head>
  <body>
    <h1>Sudoku for Kids</h1>
    <p>${'Easy Kids Sudoku teaches rows, columns, boxes, and logical elimination. '.repeat(35)}</p>
    <a href="/en/sudoku-for-kids/printable">Printable worksheets</a>
    <a href="/en/sudoku-for-kids/resources">Teaching resources</a>
    <button>Check puzzle</button>
  </body>
</html>`;

const highQualitySudokuGuide = `
<html>
  <head>
    <title>Sudoku Cross Hatching: Step-by-Step Scanning Technique</title>
    <meta name="description" content="Learn Sudoku cross hatching with an interactive 9x9 example, row and column scanning, practice exercises, and Samurai overlap tips." />
    <link rel="canonical" href="https://www.samuraisudoku.net/en/sudoku-cross-hatching" />
    <script type="application/ld+json">{"@type":"HowTo"}</script>
  </head>
  <body>
    <h1>Sudoku Cross Hatching Explained</h1>
    <p>${'Cross hatching scans rows and columns to find one legal cell for a digit. '.repeat(45)}</p>
    <a href="/en/games/samurai/first-move-strategy">First move</a>
    <a href="/en/games/samurai/overlap-boxes">Overlap boxes</a>
    <button>Show row exclusions</button>
  </body>
</html>`;

describe('page quality scoring', () => {
  it('scores a high-quality long-tail printable guide above the publishing threshold', () => {
    const result = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/en/games/samurai/printable-practice-plan'),
      highQualityGuide,
    );
    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.category).toBe('samurai-printable');
  });

  it('scores thin pages without metadata and internal links below the publishing threshold', () => {
    const result = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/en/games/samurai/thin-page'),
      '<html><body><h1>Thin</h1><p>Short page.</p></body></html>',
    );
    expect(result.score).toBeLessThan(80);
    expect(result.issues).toContain('missing title');
    expect(result.issues).toContain('too few internal links');
  });

  it('rewards high-demand playable categories', () => {
    const printable = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/en/games/samurai/printable'),
      highQualityGuide,
    );
    const minesweeper = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/en/games/minesweeper'),
      highQualityGuide,
    );
    expect(printable.breakdown.demand).toBeGreaterThanOrEqual(16);
    expect(minesweeper.breakdown.demand).toBeGreaterThanOrEqual(16);
  });

  it.each([
    ['en', '16×16 Sudoku board', 'Number pad'],
    ['zh', '16×16 数独棋盘', '屏幕数字键'],
  ])('recognizes the %s 16×16 variant and checks its actual controls', (locale, boardLabel, padLabel) => {
    const url = new URL(`https://www.samuraisudoku.net/${locale}/16x16-sudoku`);
    const cells = Array.from({ length: 256 }, (_, index) => `<button data-hexadoku-cell="${index}"></button>`).join('');
    const digits = Array.from({ length: 16 }, (_, index) => `<button>${index + 1}</button>`).join('');
    const board = `<div role="grid" aria-label="${boardLabel}"><div role="row">${cells}</div></div>`;
    const pad = `<div role="group" aria-label="${padLabel}">${digits}</div>`;
    const full = scoreHtmlPage(url, board + pad);
    expect(full.category).toBe('sudoku-variant');
    expect(full.breakdown.playability).toBe(15);
    expect(full.issues).not.toContain('incomplete 16×16 Sudoku controls');
    expect(scoreHtmlPage(url, board).breakdown.playability).toBe(7);
    expect(scoreHtmlPage(url, pad).issues).toContain('incomplete 16×16 Sudoku controls');
    const jigsaw = '<div aria-label="Jigsaw Sudoku board"><button></button></div><div aria-label="Number pad"><button></button></div>';
    expect(scoreHtmlPage(url, jigsaw).issues).toContain('incomplete 16×16 Sudoku controls');
    const jigsawUrl = new URL('https://www.samuraisudoku.net/en/jigsaw-sudoku');
    expect(scoreHtmlPage(jigsawUrl, board + pad).breakdown.playability).toBe(7);
  });

  it('fails a 16×16 page without playable controls even when its total passes the threshold', async () => {
    const origin = 'https://www.samuraisudoku.net';
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(`<urlset><url><loc>${origin}/en/16x16-sudoku</loc></url></urlset>`))
      .mockResolvedValueOnce(new Response(highQualityGuide));
    try {
      const { results, failing } = await auditPageQuality(origin);
      expect(results[0].score).toBeGreaterThanOrEqual(80);
      expect(failing).toEqual(results);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it.each([
    ['en', 'Killer Sudoku board', 'Number pad'],
    ['zh', '杀手数独棋盘', '屏幕数字键'],
  ])('recognizes the %s Killer grid, distinct keypad digits and visible cage sums', (locale, boardLabel, padLabel) => {
    const url = new URL(`https://www.samuraisudoku.net/${locale}/killer-sudoku`);
    const marks = '<span data-killer-sum="15">15</span>';
    const cells = Array.from({ length: 81 }, (_, index) => `<button data-killer-cell="${index}">${index < 27 ? marks : ''}</button>`).join('');
    const pad = Array.from({ length: 9 }, (_, index) => `<button>${index + 1}</button>`).join('');
    const board = `<div role="group" aria-label="${boardLabel}">${cells}</div>`;
    const controls = `${board}<div role="group" aria-label="${padLabel}">${pad}</div>`;
    expect(scoreHtmlPage(url, controls)).toMatchObject({ category: 'sudoku-variant', breakdown: { playability: 15 } });
    for (const incomplete of [
      controls.replace('data-killer-cell="80"', 'data-killer-cell="79"'),
      controls.replace('<button>9</button>', '<button>8</button>'),
      controls.replace('<button>8</button><button>9</button>', '<button></button><button>89</button>'),
      controls.replace(marks, ''),
      controls.replace(marks, '<span data-killer-sum="15"></span>'),
      controls.replace(board, '<div role="group" aria-label="Jigsaw Sudoku board"><button></button></div>') + cells,
    ]) {
      expect(scoreHtmlPage(url, incomplete).issues).toContain('incomplete Killer Sudoku controls');
    }
    const cheatSheet = new URL(`https://www.samuraisudoku.net/${locale}/killer-sudoku-cheat-sheet`);
    expect(scoreHtmlPage(cheatSheet, controls).category).toBe('sudoku-guide');
    expect(scoreHtmlPage(cheatSheet, controls).issues).not.toContain('incomplete Killer Sudoku controls');
  });

  it('fails a Killer page without playable controls even when its total passes the threshold', async () => {
    const origin = 'https://www.samuraisudoku.net';
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(`<urlset><url><loc>${origin}/en/killer-sudoku</loc></url></urlset>`))
      .mockResolvedValueOnce(new Response(highQualityGuide));
    try {
      const { results, failing } = await auditPageQuality(origin);
      expect(results[0].score).toBeGreaterThanOrEqual(80);
      expect(failing).toEqual(results);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it.each([
    ['en', 'Sudoku input grid', 'Number pad'],
    ['zh', '数独输入棋盘', '屏幕数字键'],
  ])('requires %s solver input, keypad, paste field and solve button', (locale, boardLabel, padLabel) => {
    const url = new URL(`https://www.samuraisudoku.net/${locale}/sudoku-solver`);
    const cells = Array.from({ length: 81 }, (_, index) => `<button data-solver-cell="${index}"></button>`).join('');
    const pad = Array.from({ length: 9 }, (_, index) => `<button>${index + 1}</button>`).join('');
    const board = `<div role="group" aria-label="${boardLabel}">${cells}</div>`;
    const controls = `${board}<div role="group" aria-label="${padLabel}">${pad}</div><textarea data-solver-paste="true"></textarea><button data-solver-action="solve"></button>`;
    expect(scoreHtmlPage(url, controls)).toMatchObject({ category: 'sudoku-solver', breakdown: { playability: 15 } });
    for (const incomplete of [
      controls.replace('data-solver-cell="80"', 'data-solver-cell="79"'),
      controls.replace('<button>9</button>', '<button>8</button>'),
      controls.replace('data-solver-paste', 'data-missing'),
      controls.replace('data-solver-action="solve"', 'data-solver-action="clear"'),
    ]) {
      expect(scoreHtmlPage(url, incomplete).issues).toContain('incomplete Sudoku solver controls');
    }
    const samurai = new URL(`https://www.samuraisudoku.net/${locale}/games/samurai/solver`);
    expect(scoreHtmlPage(samurai, controls).category).toBe('samurai-guide');
  });

  it('requires editable Nonogram row and column clues and a submit control', () => {
    const url = new URL('https://www.samuraisudoku.net/en/nonogram-solver');
    const inputs = Array.from({ length: 5 }, (_, index) => `<input data-nonogram-clue="${index}" />`).join('');
    const controls = `<fieldset data-nonogram-axis="row">${inputs}</fieldset>
      <fieldset data-nonogram-axis="column">${inputs}</fieldset>
      <button type="submit" data-nonogram-action="solve">Check clues</button>`;
    const full = scoreHtmlPage(url, controls);
    expect(full.category).toBe('nonogram-solver');
    expect(full.breakdown.playability).toBe(15);
    for (const invalid of [
      controls.replace('data-nonogram-axis="column"', 'data-nonogram-axis="row"'),
      controls.replace('data-nonogram-clue="4"', 'data-nonogram-clue="3"'),
      controls.replace('data-nonogram-clue="0"', 'data-nonogram-clue="0" readonly'),
      controls.replace('data-nonogram-action="solve"', 'data-nonogram-action="reset"'),
    ]) {
      expect(scoreHtmlPage(url, invalid).issues).toContain('incomplete Nonogram solver controls');
    }
  });

  it('fails a Sudoku solver page without controls despite a passing total', async () => {
    const origin = 'https://www.samuraisudoku.net';
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(`<urlset><url><loc>${origin}/en/sudoku-solver</loc></url></urlset>`))
      .mockResolvedValueOnce(new Response(highQualityGuide));
    try {
      const { results, failing } = await auditPageQuality(origin);
      expect(results[0].score).toBeGreaterThanOrEqual(80);
      expect(failing).toEqual(results);
    } finally {
      fetchMock.mockRestore();
    }
  });

  it('classifies the Kids Sudoku hub and every nested resource as one high-intent cluster', () => {
    for (const path of [
      '/en/sudoku-for-kids',
      '/en/sudoku-for-kids/printable',
      '/en/sudoku-for-kids/answers',
      '/en/sudoku-for-kids/6x6',
      '/en/sudoku-for-kids/worksheet-generator',
      '/en/sudoku-for-kids/resources',
    ]) {
      const result = scoreHtmlPage(
        new URL(`https://www.samuraisudoku.net${path}`),
        highQualityKidsPage,
      );
      expect(result.category).toBe('kids-sudoku');
      expect(result.breakdown.demand).toBeGreaterThanOrEqual(16);
      expect(result.score).toBeGreaterThanOrEqual(80);
    }
  });

  it('classifies the cross-hatching tutorial as a high-intent Sudoku guide', () => {
    const result = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/en/sudoku-cross-hatching'),
      highQualitySudokuGuide,
    );

    expect(result.category).toBe('sudoku-guide');
    expect(result.breakdown.demand).toBeGreaterThanOrEqual(16);
    expect(result.score).toBeGreaterThanOrEqual(80);
  });

  it('classifies standalone technique pages as high-intent Sudoku guides', () => {
    for (const path of [
      '/en/sudoku-naked-triple',
      '/en/sudoku-swordfish',
      '/en/killer-sudoku-cheat-sheet',
    ]) {
      const result = scoreHtmlPage(
        new URL(`https://www.samuraisudoku.net${path}`),
        highQualitySudokuGuide,
      );
      expect(result.category).toBe('sudoku-guide');
      expect(result.breakdown.demand).toBeGreaterThanOrEqual(16);
      expect(result.score).toBeGreaterThanOrEqual(80);
    }
  });

  it('keeps standard printable tools separate from the Samurai printable funnel', () => {
    for (const path of [
      '/en/printable-sudoku',
      '/en/blank-sudoku-grid-printable',
    ]) {
      const result = scoreHtmlPage(
        new URL(`https://www.samuraisudoku.net${path}`),
        highQualityGuide,
      );
      expect(result.category).toBe('sudoku-printable');
      expect(result.breakdown.demand).toBe(20);
      expect(result.score).toBeGreaterThanOrEqual(80);
    }
  });

  it('classifies nested About methodology pages as trust pages', () => {
    const result = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/zh/about/puzzle-methodology'),
      `
        <html>
          <head>
            <title>武士数独题目生成方法</title>
            <meta name="description" content="了解本站武士数独的生成、唯一解验证、难度配置和修正流程。" />
            <link rel="canonical" href="https://www.samuraisudoku.net/zh/about/puzzle-methodology" />
            <script type="application/ld+json">{"@type":"Article"}</script>
          </head>
          <body>
            <h1>武士数独题目生成与验证</h1>
            <p>${'生成完整解盘、检查重叠宫一致性、验证唯一解、修正缓存。'.repeat(45)}</p>
            <a href="/zh/about">关于我们</a>
            <a href="/zh/contact">报告问题</a>
          </body>
        </html>
      `,
    );
    expect(result.category).toBe('trust-page');
    expect(result.score).toBeGreaterThanOrEqual(80);
  });

  it('accepts concise Chinese metadata as valid', () => {
    const result = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/zh/games/samurai/daily'),
      `
        <html>
          <head>
            <title>每日武士数独</title>
            <meta name="description" content="在线挑战每日武士数独，保存本地进度；想继续练习时可进入日期归档题库。" />
            <link rel="canonical" href="https://www.samuraisudoku.net/zh/games/samurai/daily" />
            <script type="application/ld+json">{"@type":"Article"}</script>
          </head>
          <body>
            <h1>每日武士数独</h1>
            <p>${'每日题、重叠宫、候选数和归档练习。'.repeat(90)}</p>
            <a href="/zh/games/samurai">游戏</a>
            <a href="/zh/games/samurai/archive">归档</a>
          </body>
        </html>
      `,
    );
    expect(result.issues).not.toContain('missing title');
    expect(result.issues).not.toContain('missing description');
  });

  it('uses CJK-aware content length for Chinese pages', () => {
    const result = scoreHtmlPage(
      new URL('https://www.samuraisudoku.net/zh/games/samurai/candidate-notes'),
      `
        <html>
          <head>
            <title>武士数独候选数</title>
            <meta name="description" content="学习武士数独候选数记录、重叠宫同步和卡关复盘，适合困难和极难题。" />
            <link rel="canonical" href="https://www.samuraisudoku.net/zh/games/samurai/candidate-notes" />
            <script type="application/ld+json">{"@type":"Article"}</script>
          </head>
          <body>
            <h1>武士数独候选数</h1>
            <p>${'重叠宫候选数同步、中心网格复查、角落网格传导、卡关恢复。'.repeat(42)}</p>
            <a href="/zh/games/samurai">在线武士数独</a>
            <a href="/zh/games/samurai/overlap-boxes">重叠宫</a>
          </body>
        </html>
      `,
    );
    expect(result.breakdown.content).toBeGreaterThanOrEqual(18);
    expect(result.issues).not.toContain('thin content');
  });

  it('maps production sitemap URLs to localhost during local audits', () => {
    const locations = normalizeSitemapLocations(
      [
        'https://www.samuraisudoku.net/en/games/samurai',
        'https://www.samuraisudoku.net/zh/games/samurai?x=1',
      ],
      new URL('http://localhost:3001'),
    );
    expect(locations.map((url) => url.toString())).toEqual([
      'http://localhost:3001/en/games/samurai',
      'http://localhost:3001/zh/games/samurai?x=1',
    ]);
  });
});

it('requires all 24 distinct playable Masyu edges and all three reason choices', () => {
  const url = new URL('https://www.samuraisudoku.net/en/masyu-puzzle');
  const buttons = ['A','B','C','D'].flatMap((col,x) => [1,2,3,4].flatMap(row =>
    [x < 3 ? 'ABCD'[x+1] + row : '', row < 4 ? col + (row+1) : '']
      .filter(Boolean).map(end => `<button aria-pressed="false" aria-label="${col}${row}-${end}"></button>`))).join('');
  const choices = '<input type="radio" name="reason">'.repeat(3);
  expect(scoreHtmlPage(url, buttons+choices).breakdown.playability).toBe(15);
  for (const broken of [buttons, buttons.replace('A1-B1','A1-A2')+choices, buttons.replace('<button','<button disabled')+choices]) {
    expect(scoreHtmlPage(url, broken).issues).toContain('incomplete Masyu board or reasoning controls');
  }
});

it('requires the actual board and explanation options for logic lessons', () => {
  const radio = (id:string) => ('<input type="radio" name="'+id+'">').repeat(3);
  const cells = (attr:string,n:number) => Array.from({length:n},(_,i)=>'<button '+attr+'="'+i+'" aria-label="square '+i+'" aria-pressed="false"></button>').join('');
  for (const [slug,board,options] of [
    ['suguru', cells('data-suguru-cell',20),radio('suguru-reason')],
    ['star-battle',cells('data-cell',25),['singleton','edge','corners'].map(x=>'<option value="'+x+'"></option>').join('')],
    ['train-tracks','<div data-tracks-board></div>'+radio('track-edge'),radio('track-reason')],
    ['shingoki',cells('data-edge',24),radio('shingoki-reason')]
  ]) {
    const url = new URL('https://www.samuraisudoku.net/en/'+slug+'-puzzle');
    expect(scoreHtmlPage(url,board+options).breakdown.playability).toBe(15);
    for (const broken of [board,options,'<button>Menu</button>']) {
      expect(scoreHtmlPage(url,broken).issues).toContain('incomplete logic lesson controls');
    }
  }
});
