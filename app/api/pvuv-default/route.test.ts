import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';

function request(headers: HeadersInit = {}) {
  return new Request('https://www.samuraisudoku.net/api/pvuv-default', { headers });
}

describe('PVUV geographic default', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['1', 'production', 'US', true],
    ['1', 'production', 'CA', false],
    ['1', 'production', 'XX', false],
    ['1', 'production', 'US, CA', false],
    ['1', 'production', undefined, false],
    ['1', 'preview', 'US', false],
    ['1', 'development', 'US', false],
    [undefined, 'production', 'US', false],
    ['1', undefined, 'US', false],
  ])('evaluates Vercel=%s environment=%s country=%s', async (vercel, env, country, expected) => {
    vi.stubEnv('VERCEL', vercel);
    vi.stubEnv('VERCEL_ENV', env);
    const response = GET(request(country ? { 'x-vercel-ip-country': country } : {}));
    expect(response.status).toBe(200);
    expect(await response.json()).toBe(expected);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('vary')).toBe('*');
    expect(response.headers.has('set-cookie')).toBe(false);
  });

  it.each(['sec-gpc', 'dnt'])('respects the %s header', async (header) => {
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('VERCEL_ENV', 'production');
    const response = GET(request({ 'x-vercel-ip-country': 'US', [header]: '1' }));
    expect(await response.json()).toBe(false);
  });
});
