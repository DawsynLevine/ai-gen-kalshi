import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { TokenCipher } from '../src/crypto.js';
import { importPipelineDay } from '../src/media.js';
import { tiktokChunkPlan } from '../src/platforms/tiktok.js';
import { ApiError } from '../src/platforms/types.js';
import { createBatch } from '../src/posts.js';
import { Worker } from '../src/worker.js';
import { setup } from './helpers.js';

const MB = 1024 * 1024;

test('tokens are encrypted and decrypt back', () => {
  const c = new TokenCipher(Buffer.alloc(32, 7).toString('base64'));
  const enc = c.encrypt('secret-token');
  assert.notEqual(enc, 'secret-token');
  assert.equal(c.decrypt(enc), 'secret-token');
  assert.throws(() => new TokenCipher('short'));
});

test('TikTok chunk plan follows the 5-64 MB rule', () => {
  assert.deepEqual(tiktokChunkPlan(10 * MB), { chunkSize: 10 * MB, count: 1 });
  const big = tiktokChunkPlan(1000 * MB + 123);
  assert.equal(big.chunkSize, 32 * MB);
  const last = 1000 * MB + 123 - (big.count - 1) * big.chunkSize;
  assert.ok(last >= 32 * MB && last < 128 * MB);
});

test('a batch makes one post per group and one target per platform', () => {
  const s = setup();
  const g1 = s.group('Channel 1');
  const g2 = s.group('Channel 2');
  const posts = createBatch(s.db, s.adapters, { items: [{ mediaId: s.mediaId, groupId: g1 }, { mediaId: s.mediaId, groupId: g2, platforms: ['tiktok'] }], staggerMinutes: 10, notAnAd: false }, 1_000);
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[0]!.platforms, ['tiktok', 'instagram', 'facebook']);
  assert.equal(posts[1]!.scheduledAt - posts[0]!.scheduledAt, 10 * 60_000);
  const n = s.db.prepare('SELECT COUNT(*) AS n FROM post_targets').get() as { n: number };
  assert.equal(n.n, 4);
});

test('a batch is rejected as a whole when a caption lacks #ad', () => {
  const s = setup();
  const g1 = s.group('Channel 1');
  const g2 = s.group('Channel 2');
  assert.throws(() => createBatch(s.db, s.adapters, {
    items: [{ mediaId: s.mediaId, groupId: g1 }, { mediaId: s.mediaId, groupId: g2, captions: { instagram: 'no tag here' } }],
    staggerMinutes: 0, notAnAd: false,
  }), /#ad/);
  assert.equal((s.db.prepare('SELECT COUNT(*) AS n FROM posts').get() as { n: number }).n, 0);
});

test('a group cannot hold two accounts on the same platform', () => {
  const s = setup();
  const g1 = s.group('Channel 1');
  assert.throws(() => s.accounts.upsert('tiktok', g1, { platformUserId: 'other', displayName: 'other', avatarUrl: null, tokens: { accessToken: 'a', expiresAt: null } }), /already has a tiktok/);
});

test('the worker uploads, then polls until published', async () => {
  const s = setup();
  let now = 10_000;
  const worker = new Worker(s.db, s.adapters, s.accounts, s.events, { now: () => now, concurrency: 10 });
  createBatch(s.db, s.adapters, { items: [{ mediaId: s.mediaId, groupId: s.group('Channel 1') }], staggerMinutes: 0, notAnAd: false }, now);

  await worker.tick();
  let rows = s.db.prepare('SELECT status FROM post_targets').all() as { status: string }[];
  assert.ok(rows.every((r) => r.status === 'processing'));

  now += 2000;
  await worker.tick();
  rows = s.db.prepare('SELECT status, platform_post_id FROM post_targets').all() as any[];
  assert.ok(rows.every((r) => r.status === 'published'), JSON.stringify(rows));
  assert.equal(s.adapters.tiktok.starts, 1);
  assert.equal(s.adapters.tiktok.checks, 1);
});

test('a scheduled post waits for its time', async () => {
  const s = setup();
  let now = 0;
  const worker = new Worker(s.db, s.adapters, s.accounts, s.events, { now: () => now, concurrency: 10 });
  createBatch(s.db, s.adapters, { items: [{ mediaId: s.mediaId, groupId: s.group('Channel 1'), scheduledAt: 60_000 }], staggerMinutes: 0, notAnAd: false }, now);
  await worker.tick();
  assert.equal(s.adapters.tiktok.starts, 0);
  now = 60_000;
  await worker.tick();
  assert.equal(s.adapters.tiktok.starts, 1);
});

test('rate limits are retried with backoff; expired logins flag the account', async () => {
  const s = setup();
  let now = 0;
  const worker = new Worker(s.db, s.adapters, s.accounts, s.events, { now: () => now, concurrency: 10 });
  s.adapters.tiktok.nextStart = async () => { throw new ApiError('slow down', 429, null); };
  s.adapters.instagram.nextStart = async () => { throw new ApiError('token expired', 400, { error: { code: 190 } }, true); };
  createBatch(s.db, s.adapters, { items: [{ mediaId: s.mediaId, groupId: s.group('Channel 1') }], staggerMinutes: 0, notAnAd: false }, now);
  await worker.tick();

  const tt = s.db.prepare(`SELECT * FROM post_targets WHERE platform = 'tiktok'`).get() as any;
  assert.equal(tt.status, 'queued');
  assert.equal(tt.attempts, 1);
  assert.equal(tt.next_run_at, 30_000);

  const ig = s.db.prepare(`SELECT * FROM post_targets WHERE platform = 'instagram'`).get() as any;
  assert.equal(ig.status, 'failed');
  const acct = s.db.prepare(`SELECT status FROM accounts WHERE id = ?`).get(ig.account_id) as any;
  assert.equal(acct.status, 'needs_reauth');
});

test('pipeline import takes captions from .txt and never takes UNVERIFIED files', async () => {
  const s = setup();
  const day = path.join(s.cfg.pipelineOutDir, '2026-12-20');
  mkdirSync(day, { recursive: true });
  writeFileSync(path.join(day, 'good.mp4'), 'v');
  writeFileSync(path.join(day, 'good.txt'), 'Caption #ad\n');
  writeFileSync(path.join(day, 'UNVERIFIED-bad.mp4'), 'v');
  writeFileSync(path.join(day, 'nocaption.mp4'), 'v');
  const r = await importPipelineDay(s.db, s.cfg.pipelineOutDir, '2026-12-20');
  assert.deepEqual(r.imported.map((m) => [m.filename, m.default_caption]), [['good.mp4', 'Caption #ad']]);
  assert.deepEqual(r.skipped.map((x) => x.file).sort(), ['UNVERIFIED-bad.mp4', 'nocaption.mp4']);
  await assert.rejects(importPipelineDay(s.db, s.cfg.pipelineOutDir, '../etc'), /date must/);
});

test('a TikTok token with no expiry is not refreshed', async () => {
  const { tiktokAdapter } = await import('../src/platforms/tiktok.js');
  const { config } = await import('../src/config.js');
  assert.equal(await tiktokAdapter(config).refreshIfNeeded({ accessToken: 'a', expiresAt: null }, 0), null);
});
