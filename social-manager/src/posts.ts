import { z } from 'zod';
import { UserError } from './accounts.js';
import { PLATFORMS, tx, type AccountRow, type DB, type TargetRow } from './db.js';
import { getMedia } from './media.js';
import type { Adapters } from './platforms/index.js';

const platformEnum = z.enum(PLATFORMS);

export const batchSchema = z.object({
  items: z.array(z.object({
    mediaId: z.number().int(),
    groupId: z.number().int(),
    /** Used for every platform unless captions overrides it. Defaults to the video's pipeline caption. */
    caption: z.string().max(2200).optional(),
    captions: z.partialRecord(platformEnum, z.string().max(2200)).optional(),
    /** Defaults to all three. */
    platforms: z.array(platformEnum).min(1).optional(),
    /** epoch ms; defaults to now */
    scheduledAt: z.number().int().optional(),
  })).min(1).max(100),
  /** Minutes between groups, so the groups don't all post in the same minute. */
  staggerMinutes: z.number().min(0).max(24 * 60).default(0),
  /** Promo posts must carry #ad. Set this only for posts that aren't ads. */
  notAnAd: z.boolean().default(false),
});
export type BatchInput = z.infer<typeof batchSchema>;

/** Creates one post per item and one target per platform in the item's group. All or nothing. */
export function createBatch(db: DB, adapters: Adapters, input: BatchInput, now = Date.now()) {
  const groupIds = input.items.map((i) => i.groupId);
  if (new Set(groupIds).size !== groupIds.length) throw new UserError('each group can only appear once per batch');

  const plan = input.items.map((item, index) => {
    const media = getMedia(db, item.mediaId);
    const group = db.prepare('SELECT name FROM groups WHERE id = ?').get(item.groupId) as { name: string } | undefined;
    if (!group) throw new UserError(`group ${item.groupId} not found`, 404);
    const targets = (item.platforms ?? [...PLATFORMS]).map((platform) => {
      const acct = db.prepare('SELECT * FROM accounts WHERE group_id = ? AND platform = ?').get(item.groupId, platform) as AccountRow | undefined;
      if (!acct) throw new UserError(`${group.name} has no ${platform} account`);
      if (acct.status !== 'connected') throw new UserError(`${group.name}'s ${platform} account needs to be reconnected`);
      if (media.size > adapters[platform].maxBytes) throw new UserError(`${media.filename} is too large for ${platform}`);
      const caption = item.captions?.[platform] ?? item.caption ?? media.default_caption ?? '';
      if (!input.notAnAd && !/#ad\b/i.test(caption)) {
        throw new UserError(`the ${platform} caption for ${group.name} has no #ad tag; promo posts must disclose that they are ads`);
      }
      return { acct, caption };
    });
    const scheduledAt = Math.max(item.scheduledAt ?? now, now) + index * input.staggerMinutes * 60_000;
    return { item, scheduledAt, targets };
  });

  return tx(db, () => plan.map(({ item, scheduledAt, targets }) => {
    const post = db.prepare('INSERT INTO posts (media_id, group_id, scheduled_at) VALUES (?, ?, ?)').run(item.mediaId, item.groupId, scheduledAt);
    const postId = Number(post.lastInsertRowid);
    for (const t of targets) {
      db.prepare('INSERT INTO post_targets (post_id, account_id, platform, caption, next_run_at) VALUES (?, ?, ?, ?, ?)')
        .run(postId, t.acct.id, t.acct.platform, t.caption, scheduledAt);
    }
    return { postId, groupId: item.groupId, scheduledAt, platforms: targets.map((t) => t.acct.platform) };
  }));
}

export function listPosts(db: DB, limit = 50) {
  const posts = db.prepare(`SELECT p.*, m.filename, g.name AS group_name FROM posts p
    JOIN media m ON m.id = p.media_id JOIN groups g ON g.id = p.group_id ORDER BY p.id DESC LIMIT ?`).all(limit) as any[];
  const targets = db.prepare('SELECT * FROM post_targets WHERE post_id = ? ORDER BY id');
  return posts.map((p) => ({ ...p, targets: targets.all(p.id) as unknown as TargetRow[] }));
}

export function retryTarget(db: DB, id: number): void {
  const r = db.prepare(`UPDATE post_targets SET status = 'queued', attempts = 0, next_run_at = ?, platform_ref = NULL,
    last_error = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status IN ('failed','canceled')`).run(Date.now(), id);
  if (r.changes === 0) throw new UserError('only failed or canceled posts can be retried', 409);
}

export function cancelTarget(db: DB, id: number): void {
  const r = db.prepare(`UPDATE post_targets SET status = 'canceled', updated_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'queued'`).run(id);
  if (r.changes === 0) throw new UserError('only posts that have not started uploading can be canceled', 409);
}
