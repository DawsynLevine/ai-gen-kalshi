import { randomUUID } from 'node:crypto';
import { createWriteStream, existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import { Transform, type Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { UserError } from './accounts.js';
import type { DB, MediaRow } from './db.js';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 * 1024;
const VIDEO_EXT = new Set(['.mp4', '.mov']);

function insert(db: DB, m: Omit<MediaRow, 'id' | 'created_at'>): MediaRow {
  db.prepare('INSERT OR IGNORE INTO media (filename, path, size, default_caption, source) VALUES (?, ?, ?, ?, ?)')
    .run(m.filename, m.path, m.size, m.default_caption, m.source);
  return db.prepare('SELECT * FROM media WHERE path = ?').get(m.path) as unknown as MediaRow;
}

export function getMedia(db: DB, id: number): MediaRow {
  const m = db.prepare('SELECT * FROM media WHERE id = ?').get(id) as MediaRow | undefined;
  if (!m) throw new UserError(`video ${id} not found`, 404);
  return m;
}

export function listMedia(db: DB): MediaRow[] {
  return db.prepare('SELECT * FROM media ORDER BY id DESC LIMIT 200').all() as unknown as MediaRow[];
}

/** Streams an upload to disk, stopping at the size limit. */
export async function saveUpload(db: DB, dataDir: string, filename: string, body: Readable, caption: string | null): Promise<MediaRow> {
  const base = path.basename(filename);
  const ext = path.extname(base).toLowerCase();
  if (!VIDEO_EXT.has(ext)) throw new UserError('only .mp4 and .mov files are accepted');
  const dir = path.join(dataDir, 'media');
  await mkdir(dir, { recursive: true });
  const dest = path.join(dir, `${randomUUID()}${ext}`);
  let size = 0;
  const counter = new Transform({
    transform(chunk: Buffer, _enc, cb) {
      size += chunk.length;
      cb(size > MAX_UPLOAD_BYTES ? new UserError('file is larger than 10 GB', 413) : null, chunk);
    },
  });
  try {
    await pipeline(body, counter, createWriteStream(dest));
  } catch (err) {
    await unlink(dest).catch(() => {});
    throw err;
  }
  if (size === 0) {
    await unlink(dest).catch(() => {});
    throw new UserError('the upload was empty');
  }
  return insert(db, { filename: base, path: dest, size, default_caption: caption, source: 'upload' });
}

/**
 * Adds the finished videos from pipeline/out/<date>/ without copying them.
 * The caption comes from the .txt file with the same name. Files the pipeline
 * marked UNVERIFIED- are never imported.
 */
export async function importPipelineDay(db: DB, outDir: string, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new UserError('date must look like 2026-12-20');
  const dir = path.join(outDir, date);
  if (!existsSync(dir)) throw new UserError(`no pipeline output at ${dir}`, 404);
  const imported: MediaRow[] = [];
  const skipped: { file: string; reason: string }[] = [];
  for (const file of (await readdir(dir)).sort()) {
    const ext = path.extname(file).toLowerCase();
    if (!VIDEO_EXT.has(ext)) continue;
    if (file.startsWith('UNVERIFIED-')) { skipped.push({ file, reason: 'unverified facts; the pipeline says never post these' }); continue; }
    const full = path.join(dir, file);
    const txt = path.join(dir, `${path.basename(file, ext)}.txt`);
    if (!existsSync(txt)) { skipped.push({ file, reason: 'no caption .txt next to it (it carries the #ad disclosure)' }); continue; }
    const caption = (await readFile(txt, 'utf8')).trim();
    imported.push(insert(db, { filename: file, path: full, size: (await stat(full)).size, default_caption: caption, source: 'pipeline' }));
  }
  return { imported, skipped };
}
