// Our Diary — the private two-person feed (home).
import { esc, icon, uid, fmtTime, fmtDay, avatarHtml, REACTIONS, MOODS, safeUrl, hostOf, musicProvider, fileToDataUrl, registerActions, registerForms } from './util.js';
import { store, me, partner, update, isMine, nameFor, userById, notify } from './store.js';
import { usHeader, openSheet, closeSheet, toast, confirmSheet, credit, go } from './app.js';
import { SIGNAL_BACKS } from './signals.js';

export const SHORTCUTS = [
  ['signals', 'Signals', 'signal'], ['schedule', 'Schedule Up', 'calendar'], ['togo', 'Schedule to Go', 'pin'], ['story', 'Our Story', 'image'],
  ['future', 'Our Future', 'target'], ['money', 'Our Money', 'coins'], ['world', 'Our World', 'globe'], ['vision/us', 'Dream Together', 'sparkle'],
  ['workflow', 'Workflow', 'branch'], ['music', 'Our Soundtrack', 'music'], ['finds', 'Our Finds', 'link'], ['openwhen', 'Open When', 'envelope'],
  ['games', 'Games', 'game'], ['grow', 'Grow Together', 'book'], ['me', 'Me', 'user'], ['partner', 'My Partner', 'heart'],
];
const CREATE = [['photo', 'Photo', 'camera'], ['video', 'Video', 'video'], ['voice', 'Voice', 'mic'], ['song', 'Song', 'music'], ['signal', 'Signal', 'signal'],
  ['note', 'Love Note', 'heart'], ['text', 'Text', 'text'], ['link', 'Link', 'link'], ['poll', 'Poll', 'poll'], ['draft', 'Drafts', 'note']];
const FILTERS = [['all', 'All'], ['moments', 'Moments'], ['signal', 'Signals'], ['song', 'Songs'], ['note', 'Love Notes'], ['voice', 'Voice']];
let filter = 'all';

export function render() {
  const s = store.state;
  const posts = s.posts.filter((p) => !(p.type === 'signal' && p.signal?.delivery === 'private'))
    .filter((p) => filter === 'all' || (filter === 'moments' ? ['photo', 'video', 'text', 'poll', 'link'].includes(p.type) : p.type === filter))
    .sort((a, b) => a.createdAt - b.createdAt);
  // Newest day on top (like a feed); inside each day entries read in time order (like a diary).
  const days = [];
  posts.forEach((p) => { const k = new Date(p.createdAt).toDateString(); let d = days.find((x) => x.k === k); if (!d) days.push(d = { k, ts: p.createdAt, items: [] }); d.items.push(p); });
  const feed = days.sort((a, b) => b.ts - a.ts).map((d) => `<div class="day-sep">${esc(fmtDay(d.ts))}</div>${d.items.map(postHtml).join('')}`).join('');
  return `${usHeader()}
  <nav class="shortcuts" aria-label="Shortcuts">${SHORTCUTS.map(([r, l, ic], i) => `<a class="bubble ${i % 4 === 3 ? 'gold' : ''}" href="#/${r}"><span class="sq">${icon(ic, 30)}</span>${esc(l)}</a>`).join('')}</nav>
  <main class="page">
    <section class="card" aria-label="Create">
      <div class="composer">${avatarHtml(me(), 'sm')}<button class="fake-input" data-act="compose" data-type="text">Share a moment with ${esc(me().partnerLabel)}…</button></div>
      <div class="create-row">${CREATE.map(([t, l, ic]) => `<button data-act="compose" data-type="${t}" aria-label="${l}">${icon(ic, 20)}<span>${l}</span></button>`).join('')}</div>
    </section>
    <div class="chips" role="tablist" aria-label="Filter diary">${FILTERS.map(([k, l]) => `<button class="chip ${filter === k ? 'on' : ''}" role="tab" aria-selected="${filter === k}" data-act="diary-filter" data-f="${k}">${l}</button>`).join('')}</div>
    ${feed || `<div class="card empty"><div class="big">💌</div><h3>Your diary is waiting</h3><p class="muted">Nothing here yet${filter !== 'all' ? ' for this filter' : ''}. Post a moment, a song, or a Signal. Only the two of you will ever see it.</p><button class="btn primary" data-act="compose" data-type="text">Write the first entry</button></div>`}
    ${posts.length ? '<p class="muted small" style="text-align:center;margin:20px 0">You\'re all caught up. No ads, no strangers — just the two of you.</p>' : ''}
    ${credit()}
  </main>
  <button class="fab" data-act="compose" data-type="text" aria-label="New diary entry">${icon('plus', 28)}</button>`;
}

export function postHtml(p) {
  const author = userById(p.author);
  const mine = isMine(p.author);
  const reactions = Object.entries(p.reactions || {});
  const myReact = p.reactions?.[store.state.viewer];
  return `<article class="card post" id="${p.id}">
    <div class="post-head">${avatarHtml(author, 'sm')}
      <div class="who"><b>${esc(mine ? author.name : nameFor(p.author))}</b><span class="muted tiny">${esc(fmtTime(p.createdAt))}${p.mood ? ` · ${esc(p.mood)}` : ''}${p.editedAt ? ' · <span class="edited">Edited</span>' : ''}</span></div>
      <div class="menu"><button class="icon-btn" data-act="post-menu" data-id="${p.id}" aria-label="Post options">${icon('more')}</button></div>
    </div>
    ${p.type !== 'signal' && p.type !== 'voice' && p.text ? `<div class="post-body ${p.type === 'note' ? 'love-note' : ''}" ${p.type === 'note' ? 'style="font-family:var(--serif);font-size:18px"' : ''}>${p.type === 'note' ? '💌 ' : ''}${esc(p.text)}</div>` : ''}
    ${mediaHtml(p)}
    ${reactions.length ? `<div class="post-actions tiny muted" style="padding-bottom:0">${reactions.map(([u, r]) => `${REACTIONS[r] || '❤️'} ${esc(nameFor(u))}`).join(' · ')}</div>` : ''}
    <div class="post-actions">
      <button class="react-btn ${myReact ? 'on' : ''}" data-act="react-quick" data-id="${p.id}" aria-pressed="${!!myReact}">${myReact ? REACTIONS[myReact] : '🤍'} ${myReact ? 'Loved' : 'Love'}</button>
      <button class="react-btn" data-act="react-pick" data-id="${p.id}" aria-label="More reactions">${icon('plus', 16)} React</button>
      <button class="react-btn" data-act="toggle-comments" data-id="${p.id}">${icon('chat', 16)} ${p.comments.length || ''}</button>
      ${p.type === 'signal' && !mine ? `<button class="react-btn" data-act="signal-back" data-id="${p.id}">${icon('send', 16)} Signal Back</button>` : ''}
    </div>
    <div class="comments" data-comments="${p.id}" ${p.comments.length ? '' : 'hidden'}>
      ${p.comments.map((c) => `<div class="comment">${avatarHtml(userById(c.author), 'sm')}<div class="bubble-text"><b class="small">${esc(nameFor(c.author))}</b><div>${esc(c.text)}</div></div></div>`).join('')}
      <form class="row" data-form="comment" data-id="${p.id}"><input type="text" name="text" placeholder="Write a comment…" aria-label="Comment" maxlength="2000" required><button class="btn sm primary" aria-label="Send comment">${icon('send', 16)}</button></form>
    </div>
  </article>`;
}

export function mediaHtml(p) {
  if (p.type === 'photo' || p.type === 'video') {
    const m = p.media || {};
    if (m.dataUrl) return `<div class="post-media"><img src="${m.dataUrl}" alt="${esc(m.alt || 'Photo')}"></div>`;
    return `<div class="post-media"><div class="placeholder-art ${esc(m.ph || 'ph-video')}" role="img" aria-label="${esc(m.label || 'Placeholder')} placeholder image">${p.type === 'video' ? icon('play', 44) : ''}<span class="lbl">${p.type === 'video' ? 'Video' : 'Photo'} placeholder · ${esc(m.label || 'Demo')}</span></div></div>`;
  }
  if (p.type === 'song') {
    const url = safeUrl(p.song?.url);
    return `<a class="song-card" ${url ? `href="${esc(url)}" target="_blank" rel="noopener noreferrer"` : ''}><div class="song-art">${icon('music', 26)}</div><div><b>${esc(p.song?.title || 'A song for you')}</b><div class="muted small">${esc(p.song?.artist || '')}${url ? ` · Open in ${esc(musicProvider(url))}` : ''}</div><div class="tiny muted">This One's for You</div></div></a>`;
  }
  if (p.type === 'link') {
    const url = safeUrl(p.link?.url);
    return `<a class="link-card" ${url ? `href="${esc(url)}" target="_blank" rel="noopener noreferrer"` : ''}><div class="song-art">${icon('link', 24)}</div><div><b>${esc(p.link?.title || hostOf(url) || 'Link')}</b><div class="muted small">${esc(hostOf(url))}</div>${p.link?.action ? `<span class="badge">${esc(p.link.action)}</span>` : ''}</div></a>`;
  }
  if (p.type === 'voice') {
    const v = p.voice || {};
    const bars = Array.from({ length: 36 }, (_, i) => `<i style="height:${20 + Math.round(Math.abs(Math.sin(i * 1.7 + (v.seconds || 3))) * 80)}%"></i>`).join('');
    return `<div class="voice">${v.dataUrl ? `<audio controls src="${v.dataUrl}" style="width:100%"></audio>` : `<button class="play" data-act="demo-voice" aria-label="Play voice note">${icon('play', 18)}</button><div class="wave">${bars}</div>`}<span class="small muted">0:${String(v.seconds || 0).padStart(2, '0')}</span></div>${p.text && p.text !== 'Voice note' ? `<div class="post-body">${esc(p.text)}</div>` : ''}`;
  }
  if (p.type === 'poll') {
    const total = p.poll.options.reduce((n, o) => n + o.votes.length, 0) || 1;
    return `${p.media ? mediaHtml({ ...p, type: 'photo' }) : ''}<div class="poll">${p.poll.options.map((o, i) => `<button data-act="vote" data-id="${p.id}" data-i="${i}"><span class="fill" style="width:${(o.votes.length / total) * 100}%"></span><span>${o.votes.includes(store.state.viewer) ? '✓ ' : ''}${esc(o.text)}</span><span>${o.votes.map((v) => esc(nameFor(v))).join(', ')}</span></button>`).join('')}</div>`;
  }
  if (p.type === 'signal') {
    const sg = p.signal || {};
    return `<div class="signal-card ${sg.preset === 'Lost in Translation' ? 'lost' : ''}"><div class="sticker">${esc(sg.sticker || '💗')}</div><div class="sig-text">${esc(p.text)}</div><div class="sig-cat">Signal · ${esc(sg.category || 'Custom')}</div></div>
    ${(sg.backs || []).length ? `<div class="signal-backs">${sg.backs.map((b) => `<div class="signal-back"><b>${esc(nameFor(b.author))}:</b> ${esc(b.text)}</div>`).join('')}</div>` : ''}`;
  }
  return '';
}

// ---------- Compose ----------
function composeSheet(type, existing) {
  if (type === 'signal') { go('signals'); return; }
  if (type === 'draft') return draftsSheet();
  const draft = existing || {};
  const labels = { photo: 'Share a photo', video: 'Share a video', voice: 'Record a voice note', song: 'Dedicate a song', note: 'Write a love note', text: 'Write in Our Diary', link: 'Share a link', poll: 'Ask a quick poll' };
  const extra = {
    photo: `<label class="field"><span>Photo (stays on this device in the demo)</span><input type="file" name="file" accept="image/*"></label>
      <label class="field"><span>Alt text (describe the photo)</span><input type="text" name="alt" maxlength="200" placeholder="e.g. Coffee on the balcony"></label>
      <p class="tiny muted">No photo? We'll use a labeled placeholder. Please don't add real intimate photos to the demo.</p>`,
    video: `<p class="small"><span class="badge mock">Mock</span> Private video upload and encryption arrive in Phase 2. This posts a labeled video placeholder.</p>`,
    voice: `<div id="rec" class="card"><div class="row spread"><b id="rec-status">Ready to record</b><span id="rec-time" class="muted">0:00</span></div>
      <div class="row" style="margin-top:10px"><button type="button" class="btn primary" id="rec-start">${icon('mic', 18)} Start</button><button type="button" class="btn" id="rec-stop" disabled>Stop</button><button type="button" class="btn ghost" id="rec-cancel" disabled>Cancel</button></div>
      <audio id="rec-preview" controls hidden style="width:100%;margin-top:10px"></audio><p class="tiny muted" id="rec-note">Microphone permission is asked only when you press Start.</p></div>`,
    song: `<label class="field"><span>Song link (Spotify, Apple Music or YouTube)</span><input type="url" name="url" placeholder="https://"></label>
      <label class="field"><span>Song title</span><input type="text" name="title" maxlength="120"></label><label class="field"><span>Artist</span><input type="text" name="artist" maxlength="120"></label>
      <p class="tiny muted">We link out to the song. Nothing is downloaded or hosted.</p>`,
    link: `<label class="field"><span>Link</span><input type="url" name="url" placeholder="https://" required></label><label class="field"><span>Title</span><input type="text" name="title" maxlength="140"></label>
      <label class="field"><span>Ask ${esc(me().partnerLabel)} to…</span><select name="action"><option value="">Just sharing</option><option>Let's Go</option><option>It's a Date</option><option>Wish List</option><option>Dream Together</option><option>Save for Later</option></select></label>`,
    poll: `<label class="field"><span>Option 1</span><input type="text" name="o1" required maxlength="80" placeholder="Rice"></label><label class="field"><span>Option 2</span><input type="text" name="o2" required maxlength="80" placeholder="Mashed potatoes"></label><label class="field"><span>Option 3 (optional)</span><input type="text" name="o3" maxlength="80"></label>`,
  }[type] || '';
  openSheet(`<h2>${labels[type] || 'New entry'}</h2>
    <form data-form="post" data-type="${type}" class="stack">
      <label class="field"><span>${type === 'poll' ? 'Question' : type === 'voice' ? 'Caption (optional)' : 'What\'s on your heart?'}</span><textarea name="text" maxlength="5000" ${['text', 'note', 'poll'].includes(type) ? 'required' : ''} data-autofocus>${esc(draft.text || '')}</textarea></label>
      ${extra}
      <label class="field"><span>Mood (optional)</span><select name="mood"><option value="">No mood</option>${MOODS.map((m) => `<option ${draft.mood === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <div class="row wrap"><button type="button" class="btn ghost" data-act="save-draft" data-type="${type}">Save draft</button><button type="button" class="btn" data-act="preview-post">Preview</button><button class="btn primary" style="flex:1">${icon('heart', 18)} Post to Our Diary</button></div>
      <div id="post-preview"></div>
    </form>`, type === 'voice' ? mountRecorder : null);
}

let recorded = null;
function mountRecorder(w) {
  recorded = null;
  let mr = null, chunks = [], t0 = 0, timer = null, stream = null;
  const $ = (id) => w.querySelector('#' + id);
  const stopAll = () => { clearInterval(timer); stream?.getTracks().forEach((t) => t.stop()); };
  $('rec-start').onclick = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { $('rec-note').textContent = 'Recording is not supported in this browser. A demo voice note will be posted instead.'; return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { $('rec-status').textContent = 'Microphone permission denied'; $('rec-note').textContent = 'You can allow the microphone in your browser settings, or post without audio.'; return; }
    chunks = []; mr = new MediaRecorder(stream);
    mr.ondataavailable = (e) => chunks.push(e.data);
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      const secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
      const fr = new FileReader(); fr.onload = () => { recorded = { dataUrl: fr.result, seconds: secs }; $('rec-preview').src = fr.result; $('rec-preview').hidden = false; $('rec-status').textContent = 'Preview your voice note'; };
      fr.readAsDataURL(blob); stopAll();
    };
    mr.start(); t0 = Date.now();
    $('rec-status').textContent = 'Recording…'; $('rec-start').disabled = true; $('rec-stop').disabled = false; $('rec-cancel').disabled = false;
    timer = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); $('rec-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 120) mr.stop(); }, 250);
  };
  $('rec-stop').onclick = () => { if (mr?.state === 'recording') mr.stop(); $('rec-stop').disabled = true; $('rec-start').disabled = false; };
  $('rec-cancel').onclick = () => { if (mr?.state === 'recording') { mr.onstop = null; mr.stop(); } stopAll(); recorded = null; $('rec-preview').hidden = true; $('rec-status').textContent = 'Cancelled'; $('rec-start').disabled = false; $('rec-stop').disabled = true; };
  return () => { if (mr?.state === 'recording') { mr.onstop = null; mr.stop(); } stopAll(); };
}

function draftsSheet() {
  const d = store.state.drafts[store.state.viewer];
  openSheet(`<h2>Your draft</h2>${d ? `<div class="card"><span class="badge">${esc(d.type)}</span><p>${esc(d.text || '(no text)')}</p><div class="row"><button class="btn primary" data-act="open-draft">Continue</button><button class="btn danger" data-act="discard-draft">Discard</button></div></div>` : '<p class="muted">No saved drafts. Drafts are private to you until you post.</p>'}`);
}

async function buildPost(type, v) {
  const p = { id: uid('pst'), author: store.state.viewer, type, text: (v.text || '').trim(), createdAt: Date.now(), editedAt: null, mood: v.mood || null, reactions: {}, comments: [] };
  if (type === 'photo') {
    const f = document.querySelector('#sheet input[name=file]')?.files?.[0];
    if (f) { try { p.media = { dataUrl: await fileToDataUrl(f, 1080), alt: v.alt || '' }; } catch (e) { toast(e.message); return null; } }
    else p.media = { ph: 'ph-trip', label: v.alt || 'Moment' };
  }
  if (type === 'video') p.media = { ph: 'ph-video', label: 'Video' };
  if (type === 'voice') { p.voice = recorded || { seconds: 5, demo: true }; if (!p.text) p.text = 'Voice note'; }
  if (type === 'song') { p.song = { url: safeUrl(v.url), title: v.title || 'A song for you', artist: v.artist || '' }; if (!p.text) p.text = 'This one\'s for you.'; }
  if (type === 'link') { const url = safeUrl(v.url); if (!url) { toast('Please paste a full link starting with https://'); return null; } p.link = { url, title: v.title || hostOf(url), action: v.action || '' }; }
  if (type === 'poll') p.poll = { options: [v.o1, v.o2, v.o3].filter((x) => x && x.trim()).map((t) => ({ text: t.trim(), votes: [] })) };
  if (!p.text && !['photo', 'video'].includes(type)) { toast('Write something first.'); return null; }
  return p;
}

registerForms({
  post: async (f, v) => {
    const p = await buildPost(f.dataset.type, v);
    if (!p) return;
    update((s) => { s.posts.push(p); delete s.drafts[s.viewer]; notify(partner().id, 'New moment in Our Diary'); });
    closeSheet(); recorded = null; filter = 'all'; toast('Posted to Our Diary');
    setTimeout(() => document.getElementById(p.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  },
  comment: (f, v) => {
    const text = (v.text || '').trim(); if (!text) return;
    update((s) => { const p = s.posts.find((x) => x.id === f.dataset.id); p?.comments.push({ id: uid('c'), author: s.viewer, text, ts: Date.now() }); });
  },
  'edit-post': (f, v) => {
    update((s) => { const p = s.posts.find((x) => x.id === f.dataset.id); if (!p || p.author !== s.viewer) return; p.text = v.text.trim(); p.editedAt = Date.now(); if (v.notify === 'on') notify(partner().id, `${me().name} updated a diary entry`); });
    closeSheet(); toast(v.notify === 'on' ? 'Saved. Your partner was told you edited it.' : 'Saved quietly. It shows a small Edited label.');
  },
});

registerActions({
  compose: (el) => composeSheet(el.dataset.type),
  'diary-filter': (el) => { filter = el.dataset.f; update(() => {}); },
  'save-draft': (el) => {
    const f = document.querySelector('#sheet form'); const v = Object.fromEntries(new FormData(f));
    update((s) => { s.drafts[s.viewer] = { type: el.dataset.type, text: v.text, mood: v.mood }; });
    closeSheet(); toast('Draft saved. Only you can see it.');
  },
  'open-draft': () => { const d = store.state.drafts[store.state.viewer]; closeSheet(); composeSheet(d.type, d); },
  'discard-draft': () => { update((s) => { delete s.drafts[s.viewer]; }); closeSheet(); toast('Draft discarded'); },
  'preview-post': async () => {
    const f = document.querySelector('#sheet form'); const v = Object.fromEntries(new FormData(f));
    const p = await buildPost(f.dataset.type, v); if (!p) return;
    document.getElementById('post-preview').innerHTML = `<p class="small muted">Preview — not posted yet</p>${postHtml(p).replace(/data-act="[^"]*"/g, '')}`;
  },
  'react-quick': (el) => update((s) => { const p = s.posts.find((x) => x.id === el.dataset.id); if (p.reactions[s.viewer]) delete p.reactions[s.viewer]; else { p.reactions[s.viewer] = 'heart'; if (!isMine(p.author)) notify(p.author, `${me().name} loved your entry`); } }),
  'react-pick': (el) => openSheet(`<h2>React</h2><div class="react-row">${Object.entries(REACTIONS).map(([k, e]) => `<button data-act="react-set" data-id="${el.dataset.id}" data-r="${k}" aria-label="${k}">${e}</button>`).join('')}</div><p class="tiny muted">Only your partner sees reactions. No counts from strangers, ever.</p>`),
  'react-set': (el) => { update((s) => { const p = s.posts.find((x) => x.id === el.dataset.id); p.reactions[s.viewer] = el.dataset.r; }); closeSheet(); },
  'toggle-comments': (el) => { const c = document.querySelector(`[data-comments="${el.dataset.id}"]`); c.hidden = !c.hidden; if (!c.hidden) c.querySelector('input')?.focus(); },
  vote: (el) => update((s) => { const p = s.posts.find((x) => x.id === el.dataset.id); p.poll.options.forEach((o, i) => { o.votes = o.votes.filter((v) => v !== s.viewer); if (i === Number(el.dataset.i)) o.votes.push(s.viewer); }); }),
  'demo-voice': () => toast('Demo voice note — no real audio. Record your own with the Voice button.'),
  'post-menu': (el) => {
    const p = store.state.posts.find((x) => x.id === el.dataset.id); const mine = isMine(p.author);
    openSheet(`<h2>Entry options</h2><div class="stack">
      ${mine && p.type !== 'signal' ? `<button class="list-link" data-act="edit-post" data-id="${p.id}"><span class="ic">${icon('edit')}</span><span class="t">Edit<small>Shows a small "Edited" label. No alert unless you choose.</small></span></button>` : ''}
      <button class="list-link" data-act="save-memory" data-id="${p.id}"><span class="ic">${icon('star')}</span><span class="t">Save to Our Story<small>Keep it in your Memory Bank</small></span></button>
      ${mine ? `<button class="list-link" data-act="delete-post" data-id="${p.id}"><span class="ic">${icon('trash')}</span><span class="t">Delete quietly<small>Removed from Our Diary. ${esc(me().partnerLabel)} is not notified.</small></span></button>` : ''}
      <p class="tiny muted">Private entries can't be forwarded outside Heart to Heart.</p></div>`);
  },
  'edit-post': (el) => {
    const p = store.state.posts.find((x) => x.id === el.dataset.id);
    openSheet(`<h2>Edit entry</h2><form data-form="edit-post" data-id="${p.id}" class="stack"><textarea name="text" required maxlength="5000" data-autofocus>${esc(p.text)}</textarea>
      <label class="toggle"><span>Notify ${esc(me().partnerLabel)} about this edit</span><input type="checkbox" class="switch" name="notify"></label>
      <p class="tiny muted">We don't keep or show edit history.</p><button class="btn primary block">Save</button></form>`);
  },
  'delete-post': (el) => confirmSheet('Delete this entry?', 'It will be removed from Our Diary, and any Story memory made from it. Your partner will not get a notification.', 'Delete quietly', () => {
    update((s) => { s.posts = s.posts.filter((x) => x.id !== el.dataset.id); s.memories = s.memories.filter((m) => m.postId !== el.dataset.id); s.notifications = s.notifications.filter((n) => n.refId !== el.dataset.id); });
    toast('Deleted quietly');
  }, true),
  'save-memory': (el) => {
    const p = store.state.posts.find((x) => x.id === el.dataset.id);
    if (store.state.memories.some((m) => m.postId === p.id)) { closeSheet(); toast('Already in Our Story'); return; }
    update((s) => s.memories.push({ id: uid('mem'), postId: p.id, title: (p.text || p.type).slice(0, 60), date: new Date(p.createdAt).toISOString().slice(0, 10), album: 'Just Because', ph: p.media?.ph, photo: p.media?.dataUrl || null }));
    closeSheet(); toast('Saved to Our Story');
  },
  'signal-back': (el) => {
    openSheet(`<h2>Signal Back</h2><p class="muted small">Optional. There's no deadline and no pressure.</p>
      <div class="preset-grid">${SIGNAL_BACKS.map((b) => `<button class="preset" data-act="send-back" data-id="${el.dataset.id}" data-text="${esc(b)}">${esc(b)}</button>`).join('')}<button class="preset" data-act="send-back" data-id="${el.dataset.id}" data-text="❤️">❤️ Just a heart</button></div>
      <form data-form="back-custom" data-id="${el.dataset.id}" class="row" style="margin-top:12px"><input type="text" name="text" maxlength="280" placeholder="Or write your own…" required><button class="btn primary sm">${icon('send', 16)}</button></form>`);
  },
});
