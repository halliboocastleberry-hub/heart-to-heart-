// Local demo store. Everything here is FICTIONAL demo data persisted on this
// device only (localStorage). It is NOT synced, NOT encrypted at rest, and must
// never hold real intimate media. Real accounts live behind /api/v1 (see server/).
import { uid, DAY, isoDate } from './util.js';

const KEY = 'h2h.demo.v1';
let listeners = [];
export const store = { state: null };

function at(dayOffset, h, m) { const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d.getTime(); }

export const PROFILE_QUESTIONS = [
  ['food', 'Favorite food'], ['color', 'Favorite color'], ['music', 'Music that feels like me'], ['hobbies', 'Hobbies & interests'],
  ['loveLanguage', 'My love language(s)'], ['sizes', 'Sizes (for gifts)'], ['wishlist', 'Something on my wish list'],
  ['goal', 'A personal goal I am working on'], ['boundaries', 'A boundary that matters to me'], ['aspiration', 'Someday I want to…'],
  ['comfort', 'What comforts me after a hard day'], ['address', 'Address for gifts (optional)'],
];

export function seed() {
  // The illustrative fictional day from BUILD_SPEC §3, placed on the most recent fully-past evening.
  const base = new Date().getHours() >= 21 ? 0 : -1;
  const A = 'a', B = 'b';
  const p = (author, ts, type, text, extra = {}) => ({ id: uid('pst'), author, type, text, createdAt: ts, editedAt: null, mood: null, reactions: {}, comments: [], ...extra });
  const posts = [
    p(B, at(base - 3, 9, 2), 'note', 'Proud of you for finishing that project. You worked so hard on it.', { reactions: { a: 'heart' } }),
    p(A, at(base - 3, 21, 40), 'song', 'This one reminded me of our first road trip.', { song: { title: 'Our Song (demo link)', artist: 'Add your own link', url: 'https://music.apple.com/' } }),
    // (no entries 2 days ago — empty days are fine)
    p(A, at(base, 7, 10), 'photo', 'Good morning, baby. Go get that money today.', { media: { ph: 'ph-coffee', label: 'Coffee' }, reactions: { b: 'heart' }, mood: '💪 Motivated' }),
    p(B, at(base, 10, 45), 'signal', "In meetings today, but you're on my mind.", { signal: { preset: 'In a Meeting', category: 'Life & availability', sticker: '💭', delivery: 'diary', backs: [{ id: uid('sb'), author: A, text: 'I Feel It Too', ts: at(base, 11, 2) }] } }),
    p(A, at(base, 12, 20), 'poll', 'What should we eat tonight?', { media: { ph: 'ph-lunch', label: 'Lunch' }, poll: { options: [{ text: 'Rice & salmon', votes: [B] }, { text: 'Mashed potatoes & steak', votes: [] }] } }),
    p(B, at(base, 15, 30), 'song', 'This one is for you. Play it on your drive home.', { song: { title: 'Dedicated to You (demo link)', artist: 'Paste a Spotify, Apple Music or YouTube link', url: 'https://open.spotify.com/' }, reactions: { a: 'kiss' } }),
    p(A, at(base, 18, 5), 'voice', 'Voice note', { voice: { seconds: 24, demo: true } }),
    p(A, at(base, 20, 0), 'photo', "Dinner is ready. I don't know where my man is, but he better be on his way.", { media: { ph: 'ph-dinner', label: 'Dinner' }, reactions: { b: 'fire' },
      comments: [{ id: uid('c'), author: B, text: 'Pulling up in 5. Save me the biggest plate.', ts: at(base, 20, 3) }, { id: uid('c'), author: A, text: 'Already did.', ts: at(base, 20, 4) }] }),
  ];
  const evDate = (o) => isoDate(new Date(Date.now() + o * DAY));
  return {
    version: 1, demo: true, viewer: A, paired: true, onboarded: true,
    users: {
      a: { id: A, name: 'Nia', hue: 350, partnerLabel: 'My Man', signature: '— your Nia', mood: '🥰 In love', presence: true, online: true,
        profile: Object.fromEntries(PROFILE_QUESTIONS.map(([k]) => [k, { answer: '', shared: true }])), journal: [], selfCare: ['Morning walk', 'Drink water', 'Read 10 pages'], goals: ['Launch my business site', 'Run a 5K'] },
      b: { id: B, name: 'Marcus', hue: 20, partnerLabel: 'My Lady', signature: '— M', mood: '💪 Motivated', presence: true, online: true,
        profile: Object.fromEntries(PROFILE_QUESTIONS.map(([k]) => [k, { answer: '', shared: true }])), journal: [], selfCare: ['Gym', 'Call Mom'], goals: ['Save for a new car'] },
    },
    pair: { status: 'Dating', anniversary: '2024-04-14', proposal: null, theme: 'dark', bg: 'ember', customBg: null },
    posts, drafts: {},
    messages: [
      { id: uid('m'), author: B, text: 'Can’t wait for tonight.', ts: at(base, 16, 31), readAt: at(base, 16, 40) },
      { id: uid('m'), author: A, text: 'Me either. Wear the black shirt.', ts: at(base, 16, 41), readAt: at(base, 16, 50) },
    ],
    pinnedNote: { author: A, text: 'Date night every Friday. No phones at dinner.' },
    privateSignals: [],
    events: [
      { id: uid('ev'), title: 'Dinner date', date: evDate(-6), time: '19:00', place: 'Our favorite spot', kind: 'date', notes: 'Try the dessert this time.', link: '', confirmation: '', photo: null, memoryId: null },
      { id: uid('ev'), title: 'Weekend getaway', date: evDate(9), time: '09:00', place: 'Beach town', kind: 'trip', notes: 'Pack the speaker.', link: '', confirmation: '', photo: null, memoryId: null,
        toGo: { venue: 'Beach town', address: '', entrance: '', parking: '', bagPolicy: '', buffer: 30, checklist: ['Charge phones', 'Sunscreen', 'Snacks for the road'] } },
      { id: uid('ev'), title: 'Movie night', date: evDate(2), time: '20:30', place: 'Downtown theater', kind: 'date', notes: '', link: '', confirmation: '', photo: null, memoryId: null },
    ],
    memories: [{ id: uid('mem'), title: 'Our first date', date: '2024-04-14', album: 'Firsts', ph: 'ph-dinner', note: 'Where it all started.' }],
    albums: ['Firsts', 'Dates', 'Trips', 'Wins', 'Just Because'],
    goals: [
      { id: uid('g'), title: 'Take a trip together', by: A, shared: true, accepted: [A, B], done: false, potId: null },
      { id: uid('g'), title: 'Cook dinner together every Sunday', by: B, shared: true, accepted: [B], done: false },
    ],
    boards: { a: { shared: false, items: [] }, b: { shared: false, items: [] }, us: { shared: true, items: [
      { id: uid('vi'), kind: 'note', text: 'Our future home', x: 8, y: 8, w: 38, r: -4, z: 1 },
      { id: uid('vi'), kind: 'sticker', text: '🏡', x: 60, y: 10, w: 20, r: 6, z: 2 },
      { id: uid('vi'), kind: 'sticker', text: '✈️', x: 22, y: 46, w: 20, r: -8, z: 3 },
      { id: uid('vi'), kind: 'note', text: 'Trip together', x: 50, y: 52, w: 36, r: 3, z: 4 } ] } },
    expenses: [
      { id: uid('x'), title: 'Groceries', amount: 86.4, paidBy: A, split: 50, due: '', status: 'settled', receipt: false },
      { id: uid('x'), title: 'Concert tickets', amount: 140, paidBy: B, split: 50, due: evDate(5), status: 'open', receipt: false },
    ],
    pots: [{ id: uid('pot'), name: 'Trip together', target: 1200, contributions: [{ id: uid('c'), by: A, amount: 150, ts: at(-10, 12, 0), note: 'First deposit' }, { id: uid('c'), by: B, amount: 200, ts: at(-4, 9, 0), note: '' }] }],
    requests: [{ id: uid('rq'), from: A, to: B, amount: 50, reason: 'Hair & nails before the trip', status: 'asked', ts: at(-1, 13, 0) }],
    wishlist: [{ id: uid('w'), owner: A, title: 'Gold hoop earrings', link: '' }, { id: uid('w'), owner: B, title: 'New running shoes', link: '' }],
    finds: [{ id: uid('f'), by: B, url: 'https://example.com/restaurant', title: 'Rooftop restaurant with a view', kind: 'Restaurant', action: "Let's Go", ts: at(-2, 14, 0) }],
    songs: [{ id: uid('s'), title: 'Our Song', artist: 'Add your link', url: '', by: A, note: 'The one from our first date', ourSong: true }],
    openWhen: [{ id: uid('ow'), from: B, to: A, when: 'Open when you miss me', text: 'Close your eyes and remember that I chose you. I still do, every day.', opened: false }],
    projects: [{ id: uid('prj'), name: 'Our dream home plan', created: at(-12, 10, 0), status: 'active', branches: [
      { id: uid('br'), name: 'main', status: 'open', tasks: [{ id: uid('t'), title: 'Agree on our must-haves', who: A, done: true, due: '' }, { id: uid('t'), title: 'Check credit scores together', who: B, done: false, due: evDate(14) }] },
      { id: uid('br'), name: 'idea: buy a duplex', status: 'open', tasks: [{ id: uid('t'), title: 'Research rental income', who: B, done: false, due: '' }] } ],
      milestones: [{ id: uid('ms'), title: 'Down payment plan ready', due: evDate(30), done: false }], comments: [], history: [{ ts: at(-12, 10, 0), text: 'Project created' }] }],
    notifications: [],
    settings: { a: { readReceipts: true, notifyGeneric: true, quietStart: '22:00', quietEnd: '07:00', spark: true }, b: { readReceipts: true, notifyGeneric: true, quietStart: '23:00', quietEnd: '06:30', spark: true } },
    starterAnswers: [],
  };
}

export function load() {
  try { const raw = localStorage.getItem(KEY); store.state = raw ? JSON.parse(raw) : seed(); }
  catch { store.state = seed(); }
  return store.state;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store.state)); return true; }
  catch (e) { emit('error', 'This device is out of space for the demo. Try removing a large photo.'); return false; }
}
export function update(fn) { fn(store.state); save(); emit('change'); }
export function reset() { store.state = seed(); save(); emit('change'); }
export function on(fn) { listeners.push(fn); }
function emit(type, data) { listeners.forEach((l) => l(type, data)); }

export const me = () => store.state.users[store.state.viewer];
export const partner = () => store.state.users[store.state.viewer === 'a' ? 'b' : 'a'];
export const userById = (id) => store.state.users[id];
export const isMine = (authorId) => authorId === store.state.viewer;
export function notify(to, text) { store.state.notifications.unshift({ id: uid('n'), to, text, ts: Date.now(), read: false }); }
// What the viewer calls the author: "You" or their custom partner label/nickname.
export function nameFor(id) { return id === store.state.viewer ? 'You' : (me().partnerLabel || userById(id).name); }
