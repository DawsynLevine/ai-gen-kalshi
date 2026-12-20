import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';
import Fastify, { type FastifyInstance, type FastifyReply } from 'fastify';
import { z, ZodError } from 'zod';
import { AccountStore, UserError } from './accounts.js';
import type { Config } from './config.js';
import { PLATFORMS, type DB, type Platform } from './db.js';
import type { AppEvent, Events } from './events.js';
import { importPipelineDay, listMedia, saveUpload } from './media.js';
import type { Adapters } from './platforms/index.js';
import { batchSchema, cancelTarget, createBatch, listPosts, retryTarget } from './posts.js';

const STATE_TTL_MS = 15 * 60_000;

export interface AppDeps {
  db: DB;
  adapters: Adapters;
  accounts: AccountStore;
  events: Events;
  cfg: Config;
}

const idParam = z.object({ id: z.coerce.number().int() });
const platformParam = z.object({ platform: z.enum(PLATFORMS) });

function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function page(reply: FastifyReply, title: string, text: string) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return reply.type('text/html').send(`<!doctype html><meta charset="utf-8"><title>${esc(title)}</title>
<body style="font:16px system-ui;background:#111;color:#eee;display:grid;place-items:center;height:100vh;margin:0">
<div style="text-align:center"><h2>${esc(title)}</h2><p>${esc(text)}</p></div>`);
}

export function buildServer({ db, adapters, accounts, events, cfg }: AppDeps): FastifyInstance {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      // The live-status stream carries the admin token in its URL; keep it out of the logs.
      serializers: {
        req: (req) => ({ method: req.method, url: String(req.url).replace(/token=[^&]*/g, 'token=[redacted]') }),
      },
    },
  });

  // Video uploads arrive as a raw stream; media.ts enforces the size limit.
  app.addContentTypeParser(['application/octet-stream', 'video/mp4', 'video/quicktime'], (_req, payload, done) => done(null, payload));

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.status(400).send({ error: 'invalid request', issues: err.issues });
    if (err instanceof UserError) return reply.status(err.statusCode).send({ error: err.message });
    app.log.error(err);
    return reply.status(500).send({ error: 'internal error' });
  });

  // Every /api route needs the admin token. EventSource can't set headers, so the events stream may pass it as ?token=.
  app.addHook('onRequest', async (req, reply) => {
    if (!req.url.startsWith('/api/')) return;
    const header = req.headers.authorization?.replace(/^Bearer /, '') ?? '';
    const query = req.url.startsWith('/api/events') ? String((req.query as any)?.token ?? '') : '';
    if (!cfg.adminApiToken || !(sameSecret(header, cfg.adminApiToken) || sameSecret(query, cfg.adminApiToken))) {
      return reply.status(401).send({ error: 'unauthorized' });
    }
  });

  app.get('/health', async () => ({ ok: true }));

  // ---- Groups and accounts -------------------------------------------------
  app.get('/api/summary', async () => ({
    ...accounts.summary(),
    platformsConfigured: Object.fromEntries(PLATFORMS.map((p) => [p, adapters[p].isConfigured()])),
  }));

  const groupBody = z.object({ name: z.string().trim().min(1).max(80), notes: z.string().max(2000).nullish() });

  app.post('/api/groups', async (req, reply) => {
    const b = groupBody.parse(req.body);
    try {
      const r = db.prepare('INSERT INTO groups (name, notes) VALUES (?, ?)').run(b.name, b.notes ?? null);
      return reply.status(201).send({ id: Number(r.lastInsertRowid), name: b.name });
    } catch {
      throw new UserError('a group with that name already exists', 409);
    }
  });

  app.patch('/api/groups/:id', async (req) => {
    const { id } = idParam.parse(req.params);
    const b = groupBody.partial().parse(req.body);
    const r = db.prepare('UPDATE groups SET name = COALESCE(?, name), notes = COALESCE(?, notes) WHERE id = ?').run(b.name ?? null, b.notes ?? null, id);
    if (r.changes === 0) throw new UserError('group not found', 404);
    return { ok: true };
  });

  app.delete('/api/groups/:id', async (req) => {
    const { id } = idParam.parse(req.params);
    const used = db.prepare('SELECT COUNT(*) AS n FROM posts WHERE group_id = ?').get(id) as { n: number };
    if (used.n > 0) throw new UserError('this group has post history; rename it instead of deleting it', 409);
    db.prepare('DELETE FROM groups WHERE id = ?').run(id); // its accounts become unassigned
    return { ok: true };
  });

  app.patch('/api/accounts/:id', async (req) => {
    const { id } = idParam.parse(req.params);
    const { groupId } = z.object({ groupId: z.number().int().nullable() }).parse(req.body);
    accounts.assign(id, groupId);
    return { ok: true };
  });

  /** Removes the account here. Revoking the app's access is done in the platform's own settings. */
  app.delete('/api/accounts/:id', async (req) => {
    accounts.remove(idParam.parse(req.params).id);
    return { ok: true };
  });

  // ---- OAuth -----------------------------------------------------------------
  /** The UI opens the returned url in the browser, where the user logs in to the account. */
  app.post('/api/auth/:platform/start', async (req) => {
    const { platform } = platformParam.parse(req.params);
    const { groupId } = z.object({ groupId: z.number().int().nullish() }).parse(req.body ?? {});
    if (!adapters[platform].isConfigured()) throw new UserError(`${platform} app keys are not set in .env`);
    const state = randomBytes(24).toString('base64url');
    db.prepare('DELETE FROM oauth_states WHERE created_at < ?').run(Date.now() - STATE_TTL_MS);
    db.prepare('INSERT INTO oauth_states (state, platform, group_id, created_at) VALUES (?, ?, ?, ?)').run(state, platform, groupId ?? null, Date.now());
    return { url: adapters[platform].authUrl(state) };
  });

  app.get('/auth/:platform/callback', async (req, reply) => {
    const { platform } = platformParam.parse(req.params);
    const q = req.query as Record<string, string | undefined>;
    const row = q.state
      ? (db.prepare('SELECT * FROM oauth_states WHERE state = ? AND platform = ?').get(q.state, platform) as { group_id: number | null; created_at: number } | undefined)
      : undefined;
    if (q.state) db.prepare('DELETE FROM oauth_states WHERE state = ?').run(q.state);
    if (!row || Date.now() - row.created_at > STATE_TTL_MS) return page(reply.status(400), 'Login expired', 'Start again from the app.');
    if (q.error || !q.code) return page(reply.status(400), 'Not connected', q.error_description ?? q.error ?? 'No code was returned.');
    try {
      const result = await adapters[platform as Platform].handleCallback(q.code);
      if (result.kind === 'facebook_pages') {
        accounts.savePendingPages(result.pages);
        return page(reply, 'Facebook connected', `${result.pages.length} Page(s) found. Go back to the app to put each one in a group.`);
      }
      const acct = accounts.upsert(platform as Platform, row.group_id, result.account);
      events.publish({ type: 'account', accountId: acct.id, status: 'connected', error: null });
      return page(reply, 'Connected', `${acct.display_name ?? 'Account'} is connected. You can close this window.`);
    } catch (err) {
      req.log.error(err);
      return page(reply.status(400), 'Not connected', (err as Error).message);
    }
  });

  app.get('/api/facebook/pending-pages', async () => accounts.pendingPages());

  app.post('/api/facebook/pending-pages/:pageId/connect', async (req) => {
    const { pageId } = z.object({ pageId: z.string().min(1) }).parse(req.params);
    const { groupId } = z.object({ groupId: z.number().int().nullable() }).parse(req.body);
    const acct = accounts.connectPendingPage(pageId, groupId);
    events.publish({ type: 'account', accountId: acct.id, status: 'connected', error: null });
    return { id: acct.id };
  });

  // ---- Videos ------------------------------------------------------------------
  /** PUT the raw file with Content-Type video/mp4 (or application/octet-stream). */
  app.put('/api/media', async (req, reply) => {
    const { filename, caption } = z.object({ filename: z.string().min(1).max(255), caption: z.string().max(2200).optional() }).parse(req.query);
    if (!req.body) throw new UserError('send the video as the request body');
    const media = await saveUpload(db, cfg.dataDir, filename, req.body as Readable, caption ?? null);
    return reply.status(201).send(media);
  });

  app.post('/api/media/import-pipeline', async (req) => {
    const { date } = z.object({ date: z.string() }).parse(req.body);
    return importPipelineDay(db, cfg.pipelineOutDir, date);
  });

  app.get('/api/media', async () => listMedia(db));

  // ---- Posting ---------------------------------------------------------------------
  app.post('/api/posts/batch', async (req, reply) => reply.status(201).send({ posts: createBatch(db, adapters, batchSchema.parse(req.body)) }));

  app.get('/api/posts', async (req) => {
    const { limit } = z.object({ limit: z.coerce.number().int().min(1).max(500).default(50) }).parse(req.query);
    return listPosts(db, limit);
  });

  app.post('/api/targets/:id/retry', async (req) => { retryTarget(db, idParam.parse(req.params).id); return { ok: true }; });
  app.post('/api/targets/:id/cancel', async (req) => { cancelTarget(db, idParam.parse(req.params).id); return { ok: true }; });

  // ---- Live status (Server-Sent Events) ----------------------------------------------
  app.get('/api/events', (req, reply) => {
    reply.hijack();
    reply.raw.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    const send = (e: AppEvent) => reply.raw.write(`data: ${JSON.stringify(e)}\n\n`);
    const ping = setInterval(() => reply.raw.write(': ping\n\n'), 25_000);
    events.on('event', send);
    req.raw.on('close', () => { clearInterval(ping); events.off('event', send); });
  });

  // ---- Desktop UI ------------------------------------------------------------------
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json',
  };
  app.setNotFoundHandler(async (req, reply) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0] ?? '/');
    if (!cfg.uiDir || req.method !== 'GET' || urlPath.startsWith('/api/') || urlPath.startsWith('/auth/')) {
      return reply.status(404).send({ error: 'not found' });
    }
    const root = cfg.uiDir;
    let file = path.join(root, path.normalize(urlPath));
    if (!file.startsWith(root + path.sep) || !path.extname(file)) file = path.join(root, 'index.html');
    try {
      const body = await readFile(file);
      return reply.type(types[path.extname(file)] ?? 'application/octet-stream').send(body);
    } catch {
      return reply.status(404).send({ error: 'not found' });
    }
  });

  return app;
}
