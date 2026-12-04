import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fetchPageCountDefault,
  getPageCountPreference,
  onPageCountPreferenceChange,
  reportPageCount,
  setPageCountPreference,
} from './pvuv';

const host = 'www.samuraisudoku.net';
const path = '/en/games/samurai';
const store = new Map<string, string>();
const request = vi.fn().mockResolvedValue({});
function visit(url: string) {
  Object.assign(window, { location: new URL(url) });
}
function count(defaultEnabled = false) {
  return reportPageCount(window.location.pathname, defaultEnabled);
}

describe('optional page counts', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('document', { querySelector: () => null });
    vi.stubGlobal('fetch', request);
    store.clear();
    request.mockReset().mockResolvedValue({});
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    };
    vi.stubGlobal('localStorage', storage);
    Object.assign(window, { localStorage: storage });
    visit('https://' + host + path);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });
  it('rechecks only preference changes from this origin’s storage and stops on cleanup', () => {
    const events = new EventTarget();
    window.addEventListener = events.addEventListener.bind(events);
    window.removeEventListener = events.removeEventListener.bind(events);
    const check = vi.fn();
    const stop = onPageCountPreferenceChange(check);
    const change = (
      key: string,
      newValue: string | null,
      storageArea: object = localStorage,
    ) => {
      events.dispatchEvent(
        Object.assign(new Event('storage'), { key, newValue, storageArea }),
      );
    };
    change('unrelated', 'yes');
    change('pvuv-permission-v1', 'yes', {});
    expect(check).not.toHaveBeenCalled();
    change('pvuv-permission-v1', 'yes');
    change('pvuv-permission-v1', 'no');
    change('pvuv-permission-v1', null);
    expect(check).toHaveBeenCalledTimes(3);
    stop();
    change('pvuv-permission-v1', 'yes');
    expect(check).toHaveBeenCalledTimes(3);
  });
  it('sends a real public page with only five documented fields after explicit consent', () => {
    expect(count()).toBe(false);
    expect(store.size).toBe(0);
    setPageCountPreference('yes');
    expect(count()).toBe(true);
    expect(request).toHaveBeenCalledOnce();
    const [url, options] = request.mock.calls[0];
    expect(url).toBe('https://in.pvuv.ai/in');
    expect(options).toMatchObject({
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });
    const data = JSON.parse(options.body);
    expect(data).toEqual({
      s: '2NFAnFtq',
      e: 'pageview',
      u: 'https://' + host + path,
      vid: expect.any(String),
      sid: expect.any(String),
    });
    expect(data.vid).not.toEqual(data.sid);
    setPageCountPreference('no');
    expect(Array.from(store)).toEqual([['pvuv-permission-v1', 'no']]);
    expect(count(true)).toBe(false);
    setPageCountPreference('default');
    expect(store.size).toBe(0);
  });
  it('counts on a true regional default without persisting implied permission', async () => {
    let resolvePolicy!: (response: Response) => void;
    request.mockReturnValueOnce(new Promise((resolve) => { resolvePolicy = resolve; }));
    const policy = fetchPageCountDefault(path);
    expect(request).toHaveBeenCalledWith('/api/pvuv-default', {
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
    });
    expect(count()).toBe(false);
    expect(store.size).toBe(0);
    resolvePolicy(Response.json(true));
    expect(count(await policy)).toBe(true);
    expect(getPageCountPreference()).toBe('default');
    expect(store.has('pvuv-permission-v1')).toBe(false);
  });
  it.each([
    [false, 200],
    ['true', 200],
    [{ enabled: true }, 200],
    [true, 503],
  ])('ignores an unapproved default (%o, status %s)', async (body, status) => {
    request.mockResolvedValueOnce(Response.json(body, { status }));
    expect(count(await fetchPageCountDefault(path))).toBe(false);
    expect(store.size).toBe(0);
    expect(request).toHaveBeenCalledOnce();
  });
  it('keeps defaults off when the policy request fails or returns malformed JSON', async () => {
    request.mockRejectedValueOnce(new Error('offline'));
    expect(await fetchPageCountDefault(path)).toBe(false);
    request.mockResolvedValueOnce(new Response('invalid JSON'));
    expect(await fetchPageCountDefault(path)).toBe(false);
    expect(store.size).toBe(0);
  });
  it('checks the current preference after an in-flight lookup', async () => {
    request.mockResolvedValueOnce(Response.json(true));
    const policy = fetchPageCountDefault(path);
    setPageCountPreference('no');
    expect(count(await policy)).toBe(false);
    expect(request).toHaveBeenCalledOnce();
    expect(fetchPageCountDefault(path)).toBeUndefined();
    expect(store.has('pvuv-visitor-v1')).toBe(false);
  });
  it('uses an existing explicit grant without requesting the geographic default', () => {
    store.set('pvuv-permission-v1', 'yes');
    expect(fetchPageCountDefault(path)).toBeUndefined();
    expect(count()).toBe(true);
    expect(request).toHaveBeenCalledOnce();
  });
  it.each(['?token=secret', '#secret', '?qa=1', '?q=private'])(
    'skips query and fragment URLs %s',
    (suffix) => {
      visit('https://' + host + path + suffix);
      expect(fetchPageCountDefault(path)).toBeUndefined();
      setPageCountPreference('yes');
      expect(count(true)).toBe(false);
      expect(request).not.toHaveBeenCalled();
    },
  );
  it.each([
    '/admin',
    '/en/search',
    '/en/unknown-token',
    '/api/download/secret',
    '/en/support',
    '/en/games/samurai/pdf',
    '/en/games/saved',
  ])('never sends %s', (pathname) => {
    visit('https://' + host + pathname);
    expect(fetchPageCountDefault(pathname)).toBeUndefined();
    setPageCountPreference('yes');
    expect(count(true)).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
  it.each([
    { doNotTrack: '1' },
    { globalPrivacyControl: true },
    { webdriver: true },
  ])('honours browser or QA suppression %o', (flags) => {
    vi.stubGlobal('navigator', flags);
    expect(fetchPageCountDefault(path)).toBeUndefined();
    setPageCountPreference('yes');
    expect(count(true)).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
  it('fails closed on preview hosts, preview builds, and blocked storage', () => {
    visit('https://preview.vercel.app' + path);
    expect(fetchPageCountDefault(path)).toBeUndefined();
    expect(count(true)).toBe(false);
    visit('https://' + host + path);
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', 'preview');
    expect(fetchPageCountDefault(path)).toBeUndefined();
    expect(count(true)).toBe(false);
    vi.stubEnv('NEXT_PUBLIC_VERCEL_ENV', 'production');
    vi.stubGlobal('localStorage', {
      getItem() {
        throw new Error('denied');
      },
    });
    expect(getPageCountPreference()).toBeNull();
    expect(fetchPageCountDefault(path)).toBeUndefined();
    expect(count(true)).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
  it('reuses real IDs, rotates visits after 30 minutes and visitors after 30 days', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T00:00:00Z'));
    setPageCountPreference('yes');
    function ids() {
      expect(count()).toBe(true);
      const data = JSON.parse(request.mock.lastCall![1].body);
      return [data.vid, data.sid];
    }
    const first = ids();
    expect(ids()).toEqual(first);
    vi.advanceTimersByTime(31 * 60000);
    const later = ids();
    expect(later[0]).toBe(first[0]);
    expect(later[1]).not.toBe(first[1]);
    vi.advanceTimersByTime(30 * 86400000);
    expect(ids()[0]).not.toBe(first[0]);
  });
  it('respects the existing Samurai analytics opt-out across tabs and in memory', () => {
    window.__samuraiAnalyticsOptOut = true;
    expect(fetchPageCountDefault(path)).toBeUndefined();
    expect(count(true)).toBe(false);
    window.__samuraiAnalyticsOptOut = false;
    localStorage.setItem('samurai_sudoku_analytics_opt_out', '1');
    expect(fetchPageCountDefault(path)).toBeUndefined();
    setPageCountPreference('yes');
    expect(count(true)).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
});
