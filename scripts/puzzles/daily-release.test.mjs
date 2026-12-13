import { describe, expect, it, vi } from 'vitest';

import {
  confirmProduction,
  findActivePublication,
  planDailyRelease,
  publishDailyPuzzle,
  shanghaiPuzzleDate,
} from './daily-release.mjs';

const date = '2026-12-11';

describe('daily puzzle gate', () => {
  it('uses the Shanghai date on both sides of midnight', () => {
    expect(shanghaiPuzzleDate(new Date('2026-12-10T15:59:00Z'))).toBe('2026-12-10');
    expect(shanghaiPuzzleDate(new Date('2026-12-10T16:00:00Z'))).toBe(date);
  });

  it('skips a puzzle already present without querying Actions or writing', () => {
    const active = vi.fn();
    expect(planDailyRelease(date, { exists: () => true, active })).toEqual({
      date, status: 'skipped_existing',
    });
    expect(active).not.toHaveBeenCalled();
  });

  it('skips an active publication and records the owning run', () => {
    expect(planDailyRelease(date, { exists: () => false, active: () => 71 })).toEqual({
      date, status: 'skipped_running', activeRun: 71,
    });
  });

  it('publishes only when missing and idle, and supports a read-only check', () => {
    const dependencies = { exists: () => false, active: () => null };
    expect(planDailyRelease(date, dependencies)).toEqual({ date, status: 'missing' });
    expect(planDailyRelease(date, { ...dependencies, checkOnly: true })).toEqual({
      date, status: 'would_publish',
    });
  });

  it('fails closed when the other publication state is unavailable', () => {
    expect(() => planDailyRelease(date, {
      exists: () => false,
      active() { throw new Error('Actions API unavailable'); },
    })).toThrow('Actions API unavailable');
  });

  it('counts only an actual publishing job and ignores the current run', () => {
    const jobs = vi.fn()
      .mockReturnValueOnce([{ name: 'Check for a missing puzzle', status: 'in_progress' }])
      .mockReturnValueOnce([{ name: 'Publish daily puzzle', status: 'in_progress' }]);
    expect(findActivePublication([{ id: 41 }, { id: 42 }, { id: 43 }], 41, jobs)).toBe(43);
    expect(jobs.mock.calls).toEqual([[42], [43]]);
    expect(findActivePublication([{ id: 11 }], 99, () => [
      { name: 'generate', status: 'in_progress' },
    ])).toBe(11);
    expect(findActivePublication([{ id: 11 }], 99, () => [
      { name: 'Publish daily puzzle', status: 'completed' },
    ])).toBeNull();
  });
});

describe('publishing from the newest main', () => {
  function steps() {
    return {
      checkout: vi.fn().mockReturnValue('base'),
      exists: vi.fn().mockReturnValue(false),
      generate: vi.fn().mockReturnValue({ sha: 'commit', hash: 'sha256' }),
      push: vi.fn().mockReturnValue(true),
      verify: vi.fn().mockResolvedValue({ en: 200, zh: 200 }),
    };
  }

  it('records success only after the checked commit is live in both languages', async () => {
    const release = steps();
    expect(await publishDailyPuzzle(date, release)).toEqual({
      date, status: 'published', commit: 'commit', production: { en: 200, zh: 200 },
    });
    expect(release.verify).toHaveBeenCalledWith(date, 'sha256');
  });

  it('checks again after waiting for the lock and preserves an existing puzzle', async () => {
    const release = steps();
    release.exists.mockReturnValue(true);
    expect(await publishDailyPuzzle(date, release)).toEqual({ date, status: 'skipped_existing' });
    expect(release.generate).not.toHaveBeenCalled();
  });

  it('stops if the first competing update already supplied the same day', async () => {
    const release = steps();
    release.push.mockReturnValueOnce(false);
    release.exists.mockReturnValueOnce(false).mockReturnValueOnce(true);
    expect(await publishDailyPuzzle(date, release)).toEqual({ date, status: 'skipped_existing' });
    expect(release.generate).toHaveBeenCalledTimes(1);
    expect(release.checkout).toHaveBeenCalledTimes(2);
  });

  it('regenerates against the new base when another commit moved main', async () => {
    const release = steps();
    release.checkout.mockReturnValueOnce('base').mockReturnValueOnce('new base');
    release.push.mockReturnValueOnce(false);
    release.generate.mockReturnValueOnce({ sha: 'old commit' }).mockReturnValueOnce({ sha: 'new commit', hash: 'new hash' });
    expect(await publishDailyPuzzle(date, release)).toMatchObject({ status: 'published', commit: 'new commit' });
    expect(release.push.mock.calls).toEqual([['old commit', 'base'], ['new commit', 'new base']]);
    expect(release.verify).toHaveBeenCalledWith(date, 'new hash');
  });

  it('records a published commit and a failure when production is not ready', async () => {
    const release = steps();
    release.verify.mockRejectedValue(new Error('Chinese route HTTP 404'));
    expect(await publishDailyPuzzle(date, release)).toEqual({
      date, status: 'failed', stage: 'verify_production', commit: 'commit',
      error: 'Chinese route HTTP 404',
    });
    expect(release.push).toHaveBeenCalledTimes(1);
  });
});

describe('production confirmation', () => {
  it('rejects an HTTP 200 fallback page or different puzzle data', async () => {
    const inspect = vi.fn()
      .mockResolvedValueOnce({ en: 200, zh: 200, matchedPages: false, matchedPuzzle: true })
      .mockResolvedValueOnce({ en: 200, zh: 200, matchedPages: true, matchedPuzzle: false })
      .mockResolvedValueOnce({ en: 200, zh: 200, matchedPages: true, matchedPuzzle: true });
    const wait = vi.fn();
    await expect(confirmProduction(inspect, wait, 3)).resolves.toMatchObject({ en: 200, zh: 200 });
    expect(wait).toHaveBeenCalledTimes(2);
  });

  it('returns a failure when the production check expires', async () => {
    const inspect = vi.fn().mockRejectedValue(new Error('English route HTTP 404'));
    await expect(confirmProduction(inspect, vi.fn(), 2)).rejects.toThrow('English route HTTP 404');
  });
});

it('reports a failed Cloudflare publication without another push', async () => {
  const verify=vi.fn();
  const push=vi.fn(()=>true);
  const result=await publishDailyPuzzle(date,{
    checkout:()=> 'main', exists:()=>false, generate:()=>({sha:'example'}),push,verify,
    deploy:()=>{throw Error('deployment failed');},
  });
  expect(result).toMatchObject({status:'failed',stage:'deploy_cloudflare',commit:'example'});
  expect(push).toHaveBeenCalledTimes(1);
  expect(verify).not.toHaveBeenCalled();
});
