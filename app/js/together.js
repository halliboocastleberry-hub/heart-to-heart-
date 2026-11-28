// Together directory, Our Story, Our World, Grow Together, Games, Our Finds, Music, Open When.
import { esc, icon, uid, fmtDate, isoDate, safeUrl, hostOf, musicProvider, fileToDataUrl, registerActions, registerForms } from './util.js';
import { store, me, partner, update, isMine, nameFor, notify, PROFILE_QUESTIONS } from './store.js';
import { pageHead, openSheet, closeSheet, toast, credit, go } from './app.js';

const tile = (to, ic, t, sub) => `<a class="list-link" href="#/${to}"><span class="ic">${icon(ic, 20)}</span><span class="t">${esc(t)}<small>${esc(sub)}</small></span></a>`;

export function renderDirectory() {
  return `${pageHead('Together')}
  <main class="page">
    <p class="muted">Every tool for building your life together. Use what helps, skip what doesn't.</p>
    <section class="card"><h3>Talk & feel</h3>${tile('chat', 'chat', 'Chat', 'Your one private conversation')}${tile('signals', 'signal', 'Signals', 'Lost in Translation, I\'m Still Here, and more')}${tile('openwhen', 'envelope', 'Open When', 'Letters for the moments that need them')}</section>
    <section class="card"><h3>Plan</h3>${tile('schedule', 'calendar', 'Schedule Up', 'Shared calendar · photos become memories')}${tile('togo', 'pin', 'Schedule to Go', 'Know before you go')}${tile('money', 'coins', 'Our Money', 'Expenses, Money Pot, Send Some Love')}</section>
    <section class="card"><h3>Build</h3>${tile('future', 'target', 'Our Future', 'Goals, trips, home, family plans')}${tile('vision/us', 'sparkle', 'Dream Together', 'Vision boards with cut-out photos')}${tile('workflow', 'branch', 'Workflow', 'Full-screen projects with branches')}</section>
    <section class="card"><h3>Remember</h3>${tile('story', 'image', 'Our Story', 'Memory Bank, albums, On This Day')}${tile('music', 'music', 'Our Soundtrack', 'Our Song, dedications, playlists')}${tile('finds', 'link', 'Our Finds', 'Things you saved for each other')}</section>
    <section class="card"><h3>Play & grow</h3>${tile('world', 'globe', 'Our World', 'Date nights, albums, prayer, shared tools')}${tile('games', 'game', 'Games', 'Original games for two')}${tile('grow', 'book', 'Grow Together', 'Conversation starters & exercises')}</section>
    <p class="footer-credit">Schedule Up, Schedule to Go and Workflow are SiteStyles tools · Powered by SiteStyles</p>
  </main>`;
}

// ---------- Our Story ----------
let album = 'All';
export function renderStory() {
  const s = store.state;
  const eventMemories = s.events.filter((e) => e.photo && e.inStory).map((e) => ({ id: e.id, title: e.title, date: e.date, album: e.kind === 'trip' ? 'Trips' : 'Dates', photo: e.photo, fromEvent: true }));
  const all = [...s.memories, ...eventMemories].sort((a, b) => (a.date < b.date ? 1 : -1));
  const shown = album === 'All' ? all : all.filter((m) => m.album === album);
  const today = isoDate().slice(5);
  const onThisDay = all.filter((m) => m.date?.slice(5) === today && m.date !== isoDate());
  return `${pageHead('Our Story', 'together', `<button class="icon-btn" data-act="add-memory" aria-label="Add memory">${icon('plus')}</button>`)}
  <main class="page">
    <p class="muted">Your Memory Bank. Firsts, dates, trips, wins and the little things.</p>
    ${onThisDay.length ? `<section class="card" style="border-color:var(--champagne)"><h3>On This Day</h3>${onThisDay.map((m) => `<p>${esc(m.title)} · ${esc(fmtDate(m.date))}</p>`).join('')}</section>` : ''}
    <div class="chips">${['All', ...s.albums].map((a) => `<button class="chip ${album === a ? 'on' : ''}" data-act="album" data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div>
    ${shown.length ? `<div class="memory-grid">${shown.map((m) => `<button class="m ${m.ph || ''}" style="${m.photo ? `background-image:url(${m.photo})` : ''}" data-act="view-memory" data-id="${m.id}">${esc(m.title)}</button>`).join('')}</div>` : '<div class="card empty"><div class="big">📸</div><p class="muted">No memories here yet. Save a diary entry, or add a photo to a past date on Schedule Up.</p></div>'}
    <section class="card"><h3>Our Year Together</h3><p class="muted small"><span class="badge mock">Planned</span> Monthly and anniversary reels you preview before saving, made privately on your device. Only licensed music.</p></section>
    ${credit()}
  </main>`;
}

// ---------- Our World ----------
const DATE_IDEAS = ['Cook a new recipe together', 'Sunset walk, no phones', 'Virtual movie night (press play together)', 'Recreate your first date', 'Picnic in the living room', 'Take a class together', 'Write each other a letter and read it aloud', 'Plan a dream trip for an hour'];
export function renderWorld() {
  const s = store.state;
  return `${pageHead('Our World', 'together')}
  <main class="page">
    <section class="card"><h3>Date night ideas</h3><div class="stack">${DATE_IDEAS.map((d) => `<div class="row spread"><span>${esc(d)}</span><button class="btn sm" data-act="idea-to-date" data-t="${esc(d)}">It's a Date</button></div>`).join('')}</div></section>
    <section class="card"><h3>Bucket list</h3>${(s.bucket || []).map((b, i) => `<div class="task ${b.done ? 'done' : ''}"><input type="checkbox" data-act="bucket-done" data-i="${i}" ${b.done ? 'checked' : ''} aria-label="Done"><span>${esc(b.t)}</span></div>`).join('') || '<p class="muted small">Add the things you want to do together.</p>'}
      <form data-form="bucket" class="row" style="margin-top:8px"><input type="text" name="t" required maxlength="100" placeholder="Someday we'll…"><button class="btn sm">Add</button></form></section>
    <section class="card"><h3>Shared tools</h3>${tile('story', 'image', 'Our Albums', 'Photos and memories')}${tile('music', 'music', 'Playlists', 'Made for You · Our Soundtrack')}${tile('games', 'game', 'Games', 'Play together')}</section>
    <section class="card"><h3>${icon('pray', 18)} Pray Together <span class="badge">Optional</span></h3><p class="muted small">Leave a prayer or encouraging word for each other.</p>
      ${(s.prayers || []).map((p) => `<div class="q"><b class="small">${esc(nameFor(p.by))}</b><div>${esc(p.t)}</div></div>`).join('')}
      <form data-form="prayer" class="row" style="margin-top:8px"><input type="text" name="t" required maxlength="300" placeholder="A prayer or devotional thought"><button class="btn sm">Share</button></form></section>
    ${credit()}
  </main>`;
}

// ---------- Grow Together ----------
const STARTERS = ['What made you feel loved this week?', 'What is a dream you have never told anyone?', 'What does a perfect Sunday look like to you?', 'When do you feel most understood by me?', 'What is one thing I do that makes your day easier?', 'What did love look like in the home you grew up in?', 'What is something you want us to get better at together?', 'What song reminds you of us and why?', 'How do you like to be comforted when you are upset?', 'What are you most proud of this year?'];
let starterIdx = 0;
export function renderGrow() {
  const s = store.state; const q = STARTERS[starterIdx % STARTERS.length];
  const answers = s.starterAnswers.filter((a) => a.q === q);
  return `${pageHead('Grow Together', 'together')}
  <main class="page">
    <p class="muted small">Gentle prompts and exercises. Not therapy or clinical advice, and no app can promise a relationship outcome.</p>
    <section class="card"><h3>Conversation Starters</h3><div class="card card-flip">${esc(q)}</div>
      ${answers.map((a) => `<div class="q"><b class="small">${esc(nameFor(a.by))}</b><div>${esc(a.t)}</div></div>`).join('')}
      <form data-form="starter" class="stack"><textarea name="t" maxlength="1000" placeholder="Your answer (shared with ${esc(me().partnerLabel)})" required></textarea><div class="row"><button class="btn primary">Share answer</button><button type="button" class="btn" data-act="next-starter">Next question</button></div></form></section>
    <section class="card"><h3>Exercises</h3>
      <details class="q"><summary><b>Appreciation round (5 min)</b></summary><p class="small">Take turns naming three specific things you appreciated this week. The listener only says "thank you".</p></details>
      <details class="q"><summary><b>Repair after an argument</b></summary><p class="small">1. Take a break if you need it — send "I Need a Moment". 2. Come back and say what you felt using "I felt…" not "You always…". 3. Listen and reflect back what you heard. 4. Ask "What would help?" A "Lost in Translation" Signal is a gentle way to start.</p></details>
      <details class="q"><summary><b>Love languages check-in</b></summary><p class="small">Each share one thing that would fill your cup this week. Add it to your profile answers if you like.</p></details></section>
    <section class="card"><h3>Love Out Loud</h3><p class="muted small">Post a compliment or celebrate a win in Our Diary.</p><form data-form="love-out-loud" class="row"><input type="text" name="t" maxlength="300" required placeholder="I'm proud of you for…"><button class="btn sm primary">Post</button></form></section>
    ${credit()}
  </main>`;
}

// ---------- Games (original) ----------
const THIS_OR_THAT = [['Beach', 'Mountains'], ['Morning person', 'Night owl'], ['Rice', 'Mashed potatoes'], ['Movie night in', 'Night out'], ['Texting', 'Calling'], ['Sweet', 'Salty'], ['Plan everything', 'Go with the flow']];
let totIdx = 0; let quizIdx = 0; let quizReveal = false;
export function renderGames() {
  const s = store.state; const pair = THIS_OR_THAT[totIdx % THIS_OR_THAT.length]; const key = pair.join('|');
  const picks = (s.tot || {})[key] || {};
  const p = partner();
  const known = PROFILE_QUESTIONS.filter(([k]) => p.profile[k]?.shared && p.profile[k]?.answer);
  const qz = known[quizIdx % (known.length || 1)];
  return `${pageHead('Games', 'together')}
  <main class="page">
    <p class="muted small">Original games made for two. More multiplayer games arrive in Phase 3.</p>
    <section class="card"><h3>This or That</h3><p class="muted small">Both pick, then see if you match.</p>
      <div class="grid2">${pair.map((o) => `<button class="preset ${picks[s.viewer] === o ? 'on' : ''}" data-act="tot" data-k="${esc(key)}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
      ${picks.a && picks.b ? `<p style="margin-top:10px">${picks.a === picks.b ? '💞 You matched!' : '🤝 Different picks — talk about it!'}</p>` : `<p class="tiny muted" style="margin-top:8px">${picks[s.viewer] ? `Waiting on ${esc(me().partnerLabel)}.` : ''}</p>`}
      <button class="btn sm" data-act="tot-next">Next</button></section>
    <section class="card"><h3>How well do you know ${esc(p.name)}?</h3>
      ${qz ? `<p>${esc(qz[1])}?</p>${quizReveal ? `<p class="card">${esc(p.profile[qz[0]].answer)}</p>` : ''}<div class="row"><button class="btn sm primary" data-act="quiz-reveal">${quizReveal ? 'Hide' : 'Reveal answer'}</button><button class="btn sm" data-act="quiz-next">Next</button></div>` : `<p class="muted small">This game uses what ${esc(p.name)} shares in their profile. Nothing shared yet.</p>`}</section>
    <section class="card"><h3>Truth Cards</h3><div class="card card-flip" id="truth">${esc(STARTERS[(Date.now() / 60000 | 0) % STARTERS.length])}</div><button class="btn sm" data-act="go" data-to="grow">More questions</button></section>
    ${credit()}
  </main>`;
}

// ---------- Our Finds ----------
export function renderFinds() {
  const s = store.state;
  return `${pageHead('Our Finds', 'together', `<button class="icon-btn" data-act="add-find" aria-label="Add a find">${icon('plus')}</button>`)}
  <main class="page"><p class="muted small">Restaurants, songs, products, videos and articles you saved for each other. Links open outside the app; we don't scrape or track them.</p>
    ${s.finds.slice().reverse().map((f) => { const url = safeUrl(f.url); return `<div class="card"><div class="row spread"><span class="badge">${esc(f.kind)}</span><span class="tiny muted">from ${esc(nameFor(f.by))}</span></div>
      <h3 style="margin-top:8px">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(f.title || hostOf(url))}</a>` : esc(f.title)}</h3>${f.action ? `<p class="small">Marked: <b>${esc(f.action)}</b></p>` : ''}
      <div class="row wrap">${["Let's Go", "It's a Date", 'Wish List', 'Dream Together', 'Save for Later'].map((a) => `<button class="btn sm ${f.action === a ? 'gold' : ''}" data-act="find-action" data-id="${f.id}" data-a="${esc(a)}">${esc(a)}</button>`).join('')}</div></div>`; }).join('') || '<div class="card empty"><p class="muted">Nothing saved yet. Tap + to save a link.</p></div>'}
    <p class="tiny muted">Coming with the native app: share straight from any app's share sheet into Heart to Heart.</p>${credit()}</main>`;
}

// ---------- Music ----------
export function renderMusic() {
  const s = store.state; const ours = s.songs.find((x) => x.ourSong);
  return `${pageHead('Our Soundtrack', 'together', `<button class="icon-btn" data-act="add-song" aria-label="Add a song">${icon('plus')}</button>`)}
  <main class="page">
    <section class="card" style="text-align:center"><div class="song-art" style="margin:0 auto;width:72px;height:72px">${icon('music', 34)}</div><h2 style="margin:10px 0 2px">Our Song</h2><p class="muted">${ours ? esc(ours.title) + (ours.artist ? ' · ' + esc(ours.artist) : '') : 'Not chosen yet'}</p>${ours?.url ? `<a class="btn sm" href="${esc(safeUrl(ours.url))}" target="_blank" rel="noopener noreferrer">Open in ${esc(musicProvider(ours.url))}</a>` : ''}</section>
    <section class="card"><h3>My Vibe Today</h3><form data-form="vibe" class="row"><input type="text" name="t" value="${esc(me().vibe || '')}" maxlength="80" placeholder="Song or mood I'm feeling"><button class="btn sm">Set</button></form>${partner().vibe ? `<p class="small" style="margin-top:8px">${esc(me().partnerLabel)}'s vibe: <b>${esc(partner().vibe)}</b></p>` : ''}</section>
    <section class="card"><h3>Made for You</h3>${s.songs.map((x) => { const url = safeUrl(x.url); return `<div class="q row spread"><div><b>${esc(x.title)}</b><div class="tiny muted">${esc(x.artist || '')} · added by ${esc(nameFor(x.by))}${x.note ? ' · ' + esc(x.note) : ''}</div></div><div class="row">${url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Play</a>` : ''}<button class="btn sm" data-act="dedicate" data-id="${x.id}">Dedicate</button>${x.ourSong ? '' : `<button class="btn sm ghost" data-act="our-song" data-id="${x.id}">Our Song</button>`}</div></div>`; }).join('')}</section>
    <p class="tiny muted">Songs are links to Spotify, Apple Music or YouTube. We never download or host music. Deeper players need provider approval (Phase 3).</p>${credit()}</main>`;
}

// ---------- Open When ----------
export function renderOpenWhen() {
  const s = store.state;
  return `${pageHead('Open When', 'together')}
  <main class="page"><p class="muted small">Letters for the moments that need them. The sender picks the moment; the reader decides when.</p>
    ${s.openWhen.map((o) => { const forMe = o.to === s.viewer; return `<div class="card"><div class="row spread"><h3 style="margin:0">💌 ${esc(o.when)}</h3><span class="tiny muted">${forMe ? 'for you' : 'you wrote this'}</span></div>
      ${forMe && !o.opened ? `<button class="btn primary sm" style="margin-top:8px" data-act="open-letter" data-id="${o.id}">Open it</button>` : `<p style="font-family:var(--serif);font-size:17px">${esc(o.text)}</p>`}</div>`; }).join('')}
    <section class="card"><h3>Write one</h3><form data-form="openwhen" class="stack"><input type="text" name="when" required maxlength="80" placeholder="Open when you can't sleep"><textarea name="text" required maxlength="3000" placeholder="Your letter…"></textarea><button class="btn primary">Seal it</button></form></section>${credit()}</main>`;
}

registerActions({
  album: (el) => { album = el.dataset.a; update(() => {}); },
  'add-memory': () => openSheet(`<h2>Add a memory</h2><form data-form="memory" class="stack"><input type="text" name="title" required maxlength="80" placeholder="Our first trip"><input type="date" name="date" value="${isoDate()}" required>
    <select name="album">${store.state.albums.map((a) => `<option>${esc(a)}</option>`).join('')}</select><label class="field"><span>Photo (optional, stays on this device)</span><input type="file" name="file" accept="image/*"></label><textarea name="note" maxlength="500" placeholder="A little note"></textarea><button class="btn primary block">Save memory</button></form>`),
  'view-memory': (el) => {
    const s = store.state; const m = s.memories.find((x) => x.id === el.dataset.id) || s.events.find((x) => x.id === el.dataset.id);
    openSheet(`<h2>${esc(m.title)}</h2>${m.photo ? `<img src="${m.photo}" alt="${esc(m.title)}" style="border-radius:16px">` : `<div class="placeholder-art ${esc(m.ph || 'ph-trip')}" style="border-radius:16px"><span class="lbl">Placeholder</span></div>`}<p class="muted">${esc(fmtDate(m.date))}${m.album ? ' · ' + esc(m.album) : ''}</p>${m.note ? `<p>${esc(m.note)}</p>` : ''}
      ${s.memories.includes(m) ? `<button class="btn sm" data-act="reshare-memory" data-id="${m.id}">Reshare to Our Diary</button> <button class="btn sm danger" data-act="del-memory" data-id="${m.id}">Remove</button>` : '<p class="tiny muted">From Schedule Up — one memory, not a copy.</p>'}`);
  },
  'reshare-memory': (el) => { const m = store.state.memories.find((x) => x.id === el.dataset.id); update((s) => s.posts.push({ id: uid('pst'), author: s.viewer, type: 'photo', text: `Remember this? ${m.title}`, createdAt: Date.now(), reactions: {}, comments: [], media: m.photo ? { dataUrl: m.photo, alt: m.title } : { ph: m.ph || 'ph-trip', label: m.title } })); closeSheet(); toast('Reshared to Our Diary'); },
  'del-memory': (el) => { update((s) => { s.memories = s.memories.filter((m) => m.id !== el.dataset.id); }); closeSheet(); },
  'idea-to-date': (el) => openSheet(`<h2>It's a Date</h2><form data-form="date-plan" class="stack"><input type="text" name="title" value="${esc(el.dataset.t)}" required maxlength="80"><input type="date" name="date" value="${isoDate()}" required><input type="time" name="time" value="19:00"><button class="btn primary block">Invite ${esc(me().partnerLabel)}</button></form>`),
  'bucket-done': (el) => update((s) => { s.bucket[Number(el.dataset.i)].done = el.checked; }),
  'next-starter': () => { starterIdx++; update(() => {}); },
  tot: (el) => update((s) => { s.tot ||= {}; (s.tot[el.dataset.k] ||= {})[s.viewer] = el.dataset.o; }),
  'tot-next': () => { totIdx++; update(() => {}); },
  'quiz-reveal': () => { quizReveal = !quizReveal; update(() => {}); },
  'quiz-next': () => { quizIdx++; quizReveal = false; update(() => {}); },
  'add-find': () => openSheet(`<h2>Save a find</h2><form data-form="find" class="stack"><input type="url" name="url" required placeholder="https://"><input type="text" name="title" maxlength="120" placeholder="What is it?"><select name="kind"><option>Restaurant</option><option>Song</option><option>Product</option><option>Video</option><option>Article</option><option>Place</option><option>Other</option></select>
    <label class="field"><span>Send to</span><select name="dest"><option value="finds">Saved Finds</option><option value="diary">Our Diary</option><option value="chat">Chat</option></select></label><button class="btn primary block">Save</button></form>`),
  'find-action': (el) => {
    const s = store.state; const f = s.finds.find((x) => x.id === el.dataset.id); const a = el.dataset.a;
    update((st) => { const ff = st.finds.find((x) => x.id === f.id); ff.action = a;
      if (a === 'Wish List') st.wishlist.push({ id: uid('w'), owner: st.viewer, title: f.title, link: f.url });
      if (a === 'Dream Together') st.goals.push({ id: uid('g'), title: f.title, by: st.viewer, shared: true, accepted: [st.viewer], done: false });
      if (a === "It's a Date" || a === "Let's Go") st.events.push({ id: uid('ev'), title: f.title, date: isoDate(new Date(Date.now() + 7 * 86400000)), time: '19:00', place: '', kind: 'date', notes: 'From Our Finds — confirm the date together.', link: f.url, confirmation: '', photo: null });
    });
    toast(a === "It's a Date" || a === "Let's Go" ? 'Added to Schedule Up as a plan — confirm the details there' : `Marked ${a}`);
  },
  'add-song': () => openSheet(`<h2>Add a song</h2><form data-form="song" class="stack"><input type="text" name="title" required maxlength="120" placeholder="Song title"><input type="text" name="artist" maxlength="120" placeholder="Artist"><input type="url" name="url" placeholder="Spotify, Apple Music or YouTube link"><input type="text" name="note" maxlength="140" placeholder="Why this one?"><button class="btn primary block">Add</button></form>`),
  dedicate: (el) => { const x = store.state.songs.find((y) => y.id === el.dataset.id); update((s) => s.posts.push({ id: uid('pst'), author: s.viewer, type: 'song', text: `This one's for you${x.note ? ' — ' + x.note : '.'}`, createdAt: Date.now(), reactions: {}, comments: [], song: { title: x.title, artist: x.artist, url: x.url } })); toast('Dedicated in Our Diary'); },
  'our-song': (el) => update((s) => s.songs.forEach((x) => { x.ourSong = x.id === el.dataset.id; })),
  'open-letter': (el) => update((s) => { s.openWhen.find((o) => o.id === el.dataset.id).opened = true; }),
});

registerForms({
  memory: async (f, v) => {
    const file = f.querySelector('input[type=file]').files[0]; let photo = null;
    if (file) { try { photo = await fileToDataUrl(file, 1080); } catch (e) { toast(e.message); return; } }
    update((s) => s.memories.push({ id: uid('mem'), title: v.title, date: v.date, album: v.album, note: v.note, photo, ph: photo ? null : 'ph-trip' })); closeSheet(); toast('Saved to Our Story');
  },
  'date-plan': (f, v) => { update((s) => { s.events.push({ id: uid('ev'), title: v.title, date: v.date, time: v.time, place: '', kind: 'date', notes: '', link: '', confirmation: '', photo: null, invite: { by: s.viewer, accepted: false } }); notify(partner().id, 'You have a date invitation'); }); closeSheet(); toast('Invitation sent. It lands on Schedule Up.'); },
  bucket: (f, v) => update((s) => { (s.bucket ||= []).push({ t: v.t.trim(), done: false }); }),
  prayer: (f, v) => update((s) => { (s.prayers ||= []).push({ by: s.viewer, t: v.t.trim(), ts: Date.now() }); }),
  starter: (f, v) => { update((s) => s.starterAnswers.push({ q: STARTERS[starterIdx % STARTERS.length], by: s.viewer, t: v.t.trim() })); toast('Shared'); },
  'love-out-loud': (f, v) => { update((s) => s.posts.push({ id: uid('pst'), author: s.viewer, type: 'note', text: v.t.trim(), createdAt: Date.now(), reactions: {}, comments: [] })); toast('Posted in Our Diary'); },
  find: (f, v) => {
    const url = safeUrl(v.url); if (!url) { toast('Please paste a full link'); return; }
    update((s) => {
      if (v.dest === 'diary') s.posts.push({ id: uid('pst'), author: s.viewer, type: 'link', text: v.title || '', createdAt: Date.now(), reactions: {}, comments: [], link: { url, title: v.title || hostOf(url) } });
      else if (v.dest === 'chat') s.messages.push({ id: uid('m'), author: s.viewer, text: v.title || '', link: url, ts: Date.now() });
      else s.finds.push({ id: uid('f'), by: s.viewer, url, title: v.title || hostOf(url), kind: v.kind, action: '', ts: Date.now() });
    }); closeSheet(); toast('Saved');
  },
  song: (f, v) => { update((s) => s.songs.push({ id: uid('s'), title: v.title, artist: v.artist, url: safeUrl(v.url), note: v.note, by: s.viewer })); closeSheet(); },
  vibe: (f, v) => update((s) => { s.users[s.viewer].vibe = v.t.trim(); }),
  openwhen: (f, v) => { update((s) => { s.openWhen.push({ id: uid('ow'), from: s.viewer, to: partner().id, when: v.when.trim(), text: v.text.trim(), opened: false }); notify(partner().id, 'A sealed letter is waiting for you'); }); toast('Sealed'); },
});
