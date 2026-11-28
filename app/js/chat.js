// Chat — one dedicated conversation for the two of you.
import { esc, icon, uid, fmtTime, fmtDay, safeUrl, registerActions, registerForms } from './util.js';
import { store, me, partner, update, isMine, nameFor, notify } from './store.js';
import { pageHead, openSheet, closeSheet, toast, go } from './app.js';

let replyTo = null;
const STICKERS = ['❤️', '💋', '🥰', '😂', '🔥', '🫂', '🌹', '😘', '🙏', '💯'];

export function render() {
  const s = store.state;
  // Opening the chat marks partner messages read (only shown if their sender has read receipts on).
  const unread = s.messages.filter((m) => !isMine(m.author) && !m.readAt);
  if (unread.length) setTimeout(() => update((st) => st.messages.forEach((m) => { if (m.author !== st.viewer && !m.readAt) m.readAt = Date.now(); })), 0);
  let lastDay = '';
  const showReceipts = s.settings[s.viewer].readReceipts && s.settings[partner().id].readReceipts;
  const list = s.messages.map((m) => {
    const d = fmtDay(m.ts); const sep = d !== lastDay ? `<div class="day-sep">${esc(d)}</div>` : ''; lastDay = d;
    const mine = isMine(m.author);
    const q = m.replyTo && s.messages.find((x) => x.id === m.replyTo);
    const url = m.link && safeUrl(m.link);
    return `${sep}<div class="msg ${mine ? 'mine' : ''}" id="${m.id}"><div class="b">
      ${q ? `<div class="quote">${esc(nameFor(q.author))}: ${esc((q.text || 'Voice note').slice(0, 80))}</div>` : ''}
      ${m.sticker ? `<div style="font-size:40px;line-height:1">${esc(m.sticker)}</div>` : ''}
      ${m.audio ? `<audio controls src="${m.audio}" style="max-width:220px"></audio>` : ''}
      ${m.text ? esc(m.text) : ''}${url ? `<div><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a></div>` : ''}
      ${m.signature ? `<div class="sig">${esc(m.signature)}</div>` : ''}
      <div class="meta">${esc(fmtTime(m.ts))}${mine && showReceipts && m.readAt ? ' · Read' : ''}
        <button class="react-btn" style="min-height:24px;padding:0 6px;font-size:11px;margin-left:6px" data-act="msg-menu" data-id="${m.id}" aria-label="Message options">•••</button></div>
    </div></div>`;
  }).join('');
  return `${pageHead(`Chat with ${me().partnerLabel}`, '', `<button class="icon-btn" data-act="call-info" aria-label="Call">${icon('video')}</button>`)}
    ${s.pinnedNote ? `<div class="pinned">${icon('pinned', 16)} <b>Pinned:</b> ${esc(s.pinnedNote.text)} <span class="muted tiny">— ${esc(nameFor(s.pinnedNote.author))}</span></div>` : ''}
    <main class="chat-list" id="chat-list">${list || `<div class="empty"><div class="big">💬</div><p class="muted">This is your private conversation. Only the two of you are here.</p></div>`}</main>
    <div class="chat-bar">
      ${replyTo ? `<div class="small muted row spread" style="margin-bottom:6px"><span>Replying to: ${esc((s.messages.find((m) => m.id === replyTo)?.text || '').slice(0, 60))}</span><button class="btn sm ghost" data-act="cancel-reply">✕</button></div>` : ''}
      <form data-form="msg" class="row">
        <button type="button" class="icon-btn" data-act="msg-sticker" aria-label="Stickers">😊</button>
        <button type="button" class="icon-btn" data-act="msg-voice" aria-label="Voice note">${icon('mic', 20)}</button>
        <input type="text" name="text" placeholder="Message…" aria-label="Message" maxlength="4000" autocomplete="off">
        <button class="icon-btn" style="background:var(--red);color:#fff" aria-label="Send">${icon('send', 20)}</button>
      </form>
    </div>`;
}
export function afterRender() { const l = document.getElementById('chat-list'); window.scrollTo(0, document.body.scrollHeight); l && l.lastElementChild?.scrollIntoView?.({ block: 'end' }); }

function send(fields) {
  update((s) => {
    s.messages.push({ id: uid('m'), author: s.viewer, ts: Date.now(), readAt: null, replyTo, signature: s.users[s.viewer].signature || '', ...fields });
    notify(partner().id, 'New message'); // generic text, never the content
  });
  replyTo = null;
}

registerForms({
  msg: (f, v) => {
    const text = (v.text || '').trim(); if (!text) return;
    const link = (text.match(/https?:\/\/\S+/) || [])[0];
    send({ text: link ? text.replace(link, '').trim() : text, link: link || null });
  },
});

registerActions({
  'msg-sticker': () => openSheet(`<h2>Send a sticker</h2><div class="react-row">${STICKERS.map((st) => `<button data-act="send-sticker" data-s="${st}">${st}</button>`).join('')}</div>`),
  'send-sticker': (el) => { closeSheet(); send({ sticker: el.dataset.s, text: '' }); },
  'cancel-reply': () => { replyTo = null; update(() => {}); },
  'msg-menu': (el) => {
    const m = store.state.messages.find((x) => x.id === el.dataset.id);
    openSheet(`<h2>Message</h2><div class="stack">
      <button class="list-link" data-act="msg-reply" data-id="${m.id}"><span class="ic">${icon('back')}</span><span class="t">Reply</span></button>
      <button class="list-link" data-act="msg-pin" data-id="${m.id}"><span class="ic">${icon('pinned')}</span><span class="t">Pin to top</span></button>
      <button class="list-link" data-act="msg-to-diary" data-id="${m.id}"><span class="ic">${icon('diary')}</span><span class="t">Share to Our Diary<small>Chat stays private unless you choose</small></span></button>
      ${isMine(m.author) ? `<button class="list-link" data-act="msg-delete" data-id="${m.id}"><span class="ic">${icon('trash')}</span><span class="t">Delete for both</span></button>` : ''}</div>`);
  },
  'msg-reply': (el) => { replyTo = el.dataset.id; closeSheet(); update(() => {}); document.querySelector('form[data-form=msg] input')?.focus(); },
  'msg-pin': (el) => { const m = store.state.messages.find((x) => x.id === el.dataset.id); update((s) => { s.pinnedNote = { author: m.author, text: m.text || m.sticker || 'Voice note' }; }); closeSheet(); toast('Pinned'); },
  'msg-to-diary': (el) => { const m = store.state.messages.find((x) => x.id === el.dataset.id); update((s) => s.posts.push({ id: uid('pst'), author: s.viewer, type: 'text', text: m.text || m.sticker, createdAt: Date.now(), reactions: {}, comments: [] })); closeSheet(); toast('Shared to Our Diary'); },
  'msg-delete': (el) => { update((s) => { s.messages = s.messages.filter((m) => m.id !== el.dataset.id); if (s.pinnedNote && !s.messages.length) s.pinnedNote = null; }); closeSheet(); toast('Deleted'); },
  'call-info': () => openSheet(`<h2>Calls</h2><p><span class="badge mock">Planned</span></p><p class="muted">Private in-app voice and video calls are planned for a later phase. Until then, call each other the usual way.</p><p class="muted small">Together Time will record only how long you talked (when supported) — never what was said — then ask if you want to send a "Still on My Mind".</p><button class="btn block" data-act="close-sheet">Got it</button>`),
  'msg-voice': () => {
    openSheet(`<h2>Voice note</h2><div class="row"><button class="btn primary" id="v-start">${icon('mic', 18)} Start</button><button class="btn" id="v-stop" disabled>Stop</button><button class="btn ghost" id="v-cancel">Cancel</button></div><audio id="v-prev" controls hidden style="width:100%;margin-top:10px"></audio><button class="btn primary block" id="v-send" disabled style="margin-top:10px">Send</button><p class="tiny muted" id="v-note">Microphone permission is asked only when you press Start.</p>`, (w) => {
      let mr, chunks = [], data = null, stream;
      const q = (id) => w.querySelector('#' + id);
      q('v-start').onclick = async () => {
        if (!window.MediaRecorder) { q('v-note').textContent = 'Recording is not supported in this browser.'; return; }
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { q('v-note').textContent = 'Microphone permission denied. You can allow it in your browser settings.'; return; }
        chunks = []; mr = new MediaRecorder(stream); mr.ondataavailable = (e) => chunks.push(e.data);
        mr.onstop = () => { const fr = new FileReader(); fr.onload = () => { data = fr.result; q('v-prev').src = data; q('v-prev').hidden = false; q('v-send').disabled = false; }; fr.readAsDataURL(new Blob(chunks, { type: mr.mimeType })); stream.getTracks().forEach((t) => t.stop()); };
        mr.start(); q('v-start').disabled = true; q('v-stop').disabled = false; q('v-note').textContent = 'Recording…';
      };
      q('v-stop').onclick = () => { mr?.stop(); q('v-stop').disabled = true; q('v-start').disabled = false; q('v-note').textContent = 'Preview, then send.'; };
      q('v-cancel').onclick = () => { if (mr?.state === 'recording') { mr.onstop = null; mr.stop(); } stream?.getTracks().forEach((t) => t.stop()); closeSheet(); };
      q('v-send').onclick = () => { closeSheet(); send({ audio: data, text: '' }); };
      return () => { if (mr?.state === 'recording') { mr.onstop = null; mr.stop(); } stream?.getTracks().forEach((t) => t.stop()); };
    });
  },
});
