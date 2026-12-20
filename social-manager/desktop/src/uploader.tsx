import { useRef, useState } from 'react';
import { api, formatBytes, PLATFORM_NAMES, PLATFORMS, type Platform, type Summary } from './api';
import { CloudIcon, FolderIcon, PlatformIcon, SendIcon, UploadIcon, XIcon } from './icons';
import { useToast } from './ui';

interface Item {
  key: string;
  filename: string;
  size: number;
  file?: File;            // set until uploaded
  mediaId?: number;       // set once the backend has it
  caption: string;
  groupId: number | null;
  progress: number | null;
  error?: string;
}

const MAX = 10 * 1024 ** 3;
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

export function Uploader({ summary, onPosted }: { summary: Summary; onPosted: () => void }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [drag, setDrag] = useState(false);
  const [platforms, setPlatforms] = useState<Record<Platform, boolean>>({ tiktok: true, instagram: true, facebook: true });
  const [stagger, setStagger] = useState(0);
  const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(false);

  const update = (key: string, patch: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const used = new Set(items.map((i) => i.groupId).filter((g) => g != null));
  const nextFreeGroup = (taken: Set<unknown>) => summary.groups.find((g) => !taken.has(g.id))?.id ?? null;

  function addFiles(files: FileList | File[]) {
    const taken = new Set(used);
    const added: Item[] = [];
    for (const f of Array.from(files)) {
      if (!/\.(mp4|mov)$/i.test(f.name)) { toast('error', `${f.name}: only MP4 and MOV files`); continue; }
      if (f.size > MAX) { toast('error', `${f.name} is larger than 10 GB`); continue; }
      const groupId = nextFreeGroup(taken);
      if (groupId != null) taken.add(groupId);
      added.push({ key: crypto.randomUUID(), filename: f.name, size: f.size, file: f, caption: '', groupId, progress: null });
    }
    setItems((xs) => [...xs, ...added]);
  }

  async function importDay() {
    try {
      const r = await api.importPipeline(date);
      const have = new Set(items.map((i) => i.mediaId));
      const taken = new Set(used);
      const added = r.imported.filter((m) => !have.has(m.id)).map((m): Item => {
        const groupId = nextFreeGroup(taken);
        if (groupId != null) taken.add(groupId);
        return { key: `m${m.id}`, filename: m.filename, size: m.size, mediaId: m.id, caption: m.default_caption ?? '', groupId, progress: 1 };
      });
      setItems((xs) => [...xs, ...added]);
      toast(added.length ? 'ok' : 'info', added.length ? `Added ${added.length} video(s) from ${date}` : `No new videos in ${date}`);
      for (const s of r.skipped) toast('error', `Skipped ${s.file}: ${s.reason}`);
    } catch (err) {
      toast('error', (err as Error).message);
    }
  }

  const chosen = PLATFORMS.filter((p) => platforms[p]);
  const allSelected = chosen.length === PLATFORMS.length;
  const problems = [
    items.length === 0 && 'Add at least one video',
    items.some((i) => i.groupId == null) && 'Pick a group for every video',
    used.size !== items.filter((i) => i.groupId != null).length && 'Each group can only get one video',
    chosen.length === 0 && 'Choose at least one platform',
    items.some((i) => !/#ad\b/i.test(i.caption)) && 'Every caption needs #ad',
  ].filter(Boolean) as string[];

  async function post() {
    setBusy(true);
    try {
      // 1. Upload any files the backend doesn't have yet.
      const ready: Item[] = [];
      for (const it of items) {
        if (it.mediaId) { ready.push(it); continue; }
        update(it.key, { progress: 0, error: undefined });
        try {
          const m = await api.upload(it.file!, it.caption, (f) => update(it.key, { progress: f }));
          update(it.key, { mediaId: m.id, progress: 1, file: undefined });
          ready.push({ ...it, mediaId: m.id });
        } catch (err) {
          update(it.key, { error: (err as Error).message, progress: null });
          throw err;
        }
      }
      // 2. One batch: every group gets its video on the chosen platforms.
      const r = await api.postBatch(ready.map((it) => ({ mediaId: it.mediaId!, groupId: it.groupId!, caption: it.caption, platforms: chosen })), stagger);
      toast('ok', `Queued ${r.posts.length} video(s) to ${r.posts.length * chosen.length} account(s)`);
      setItems([]);
      onPosted();
    } catch (err) {
      toast('error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="uploader card">
      <div className="uploader-head">
        <CloudIcon />
        <div>
          <h2>Video Uploader</h2>
          <p className="muted">Give each group its own video. Each one posts to that group's TikTok, Instagram and Facebook.</p>
        </div>
      </div>

      <div
        className={`drop ${drag ? 'drop-active' : ''}`}
        role="button" tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
      >
        <UploadIcon />
        <strong>Drag &amp; Drop Videos Here</strong>
        <span className="muted">or click to browse</span>
        <span className="pill">MP4 • MOV • Up to 10 GB</span>
        <input ref={input} type="file" accept="video/mp4,video/quicktime,.mp4,.mov" multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
      </div>

      <div className="import-row">
        <FolderIcon />
        <span>From pipeline</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Pipeline date" />
        <button className="btn btn-ghost btn-sm" onClick={importDay}>Import</button>
      </div>

      {items.length > 0 && (
        <div className="queue">
          {items.map((it) => (
            <div key={it.key} className={`queue-item ${it.error ? 'has-error' : ''}`}>
              <div className="queue-top">
                <span className="queue-name" title={it.filename}>{it.filename}</span>
                <span className="muted small">{formatBytes(it.size)}</span>
                <button className="icon-btn" aria-label={`Remove ${it.filename}`} disabled={busy} onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))}><XIcon /></button>
              </div>
              <select value={it.groupId ?? ''} disabled={busy} onChange={(e) => update(it.key, { groupId: e.target.value ? Number(e.target.value) : null })} aria-label="Group">
                <option value="">Choose a group…</option>
                {summary.groups.map((g) => (
                  <option key={g.id} value={g.id} disabled={used.has(g.id) && it.groupId !== g.id}>{g.name}</option>
                ))}
              </select>
              <textarea rows={2} value={it.caption} disabled={busy} maxLength={2200} placeholder="Caption (must include #ad)"
                onChange={(e) => update(it.key, { caption: e.target.value })} aria-label="Caption" />
              {!/#ad\b/i.test(it.caption) && <div className="warn small">Add #ad: promo posts must say they're ads.</div>}
              {it.progress != null && it.progress < 1 && <div className="progress"><div style={{ width: `${Math.round(it.progress * 100)}%` }} /></div>}
              {it.error && <div className="error-line small">{it.error}</div>}
            </div>
          ))}
        </div>
      )}

      <div className="post-to">
        <div className="post-to-head">
          <h3>Post To</h3>
          <label className="check-label muted small">Select All
            <input type="checkbox" className="check" checked={allSelected}
              onChange={() => setPlatforms(Object.fromEntries(PLATFORMS.map((p) => [p, !allSelected])) as Record<Platform, boolean>)} />
          </label>
        </div>
        {PLATFORMS.map((p) => (
          <label key={p} className="post-to-row">
            <PlatformIcon platform={p} size={24} />
            <span><strong>{PLATFORM_NAMES[p]}</strong> <span className="muted">({summary.counts[p].connected} accounts)</span></span>
            <input type="checkbox" className="check" checked={platforms[p]} onChange={(e) => setPlatforms({ ...platforms, [p]: e.target.checked })} />
          </label>
        ))}
        <label className="stagger">
          <span className="muted small">Minutes between groups</span>
          <input type="number" min={0} max={1440} value={stagger} onChange={(e) => setStagger(Math.max(0, Number(e.target.value) || 0))} />
        </label>
      </div>

      <button className="btn btn-primary btn-big" disabled={busy || problems.length > 0} onClick={post} title={problems.join(' · ')}>
        <SendIcon /> {busy ? 'Uploading…' : 'Upload & Post'}
      </button>
      {items.length > 0 && problems.length > 0 && <div className="muted small center">{problems[0]}</div>}
    </aside>
  );
}
