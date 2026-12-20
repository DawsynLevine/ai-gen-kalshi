import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildServer } from '../src/server.js';
import { setup } from './helpers.js';

const auth = { authorization: 'Bearer test-admin-token' };

function app() {
  const s = setup();
  return { s, app: buildServer({ db: s.db, adapters: s.adapters, accounts: s.accounts, events: s.events, cfg: s.cfg }) };
}

test('the API refuses requests without the admin token', async () => {
  const { app: a } = app();
  assert.equal((await a.inject({ method: 'GET', url: '/api/summary' })).statusCode, 401);
  assert.equal((await a.inject({ method: 'GET', url: '/api/summary', headers: { authorization: 'Bearer wrong' } })).statusCode, 401);
  assert.equal((await a.inject({ method: 'GET', url: '/health' })).statusCode, 200);
});

test('summary lists groups with one slot per platform', async () => {
  const { s, app: a } = app();
  s.group('Channel 1');
  const res = await a.inject({ method: 'GET', url: '/api/summary', headers: auth });
  const body = res.json();
  assert.equal(body.groups[0].name, 'Channel 1');
  assert.deepEqual(Object.keys(body.groups[0].accounts), ['tiktok', 'instagram', 'facebook']);
  assert.equal(body.connected, 3);
  assert.equal(JSON.stringify(body).includes('tok-'), false, 'tokens must never be sent to the UI');
});

test('OAuth: start gives a url with state; callback connects into the chosen group', async () => {
  const { s, app: a } = app();
  const groupId = Number(s.db.prepare(`INSERT INTO groups (name) VALUES ('Channel 9')`).run().lastInsertRowid);
  const start = await a.inject({ method: 'POST', url: '/api/auth/tiktok/start', headers: auth, payload: { groupId } });
  const state = new URL(start.json().url).searchParams.get('state')!;

  const bad = await a.inject({ method: 'GET', url: '/auth/tiktok/callback?code=c&state=forged' });
  assert.equal(bad.statusCode, 400);

  const ok = await a.inject({ method: 'GET', url: `/auth/tiktok/callback?code=c&state=${state}` });
  assert.equal(ok.statusCode, 200);
  const acct = s.db.prepare('SELECT group_id, platform FROM accounts').get() as any;
  assert.deepEqual({ ...acct }, { group_id: groupId, platform: 'tiktok' });

  const replay = await a.inject({ method: 'GET', url: `/auth/tiktok/callback?code=c&state=${state}` });
  assert.equal(replay.statusCode, 400, 'a state can only be used once');
});

test('upload, batch post, and list', async () => {
  const { s, app: a } = app();
  const groupId = s.group('Channel 1');
  const up = await a.inject({
    method: 'PUT', url: '/api/media?filename=new.mp4&caption=Hi%20%23ad', headers: { ...auth, 'content-type': 'video/mp4' }, payload: Buffer.alloc(100, 2),
  });
  assert.equal(up.statusCode, 201, up.body);
  assert.equal(up.json().size, 100);

  const bad = await a.inject({ method: 'PUT', url: '/api/media?filename=x.exe', headers: { ...auth, 'content-type': 'application/octet-stream' }, payload: 'x' });
  assert.equal(bad.statusCode, 400);

  const post = await a.inject({ method: 'POST', url: '/api/posts/batch', headers: auth, payload: { items: [{ mediaId: up.json().id, groupId }] } });
  assert.equal(post.statusCode, 201, post.body);
  const list = await a.inject({ method: 'GET', url: '/api/posts', headers: auth });
  assert.equal(list.json()[0].targets.length, 3);
  assert.equal(list.json()[0].targets[0].caption, 'Hi #ad');
});
