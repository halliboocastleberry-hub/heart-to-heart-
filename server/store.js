// Tiny JSON-file store for the Phase 1 TEST backend.
// Not a production database. All mutations run synchronously inside one
// Node event-loop turn, so a check-then-write sequence cannot interleave with
// another request. That is what makes pairing "transactional" here.
// Production will need a real transactional database (see docs/ARCHITECTURE.md).
import fs from 'node:fs';
import path from 'node:path';

const EMPTY = () => ({
  version: 1,
  users: {},        // id -> { id, email, displayName, passHash, salt, activePairId, blocked: [] }
  sessions: {},     // sha256(token) -> { userId, createdAt, expiresAt }
  invitations: {},  // sha256(code) -> { id, inviterId, createdAt, expiresAt, usedAt, revokedAt }
  pairs: {},        // id -> { id, members: [a,b], active, status, anniversary, createdAt, endedAt }
  statusProposals: {},
  posts: {},
  signals: {},
  notifications: {},
});

export class Store {
  constructor(file) {
    this.file = file;
    this.data = EMPTY();
    if (file && fs.existsSync(file)) {
      try { this.data = { ...EMPTY(), ...JSON.parse(fs.readFileSync(file, 'utf8')) }; }
      catch { this.data = EMPTY(); }
    }
  }
  save() {
    if (!this.file) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file); // atomic replace
  }
}
