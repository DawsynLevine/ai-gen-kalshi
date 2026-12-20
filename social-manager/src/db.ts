import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const PLATFORMS = ['tiktok', 'instagram', 'facebook'] as const;
export type Platform = (typeof PLATFORMS)[number];

export type AccountStatus = 'connected' | 'needs_reauth' | 'error';
export type TargetStatus = 'queued' | 'uploading' | 'processing' | 'published' | 'failed' | 'canceled';

export interface GroupRow { id: number; name: string; notes: string | null; created_at: string }

export interface AccountRow {
  id: number;
  group_id: number | null;
  platform: Platform;
  platform_user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  access_token_enc: string;
  refresh_token_enc: string | null;
  token_expires_at: number | null; // epoch ms, null = does not expire
  refresh_expires_at: number | null;
  status: AccountStatus;
  last_error: string | null;
}

export interface MediaRow {
  id: number;
  filename: string;
  path: string;
  size: number;
  default_caption: string | null;
  source: 'upload' | 'pipeline';
  created_at: string;
}

export interface TargetRow {
  id: number;
  post_id: number;
  account_id: number;
  platform: Platform;
  caption: string;
  status: TargetStatus;
  attempts: number;
  next_run_at: number;
  platform_ref: string | null; // publish_id / container id / video id while processing
  platform_post_id: string | null;
  last_error: string | null;
  updated_at: string;
}

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS groups (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- One row per connected social account. A group holds at most one account per platform.
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
  platform TEXT NOT NULL CHECK (platform IN ('tiktok','instagram','facebook')),
  platform_user_id TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  access_token_enc TEXT NOT NULL,
  refresh_token_enc TEXT,
  token_expires_at INTEGER,
  refresh_expires_at INTEGER,
  status TEXT NOT NULL DEFAULT 'connected',
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (platform, platform_user_id),
  UNIQUE (group_id, platform)
);

-- OAuth "state" values, so a callback can only finish a login this server started.
CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  group_id INTEGER,
  created_at INTEGER NOT NULL
);

-- Facebook login returns every Page the user manages; they wait here until assigned to a group.
CREATE TABLE IF NOT EXISTS pending_facebook_pages (
  page_id TEXT PRIMARY KEY,
  name TEXT,
  picture_url TEXT,
  page_token_enc TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY,
  filename TEXT NOT NULL,
  path TEXT NOT NULL UNIQUE,
  size INTEGER NOT NULL,
  default_caption TEXT,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- One video sent to one group.
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  media_id INTEGER NOT NULL REFERENCES media(id),
  group_id INTEGER NOT NULL REFERENCES groups(id),
  scheduled_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- One row per account the post goes to. This table is also the job queue.
CREATE TABLE IF NOT EXISTS post_targets (
  id INTEGER PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES accounts(id),
  platform TEXT NOT NULL,
  caption TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued',
  attempts INTEGER NOT NULL DEFAULT 0,
  next_run_at INTEGER NOT NULL,
  platform_ref TEXT,
  platform_post_id TEXT,
  last_error TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS post_targets_due ON post_targets (status, next_run_at);
`;

export type DB = DatabaseSync;

export function openDb(file: string): DB {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  return db;
}

/** Runs fn inside a transaction. */
export function tx<T>(db: DB, fn: () => T): T {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
