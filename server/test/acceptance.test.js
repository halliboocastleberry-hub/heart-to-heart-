// Acceptance tests from BUILD_SPEC §8 that apply to the Phase 1 test backend.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../index.js';

let server, base;
before(async () => {
  server = createServer({ dataFile: null, apiOpts: { authRateLimit: 1000 } });
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function call(method, path, token, body) {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json() };
}
let n = 0;
async function account(name = 'Tester') {
  const r = await call('POST', '/api/v1/auth/register', null, { email: `u${++n}_${Date.now()}@example.test`, password: 'correct horse battery', displayName: name });
  assert.equal(r.status, 201);
  return r.body.token;
}
async function pairUp() {
  const a = await account('A'); const b = await account('B');
  const inv = await call('POST', '/api/v1/invitations', a);
  const acc = await call('POST', '/api/v1/invitations/accept', b, { code: inv.body.code });
  assert.equal(acc.status, 201);
  return { a, b };
}

test('two accounts connect only by mutual invitation; code is single-use', async () => {
  const a = await account(); const b = await account(); const c = await account();
  const inv = await call('POST', '/api/v1/invitations', a);
  assert.equal(inv.status, 201);
  assert.ok(inv.body.code.length >= 32, 'high-entropy code');
  assert.equal((await call('POST', '/api/v1/invitations/accept', b, { code: 'guess' })).status, 410);
  assert.equal((await call('POST', '/api/v1/invitations/accept', a, { code: inv.body.code })).status, 400, 'cannot accept own');
  assert.equal((await call('POST', '/api/v1/invitations/accept', b, { code: inv.body.code })).status, 201);
  assert.equal((await call('POST', '/api/v1/invitations/accept', c, { code: inv.body.code })).status, 410, 'single use');
});

test('expired invitations are rejected', async () => {
  const s = createServer({ dataFile: null, apiOpts: { inviteTtlMs: -1 } });
  await new Promise((r) => s.listen(0, r));
  const b2 = `http://127.0.0.1:${s.address().port}`;
  const post = async (p, t, body) => (await fetch(b2 + p, { method: 'POST', headers: { 'content-type': 'application/json', ...(t ? { authorization: `Bearer ${t}` } : {}) }, body: JSON.stringify(body || {}) }));
  const a = (await (await post('/api/v1/auth/register', null, { email: 'x@e.test', password: 'long enough pw', displayName: 'X' })).json()).token;
  const b = (await (await post('/api/v1/auth/register', null, { email: 'y@e.test', password: 'long enough pw', displayName: 'Y' })).json()).token;
  const { code } = await (await post('/api/v1/invitations', a)).json();
  assert.equal((await post('/api/v1/invitations/accept', b, { code })).status, 410);
  s.close();
});

test('concurrent pairing cannot create two partners', async () => {
  const a = await account(); const b = await account(); const c = await account();
  const invB = await call('POST', '/api/v1/invitations', b);
  const invC = await call('POST', '/api/v1/invitations', c);
  const results = await Promise.all([
    call('POST', '/api/v1/invitations/accept', a, { code: invB.body.code }),
    call('POST', '/api/v1/invitations/accept', a, { code: invC.body.code }),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});

test('third account cannot read or write pair records, even with guessed IDs', async () => {
  const { a, b } = await pairUp();
  const post = await call('POST', '/api/v1/diary', a, { type: 'text', text: 'Good morning, baby.' });
  const pid = post.body.post.id;
  const sig = await call('POST', '/api/v1/signals', b, { text: 'Thinking of You' });
  const { a: x } = await pairUp(); // a different couple
  const stranger = await account();
  for (const t of [x, stranger]) {
    assert.ok(!(await call('GET', '/api/v1/diary', t)).body.posts?.some((p) => p.id === pid));
    assert.notEqual((await call('PATCH', `/api/v1/diary/${pid}`, t, { text: 'hacked' })).status, 200);
    assert.notEqual((await call('POST', `/api/v1/diary/${pid}/comments`, t, { text: 'hi' })).status, 201);
    assert.notEqual((await call('POST', `/api/v1/diary/${pid}/reactions`, t, { reaction: 'heart' })).status, 200);
    assert.notEqual((await call('DELETE', `/api/v1/diary/${pid}`, t)).status, 200);
    assert.notEqual((await call('POST', `/api/v1/signals/${sig.body.signal.id}/replies`, t, { text: 'x' })).status, 201);
  }
  const still = await call('GET', '/api/v1/diary', a);
  assert.equal(still.body.posts.find((p) => p.id === pid).text, 'Good morning, baby.');
  assert.equal((await call('GET', '/api/v1/diary', null)).status, 401);
});

test('status updates require the other partner to confirm', async () => {
  const { a, b } = await pairUp();
  const p = await call('POST', '/api/v1/pair/status-proposals', a, { status: 'Engaged', anniversary: '2024-04-14' });
  assert.equal((await call('POST', `/api/v1/pair/status-proposals/${p.body.proposal.id}/confirm`, a)).status, 403);
  assert.equal((await call('GET', '/api/v1/pair', a)).body.pair.status, null);
  const ok = await call('POST', `/api/v1/pair/status-proposals/${p.body.proposal.id}/confirm`, b);
  assert.equal(ok.status, 200);
  const pair = (await call('GET', '/api/v1/pair', a)).body.pair;
  assert.equal(pair.status, 'Engaged');
  assert.equal(pair.anniversary, '2024-04-14');
});

test('diary: exactly two authors, real reactions, comments, Signal Back', async () => {
  const { a, b } = await pairUp();
  const p = (await call('POST', '/api/v1/diary', a, { text: 'What should we eat tonight?' })).body.post;
  await call('POST', `/api/v1/diary/${p.id}/reactions`, b, { reaction: 'heart' });
  await call('POST', `/api/v1/diary/${p.id}/comments`, b, { text: 'Rice!' });
  await call('POST', '/api/v1/diary', b, { text: 'On my way' });
  const posts = (await call('GET', '/api/v1/diary', a)).body.posts;
  assert.equal(new Set(posts.map((x) => x.authorId)).size, 2);
  assert.equal(Object.keys(posts[0].reactions).length, 1, 'no fabricated reactions');
  const s = (await call('POST', '/api/v1/signals', a, { text: 'Lost in Translation', sticker: 'puzzle' })).body.signal;
  const r = await call('POST', `/api/v1/signals/${s.id}/replies`, b, { text: "I'm Listening" });
  assert.equal(r.status, 201);
});

test('edit notifies only when asked; delete is quiet; author only', async () => {
  const { a, b } = await pairUp();
  const p = (await call('POST', '/api/v1/diary', a, { text: 'first' })).body.post;
  await call('GET', '/api/v1/notifications', b);
  const count = async () => (await call('GET', '/api/v1/notifications', b)).body.notifications.length;
  const before = await count();
  await call('PATCH', `/api/v1/diary/${p.id}`, a, { text: 'second' });
  assert.equal(await count(), before, 'silent edit');
  await call('PATCH', `/api/v1/diary/${p.id}`, a, { text: 'third', notifyPartner: true });
  assert.equal(await count(), before + 1, 'opt-in edit alert');
  assert.equal((await call('PATCH', `/api/v1/diary/${p.id}`, b, { text: 'nope' })).status, 403);
  const posts = (await call('GET', '/api/v1/diary', b)).body.posts;
  assert.equal(posts[0].edited, true);
  assert.equal(posts[0].history, undefined, 'no edit history exposed');
  await call('DELETE', `/api/v1/diary/${p.id}`, a);
  assert.equal((await call('GET', '/api/v1/diary', b)).body.posts.length, 0);
  const kinds = (await call('GET', '/api/v1/notifications', b)).body.notifications;
  assert.ok(kinds.every((k) => k.text === 'Something new from your person'), 'generic notification text');
});

test('leaving revokes access, stops notifications, and a new pair starts empty', async () => {
  const { a, b } = await pairUp();
  await call('POST', '/api/v1/diary', a, { text: 'our memory' });
  await call('POST', '/api/v1/pair/leave', b);
  assert.equal((await call('GET', '/api/v1/diary', a)).status, 409);
  assert.equal((await call('GET', '/api/v1/diary', b)).status, 409);
  assert.equal((await call('GET', '/api/v1/notifications', a)).body.notifications.length, 0);
  const inv = await call('POST', '/api/v1/invitations', a);
  assert.equal((await call('POST', '/api/v1/invitations/accept', b, { code: inv.body.code })).status, 201);
  assert.equal((await call('GET', '/api/v1/diary', a)).body.posts.length, 0, 'old data not carried over');
});

test('block prevents re-pairing with the blocked person', async () => {
  const { a, b } = await pairUp();
  await call('POST', '/api/v1/pair/block', a);
  const inv = await call('POST', '/api/v1/invitations', b);
  assert.equal((await call('POST', '/api/v1/invitations/accept', a, { code: inv.body.code })).status, 410);
});
