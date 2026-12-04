'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { applyAnalyticsOptOutFromUrl } from '@/lib/analytics/opt-out';
import {
  canCountHere,
  fetchPageCountDefault,
  getPageCountPreference,
  onPageCountPreferenceChange,
  reportPageCount,
  setPageCountPreference,
  type PageCountPreferenceValue,
} from '@/lib/analytics/pvuv';

function PageCountListener() {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = useRef({ key: '', sent: false });
  useEffect(() => {
    if (!pathname) return;
    let active = true;
    let policy: { page: typeof current.current; enabled: boolean } | undefined;
    const countVisiblePage = () => {
      const { pathname: path, search, hash } = window.location;
      const key = path + (search || hash ? '?' : '');
      if (current.current.key !== key) current.current = { key, sent: false };
      if (
        search &&
        (params?.has('analytics') || params?.has('samurai_analytics'))
      )
        applyAnalyticsOptOutFromUrl();
      const page = current.current;
      if (page.sent || document.visibilityState !== 'visible') return;
      page.sent = reportPageCount(pathname, policy?.page === page && policy.enabled);
      if (page.sent || policy?.page === page) return;
      const request = fetchPageCountDefault(pathname);
      if (!request) return;
      const pending = { page, enabled: false };
      policy = pending;
      void request.then((enabled) => {
        pending.enabled = enabled;
        if (active && policy === pending) countVisiblePage();
      });
    };
    const stopWatchingPreferences = onPageCountPreferenceChange(countVisiblePage);
    countVisiblePage();
    const navigation = (window as Window & { navigation?: EventTarget })
      .navigation;
    navigation?.addEventListener('currententrychange', countVisiblePage);
    window.addEventListener('hashchange', countVisiblePage);
    window.addEventListener('popstate', countVisiblePage);
    document.addEventListener('visibilitychange', countVisiblePage);
    return () => {
      active = false;
      stopWatchingPreferences();
      navigation?.removeEventListener('currententrychange', countVisiblePage);
      window.removeEventListener('hashchange', countVisiblePage);
      window.removeEventListener('popstate', countVisiblePage);
      document.removeEventListener('visibilitychange', countVisiblePage);
    };
  }, [pathname, params]);
  return null;
}

export function PvuvPageCount() {
  return (
    <Suspense fallback={null}>
      <PageCountListener />
    </Suspense>
  );
}

export function PageCountPreference({ isZh }: { isZh: boolean }) {
  const [choice, setChoice] = useState<PageCountPreferenceValue | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const update = () => {
      const stored = getPageCountPreference();
      setChoice(stored);
      setAvailable(stored !== null && canCountHere());
    };
    update();
    window.addEventListener('storage', update);
    return () => window.removeEventListener('storage', update);
  }, []);
  return (
    <div className="mt-3 space-y-2">
      <label className="inline-flex items-center gap-2">
        {isZh ? 'PVUV 页面访问统计' : 'PVUV page counts'}
        <select
          className="rounded border border-input bg-background px-2 py-1"
          value={choice ?? 'default'}
          disabled={choice === null}
          onChange={(e) => {
            const value = e.target.value as PageCountPreferenceValue;
            try {
              setPageCountPreference(value);
              setChoice(value);
              setError(false);
            } catch {
              setError(true);
            }
          }}
        >
          <option value="default">{isZh ? '按地区设置' : 'Use regional default'}</option>
          <option value="yes">{isZh ? '允许统计' : 'Allow counting'}</option>
          <option value="no">{isZh ? '关闭统计' : 'Turn counting off'}</option>
        </select>
      </label>
      {available === false && (
        <p>
          {isZh
            ? '当前浏览环境已停用 PVUV 统计。'
            : 'PVUV counting is disabled in this browsing context.'}
        </p>
      )}
      {error && (
        <p role="status">
          {isZh
            ? '浏览器未能保存此设置。'
            : 'The browser could not save this setting.'}
        </p>
      )}
    </div>
  );
}
