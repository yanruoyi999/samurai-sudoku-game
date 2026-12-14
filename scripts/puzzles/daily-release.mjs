import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const productionOrigin = 'https://www.samuraisudoku.net';
const puzzleTimezone = 'Asia/Shanghai';

export function shanghaiPuzzleDate(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: puzzleTimezone }).format(now);
}

export function findActivePublication(runs, ownRun, jobsForRun) {
  for (const { id } of runs) {
    if (id === ownRun) continue;
    const jobs = jobsForRun(id);
    if (jobs.some(({ name, status }) =>
      ['Publish daily puzzle', 'generate'].includes(name)
      && ['queued', 'pending', 'waiting', 'in_progress'].includes(status))) {
      return id;
    }
  }
  return null;
}

export function planDailyRelease(date, { exists, active, checkOnly }) {
  if (exists(date)) return { date, status: 'skipped_existing' };
  const activeRun = active();
  if (activeRun) return { date, status: 'skipped_running', activeRun };
  return { date, status: checkOnly ? 'would_publish' : 'missing' };
}

export async function publishDailyPuzzle(date, { checkout, exists, generate, push, verify, deploy }) {
  let stage;
  let commit;
  try {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      stage = 'checkout_main';
      const base = checkout();
      if (exists(date)) return { date, status: 'skipped_existing' };

      stage = 'generate_and_validate';
      const candidate = generate(date);

      stage = 'push_main';
      if (!push(candidate.sha, base)) continue;
      commit = candidate.sha;

      if (deploy) {
        stage = 'deploy_cloudflare';
        await deploy(commit);
      }
      stage = 'verify_production';
      const production = await verify(date, candidate.hash);
      return { date, status: 'published', commit, production };
    }
    throw new Error('Main advanced during all three fast-forward push attempts');
  } catch (error) {
    return { date, status: 'failed', stage, commit, error: error.message };
  }
}

export async function confirmProduction(inspect, wait, attempts) {
  let problem;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const result = await inspect();
      if (result.en === 200 && result.zh === 200 && result.matchedPages && result.matchedPuzzle) {
        return result;
      }
      problem = JSON.stringify(result);
    } catch (error) {
      problem = error.message;
    }
    if (attempt < attempts) await wait();
  }
  throw new Error('Production verification timed out: ' + problem);
}

function puzzleFile(date) {
  return 'public/puzzles/' + date.slice(0, 4) + '/' + date + '.json';
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function fetchMain() {
  git('fetch', '--no-tags', 'origin', 'refs/heads/main:refs/remotes/origin/main');
  return git('rev-parse', 'origin/main');
}

function checkoutLatest() {
  const base = fetchMain();
  if (git('status', '--porcelain')) throw new Error('Release checkout is not clean');
  git('switch', '--detach', base);
  return base;
}

function generateCommit(date) {
  const day = Date.parse(date + 'T00:00:00Z');
  const yearStart = Date.UTC(Number(date.slice(0, 4)), 0, 1);
  const dayOfYear = (day - yearStart) / 86400000 + 1;
  const difficulty = ['easy', 'medium', 'hard', 'evil'][dayOfYear % 4];
  execFileSync('pnpm', ['generate-puzzles', '--id', date, '--difficulty', difficulty, '--output', 'public/puzzles', '--skip-existing'], { stdio: 'inherit' });
  execFileSync('pnpm', ['validate-puzzles'], { stdio: 'inherit' });

  const file = puzzleFile(date);
  const index = 'public/puzzles/index.json';
  git('add', '--', file, index);
  const changes = git('diff', '--cached', '--name-status').split('\n');
  if (changes.length !== 2 || !changes.includes('A\t' + file) || !changes.includes('M\t' + index)) {
    throw new Error('Expected only a new puzzle file and its regenerated index');
  }
  const previous = JSON.parse(git('show', 'HEAD:' + index)).puzzles;
  const next = JSON.parse(readFileSync(index, 'utf8')).puzzles;
  const added = next.filter(puzzle => puzzle.id === date);
  const preserved = next.filter(puzzle => puzzle.id !== date);
  if (added.length !== 1 || JSON.stringify(preserved) !== JSON.stringify(previous)) {
    throw new Error('Regenerated index changed existing entries');
  }
  git('config', 'user.name', 'github-actions[bot]');
  git('config', 'user.email', 'github-actions[bot]@users.noreply.github.com');
  git('commit', '-m', 'chore(puzzles): daily puzzle ' + date);

  return { sha: git('rev-parse', 'HEAD'), hash: sha256(readFileSync(file)) };
}

function pushMain(commit, base) {
  const result = spawnSync('git', ['push', 'origin', commit + ':refs/heads/main'], { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status === 0) return true;

  const remote = fetchMain();
  const ancestry = spawnSync('git', ['merge-base', '--is-ancestor', commit, remote]);
  if (ancestry.status === 0) return true;
  if (ancestry.error || ancestry.status !== 1 || remote === base) {
    throw new Error('Fast-forward push to main failed');
  }
  return false;
}

function fetchPublic(path) {
  return fetch(productionOrigin + path, { signal: AbortSignal.timeout(8000), redirect: 'error' });
}

async function inspectProduction(date, hash) {
  const route = '/games/samurai/' + date;
  const [en, zh, puzzle] = await Promise.all([
    fetchPublic('/en' + route),
    fetchPublic('/zh' + route),
    fetchPublic('/puzzles/' + date.slice(0, 4) + '/' + date + '.json'),
  ]);
  const [english, chinese, bytes] = await Promise.all([en.text(), zh.text(), puzzle.arrayBuffer()]);
  return {
    en: en.status,
    zh: zh.status,
    puzzle: puzzle.status,
    matchedPages: english.includes('<title>' + date + ' ')
      && english.includes('Samurai Sudoku Online - Daily Puzzle</title>')
      && chinese.includes('<title>' + date + ' ')
      && chinese.includes('在线武士数独 - 每日谜题</title>'),
    matchedPuzzle: puzzle.ok && sha256(Buffer.from(bytes)) === hash,
  };
}

function findOtherPublication() {
  const base = 'repos/' + process.env.GITHUB_REPOSITORY + '/actions/';
  const api = path => JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8' }));
  const { workflow_runs: runs } = api(base + 'workflows/daily-puzzle.yml/runs?branch=main&status=in_progress&per_page=30');
  return findActivePublication(runs, Number(process.env.GITHUB_RUN_ID), id => api(base + 'runs/' + id + '/jobs').jobs);
}

async function main() {
  const operation = process.argv[2];
  const date = operation === 'plan' ? shanghaiPuzzleDate() : process.env.PUZZLE_DATE;
  const exists = id => existsSync(puzzleFile(id));
  let result;
  try {
    if (operation === 'plan') {
      result = planDailyRelease(date, { exists, active: findOtherPublication, checkOnly: process.env.CHECK_ONLY === 'true' });
    } else if (operation === 'publish' && /^\d{4}-\d{2}-\d{2}$/.test(date) && process.env.GITHUB_REF === 'refs/heads/main') {
      result = await publishDailyPuzzle(date, {
        checkout: checkoutLatest,
        exists,
        generate: generateCommit,
        push: pushMain,
        deploy: process.env.CF_DEPLOY === 'enabled' ? commit => {
          const { CLOUDFLARE_API_TOKEN, ...env } = process.env;
          if (!CLOUDFLARE_API_TOKEN || !env.CLOUDFLARE_ACCOUNT_ID) throw Error('Missing Cloudflare credentials');
          execFileSync(process.execPath, ['edge/package.mjs'], { env, stdio: 'inherit' });
          if (fetchMain() !== commit) throw Error('Main advanced during build; refusing stale release');
          execFileSync('pnpm', ['exec','wrangler','deploy','--keep-vars','--message',commit], { stdio:'inherit' });
        } : undefined,
        verify: (id, hash) => confirmProduction(() => inspectProduction(id, hash), () => delay(10000), 24),
      });
    } else {
      throw new Error('Expected plan or a publish on main with a date from the check job');
    }
  } catch (error) {
    result = { date, status: 'failed', stage: operation, error: error.message };
  }
  const payload = JSON.stringify(result);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, 'result=' + payload + '\nstatus=' + result.status + '\ndate=' + (date ?? '') + '\n');
  }
  console.log(payload);
  if (result.status === 'failed') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
