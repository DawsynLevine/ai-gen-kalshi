import { useEffect, useState } from 'react';
import { api, desktop, type PendingPage, type Summary } from './api';
import { FolderIcon } from './icons';
import { Modal, useToast } from './ui';

const SECRET_FIELDS = ['tiktokClientSecret', 'instagramAppSecret', 'facebookAppSecret'];

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [s, setS] = useState<Record<string, any> | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void desktop?.getSettings().then(setS); }, []);

  if (!desktop) {
    return (
      <Modal title="Settings" onClose={onClose}>
        <p className="muted">Settings are only available in the desktop app. In development, set them in social-manager/.env.</p>
      </Modal>
    );
  }
  if (!s) return null;

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setS({ ...s, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });
  const base = (s.publicUrl || `http://127.0.0.1:${s.port}`).replace(/\/$/, '');
  const text = (k: string, label: string, placeholder = '') => (
    <label className="field"><span>{label}</span><input value={s[k] ?? ''} onChange={set(k)} placeholder={placeholder} spellCheck={false} /></label>
  );
  const secret = (k: string, label: string) => (
    <label className="field"><span>{label}</span>
      <input type="password" value={s[k] ?? ''} onChange={set(k)} autoComplete="off"
        placeholder={s.secretsSet?.[k] ? 'Saved. Type to replace' : 'Not set'} />
    </label>
  );

  return (
    <Modal title="Settings" onClose={onClose} width={640}>
      <form className="settings" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const out: Record<string, unknown> = { ...s };
          for (const f of SECRET_FIELDS) if (!out[f]) delete out[f];
          await desktop!.saveSettings(out);
          toast('ok', 'Saved. The backend restarted with the new settings.');
          onClose();
        } catch (err) {
          toast('error', (err as Error).message);
        } finally {
          setBusy(false);
        }
      }}>
        {!s.keychain && <div className="warn">Your system keychain isn't available, so app secrets are saved without encryption on this computer.</div>}

        <h4>Connection</h4>
        <div className="row2">
          {text('publicUrl', 'Public URL (https, for platform logins)', `http://127.0.0.1:${s.port}`)}
          <label className="field"><span>Port</span><input type="number" value={s.port} onChange={set('port')} /></label>
        </div>
        <div className="redirects">
          <span className="muted small">Add these redirect URLs in each platform's developer console:</span>
          {['tiktok', 'instagram', 'facebook'].map((p) => <code key={p}>{base}/auth/{p}/callback</code>)}
        </div>
        <label className="field"><span>Pipeline output folder</span>
          <div className="input-btn">
            <input value={s.pipelineOutDir} onChange={set('pipelineOutDir')} placeholder="pipeline/out in this repo" spellCheck={false} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={async () => { const d = await desktop!.pickFolder(); if (d) setS({ ...s, pipelineOutDir: d }); }}><FolderIcon /> Browse</button>
          </div>
        </label>

        <h4>TikTok</h4>
        <div className="row2">{text('tiktokClientKey', 'Client key')}{secret('tiktokClientSecret', 'Client secret')}</div>
        <div className="row2">
          <label className="field"><span>Privacy</span>
            <select value={s.tiktokPrivacyLevel} onChange={set('tiktokPrivacyLevel')}>
              <option value="SELF_ONLY">Only me (required until TikTok approves your app)</option>
              <option value="PUBLIC_TO_EVERYONE">Everyone</option>
              <option value="MUTUAL_FOLLOW_FRIENDS">Friends</option>
              <option value="FOLLOWER_OF_CREATOR">Followers</option>
            </select>
          </label>
          <label className="field check-field"><input type="checkbox" className="check" checked={s.tiktokBrandedContent} onChange={set('tiktokBrandedContent')} /><span>Label posts as a paid partnership</span></label>
        </div>

        <h4>Instagram</h4>
        <div className="row2">{text('instagramAppId', 'App ID')}{secret('instagramAppSecret', 'App secret')}</div>

        <h4>Facebook</h4>
        <div className="row2">{text('facebookAppId', 'App ID')}{secret('facebookAppSecret', 'App secret')}</div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Restarting…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

/** Facebook login returns every Page the user manages; this puts each one in a group. */
export function PendingPagesModal({ pages, summary, onClose, refresh }: { pages: PendingPage[]; summary: Summary; onClose: () => void; refresh: () => void }) {
  const toast = useToast();
  const [choice, setChoice] = useState<Record<string, string>>({});
  const free = summary.groups.filter((g) => !g.accounts.facebook);
  const taken = new Set(Object.values(choice).filter((v) => v && v !== 'none'));
  return (
    <Modal title="Put your Facebook Pages in groups" onClose={onClose} width={560}>
      <p className="muted">Facebook returned {pages.length} Page(s). Choose a group for each one you want to use.</p>
      <div className="pages">
        {pages.map((p) => (
          <div key={p.page_id} className="page-row">
            {p.picture_url ? <img src={p.picture_url} alt="" referrerPolicy="no-referrer" /> : <div className="page-ph" />}
            <span className="page-name">{p.name ?? p.page_id}</span>
            <select value={choice[p.page_id] ?? ''} onChange={(e) => setChoice({ ...choice, [p.page_id]: e.target.value })}>
              <option value="">Skip</option>
              <option value="none">Connect, no group yet</option>
              {free.map((g) => <option key={g.id} value={g.id} disabled={taken.has(String(g.id)) && choice[p.page_id] !== String(g.id)}>{g.name}</option>)}
            </select>
          </div>
        ))}
      </div>
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose}>Later</button>
        <button className="btn btn-primary" disabled={Object.values(choice).every((v) => !v)} onClick={async () => {
          try {
            for (const [pageId, v] of Object.entries(choice)) if (v) await api.connectPage(pageId, v === 'none' ? null : Number(v));
            toast('ok', 'Facebook Pages connected');
            refresh();
            onClose();
          } catch (err) {
            toast('error', (err as Error).message);
            refresh();
          }
        }}>Connect</button>
      </div>
    </Modal>
  );
}
