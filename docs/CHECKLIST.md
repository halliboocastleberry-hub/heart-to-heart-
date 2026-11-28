# Heart to Heart — phased checklist

Legend: ✅ done in this build · 🟡 partial / mock (labeled in app) · ⬜ not started

## Phase 1 — runnable foundation
- ✅ App shell, brand tokens (red / champagne / ivory / ink), light + dark, shared backgrounds
- ✅ Our Diary as home: day separators, timestamps, author, mood, all card types
- ✅ Rounded-square bubble shortcuts + bottom nav (Our Diary, Chat, Signals, Together, Me)
- ✅ Me / My Partner, renamable partner label, nicknames, signatures
- ✅ Relationship status + anniversary with mutual confirmation (UI + backend)
- 🟡 Two-account flow: demo account switcher on one device (clearly labeled DEMO)
- ✅ Signals + Signal Back (all spec presets, custom, stickers, delivery choice)
- 🟡 Photo/video: photo from device works locally; video and seed photos are labeled placeholders
- ✅ Reactions (partner only), comments, poll votes
- ✅ Edit with Edited label + opt-in notify; quiet delete
- ✅ Local persistence; test backend with acceptance tests
- ✅ Seeded fictional day from the spec
- ✅ Empty, loading, offline, error, permission-denied, unpaired screens

## Phase 2 — secure real core
- 🟡 Accounts, invitations, pairing, pair isolation (backend done + tested; UI not wired)
- ⬜ Wire the app to the API; real two-device pairing
- ⬜ Audited end-to-end encryption design (reviewed library, per-device keys, rotation, recovery)
- ⬜ Encrypted private media storage, view-once option, capture protections where the OS allows
- 🟡 Voice notes (recording works locally) · chat (works locally)
- ⬜ Push notifications with generic text + quiet hours enforcement on the server
- 🟡 Our Finds (in-app saving works; OS share sheet needs native app)
- ✅ Profile questions · 🟡 presence opt-in (UI only)
- ✅ Our Story / anniversaries / On This Day (local)
- 🟡 Separation workflow (leave/block works; key rotation + session revocation need Phase 2 backend)
- ⬜ Private beta with test accounts; independent security review before real sensitive use

## Phase 3
- 🟡 Workflow branches, merge, milestones, review (local) · ⬜ encrypted file storage
- 🟡 Vision boards with cut-outs (local) · ⬜ on-device background removal
- ✅ Schedule Up with photo memories · ⬜ Apple/Google calendar sync
- ✅ Date plans and invitations (manual links + confirmation numbers)
- ✅ Shared expenses, goals, Money Pot records
- 🟡 Music links · ⬜ authorized players (MusicKit / Spotify / YouTube)
- 🟡 Original games · ⬜ multiplayer games
- ⬜ Native voice/video calls, Together Time
- ⬜ Our Year Together reels (on-device, licensed audio)

## Phase 4
- ⬜ Real payments / wallet (licensed provider, KYC, legal review)
- ⬜ Parking, reservations, live traffic, city services
- ⬜ Advanced music licensing

## Release gates (founder approval)
- ⬜ Trademark clearance for the name · ⬜ final logo · ⬜ pricing ($3.99/mo or $39.99/yr per couple proposed)
- ⬜ Make the GitHub repo private
- ⬜ Apple Developer membership, StoreKit subscription rules, App Review for intimate media
- ⬜ Retention, deletion and export policy published
