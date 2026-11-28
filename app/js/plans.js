// Our Future, Dream Together vision boards, Our Money, Schedule Up, Schedule to Go.
import { esc, icon, uid, fmtDate, isoDate, money, safeUrl, DAY, registerActions, registerForms } from './util.js';
import { store, me, partner, update, isMine, nameFor, notify } from './store.js';
import { pageHead, openSheet, closeSheet, toast, confirmSheet, credit, go } from './app.js';

// ================= Our Future =================
const GOAL_KINDS = ['Trips & experiences', 'Home & lifestyle', 'Family plans', 'Money', 'Dream project', 'Us'];
export function renderFuture() {
  const s = store.state;
  const goals = s.goals.filter((g) => g.shared);
  const pBoard = s.boards[partner().id];
  return `${pageHead('Our Future', 'together', `<button class="icon-btn" data-act="add-goal" aria-label="Add goal">${icon('plus')}</button>`)}
  <main class="page">
    <section class="card"><h3>Dream Together</h3><p class="muted small">Your personal board stays private unless you share it.</p>
      <div class="grid3"><a class="btn sm" href="#/vision/mine">My Vision</a><a class="btn sm ${pBoard?.shared ? '' : 'ghost'}" href="#/vision/partner">${esc(me().partnerLabel)}'s</a><a class="btn sm primary" href="#/vision/us">Our Vision</a></div></section>
    <div class="section-title"><h2>Our goals</h2></div>
    ${goals.map((g) => { const both = g.accepted.length === 2; const pot = g.potId && s.pots.find((p) => p.id === g.potId); const saved = pot ? pot.contributions.reduce((n, c) => n + c.amount, 0) : 0;
      return `<div class="card"><div class="row spread"><h3 style="margin:0">${g.done ? '✅ ' : ''}${esc(g.title)}</h3>${g.kind ? `<span class="badge">${esc(g.kind)}</span>` : ''}</div>
      <p class="tiny muted">${both ? 'Shared goal — you both said yes' : g.accepted.includes(s.viewer) ? `Waiting for ${esc(me().partnerLabel)} to accept` : `${esc(nameFor(g.by))} wants to dream this together`}</p>
      ${pot ? `<div class="progress"><i style="width:${Math.min(100, (saved / pot.target) * 100)}%"></i></div><p class="tiny muted">${money(saved)} of ${money(pot.target)} recorded in “${esc(pot.name)}”</p>` : ''}
      <div class="row wrap">${!g.accepted.includes(s.viewer) ? `<button class="btn sm primary" data-act="accept-goal" data-id="${g.id}">Let's do it</button>` : ''}
        ${both && !g.done ? `<button class="btn sm gold" data-act="we-did-it" data-id="${g.id}">We Did It</button>` : ''}
        ${both && !pot ? `<button class="btn sm" data-act="goal-pot" data-id="${g.id}">Start a Money Pot</button>` : ''}
        <button class="btn sm ghost" data-act="goal-plan" data-id="${g.id}">Make it a Workflow</button></div></div>`; }).join('') || '<div class="card empty"><p class="muted">No shared goals yet. Add one, or suggest one of your personal goals from Me.</p></div>'}
    ${credit()}
  </main>`;
}

// ================= Vision boards =================
let selected = null;
function boardKey(which) { const s = store.state; return which === 'mine' ? s.viewer : which === 'partner' ? partner().id : 'us'; }
export function renderVision(which = 'us') {
  const s = store.state; const key = boardKey(which); const b = s.boards[key] || { items: [] };
  const readOnly = which === 'partner';
  if (readOnly && !b.shared) return `${pageHead(`${me().partnerLabel}'s Vision`, 'future')}<main class="page"><div class="card empty"><div class="big">🔒</div><p class="muted">${esc(partner().name)}'s personal vision board is private. They can choose to share it with you.</p></div></main>`;
  const title = which === 'mine' ? 'My Vision' : which === 'partner' ? `${me().partnerLabel}'s Vision` : 'Our Vision';
  const sel = b.items.find((i) => i.id === selected);
  return `${pageHead(title, 'future')}
  <main class="page">
    <p class="muted small">${which === 'mine' ? 'Private to you unless you share it.' : which === 'us' ? 'Shared by both of you.' : `Shared with you by ${esc(partner().name)}.`} Drag to arrange. Tap an item to edit.</p>
    <div class="board" id="board" data-board="${key}" ${readOnly ? 'data-ro="1"' : ''}>
      ${b.items.slice().sort((x, y) => x.z - y.z).map((i) => `<div class="item ${i.kind} ${i.id === selected ? 'sel' : ''}" data-item="${i.id}" style="left:${i.x}%;top:${i.y}%;width:${i.w}%;transform:rotate(${i.r || 0}deg);z-index:${i.z}">${i.kind === 'image' ? `<img src="${i.src}" alt="${esc(i.alt || 'Vision image')}">` : esc(i.text)}</div>`).join('')}
      ${b.items.length ? '' : '<div class="empty" style="position:absolute;inset:0;display:grid;place-items:center"><p class="muted">Add a photo, cut out what you love, and dream.</p></div>'}
    </div>
    ${readOnly ? '' : `
    ${sel ? `<div class="card row wrap" aria-label="Edit item"><b class="small" style="width:100%">Selected item</b>
      <button class="btn sm" data-act="vi" data-op="bigger">Bigger</button><button class="btn sm" data-act="vi" data-op="smaller">Smaller</button><button class="btn sm" data-act="vi" data-op="rotl">↺</button><button class="btn sm" data-act="vi" data-op="rotr">↻</button><button class="btn sm" data-act="vi" data-op="front">Front</button><button class="btn sm" data-act="vi" data-op="back">Back</button><button class="btn sm danger" data-act="vi" data-op="del">Remove</button></div>` : ''}
    <div class="grid3" style="margin-top:12px"><label class="btn sm">${icon('image', 16)} Photo<input type="file" accept="image/*" hidden data-vision-upload="${key}"></label><button class="btn sm" data-act="vi-note" data-b="${key}">${icon('note', 16)} Note</button><button class="btn sm" data-act="vi-sticker" data-b="${key}">✨ Sticker</button></div>
    ${which === 'mine' ? `<label class="toggle card"><span>Share my vision with ${esc(me().partnerLabel)}</span><input type="checkbox" class="switch" data-act="share-board" ${b.shared ? 'checked' : ''}></label>` : ''}`}
    <p class="tiny muted">Cutouts happen on this device; your photo is never sent anywhere. Automatic background removal is planned (on-device).</p>
    ${credit()}
  </main>`;
}

export function afterVision(which = 'us') {
  const board = document.getElementById('board'); if (!board || board.dataset.ro) return;
  const key = board.dataset.board;
  let drag = null;
  board.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-item]');
    if (!el) { if (selected) { selected = null; update(() => {}); } return; }
    const r = board.getBoundingClientRect();
    drag = { id: el.dataset.item, el, sx: e.clientX, sy: e.clientY, ox: parseFloat(el.style.left), oy: parseFloat(el.style.top), w: r.width, h: r.height, moved: false };
    el.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = ((e.clientX - drag.sx) / drag.w) * 100, dy = ((e.clientY - drag.sy) / drag.h) * 100;
    if (Math.abs(dx) + Math.abs(dy) > 0.8) drag.moved = true;
    drag.el.style.left = Math.max(-20, Math.min(95, drag.ox + dx)) + '%'; drag.el.style.top = Math.max(-20, Math.min(95, drag.oy + dy)) + '%';
  });
  const end = () => {
    if (!drag) return; const d = drag; drag = null;
    update((s) => { const it = s.boards[key].items.find((i) => i.id === d.id); if (d.moved) { it.x = parseFloat(d.el.style.left); it.y = parseFloat(d.el.style.top); } selected = d.id; });
  };
  board.addEventListener('pointerup', end); board.addEventListener('pointercancel', end);
}

function addItem(key, item) {
  update((s) => { const b = (s.boards[key] ||= { items: [] }); const z = Math.max(0, ...b.items.map((i) => i.z)) + 1; b.items.push({ id: uid('vi'), x: 20, y: 20, w: 40, r: 0, z, ...item }); selected = null; });
}

function cutoutEditor(file, key) {
  const url = URL.createObjectURL(file);
  openSheet(`<h2>Cut out what you love</h2>
    <div class="chips"><button class="chip on" data-mode="trace">Finger-trace</button><button class="chip" data-mode="heart">Heart</button><button class="chip" data-mode="circle">Circle</button><button class="chip" data-mode="whole">Whole photo</button></div>
    <div class="cutout-wrap"><canvas id="cut" aria-label="Draw around the part you want to keep"></canvas></div>
    <p class="tiny muted" id="cut-hint">Draw around the thing you want to keep (a watch, a car, your dog…), then tap Add.</p>
    <div class="row"><button class="btn ghost" id="cut-clear">Redraw</button><button class="btn primary" id="cut-add" style="flex:1">Add to board</button></div>`, (w) => {
    const c = w.querySelector('#cut'); const ctx = c.getContext('2d'); const img = new Image(); let pts = []; let mode = 'trace'; let drawing = false;
    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
      ctx.lineWidth = Math.max(3, c.width / 150); ctx.strokeStyle = '#E6C58D'; ctx.setLineDash([12, 8]);
      if (mode === 'trace' && pts.length > 1) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (!drawing) ctx.closePath(); ctx.stroke(); }
      if (mode === 'heart' || mode === 'circle') { shapePath(ctx, mode, c.width, c.height); ctx.stroke(); }
      ctx.setLineDash([]);
    };
    img.onload = () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); draw(); };
    img.onerror = () => { toast('Could not read that image.'); closeSheet(); };
    img.src = url;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * c.width, ((e.clientY - r.top) / r.height) * c.height]; };
    c.addEventListener('pointerdown', (e) => { if (mode !== 'trace') return; drawing = true; pts = [pos(e)]; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (drawing) { pts.push(pos(e)); draw(); } });
    c.addEventListener('pointerup', () => { drawing = false; draw(); });
    w.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; w.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b)); pts = []; w.querySelector('#cut-hint').textContent = mode === 'trace' ? 'Draw around the thing you want to keep, then tap Add.' : 'Tap Add to use this shape.'; draw(); }));
    w.querySelector('#cut-clear').onclick = () => { pts = []; draw(); };
    w.querySelector('#cut-add').onclick = () => {
      if (mode === 'trace' && pts.length < 3) { toast('Draw around something first'); return; }
      const out = document.createElement('canvas'); out.width = c.width; out.height = c.height; const o = out.getContext('2d');
      o.beginPath();
      if (mode === 'trace') { pts.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y))); o.closePath(); }
      else if (mode === 'whole') o.rect(0, 0, c.width, c.height);
      else shapePath(o, mode, c.width, c.height);
      o.clip(); o.drawImage(img, 0, 0, c.width, c.height);
      // crop to the shape's bounds so the board item is tight
      let [x0, y0, x1, y1] = [0, 0, c.width, c.height];
      if (mode === 'trace') { x0 = Math.min(...pts.map((p) => p[0])); x1 = Math.max(...pts.map((p) => p[0])); y0 = Math.min(...pts.map((p) => p[1])); y1 = Math.max(...pts.map((p) => p[1])); }
      if (mode === 'heart' || mode === 'circle') { const m = Math.min(c.width, c.height) * 0.9; x0 = (c.width - m) / 2; y0 = (c.height - m) / 2; x1 = x0 + m; y1 = y0 + m; }
      const cw = Math.max(1, Math.round(x1 - x0)), ch = Math.max(1, Math.round(y1 - y0));
      const crop = document.createElement('canvas'); crop.width = Math.min(cw, 700); crop.height = Math.round(ch * (crop.width / cw));
      crop.getContext('2d').drawImage(out, x0, y0, cw, ch, 0, 0, crop.width, crop.height);
      URL.revokeObjectURL(url); closeSheet();
      addItem(key, { kind: 'image', src: crop.toDataURL('image/png'), w: 40, alt: 'Cut-out photo' });
      toast('Added to the board');
    };
    return () => URL.revokeObjectURL(url);
  });
}
function shapePath(ctx, mode, W, H) {
  const m = Math.min(W, H) * 0.9, x = (W - m) / 2, y = (H - m) / 2;
  ctx.beginPath();
  if (mode === 'circle') { ctx.arc(W / 2, H / 2, m / 2, 0, Math.PI * 2); return; }
  ctx.moveTo(x + m / 2, y + m * 0.95);
  ctx.bezierCurveTo(x - m * 0.05, y + m * 0.6, x, y + m * 0.05, x + m * 0.28, y + m * 0.08);
  ctx.bezierCurveTo(x + m * 0.42, y + m * 0.1, x + m / 2, y + m * 0.22, x + m / 2, y + m * 0.28);
  ctx.bezierCurveTo(x + m / 2, y + m * 0.22, x + m * 0.58, y + m * 0.1, x + m * 0.72, y + m * 0.08);
  ctx.bezierCurveTo(x + m, y + m * 0.05, x + m * 1.05, y + m * 0.6, x + m / 2, y + m * 0.95);
  ctx.closePath();
}
document.addEventListener('change', (e) => { const inp = e.target.closest('input[data-vision-upload]'); if (inp?.files[0]) { cutoutEditor(inp.files[0], inp.dataset.visionUpload); inp.value = ''; } });

// ================= Our Money =================
export function renderMoney() {
  const s = store.state; const A = 'a', B = 'b';
  // Balance from open expenses: each person's share vs. what they paid.
  let owe = 0; // positive → B owes A
  s.expenses.filter((x) => x.status === 'open').forEach((x) => { const shareA = x.amount * (x.split / 100); const shareB = x.amount - shareA; owe += x.paidBy === A ? shareB : -shareA; });
  const balance = Math.abs(owe) < 0.01 ? 'You\'re even on open expenses.' : `${owe > 0 ? s.users.b.name : s.users.a.name} owes ${owe > 0 ? s.users.a.name : s.users.b.name} ${money(Math.abs(owe))} (recorded)`;
  return `${pageHead('Our Money', 'together')}
  <main class="page">
    <div class="card" style="border-color:var(--champagne)"><b>Planning only.</b> <span class="small">No real money moves in Heart to Heart. Everything here is a record you keep together, so you can build habits before any joint account.</span></div>
    <div class="section-title"><h2>Money Pot</h2><button class="btn sm" data-act="new-pot">New pot</button></div>
    ${s.pots.map((p) => { const saved = p.contributions.reduce((n, c) => n + c.amount, 0); return `<div class="card"><div class="row spread"><h3 style="margin:0">${esc(p.name)}</h3><span class="small">${money(saved)} / ${money(p.target)}</span></div>
      <div class="progress" style="margin:10px 0"><i style="width:${Math.min(100, (saved / p.target) * 100)}%"></i></div>
      ${p.contributions.slice(-4).map((c) => `<div class="tiny muted">${esc(nameFor(c.by))} recorded ${money(c.amount)}${c.note ? ' · ' + esc(c.note) : ''}</div>`).join('')}
      <form data-form="contribute" data-id="${p.id}" class="row" style="margin-top:8px"><input type="number" name="amount" min="1" step="0.01" required placeholder="Amount" style="max-width:120px"><input type="text" name="note" maxlength="60" placeholder="Note"><button class="btn sm primary">Record</button></form>
      <p class="tiny muted">Recorded, not transferred. Talk together before any withdrawal.</p></div>`; }).join('') || '<div class="card empty"><p class="muted">Start a pot for a trip, a ring, a home…</p></div>'}
    <div class="section-title"><h2>Send Some Love</h2><button class="btn sm" data-act="new-request">Ask</button></div>
    ${s.requests.slice().reverse().map((r) => `<div class="card"><div class="row spread"><b>${money(r.amount)} · ${esc(r.reason)}</b><span class="badge">${esc(r.status === 'asked' ? 'Asked' : r.status === 'handled' ? 'Handled' : 'Not right now')}</span></div>
      <p class="tiny muted">${esc(nameFor(r.from))} asked ${esc(r.to === s.viewer ? 'you' : nameFor(r.to))}</p>
      ${r.to === s.viewer && r.status === 'asked' ? `<div class="row"><button class="btn sm primary" data-act="req" data-id="${r.id}" data-st="handled">I took care of it</button><button class="btn sm ghost" data-act="req" data-id="${r.id}" data-st="later">Not right now</button></div><p class="tiny muted">Any payment happens outside the app. This just records it.</p>` : ''}</div>`).join('')}
    <div class="section-title"><h2>Shared expenses</h2><button class="btn sm" data-act="new-expense">Add</button></div>
    <div class="card"><p class="small">${esc(balance)}</p>${s.expenses.map((x) => `<div class="task row spread ${x.status === 'settled' ? 'done' : ''}"><span>${esc(x.title)} · ${money(x.amount)}<br><span class="tiny muted">${esc(nameFor(x.paidBy))} paid · split ${esc(s.users.a.name)} ${x.split}% / ${esc(s.users.b.name)} ${100 - x.split}%${x.due ? ' · due ' + esc(fmtDate(x.due)) : ''}${x.receipt ? ' · receipt kept' : ''}</span></span>${x.status === 'open' ? `<button class="btn sm" data-act="settle" data-id="${x.id}">Settled</button>` : '<span class="tiny muted">Settled</span>'}</div>`).join('')}</div>
    <div class="section-title"><h2>Wish lists</h2></div>
    <div class="card">${s.wishlist.map((w) => `<div class="task">${icon('gift', 16)} <span>${esc(w.title)} <span class="tiny muted">· ${esc(w.owner === s.viewer ? 'mine' : nameFor(w.owner))}</span></span></div>`).join('')}
      <form data-form="wish" class="row" style="margin-top:8px"><input type="text" name="t" required maxlength="100" placeholder="Add to my wish list"><button class="btn sm">Add</button></form></div>
    ${credit()}
  </main>`;
}

// ================= Schedule Up =================
let calMonth = null; let calView = 'calendar';
export function renderSchedule() {
  const s = store.state; const today = isoDate();
  if (!calMonth) { const d = new Date(); calMonth = [d.getFullYear(), d.getMonth()]; }
  const [Y, M] = calMonth; const first = new Date(Y, M, 1); const start = new Date(Y, M, 1 - first.getDay());
  const byDate = {}; s.events.forEach((e) => (byDate[e.date] ||= []).push(e));
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); const iso = isoDate(d); const evs = byDate[iso] || []; const photo = calView !== 'calendar' && evs.find((e) => e.photo)?.photo;
    return `<button class="day ${d.getMonth() !== M ? 'out' : ''} ${iso === today ? 'today' : ''} ${evs.length ? 'has' : ''} ${photo ? 'photo' : ''}" style="${photo ? `background-image:url(${photo})` : ''}" data-act="cal-day" data-d="${iso}" aria-label="${esc(fmtDate(iso))}${evs.length ? `, ${evs.length} plans` : ''}">${d.getDate()}</button>`; }).join('');
  const upcoming = s.events.filter((e) => e.date >= today).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
  const past = s.events.filter((e) => e.date < today).sort((a, b) => (a.date < b.date ? 1 : -1));
  return `${pageHead('Schedule Up', 'together', `<button class="icon-btn" data-act="new-event" aria-label="New plan">${icon('plus')}</button>`)}
  <main class="page">
    <div class="chips">${[['calendar', 'Calendar'], ['photo', 'Memory Calendar'], ['hybrid', 'Hybrid']].map(([k, l]) => `<button class="chip ${calView === k ? 'on' : ''}" data-act="cal-view" data-v="${k}">${l}</button>`).join('')}</div>
    <section class="card"><div class="row spread"><button class="icon-btn" data-act="cal-nav" data-n="-1" aria-label="Previous month">${icon('back')}</button><h3 style="margin:0">${first.toLocaleDateString([], { month: 'long', year: 'numeric' })}</h3><button class="icon-btn" data-act="cal-nav" data-n="1" aria-label="Next month">${icon('back', 22, 'style="transform:rotate(180deg)"')}</button></div>
      <div class="cal" style="margin-top:10px">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<div class="dow">${d}</div>`).join('')}${cells}</div></section>
    ${calView !== 'photo' ? `<div class="section-title"><h2>Coming up</h2></div>${upcoming.map(eventCard).join('') || '<div class="card empty"><p class="muted">Nothing planned. Tap + to plan something together.</p></div>'}` : ''}
    <div class="section-title"><h2>Memories from our plans</h2></div>${past.map(eventCard).join('') || '<div class="card empty"><p class="muted">After a date or trip, add your favorite photo here and it becomes part of your calendar.</p></div>'}
    <p class="tiny muted">Apple and Google Calendar sync is planned (with your permission). Bookings are links and confirmation numbers you enter — we never show fake confirmed bookings.</p>
    <p class="footer-credit">Schedule Up · a SiteStyles tool</p>
  </main>`;
}
function eventCard(e) {
  const s = store.state; const today = isoDate(); const isPast = e.date < today;
  const days = Math.round((new Date(e.date) - new Date(today)) / DAY);
  const pending = e.invite && !e.invite.accepted;
  return `<div class="card event"><div class="thumb ${e.photo ? '' : ''}" style="${e.photo ? `background-image:url(${e.photo});border-style:solid` : ''}">${e.photo ? '' : icon(e.kind === 'trip' ? 'map' : e.kind === 'revisit' ? 'chat' : 'heart', 24)}</div>
    <div style="flex:1;min-width:0"><b>${esc(e.title)}</b><div class="tiny muted">${esc(fmtDate(e.date))}${e.time ? ' · ' + esc(e.time) : ''}${e.place ? ' · ' + esc(e.place) : ''}</div>
      ${!isPast ? `<div class="tiny">${days === 0 ? 'Today' : `${days} day${days === 1 ? '' : 's'} to go`}</div>` : ''}
      ${pending ? (e.invite.by === s.viewer ? `<span class="badge">Waiting for ${esc(me().partnerLabel)}</span>` : `<button class="btn sm primary" data-act="accept-date" data-id="${e.id}">Accept date</button>`) : ''}
      ${e.confirmation ? `<div class="tiny">Ref # ${esc(e.confirmation)} <span class="muted">(you entered this)</span></div>` : ''}
      <div class="row wrap" style="margin-top:6px">${isPast ? `<label class="btn sm">${icon('camera', 14)} ${e.photo ? 'Change' : 'Add'} photo<input type="file" accept="image/*" hidden data-event-photo="${e.id}"></label>${e.photo ? `<button class="btn sm ${e.inStory ? 'gold' : ''}" data-act="event-story" data-id="${e.id}">${e.inStory ? 'In Our Story' : 'Add to Our Story'}</button>` : ''}` : `<a class="btn sm" href="#/togo/${e.id}">Schedule to Go</a>`}<button class="btn sm ghost" data-act="edit-event" data-id="${e.id}">Edit</button></div></div></div>`;
}
function eventForm(e = {}) {
  return `<form data-form="event" data-id="${e.id || ''}" class="stack"><input type="text" name="title" required maxlength="80" placeholder="Dinner date" value="${esc(e.title || '')}">
    <div class="grid2"><input type="date" name="date" required value="${esc(e.date || isoDate())}"><input type="time" name="time" value="${esc(e.time || '19:00')}"></div>
    <input type="text" name="place" maxlength="120" placeholder="Where" value="${esc(e.place || '')}">
    <select name="kind">${[['date', 'Date'], ['trip', 'Trip'], ['plan', 'Plan'], ['revisit', 'Time to talk']].map(([k, l]) => `<option value="${k}" ${e.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <input type="url" name="link" placeholder="Booking or ticket link (optional)" value="${esc(e.link || '')}"><input type="text" name="confirmation" maxlength="40" placeholder="Confirmation number you received (optional)" value="${esc(e.confirmation || '')}">
    <textarea name="notes" maxlength="1000" placeholder="Notes, surprises, what to bring…">${esc(e.notes || '')}</textarea>
    <label class="row small"><input type="checkbox" name="invite" ${e.id ? '' : 'checked'}> Send as an invitation to ${esc(me().partnerLabel)}</label>
    <div class="row"><button class="btn primary" style="flex:1">Save</button>${e.id ? `<button type="button" class="btn danger" data-act="del-event" data-id="${e.id}">Delete</button>` : ''}</div></form>`;
}
document.addEventListener('change', async (ev) => {
  const inp = ev.target.closest('input[data-event-photo]'); if (!inp?.files[0]) return;
  const { fileToDataUrl } = await import('./util.js');
  try { const url = await fileToDataUrl(inp.files[0], 900); update((s) => { const e = s.events.find((x) => x.id === inp.dataset.eventPhoto); e.photo = url; }); toast('Photo added — it now shows on your Memory Calendar'); }
  catch (err) { toast(err.message); }
});

// ================= Schedule to Go =================
export function renderToGo(id) {
  const s = store.state; const today = isoDate();
  const upcoming = s.events.filter((e) => e.date >= today).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
  const e = s.events.find((x) => x.id === id) || upcoming[0];
  if (!e) return `${pageHead('Schedule to Go', 'together')}<main class="page"><div class="card empty"><div class="big">🗺️</div><p class="muted">Nothing coming up. Plan something on Schedule Up first.</p><a class="btn primary" href="#/schedule">Open Schedule Up</a></div></main>`;
  const t = e.toGo || { checklist: [], buffer: 20 };
  const q = encodeURIComponent(t.address || e.place || e.title);
  let leave = '';
  if (e.time && t.travelMin) { const [h, m] = e.time.split(':').map(Number); const d = new Date(); d.setHours(h, m - Number(t.travelMin) - Number(t.buffer || 0), 0, 0); leave = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  return `${pageHead('Schedule to Go', 'together')}
  <main class="page">
    <div class="chips">${upcoming.map((x) => `<a class="chip ${x.id === e.id ? 'on' : ''}" href="#/togo/${x.id}">${esc(x.title)}</a>`).join('')}</div>
    <section class="card"><h2>${esc(e.title)}</h2><p class="muted">${esc(fmtDate(e.date))}${e.time ? ' · ' + esc(e.time) : ''}${e.place ? ' · ' + esc(e.place) : ''}</p>
      <div class="row wrap"><a class="btn sm primary" href="https://maps.apple.com/?q=${q}" target="_blank" rel="noopener noreferrer">${icon('map', 16)} Apple Maps</a><a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener noreferrer">Google Maps</a></div></section>
    <section class="card"><h3>When to leave <span class="badge">Estimate</span></h3>
      <form data-form="togo-time" data-id="${e.id}" class="grid2"><label class="field"><span>Travel time (min)</span><input type="number" name="travelMin" min="0" value="${esc(t.travelMin || '')}" placeholder="25"></label><label class="field"><span>Buffer (min)</span><input type="number" name="buffer" min="0" value="${esc(t.buffer ?? 20)}"></label><button class="btn sm" style="grid-column:1/-1">Update</button></form>
      ${leave ? `<p style="margin-top:8px">Leave by about <b>${esc(leave)}</b>.</p>` : '<p class="tiny muted" style="margin-top:8px">Enter your travel time from your maps app. Live traffic comes later with a licensed provider.</p>'}</section>
    <section class="card"><h3>Know Before You Go <span class="badge">Your notes</span></h3>
      <form data-form="togo-notes" data-id="${e.id}" class="stack">
        <label class="field"><span>Address</span><input type="text" name="address" value="${esc(t.address || '')}" maxlength="200"></label>
        <label class="field"><span>Parking</span><input type="text" name="parking" value="${esc(t.parking || '')}" maxlength="200" placeholder="e.g. Garage on 5th — check prices on arrival"></label>
        <label class="field"><span>Entrance</span><input type="text" name="entrance" value="${esc(t.entrance || '')}" maxlength="200"></label>
        <label class="field"><span>Bag policy</span><input type="text" name="bagPolicy" value="${esc(t.bagPolicy || '')}" maxlength="200" placeholder="Check the venue's website"></label>
        <button class="btn sm">Save notes</button></form>
      <p class="tiny muted">These are notes you add, not verified facts. We don't promise parking availability or prices.</p></section>
    <section class="card"><h3>Checklist</h3>${(t.checklist || []).map((c, i) => `<div class="task"><input type="checkbox" id="ck${i}"><label for="ck${i}">${esc(c)}</label></div>`).join('')}
      <form data-form="togo-check" data-id="${e.id}" class="row" style="margin-top:8px"><input type="text" name="t" required maxlength="80" placeholder="Add to checklist"><button class="btn sm">Add</button></form></section>
    <p class="tiny muted">Your location is never shared with your partner from here. No GPS tracking.</p>
    <p class="footer-credit">Schedule to Go · a SiteStyles tool</p>
  </main>`;
}

// ================= Actions & forms =================
registerActions({
  'add-goal': () => openSheet(`<h2>New shared goal</h2><form data-form="goal" class="stack"><input type="text" name="title" required maxlength="100" placeholder="Our first home"><select name="kind">${GOAL_KINDS.map((k) => `<option>${k}</option>`).join('')}</select><p class="tiny muted">${esc(me().partnerLabel)} will be asked to accept.</p><button class="btn primary block">Suggest it</button></form>`),
  'accept-goal': (el) => update((s) => { const g = s.goals.find((x) => x.id === el.dataset.id); if (!g.accepted.includes(s.viewer)) g.accepted.push(s.viewer); }),
  'we-did-it': (el) => { update((s) => { const g = s.goals.find((x) => x.id === el.dataset.id); g.done = true; s.memories.push({ id: uid('mem'), title: `We did it: ${g.title}`, date: isoDate(), album: 'Wins', ph: 'ph-trip' }); }); toast('Celebrated! Added to Our Story.'); },
  'goal-pot': (el) => { update((s) => { const g = s.goals.find((x) => x.id === el.dataset.id); const pot = { id: uid('pot'), name: g.title, target: 500, contributions: [] }; s.pots.push(pot); g.potId = pot.id; }); toast('Money Pot created. Set your target in Our Money.'); },
  'goal-plan': (el) => { const g = store.state.goals.find((x) => x.id === el.dataset.id); update((s) => s.projects.push({ id: uid('prj'), name: g.title, created: Date.now(), status: 'active', branches: [{ id: uid('br'), name: 'main', status: 'open', tasks: [] }], milestones: [], comments: [], history: [{ ts: Date.now(), text: 'Created from a shared goal' }] })); go('workflow'); },
  vi: (el) => {
    const op = el.dataset.op; const key = document.getElementById('board').dataset.board;
    update((s) => { const b = s.boards[key]; const it = b.items.find((i) => i.id === selected); if (!it) return;
      if (op === 'bigger') it.w = Math.min(100, it.w + 6); if (op === 'smaller') it.w = Math.max(8, it.w - 6);
      if (op === 'rotl') it.r = (it.r || 0) - 8; if (op === 'rotr') it.r = (it.r || 0) + 8;
      if (op === 'front') it.z = Math.max(...b.items.map((i) => i.z)) + 1; if (op === 'back') it.z = Math.min(...b.items.map((i) => i.z)) - 1;
      if (op === 'del') { b.items = b.items.filter((i) => i.id !== selected); selected = null; } });
  },
  'vi-note': (el) => openSheet(`<h2>Add a note</h2><form data-form="vi-note" data-b="${el.dataset.b}" class="stack"><input type="text" name="t" required maxlength="80" data-autofocus placeholder="Our dream kitchen"><button class="btn primary block">Add</button></form>`),
  'vi-sticker': (el) => openSheet(`<h2>Add a sticker</h2><div class="react-row">${['❤️', '🏡', '✈️', '💍', '🚗', '⌚', '🐶', '👶', '💰', '🌴', '⭐', '🎓'].map((st) => `<button data-act="vi-add-sticker" data-b="${el.dataset.b}" data-s="${st}">${st}</button>`).join('')}</div>`),
  'vi-add-sticker': (el) => { closeSheet(); addItem(el.dataset.b, { kind: 'sticker', text: el.dataset.s, w: 16 }); },
  'share-board': (el) => update((s) => { s.boards[s.viewer].shared = el.checked; }),
  'new-pot': () => openSheet(`<h2>New Money Pot</h2><form data-form="pot" class="stack"><input type="text" name="name" required maxlength="60" placeholder="Engagement ring"><input type="number" name="target" min="1" required placeholder="Target amount"><button class="btn primary block">Create</button></form>`),
  'new-request': () => openSheet(`<h2>Send Some Love request</h2><form data-form="request" class="stack"><input type="number" name="amount" min="1" step="0.01" required placeholder="Amount"><input type="text" name="reason" required maxlength="80" placeholder="Haircut, hair & nails, into the pot…"><p class="tiny muted">${esc(me().partnerLabel)} decides. No pressure, no scores — and no money moves in the app.</p><button class="btn primary block">Ask</button></form>`),
  req: (el) => update((s) => { const r = s.requests.find((x) => x.id === el.dataset.id); r.status = el.dataset.st; notify(r.from, 'Your request got an answer'); }),
  'new-expense': () => openSheet(`<h2>Shared expense</h2><form data-form="expense" class="stack"><input type="text" name="title" required maxlength="60" placeholder="What was it?"><input type="number" name="amount" min="0" step="0.01" required placeholder="Amount">
    <select name="paidBy"><option value="${store.state.viewer}">I paid</option><option value="${partner().id}">${esc(me().partnerLabel)} paid</option></select>
    <label class="field"><span>My share (%)</span><input type="number" name="split" min="0" max="100" value="50"></label><input type="date" name="due"><label class="row small"><input type="checkbox" name="receipt"> I kept the receipt</label><button class="btn primary block">Add</button></form>`),
  settle: (el) => update((s) => { s.expenses.find((x) => x.id === el.dataset.id).status = 'settled'; }),
  'cal-nav': (el) => { const [y, m] = calMonth; const d = new Date(y, m + Number(el.dataset.n), 1); calMonth = [d.getFullYear(), d.getMonth()]; update(() => {}); },
  'cal-view': (el) => { calView = el.dataset.v; update(() => {}); },
  'cal-day': (el) => {
    const d = el.dataset.d; const evs = store.state.events.filter((e) => e.date === d);
    openSheet(`<h2>${esc(fmtDate(d))}</h2>${evs.map(eventCard).join('')}<h3>Plan something</h3>${eventForm({ date: d })}`);
  },
  'new-event': () => openSheet(`<h2>Plan together</h2>${eventForm()}`),
  'edit-event': (el) => openSheet(`<h2>Edit plan</h2>${eventForm(store.state.events.find((e) => e.id === el.dataset.id))}`),
  'del-event': (el) => confirmSheet('Delete this plan?', 'Its photo memory goes with it.', 'Delete', () => update((s) => { s.events = s.events.filter((e) => e.id !== el.dataset.id); }), true),
  'accept-date': (el) => { update((s) => { const e = s.events.find((x) => x.id === el.dataset.id); e.invite.accepted = true; notify(e.invite.by, 'Your date was accepted'); }); toast("It's a date!"); },
  'event-story': (el) => update((s) => { const e = s.events.find((x) => x.id === el.dataset.id); e.inStory = !e.inStory; }),
});

registerForms({
  goal: (f, v) => { update((s) => { s.goals.push({ id: uid('g'), title: v.title.trim(), kind: v.kind, by: s.viewer, shared: true, accepted: [s.viewer], done: false }); notify(partner().id, 'A new goal to dream about'); }); closeSheet(); },
  'vi-note': (f, v) => { closeSheet(); addItem(f.dataset.b, { kind: 'note', text: v.t.trim(), w: 34 }); },
  pot: (f, v) => { update((s) => s.pots.push({ id: uid('pot'), name: v.name, target: Number(v.target), contributions: [] })); closeSheet(); },
  contribute: (f, v) => { update((s) => s.pots.find((p) => p.id === f.dataset.id).contributions.push({ id: uid('c'), by: s.viewer, amount: Number(v.amount), note: v.note, ts: Date.now() })); toast('Recorded (no money moved)'); },
  request: (f, v) => { update((s) => { s.requests.push({ id: uid('rq'), from: s.viewer, to: partner().id, amount: Number(v.amount), reason: v.reason, status: 'asked', ts: Date.now() }); notify(partner().id, 'A little request for you'); }); closeSheet(); },
  expense: (f, v) => { update((s) => s.expenses.push({ id: uid('x'), title: v.title, amount: Number(v.amount), paidBy: v.paidBy, split: s.viewer === 'a' ? Number(v.split) : 100 - Number(v.split), due: v.due, status: 'open', receipt: v.receipt === 'on' })); closeSheet(); },
  wish: (f, v) => update((s) => s.wishlist.push({ id: uid('w'), owner: s.viewer, title: v.t.trim(), link: '' })),
  event: (f, v) => {
    const data = { title: v.title.trim(), date: v.date, time: v.time, place: v.place, kind: v.kind, link: safeUrl(v.link), confirmation: v.confirmation.trim(), notes: v.notes };
    update((s) => {
      if (f.dataset.id) Object.assign(s.events.find((e) => e.id === f.dataset.id), data);
      else { s.events.push({ id: uid('ev'), photo: null, ...data, invite: v.invite === 'on' ? { by: s.viewer, accepted: false } : null }); if (v.invite === 'on') notify(partner().id, 'You have a new invitation'); }
    });
    closeSheet(); toast('Saved to Schedule Up');
  },
  'togo-time': (f, v) => update((s) => { const e = s.events.find((x) => x.id === f.dataset.id); e.toGo = { checklist: [], ...(e.toGo || {}), travelMin: v.travelMin, buffer: v.buffer }; }),
  'togo-notes': (f, v) => { update((s) => { const e = s.events.find((x) => x.id === f.dataset.id); e.toGo = { checklist: [], ...(e.toGo || {}), ...v }; }); toast('Saved'); },
  'togo-check': (f, v) => update((s) => { const e = s.events.find((x) => x.id === f.dataset.id); e.toGo = { checklist: [], ...(e.toGo || {}) }; e.toGo.checklist.push(v.t.trim()); }),
});
