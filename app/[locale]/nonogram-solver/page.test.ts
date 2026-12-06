import { describe, expect, it } from 'vitest';
import { generateMetadata } from './page';
import sitemap from '@/app/sitemap';
import { buildLocalizedUrl } from '@/lib/seo';

describe('Nonogram publication metadata', () => {
  it('uses distinct titles, self-canonicals and complete reciprocity', async () => {
    const en = await generateMetadata({ params: Promise.resolve({ locale: 'en' }) });
    const zh = await generateMetadata({ params: Promise.resolve({ locale: 'zh' }) });
    expect(en.title).toContain('Nonogram Solver');
    expect(zh.title).toContain('数织求解器');
    expect(en.robots).toEqual({ index: true, follow: true });
    expect(zh.robots).toEqual({ index: true, follow: true });
    const href = '/nonogram-solver';
    expect(en.alternates?.canonical).toBe(buildLocalizedUrl('en', href));
    expect(zh.alternates?.canonical).toBe(buildLocalizedUrl('zh', href));
    expect(en.alternates?.languages).toEqual(zh.alternates?.languages);
    expect(en.alternates?.languages).toEqual({
      en: buildLocalizedUrl('en', href),
      zh: buildLocalizedUrl('zh', href),
      'x-default': buildLocalizedUrl('en', href),
    });
  });

  it('lists both localized solver URLs with reciprocal sitemap alternates', async () => {
    const href = '/nonogram-solver';
    const routes = (await sitemap()).filter(({ url }) => url.endsWith(href));
    expect(routes.map(({ url }) => url).sort()).toEqual([
      buildLocalizedUrl('en', href), buildLocalizedUrl('zh', href),
    ].sort());
    for (const route of routes) {
      expect(route.alternates?.languages).toEqual({
        en: buildLocalizedUrl('en', href),
        zh: buildLocalizedUrl('zh', href),
        'x-default': buildLocalizedUrl('en', href),
      });
    }
  });
});
