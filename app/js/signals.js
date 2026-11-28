// Signals — say what you feel without demanding an answer.
import { esc, icon, uid, fmtTime, fmtDay, isoDate, registerActions, registerForms } from './util.js';
import { store, me, partner, update, isMine, nameFor, notify } from './store.js';
import { pageHead, openSheet, closeSheet, toast, credit, go } from './app.js';

export const CATEGORIES = {
  'Love & reassurance': ['Thinking of You', 'I Love You', 'Miss You', 'Proud of You', 'I See You', 'I Appreciate You'],
  'Life & availability': ['Working Late', 'In a Meeting', "I'll Call When I Get Off", 'Good Morning', 'Good Night', 'Exhausted but Thinking of You'],
  'Vulnerability': ['Can I Be Vulnerable?', 'Handle Me With Care', 'I Need Reassurance', 'I Need a Moment'],
  'The Door Is Still Open': ['Lost in Translation', "I'm Still Here", "I'm Sorry", "Whenever You're Ready", "I Haven't Forgotten the Good", 'Can We Talk?', "Let's Reset"],
};
export const SIGNAL_BACKS = ["I'm Listening", "You're Safe With Me", 'Give Me a Moment', 'I Feel It Too', 'Help Me Understand', "Let's Talk Tonight"];
const STICKERS = ['💗', '💭', '🫂', '🌙', '☀️', '🕊️', '🧩', '🌹', '✨', '🙏', '💪', '🔥'];
const SPARK = [['💋', 'Send a Kiss'], ['🫶', 'Come Closer'], ['🤍', 'I Miss Your Touch'], ['😘', 'Blowing You a Kiss']];
const DEFAULT_STICKER = { 'Lost in Translation': '🧩', 'Good Night': '🌙', 'Good Morning': '☀️', "I'm Sorry": '🕊️', 'Miss You': '🫂', 'In a Meeting': '💭', 'Working Late': '💭' };

let draft = { category: 'Love & reassurance', preset: 'Thinking of You', text: '', sticker: '💗', delivery: 'diary', notify: true };

export function render() {
  const s = store.state;
  const all = s.posts.filter((p) => p.type === 'signal').sort((a, b) => b.createdAt - a.createdAt);
  const received = all.filter((p) => !isMine(p.author));
  const sent = all.filter((p) => isMine(p.author));
  const sparkOk = s.settings[partner().id]?.spark !== false;
  return `${pageHead('Signals')}
  <main class="page">
    <p class="muted" style="margin-top:4px">Say what you feel, even when you don't know what to say. No read receipts, no deadlines, no one has to answer.</p>
    <section class="preset-grid" style="margin:14px 0">
      <button class="preset feature" data-act="pick-preset" data-cat="The Door Is Still Open" data-p="Lost in Translation"><span style="font-size:26px">🧩</span> Lost in Translation<div class="tiny" style="font-weight:400;opacity:.85">For when words got crossed and you still care.</div></button>
    </section>
    <section class="card">
      <h2>Send a Signal</h2>
      <div class="chips">${Object.keys(CATEGORIES).map((c) => `<button class="chip ${draft.category === c ? 'on' : ''}" data-act="sig-cat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="preset-grid">${CATEGORIES[draft.category].map((p) => `<button class="preset ${draft.preset === p && !draft.text ? 'on' : ''}" data-act="pick-preset" data-cat="${esc(draft.category)}" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
      <form data-form="signal" class="stack" style="margin-top:12px">
        <label class="field"><span>Or say it your way</span><input type="text" name="text" maxlength="140" value="${esc(draft.text)}" placeholder="${esc(draft.preset)}"></label>
        <div><span class="muted small">Sticker</span><div class="sticker-pick" style="margin-top:6px">${STICKERS.map((st) => `<button type="button" class="${draft.sticker === st ? 'on' : ''}" data-act="sig-sticker" data-s="${st}" aria-label="Sticker ${st}">${st}</button>`).join('')}</div></div>
        <label class="field"><span>Where should it show up?</span><select name="delivery"><option value="diary" ${draft.delivery === 'diary' ? 'selected' : ''}>Our Diary (saved as a sticker card)</option><option value="private" ${draft.delivery === 'private' ? 'selected' : ''}>Just to ${esc(me().partnerLabel)} (Signals only)</option></select></label>
        <label class="toggle"><span>Send a notification<br><span class="tiny muted">Respects ${esc(me().partnerLabel)}'s quiet hours</span></span><input type="checkbox" class="switch" name="notify" ${draft.notify ? 'checked' : ''}></label>
        <div class="signal-card ${draft.preset === 'Lost in Translation' && !draft.text ? 'lost' : ''}" aria-label="Preview"><div class="sticker">${esc(draft.sticker)}</div><div class="sig-text">${esc(draft.text || draft.preset)}</div><div class="sig-cat">Preview · ${esc(draft.category)}</div></div>
        <button class="btn primary block">${icon('send', 18)} Send Signal</button>
      </form>
    </section>
    <section class="card"><h2>The Spark</h2><p class="muted small">Playful nudges. Either of you can turn these off in Settings.</p>
      ${sparkOk ? `<div class="preset-grid">${SPARK.map(([e, t]) => `<button class="preset" data-act="spark" data-e="${e}" data-t="${esc(t)}">${e} ${esc(t)}</button>`).join('')}</div>` : `<p class="small">${esc(me().partnerLabel)} has paused The Spark for now.</p>`}
    </section>
    <div class="section-title"><h2>Received</h2><span class="muted small">${received.length}</span></div>
    ${received.map(sigRow).join('') || '<div class="card empty"><p class="muted">No Signals yet. When they come, they stay here.</p></div>'}
    <div class="section-title"><h2>Sent</h2><span class="muted small">${sent.length}</span></div>
    ${sent.map(sigRow).join('') || '<div class="card empty"><p class="muted">Nothing sent yet.</p></div>'}
    ${credit()}
  </main>`;
}

function sigRow(p) {
  const sg = p.signal || {};
  return `<div class="card"><div class="row spread"><span class="small muted">${esc(isMine(p.author) ? 'You' : nameFor(p.author))} · ${esc(fmtDay(p.createdAt))} ${esc(fmtTime(p.createdAt))}</span><span class="badge">${sg.delivery === 'private' ? 'Private' : 'In Our Diary'}</span></div>
    <div class="signal-card ${sg.preset === 'Lost in Translation' ? 'lost' : ''}" style="margin:8px 0 0"><div class="sticker">${esc(sg.sticker)}</div><div class="sig-text">${esc(p.text)}</div><div class="sig-cat">${esc(sg.category || 'Custom')}</div></div>
    ${(sg.backs || []).map((b) => `<div class="signal-back" style="margin-top:6px"><b>${esc(nameFor(b.author))}:</b> ${esc(b.text)}</div>`).join('')}
    <div class="row" style="margin-top:10px">${!isMine(p.author) ? `<button class="btn sm primary" data-act="signal-back" data-id="${p.id}">${icon('send', 15)} Signal Back</button>` : `<button class="btn sm ghost" data-act="delete-signal" data-id="${p.id}">${icon('trash', 15)} Delete quietly</button>`}</div></div>`;
}

function sendBack(id, text) {
  update((s) => { const p = s.posts.find((x) => x.id === id); (p.signal.backs ||= []).push({ id: uid('sb'), author: s.viewer, text, ts: Date.now() }); notify(p.author, 'You got a Signal Back'); });
  closeSheet(); toast('Signal Back sent');
  if (text === "Let's Talk Tonight") {
    openSheet(`<h2>Pick a time to talk?</h2><p class="muted small">Optional. If you both agree on a time, it goes on Schedule Up. Follow through matters more than the app.</p>
      <form data-form="revisit" class="stack"><input type="date" name="date" value="${isoDate()}" required><input type="time" name="time" value="20:00" required><button class="btn primary block">Add to Schedule Up</button></form>`);
  }
}

registerForms({
  signal: (f, v) => {
    const text = (v.text || '').trim() || draft.preset;
    const preset = v.text?.trim() ? 'Custom' : draft.preset;
    update((s) => {
      s.posts.push({ id: uid('pst'), author: s.viewer, type: 'signal', text, createdAt: Date.now(), editedAt: null, reactions: {}, comments: [],
        signal: { preset, category: preset === 'Custom' ? 'Custom' : draft.category, sticker: draft.sticker, delivery: v.delivery === 'private' ? 'private' : 'diary', backs: [] } });
      if (v.notify === 'on') notify(partner().id, 'You received a Signal');
    });
    draft = { ...draft, text: '' };
    toast(v.delivery === 'private' ? 'Signal sent privately' : 'Signal saved to Our Diary');
  },
  'back-custom': (f, v) => sendBack(f.dataset.id, v.text.trim()),
  revisit: (f, v) => {
    update((s) => s.events.push({ id: uid('ev'), title: 'Our talk', date: v.date, time: v.time, place: '', kind: 'revisit', notes: 'A time we agreed to talk.', link: '', confirmation: '', photo: null, memoryId: null }));
    closeSheet(); toast('Added to Schedule Up'); go('schedule');
  },
});

registerActions({
  'sig-cat': (el) => { draft.category = el.dataset.cat; draft.preset = CATEGORIES[draft.category][0]; draft.text = ''; update(() => {}); },
  'pick-preset': (el) => { draft.category = el.dataset.cat; draft.preset = el.dataset.p; draft.text = ''; draft.sticker = DEFAULT_STICKER[el.dataset.p] || draft.sticker; update(() => {}); },
  'sig-sticker': (el) => { const t = document.querySelector('form[data-form=signal] input[name=text]'); draft.text = t?.value || ''; draft.sticker = el.dataset.s; update(() => {}); },
  'send-back': (el) => sendBack(el.dataset.id, el.dataset.text),
  'delete-signal': (el) => { update((s) => { s.posts = s.posts.filter((p) => p.id !== el.dataset.id); }); toast('Deleted quietly'); },
  spark: (el) => {
    update((s) => { s.posts.push({ id: uid('pst'), author: s.viewer, type: 'signal', text: el.dataset.t, createdAt: Date.now(), reactions: {}, comments: [], signal: { preset: el.dataset.t, category: 'The Spark', sticker: el.dataset.e, delivery: 'private', backs: [] } }); notify(partner().id, 'A little spark for you'); });
    toast(`${el.dataset.e} sent`);
  },
});
