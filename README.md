# Heart to Heart — A Love to Remember
*A SiteStyles App Experience*

A private relationship space for two people who choose to grow together. It opens straight into **Our Diary**: a social-style feed with exactly two people in it, so your partner never gets lost in anyone's comments.

> **Status: Phase 1 foundation — prototype, not production.** Everything in the app is fictional demo data stored on your device. It is **not** end-to-end encrypted yet. Don't put real intimate photos or sensitive information in it.

## Run it

Requires Node.js 20 or newer. No packages to install.

```bash
npm start          # app + test API on http://localhost:8787
npm test           # backend acceptance tests (node:test)
```

On a phone on the same Wi‑Fi, open `http://<your-computer-ip>:8787`. In Safari, use **Share → Add to Home Screen** to install it like an app.

**Demo tips**
- The bar at the top says **DEMO**. Tap **Viewing as Nia ⇄** to switch to the other fictional partner (Marcus). That's how you test two-person things on one phone: reactions, Signal Back, confirming a status change, accepting a date.
- **Me → Settings → Reset demo data** restores the sample couple.
- **Me → Settings → Leave this space** shows the unpaired screen and invite flow.

## What's in this build

| Area | What works now | Mock / later |
|---|---|---|
| **Our Diary** (home) | Newest day first, entries in time order within each day; text, Love Note, photo (from your device), voice note recording with preview/cancel, song links, links with "Let's Go / It's a Date…", polls, Signals as sticker cards; real partner reactions only; comments; mood; drafts and preview; edit with **Edited** label and optional "notify partner"; **quiet delete**; save to Our Story; filters | Video is a labeled placeholder; seed photos are labeled placeholders |
| **Signals** | All spec presets in 4 categories, featured **Lost in Translation**, custom wording, stickers, preview, Diary or private delivery, optional notification; **Signal Back** presets + custom; "Let's Talk Tonight" can add a time to Schedule Up; **The Spark** with opt-out | Push notifications (Phase 2) |
| **Chat** | One couple conversation: text, links, stickers, voice notes, replies, pin, share to diary, signatures, read receipts only if both opt in | Calls are planned (Phase 3) |
| **Me / My Partner** | Gradual, skippable profile questions with per-answer sharing; mood with share toggle; self-care; personal goals → **Let's Dream Together**; **private journal** (never shared); rename partner (My Man, My Lady, Baby…); signature; profile photo | |
| **Status** | Propose status + anniversary; **partner must confirm**; all statuses get every tool | |
| **Schedule Up** | Shared month calendar, **Memory Calendar** view where a past date shows the photo you added, hybrid view, plans/dates/trips, invitations to accept, booking link + confirmation number you enter, countdowns, add to Our Story **without duplicating** | Apple/Google calendar sync (later) |
| **Schedule to Go** | Per-plan Know Before You Go notes, checklist, Apple/Google Maps links, "leave by" estimate from your travel time | Live traffic, parking, venue data (Phase 4, needs providers) |
| **Our Money** | Money Pots with recorded contributions, **Send Some Love** requests (haircut, hair & nails…), shared expenses with who-owes-who, wish lists | **No real money moves.** Payments only after legal/provider review (Phase 4) |
| **Our Future / Dream Together** | Shared goals that need both to accept, **We Did It** → Our Story, goal → Money Pot or Workflow; vision boards (My Vision private unless shared, partner's shared, Our Vision) with **finger-trace cut-out**, heart and circle crops, notes, stickers, drag, resize, rotate, layering | Automatic background removal (on-device, Phase 3) |
| **Workflow** | Full-screen projects, branches, tasks with assignee/due/review/approve, merge into main, milestones (optionally on Schedule Up), file links, comments, project history, celebrate completion | Encrypted file storage (Phase 3) |
| **Our Story, Our World, Soundtrack, Finds, Open When, Games, Grow Together** | Memory Bank with albums and On This Day; date ideas → It's a Date; bucket list; Pray Together; Our Song, dedications, My Vibe Today; saved finds with partner actions; sealed Open When letters; original games (This or That, How Well Do You Know Me, Truth Cards); Conversation Starters, exercises, Love Out Loud | Reels, share-sheet, licensed music players |
| **Settings** | Light/dark, shared backgrounds (including your own photo), presence opt-in (no "last seen"), read receipts, Spark, generic notification text, quiet hours, download my data, leave / block | |
| **System screens** | Loading, empty, offline banner, error, permission denied (microphone), unpaired + invite | |
| **Test backend** (`server/`) | Accounts (scrypt passwords, hashed session tokens), 192-bit single-use expiring invites, one partner per account (safe under concurrent requests), mutual status confirmation, pair-scoped diary/signals/comments/reactions, quiet delete, opt-in edit alerts, generic notifications, leave/block, auth rate limit | The app UI isn't wired to it yet (Phase 2). Plain JSON storage, not E2EE |

## Tests

`npm test` runs 9 backend acceptance tests from the spec: mutual invitation only, single-use codes, expired invites, no double pairing under concurrency, outsiders can't read/write pair records with guessed IDs, status needs partner confirmation, two authors + real reactions + Signal Back, silent edit / opt-in edit alert / quiet delete / author-only, leaving revokes access and a new pair starts empty, block prevents re-pairing.

The app was also click-tested in Chromium at iPhone size: 21 flow checks (posting, editing, quiet delete, partner permissions, Signals + Signal Back, status confirmation, journal privacy, money records, chat, vision board, data surviving a restart, leave → fresh pair) with no console errors. Screenshots are in `docs/screenshots/`.

## Why a web app first (not Expo yet)

The spec suggested React Native/Expo. Package installs weren't available in the build environment, so Phase 1 is a dependency-free installable web app (PWA) plus a Node test backend. It runs on iPhone from the home screen today and can be wrapped or ported to Expo for the App Store. See `docs/ARCHITECTURE.md`.

## Docs
- `docs/BUILD_SPEC.md` — the founder spec (source of truth)
- `docs/CHECKLIST.md` — phased roadmap with status
- `docs/SECURITY.md` — privacy model, what is and isn't protected yet
- `docs/ARCHITECTURE.md` — stack, data model, next steps
- `docs/visuals/` — reference boards (inspiration only)

## Before anything goes public
- The name **Heart to Heart** needs trademark clearance. No final logo is approved: `app/assets/icon.svg` is a placeholder slot.
- **This GitHub repo is currently public.** The spec asks for a private repo, so switch it to private in GitHub settings.
- No deploys, paid services, or real money until the founder approves.

Powered by SiteStyles.
