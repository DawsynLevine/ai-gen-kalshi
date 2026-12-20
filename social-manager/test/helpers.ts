import { randomBytes } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AccountStore } from '../src/accounts.js';
import { config, type Config } from '../src/config.js';
import { TokenCipher } from '../src/crypto.js';
import { openDb, type Platform } from '../src/db.js';
import { Events } from '../src/events.js';
import type { Adapters } from '../src/platforms/index.js';
import type { PlatformAdapter, PublishProgress } from '../src/platforms/types.js';

export type FakeAdapter = PlatformAdapter & { starts: number; checks: number; nextStart: () => Promise<PublishProgress>; nextCheck: () => Promise<PublishProgress> };

export function fakeAdapter(platform: Platform): FakeAdapter {
  const a: FakeAdapter = {
    platform, maxBytes: 1024 * 1024, starts: 0, checks: 0,
    nextStart: async () => ({ state: 'processing', ref: `${platform}-ref`, checkInMs: 1000 }),
    nextCheck: async () => ({ state: 'published', ref: `${platform}-ref`, postId: `${platform}-post` }),
    isConfigured: () => true,
    authUrl: (state) => `https://example.test/${platform}?state=${state}`,
    handleCallback: async () => ({ kind: 'account', account: { platformUserId: 'x', displayName: 'x', avatarUrl: null, tokens: { accessToken: 't', expiresAt: null } } }),
    refreshIfNeeded: async () => null,
    startPublish: async () => { a.starts++; return a.nextStart(); },
    checkPublish: async () => { a.checks++; return a.nextCheck(); },
  };
  return a;
}

export function setup() {
  const dir = mkdtempSync(path.join(tmpdir(), 'sm-test-'));
  const db = openDb(':memory:');
  const cipher = new TokenCipher(randomBytes(32).toString('base64'));
  const accounts = new AccountStore(db, cipher);
  const adapters = { tiktok: fakeAdapter('tiktok'), instagram: fakeAdapter('instagram'), facebook: fakeAdapter('facebook') };
  const events = new Events();
  const cfg: Config = { ...config, dataDir: dir, pipelineOutDir: path.join(dir, 'out'), adminApiToken: 'test-admin-token' };

  const video = path.join(dir, 'clip.mp4');
  writeFileSync(video, Buffer.alloc(2048, 1));
  const media = db.prepare(`INSERT INTO media (filename, path, size, default_caption, source) VALUES ('clip.mp4', ?, 2048, 'Code CHRISTMAS #ad', 'pipeline')`).run(video);

  /** Makes a group with one connected account per platform. */
  const group = (name: string) => {
    const id = Number(db.prepare('INSERT INTO groups (name) VALUES (?)').run(name).lastInsertRowid);
    for (const p of ['tiktok', 'instagram', 'facebook'] as const) {
      accounts.upsert(p, id, { platformUserId: `${name}-${p}`, displayName: `${name} ${p}`, avatarUrl: null, tokens: { accessToken: `tok-${name}-${p}`, expiresAt: null } });
    }
    return id;
  };

  return { dir, db, accounts, adapters: adapters as Adapters & typeof adapters, events, cfg, mediaId: Number(media.lastInsertRowid), group };
}
