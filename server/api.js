// Heart to Heart — Phase 1 TEST backend API (versioned: /api/v1).
// Node built-ins only. Every pair record is scoped by pairId and authorization
// is checked on the server for every request. Unknown or unauthorized records
// return 404 so IDs cannot be probed.
//
// NOT end-to-end encrypted. This backend stores content in plain JSON for
// testing the pairing / authorization model only. Do not put real intimate
// media or sensitive data in it. See docs/SECURITY.md.
import crypto from 'node:crypto';

const DAY = 24 * 60 * 60 * 1000;
export const STATUSES = ['Getting to know each other', 'Dating', 'Exclusive', 'Engaged', 'Married'];
const REACTIONS = ['heart', 'kiss', 'fire', 'hug', 'laugh', 'star'];

const id = (p) => `${p}_${crypto.randomBytes(12).toString('base64url')}`;
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const now = () => Date.now();

class HttpError extends Error { constructor(status, code, message) { super(message || code); this.status = status; this.code = code; } }
const notFound = () => new HttpError(404, 'not_found');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, passHash: crypto.scryptSync(password, salt, 64).toString('hex') };
}
function checkPassword(user, password) {
  const h = crypto.scryptSync(password, user.salt, 64);
  const stored = Buffer.from(user.passHash, 'hex');
  return stored.length === h.length && crypto.timingSafeEqual(stored, h);
}

export function createApi(store, opts = {}) {
  const db = store.data;
  const inviteTtl = opts.inviteTtlMs ?? DAY;
  const sessionTtl = opts.sessionTtlMs ?? 30 * DAY;
  const rate = new Map(); // ip -> { count, resetAt }
  const rateLimit = opts.authRateLimit ?? 30;

  const publicUser = (u) => u && ({ id: u.id, displayName: u.displayName, activePairId: u.activePairId || null });

  function limit(ip) {
    const r = rate.get(ip);
    const t = now();
    if (!r || r.resetAt < t) { rate.set(ip, { count: 1, resetAt: t + 60_000 }); return; }
    if (++r.count > rateLimit) throw new HttpError(429, 'rate_limited');
  }

  function auth(req) {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    const s = token && db.sessions[sha(token)];
    if (!s || s.expiresAt < now()) throw new HttpError(401, 'unauthorized');
    const user = db.users[s.userId];
    if (!user) throw new HttpError(401, 'unauthorized');
    return user;
  }

  function activePair(user) {
    const pair = user.activePairId && db.pairs[user.activePairId];
    if (!pair || !pair.active || !pair.members.includes(user.id)) throw new HttpError(409, 'not_paired');
    return pair;
  }
  const partnerOf = (pair, user) => pair.members.find((m) => m !== user.id);

  function notify(pair, toUserId, kind, refId) {
    const n = { id: id('ntf'), pairId: pair.id, to: toUserId, kind, refId, createdAt: now(), read: false };
    db.notifications[n.id] = n;
  }

  function scoped(collection, recId, pair) {
    const rec = db[collection][recId];
    if (!rec || rec.pairId !== pair.id || rec.deletedAt) throw notFound();
    return rec;
  }

  function issueSession(user) {
    const token = crypto.randomBytes(32).toString('base64url');
    db.sessions[sha(token)] = { userId: user.id, createdAt: now(), expiresAt: now() + sessionTtl };
    return token;
  }

  function endPair(pair, reason) {
    pair.active = false;
    pair.endedAt = now();
    pair.endReason = reason;
    for (const m of pair.members) {
      const u = db.users[m];
      if (u && u.activePairId === pair.id) u.activePairId = null;
    }
    // Stop pending notifications for an ended pair.
    for (const n of Object.values(db.notifications)) if (n.pairId === pair.id) n.read = true;
    // Phase 2: rotate keys and revoke device sessions scoped to this pair.
  }

  const routes = [];
  const route = (method, pattern, handler) => {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
    routes.push({ method, re, keys, handler });
  };

  // ---------- Auth ----------
  route('POST', '/api/v1/auth/register', ({ body, ip }) => {
    limit(ip);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const displayName = String(body.displayName || '').trim().slice(0, 40);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'invalid_email');
    if (password.length < 10) throw new HttpError(400, 'weak_password', 'Password must be at least 10 characters.');
    if (!displayName) throw new HttpError(400, 'display_name_required');
    if (Object.values(db.users).some((u) => u.email === email)) throw new HttpError(409, 'email_taken');
    const user = { id: id('usr'), email, displayName, ...hashPassword(password), activePairId: null, blocked: [], createdAt: now() };
    db.users[user.id] = user;
    return { status: 201, body: { token: issueSession(user), user: publicUser(user) } };
  });

  route('POST', '/api/v1/auth/login', ({ body, ip }) => {
    limit(ip);
    const email = String(body.email || '').trim().toLowerCase();
    const user = Object.values(db.users).find((u) => u.email === email);
    if (!user || !checkPassword(user, String(body.password || ''))) throw new HttpError(401, 'invalid_credentials');
    return { body: { token: issueSession(user), user: publicUser(user) } };
  });

  route('POST', '/api/v1/auth/logout', ({ req }) => {
    auth(req);
    const token = req.headers.authorization.slice(7);
    delete db.sessions[sha(token)];
    return { body: { ok: true } };
  });

  route('POST', '/api/v1/auth/revoke-all', ({ req }) => {
    const user = auth(req);
    for (const [k, s] of Object.entries(db.sessions)) if (s.userId === user.id) delete db.sessions[k];
    return { body: { ok: true } };
  });

  route('GET', '/api/v1/me', ({ req }) => ({ body: { user: publicUser(auth(req)) } }));

  // ---------- Invitations & pairing ----------
  route('POST', '/api/v1/invitations', ({ req }) => {
    const user = auth(req);
    if (user.activePairId) throw new HttpError(409, 'already_paired');
    // Only one live invitation per inviter: revoke older ones.
    for (const inv of Object.values(db.invitations)) if (inv.inviterId === user.id && !inv.usedAt && !inv.revokedAt) inv.revokedAt = now();
    const code = crypto.randomBytes(24).toString('base64url'); // 192 bits
    const inv = { id: id('inv'), inviterId: user.id, createdAt: now(), expiresAt: now() + inviteTtl, usedAt: null, revokedAt: null };
    db.invitations[sha(code)] = inv;
    return { status: 201, body: { code, expiresAt: inv.expiresAt } };
  });

  route('POST', '/api/v1/invitations/accept', ({ req, body }) => {
    const user = auth(req);
    const inv = db.invitations[sha(String(body.code || ''))];
    // Everything below runs synchronously: no await between check and write.
    if (!inv || inv.usedAt || inv.revokedAt || inv.expiresAt < now()) throw new HttpError(410, 'invitation_invalid');
    if (inv.inviterId === user.id) throw new HttpError(400, 'cannot_accept_own_invitation');
    const inviter = db.users[inv.inviterId];
    if (!inviter) throw new HttpError(410, 'invitation_invalid');
    if (inviter.blocked.includes(user.id) || user.blocked.includes(inviter.id)) throw new HttpError(410, 'invitation_invalid');
    if (user.activePairId || inviter.activePairId) throw new HttpError(409, 'already_paired');
    inv.usedAt = now();
    const pair = { id: id('pair'), members: [inviter.id, user.id], active: true, status: null, anniversary: null, createdAt: now(), endedAt: null };
    db.pairs[pair.id] = pair;
    inviter.activePairId = pair.id;
    user.activePairId = pair.id;
    // Any other open invites from either person die now.
    for (const i of Object.values(db.invitations)) if ((i.inviterId === user.id || i.inviterId === inviter.id) && !i.usedAt && !i.revokedAt) i.revokedAt = now();
    notify(pair, inviter.id, 'paired', pair.id);
    return { status: 201, body: { pair: { id: pair.id, partner: publicUser(inviter) } } };
  });

  route('GET', '/api/v1/pair', ({ req }) => {
    const user = auth(req);
    const pair = activePair(user);
    const partner = db.users[partnerOf(pair, user)];
    const pending = Object.values(db.statusProposals).filter((p) => p.pairId === pair.id && !p.confirmedAt && !p.declinedAt);
    return { body: { pair: { id: pair.id, status: pair.status, anniversary: pair.anniversary, partner: publicUser(partner), pendingProposals: pending } } };
  });

  route('POST', '/api/v1/pair/leave', ({ req }) => {
    const user = auth(req);
    endPair(activePair(user), 'left');
    return { body: { ok: true } };
  });

  route('POST', '/api/v1/pair/block', ({ req }) => {
    const user = auth(req);
    const pair = activePair(user);
    const other = partnerOf(pair, user);
    if (!user.blocked.includes(other)) user.blocked.push(other);
    endPair(pair, 'blocked');
    return { body: { ok: true } };
  });

  // ---------- Mutual status ----------
  route('POST', '/api/v1/pair/status-proposals', ({ req, body }) => {
    const user = auth(req);
    const pair = activePair(user);
    const status = body.status == null ? pair.status : String(body.status);
    if (status && !STATUSES.includes(status)) throw new HttpError(400, 'invalid_status');
    const anniversary = body.anniversary === undefined ? pair.anniversary : (body.anniversary || null);
    if (anniversary && !/^\d{4}-\d{2}-\d{2}$/.test(anniversary)) throw new HttpError(400, 'invalid_anniversary');
    const p = { id: id('stp'), pairId: pair.id, proposedBy: user.id, status, anniversary, createdAt: now(), confirmedAt: null, declinedAt: null };
    db.statusProposals[p.id] = p;
    notify(pair, partnerOf(pair, user), 'status_proposal', p.id);
    return { status: 201, body: { proposal: p } };
  });

  route('POST', '/api/v1/pair/status-proposals/:pid/:decision', ({ req, params }) => {
    const user = auth(req);
    const pair = activePair(user);
    const p = scoped('statusProposals', params.pid, pair);
    if (p.confirmedAt || p.declinedAt) throw new HttpError(409, 'already_decided');
    if (p.proposedBy === user.id) throw new HttpError(403, 'partner_must_confirm');
    if (params.decision === 'confirm') { p.confirmedAt = now(); pair.status = p.status; pair.anniversary = p.anniversary; }
    else if (params.decision === 'decline') p.declinedAt = now();
    else throw notFound();
    return { body: { proposal: p, pair: { status: pair.status, anniversary: pair.anniversary } } };
  });

  // ---------- Our Diary ----------
  const POST_TYPES = ['text', 'note', 'photo', 'video', 'voice', 'song', 'link', 'poll'];
  const viewPost = (p) => ({ id: p.id, authorId: p.authorId, type: p.type, text: p.text, mood: p.mood, createdAt: p.createdAt, edited: !!p.editedAt, reactions: p.reactions, comments: p.comments });

  route('GET', '/api/v1/diary', ({ req }) => {
    const user = auth(req);
    const pair = activePair(user);
    const posts = Object.values(db.posts).filter((p) => p.pairId === pair.id && !p.deletedAt).sort((a, b) => a.createdAt - b.createdAt).map(viewPost);
    return { body: { posts } };
  });

  route('POST', '/api/v1/diary', ({ req, body }) => {
    const user = auth(req);
    const pair = activePair(user);
    const type = POST_TYPES.includes(body.type) ? body.type : 'text';
    const text = String(body.text || '').slice(0, 5000);
    if (!text.trim()) throw new HttpError(400, 'empty_post');
    const p = { id: id('pst'), pairId: pair.id, authorId: user.id, type, text, mood: body.mood ? String(body.mood).slice(0, 40) : null, createdAt: now(), editedAt: null, deletedAt: null, reactions: {}, comments: [] };
    db.posts[p.id] = p;
    notify(pair, partnerOf(pair, user), 'new_post', p.id);
    return { status: 201, body: { post: viewPost(p) } };
  });

  route('PATCH', '/api/v1/diary/:postId', ({ req, body, params }) => {
    const user = auth(req);
    const pair = activePair(user);
    const p = scoped('posts', params.postId, pair);
    if (p.authorId !== user.id) throw new HttpError(403, 'author_only');
    p.text = String(body.text || '').slice(0, 5000);
    p.editedAt = now(); // No edit history is retained or exposed.
    if (body.notifyPartner === true) notify(pair, partnerOf(pair, user), 'post_edited', p.id);
    return { body: { post: viewPost(p) } };
  });

  route('DELETE', '/api/v1/diary/:postId', ({ req, params }) => {
    const user = auth(req);
    const pair = activePair(user);
    const p = scoped('posts', params.postId, pair);
    if (p.authorId !== user.id) throw new HttpError(403, 'author_only');
    // Quiet delete: no notification. Content is wiped, only a tombstone id remains.
    p.deletedAt = now(); p.text = ''; p.comments = []; p.reactions = {};
    for (const n of Object.values(db.notifications)) if (n.refId === p.id) delete db.notifications[n.id];
    return { body: { ok: true } };
  });

  route('POST', '/api/v1/diary/:postId/reactions', ({ req, body, params }) => {
    const user = auth(req);
    const pair = activePair(user);
    const p = scoped('posts', params.postId, pair);
    const r = body.reaction == null ? null : String(body.reaction);
    if (r && !REACTIONS.includes(r)) throw new HttpError(400, 'invalid_reaction');
    if (r) p.reactions[user.id] = r; else delete p.reactions[user.id];
    return { body: { reactions: p.reactions } };
  });

  route('POST', '/api/v1/diary/:postId/comments', ({ req, body, params }) => {
    const user = auth(req);
    const pair = activePair(user);
    const p = scoped('posts', params.postId, pair);
    const text = String(body.text || '').trim().slice(0, 2000);
    if (!text) throw new HttpError(400, 'empty_comment');
    const c = { id: id('cmt'), authorId: user.id, text, createdAt: now() };
    p.comments.push(c);
    return { status: 201, body: { comment: c } };
  });

  // ---------- Signals ----------
  route('POST', '/api/v1/signals', ({ req, body }) => {
    const user = auth(req);
    const pair = activePair(user);
    const text = String(body.text || '').trim().slice(0, 280);
    if (!text) throw new HttpError(400, 'empty_signal');
    const s = { id: id('sig'), pairId: pair.id, authorId: user.id, text, sticker: String(body.sticker || 'heart').slice(0, 24), delivery: body.delivery === 'private' ? 'private' : 'diary', notify: body.notify !== false, createdAt: now(), replies: [], deletedAt: null };
    db.signals[s.id] = s;
    if (s.notify) notify(pair, partnerOf(pair, user), 'signal', s.id);
    return { status: 201, body: { signal: s } };
  });

  route('GET', '/api/v1/signals', ({ req }) => {
    const user = auth(req);
    const pair = activePair(user);
    return { body: { signals: Object.values(db.signals).filter((s) => s.pairId === pair.id && !s.deletedAt) } };
  });

  route('POST', '/api/v1/signals/:sid/replies', ({ req, body, params }) => {
    const user = auth(req);
    const pair = activePair(user);
    const s = scoped('signals', params.sid, pair);
    const text = String(body.text || '').trim().slice(0, 280);
    if (!text) throw new HttpError(400, 'empty_reply');
    const r = { id: id('srp'), authorId: user.id, text, createdAt: now() };
    s.replies.push(r);
    return { status: 201, body: { reply: r } };
  });

  // ---------- Notifications ----------
  route('GET', '/api/v1/notifications', ({ req }) => {
    const user = auth(req);
    const list = Object.values(db.notifications).filter((n) => n.to === user.id && !n.read && user.activePairId === n.pairId);
    // Generic text only: never put private content in notifications.
    return { body: { notifications: list.map((n) => ({ id: n.id, kind: n.kind, text: 'Something new from your person', createdAt: n.createdAt })) } };
  });

  async function handle(req, res, body) {
    const url = new URL(req.url, 'http://local');
    for (const r of routes) {
      if (r.method !== req.method) continue;
      const m = url.pathname.match(r.re);
      if (!m) continue;
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      try {
        const out = r.handler({ req, body: body || {}, params, ip: req.socket?.remoteAddress || 'local' });
        store.save();
        return send(res, out.status || 200, out.body);
      } catch (e) {
        if (e instanceof HttpError) return send(res, e.status, { error: e.code, message: e.message });
        console.error('[api] internal error', e.message); // never log bodies
        return send(res, 500, { error: 'internal' });
      }
    }
    return send(res, 404, { error: 'not_found' });
  }
  return { handle };
}

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}
