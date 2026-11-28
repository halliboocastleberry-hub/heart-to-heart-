// Me, My Partner, status, settings, notifications, pairing and system states.
import { esc, icon, uid, avatarHtml, MOODS, fmtDate, fmtDay, fmtTime, fileToDataUrl, registerActions, registerForms } from './util.js';
import { store, me, partner, update, reset, notify, PROFILE_QUESTIONS, seed, save } from './store.js';
import { pageHead, openSheet, closeSheet, toast, confirmSheet, credit, go, render as rerender } from './app.js';

const STATUSES = ['Getting to know each other', 'Dating', 'Exclusive', 'Engaged', 'Married'];
const LABELS = ['My Man', 'My Lady', 'Him', 'Her', 'Baby', 'My Love', 'My Person'];
const link = (to, ic, title, sub = '') => `<a class="list-link" href="#/${to}"><span class="ic">${icon(ic, 20)}</span><span class="t">${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${icon('back', 18, 'style="transform:rotate(180deg);opacity:.5"')}</a>`;

export function renderMore() {
  const s = store.state; const pr = s.pair.proposal;
  return `${pageHead('Me & Us')}
  <main class="page">
    <section class="card row">${avatarHtml(me(), 'lg')}<div><h2 style="margin:0">${esc(me().name)}</h2><p class="muted small" style="margin:2px 0">${esc(me().mood || 'No mood set')}</p><a class="btn sm" href="#/me">Open Me</a></div></section>
    ${pr ? statusProposalCard(pr) : ''}
    <section class="card">
      ${link('me', 'user', 'Me', 'Profile, mood, self-care, private journal')}
      ${link('partner', 'heart', me().partnerLabel, `What ${partner().name} has shared with you`)}
      ${link('notifications', 'bell', 'Notifications')}
      ${link('settings', 'settings', 'Settings & privacy', 'Theme, background, presence, leaving')}
      ${link('states', 'shield', 'System screens', 'Empty, loading, offline, error, permission, unpaired')}
    </section>
    <section class="card"><h3>Our status</h3><p class="muted small">${esc(s.pair.status || 'Not set')}${s.pair.anniversary ? ` · Anniversary ${esc(fmtDate(s.pair.anniversary))}` : ''}</p>
      <p class="tiny muted">Every status gets every tool. Changes need both of you to confirm.</p><button class="btn sm" data-act="propose-status">Propose a change</button></section>
    ${credit()}
  </main>`;
}

function statusProposalCard(pr) {
  const mineP = pr.by === store.state.viewer;
  return `<section class="card" style="border-color:var(--champagne)"><h3>Status change ${mineP ? 'waiting on ' + esc(me().partnerLabel) : 'for you to confirm'}</h3>
    <p>${esc(pr.status || '(unchanged)')}${pr.anniversary ? ` · anniversary ${esc(fmtDate(pr.anniversary))}` : ''}</p>
    ${mineP ? `<button class="btn sm ghost" data-act="status-withdraw">Withdraw</button><p class="tiny muted">Demo tip: tap “Viewing as” at the top to confirm as ${esc(partner().name)}.</p>` : `<div class="row"><button class="btn sm primary" data-act="status-confirm">Confirm</button><button class="btn sm ghost" data-act="status-decline">Not now</button></div>`}</section>`;
}

export function renderMe() {
  const u = me(); const s = store.state;
  return `${pageHead('Me', 'more')}
  <main class="page">
    <section class="card" style="text-align:center">${avatarHtml(u, 'lg').replace('class="avatar lg"', 'class="avatar lg" style="margin:0 auto"')}
      <h2 style="margin:8px 0 2px">${esc(u.name)}</h2><label class="btn sm" style="margin-top:6px">${icon('camera', 16)} Profile photo<input type="file" accept="image/*" hidden data-upload="avatar"></label></section>
    <section class="card"><h3>My mood</h3><div class="chips" style="flex-wrap:wrap">${MOODS.map((m) => `<button class="chip ${u.mood === m ? 'on' : ''}" data-act="set-mood" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>
      <label class="toggle"><span>Let ${esc(u.partnerLabel)} see my mood</span><input type="checkbox" class="switch" data-act="toggle-field" data-f="moodShared" ${u.moodShared !== false ? 'checked' : ''}></label></section>
    <section class="card"><h3>Get to know me</h3><p class="muted small">Answer whenever you want. Skip anything. Choose what ${esc(u.partnerLabel)} can see.</p>
      ${PROFILE_QUESTIONS.map(([k, q]) => { const f = u.profile[k] || { answer: '', shared: true }; return `<form class="q" data-form="profile-q" data-k="${k}"><label class="field"><span>${esc(q)}</span><input type="text" name="answer" value="${esc(f.answer)}" maxlength="200" placeholder="Answer later is fine"></label>
        <div class="row spread" style="margin-top:6px"><label class="row small"><input type="checkbox" name="shared" ${f.shared ? 'checked' : ''}> Visible to ${esc(u.partnerLabel)}</label><button class="btn sm">Save</button></div></form>`; }).join('')}</section>
    <section class="card"><h3>Self-care</h3>${u.selfCare.map((t, i) => `<div class="task"><input type="checkbox" id="sc${i}"><label for="sc${i}">${esc(t)}</label></div>`).join('')}
      <form data-form="selfcare" class="row" style="margin-top:8px"><input type="text" name="t" placeholder="Add a self-care habit" maxlength="80" required><button class="btn sm">Add</button></form></section>
    <section class="card"><h3>My goals</h3>${u.goals.map((g, i) => `<div class="task row spread"><span>${esc(g)}</span><button class="btn sm" data-act="dream-together" data-i="${i}">Let's Dream Together</button></div>`).join('')}
      <form data-form="mygoal" class="row" style="margin-top:8px"><input type="text" name="t" placeholder="Add a personal goal" maxlength="100" required><button class="btn sm">Add</button></form>
      <a class="btn sm" style="margin-top:10px" href="#/vision/mine">${icon('sparkle', 16)} My Vision board (private)</a></section>
    <section class="card"><h3>${icon('lock', 18)} Private journal</h3><p class="tiny muted">Only you can see this. It is never shared, even with ${esc(u.partnerLabel)}.</p>
      <form data-form="journal" class="stack"><textarea name="t" maxlength="5000" placeholder="Private thoughts…" required></textarea><button class="btn sm">Save to journal</button></form>
      ${u.journal.slice().reverse().map((j) => `<div class="q"><div class="tiny muted">${esc(fmtDay(j.ts))} ${esc(fmtTime(j.ts))}</div>${esc(j.text)}</div>`).join('')}</section>
    <section class="card"><h3>Nickname & signature</h3><form data-form="identity" class="stack">
      <label class="field"><span>What I call ${esc(partner().name)}</span><input type="text" name="partnerLabel" list="labels" value="${esc(u.partnerLabel)}" maxlength="30"><datalist id="labels">${LABELS.map((l) => `<option>${l}</option>`).join('')}</datalist></label>
      <label class="field"><span>Message signature</span><input type="text" name="signature" value="${esc(u.signature)}" maxlength="40"></label><button class="btn sm">Save</button></form></section>
    ${credit()}
  </main>`;
}

export function renderPartner() {
  const p = partner(); const label = me().partnerLabel;
  const shared = PROFILE_QUESTIONS.filter(([k]) => p.profile[k]?.shared && p.profile[k]?.answer);
  const wish = store.state.wishlist.filter((w) => w.owner === p.id);
  return `${pageHead(label, 'more')}
  <main class="page">
    <section class="card" style="text-align:center">${avatarHtml(p, 'lg').replace('class="avatar lg"', 'class="avatar lg" style="margin:0 auto"')}
      <h2 style="margin:8px 0 0">${esc(p.name)}</h2><p class="muted small">You call them “${esc(label)}” · <button class="btn sm ghost" data-act="rename-partner">Rename</button></p>
      ${p.moodShared !== false && p.mood ? `<p>Mood: ${esc(p.mood)}</p>` : ''}</section>
    <section class="card"><h3>What ${esc(p.name)} shared</h3>
      ${shared.length ? shared.map(([k, q]) => `<div class="q"><div class="tiny muted">${esc(q)}</div>${esc(p.profile[k].answer)}</div>`).join('') : `<p class="muted small">${esc(p.name)} hasn't shared answers yet. Profiles fill in over time, at their pace.</p>`}</section>
    <section class="card"><h3>${esc(p.name)}'s wish list</h3>${wish.map((w) => `<div class="q">${icon('gift', 16)} ${esc(w.title)}</div>`).join('') || '<p class="muted small">Nothing yet.</p>'}<a class="btn sm" href="#/money">Gifting Pot</a></section>
    <section class="card"><h3>Conversation starters</h3><p class="muted small">Ask something new today.</p><a class="btn sm primary" href="#/grow">Open Conversation Starters</a> <a class="btn sm" href="#/games">How well do you know me?</a></section>
    ${credit()}
  </main>`;
}

export function renderSettings() {
  const s = store.state; const st = s.settings[s.viewer]; const u = me();
  const bgs = [['ember', 'Ember red'], ['champagne', 'Champagne'], ['midnight', 'Midnight'], ['plain', 'Plain']];
  return `${pageHead('Settings & privacy', 'more')}
  <main class="page">
    <section class="card"><h3>Look</h3>
      <div class="toggle"><span>Theme</span><div class="row"><button class="chip ${s.pair.theme === 'dark' ? 'on' : ''}" data-act="theme" data-t="dark">Dark</button><button class="chip ${s.pair.theme === 'light' ? 'on' : ''}" data-act="theme" data-t="light">Light</button></div></div>
      <div class="toggle" style="display:block"><span>Shared background</span><div class="chips" style="margin-top:8px;flex-wrap:wrap">${bgs.map(([k, l]) => `<button class="chip ${s.pair.bg === k ? 'on' : ''}" data-act="bg" data-b="${k}">${l}</button>`).join('')}<label class="chip ${s.pair.bg === 'custom' ? 'on' : ''}">Our photo<input type="file" accept="image/*" hidden data-upload="bg"></label></div></div></section>
    <section class="card"><h3>Privacy</h3>
      <label class="toggle"><span>Show when I'm around<br><span class="tiny muted">Off means no presence at all. We never show "last seen".</span></span><input type="checkbox" class="switch" data-act="toggle-field" data-f="presence" ${u.presence ? 'checked' : ''}></label>
      <label class="toggle"><span>Read receipts in Chat<br><span class="tiny muted">Only shown when you both have them on. Never for Signals.</span></span><input type="checkbox" class="switch" data-act="toggle-setting" data-f="readReceipts" ${st.readReceipts ? 'checked' : ''}></label>
      <label class="toggle"><span>The Spark nudges</span><input type="checkbox" class="switch" data-act="toggle-setting" data-f="spark" ${st.spark ? 'checked' : ''}></label>
      <label class="toggle"><span>Generic notification text<br><span class="tiny muted">"Something new from your person" — nothing private on the lock screen</span></span><input type="checkbox" class="switch" data-act="toggle-setting" data-f="notifyGeneric" ${st.notifyGeneric ? 'checked' : ''}></label>
      <form data-form="quiet" class="toggle"><span>Quiet hours</span><span class="row"><input type="time" name="a" value="${esc(st.quietStart)}" style="width:110px"><input type="time" name="b" value="${esc(st.quietEnd)}" style="width:110px"><button class="btn sm">Save</button></span></form></section>
    <section class="card"><h3>Your data</h3>
      <button class="btn sm" data-act="export">Download my personal data (JSON)</button>
      <p class="tiny muted">Includes your profile, journal, drafts and what you posted. Shared memories follow the retention policy in docs/SECURITY.md.</p></section>
    <section class="card"><h3>Relationship</h3>
      <p class="tiny muted">Either of you can leave or block at any time, without permission. Access ends right away. A new relationship always starts fresh — nothing carries over.</p>
      <div class="row wrap"><button class="btn danger sm" data-act="leave">Leave this space</button><button class="btn danger sm" data-act="block">Block & leave</button></div></section>
    <section class="card"><h3>What's real in this build</h3><p class="small"><span class="badge live">Works</span> Everything you post, edit, delete and plan saves on this device. Pairing, status confirmation and privacy rules are tested on the backend.</p>
      <p class="small"><span class="badge mock">Mock</span> Two demo accounts on one device, photo/video placeholders, no end-to-end encryption yet, no real money, no calls.</p>
      <button class="btn sm ghost" data-act="reset-demo">Reset demo data</button></section>
    ${credit()}
  </main>`;
}

export function renderNotifications() {
  const s = store.state; const list = s.notifications.filter((n) => n.to === s.viewer);
  setTimeout(() => { if (list.some((n) => !n.read)) { list.forEach((n) => { n.read = true; }); save(); } }, 400);
  return `${pageHead('Notifications', 'diary')}<main class="page">${list.map((n) => `<div class="card row"><span class="ic">${icon('heart', 18)}</span><div style="flex:1">${esc(s.settings[s.viewer].notifyGeneric ? n.text : n.text)}<div class="tiny muted">${esc(fmtDay(n.ts))} ${esc(fmtTime(n.ts))}</div></div>${n.read ? '' : '<span class="badge">New</span>'}</div>`).join('') || '<div class="card empty"><div class="big">🔔</div><p class="muted">All quiet. Nothing new.</p></div>'}</main>`;
}

export function errorState(msg) { return `<main class="page"><div class="card empty"><div class="big">⚠️</div><h3>Something went wrong</h3><p class="muted">${esc(msg)} Your entries are safe.</p><button class="btn primary" onclick="location.reload()">Try again</button></div></main>`; }

export function renderStates() {
  return `${pageHead('System screens', 'more')}<main class="page state-gallery">
    <p class="muted small">Previews of the screens people see when something isn't normal.</p>
    <div class="card empty"><span class="badge">Empty</span><div class="big">💌</div><h3>Your diary is waiting</h3><p class="muted">Post a moment, a song or a Signal.</p></div>
    <div class="card empty"><span class="badge">Loading</span><div class="spinner" style="margin-top:12px"></div><p class="muted">Opening Our Diary…</p></div>
    <div class="card"><span class="badge">Offline</span><div class="offline-bar" style="border-radius:10px;margin-top:8px">You're offline. Changes stay on this device and nothing is lost.</div></div>
    <div class="card empty"><span class="badge">Error</span><div class="big">⚠️</div><h3>Something went wrong</h3><p class="muted">Your entries are safe. Try again.</p></div>
    <div class="card empty"><span class="badge">Permission denied</span><div class="big">🎙️</div><h3>Microphone is off</h3><p class="muted">Allow the microphone in your browser or phone settings to record voice notes. You can still post text.</p></div>
    <div class="card empty"><span class="badge">Unpaired</span><div class="big">🔗</div><h3>Just you for now</h3><p class="muted">Invite your person with a private one-time link.</p></div>
  </main>`;
}

export function renderUnpaired() {
  const s = store.state;
  return `<main class="page" style="padding-top:8vh;text-align:center">
    <div class="wordmark" style="font-size:40px">Heart <span class="to">to</span> Heart</div><div class="tagline">A Love to Remember</div>
    <p style="margin:26px 0 6px;font-family:var(--serif);font-size:20px">A place that's just for the two of you.</p>
    <p class="muted">Each person has their own account. You connect only when you both say yes.</p>
    <section class="card" style="text-align:left"><h3>Invite your person</h3>
      ${s.invite ? `<p class="small">Share this one-time link privately. It expires in 24 hours and works once.</p><input type="text" readonly value="heart-to-heart.app/join#${esc(s.invite)}" aria-label="Invite link"><p class="tiny muted">Demo link. Real invites are created by the backend (see README).</p>` : '<button class="btn primary block" data-act="make-invite">Create an invite link</button>'}
    </section>
    <section class="card" style="text-align:left"><h3>Have a code?</h3><form data-form="accept-invite" class="row"><input type="text" name="code" placeholder="Paste invite code" required><button class="btn">Join</button></form>
      <p class="tiny muted">Demo: any code reconnects you with a fresh, empty space for the fictional partner.</p></section>
    <button class="btn ghost" data-act="reset-demo">Or reset to the sample couple</button>
    <p class="footer-credit">Heart to Heart · A SiteStyles App Experience</p></main>`;
}

registerActions({
  'set-mood': (el) => update((s) => { s.users[s.viewer].mood = el.dataset.m; }),
  'toggle-field': (el) => update((s) => { s.users[s.viewer][el.dataset.f] = el.checked; }),
  'toggle-setting': (el) => update((s) => { s.settings[s.viewer][el.dataset.f] = el.checked; }),
  theme: (el) => update((s) => { s.pair.theme = el.dataset.t; }),
  bg: (el) => update((s) => { s.pair.bg = el.dataset.b; }),
  'rename-partner': () => openSheet(`<h2>What do you call ${esc(partner().name)}?</h2><form data-form="identity" class="stack"><div class="chips" style="flex-wrap:wrap">${LABELS.map((l) => `<button type="button" class="chip" data-act="pick-label" data-l="${l}">${l}</button>`).join('')}</div><input type="text" name="partnerLabel" value="${esc(me().partnerLabel)}" maxlength="30" data-autofocus><button class="btn primary block">Save</button></form>`),
  'pick-label': (el) => { document.querySelector('#sheet input[name=partnerLabel]').value = el.dataset.l; },
  'propose-status': () => {
    const s = store.state;
    openSheet(`<h2>Propose a status</h2><form data-form="status" class="stack"><select name="status">${STATUSES.map((x) => `<option ${s.pair.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      <label class="field"><span>Anniversary (optional)</span><input type="date" name="anniversary" value="${esc(s.pair.anniversary || '')}"></label>
      <p class="tiny muted">${esc(me().partnerLabel)} has to confirm before anything changes.</p><button class="btn primary block">Send for confirmation</button></form>`);
  },
  'status-confirm': () => { update((s) => { const p = s.pair.proposal; s.pair.status = p.status; s.pair.anniversary = p.anniversary; notify(p.by, 'Your status change was confirmed'); s.pair.proposal = null; }); toast('Confirmed together'); },
  'status-decline': () => { update((s) => { s.pair.proposal = null; }); toast('Kept things as they are'); },
  'status-withdraw': () => { update((s) => { s.pair.proposal = null; }); },
  'dream-together': (el) => { const g = me().goals[Number(el.dataset.i)]; update((s) => { s.goals.push({ id: uid('g'), title: g, by: s.viewer, shared: true, accepted: [s.viewer], done: false }); notify(partner().id, `${me().name} wants to dream together`); }); toast(`Suggested to ${me().partnerLabel}. It becomes shared when they accept.`); },
  export: () => {
    const s = store.state; const v = s.viewer;
    const data = { exportedAt: new Date().toISOString(), note: 'Your personal data from the Heart to Heart demo.', me: s.users[v], myPosts: s.posts.filter((p) => p.author === v), myMessages: s.messages.filter((m) => m.author === v), myDraft: s.drafts[v] || null, myBoard: s.boards[v] };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = 'heart-to-heart-my-data.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  leave: () => confirmSheet('Leave this space?', 'Access ends for both of you right away and notifications stop. You can always start fresh with a new invite.', 'Leave', () => { update((s) => { s.paired = false; s.invite = null; }); toast('You left the space'); }, true),
  block: () => confirmSheet('Block and leave?', 'You will leave this space and this person cannot invite you again.', 'Block & leave', () => { update((s) => { s.paired = false; s.invite = null; s.blocked = true; }); }, true),
  'make-invite': () => { const b = new Uint8Array(24); crypto.getRandomValues(b); update((s) => { s.invite = btoa(String.fromCharCode(...b)).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c])); }); },
});

registerForms({
  'profile-q': (f, v) => { update((s) => { s.users[s.viewer].profile[f.dataset.k] = { answer: v.answer.trim(), shared: v.shared === 'on' }; }); toast('Saved'); },
  selfcare: (f, v) => update((s) => s.users[s.viewer].selfCare.push(v.t.trim())),
  mygoal: (f, v) => update((s) => s.users[s.viewer].goals.push(v.t.trim())),
  journal: (f, v) => { update((s) => s.users[s.viewer].journal.push({ text: v.t.trim(), ts: Date.now() })); toast('Saved privately'); },
  identity: (f, v) => { update((s) => { const u = s.users[s.viewer]; if (v.partnerLabel?.trim()) u.partnerLabel = v.partnerLabel.trim(); if (v.signature !== undefined) u.signature = v.signature.trim(); }); closeSheet(); toast('Saved'); },
  status: (f, v) => { update((s) => { s.pair.proposal = { status: v.status, anniversary: v.anniversary || null, by: s.viewer }; notify(partner().id, 'Your person proposed a status change'); }); closeSheet(); toast(`Sent. Waiting for ${me().partnerLabel} to confirm.`); },
  quiet: (f, v) => { update((s) => { s.settings[s.viewer].quietStart = v.a; s.settings[s.viewer].quietEnd = v.b; }); toast('Quiet hours saved'); },
  'accept-invite': () => { const fresh = seed(); update((s) => { Object.assign(s, { ...fresh, posts: [], messages: [], memories: [], pinnedNote: null, events: [], expenses: [], pots: [], requests: [], finds: [], openWhen: [], projects: [], goals: [], wishlist: [], songs: [], boards: { a: { items: [] }, b: { items: [] }, us: { items: [] } }, pair: { ...fresh.pair, status: null, anniversary: null } }); }); go('diary'); toast('Connected. A brand-new space, just for you two.'); },
});

document.addEventListener('change', async (e) => {
  const up = e.target.closest('input[data-upload]');
  if (!up || !up.files[0]) return;
  try {
    const url = await fileToDataUrl(up.files[0], up.dataset.upload === 'bg' ? 1400 : 400);
    update((s) => { if (up.dataset.upload === 'avatar') s.users[s.viewer].photo = url; else { s.pair.customBg = url; s.pair.bg = 'custom'; } });
  } catch (err) { toast(err.message); }
});
