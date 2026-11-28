// App shell: router, layout, sheets, toasts and event delegation.
import { esc, icon, avatarHtml, daysSince, fmtDate, actions, forms, registerActions, registerForms } from './util.js';
import { store, load, save, on, me, partner, update, reset } from './store.js';
import * as diary from './diary.js';
import * as chat from './chat.js';
import * as signals from './signals.js';
import * as people from './people.js';
import * as together from './together.js';
import * as plans from './plans.js';
import * as workflow from './workflow.js';

const root = document.getElementById('app');
export { registerActions, registerForms };

// ---------- Routes ----------
const routes = {
  diary: diary.render, chat: chat.render, signals: signals.render,
  together: together.renderDirectory, more: people.renderMore, me: people.renderMe, partner: people.renderPartner,
  settings: people.renderSettings, states: people.renderStates, story: together.renderStory, world: together.renderWorld,
  grow: together.renderGrow, games: together.renderGames, finds: together.renderFinds, music: together.renderMusic, openwhen: together.renderOpenWhen,
  future: plans.renderFuture, vision: plans.renderVision, money: plans.renderMoney, schedule: plans.renderSchedule, togo: plans.renderToGo,
  workflow: workflow.render, notifications: people.renderNotifications,
};
export const NAV = [
  ['diary', 'Our Diary', 'diary'], ['chat', 'Chat', 'chat'], ['signals', 'Signals', 'signal'], ['together', 'Together', 'grid'], ['more', 'Me', 'user'],
];
const navFor = { me: 'more', partner: 'more', settings: 'more', states: 'more', notifications: 'more', story: 'together', world: 'together', grow: 'together', games: 'together', finds: 'together', music: 'together', openwhen: 'together', future: 'together', vision: 'together', money: 'together', schedule: 'together', togo: 'together', workflow: 'together' };

export function parseRoute() {
  const [name, ...rest] = (location.hash.replace(/^#\/?/, '') || 'diary').split('/');
  return { name: routes[name] ? name : 'diary', params: rest.map(decodeURIComponent) };
}
export const go = (path) => { location.hash = '#/' + path; };

// ---------- Layout pieces ----------
export function demoBar() {
  const s = store.state;
  return `<div class="demo-bar" role="note"><span><b>DEMO</b> · fictional couple · saved on this device only</span>
    <button data-act="switch-viewer" aria-label="Switch demo account">Viewing as ${esc(me().name)} ⇄</button></div>
    ${navigator.onLine ? '' : '<div class="offline-bar">You\'re offline. Changes stay on this device and nothing is lost.</div>'}`;
}
export function usHeader({ compact = false } = {}) {
  const s = store.state; const m = me(); const p = partner();
  const unread = s.notifications.filter((n) => n.to === s.viewer && !n.read).length;
  const days = daysSince(s.pair.anniversary);
  return `<header class="top">
    <div class="brand">
      <div><div class="wordmark">Heart <span class="to">to</span> Heart</div><div class="tagline">A Love to Remember</div></div>
      <div class="row"><a class="icon-btn" href="#/notifications" aria-label="Notifications">${icon('bell')}${unread ? `<span class="dot">${unread}</span>` : ''}</a></div>
    </div>
    ${compact ? '' : `<div class="us">
      <a class="avatars" href="#/partner" aria-label="Profiles">${avatarHtml(m)}${avatarHtml(p)}</a>
      <div class="us-text"><h1>${esc(m.name)} & ${esc(p.name)}</h1>
        <p>${s.pair.status ? esc(s.pair.status) : 'Status not set'}${s.pair.anniversary ? ` · since ${esc(fmtDate(s.pair.anniversary))}` : ''}${days != null && days >= 0 ? ` · ${days.toLocaleString()} days` : ''}</p>
        ${p.presence && m.presence && p.online ? `<p class="tiny">● ${esc(m.partnerLabel)} is around</p>` : ''}</div>
    </div>`}
  </header>`;
}
export function pageHead(title, back = '', right = '') {
  return `<div class="page-head">${back ? `<a class="icon-btn" href="#/${back}" aria-label="Back">${icon('back')}</a>` : ''}<h1>${esc(title)}</h1>${right}</div>`;
}
function navHtml(active) {
  return `<nav class="nav" aria-label="Main">${NAV.map(([r, label, ic]) => `<a href="#/${r}" class="${active === r ? 'on' : ''}" ${active === r ? 'aria-current="page"' : ''}>${icon(ic, 24)}<span>${label}</span></a>`).join('')}</nav>`;
}
export const credit = () => '<p class="footer-credit">Heart to Heart · A SiteStyles App Experience</p>';

// ---------- Render ----------
let current = null;
export function render() {
  const s = store.state;
  document.documentElement.dataset.theme = s.pair.theme || 'dark';
  document.documentElement.dataset.bg = s.pair.bg || 'ember';
  document.documentElement.style.setProperty('--custom-bg', s.pair.customBg ? `url(${s.pair.customBg})` : 'none');
  if (!s.paired) { root.innerHTML = demoBarLite() + people.renderUnpaired(); return; }
  const r = parseRoute();
  current = r;
  const active = navFor[r.name] || r.name;
  let body;
  try { body = routes[r.name](...r.params); }
  catch (e) { console.error(e); body = people.errorState('Something went wrong loading this screen.'); }
  root.innerHTML = demoBar() + body + navHtml(active);
  root.querySelectorAll('[data-autofocus]').forEach((el) => el.focus());
  (routes[r.name].after || (() => {}))(...r.params);
  if (r.name === 'chat') chat.afterRender();
  if (r.name === 'vision') plans.afterVision(...r.params);
}
function demoBarLite() { return `<div class="demo-bar"><span><b>DEMO</b> · fictional accounts</span><button data-act="reset-demo">Reset demo</button></div>`; }

// ---------- Sheets & toasts ----------
let sheetCleanup = null;
export function openSheet(html, onMount) {
  closeSheet();
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop'; wrap.id = 'sheet';
  wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap) closeSheet(); });
  document.body.appendChild(wrap);
  const first = wrap.querySelector('[data-autofocus], input, textarea, select, button');
  first && first.focus();
  sheetCleanup = onMount ? onMount(wrap) : null;
}
export function closeSheet() { const el = document.getElementById('sheet'); if (el) { if (typeof sheetCleanup === 'function') sheetCleanup(); el.remove(); } sheetCleanup = null; }
export function toast(msg) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = document.createElement('div'); t.className = 'toast'; t.role = 'status'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}
export function confirmSheet(title, text, okLabel, onOk, danger = false) {
  openSheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="row"><button class="btn ghost" data-act="close-sheet">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" id="confirm-ok">${esc(okLabel)}</button></div>`,
    (w) => { w.querySelector('#confirm-ok').onclick = () => { closeSheet(); onOk(); }; });
}

// ---------- Delegation ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const fn = forms[f.dataset.form];
  if (fn) fn(f, Object.fromEntries(new FormData(f)), e);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

registerActions({
  'close-sheet': () => closeSheet(),
  'switch-viewer': () => { update((s) => { s.viewer = s.viewer === 'a' ? 'b' : 'a'; }); toast(`Now viewing as ${me().name} (demo account switch)`); },
  'reset-demo': () => confirmSheet('Reset the demo?', 'This replaces everything on this device with the fictional sample couple.', 'Reset', () => { reset(); go('diary'); toast('Demo reset'); }, true),
  'go': (el) => go(el.dataset.to),
});

on((type, data) => { if (type === 'change') render(); if (type === 'error') toast(data); });
window.addEventListener('hashchange', () => { closeSheet(); document.querySelectorAll('.toast').forEach((t) => t.remove()); render(); window.scrollTo(0, 0); });
window.addEventListener('online', render); window.addEventListener('offline', render);

// Boot: show a brief loading state, then the app.
root.innerHTML = `<div class="empty" style="padding-top:30vh"><div class="spinner" aria-label="Loading"></div><p class="muted">Opening Our Diary…</p></div>`;
load();
render();
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('/sw.js').catch(() => {});
export { store, save };
