import type { TokenCipher } from './crypto.js';
import { PLATFORMS, type AccountRow, type AccountStatus, type DB, type GroupRow, type Platform } from './db.js';
import type { ConnectedAccount, FacebookPage, TokenSet } from './platforms/types.js';

export class UserError extends Error {
  constructor(message: string, readonly statusCode = 400) { super(message); }
}

export class AccountStore {
  constructor(private db: DB, private cipher: TokenCipher) {}

  get(id: number): AccountRow {
    const row = this.db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as AccountRow | undefined;
    if (!row) throw new UserError(`account ${id} not found`, 404);
    return row;
  }

  tokens(acct: AccountRow): TokenSet {
    return {
      accessToken: this.cipher.decrypt(acct.access_token_enc),
      refreshToken: acct.refresh_token_enc ? this.cipher.decrypt(acct.refresh_token_enc) : null,
      expiresAt: acct.token_expires_at,
      refreshExpiresAt: acct.refresh_expires_at,
    };
  }

  saveTokens(id: number, t: TokenSet): void {
    this.db.prepare(`UPDATE accounts SET access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
      token_expires_at = ?, refresh_expires_at = COALESCE(?, refresh_expires_at), status = 'connected', last_error = NULL,
      updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(this.cipher.encrypt(t.accessToken), t.refreshToken ? this.cipher.encrypt(t.refreshToken) : null,
        t.expiresAt, t.refreshExpiresAt ?? null, id);
  }

  setStatus(id: number, status: AccountStatus, error: string | null = null): void {
    this.db.prepare('UPDATE accounts SET status = ?, last_error = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, error, id);
  }

  private assertSlotFree(groupId: number | null, platform: Platform, exceptPlatformUserId?: string): void {
    if (groupId == null) return;
    if (!this.db.prepare('SELECT 1 FROM groups WHERE id = ?').get(groupId)) throw new UserError(`group ${groupId} not found`, 404);
    const taken = this.db.prepare('SELECT platform_user_id, display_name FROM accounts WHERE group_id = ? AND platform = ?')
      .get(groupId, platform) as { platform_user_id: string; display_name: string } | undefined;
    if (taken && taken.platform_user_id !== exceptPlatformUserId) {
      throw new UserError(`this group already has a ${platform} account (${taken.display_name ?? taken.platform_user_id}); remove or move it first`, 409);
    }
  }

  /** Inserts or reconnects an account. Reconnecting keeps its group unless a new one is given. */
  upsert(platform: Platform, groupId: number | null, a: ConnectedAccount): AccountRow {
    this.assertSlotFree(groupId, platform, a.platformUserId);
    const t = a.tokens;
    this.db.prepare(`INSERT INTO accounts (group_id, platform, platform_user_id, display_name, avatar_url,
        access_token_enc, refresh_token_enc, token_expires_at, refresh_expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (platform, platform_user_id) DO UPDATE SET
        group_id = COALESCE(excluded.group_id, accounts.group_id),
        display_name = excluded.display_name, avatar_url = excluded.avatar_url,
        access_token_enc = excluded.access_token_enc,
        refresh_token_enc = COALESCE(excluded.refresh_token_enc, accounts.refresh_token_enc),
        token_expires_at = excluded.token_expires_at, refresh_expires_at = excluded.refresh_expires_at,
        status = 'connected', last_error = NULL, updated_at = CURRENT_TIMESTAMP`)
      .run(groupId, platform, a.platformUserId, a.displayName, a.avatarUrl,
        this.cipher.encrypt(t.accessToken), t.refreshToken ? this.cipher.encrypt(t.refreshToken) : null,
        t.expiresAt, t.refreshExpiresAt ?? null);
    return this.db.prepare('SELECT * FROM accounts WHERE platform = ? AND platform_user_id = ?').get(platform, a.platformUserId) as unknown as AccountRow;
  }

  assign(id: number, groupId: number | null): void {
    const acct = this.get(id);
    this.assertSlotFree(groupId, acct.platform, acct.platform_user_id);
    this.db.prepare('UPDATE accounts SET group_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(groupId, id);
  }

  remove(id: number): void {
    this.get(id);
    const busy = this.db.prepare(`SELECT COUNT(*) AS n FROM post_targets WHERE account_id = ? AND status IN ('queued','uploading','processing')`).get(id) as { n: number };
    if (busy.n > 0) throw new UserError('this account has posts in progress; cancel them first', 409);
    this.db.prepare('DELETE FROM post_targets WHERE account_id = ?').run(id);
    this.db.prepare('DELETE FROM accounts WHERE id = ?').run(id);
  }

  // Facebook Pages waiting to be put in a group.
  savePendingPages(pages: FacebookPage[]): void {
    const stmt = this.db.prepare(`INSERT INTO pending_facebook_pages (page_id, name, picture_url, page_token_enc, created_at)
      VALUES (?, ?, ?, ?, ?) ON CONFLICT (page_id) DO UPDATE SET name = excluded.name, picture_url = excluded.picture_url,
      page_token_enc = excluded.page_token_enc, created_at = excluded.created_at`);
    for (const p of pages) stmt.run(p.pageId, p.name, p.pictureUrl, this.cipher.encrypt(p.pageToken), Date.now());
  }

  pendingPages(): { page_id: string; name: string | null; picture_url: string | null }[] {
    return this.db.prepare('SELECT page_id, name, picture_url FROM pending_facebook_pages ORDER BY name').all() as any[];
  }

  connectPendingPage(pageId: string, groupId: number | null): AccountRow {
    const p = this.db.prepare('SELECT * FROM pending_facebook_pages WHERE page_id = ?').get(pageId) as any;
    if (!p) throw new UserError('that Page is not waiting to be connected; log in with Facebook again', 404);
    const row = this.upsert('facebook', groupId, {
      platformUserId: p.page_id, displayName: p.name, avatarUrl: p.picture_url,
      tokens: { accessToken: this.cipher.decrypt(p.page_token_enc), expiresAt: null },
    });
    this.db.prepare('DELETE FROM pending_facebook_pages WHERE page_id = ?').run(pageId);
    return row;
  }

  /** Everything the main screen needs: groups with their three slots, unassigned accounts and footer counts. */
  summary() {
    const publicAccount = (a: AccountRow) => ({
      id: a.id, platform: a.platform, displayName: a.display_name, avatarUrl: a.avatar_url,
      status: a.status, lastError: a.last_error, tokenExpiresAt: a.token_expires_at,
    });
    const groups = this.db.prepare('SELECT * FROM groups ORDER BY id').all() as unknown as GroupRow[];
    const accounts = this.db.prepare('SELECT * FROM accounts ORDER BY id').all() as unknown as AccountRow[];
    const counts = Object.fromEntries(PLATFORMS.map((p) => {
      const of = accounts.filter((a) => a.platform === p);
      return [p, { connected: of.filter((a) => a.status === 'connected').length, total: of.length }];
    }));
    return {
      groups: groups.map((g) => ({
        id: g.id, name: g.name, notes: g.notes,
        accounts: Object.fromEntries(PLATFORMS.map((p) => {
          const a = accounts.find((x) => x.group_id === g.id && x.platform === p);
          return [p, a ? publicAccount(a) : null];
        })),
      })),
      unassigned: accounts.filter((a) => a.group_id == null).map(publicAccount),
      counts,
      connected: accounts.filter((a) => a.status === 'connected').length,
      total: accounts.length,
    };
  }
}
