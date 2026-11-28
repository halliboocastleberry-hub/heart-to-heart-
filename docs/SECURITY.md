# Privacy & security — honest status

**Nothing in this build is end-to-end encrypted.** Do not use it for real intimate media or sensitive data.

## What protects you today
- **Demo app:** all data stays in this browser's local storage on one device. Nothing is sent to a server. No analytics, ads, or third-party scripts. A strict Content Security Policy blocks outside scripts and connections.
- **Test backend (`server/`):**
  - Passwords hashed with scrypt; session tokens are random and stored only as SHA-256 hashes.
  - Invite codes are 192-bit random, single-use, expire in 24 hours, and are stored hashed.
  - One active partner per account. The check and the write happen in one synchronous step, so two simultaneous accepts can't create two partners (tested).
  - Every record is scoped to a pair ID, and access is checked on the server for every request. Records you can't access return 404, so IDs can't be probed (tested).
  - Status changes need the other partner's confirmation (tested).
  - Edits never keep or expose a history. Deletes are quiet and remove the content and related notifications.
  - Notifications use generic text ("Something new from your person").
  - Leave or block ends access for both people right away. A new pair never inherits old data (tested).
  - Auth endpoints are rate limited. Server logs never include request bodies.

## Not done yet (required before real use)
1. End-to-end encryption using a reviewed protocol and library (no custom crypto), per-device keys, authenticated key exchange, key rotation when devices or pairing change, and a safe recovery design.
2. A real transactional database instead of a JSON file. Encrypted object storage for media.
3. Device sessions with revocation, key rotation on separation.
4. Capture protections: Android secure windows, iOS capture detection and recording redaction where possible. Ordinary screenshots on iOS and outside cameras **cannot** be prevented, so the app must never promise "can't leak".
5. Intimate media stays **off** until age-gating, consent preferences, view-once, reporting, blocking and App Store rules are verified.
6. Retention, deletion, export and incident-response policies, then an independent security review before public launch.

## Limits to explain to users
Even with E2EE, metadata (who and when), a compromised phone, or a partner capturing content can still expose things. Remote deletion from someone else's device can't be guaranteed.
