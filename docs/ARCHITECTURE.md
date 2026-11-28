# Architecture

## Phase 1 (this branch)
- **App:** `app/` — dependency-free installable web app (PWA). ES modules, one CSS file, hash routing, event delegation. `app/js/store.js` holds the local demo state (localStorage). Screens: `diary.js`, `chat.js`, `signals.js`, `people.js` (Me, Partner, Settings, pairing, system screens), `together.js` (Story, World, Grow, Games, Finds, Music, Open When), `plans.js` (Future, vision boards, Money, Schedule Up, Schedule to Go), `workflow.js`.
- **Test API:** `server/api.js` — versioned `/api/v1`, Node built-ins only, JSON-file store (`server/data/dev.json`, git-ignored). `server/index.js` serves the app and the API with security headers.
- **Tests:** `server/test/acceptance.test.js` (`npm test`).

### Why not Expo yet
The build environment couldn't install npm packages. A PWA runs on iPhone today and keeps the UI logic portable. Recommended next step once installs are available: move to **Expo (React Native, TypeScript)** for the App Store, reusing the data model and API, and adding native modules for capture protection, share sheet, secure keychain, and calls.

### Backend direction (to validate)
Cloudflare Workers + D1 + R2 could match existing SiteStyles infrastructure, but E2EE needs to be designed first so the server only stores ciphertext. Requirements: separate app namespace, auth on every request, transactions for pairing, idempotency keys, rate limits, no secrets in the repo.

## Core entities
User, Device, Pair, Invitation, StatusProposal, ProfileField, DiaryPost, Comment, Reaction, Signal, SignalReply, Message, MediaObject, Memory, Album, Event, VisionBoard, Goal, Expense, ContributionRecord, Project, Branch, NotificationPreference, IntegrationConnection. Every pair record is scoped by pair ID.

## API (test backend)
| Method | Path | Notes |
|---|---|---|
| POST | /api/v1/auth/register, /auth/login, /auth/logout, /auth/revoke-all | Bearer tokens |
| GET | /api/v1/me | |
| POST | /api/v1/invitations | creates single-use 24h code, revokes older ones |
| POST | /api/v1/invitations/accept | `{code}` |
| GET | /api/v1/pair | partner + pending status proposals |
| POST | /api/v1/pair/leave, /pair/block | |
| POST | /api/v1/pair/status-proposals, /pair/status-proposals/:id/confirm\|decline | other partner must confirm |
| GET/POST | /api/v1/diary | |
| PATCH/DELETE | /api/v1/diary/:id | author only; `notifyPartner` opt-in; quiet delete |
| POST | /api/v1/diary/:id/reactions, /comments | |
| GET/POST | /api/v1/signals; POST /signals/:id/replies | Signal Back |
| GET | /api/v1/notifications | generic text only |

## SiteStyles reuse
No existing SiteStyles code was copied. Schedule Up, Schedule to Go and Workflow are built as self-contained modules here so they can be pulled into shared packages later, with permission.
