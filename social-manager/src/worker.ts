import type { AccountStore } from './accounts.js';
import type { AccountRow, DB, TargetRow } from './db.js';
import type { Events } from './events.js';
import { getMedia } from './media.js';
import type { Adapters } from './platforms/index.js';
import { ApiError, type PublishInput, type PublishProgress } from './platforms/types.js';

const MAX_ATTEMPTS = 5;
/** A claimed job is re-run after this long if the process dies mid-upload. */
const LEASE_MS = 30 * 60_000;
/** Give up if a platform is still processing after this long. */
const MAX_PROCESSING_MS = 3 * 60 * 60_000;

export interface WorkerOptions {
  pollMs?: number;
  concurrency?: number;
  now?: () => number;
}

export class Worker {
  private timer: NodeJS.Timeout | null = null;
  private refreshTimer: NodeJS.Timeout | null = null;
  private running = false;
  private now: () => number;

  constructor(
    private db: DB,
    private adapters: Adapters,
    private accounts: AccountStore,
    private events: Events,
    private opts: WorkerOptions = {},
  ) {
    this.now = opts.now ?? Date.now;
  }

  start(): void {
    this.timer = setInterval(() => void this.tick(), this.opts.pollMs ?? 3000);
    this.refreshTimer = setInterval(() => void this.refreshAll(), 60 * 60_000);
    void this.refreshAll();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  /** Runs every due job once. Safe to call repeatedly; overlapping calls are skipped. */
  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const now = this.now();
      const due = this.db.prepare(`SELECT * FROM post_targets WHERE status IN ('queued','uploading','processing')
        AND next_run_at <= ? ORDER BY next_run_at LIMIT ?`).all(now, this.opts.concurrency ?? 3) as unknown as TargetRow[];
      for (const t of due) {
        this.db.prepare('UPDATE post_targets SET next_run_at = ? WHERE id = ?').run(now + LEASE_MS, t.id);
      }
      await Promise.all(due.map((t) => this.run(t)));
    } finally {
      this.running = false;
    }
  }

  private update(id: number, fields: Partial<TargetRow>): void {
    const keys = Object.keys(fields);
    this.db.prepare(`UPDATE post_targets SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(...keys.map((k) => (fields as any)[k]), id);
    this.events.publish({ type: 'target', target: this.db.prepare('SELECT * FROM post_targets WHERE id = ?').get(id) });
  }

  private async freshInput(acct: AccountRow, t: TargetRow): Promise<PublishInput> {
    const adapter = this.adapters[acct.platform];
    let tokens = this.accounts.tokens(acct);
    const refreshed = await adapter.refreshIfNeeded(tokens, this.now());
    if (refreshed) {
      this.accounts.saveTokens(acct.id, refreshed);
      tokens = refreshed;
    }
    const media = getMedia(this.db, (this.db.prepare('SELECT media_id FROM posts WHERE id = ?').get(t.post_id) as { media_id: number }).media_id);
    return { accessToken: tokens.accessToken, platformUserId: acct.platform_user_id, filePath: media.path, fileSize: media.size, caption: t.caption };
  }

  private async run(t: TargetRow): Promise<void> {
    const acct = this.accounts.get(t.account_id);
    const adapter = this.adapters[t.platform];
    const checking = t.status === 'processing' && t.platform_ref;
    try {
      if (acct.status === 'needs_reauth') throw new ApiError('account needs to be reconnected', 401, null, true);
      const input = await this.freshInput(acct, t);
      let result: PublishProgress;
      if (checking) {
        result = await adapter.checkPublish(input, t.platform_ref!);
      } else {
        this.update(t.id, { status: 'uploading' });
        result = await adapter.startPublish(input);
      }
      this.apply(t, result);
    } catch (err) {
      this.fail(t, acct, err, Boolean(checking));
    }
  }

  private apply(t: TargetRow, r: PublishProgress): void {
    const now = this.now();
    if (r.state === 'published') {
      this.update(t.id, { status: 'published', platform_ref: r.ref, platform_post_id: r.postId, last_error: null });
    } else if (r.state === 'processing') {
      const startedAt = t.status === 'processing' ? Date.parse(`${t.updated_at.replace(' ', 'T')}Z`) : now;
      if (t.status === 'processing' && now - startedAt > MAX_PROCESSING_MS) {
        this.update(t.id, { status: 'failed', last_error: 'the platform was still processing after 3 hours' });
        return;
      }
      // Only touch updated_at when processing starts, so the 3-hour limit counts from there.
      if (t.status !== 'processing') this.update(t.id, { status: 'processing', platform_ref: r.ref, next_run_at: now + (r.checkInMs ?? 15_000) });
      else this.db.prepare('UPDATE post_targets SET next_run_at = ? WHERE id = ?').run(now + (r.checkInMs ?? 15_000), t.id);
    } else {
      this.update(t.id, { status: 'failed', last_error: r.error });
    }
  }

  private fail(t: TargetRow, acct: AccountRow, err: unknown, checking: boolean): void {
    const api = err instanceof ApiError ? err : null;
    const message = (err as Error).message ?? String(err);
    if (api?.authExpired) {
      this.accounts.setStatus(acct.id, 'needs_reauth', message);
      this.events.publish({ type: 'account', accountId: acct.id, status: 'needs_reauth', error: message });
      this.update(t.id, { status: 'failed', last_error: `${acct.platform} login expired; reconnect the account, then retry` });
      return;
    }
    const attempts = t.attempts + 1;
    if (api?.retryable && attempts < MAX_ATTEMPTS) {
      const backoff = 30_000 * 2 ** (attempts - 1);
      // A failed status check keeps the upload; a failed upload starts over.
      this.update(t.id, { status: checking ? 'processing' : 'queued', attempts, last_error: message, next_run_at: this.now() + backoff });
      return;
    }
    this.update(t.id, { status: 'failed', attempts, last_error: message });
  }

  /** Keeps tokens fresh so the status dots stay accurate between posts. */
  async refreshAll(): Promise<void> {
    const rows = this.db.prepare(`SELECT * FROM accounts WHERE status IN ('connected','error')`).all() as unknown as AccountRow[];
    for (const acct of rows) {
      try {
        const next = await this.adapters[acct.platform].refreshIfNeeded(this.accounts.tokens(acct), this.now());
        if (next) this.accounts.saveTokens(acct.id, next);
        else if (acct.status === 'error') this.accounts.setStatus(acct.id, 'connected');
      } catch (err) {
        const api = err instanceof ApiError ? err : null;
        const status = api?.authExpired ? 'needs_reauth' : 'error';
        this.accounts.setStatus(acct.id, status, (err as Error).message);
        this.events.publish({ type: 'account', accountId: acct.id, status, error: (err as Error).message });
      }
    }
  }
}
