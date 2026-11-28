// Workflow by SiteStyles — full-screen couple workspace with branches.
import { esc, icon, uid, fmtDate, fmtDay, fmtTime, safeUrl, hostOf, registerActions, registerForms } from './util.js';
import { store, me, partner, update, nameFor, notify } from './store.js';
import { openSheet, closeSheet, toast, confirmSheet, go } from './app.js';

const log = (p, text) => p.history.push({ ts: Date.now(), text, by: store.state.viewer });

export function render(id) {
  const s = store.state; const p = id && s.projects.find((x) => x.id === id);
  if (!p) return `<div class="workflow" role="main"><div class="wf-head"><a class="icon-btn" href="#/together" aria-label="Close Workflow">${icon('x')}</a><h1>Workflow</h1><button class="btn sm primary" data-act="wf-new">${icon('plus', 16)} Project</button></div>
    <div class="wf-body"><p class="muted">Build things together — a business, a home plan, a wedding. Branches let you try separate ideas, then merge the best one. Business files stay out of Our Diary.</p>
    <div class="branches">${s.projects.map((x) => { const tasks = x.branches.flatMap((b) => b.tasks); const done = tasks.filter((t) => t.done).length;
      return `<a class="card" href="#/workflow/${x.id}" style="text-decoration:none;color:inherit"><div class="row spread"><h3 style="margin:0">${esc(x.name)}</h3><span class="badge">${esc(x.status)}</span></div><p class="small muted">${x.branches.length} branches · ${done}/${tasks.length} tasks done</p><div class="progress"><i style="width:${tasks.length ? (done / tasks.length) * 100 : 0}%"></i></div></a>`; }).join('') || '<div class="card empty"><p class="muted">No projects yet.</p></div>'}</div>
    <p class="footer-credit">Workflow by SiteStyles · private to the two of you · no outside collaborators in V1</p></div></div>`;
  return `<div class="workflow" role="main"><div class="wf-head"><a class="icon-btn" href="#/workflow" aria-label="All projects">${icon('back')}</a><h1>${esc(p.name)}</h1>${p.status === 'active' ? `<button class="btn sm gold" data-act="wf-complete" data-id="${p.id}">Mark complete</button>` : '<span class="badge live">Complete</span>'}</div>
  <div class="wf-body">
    <div class="row wrap" style="margin-bottom:12px"><button class="btn sm" data-act="wf-branch" data-id="${p.id}">${icon('branch', 16)} New branch</button><button class="btn sm" data-act="wf-milestone" data-id="${p.id}">${icon('target', 16)} Milestone</button><button class="btn sm" data-act="wf-file" data-id="${p.id}">${icon('link', 16)} Add file link</button></div>
    <div class="branches">${p.branches.map((b) => `<section class="card"><div class="row spread"><h3 style="margin:0">${icon('branch', 16)} ${esc(b.name)}</h3><span class="badge">${b.status}</span></div>
      ${b.tasks.map((t) => `<div class="task ${t.done ? 'done' : ''}"><input type="checkbox" data-act="wf-task" data-p="${p.id}" data-b="${b.id}" data-t="${t.id}" ${t.done ? 'checked' : ''} aria-label="Done"><span style="flex:1">${esc(t.title)}<br><span class="tiny muted">${esc(nameFor(t.who))}${t.due ? ' · due ' + esc(fmtDate(t.due)) : ''}${t.review ? ` · ${t.approved ? '✅ approved' : 'needs review'}` : ''}</span></span>${t.review && !t.approved && t.who !== s.viewer ? `<button class="btn sm" data-act="wf-approve" data-p="${p.id}" data-b="${b.id}" data-t="${t.id}">Approve</button>` : ''}</div>`).join('') || '<p class="muted small">No tasks yet.</p>'}
      ${b.status === 'open' ? `<form data-form="wf-task" data-p="${p.id}" data-b="${b.id}" class="stack" style="margin-top:8px"><input type="text" name="title" required maxlength="120" placeholder="Add a task">
        <div class="grid2"><select name="who"><option value="${s.viewer}">Me</option><option value="${partner().id}">${esc(me().partnerLabel)}</option></select><input type="date" name="due"></div><label class="row small"><input type="checkbox" name="review"> Needs review</label><button class="btn sm">Add task</button></form>
        ${b.name !== 'main' ? `<button class="btn sm primary" style="margin-top:8px" data-act="wf-merge" data-p="${p.id}" data-b="${b.id}">Merge into main</button>` : ''}` : ''}</section>`).join('')}</div>
    <div class="grid2" style="margin-top:12px;align-items:start">
      <section class="card"><h3>Milestones</h3>${p.milestones.map((m) => `<div class="task ${m.done ? 'done' : ''}"><input type="checkbox" data-act="wf-ms" data-p="${p.id}" data-m="${m.id}" ${m.done ? 'checked' : ''} aria-label="Done"><span>${esc(m.title)}${m.due ? ` · ${esc(fmtDate(m.due))}` : ''}</span></div>`).join('') || '<p class="muted small">None yet.</p>'}
        <h3 style="margin-top:14px">Files</h3>${(p.files || []).map((f) => `<div class="task">${icon('link', 14)} ${safeUrl(f.url) ? `<a href="${esc(safeUrl(f.url))}" target="_blank" rel="noopener noreferrer">${esc(f.name)}</a>` : esc(f.name)}</div>`).join('') || '<p class="muted small">Link your plans and docs. Encrypted file storage arrives in Phase 3.</p>'}</section>
      <section class="card"><h3>Comments</h3>${p.comments.map((c) => `<div class="q"><b class="small">${esc(nameFor(c.by))}</b> <span class="tiny muted">${esc(fmtDay(c.ts))}</span><div>${esc(c.text)}</div></div>`).join('')}
        <form data-form="wf-comment" data-p="${p.id}" class="row" style="margin-top:8px"><input type="text" name="text" required maxlength="1000" placeholder="Comment"><button class="btn sm">Post</button></form>
        <h3 style="margin-top:14px">History</h3><div class="tiny muted">${p.history.slice().reverse().slice(0, 12).map((h) => `<div>${esc(fmtDay(h.ts))} ${esc(fmtTime(h.ts))} — ${esc(h.text)}</div>`).join('')}</div><p class="tiny muted">History tracks project changes only, never your relationship activity.</p></section>
    </div>
    <p class="footer-credit">Workflow by SiteStyles</p>
  </div></div>`;
}

registerActions({
  'wf-new': () => openSheet(`<h2>New project</h2><form data-form="wf-new" class="stack"><input type="text" name="name" required maxlength="80" placeholder="Our business plan" data-autofocus><button class="btn primary block">Create</button></form>`),
  'wf-branch': (el) => openSheet(`<h2>New branch</h2><p class="muted small">Try a separate idea or version without touching main.</p><form data-form="wf-branch" data-p="${el.dataset.id}" class="stack"><input type="text" name="name" required maxlength="60" placeholder="idea: open a second location" data-autofocus><button class="btn primary block">Create branch</button></form>`),
  'wf-milestone': (el) => openSheet(`<h2>Milestone</h2><form data-form="wf-milestone" data-p="${el.dataset.id}" class="stack"><input type="text" name="title" required maxlength="80"><input type="date" name="due"><label class="row small"><input type="checkbox" name="cal" checked> Add the deadline to Schedule Up</label><button class="btn primary block">Add</button></form>`),
  'wf-file': (el) => openSheet(`<h2>Add a file link</h2><form data-form="wf-file" data-p="${el.dataset.id}" class="stack"><input type="text" name="name" required maxlength="80" placeholder="Business plan v2"><input type="url" name="url" placeholder="https:// (Drive, Dropbox…)"><button class="btn primary block">Add</button></form>`),
  'wf-task': (el) => update((s) => { const p = s.projects.find((x) => x.id === el.dataset.p); const t = p.branches.find((b) => b.id === el.dataset.b).tasks.find((x) => x.id === el.dataset.t); t.done = el.checked; log(p, `${t.done ? 'Completed' : 'Reopened'} “${t.title}”`); }),
  'wf-approve': (el) => update((s) => { const p = s.projects.find((x) => x.id === el.dataset.p); const t = p.branches.find((b) => b.id === el.dataset.b).tasks.find((x) => x.id === el.dataset.t); t.approved = true; log(p, `Approved “${t.title}”`); }),
  'wf-ms': (el) => update((s) => { const p = s.projects.find((x) => x.id === el.dataset.p); const m = p.milestones.find((x) => x.id === el.dataset.m); m.done = el.checked; log(p, `Milestone “${m.title}” ${m.done ? 'reached' : 'reopened'}`); }),
  'wf-merge': (el) => confirmSheet('Merge this branch?', 'Its tasks move into main and the branch is marked merged.', 'Merge', () => update((s) => {
    const p = s.projects.find((x) => x.id === el.dataset.p); const b = p.branches.find((x) => x.id === el.dataset.b); const main = p.branches.find((x) => x.name === 'main');
    main.tasks.push(...b.tasks); b.tasks = []; b.status = 'merged'; log(p, `Merged “${b.name}” into main`);
  })),
  'wf-complete': (el) => confirmSheet('Mark this project complete?', 'You can celebrate it in Our Diary.', 'Complete', () => {
    update((s) => { const p = s.projects.find((x) => x.id === el.dataset.id); p.status = 'complete'; log(p, 'Project completed'); });
    openSheet(`<h2>You did it together 🎉</h2><p class="muted">Want to celebrate in Our Diary? Only the project name is shared — never the files.</p><div class="row"><button class="btn ghost" data-act="close-sheet">Not now</button><button class="btn primary" data-act="wf-celebrate" data-id="${el.dataset.id}">Celebrate</button></div>`);
  }),
  'wf-celebrate': (el) => { const p = store.state.projects.find((x) => x.id === el.dataset.id); update((s) => s.posts.push({ id: uid('pst'), author: s.viewer, type: 'signal', text: `We finished “${p.name}”!`, createdAt: Date.now(), reactions: {}, comments: [], signal: { preset: 'Proud of You', category: 'Win', sticker: '🏆', delivery: 'diary', backs: [] } })); closeSheet(); toast('Celebrated in Our Diary'); },
});

registerForms({
  'wf-new': (f, v) => { const id = uid('prj'); update((s) => s.projects.push({ id, name: v.name.trim(), created: Date.now(), status: 'active', branches: [{ id: uid('br'), name: 'main', status: 'open', tasks: [] }], milestones: [], comments: [], files: [], history: [{ ts: Date.now(), text: 'Project created' }] })); closeSheet(); go('workflow/' + id); },
  'wf-branch': (f, v) => { update((s) => { const p = s.projects.find((x) => x.id === f.dataset.p); p.branches.push({ id: uid('br'), name: v.name.trim(), status: 'open', tasks: [] }); log(p, `Branched “${v.name.trim()}”`); }); closeSheet(); },
  'wf-task': (f, v) => update((s) => { const p = s.projects.find((x) => x.id === f.dataset.p); p.branches.find((b) => b.id === f.dataset.b).tasks.push({ id: uid('t'), title: v.title.trim(), who: v.who, due: v.due, done: false, review: v.review === 'on' }); log(p, `Added “${v.title.trim()}”`); if (v.who !== s.viewer) notify(v.who, 'You have a new Workflow task'); }),
  'wf-milestone': (f, v) => { update((s) => { const p = s.projects.find((x) => x.id === f.dataset.p); p.milestones.push({ id: uid('ms'), title: v.title.trim(), due: v.due, done: false }); log(p, `Milestone “${v.title.trim()}” set`);
    if (v.cal === 'on' && v.due) s.events.push({ id: uid('ev'), title: `${p.name}: ${v.title.trim()}`, date: v.due, time: '', place: '', kind: 'plan', notes: 'Workflow deadline', link: '', confirmation: '', photo: null }); }); closeSheet(); },
  'wf-file': (f, v) => { update((s) => { const p = s.projects.find((x) => x.id === f.dataset.p); (p.files ||= []).push({ name: v.name.trim(), url: safeUrl(v.url) }); log(p, `Linked file “${v.name.trim()}”`); }); closeSheet(); },
  'wf-comment': (f, v) => update((s) => { const p = s.projects.find((x) => x.id === f.dataset.p); p.comments.push({ by: s.viewer, text: v.text.trim(), ts: Date.now() }); }),
});
