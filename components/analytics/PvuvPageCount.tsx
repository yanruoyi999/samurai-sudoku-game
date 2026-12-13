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
  const [choicePath, showChoice] = useState<string | null>(null);
  const [counting, setCounting] = useState(false);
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
      if (page.sent) {
        setCounting(true);
        showChoice(pathname);
        return;
      }
      if (policy?.page === page) return;
      const request = fetchPageCountDefault(pathname);
      if (!request) return;
      const pending = { page, enabled: false };
      policy = pending;
      void request.then((enabled) => {
        if (active && policy === pending && !page.sent) {
          setCounting(false);
          showChoice(!enabled && getPageCountPreference() === 'default' && canCountHere() ? pathname : null);
        }
        pending.enabled = enabled;
        if (active && policy === pending) countVisiblePage();
      });
    };
    window.addEventListener('page-count-accepted', countVisiblePage);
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
      window.removeEventListener('page-count-accepted', countVisiblePage);
      stopWatchingPreferences();
      navigation?.removeEventListener('currententrychange', countVisiblePage);
      window.removeEventListener('hashchange', countVisiblePage);
      window.removeEventListener('popstate', countVisiblePage);
      document.removeEventListener('visibilitychange', countVisiblePage);
    };
  }, [pathname, params]);
  useEffect(() => {
    const hide = (event: Event) => {
      if (event.type === 'storage') {
        const { key, newValue } = event as StorageEvent;
        if (key !== 'pvuv-permission-v1' || newValue === 'yes') return;
      }
      showChoice(null);
    };
    window.addEventListener('storage', hide);
    window.addEventListener('hashchange', hide);
    return () => {
      window.removeEventListener('storage', hide);
      window.removeEventListener('hashchange', hide);
    };
  }, []);
  if (!pathname || choicePath !== pathname || params?.toString()) return null;
  const isZh = pathname.startsWith('/zh');
  function choose(allow: boolean) {
    try {
      setPageCountPreference(allow ? 'yes' : 'no');
      showChoice(null);
      window.dispatchEvent(new Event('page-count-accepted'));
    } catch {
      // Storage unavailable: leave counting off.
      showChoice(null);
    }
  }
  return (
    <aside className="mx-auto my-4 max-w-3xl rounded-xl border p-4 text-sm print:hidden">
      <p>{counting ? (isZh ? 'PVUV 统计已开启。PVUV 在本浏览器保存随机编号。' : 'PVUV usage counts are on. PVUV stores random IDs in this browser.') : (isZh ? '允许使用 PVUV 统计访问吗？PVUV 会在此浏览器保存随机编号。可随时在隐私页关闭。' : 'Allow PVUV usage counts? PVUV stores random IDs in this browser. You can opt out anytime in Privacy.')}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {!counting && (<button type="button" className="min-h-11 rounded border px-4" onClick={() => choose(true)}>{isZh ? '允许统计' : 'Allow counts'}</button>)}
        <button type="button" className="min-h-11 rounded border px-4" onClick={() => choose(false)}>{counting ? (isZh ? '关闭统计' : 'Turn off counts') : (isZh ? '不允许' : 'Decline')}</button>
        <a className="underline" href={isZh ? '/zh/privacy' : '/en/privacy'}>{isZh ? '隐私说明' : 'Privacy'}</a>
      </div>
    </aside>
  );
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
