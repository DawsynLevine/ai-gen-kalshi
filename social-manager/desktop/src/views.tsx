import { useState } from 'react';
import { api, openExternal, PLATFORM_NAMES, PLATFORMS, type Account, type Group, type Platform, type Post, type Summary, type TargetStatus } from './api';
import { PlatformIcon, PlusIcon } from './icons';
import { ConfirmModal, Menu, Modal, PromptModal, StatusDot, useToast } from './ui';

type Refresh = () => void;

/** Starts a platform login in the user's browser. The account appears when they finish. */
export function useConnect() {
  const toast = useToast();
  return async (platform: Platform, groupId: number | null) => {
    try {
      const { url } = await api.startAuth(platform, groupId);
      await openExternal(url);
      toast('info', `Finish logging in to ${PLATFORM_NAMES[platform]} in your browser. The account appears here when you're done.`);
    } catch (err) {
      toast('error', (err as Error).message);
    }
  };
}

type AccountDialog = { kind: 'move' | 'remove'; account: Account } | null;

function AccountDialogs({ dialog, summary, onClose, refresh }: { dialog: AccountDialog; summary: Summary; onClose: () => void; refresh: Refresh }) {
  const toast = useToast();
  const [groupId, setGroupId] = useState<string>('');
  if (!dialog) return null;
  const a = dialog.account;
  const name = a.displayName ?? `${PLATFORM_NAMES[a.platform]} account`;
  if (dialog.kind === 'remove') {
    return (
      <ConfirmModal title={`Remove ${name}?`} confirmLabel="Remove"
        text={`This removes the account from Social Manager. To fully revoke access, also remove the app in ${PLATFORM_NAMES[a.platform]}'s settings.`}
        onClose={onClose} onConfirm={async () => { await api.removeAccount(a.id); toast('ok', `${name} removed`); refresh(); }} />
    );
  }
  const free = summary.groups.filter((g) => !g.accounts[a.platform] || g.accounts[a.platform]?.id === a.id);
  return (
    <Modal title={`Move ${name}`} onClose={onClose}>
      <label className="field"><span>Group</span>
        <select value={groupId} onChange={(e) => setGroupId(e.target.value)}>
          <option value="">Choose a group…</option>
          <option value="none">No group</option>
          {free.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </label>
      <p className="hint">Only groups without a {PLATFORM_NAMES[a.platform]} account are listed.</p>
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" disabled={!groupId} onClick={async () => {
          try { await api.moveAccount(a.id, groupId === 'none' ? null : Number(groupId)); refresh(); onClose(); }
          catch (err) { toast('error', (err as Error).message); }
        }}>Move</button>
      </div>
    </Modal>
  );
}

function accountMenu(a: Account, connect: ReturnType<typeof useConnect>, groupId: number | null, setDialog: (d: AccountDialog) => void) {
  return [
    { label: a.status === 'connected' ? 'Log in again' : 'Reconnect', onClick: () => void connect(a.platform, groupId) },
    { label: 'Move to another group', onClick: () => setDialog({ kind: 'move', account: a }) },
    'divider' as const,
    { label: 'Remove', danger: true, onClick: () => setDialog({ kind: 'remove', account: a }) },
  ];
}

// ---- Groups -----------------------------------------------------------------------------
export function GroupsView({ summary, refresh }: { summary: Summary; refresh: Refresh }) {
  const toast = useToast();
  const connect = useConnect();
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<Group | null>(null);
  const [deleting, setDeleting] = useState<Group | null>(null);
  const [dialog, setDialog] = useState<AccountDialog>(null);
  const full = summary.groups.filter((g) => PLATFORMS.every((p) => g.accounts[p]?.status === 'connected')).length;

  return (
    <section className="pane">
      <div className="pane-head">
        <h2>Groups <span className="count">({full}/{summary.groups.length} ready)</span></h2>
        <button className="btn btn-primary" onClick={() => setAdding(true)}><PlusIcon /> Add Group</button>
      </div>
      <p className="pane-sub">Each group has one TikTok, one Instagram and one Facebook account, and gets its own video.</p>

      {summary.groups.length === 0 ? (
        <div className="empty">
          <p>No groups yet. Create one for each set of three accounts.</p>
          <button className="btn btn-primary" onClick={() => setAdding(true)}><PlusIcon /> Add your first group</button>
        </div>
      ) : (
        <div className="group-grid">
          {summary.groups.map((g) => (
            <div key={g.id} className="card group-card">
              <div className="group-card-head">
                <span className="group-name" title={g.name}>{g.name}</span>
                <Menu label={`${g.name} actions`} items={[
                  { label: 'Rename', onClick: () => setRenaming(g) },
                  { label: 'Delete group', danger: true, onClick: () => setDeleting(g) },
                ]} />
              </div>
              {PLATFORMS.map((p) => {
                const a = g.accounts[p];
                return (
                  <div key={p} className="slot">
                    <span className="slot-icon"><PlatformIcon platform={p} size={20} /></span>
                    {a ? (
                      <>
                        <span className="slot-name" title={a.lastError ?? a.displayName ?? ''}>{a.displayName ?? PLATFORM_NAMES[p]}</span>
                        <StatusDot status={a.status} />
                        <Menu label={`${a.displayName} actions`} items={accountMenu(a, connect, g.id, setDialog)} />
                      </>
                    ) : (
                      <button className="slot-connect" disabled={!summary.platformsConfigured[p]}
                        title={summary.platformsConfigured[p] ? '' : `Add your ${PLATFORM_NAMES[p]} app keys in Settings first`}
                        onClick={() => void connect(p, g.id)}>
                        Connect {PLATFORM_NAMES[p]}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {summary.unassigned.length > 0 && (
        <div className="unassigned">
          <h3>Not in a group</h3>
          <div className="chips">
            {summary.unassigned.map((a) => (
              <div key={a.id} className="chip">
                <PlatformIcon platform={a.platform} size={16} /> {a.displayName ?? PLATFORM_NAMES[a.platform]}
                <StatusDot status={a.status} />
                <Menu items={accountMenu(a, connect, null, setDialog)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {adding && <PromptModal title="New group" label="Name" initial={`Channel #${summary.groups.length + 1}`} submitLabel="Create"
        onClose={() => setAdding(false)} onSubmit={async (name) => { await api.createGroup(name); refresh(); }} />}
      {renaming && <PromptModal title="Rename group" label="Name" initial={renaming.name} submitLabel="Save"
        onClose={() => setRenaming(null)} onSubmit={async (name) => { await api.renameGroup(renaming.id, name); refresh(); }} />}
      {deleting && <ConfirmModal title={`Delete ${deleting.name}?`} confirmLabel="Delete"
        text="Its accounts stay connected and move to “Not in a group”. Groups that already have posts can only be renamed."
        onClose={() => setDeleting(null)} onConfirm={async () => { await api.deleteGroup(deleting.id); toast('ok', 'Group deleted'); refresh(); }} />}
      <AccountDialogs dialog={dialog} summary={summary} onClose={() => setDialog(null)} refresh={refresh} />
    </section>
  );
}

// ---- One platform's accounts (the layout from the mockup) ----------------------------------
export function PlatformView({ platform, summary, refresh }: { platform: Platform; summary: Summary; refresh: Refresh }) {
  const connect = useConnect();
  const [dialog, setDialog] = useState<AccountDialog>(null);
  const rows: { account: Account; group: Group | null }[] = [
    ...summary.groups.flatMap((g) => (g.accounts[platform] ? [{ account: g.accounts[platform]!, group: g }] : [])),
    ...summary.unassigned.filter((a) => a.platform === platform).map((account) => ({ account, group: null })),
  ];
  const c = summary.counts[platform];
  const name = PLATFORM_NAMES[platform];

  return (
    <section className="pane">
      <div className="pane-head">
        <h2>{name} Accounts <span className="count">({c.connected}/{c.total})</span></h2>
        <button className="btn btn-primary" disabled={!summary.platformsConfigured[platform]}
          title={summary.platformsConfigured[platform] ? '' : `Add your ${name} app keys in Settings first`}
          onClick={() => void connect(platform, null)}><PlusIcon /> Add Account</button>
      </div>
      {platform === 'facebook' && <p className="pane-sub">Facebook connects Pages. After you log in, you choose which group each Page goes in.</p>}
      {platform === 'instagram' && <p className="pane-sub">Instagram accounts must be Business or Creator accounts.</p>}
      {platform === 'tiktok' && <p className="pane-sub">Until TikTok approves your app, posts are private (only you can see them).</p>}

      {rows.length === 0 ? (
        <div className="empty"><p>No {name} accounts yet.</p></div>
      ) : (
        <div className="account-grid">
          {rows.map(({ account: a, group }) => (
            <div key={a.id} className="card account-card">
              <StatusDot status={a.status} />
              <div className="avatar">
                {a.avatarUrl ? <img src={a.avatarUrl} alt="" referrerPolicy="no-referrer" /> : <PlatformIcon platform={platform} size={30} />}
              </div>
              <div className="account-name" title={a.displayName ?? ''}>{a.displayName ?? name}</div>
              <div className="account-group">{group?.name ?? 'No group'}</div>
              <Menu label={`${a.displayName} actions`} items={accountMenu(a, connect, group?.id ?? null, setDialog)} />
            </div>
          ))}
        </div>
      )}
      <AccountDialogs dialog={dialog} summary={summary} onClose={() => setDialog(null)} refresh={refresh} />
    </section>
  );
}

// ---- Activity -------------------------------------------------------------------------------
const TARGET_TEXT: Record<TargetStatus, string> = {
  queued: 'Scheduled', uploading: 'Uploading', processing: 'Processing', published: 'Posted', failed: 'Failed', canceled: 'Canceled',
};

export function ActivityView({ posts, refresh }: { posts: Post[]; refresh: Refresh }) {
  const toast = useToast();
  const act = async (fn: () => Promise<unknown>) => { try { await fn(); refresh(); } catch (err) { toast('error', (err as Error).message); } };
  return (
    <section className="pane">
      <div className="pane-head"><h2>Activity</h2></div>
      {posts.length === 0 ? <div className="empty"><p>Nothing posted yet.</p></div> : (
        <div className="activity">
          {posts.map((p) => (
            <div key={p.id} className="card activity-row">
              <div className="activity-main">
                <div className="activity-file" title={p.filename}>{p.filename}</div>
                <div className="muted small">{p.group_name} · {new Date(p.scheduled_at).toLocaleString()}</div>
              </div>
              <div className="activity-targets">
                {p.targets.map((t) => (
                  <div key={t.id} className={`target target-${t.status}`} title={t.last_error ?? ''}>
                    <PlatformIcon platform={t.platform} size={16} />
                    <span>{TARGET_TEXT[t.status]}{t.status === 'queued' && t.attempts > 0 ? ' (retrying)' : ''}</span>
                    {(t.status === 'failed' || t.status === 'canceled') && <button className="link" onClick={() => act(() => api.retry(t.id))}>Retry</button>}
                    {t.status === 'queued' && <button className="link" onClick={() => act(() => api.cancel(t.id))}>Cancel</button>}
                  </div>
                ))}
              </div>
              {p.targets.some((t) => t.status === 'failed' && t.last_error) && (
                <div className="activity-errors">
                  {p.targets.filter((t) => t.status === 'failed' && t.last_error).map((t) => (
                    <div key={t.id} className="error-line">{PLATFORM_NAMES[t.platform]}: {t.last_error!.replace(new RegExp(`^${t.platform}:\\s*`, 'i'), '')}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
