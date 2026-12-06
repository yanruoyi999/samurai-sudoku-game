"use client";

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { challenge, tutorial } from '@/lib/nonogram/practice';
import { clueLinkPrefix, decodeClueLink, encodeClueLink, type Clues } from '@/lib/nonogram/share';
import { MAX_SIDE, parseClue, solveNonogram, type Conflict, type SolveResult } from '@/lib/nonogram/solver';

type Language = 'en' | 'zh';
type Puzzle = Clues;

const fixtureResult = solveNonogram(tutorial.rows, tutorial.columns);
const teachingConflict = fixtureResult.kind === 'none' ? fixtureResult.conflict : undefined;

const primary = 'rounded-lg bg-primary px-4 py-2.5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60';
const secondary = 'rounded-lg border border-border px-4 py-2.5 font-medium hover:bg-muted';
const panel = 'rounded-xl border border-border bg-card p-4 sm:p-6';
const fieldClass = 'w-full rounded-md border border-border bg-background px-2.5 py-2 font-mono shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

const words = {
  en: {
    lab: 'Nonogram practice', tool: 'Solve your own clues', first: '1. Find the conflict',
    second: '2. Fix the copied clue', firstBrief: 'Every number is a run of filled cells. Separate consecutive runs by at least one empty cell. A 0 means the whole line is empty.',
    pick: 'Select a cell where its row and column force opposite states.',
    why: 'Why can those two clues not both be true?', pickReason: 'Choose a reason',
    reasons: ['They force opposite states at the same cell.', 'The total number of filled cells is different.', 'The puzzle has fewer columns than rows.'],
    check: 'Check my reasoning', right: 'Your cell and reason are correct.', retry: 'That pair does not prove a conflict. Check the row and column crossing your chosen cell.',
    explain: 'Only these two clues are needed to prove the conflict. The conflict alone does not identify the incorrect clue.',
    continue: 'Continue to the independent puzzle',
    secondBrief: 'The column clues below were checked against the original puzzle. Exactly one row clue was copied incorrectly. Check the clues, then correct one row and check again.',
    noHint: 'The checker explains a proven contradiction. It does not give you the replacement clue.',
    back: 'Back to the practice example', reset: 'Reset puzzle', run: 'Check clues', working: 'Checking…',
    unique: 'One solution', multi: 'More than one solution', none: 'No solution',
    noneFurther: 'The clues cannot all hold. No single cell is forced both ways by its original two clues; recheck the lines before making a change.',
    limit: 'The checker reached its search limit. Try a smaller or more constrained puzzle.',
    unavailable: 'The solver could not start. Reload and try again.', corrected: 'Solved. Your corrected clues give exactly one solution.',
    oneChange: 'Change exactly one row clue to submit the correction.',
    rows: 'Row clues', cols: 'Column clues', width: 'Columns', height: 'Rows',
    how: 'Enter numbers separated by spaces or commas. Leave an empty line blank or enter 0.',
    inputError: 'Enter positive whole numbers, or 0 for an empty line.',
    fitError: 'Those runs and the gaps between them do not fit.',
    answerGrid: 'One valid grid', clueGrid: 'Clue board',
    share: 'Copy clue link', copied: 'Link copied.', shareManual: 'Copy this link to reopen the same clues:',
    invalidLink: 'This clue link could not be opened. You can still enter clues below.',
  },
  zh: {
    lab: '数织练习', tool: '求解自选线索', first: '1. 找出矛盾格',
    second: '2. 独立纠正抄录错误', firstBrief: '每个数字代表一段连续涂黑的格子。两段之间至少有一格留空。0 表示整行或整列留空。',
    pick: '选出一格，使它的行线索和列线索要求相反。',
    why: '为什么这两条线索不可能同时成立？', pickReason: '请选择理由',
    reasons: ['它们要求同一格处于相反状态。', '两组线索要求的涂黑格总数不同。', '棋盘的列数少于行数。'],
    check: '检查我的判断', right: '格子和理由都选对了。', retry: '这组选择还无法证明矛盾。再核一下所选格交叉的两条线索。',
    explain: '这两条线索足以证明矛盾，还无法仅凭矛盾确定是哪一条写错了。',
    continue: '进入独立纠错题',
    secondBrief: '下方列线索已和原题核对过。恰好有一条行线索抄错了。先检查线索，再独立改正其中一行并检查。',
    noHint: '求解器会解释能证明的矛盾，替换值由你自己推算。',
    back: '返回练习例题', reset: '重置题面', run: '检查线索', working: '检查中…',
    unique: '唯一解', multi: '存在多个解', none: '无解',
    noneFurther: '这些线索无法同时成立。当前无法由初始行列线索直接证明某一格的两种矛盾状态，请重新核对。',
    limit: '已达到求解上限。可以试试更小或约束更多的题。',
    unavailable: '求解器未能启动。请刷新页面后再试。', corrected: '纠错完成。你修正后的线索有唯一解。',
    oneChange: '请恰好改一条行线索再提交纠错。',
    rows: '行线索', cols: '列线索', width: '列数', height: '行数',
    how: '用空格或逗号分隔数字。整行或整列留空时填 0 或留白。',
    inputError: '请输入正整数。整行或整列留空时填 0。',
    fitError: '这些连续段加上间隔后超出了长度。',
    answerGrid: '一个有效棋盘', clueGrid: '线索棋盘',
    share: '复制题面链接', copied: '链接已复制。', shareManual: '复制此链接可重新打开同一题面：',
    invalidLink: '题面链接无法打开。你仍可在下方输入线索。',
  },
};

const textClue = (line: number[]) => line.join(' ') || '0';
const coord = (row: number, column: number) => `R${row + 1}C${column + 1}`;

function ScreenReaderLabel({ locale, axis, index }: { locale: Language; axis: 'row' | 'column'; index: number }) {
  return <>{locale === 'zh' ? `第 ${index + 1} ${axis === 'row' ? '行' : '列'}线索` : `${axis === 'row' ? 'Row' : 'Column'} ${index + 1} clue`}</>;
}

function Board({ puzzle, locale, selected, onSelect, grid }: {
  puzzle: Puzzle; locale: Language; selected?: string; onSelect?: (cell: string) => void; grid?: boolean[][];
}) {
  return <div className="max-w-full overflow-x-auto">
    <table className="mx-auto w-fit border-separate border-spacing-1 text-center text-sm">
      <caption className="sr-only">{grid ? words[locale].answerGrid : words[locale].clueGrid}</caption>
      <thead><tr>
        <td />
        {puzzle.columns.map((line, column) => <th scope="col" key={column} className="min-w-9 align-bottom font-mono">
          <span className="block text-xs text-muted-foreground">C{column + 1}</span>{textClue(line)}
        </th>)}
      </tr></thead>
      <tbody>{puzzle.rows.map((line, row) => <tr key={row}>
        <th scope="row" className="whitespace-nowrap pr-1 font-mono"><span className="mr-1 text-xs text-muted-foreground">R{row + 1}</span>{textClue(line)}</th>
        {puzzle.columns.map((_, column) => {
          const cell = coord(row, column);
          const active = selected === cell;
          const merged = `h-9 min-w-9 rounded border text-sm ${active ? 'border-primary bg-primary/15' : 'border-border bg-muted/40'}`;
          return <td key={column} className={merged}>{onSelect
            ? <button type="button" aria-label={cell} aria-pressed={active} onClick={() => onSelect(cell)}
                className="block h-9 w-full rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{active ? '●' : '·'}</button>
            : <span className={grid?.[row][column] ? 'font-bold text-primary' : 'text-muted-foreground'} aria-label={
                grid ? (grid[row][column] ? (locale === 'zh' ? '涂黑' : 'filled') : (locale === 'zh' ? '留空' : 'empty')) : undefined
              }>{grid?.[row][column] ? '■' : '·'}</span>}
          </td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
}

function Proof({ conflict, puzzle, locale }: { conflict: Conflict; puzzle: Puzzle; locale: Language }) {
  const { row, column, rowFilled } = conflict;
  const cell = coord(row, column);
  const across = textClue(puzzle.rows[row]);
  const down = textClue(puzzle.columns[column]);
  return <ul className="list-disc space-y-1 pl-5">
    <li>{locale === 'zh'
      ? `第 ${row + 1} 行线索 [${across}] 的所有排法都要求 ${cell} ${rowFilled ? '涂黑' : '留空'}。`
      : `Every arrangement for row ${row + 1} [${across}] makes ${cell} ${rowFilled ? 'filled' : 'empty'}.`}</li>
    <li>{locale === 'zh'
      ? `第 ${column + 1} 列线索 [${down}] 的所有排法都要求同一格 ${rowFilled ? '留空' : '涂黑'}。`
      : `Every arrangement for column ${column + 1} [${down}] makes that same cell ${rowFilled ? 'empty' : 'filled'}.`}</li>
  </ul>;
}

function Lesson({ locale, onContinue }: { locale: Language; onContinue: () => void }) {
  const t = words[locale];
  const [selected, setSelected] = useState('');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'retry'>();
  const correct = feedback === 'correct';
  function check() {
    setFeedback(teachingConflict && selected === coord(teachingConflict.row, teachingConflict.column) && reason === '0' ? 'correct' : 'retry');
  }
  return <section className={`${panel} space-y-4`}>
    <h2 className="text-xl font-semibold">{t.first}</h2>
    <p>{t.firstBrief}</p>
    <p className="font-medium">{t.pick}</p>
    <Board puzzle={tutorial} locale={locale} selected={selected} onSelect={correct ? undefined : setSelected} />
    <label className="block max-w-md space-y-2">
      <span className="block font-medium">{t.why}</span>
      <select value={reason} onChange={(event) => setReason(event.target.value)} className={fieldClass} disabled={correct}>
        <option value="">{t.pickReason}</option>
        {t.reasons.map((item, index) => <option key={item} value={index}>{item}</option>)}
      </select>
    </label>
    {!correct && <button type="button" onClick={check} disabled={!selected || reason === ''} className={primary}>{t.check}</button>}
    <div role="status" className="space-y-2">
      {feedback === 'retry' && <p>{t.retry}</p>}
      {correct && teachingConflict && <>
        <p className="font-semibold">{t.right}</p>
        <Proof conflict={teachingConflict} puzzle={tutorial} locale={locale} />
        <p>{t.explain}</p>
      </>}
    </div>
    {correct && <button type="button" onClick={onContinue} className={primary}>{t.continue}</button>}
  </section>;
}

type FieldError = { axis: 'row' | 'column'; line: number; reason: 'input' | 'fit' };
type Assessment = { result: SolveResult; puzzle: Puzzle };
const firstRows = challenge.rows.map(textClue);
const firstColumns = challenge.columns.map(textClue);
const initialFree = () => Array.from({ length: 5 }, () => '');
const sizes = Array.from({ length: MAX_SIDE }, (_, index) => index + 1);

function changedRows(puzzle: Puzzle) {
  return puzzle.rows.reduce((count, line, row) => count + Number(textClue(line) !== firstRows[row]), 0);
}

function ClueFields({ axis, values, onChange, locale, issue, readOnly }: {
  axis: 'row' | 'column'; values: string[]; onChange: (value: string, i: number) => void;
  locale: Language; issue?: FieldError; readOnly?: boolean;
}) {
  const t = words[locale];
  return <fieldset className="min-w-0 space-y-2">
    <legend className="mb-2 font-semibold">{axis === 'row' ? t.rows : t.cols}</legend>
    {values.map((value, index) => {
      const invalid = axis === issue?.axis && index === issue.line;
      return <label key={index} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span aria-hidden className="w-7 shrink-0 text-sm">{axis === 'row' ? 'R' : 'C'}{index + 1}</span>
        <span className="sr-only"><ScreenReaderLabel locale={locale} axis={axis} index={index} /></span>
        <input maxLength={60} value={value} onChange={(event) => onChange(event.target.value, index)}
          readOnly={readOnly} aria-invalid={invalid || undefined} autoComplete="off" spellCheck={false}
          className={`min-w-0 flex-1 ${fieldClass} ${readOnly ? 'bg-muted/70' : ''}`} />
        {invalid && <span role="alert" className="w-full text-sm text-destructive">{issue.reason === 'fit' ? t.fitError : t.inputError}</span>}
      </label>;
    })}
  </fieldset>;
}

function Result({ assessment, locale, trial }: { assessment: Assessment; locale: Language; trial: boolean }) {
  const { result, puzzle } = assessment;
  const t = words[locale];
  if (result.kind === 'limit') return <p>{t.limit}</p>;
  if (result.kind === 'invalid') return null;
  if (result.kind === 'none') return <>
    <h3 className="font-semibold" data-testid="solution-status">{t.none}</h3>
    {result.conflict ? <>
      <Proof conflict={result.conflict} puzzle={puzzle} locale={locale} />
      <p>{t.explain}</p>
    </> : <p>{t.noneFurther}</p>}
  </>;
  const corrected = trial && result.kind === 'unique' && changedRows(puzzle) === 1;
  return <>
    <h3 className="font-semibold" data-testid="solution-status">{corrected ? t.corrected : result.kind === 'unique' ? t.unique : t.multi}</h3>
    {trial && !corrected && <p>{t.oneChange}</p>}
    <Board puzzle={puzzle} locale={locale} grid={result.grid} />
  </>;
}

function Solver({ locale, trial, seed }: { locale: Language; trial: boolean; seed?: Puzzle }) {
  const t = words[locale];
  const [rows, setRows] = useState(() => trial ? firstRows : (seed?.rows.map(textClue) ?? initialFree()));
  const [columns, setColumns] = useState(() => trial ? firstColumns : (seed?.columns.map(textClue) ?? initialFree()));
  const [assessment, setAssessment] = useState<Assessment>();
  const [issue, setIssue] = useState<FieldError>();
  const [busy, setBusy] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [sharedLink, setSharedLink] = useState('');
  const [copied, setCopied] = useState(false);
  const task = useRef<Worker>();
  const watchdog = useRef<number>();

  useEffect(() => () => {
    task.current?.terminate();
    window.clearTimeout(watchdog.current);
  }, []);

  function clearResult() {
    task.current?.terminate();
    task.current = undefined;
    window.clearTimeout(watchdog.current);
    setBusy(false);
    setAssessment(undefined);
    setIssue(undefined);
    setUnavailable(false);
    setSharedLink('');
    setCopied(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    clearResult();
    const puzzle: Puzzle = { rows: [], columns: [] };
    for (const [axis, values, key] of [['row', rows, 'rows'], ['column', columns, 'columns']] as const) {
      for (const [line, value] of values.entries()) {
        const parsed = parseClue(value);
        if (!parsed) {
          setIssue({ axis, line, reason: 'input' });
          return;
        }
        puzzle[key].push(parsed);
      }
    }

    setBusy(true);
    function finish(result?: SolveResult) {
      clearResult();
      if (!result) setUnavailable(true);
      else if (result.kind === 'invalid') setIssue({ axis: result.axis, line: result.line, reason: 'fit' });
      else setAssessment({ result, puzzle });
    }
    try {
      const worker = new Worker(new URL('../../lib/nonogram/solver.worker.ts', import.meta.url));
      task.current = worker;
      worker.onmessage = (event: MessageEvent<SolveResult>) => finish(event.data);
      worker.onerror = () => finish();
      watchdog.current = window.setTimeout(() => finish({ kind: 'limit' }), 5000);
      worker.postMessage(puzzle);
    } catch {
      finish();
    }
  }

  async function copyClueLink() {
    if (!assessment) return;
    const url = window.location.origin + window.location.pathname + encodeClueLink(assessment.puzzle);
    setSharedLink(url);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // The selected link remains available for manual copying.
    }
  }

  function update(setter: (values: string[]) => void, original: string[], i: number, value: string) {
    clearResult();
    setter(original.map((item, at) => at === i ? value : item));
  }
  function resize(setter: (values: string[]) => void, original: string[], count: number) {
    clearResult();
    setter(Array.from({ length: count }, (_, i) => original[i] ?? ''));
  }

  return <section className={`${panel} space-y-4`}>
    <h2 className="text-xl font-semibold" id="solver-title">{trial ? t.second : t.tool}</h2>
    <p>{trial ? t.secondBrief : t.how}</p>
    {trial && <p className="text-muted-foreground">{t.noHint}</p>}
    <form aria-labelledby="solver-title" onSubmit={submit} className="space-y-4">
      {!trial && <div className="flex gap-4">
        {([
          [t.height, rows, setRows],
          [t.width, columns, setColumns],
        ] as const).map(([label, clues, set]) => <label key={label} className="flex items-center gap-2">
          <span>{label}</span>
          <select className={fieldClass} value={clues.length} onChange={(event) => resize(set, clues, Number(event.target.value))}>
            {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>)}
      </div>}
      <div className="grid grid-cols-2 gap-3 sm:gap-8">
        <ClueFields axis="row" locale={locale} values={rows} issue={issue} onChange={(value, i) => update(setRows, rows, i, value)} />
        <ClueFields axis="column" locale={locale} values={columns} issue={issue} readOnly={trial} onChange={(value, i) => update(setColumns, columns, i, value)} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primary} disabled={busy}>{busy ? t.working : t.run}</button>
        <button type="button" className={secondary} onClick={() => {
          clearResult();
          setRows(trial ? firstRows : initialFree());
          setColumns(trial ? firstColumns : initialFree());
        }}>{t.reset}</button>
      </div>
    </form>
    <div role="status" aria-busy={busy} className="space-y-2">
      {assessment && <Result assessment={assessment} locale={locale} trial={trial} />}
      {unavailable && <p>{t.unavailable}</p>}
    </div>
    {!trial && assessment && <>
      <button type="button" onClick={() => void copyClueLink()} className={secondary}>{t.share}</button>
      {sharedLink && <label className="block space-y-2">
        <span className="block text-sm" role="status">{copied ? t.copied : t.shareManual}</span>
        <input value={sharedLink} readOnly onFocus={(event) => event.currentTarget.select()} className={fieldClass} />
      </label>}
    </>}
  </section>;
}

export function NonogramPractice({ locale }: { locale: Language }) {
  const t = words[locale];
  const [tab, setTab] = useState<'lab' | 'tool'>('lab');
  const [independent, setIndependent] = useState(false);
  const [shared, setShared] = useState<{ hash: string; seed?: Puzzle }>();
  const challengeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function openSharedClues() {
      const hash = window.location.hash;
      if (!hash.startsWith(clueLinkPrefix)) return;
      setShared({ hash, seed: decodeClueLink(hash) ?? undefined });
      setTab('tool');
    }
    openSharedClues();
    window.addEventListener('hashchange', openSharedClues);
    return () => window.removeEventListener('hashchange', openSharedClues);
  }, []);

  useEffect(() => {
    if (independent) challengeRef.current?.focus();
  }, [independent, tab]);

  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2">
      <button type="button" aria-pressed={tab === 'lab'} onClick={() => setTab('lab')} className={tab === 'lab' ? primary : secondary}>{t.lab}</button>
      <button type="button" aria-pressed={tab === 'tool'} onClick={() => setTab('tool')} className={tab === 'tool' ? primary : secondary}>{t.tool}</button>
    </div>
    {tab === 'tool' && shared && !shared.seed && <p role="status">{t.invalidLink}</p>}
    {tab === 'tool' ? <Solver key={shared?.hash} locale={locale} trial={false} seed={shared?.seed} /> : independent
      ? <div className="space-y-3 rounded focus-visible:outline focus-visible:outline-2" tabIndex={-1} ref={challengeRef}>
        <Solver locale={locale} trial />
        <button type="button" className={secondary} onClick={() => setIndependent(false)}>{t.back}</button>
      </div>
      : <Lesson locale={locale} onContinue={() => setIndependent(true)} />}
  </div>;
}
