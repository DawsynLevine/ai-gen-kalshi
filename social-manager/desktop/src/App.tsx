import { useCallback, useEffect, useRef, useState } from 'react';
import { api, desktop, PLATFORM_NAMES, PLATFORMS, type PendingPage, type Platform, type Post, type Summary } from './api';
import { ActivityIcon, BoltLogo, GearIcon, GroupIcon, PlatformIcon } from './icons';
import { SettingsModal, PendingPagesModal } from './settings';
import { useToast } from './ui';
import { Uploader } from './uploader';
import { ActivityView, GroupsView, PlatformView } from './views';

type View = 'groups' | Platform | 'activity';

export function App() {
  const toast = useToast();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [pending, setPending] = useState<PendingPage[]>([]);
  const [view, setView] = useState<View>('groups');
  const [settings, setSettings] = useState(false);
  const [pagesOpen, setPagesOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [s, p, pp] = await Promise.all([api.summary(), api.posts(), api.pendingPages()]);
      setSummary(s); setPosts(p); setLoadError(null);
      setPending((prev) => { if (pp.length > prev.length) setPagesOpen(true); return pp; });
    } catch (err) {
      setLoadError((err as Error).message);
    }
  }, []);

  // Live updates: coalesce bursts of events into one reload.
  useEffect(() => {
    void refresh();
    const stop = api.events((e) => {
      if (e.type === 'account') toast('info', 'An account changed status');
      if (timer.current) clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void refresh(), 400);
    });
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => { stop(); window.removeEventListener('focus', onFocus); };
  }, [refresh, toast]);

  if (!summary) {
    return (
      <div className="boot">
        <BoltLogo />
        <p>{loadError ? `Can't reach the backend: ${loadError}` : 'Starting…'}</p>
        {loadError && <button className="btn btn-ghost" onClick={() => void refresh()}>Try again</button>}
      </div>
    );
  }

  const active = posts.flatMap((p) => p.targets).filter((t) => ['queued', 'uploading', 'processing'].includes(t.status)).length;
  const failed = posts.flatMap((p) => p.targets).filter((t) => t.status === 'failed').length;
  const tabs: { id: View; label: React.ReactNode }[] = [
    { id: 'groups', label: <><GroupIcon /> Groups <span className="tab-count">({summary.groups.length})</span></> },
    ...PLATFORMS.map((p) => ({ id: p as View, label: <><PlatformIcon platform={p} size={24} /> {PLATFORM_NAMES[p]} <span className="tab-count">({summary.counts[p].total})</span></> })),
    { id: 'activity', label: <><ActivityIcon /> Activity {active > 0 && <span className="badge">{active}</span>}{failed > 0 && <span className="badge badge-red">{failed}</span>}</> },
  ];

  return (
    <div className={`app os-${desktop?.os ?? 'web'}`}>
      <header className="titlebar">
        <BoltLogo />
        <h1>Social Manager</h1>
        <span className="version">v1.0</span>
      </header>

      <main className="layout">
        <div className="left">
          <nav className="tabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} role="tab" aria-selected={view === t.id} className={`tab ${view === t.id ? 'tab-active' : ''}`} onClick={() => setView(t.id)}>{t.label}</button>
            ))}
          </nav>
          {pending.length > 0 && (
            <div className="banner">
              {pending.length} Facebook Page(s) waiting for a group.
              <button className="link" onClick={() => setPagesOpen(true)}>Choose groups</button>
            </div>
          )}
          <div className="divider" />
          {view === 'groups' && <GroupsView summary={summary} refresh={refresh} />}
          {(view === 'tiktok' || view === 'instagram' || view === 'facebook') && <PlatformView platform={view} summary={summary} refresh={refresh} />}
          {view === 'activity' && <ActivityView posts={posts} refresh={refresh} />}
        </div>
        <Uploader summary={summary} onPosted={() => { void refresh(); setView('activity'); }} />
      </main>

      <footer className="footer">
        <span className={`status-dot ${summary.total > 0 && summary.connected === summary.total ? 'status-connected' : summary.total ? 'status-error' : 'status-empty'}`} />
        <span>{summary.connected}/{summary.total} Accounts Connected</span>
        <span className="footer-sep" />
        {PLATFORMS.map((p) => (
          <span key={p} className="footer-count" title={`${summary.counts[p].connected} of ${summary.counts[p].total} ${PLATFORM_NAMES[p]} accounts connected`}>
            <PlatformIcon platform={p} size={22} /> {summary.counts[p].total}
          </span>
        ))}
        <button className="icon-btn footer-gear" aria-label="Settings" onClick={() => setSettings(true)}><GearIcon /></button>
      </footer>

      {settings && <SettingsModal onClose={() => { setSettings(false); void refresh(); }} />}
      {pagesOpen && pending.length > 0 && <PendingPagesModal pages={pending} summary={summary} onClose={() => setPagesOpen(false)} refresh={refresh} />}
    </div>
  );
}
