'use strict';
/* Bloom Planner — habits that grow into a night garden, plus sleep, water, meals,
   workout, mood, budget, reading and calendar. All data stays on this Mac. */

// ---------------------------------------------------------------- utils
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const todayKey = () => dkey(new Date());
const mkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const mkDate = mk => { const [y, m] = mk.split('-').map(Number); return new Date(y, m - 1, 1); };
const addMonths = (mk, n) => { const d = mkDate(mk); d.setMonth(d.getMonth() + n); return mkey(d); };
const daysIn = mk => { const d = mkDate(mk); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const longDate = d => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
const shortDate = d => `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
const monthName = mk => { const d = mkDate(mk); return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmtMin = m => { m = Math.floor(m); return m >= 60 ? `${Math.floor(m / 60)}h ${pad(m % 60)}m` : `${m}m`; };
const fmtHours = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h ${pad(m % 60)}m`; };
const fmtClock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
const cleanCur = c => String(c || '').replace(/[0-9\s.,\-+]/g, '').slice(0, 3) || '₹';
const curSym = () => cleanCur(S.currency);
const money = n => `${curSym()}${Math.round(n).toLocaleString('en-IN')}`;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashHue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }

// ---------------------------------------------------------------- icons
const ICONS = {
  water: '<path d="M12 3c3 4 6 7.2 6 10.5A6 6 0 0 1 6 13.5C6 10.2 9 7 12 3z"/>',
  dumbbell: '<path d="M6 7v10M3.5 9.5v5M18 7v10M20.5 9.5v5M6 12h12"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  lotus: '<path d="M12 20c-4 0-8-2-9-6 3 0 6 1 9 4 3-3 6-4 9-4-1 4-5 6-9 6z"/><path d="M12 18c-2-3-2-7 0-11 2 4 2 8 0 11z"/>',
  book: '<path d="M4 19V5.5A2.5 2.5 0 0 1 6.5 3H20v14H6.5A2.5 2.5 0 0 0 4 19.5 2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  run: '<circle cx="13.5" cy="4.5" r="1.8"/><path d="M8 21l3-6 3 2v4M11 15l1-5 4 3h3M12 10l-3 1-2 3"/>',
  phoneoff: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M3 3l18 18"/>',
  leaf: '<path d="M5 19C5 10 10 5 20 4c-1 10-6 15-15 15z"/><path d="M5 19l8-8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  flame: '<path d="M12 21c-4 0-7-2.7-7-6.5 0-3 2-5 3.5-6.5.3 2 1.3 3 2.5 3.5C11 8 12 5 14 3c.5 3 5 5.5 5 11 0 4-3 7-7 7z" fill="currentColor" stroke="none"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  chevL: '<path d="M15 6l-6 6 6 6"/>', chevR: '<path d="M9 6l6 6-6 6"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  meal: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 4-3 7h3v11"/>',
  cart: '<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  bus: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M7.5 20v-3M16.5 20v-3"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5v5l4-2.5z"/>',
  health: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  dots: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  report: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-35 12 12)"/><path d="M9.5 8.5l5 7"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M3 9h18M12 9c-2-4-6-4-6-1.5S10 9 12 9zM12 9c2-4 6-4 6-1.5S14 9 12 9z"/>',
};
const icon = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ICONS.sparkle}</svg>`;
const HABIT_ICONS = ['water', 'dumbbell', 'moon', 'lotus', 'book', 'laptop', 'pen', 'run', 'phoneoff', 'leaf', 'sun', 'meal', 'coffee', 'music', 'pill', 'sparkle'];
const COLORS = ['#6fc3f0', '#ff9f7a', '#a99cf5', '#8fd3a6', '#e8c95a', '#8fa8ff', '#ffb3c7', '#7fd6d0', '#d8a2f0', '#f0a35e'];
const MOODS = ['Awful', 'Low', 'Okay', 'Good', 'Great'];
const moodFace = (m, s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/><path d="M8 15.2 Q12 ${15.2 + (m - 2) * 1.5} 16 15.2"/></svg>`;
const WORKOUTS = ['Gym', 'Cardio', 'Yoga', 'Sports', 'Walk', 'Home', 'Rest day'];
const MEALS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snacks', 'Snacks']];

// ---------------------------------------------------------------- state
function defaults() {
  return {
    v: 1, name: '', theme: 'forest', currency: '₹', carry: true, reportSeen: '',
    habits: [
      { id: 'water', name: 'Drink water', icon: 'water', type: 'count', goal: 8, step: 1, unit: 'glasses', color: '#6fc3f0', link: 'water' },
      { id: 'gym', name: 'Gym / workout', icon: 'dumbbell', type: 'timer', goal: 45, unit: 'min', color: '#ff9f7a', link: 'workout' },
      { id: 'sleep', name: 'Sleep', icon: 'moon', type: 'sleep', goal: 8, unit: 'hours', color: '#a99cf5', link: 'sleep' },
      { id: 'meals', name: 'Healthy meals', icon: 'meal', type: 'count', goal: 3, step: 1, unit: 'meals', color: '#f0a35e', link: 'meals' },
      { id: 'read', name: 'Read', icon: 'book', type: 'count', goal: 20, step: 5, unit: 'pages', color: '#e8c95a', link: 'read' },
      { id: 'study', name: 'Study', icon: 'laptop', type: 'timer', goal: 120, unit: 'min', color: '#8fa8ff' },
      { id: 'meditate', name: 'Meditation', icon: 'lotus', type: 'timer', goal: 10, unit: 'min', color: '#8fd3a6' },
      { id: 'walk', name: 'Walk 8k steps', icon: 'run', type: 'check', goal: 1, color: '#7fd6d0' },
      { id: 'nophone', name: 'No phone after 11', icon: 'phoneoff', type: 'check', goal: 1, color: '#d8a2f0' },
    ],
    logs: {}, sleep: {}, moods: {}, notes: {}, meals: {}, workouts: {},
    months: {}, expenses: [], books: [], events: [], timer: null,
    cats: [
      { id: 'food', name: 'Food', icon: 'meal', color: '#f0a35e' }, { id: 'travel', name: 'Travel', icon: 'bus', color: '#6fc3f0' },
      { id: 'shopping', name: 'Shopping', icon: 'cart', color: '#d8a2f0' }, { id: 'bills', name: 'Bills & recharge', icon: 'bolt', color: '#e8c95a' },
      { id: 'fun', name: 'Fun', icon: 'film', color: '#8fd3a6' }, { id: 'study', name: 'Study', icon: 'book', color: '#8fa8ff' },
      { id: 'health', name: 'Health', icon: 'health', color: '#ff8f8f' }, { id: 'gifts', name: 'Gifts', icon: 'gift', color: '#ffb3c7' },
      { id: 'other', name: 'Other', icon: 'dots', color: '#a8b3ab' },
    ],
  };
}
let S = (() => {
  let d = window.__BLOOM_DATA__;
  if (!d) { try { d = JSON.parse(localStorage.getItem('bloom') || 'null'); } catch (e) { d = null; } }
  const base = defaults();
  if (!d || typeof d !== 'object') return base;
  for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
  return d;
})();
const native = (name, body) => { try { const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers[name]; if (h) { h.postMessage(body); return true; } } catch (e) { } return false; };
function save() { const json = JSON.stringify(S); if (!native('store', json)) { try { localStorage.setItem('bloom', json); } catch (e) { } } }

let view = 'today';
let sel = todayKey();
if (S.currency !== cleanCur(S.currency)) { S.currency = cleanCur(S.currency); setTimeout(save, 0); }
let budgetMonth = mkey(new Date());
let calMonth = mkey(new Date());
let calSel = todayKey();
let bookTab = 'reading';

// ---------------------------------------------------------------- habit maths
const habit = id => S.habits.find(h => h.id === id);
const linked = l => S.habits.find(h => h.link === l);
const rawVal = (id, k) => (S.logs[k] && S.logs[k][id]) || 0;
function setVal(id, v, k = sel) { (S.logs[k] = S.logs[k] || {})[id] = Math.max(0, Math.round(v * 1000) / 1000); }
function mealsCount(k) { const m = S.meals[k] || {}; return MEALS.filter(([id]) => m[id] && m[id].on).length; }
function sleepHoursOf(k) {
  const s = S.sleep[k]; const b = toMin(s && s.bed), w = toMin(s && s.wake);
  if (b == null || w == null) return null;
  return (((w - b) % 1440) + 1440) % 1440 / 60;
}
function liveVal(h, k = sel) {
  if (h.link === 'meals') return mealsCount(k);
  if (h.type === 'sleep') { const s = sleepHoursOf(k); return s != null ? s : rawVal(h.id, k); }
  let v = rawVal(h.id, k);
  const t = S.timer;
  if (t && t.hid === h.id && t.date === k) v += (Date.now() - t.start) / 60000;
  return v;
}
const goalOf = h => (h.type === 'check' ? 1 : (+h.goal || 1));
const pct = (h, k = sel) => clamp(liveVal(h, k) / goalOf(h), 0, 1);
const isDone = (h, k = sel) => liveVal(h, k) >= goalOf(h) - (h.type === 'sleep' ? 0.25 : 1e-9);
function streak(h) {
  let d = new Date(); if (!isDone(h, dkey(d))) d = addDays(d, -1);
  let n = 0; while (n < 2000 && isDone(h, dkey(d))) { n++; d = addDays(d, -1); }
  return n;
}
function bestStreak(h) {
  let best = 0, cur = 0, d = addDays(new Date(), -365);
  for (let i = 0; i <= 365; i++) { if (isDone(h, dkey(d))) { cur++; best = Math.max(best, cur); } else cur = 0; d = addDays(d, 1); }
  return best;
}
const dayScore = k => S.habits.length ? S.habits.reduce((a, h) => a + pct(h, k), 0) / S.habits.length : 0;
const bloomCount = k => S.habits.filter(h => isDone(h, k)).length;
function fmtVal(h, k = sel) {
  const v = liveVal(h, k);
  if (h.type === 'timer') return `${fmtMin(v)} / ${fmtMin(h.goal)}`;
  if (h.type === 'sleep') return v ? `${fmtHours(v)} / ${h.goal}h` : `Tap to log · goal ${h.goal}h`;
  if (h.type === 'check') return v >= 1 ? 'Done' : 'Not yet';
  return `${Math.floor(v)} / ${h.goal} ${h.unit || ''}`.trim();
}

// ---------------------------------------------------------------- money maths
const monthExp = mk => S.expenses.filter(e => e.date.startsWith(mk));
const spentIn = mk => monthExp(mk).reduce((a, e) => a + (+e.amount || 0), 0);
const moneyIn = mk => { const m = S.months[mk]; return m ? (+m.start || 0) + (+m.carried || 0) : 0; };
const leftIn = mk => moneyIn(mk) - spentIn(mk);
const goalIn = mk => { const m = S.months[mk]; return m ? Math.max(0, +m.goal || 0) : 0; };
const goalChips = () => `<div class="goal-chips">${[10, 20, 30, 50].map(p => `<button type="button" class="wtype" data-act="goal-pct" data-p="${p}">${p}%</button>`).join('')}</div>`;
const cat = id => S.cats.find(c => c.id === id) || S.cats[S.cats.length - 1];

// ---------------------------------------------------------------- side nav
const NAV = [['today', 'home', 'Today'], ['habits', 'grid', 'Habits'], ['workout', 'dumbbell', 'Workout'], ['sleep', 'moon', 'Sleep'], ['budget', 'wallet', 'Budget'],
  ['reading', 'book', 'Reading'], ['calendar', 'calendar', 'Calendar'], ['settings', 'sliders', 'Settings']];
function renderSide() {
  $('#side').innerHTML = `<div class="brand" title="Bloom Planner">${icon('leaf', 22)}</div>
    ${NAV.map(([v, ic, l]) => `<button class="nav-btn ${view === v ? 'on' : ''}" data-act="nav" data-view="${v}">${icon(ic, 20)}<span>${l}</span></button>`).join('')}
    <div class="spacer"></div>
    <button class="nav-btn" data-act="theme" title="Switch theme">${icon(S.theme === 'forest' ? 'sun' : 'moon', 20)}<span>${S.theme === 'forest' ? 'Mist' : 'Forest'}</span></button>`;
}

// ---------------------------------------------------------------- scene
function sceneSVG() {
  const mist = S.theme === 'mist';
  const R = rng(42);
  const sky = mist ? [['#9db2b1', 0], ['#c2d0cb', .5], ['#dde5dd', .84], ['#e9eee6', 1]] : [['#03070d', 0], ['#081420', .42], ['#10292a', .8], ['#1b3f31', 1]];
  const treeFar = mist ? '#9aaea5' : '#0a1915', treeNear = mist ? '#82988d' : '#06110d';
  const field = mist ? ['#b9cab2', '#a1b79a'] : ['#0f281c', '#0a1912'];
  let s = `<svg class="scene" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice"><defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${sky.map(([c, o]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>
    <linearGradient id="field" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${field[0]}"/><stop offset="1" stop-color="${field[1]}"/></linearGradient>
    <radialGradient id="moonglow"><stop offset="0" stop-color="${mist ? '#ffffff' : '#fff6d8'}" stop-opacity="${mist ? .7 : .55}"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
    <linearGradient id="shoot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <filter id="gl" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3.2"/></filter>
    </defs><rect width="1200" height="320" fill="url(#sky)"/>`;
  const nStars = mist ? 26 : 110;
  for (let i = 0; i < nStars; i++) {
    const x = R() * 1200, y = R() * 220, r = .5 + R() * (mist ? .9 : 1.4);
    s += `<circle class="tw" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" style="animation-delay:${(-R() * 4).toFixed(2)}s;animation-duration:${(2.5 + R() * 3).toFixed(2)}s;${mist ? 'opacity:.5' : ''}"/>`;
  }
  // moon
  s += `<circle class="moon-glow" cx="930" cy="96" r="125" fill="url(#moonglow)"/>
    <circle cx="930" cy="96" r="48" fill="${mist ? '#f7f8f3' : '#fbf3da'}"/>
    <circle cx="912" cy="84" r="9" fill="${mist ? '#e3e7df' : '#eadfbd'}" opacity=".8"/><circle cx="948" cy="110" r="12" fill="${mist ? '#e3e7df' : '#eadfbd'}" opacity=".7"/>
    <circle cx="944" cy="76" r="5" fill="${mist ? '#e3e7df' : '#eadfbd'}" opacity=".8"/><circle cx="917" cy="116" r="4" fill="${mist ? '#e3e7df' : '#eadfbd'}" opacity=".7"/>`;
  // shooting stars
  const shoots = mist ? 1 : 3;
  for (let i = 0; i < shoots; i++) {
    const x = 380 + R() * 650, y = 20 + R() * 60;
    s += `<line class="shoot" x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x - 170).toFixed(0)}" y2="${(y + 75).toFixed(0)}" stroke="url(#shoot)" stroke-width="1.7" stroke-linecap="round" style="--d:${(7 + i * 3.5).toFixed(1)}s;--dl:${(-i * 2.7).toFixed(1)}s"/>`;
  }
  // far tree line
  const pine = (x, b, h, w, fill) => `<path d="M${x} ${b - h} L${x + w * .5} ${b - h * .45} L${x + w * .25} ${b - h * .45} L${x + w * .62} ${b} L${x - w * .62} ${b} L${x - w * .25} ${b - h * .45} L${x - w * .5} ${b - h * .45} Z" fill="${fill}"/>`;
  s += `<path d="M0 232 C200 222 420 236 640 228 S1000 222 1200 232 V320 H0Z" fill="${treeFar}"/>`;
  for (let x = -10; x < 1220; x += 13 + R() * 14) { const h = 26 + R() * 46; s += pine(x, 236, h, h * .46, treeFar); }
  // fog bands
  const fogA = mist ? .5 : .05;
  for (let j = 0; j < 2; j++) {
    s += `<g class="fog" style="--d:${j ? 95 : 70}s">`;
    for (let rep = 0; rep < 2; rep++) for (let i = 0; i < 5; i++) {
      s += `<ellipse cx="${rep * 1200 + i * 260 + j * 120}" cy="${238 + j * 14}" rx="${220 + j * 40}" ry="${14 + j * 6}" fill="#fff" opacity="${fogA}"/>`;
    }
    s += `</g>`;
  }
  // near trees on the sides
  for (let x = -20; x < 230; x += 20 + R() * 18) { const h = 70 + R() * 70; s += pine(x, 262, h, h * .48, treeNear); }
  for (let x = 1010; x < 1230; x += 20 + R() * 18) { const h = 70 + R() * 70; s += pine(x, 262, h, h * .48, treeNear); }
  // field
  s += `<path d="M0 250 C280 238 560 258 860 246 S1120 242 1200 250 V320 H0Z" fill="url(#field)"/>`;
  for (let i = 0; i < 120; i++) {
    const x = R() * 1200, y = 258 + R() * 62, h = 4 + R() * 8;
    s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q${(R() * 4 - 2).toFixed(1)} ${(-h / 2).toFixed(1)} ${(R() * 4 - 2).toFixed(1)} ${(-h).toFixed(1)}" stroke="${mist ? '#8fa688' : '#1d3a28'}" stroke-width="1.2" fill="none"/>`;
  }
  s += `<g id="garden">${gardenHTML(true)}</g>`;
  // fireflies
  const flies = mist ? 10 : 30;
  for (let i = 0; i < flies; i++) {
    const x = R() * 1200, y = 150 + R() * 160;
    s += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><g class="fly" style="--x:${(R() * 60 - 30).toFixed(0)}px;--y:${(-R() * 40).toFixed(0)}px;--d:${(5 + R() * 7).toFixed(1)}s;--dl:${(-R() * 8).toFixed(1)}s">
      <circle r="5" fill="#e9f59a" opacity="${mist ? .35 : .45}" filter="url(#gl)"/><circle r="1.6" fill="#f6ffc2"/></g></g>`;
  }
  return s + '</svg>';
}

const prevStage = {};
let gardenSig = '';
function flowerPos(n) {
  const R = rng(7);
  return Array.from({ length: n }, (_, i) => ({ x: n === 1 ? 600 : 250 + i * (720 / (n - 1)) + (R() - .5) * 26, y: 284 + (i % 2) * 18 + R() * 10 }));
}
function gardenHTML(fresh) {
  const pos = flowerPos(S.habits.length);
  const parts = S.habits.map((h, i) => {
    const p = pct(h), done = isDone(h), st = streak(h);
    const stage = done ? 'bloom' : p > 0 ? 'bud' : 'sprout';
    const H = stage === 'sprout' ? 16 : 38 + p * 30 + Math.min(st, 14) * 2.2 + (done ? 8 : 0);
    const changed = !fresh && prevStage[h.id] && prevStage[h.id] !== stage;
    prevStage[h.id] = stage;
    const { x, y } = pos[i], c = h.color;
    let head = '';
    if (stage === 'bud') head = `<g transform="translate(0,${(-H).toFixed(1)})"><g class="${changed ? 'bloomin' : ''}"><ellipse rx="5.5" ry="8.5" fill="${c}"/><path d="M-5 3 Q0 -2 5 3" stroke="#5f9d72" stroke-width="2" fill="none"/></g></g>`;
    if (stage === 'bloom') {
      let petals = ''; for (let k = 0; k < 7; k++) petals += `<ellipse cx="0" cy="-10" rx="5.6" ry="9.5" fill="${c}" transform="rotate(${k * 360 / 7})"/>`;
      head = `<g transform="translate(0,${(-H).toFixed(1)})"><circle class="petal-glow" r="20" fill="${c}" filter="url(#gl)"/><g class="${changed ? 'bloomin' : ''}">${petals}<circle r="5" fill="#fff4c9"/></g></g>`;
    }
    const leaf = stage === 'sprout'
      ? `<ellipse cx="-5" cy="-12" rx="6" ry="2.8" fill="#6fae7f" transform="rotate(-35 -5 -12)"/><ellipse cx="5" cy="-14" rx="6" ry="2.8" fill="#6fae7f" transform="rotate(35 5 -14)"/>`
      : `<ellipse cx="-6" cy="${(-H * .35).toFixed(1)}" rx="7" ry="2.8" fill="#6fae7f" transform="rotate(-30 -6 ${(-H * .35).toFixed(1)})"/><ellipse cx="6" cy="${(-H * .58).toFixed(1)}" rx="7" ry="2.8" fill="#6fae7f" transform="rotate(30 6 ${(-H * .58).toFixed(1)})"/>`;
    return { sig: `${stage}${Math.round(H)}${c}`, svg: `<g class="flower" transform="translate(${x.toFixed(1)},${y.toFixed(1)})" data-act="flower" data-hid="${h.id}"><title>${esc(h.name)} · ${esc(fmtVal(h))}</title>
      <g class="sway" style="animation-delay:${(-i * .7).toFixed(1)}s"><g class="${changed ? 'growin' : ''}">
      <path d="M0 0 Q6 ${(-H / 2).toFixed(1)} 0 ${(-H).toFixed(1)}" stroke="#5f9d72" stroke-width="2.4" fill="none" stroke-linecap="round"/>${leaf}${head}</g></g></g>` };
  });
  gardenSig = parts.map(p => p.sig).join('|');
  return parts.map(p => p.svg).join('');
}
function refreshGarden() {
  const g = $('#garden'); if (!g) return;
  const before = gardenSig;
  const html = gardenHTML(false);
  if (gardenSig !== before) g.innerHTML = html;
}

// ---------------------------------------------------------------- today
function greeting() { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Good night'; }
function dayDots() {
  let out = '';
  for (let i = 13; i >= 0; i--) {
    const k = dkey(addDays(new Date(), -i));
    out += `<button class="day-dot ${k === sel ? 'sel' : ''} ${i === 0 ? 'today' : ''}" data-act="day" data-k="${k}" style="--s:${dayScore(k).toFixed(2)}" title="${shortDate(parseKey(k))} · ${bloomCount(k)} in bloom"></button>`;
  }
  return out;
}
function sprig(p, done, c) {
  if (done) return `<svg class="sprig" width="22" height="30" viewBox="0 0 22 30"><path d="M11 30 V14" stroke="#6fae7f" stroke-width="1.8"/><g transform="translate(11 10)">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-5" rx="3" ry="5" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="2.4" fill="#fff4c9"/></g></svg>`;
  if (p > 0) return `<svg class="sprig" width="22" height="30" viewBox="0 0 22 30"><path d="M11 30 V${(26 - p * 10).toFixed(0)}" stroke="#6fae7f" stroke-width="1.8"/><ellipse cx="11" cy="${(23 - p * 10).toFixed(0)}" rx="3.5" ry="5" fill="${c}" opacity=".85"/></svg>`;
  return `<svg class="sprig" width="22" height="30" viewBox="0 0 22 30"><path d="M11 30 V24" stroke="#6fae7f" stroke-width="1.8"/><ellipse cx="8" cy="23" rx="3.5" ry="1.8" fill="#6fae7f" transform="rotate(-30 8 23)"/><ellipse cx="14" cy="22" rx="3.5" ry="1.8" fill="#6fae7f" transform="rotate(30 14 22)"/></svg>`;
}
const RC = 2 * Math.PI * 15;
const waveSVG = p => (p > 0 && p < 1 ? `<svg class="wave" viewBox="0 0 200 10" preserveAspectRatio="none"><path d="M0 10 V5 Q12.5 0 25 5 T50 5 T75 5 T100 5 T125 5 T150 5 T175 5 T200 5 V10Z"/></svg>` : '');
function tileActs(h) {
  const running = S.timer && S.timer.hid === h.id && S.timer.date === sel;
  const minus = (h.type === 'count' && h.link !== 'meals') || h.type === 'timer' ? `<button class="icon-btn hov" data-act="tile-minus" data-hid="${h.id}" title="Less">${icon('minus', 13)}</button>` : '';
  const edit = `<button class="icon-btn hov" data-act="tile-edit" data-hid="${h.id}" title="Set exact value">${icon('pen', 12)}</button>`;
  const play = h.type === 'timer' && sel === todayKey() ? `<button class="icon-btn play ${running ? 'running' : ''}" data-act="timer" data-hid="${h.id}" title="${running ? 'Pause' : 'Start'} timer">${icon(running ? 'pause' : 'play', 13)}</button>` : '';
  return minus + edit + play;
}
function tileHTML(h) {
  const p = pct(h), done = isDone(h);
  return `<div class="tile ${done ? 'done' : ''}" data-act="tile" data-hid="${h.id}" style="--c:${h.color};--p:${p.toFixed(3)}">
    <div class="fill">${waveSVG(p)}</div>
    <div class="top"><div class="ring"><svg class="r" viewBox="0 0 36 36"><circle class="trk" cx="18" cy="18" r="15"/><circle class="val" cx="18" cy="18" r="15" style="stroke-dasharray:${RC.toFixed(2)};stroke-dashoffset:${(RC * (1 - p)).toFixed(2)}"/></svg><span class="ri">${icon(done ? 'check' : h.icon, 15)}</span></div>
    <div class="streak">${icon('flame', 13)}<span>${streak(h)}</span></div></div>
    <div class="acts">${tileActs(h)}</div>
    <div class="name">${esc(h.name)}</div><div class="sub">${esc(fmtVal(h))}</div>
    <span class="sp">${sprig(p, done, h.color)}</span></div>`;
}
let lastDone = {};
function snapshotDone() { lastDone = {}; S.habits.forEach(h => { lastDone[sel + h.id] = isDone(h); }); }

function sleepCard(anim) {
  const h = S.habits.find(x => x.type === 'sleep');
  const s = S.sleep[sel] || {};
  const hrs = h ? liveVal(h) : sleepHoursOf(sel);
  const b = toMin(s.bed), w = toMin(s.wake);
  let seg = '';
  if (b != null && w != null) {
    const start = ((b - 1080) % 1440 + 1440) % 1440, dur = ((w - b) % 1440 + 1440) % 1440;
    seg = `<div class="seg2" style="left:${(start / 1080 * 100).toFixed(1)}%;width:${(Math.min(dur, 1080 - start) / 1080 * 100).toFixed(1)}%"></div>`;
  }
  const goal = h ? +h.goal : 8;
  let bars = '', lbls = '';
  for (let i = 6; i >= 0; i--) {
    const k = dkey(addDays(parseKey(sel), -i));
    const v = h ? liveVal(h, k) : (sleepHoursOf(k) || 0);
    bars += `<div class="b ${v >= goal - .25 ? 'good' : ''}" style="height:${(clamp(v / 12, 0, 1) * 100).toFixed(0)}%" title="${shortDate(parseKey(k))}: ${v ? fmtHours(v) : 'no log'}"></div>`;
    lbls += `<span>${DAYS[parseKey(k).getDay()][0]}</span>`;
  }
  return `<section class="card ${anim ? 'rise' : ''}" id="c-sleep" style="--i:2">
    <div class="sec-head"><h3 class="sec-title">${icon('moon', 16)} Last night</h3><button class="btn ghost small" data-act="sleep-open" data-k="${sel}">${s.bed ? 'Edit' : 'Log sleep'}</button></div>
    <div class="row"><div class="big-num" style="text-align:left;margin:0">${hrs ? fmtHours(hrs) : '—'}</div>
      <div class="small muted">${s.bed ? `bed ${s.bed} → wake ${s.wake}${s.q ? ` · ${['', 'Poor', 'Meh', 'Okay', 'Good', 'Great'][s.q]} sleep` : ''}` : 'Tap “Log sleep” to add your bedtime and wake time'}</div></div>
    <div class="sleep-line">${seg}</div>
    <div class="sleep-ticks"><span>6pm</span><span>9pm</span><span>12am</span><span>3am</span><span>6am</span><span>9am</span><span>12pm</span></div>
    <div class="mini-bars"><div class="goal" style="bottom:${(goal / 12 * 100).toFixed(0)}%"></div>${bars}</div><div class="mini-lbl">${lbls}</div>
  </section>`;
}
function waterCard(anim) {
  const h = linked('water'); if (!h) return '';
  const v = Math.floor(liveVal(h)), n = clamp(Math.round(h.goal), 1, 14);
  let cups = '';
  for (let i = 0; i < n; i++) {
    const on = i < v;
    cups += `<button class="cup ${on ? 'on' : ''}" data-act="cup" data-n="${i + 1}" title="${i + 1} ${h.unit || ''}"><svg width="30" height="38" viewBox="0 0 30 38">
      <clipPath id="cl${i}"><path d="M4 4 L26 4 L23 35 L7 35 Z"/></clipPath>
      <rect class="water" clip-path="url(#cl${i})" x="0" y="${on ? 9 : 36}" width="30" height="${on ? 27 : 0}"/>
      <path class="glass" d="M4 4 L26 4 L23 35 L7 35 Z"/></svg></button>`;
  }
  return `<section class="card ${anim ? 'rise' : ''}" id="c-water" style="--i:3">
    <div class="sec-head"><h3 class="sec-title">${icon('water', 16)} Water</h3><span class="small muted">${v} of ${h.goal} ${esc(h.unit || '')}</span></div>
    <div class="cups">${cups}</div></section>`;
}
function moodCard(anim) {
  const m = S.moods[sel];
  return `<section class="card ${anim ? 'rise' : ''}" id="c-mood" style="--i:4">
    <div class="sec-head"><h3 class="sec-title">${icon('sparkle', 16)} How are you feeling?</h3></div>
    <div class="moods">${MOODS.map((l, i) => `<button class="mood ${m === i + 1 ? 'on' : ''}" data-act="mood" data-m="${i + 1}">${moodFace(i, 26)}<span>${l}</span></button>`).join('')}</div>
    <textarea class="input" id="note" placeholder="A few words about today…">${esc(S.notes[sel] || '')}</textarea></section>`;
}
function planCard(anim) {
  const evs = S.events.filter(e => e.date === sel).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  return `<section class="card ${anim ? 'rise' : ''}" id="c-plan" style="--i:5">
    <div class="sec-head"><h3 class="sec-title">${icon('calendar', 16)} Plan for the day</h3></div>
    ${evs.length ? evs.map(e => `<div class="ev"><span class="dot" style="background:${e.color}"></span><span class="t">${e.time || 'all day'}</span><span class="grow">${esc(e.title)}</span><button class="icon-btn x" data-act="ev-del" data-id="${e.id}">${icon('x', 12)}</button></div>`).join('') : '<div class="small muted">Nothing planned yet.</div>'}
    <form class="inline-form" data-form="event-quick"><input class="input" name="time" type="time" style="width:108px"><input class="input" name="title" placeholder="Add a plan…" required><button class="icon-btn" style="height:auto;width:38px">${icon('plus', 15)}</button></form></section>`;
}
function mealsCard(anim) {
  const m = S.meals[sel] || {};
  return `<section class="card ${anim ? 'rise' : ''}" id="c-meals" style="--i:3">
    <div class="sec-head"><h3 class="sec-title">${icon('meal', 16)} Meals</h3><span class="small muted">${mealsCount(sel)} of 4</span></div>
    ${MEALS.map(([id, l]) => { const x = m[id] || {}; return `<div class="meal-row"><button class="tick ${x.on ? 'on' : ''}" data-act="meal-tick" data-meal="${id}">${icon('check', 14)}</button><span>${l}</span>
      <input class="input" data-meal-text="${id}" value="${esc(x.text || '')}" placeholder="What did you eat?"></div>`; }).join('')}
  </section>`;
}
function budgetMini(anim) {
  const mk = mkey(new Date()), m = S.months[mk];
  if (!m) return `<section class="card ${anim ? 'rise' : ''}" style="--i:5"><div class="sec-head"><h3 class="sec-title">${icon('wallet', 16)} ${MONTHS[new Date().getMonth()]} money</h3></div>
    <div class="small muted" style="margin-bottom:12px">Add the money you have for this month. Every expense is then taken off it automatically.</div>
    <button class="btn primary" data-act="month-start" data-mk="${mk}">${icon('plus', 14)} Set this month's money</button></section>`;
  const left = leftIn(mk), total = moneyIn(mk), used = total ? clamp(spentIn(mk) / total, 0, 1) : 0;
  const daysLeft = daysIn(mk) - new Date().getDate() + 1;
  return `<section class="card ${anim ? 'rise' : ''}" style="--i:5"><div class="sec-head"><h3 class="sec-title">${icon('wallet', 16)} Money left</h3><button class="btn ghost small" data-act="exp-open">${icon('plus', 13)} Expense</button></div>
    <div class="big-num" style="text-align:left;margin:0 0 8px;color:${left < 0 ? 'var(--danger)' : 'inherit'}">${money(left)}</div>
    <div class="bar"><i style="width:${(used * 100).toFixed(1)}%;background:${used > .9 ? 'var(--danger)' : 'var(--accent)'}"></i></div>
    <div class="small muted" style="margin-top:8px">of ${money(total)} · ${goalIn(mk) ? `spend up to ${money(Math.max(0, left - goalIn(mk)) / daysLeft)} a day to save ${money(goalIn(mk))}` : `about ${money(Math.max(0, left) / daysLeft)} a day for ${daysLeft} more day${daysLeft === 1 ? '' : 's'}`}</div>
    ${goalIn(mk) ? `<div class="small" style="margin-top:6px;color:${left >= goalIn(mk) ? 'var(--good)' : 'var(--danger)'}">${left >= goalIn(mk) ? `${icon('check', 12)} On track to save ${money(goalIn(mk))}` : `Over by ${money(goalIn(mk) - left)}, you'd save ${money(Math.max(0, left))}`}</div>` : ''}</section>`;
}
function readingMini(anim) {
  const b = S.books.find(x => x.status === 'reading');
  return `<section class="card ${anim ? 'rise' : ''}" style="--i:6"><div class="sec-head"><h3 class="sec-title">${icon('book', 16)} Reading now</h3></div>
    ${b ? `<div class="book"><div class="cover" style="width:52px;height:74px;font-size:9px;background:linear-gradient(160deg,hsl(${hashHue(b.title)} 45% 42%),hsl(${(hashHue(b.title) + 40) % 360} 45% 24%))">${esc(b.title)}</div>
      <div class="grow"><div class="bt">${esc(b.title)}</div><div class="ba">${esc(b.author || '')}</div>
      <div class="bar"><i style="width:${(clamp(b.read / (b.pages || 1), 0, 1) * 100).toFixed(1)}%"></i></div>
      <div class="row" style="margin-top:8px"><span class="small muted grow">${b.read} / ${b.pages} pages</span><button class="btn small" data-act="book-pages" data-id="${b.id}" data-n="5">+5</button><button class="btn small" data-act="book-pages" data-id="${b.id}" data-n="10">+10</button></div></div></div>`
    : `<div class="small muted" style="margin-bottom:12px">No book in progress.</div><button class="btn" data-act="book-add">${icon('plus', 14)} Add a book</button>`}</section>`;
}
function viewToday() {
  const isToday = sel === todayKey(), d = parseKey(sel), n = bloomCount(sel), total = S.habits.length;
  return `<div class="hero rise" id="hero">${sceneSVG()}
      <div class="greet"><h1>${isToday ? greeting() : 'Looking back'}${S.name ? `, <button type="button" class="name-btn" data-act="name-edit" title="Change your name">${esc(S.name)}</button>` : ''}</h1>
      <p id="bloomline">${longDate(d)}. ${n} of ${total} in bloom.</p>
      ${isToday ? '' : `<button class="btn back" data-act="today">${icon('chevL', 14)} Back to today</button>`}</div></div>
    <div class="today-grid">
      <div class="col">
        <section class="card rise" style="--i:1">
          <div class="sec-head"><div><h3 class="sec-title">Habits</h3><div class="small muted" id="doneline">${n} of ${total} done${isToday ? '' : ' · ' + shortDate(d)}</div></div>
            <div class="row"><div class="days" id="days">${dayDots()}</div><button class="icon-btn" data-act="habit-add" title="New habit">${icon('plus', 15)}</button></div></div>
          <div class="tiles" id="tiles">${S.habits.map(tileHTML).join('')}</div>
          ${total ? '' : `<div class="empty">No habits yet. Press + to add your first one.</div>`}
        </section>
        <div class="two">${mealsCard(true)}${workoutCard(true)}</div>
        <div class="two">${budgetMini(true)}${readingMini(true)}</div>
      </div>
      <div class="col">${sleepCard(true)}${waterCard(true)}${moodCard(true)}${planCard(true)}</div>
    </div>`;
}
function swapCard(id, html) { const el = document.getElementById(id); if (el && html) { const t = document.createElement('div'); t.innerHTML = html; el.replaceWith(t.firstElementChild); } }
function refreshToday(opts = {}) {
  if (view !== 'today') return;
  const tiles = $('#tiles'); if (!tiles) return;
  S.habits.forEach(h => {
    const el = tiles.querySelector(`.tile[data-hid="${h.id}"]`); if (!el) return;
    const p = pct(h), done = isDone(h);
    el.style.setProperty('--p', p.toFixed(3));
    el.classList.toggle('done', done);
    el.querySelector('.ring .val').style.strokeDashoffset = (RC * (1 - p)).toFixed(2);
    const ri = el.querySelector('.ri'), want = done ? 'check' : h.icon;
    if (ri.dataset.ic !== want) { ri.innerHTML = icon(want, 15); ri.dataset.ic = want; }
    el.querySelector('.streak span').textContent = streak(h);
    el.querySelector('.sub').textContent = fmtVal(h);
    const fill = el.querySelector('.fill'), hasWave = !!fill.firstElementChild, needWave = p > 0 && p < 1;
    if (hasWave !== needWave) fill.innerHTML = waveSVG(p);
    const acts = tileActs(h); if (el.querySelector('.acts').dataset.v !== acts) { el.querySelector('.acts').innerHTML = acts; el.querySelector('.acts').dataset.v = acts; }
    const spState = done ? 'b' : p > 0 ? 'p' + Math.round(p * 10) : 's';
    const sp = el.querySelector('.sp'); if (sp.dataset.s !== spState) { sp.innerHTML = sprig(p, done, h.color); sp.dataset.s = spState; }
    const key = sel + h.id;
    if (done && lastDone[key] === false) { burst(el, h.color); toast(`${icon('sparkle', 15)} ${esc(h.name)} is in bloom`); }
    lastDone[key] = done;
  });
  refreshGarden();
  const n = bloomCount(sel);
  $('#bloomline').textContent = `${longDate(parseKey(sel))}. ${n} of ${S.habits.length} in bloom.`;
  $('#doneline').textContent = `${n} of ${S.habits.length} done${sel === todayKey() ? '' : ' · ' + shortDate(parseKey(sel))}`;
  const dot = $(`.day-dot[data-k="${sel}"]`); if (dot) dot.style.setProperty('--s', dayScore(sel).toFixed(2));
  if (!opts.timerOnly) {
    swapCard('c-sleep', sleepCard(false)); swapCard('c-water', waterCard(false));
    if (opts.cards) opts.cards.forEach(c => swapCard('c-' + c, { meals: mealsCard, workout: workoutCard, mood: moodCard, plan: planCard }[c](false)));
  }
}

// ---------------------------------------------------------------- habits view
function viewHabits() {
  return `<h1 class="h-title rise">Your habits</h1><p class="h-sub rise">Every habit is a flower in your night garden. Edit, reorder or add new ones.</p>
    <div class="row rise" style="margin-bottom:16px"><button class="btn primary" data-act="habit-add">${icon('plus', 14)} New habit</button></div>
    <div class="habit-list">${S.habits.map((h, i) => {
      let heat = ''; const start = addDays(new Date(), -83);
      for (let j = 0; j < 84; j++) { const k = dkey(addDays(start, j)); heat += `<i style="--v:${pct(h, k).toFixed(2)}" title="${shortDate(parseKey(k))}: ${esc(fmtVal(h, k))}"></i>`; }
      let doneDays = 0; for (let j = 0; j < 30; j++) if (isDone(h, dkey(addDays(new Date(), -j)))) doneDays++;
      const typeName = { count: `Count · ${h.goal} ${h.unit || ''}`, timer: `Timer · ${fmtMin(h.goal)}`, check: 'Yes / no', sleep: `Sleep · ${h.goal}h` }[h.type];
      return `<section class="card habit-card rise" style="--i:${i + 1};--c:${h.color}"><div class="head"><div class="hicon">${icon(h.icon, 20)}</div>
        <div class="grow"><div style="font-weight:650">${esc(h.name)}</div><div class="small muted">${esc(typeName)}</div></div>
        <button class="icon-btn" data-act="habit-move" data-hid="${h.id}" data-d="-1" title="Move up">${icon('up', 14)}</button>
        <button class="icon-btn" data-act="habit-move" data-hid="${h.id}" data-d="1" title="Move down">${icon('down', 14)}</button>
        <button class="icon-btn" data-act="habit-edit" data-hid="${h.id}" title="Edit">${icon('pen', 13)}</button></div>
        <div class="stats"><div class="stat"><b>${streak(h)}</b><span>day streak</span></div><div class="stat"><b>${bestStreak(h)}</b><span>best streak</span></div><div class="stat"><b>${Math.round(doneDays / 30 * 100)}%</b><span>last 30 days</span></div></div>
        <div class="heat">${heat}</div></section>`;
    }).join('')}</div>`;
}
let draft = null;
function habitModal(h) {
  draft = h ? { ...h } : { id: uid(), name: '', icon: 'sparkle', type: 'count', goal: 1, step: 1, unit: '', color: COLORS[S.habits.length % COLORS.length] };
  const isNew = !h;
  modal(`<h2>${isNew ? 'New habit' : 'Edit habit'}</h2><form data-form="habit"><div class="form-grid">
    <label class="field full">Name<input class="input" name="name" value="${esc(draft.name)}" placeholder="e.g. Drink water, Gym, Journal" required autofocus></label>
    <div class="field full">Type<div class="seg" id="hd-type">${[['count', 'Count'], ['timer', 'Timer'], ['check', 'Yes / no'], ['sleep', 'Sleep']].map(([t, l]) => `<button type="button" class="${draft.type === t ? 'on' : ''}" data-act="hd-type" data-t="${t}">${l}</button>`).join('')}</div></div>
    <label class="field" id="hd-goal">Daily goal<input class="input" name="goal" type="number" step="any" min="0.1" value="${draft.goal}"></label>
    <label class="field" id="hd-unit">Unit<input class="input" name="unit" value="${esc(draft.unit || '')}" placeholder="glasses, pages, min…"></label>
    <label class="field" id="hd-step">Each tap adds<input class="input" name="step" type="number" step="any" min="0.1" value="${draft.step || 1}"></label>
    <div class="field full">Icon<div class="icon-grid">${HABIT_ICONS.map(n => `<button type="button" class="${draft.icon === n ? 'on' : ''}" data-act="hd-icon" data-n="${n}">${icon(n, 18)}</button>`).join('')}</div></div>
    <div class="field full">Flower colour<div class="swatches">${COLORS.map(c => `<button type="button" class="${draft.color === c ? 'on' : ''}" data-act="hd-color" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div>
    </div><div class="foot">${isNew ? '' : `<button type="button" class="btn danger" data-act="habit-del" data-hid="${draft.id}" style="margin-right:auto">${icon('trash', 14)} Delete</button>`}
    <button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary">${isNew ? 'Plant habit' : 'Save'}</button></div></form>`);
  syncDraftFields();
}
function syncDraftFields() {
  const t = draft.type;
  $('#hd-goal').style.display = t === 'check' ? 'none' : '';
  $('#hd-unit').style.display = t === 'count' ? '' : 'none';
  $('#hd-step').style.display = t === 'count' ? '' : 'none';
  $('#hd-goal').firstChild.textContent = t === 'timer' ? 'Daily goal (minutes)' : t === 'sleep' ? 'Sleep goal (hours)' : 'Daily goal';
}

// ---------------------------------------------------------------- sleep view
function viewSleep() {
  const h = S.habits.find(x => x.type === 'sleep'), goal = h ? +h.goal : 8;
  const days = []; for (let i = 13; i >= 0; i--) { const k = dkey(addDays(new Date(), -i)); days.push({ k, v: h ? liveVal(h, k) : (sleepHoursOf(k) || 0), s: S.sleep[k] }); }
  const logged = days.filter(d => d.v > 0), last7 = days.slice(-7).filter(d => d.v > 0);
  const avg = last7.length ? last7.reduce((a, d) => a + d.v, 0) / last7.length : 0;
  const beds = logged.filter(d => d.s && d.s.bed).map(d => { const m = toMin(d.s.bed); return m < 720 ? m + 1440 : m; });
  const avgBed = beds.length ? beds.reduce((a, b) => a + b, 0) / beds.length : null;
  const best = logged.reduce((a, d) => d.v > a.v ? d : a, { v: 0 });
  const W = 980, Hh = 210, bw = W / 14;
  let bars = '';
  days.forEach((d, i) => {
    const bh = clamp(d.v / 12, 0, 1) * (Hh - 30), x = i * bw + bw * .2, y = Hh - 22 - bh;
    bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * .6).toFixed(1)}" height="${bh.toFixed(1)}" rx="7" fill="${d.v >= goal - .25 ? '#9a8cf0' : 'rgba(154,140,240,.45)'}"><title>${shortDate(parseKey(d.k))}: ${d.v ? fmtHours(d.v) : 'no log'}</title></rect>
      <text x="${(i * bw + bw / 2).toFixed(1)}" y="${Hh - 4}" text-anchor="middle">${DAYS[parseKey(d.k).getDay()].slice(0, 2)} ${parseKey(d.k).getDate()}</text>
      ${d.v ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle">${d.v.toFixed(1)}</text>` : ''}`;
  });
  const gy = Hh - 22 - goal / 12 * (Hh - 30);
  return `<h1 class="h-title rise">Sleep</h1><p class="h-sub rise">Log when you went to bed and when you woke up. Your goal is ${goal} hours.</p>
    <div class="big-stats">
      <div class="card rise" style="--i:1"><span class="small muted">7-day average</span><b>${avg ? fmtHours(avg) : '—'}</b></div>
      <div class="card rise" style="--i:2"><span class="small muted">Usual bedtime</span><b>${avgBed != null ? fmtClock(avgBed) : '—'}</b></div>
      <div class="card rise" style="--i:3"><span class="small muted">Best night</span><b>${best.v ? fmtHours(best.v) : '—'}</b></div>
      <div class="card rise" style="--i:4"><span class="small muted">Nights logged (14 days)</span><b>${logged.length}</b></div></div>
    <section class="card rise" style="--i:5;margin-top:18px"><div class="sec-head"><h3 class="sec-title">Last 14 nights</h3><button class="btn primary" data-act="sleep-open" data-k="${todayKey()}">${icon('moon', 14)} Log last night</button></div>
      <svg class="chart" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none"><line x1="0" x2="${W}" y1="${gy.toFixed(1)}" y2="${gy.toFixed(1)}" stroke="var(--faint)" stroke-dasharray="5 5"/>${bars}</svg></section>
    <section class="card rise" style="--i:6;margin-top:18px"><h3 class="sec-title" style="margin-bottom:8px">Nights</h3>
      ${days.slice().reverse().map(d => `<div class="ev"><span class="t" style="width:90px">${shortDate(parseKey(d.k))}</span><span class="grow">${d.s && d.s.bed ? `${d.s.bed} → ${d.s.wake}` : '<span class="muted">not logged</span>'}</span><b style="width:70px">${d.v ? fmtHours(d.v) : ''}</b><button class="btn ghost small" data-act="sleep-open" data-k="${d.k}">${d.s ? 'Edit' : 'Add'}</button></div>`).join('')}</section>`;
}
function sleepModal(k) {
  const s = S.sleep[k] || { bed: '23:00', wake: '07:00', q: 0 };
  modal(`<h2>Sleep · ${shortDate(parseKey(k))}</h2><p class="small muted" style="margin-top:-8px">The night that ended on the morning of ${shortDate(parseKey(k))}.</p>
    <form data-form="sleep" data-k="${k}"><div class="form-grid"><label class="field">Went to bed<input class="input" type="time" name="bed" value="${s.bed}" required></label>
    <label class="field">Woke up<input class="input" type="time" name="wake" value="${s.wake}" required></label></div>
    <div class="big-num" id="sleep-calc"></div>
    <div class="field">How did you sleep?<div class="quality" id="sleep-q">${['Poor', 'Meh', 'Okay', 'Good', 'Great'].map((l, i) => `<button type="button" class="${s.q === i + 1 ? 'on' : ''}" data-act="sleep-q" data-q="${i + 1}">${l}</button>`).join('')}</div></div>
    <input type="hidden" name="q" value="${s.q || 0}">
    <div class="foot">${S.sleep[k] ? `<button type="button" class="btn danger" data-act="sleep-del" data-k="${k}" style="margin-right:auto">Remove</button>` : ''}<button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary">Save</button></div></form>`);
  updateSleepCalc();
}
function updateSleepCalc() {
  const f = $('form[data-form="sleep"]'); if (!f) return;
  const b = toMin(f.bed.value), w = toMin(f.wake.value);
  $('#sleep-calc').textContent = b != null && w != null ? fmtHours((((w - b) % 1440) + 1440) % 1440 / 60) : '—';
}

// ---------------------------------------------------------------- budget
function viewBudget() {
  const mk = budgetMonth, cur = mkey(new Date()), m = S.months[mk], exps = monthExp(mk);
  const nav = `<div class="row rise" style="margin-bottom:16px"><button class="icon-btn" data-act="bm" data-d="-1">${icon('chevL', 15)}</button>
    <h1 class="h-title" style="margin:0;min-width:250px;text-align:center">${monthName(mk)}</h1><button class="icon-btn" data-act="bm" data-d="1">${icon('chevR', 15)}</button>
    <div class="grow"></div>${m || exps.length ? `<button class="btn" data-act="report" data-mk="${mk}">${icon('report', 15)} Month report</button>` : ''}
    ${m ? `<button class="btn" data-act="month-start" data-mk="${mk}">${icon('pen', 13)} Edit money</button>` : ''}</div>`;
  if (!m && mk >= cur) {
    const prev = addMonths(mk, -1), carry = S.carry && S.months[prev] ? Math.max(0, leftIn(prev)) : 0;
    return nav + `<section class="card start-card rise" style="--i:1"><div style="color:var(--accent)">${icon('wallet', 34)}</div>
      <h2 class="h-title" style="font-size:26px;margin-top:8px">Start ${MONTHS[mkDate(mk).getMonth()]} with…</h2>
      <p class="muted small">Type the money you have for this month. Each expense you add is taken off it automatically,<br>and at the end of the month you get a full report of where it went.</p>
      <form data-form="month-start" data-mk="${mk}"><input class="input" name="amount" type="number" min="0" step="any" placeholder="${curSym()}0" required autofocus>
      ${carry > 0 ? `<label class="row" style="justify-content:center;font-size:13px;margin-bottom:12px"><input type="checkbox" name="carry" checked> Also add ${money(carry)} left over from ${MONTHS[mkDate(prev).getMonth()]}</label>` : ''}
      <div class="small muted" style="margin:6px 0 6px">How much do you want to save from it? (optional)</div>
      <input class="input" name="goal" type="number" min="0" step="any" placeholder="${curSym()}0 to save" style="font-size:16px;max-width:200px">${goalChips()}
      <button class="btn primary">${icon('check', 14)} Start the month</button></form></section>`;
  }
  const total = moneyIn(mk), spent = spentIn(mk), left = total - spent, used = total ? clamp(spent / total, 0, 1) : 0;
  const isCur = mk === cur, daysLeft = isCur ? daysIn(mk) - new Date().getDate() + 1 : 0;
  const C = 2 * Math.PI * 62;
  const byCat = {}; exps.forEach(e => { byCat[e.cat] = (byCat[e.cat] || 0) + (+e.amount || 0); });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  let off = 0; const donut = cats.map(([id, v]) => { const len = spent ? v / spent * C : 0; const s = `<circle cx="80" cy="80" r="62" stroke="${cat(id).color}" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`; off += len; return s; }).join('');
  const groups = {}; exps.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.t || 0) - (a.t || 0)).forEach(e => { (groups[e.date] = groups[e.date] || []).push(e); });
  return nav + `<div class="budget-top">
    <section class="card rise" style="--i:1"><div class="balance">
      <div class="ring-lg"><svg width="150" height="150" viewBox="0 0 160 160"><circle cx="80" cy="80" r="62" stroke="var(--input)"/><circle class="val" cx="80" cy="80" r="62" stroke="${used > .9 ? 'var(--danger)' : 'var(--accent)'}" style="stroke-dasharray:${C.toFixed(1)};stroke-dashoffset:${(C * used).toFixed(1)}"/></svg>
        <div class="lbl"><div><b>${Math.round((1 - used) * 100)}%</b>left</div></div></div>
      <div><div class="small muted">Money left</div><div class="amt" style="color:${left < 0 ? 'var(--danger)' : 'inherit'}">${money(left)}</div>
        <div class="small muted" style="margin-top:10px">Started with ${money(+((m && m.start) || 0))}${m && +m.carried ? ` + ${money(m.carried)} carried over` : ''}</div>
        <div class="small muted">Spent ${money(spent)} in ${exps.length} expense${exps.length === 1 ? '' : 's'}</div>
        ${isCur ? `<div class="chip" style="margin-top:10px">${icon('sparkle', 13)} About ${money(Math.max(0, left - goalIn(mk)) / daysLeft)} a day for the next ${daysLeft} day${daysLeft === 1 ? '' : 's'}${goalIn(mk) ? ' to hit your goal' : ''}</div>` : ''}</div></div></section>
    <section class="card rise" style="--i:2"><h3 class="sec-title" style="margin-bottom:8px">Where it went</h3>
      ${cats.length ? `<div class="row" style="align-items:center;gap:18px"><svg width="120" height="120" viewBox="0 0 160 160" style="transform:rotate(-90deg);flex:none"><g fill="none" stroke-width="18">${donut}</g></svg>
      <div class="grow">${cats.slice(0, 6).map(([id, v]) => `<div class="cat-row"><span class="dot" style="background:${cat(id).color}"></span><span>${esc(cat(id).name)}</span><b>${money(v)}</b></div>`).join('')}</div></div>`
      : `<div class="empty">${icon('wallet', 28)}<br>No expenses yet this month.</div>`}</section></div>
    ${savingsCard(mk)}
    <section class="card rise" style="--i:3;margin-top:18px"><h3 class="sec-title" style="margin-bottom:12px">Add an expense</h3>
      <form class="exp-form" data-form="expense"><label class="field">Amount<input class="input" name="amount" type="number" min="0" step="any" placeholder="${curSym()}0" required></label>
      <label class="field">Category<select class="input" name="cat">${S.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field">What was it for?<input class="input" name="desc" placeholder="e.g. Maggi + cold coffee at canteen" required></label>
      <label class="field">Date<input class="input" name="date" type="date" value="${isCur ? todayKey() : mk + '-01'}" min="${mk}-01" max="${mk}-${pad(daysIn(mk))}"></label>
      <button class="btn primary" style="height:40px">${icon('plus', 14)} Add</button></form></section>
    <section class="card rise" style="--i:4;margin-top:18px"><h3 class="sec-title">All expenses</h3>
      ${Object.keys(groups).length ? Object.entries(groups).map(([k, list]) => `<div class="exp-day"><h4><span>${shortDate(parseKey(k))}</span><span>${money(list.reduce((a, e) => a + (+e.amount || 0), 0))}</span></h4>
        ${list.map(e => `<div class="exp" style="--c:${cat(e.cat).color}"><div class="cicon">${icon(cat(e.cat).icon, 16)}</div><div><div>${esc(e.desc || cat(e.cat).name)}</div><div class="small muted">${esc(cat(e.cat).name)}</div></div><b>${money(e.amount)}</b><button class="icon-btn x" data-act="exp-del" data-id="${e.id}">${icon('trash', 13)}</button></div>`).join('')}</div>`).join('')
      : '<div class="empty">Expenses you add show up here, grouped by day.</div>'}</section>`;
}
function savingsCard(mk) {
  const m = S.months[mk]; if (!m) return '';
  const goal = goalIn(mk), total = moneyIn(mk), spent = spentIn(mk), left = total - spent, isCur = mk === mkey(new Date());
  if (!goal) return `<section class="card rise savings" style="--i:3;margin-top:18px"><div class="row" style="align-items:center;gap:18px;flex-wrap:wrap">
      <div style="color:var(--accent)">${icon('sparkle', 26)}</div><div class="grow"><h3 class="sec-title">How much do you want to save this month?</h3><div class="small muted">Set a goal and the planner tells you how much you can spend each day.</div></div>
      <form data-form="goal" data-mk="${mk}" class="row" style="gap:8px;align-items:center"><input class="input" name="goal" type="number" min="1" step="any" placeholder="${curSym()}0" required style="width:130px">${goalChips()}<button class="btn primary">Set goal</button></form></div></section>`;
  const canSpend = total - goal, stillCan = canSpend - spent, dim = daysIn(mk);
  const dayNow = isCur ? new Date().getDate() : dim, daysLeft = isCur ? dim - dayNow + 1 : 0;
  const pace = dayNow ? spent / dayNow * dim : spent, projSave = Math.max(0, total - pace);
  const onTrack = stillCan >= 0, used = canSpend > 0 ? clamp(spent / canSpend, 0, 1) : 1, idealUsed = isCur ? clamp((dayNow - 1) / dim, 0, 1) : 1;
  return `<section class="card rise savings" style="--i:3;margin-top:18px">
    <div class="sec-head"><h3 class="sec-title">${icon('sparkle', 16)} Saving ${money(goal)} this month <span class="small muted" style="font-weight:400">· ${Math.round(goal / Math.max(1, total) * 100)}% of your money</span></h3><button class="btn ghost" data-act="month-start" data-mk="${mk}">${icon('pen', 13)} Change</button></div>
    <div class="save-grid">
      <div><span class="small muted">You can spend</span><b>${money(canSpend)}</b></div>
      <div><span class="small muted">Spent so far</span><b>${money(spent)}</b></div>
      <div><span class="small muted">${onTrack ? 'Still free to spend' : 'Over your limit'}</span><b style="color:${onTrack ? 'inherit' : 'var(--danger)'}">${money(Math.abs(stillCan))}</b></div>
      ${isCur ? `<div><span class="small muted">Per day from now</span><b style="color:var(--accent)">${money(Math.max(0, stillCan) / Math.max(1, daysLeft))}</b></div>` : `<div><span class="small muted">Saved</span><b style="color:${left >= goal ? 'var(--good)' : 'var(--danger)'}">${money(Math.max(0, left))}</b></div>`}
    </div>
    <div class="save-bar"><i style="width:${(used * 100).toFixed(1)}%;background:${onTrack ? (used > idealUsed + .1 ? 'var(--accent)' : 'var(--good)') : 'var(--danger)'}"></i>${isCur ? `<span class="mark" style="left:${(idealUsed * 100).toFixed(1)}%" title="where you should be today"></span>` : ''}</div>
    <div class="small" style="margin-top:10px;color:${onTrack ? (pace <= canSpend ? 'var(--good)' : 'var(--accent)') : 'var(--danger)'}">${!onTrack ? `You've gone over by ${money(-stillCan)}. Spend less for the rest of the month and you'll still save ${money(Math.max(0, left))}.`
      : !isCur ? `${left >= goal ? 'Goal reached' : 'Goal missed'}: you saved ${money(Math.max(0, left))}.`
      : spent === 0 ? `Nothing spent yet. Keep it under ${money(canSpend / Math.max(1, daysLeft))} a day and you'll save ${money(goal)}.`
      : pace <= canSpend ? `${icon('check', 13)} On track. At this pace you'll save about ${money(projSave)}.` : `Careful: at this pace you'd save only ${money(projSave)}. Keep it under ${money(Math.max(0, stillCan) / Math.max(1, daysLeft))} a day.`}</div></section>`;
}
function monthStartModal(mk) {
  const m = S.months[mk], prev = addMonths(mk, -1), carry = S.carry && S.months[prev] ? Math.max(0, leftIn(prev)) : 0;
  modal(`<h2>${MONTHS[mkDate(mk).getMonth()]} money</h2><p class="small muted" style="margin-top:-6px">How much money do you have for ${monthName(mk)}? Every expense is taken off this automatically.</p>
    <form data-form="month-start" data-mk="${mk}"><label class="field">Amount<input class="input" name="amount" type="number" min="0" step="any" value="${m ? m.start : ''}" placeholder="${curSym()}0" required autofocus></label>
    <label class="field" style="margin-top:12px">Save this month<input class="input" name="goal" type="number" min="0" step="any" value="${m && +m.goal ? m.goal : ''}" placeholder="${curSym()}0"></label>${goalChips()}
    ${carry > 0 || (m && +m.carried) ? `<label class="row small" style="margin-top:12px"><input type="checkbox" name="carry" ${!m || +m.carried ? 'checked' : ''}> Add ${money(m && +m.carried ? m.carried : carry)} left over from ${MONTHS[mkDate(prev).getMonth()]}</label>` : ''}
    <div class="foot"><button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary">Save</button></div></form>`);
}
function expenseModal() {
  const mk = mkey(new Date());
  modal(`<h2>Add an expense</h2><form data-form="expense"><div class="form-grid">
    <label class="field">Amount<input class="input" name="amount" type="number" min="0" step="any" placeholder="${curSym()}0" required autofocus></label>
    <label class="field">Category<select class="input" name="cat">${S.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
    <label class="field full">What was it for?<input class="input" name="desc" placeholder="e.g. Auto to station" required></label>
    <label class="field full">Date<input class="input" name="date" type="date" value="${todayKey()}" max="${mk}-${pad(daysIn(mk))}"></label></div>
    <div class="foot"><button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary">Add</button></div></form>`);
}
function reportModal(mk, rollover) {
  const exps = monthExp(mk), spent = spentIn(mk), total = moneyIn(mk), left = total - spent;
  const byCat = {}; exps.forEach(e => { byCat[e.cat] = (byCat[e.cat] || 0) + (+e.amount || 0); });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const byDay = {}; exps.forEach(e => { byDay[e.date] = (byDay[e.date] || 0) + (+e.amount || 0); });
  const topDay = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
  const days = mk === mkey(new Date()) ? new Date().getDate() : daysIn(mk);
  const big = exps.slice().sort((a, b) => b.amount - a.amount).slice(0, 5);
  const sorted = exps.slice().sort((a, b) => a.date.localeCompare(b.date));
  const next = addMonths(mk, 1);
  modal(`<div class="report"><div class="small muted">${rollover ? 'Your month is over — here is how it went' : 'Month report'}</div><h3>${monthName(mk)}</h3>
    <div class="report-grid"><div><span class="small muted">Money in</span><b>${money(total)}</b></div><div><span class="small muted">Spent</span><b>${money(spent)}</b></div>
      <div><span class="small muted">${left >= 0 ? 'Saved / left' : 'Over budget'}</span><b style="color:${left < 0 ? 'var(--danger)' : 'var(--good)'}">${money(Math.abs(left))}</b></div>
      <div><span class="small muted">Per day</span><b>${money(spent / Math.max(1, days))}</b></div></div>
    ${goalIn(mk) ? `<div class="goal-result ${left >= goalIn(mk) ? 'ok' : 'miss'}">${left >= goalIn(mk) ? `${icon('check', 15)} Savings goal reached! You wanted to save ${money(goalIn(mk))} and saved ${money(left)}.` : `Savings goal missed. You wanted to save ${money(goalIn(mk))} and saved ${money(Math.max(0, left))}, short by ${money(goalIn(mk) - Math.max(0, left))}.`}</div>` : ''}
    ${cats.length ? `<h4 class="sec-title" style="margin:6px 0 8px">By category</h4>${cats.map(([id, v]) => `<div class="cat-row" style="grid-template-columns:14px 140px 1fr auto"><span class="dot" style="background:${cat(id).color}"></span><span>${esc(cat(id).name)}</span><div class="bar"><i style="width:${(v / spent * 100).toFixed(1)}%;background:${cat(id).color}"></i></div><b>${money(v)} <span class="muted small">${Math.round(v / spent * 100)}%</span></b></div>`).join('')}
    ${topDay ? `<p class="small muted">Biggest spending day: <b style="color:var(--text)">${shortDate(parseKey(topDay[0]))}</b> (${money(topDay[1])}).</p>` : ''}
    <h4 class="sec-title" style="margin:14px 0 4px">Biggest expenses</h4>${big.map(e => `<div class="exp" style="--c:${cat(e.cat).color};grid-template-columns:34px 1fr auto"><div class="cicon">${icon(cat(e.cat).icon, 16)}</div><div><div>${esc(e.desc || cat(e.cat).name)}</div><div class="small muted">${esc(cat(e.cat).name)} · ${shortDate(parseKey(e.date))}</div></div><b>${money(e.amount)}</b></div>`).join('')}
    <h4 class="sec-title" style="margin:14px 0 4px">Everything you spent on</h4>${sorted.map(e => `<div class="ev"><span class="t" style="width:80px">${shortDate(parseKey(e.date))}</span><span class="dot" style="background:${cat(e.cat).color}"></span><span class="grow">${esc(e.desc || '')} <span class="muted small">· ${esc(cat(e.cat).name)}</span></span><b>${money(e.amount)}</b></div>`).join('')}`
    : '<div class="empty">No expenses were added this month.</div>'}
    <div class="foot"><button type="button" class="btn" data-act="modal-close">Close</button>${rollover && !S.months[next] ? `<button class="btn primary" data-act="month-start" data-mk="${next}">${icon('wallet', 14)} Start ${MONTHS[mkDate(next).getMonth()]}</button>` : ''}</div></div>`, { wide: true });
}

// ---------------------------------------------------------------- reading
function coverStyle(b) { const h = hashHue(b.title); return `background:linear-gradient(160deg,hsl(${h} 45% 42%),hsl(${(h + 40) % 360} 45% 24%))`; }
function viewReading() {
  const list = S.books.filter(b => b.status === bookTab);
  const counts = { reading: 0, want: 0, done: 0 }; S.books.forEach(b => { counts[b.status] = (counts[b.status] || 0) + 1; });
  return `<h1 class="h-title rise">Reading list</h1><p class="h-sub rise">Pages you add here also count toward your Read habit for today.</p>
    <div class="row rise" style="margin-bottom:18px"><div class="seg">${[['reading', 'Reading'], ['want', 'Want to read'], ['done', 'Finished']].map(([s, l]) => `<button class="${bookTab === s ? 'on' : ''}" data-act="book-tab" data-s="${s}">${l} · ${counts[s] || 0}</button>`).join('')}</div>
    <div class="grow"></div><button class="btn primary" data-act="book-add">${icon('plus', 14)} Add a book</button></div>
    ${list.length ? `<div class="books">${list.map((b, i) => `<section class="card book rise" style="--i:${i + 1}"><div class="cover" style="${coverStyle(b)}">${esc(b.title)}</div>
      <div class="grow"><div class="bt">${esc(b.title)}</div><div class="ba">${esc(b.author || 'Unknown author')}</div>
      ${b.status !== 'want' ? `<div class="bar"><i style="width:${(clamp(b.read / (b.pages || 1), 0, 1) * 100).toFixed(1)}%"></i></div><div class="small muted" style="margin-top:6px">${b.read} / ${b.pages} pages</div>` : `<div class="small muted">${b.pages} pages</div>`}
      <div class="acts">${b.status === 'reading' ? `<button class="btn" data-act="book-pages" data-id="${b.id}" data-n="5">+5</button><button class="btn" data-act="book-pages" data-id="${b.id}" data-n="10">+10</button><button class="btn" data-act="book-pages" data-id="${b.id}" data-n="25">+25</button>` : ''}
      ${b.status === 'want' ? `<button class="btn" data-act="book-status" data-id="${b.id}" data-s="reading">Start reading</button>` : ''}
      ${b.status === 'done' ? `<button class="btn" data-act="book-status" data-id="${b.id}" data-s="reading">Read again</button>` : ''}
      <button class="btn ghost" data-act="book-edit" data-id="${b.id}">${icon('pen', 12)}</button></div></div></section>`).join('')}</div>`
    : `<section class="card rise empty" style="--i:1">${icon('book', 30)}<br>${bookTab === 'reading' ? 'Not reading anything right now.' : bookTab === 'want' ? 'Your to-read list is empty.' : 'No finished books yet.'}</section>`}`;
}
function bookModal(b) {
  const isNew = !b; b = b || { title: '', author: '', pages: 200, read: 0, status: bookTab };
  modal(`<h2>${isNew ? 'Add a book' : 'Edit book'}</h2><form data-form="book" data-id="${b.id || ''}"><div class="form-grid">
    <label class="field full">Title<input class="input" name="title" value="${esc(b.title)}" required autofocus></label>
    <label class="field full">Author<input class="input" name="author" value="${esc(b.author || '')}"></label>
    <label class="field">Total pages<input class="input" name="pages" type="number" min="1" value="${b.pages}" required></label>
    <label class="field">Pages read<input class="input" name="read" type="number" min="0" value="${b.read}"></label>
    <label class="field full">List<select class="input" name="status">${[['reading', 'Reading'], ['want', 'Want to read'], ['done', 'Finished']].map(([s, l]) => `<option value="${s}" ${b.status === s ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="foot">${isNew ? '' : `<button type="button" class="btn danger" data-act="book-del" data-id="${b.id}" style="margin-right:auto">${icon('trash', 14)} Delete</button>`}<button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary">Save</button></div></form>`);
}

// ---------------------------------------------------------------- calendar
const EV_COLORS = ['#e3b958', '#8fd3a6', '#6fc3f0', '#ff9f7a', '#d8a2f0', '#ff8f8f'];
function viewCalendar() {
  const first = mkDate(calMonth), startDow = (first.getDay() + 6) % 7, n = daysIn(calMonth);
  const start = addDays(first, -startDow), cells = Math.ceil((startDow + n) / 7) * 7, tk = todayKey();
  let grid = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < cells; i++) {
    const d = addDays(start, i), k = dkey(d), evs = S.events.filter(e => e.date === k).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const sc = k <= tk ? dayScore(k) : 0, C = 2 * Math.PI * 5.5;
    grid += `<div class="cell ${d.getMonth() !== first.getMonth() ? 'out' : ''} ${k === calSel ? 'sel' : ''} ${k === tk ? 'today' : ''}" data-act="cal-day" data-k="${k}">
      <div class="n"><span>${d.getDate()}</span>${sc > 0 ? `<svg class="bl" viewBox="0 0 14 14" style="transform:rotate(-90deg)"><circle cx="7" cy="7" r="5.5" fill="none" stroke="var(--line)" stroke-width="2.5"/><circle cx="7" cy="7" r="5.5" fill="none" stroke="var(--accent2)" stroke-width="2.5" stroke-dasharray="${(C * sc).toFixed(2)} ${C.toFixed(2)}"/></svg>` : ''}</div>
      ${evs.slice(0, 3).map(e => `<div class="e" style="--c:${e.color}">${e.time ? e.time + ' ' : ''}${esc(e.title)}</div>`).join('')}${evs.length > 3 ? `<div class="more">+${evs.length - 3} more</div>` : ''}</div>`;
  }
  const d = parseKey(calSel), evs = S.events.filter(e => e.date === calSel).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const spentDay = S.expenses.filter(e => e.date === calSel).reduce((a, e) => a + (+e.amount || 0), 0);
  const mood = S.moods[calSel], sh = sleepHoursOf(calSel);
  return `<div class="row rise" style="margin-bottom:16px"><button class="icon-btn" data-act="cm" data-d="-1">${icon('chevL', 15)}</button>
    <h1 class="h-title" style="margin:0;min-width:250px;text-align:center">${monthName(calMonth)}</h1><button class="icon-btn" data-act="cm" data-d="1">${icon('chevR', 15)}</button>
    <div class="grow"></div><button class="btn" data-act="cal-today">Today</button></div>
    <div class="cal-wrap"><section class="card rise" style="--i:1"><div class="cal">${grid}</div></section>
    <section class="card rise" style="--i:2"><h3 class="h-title" style="font-size:22px">${longDate(d)}</h3>
      <div class="small muted" style="margin-bottom:12px">${calSel <= tk ? `${bloomCount(calSel)} of ${S.habits.length} habits in bloom` : 'Coming up'}${sh ? ` · slept ${fmtHours(sh)}` : ''}${spentDay ? ` · spent ${money(spentDay)}` : ''}${mood ? ` · felt ${MOODS[mood - 1].toLowerCase()}` : ''}</div>
      ${S.notes[calSel] ? `<div class="small" style="background:var(--input);border-radius:12px;padding:10px 12px;margin-bottom:12px;white-space:pre-wrap">${esc(S.notes[calSel])}</div>` : ''}
      ${evs.length ? evs.map(e => `<div class="ev"><span class="dot" style="background:${e.color}"></span><span class="t">${e.time || 'all day'}</span><span class="grow">${esc(e.title)}</span><button class="icon-btn x" data-act="ev-del" data-id="${e.id}">${icon('x', 12)}</button></div>`).join('') : '<div class="small muted">No plans on this day.</div>'}
      <form data-form="event" style="margin-top:14px;display:flex;flex-direction:column;gap:8px"><input class="input" name="title" placeholder="Exam, birthday, trip…" required>
        <div class="row"><input class="input" name="time" type="time" style="width:120px"><div class="swatches grow" id="ev-colors">${EV_COLORS.map((c, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-act="ev-color" data-c="${c}" style="background:${c};width:24px;height:24px"></button>`).join('')}</div></div>
        <input type="hidden" name="color" value="${EV_COLORS[0]}"><button class="btn primary">${icon('plus', 14)} Add to ${shortDate(d)}</button></form>
      ${calSel <= tk ? `<button class="btn ghost" style="margin-top:10px;width:100%;justify-content:center" data-act="open-day" data-k="${calSel}">Open this day's habits ${icon('chevR', 13)}</button>` : ''}</section></div>`;
}

// ---------------------------------------------------------------- settings
function viewSettings() {
  return `<h1 class="h-title rise">Settings</h1><p class="h-sub rise">Everything is saved on this Mac automatically.</p>
    <div class="set-grid"><section class="card rise" style="--i:1"><h3 class="sec-title" style="margin-bottom:6px">You</h3>
      <div class="set-row"><span>Your name</span><input class="input" data-set="name" value="${esc(S.name)}" maxlength="30" placeholder="Type your name" style="width:200px"></div>
      <div class="set-row"><span>Theme</span><div class="seg"><button class="${S.theme === 'forest' ? 'on' : ''}" data-act="theme-set" data-t="forest">Forest</button><button class="${S.theme === 'mist' ? 'on' : ''}" data-act="theme-set" data-t="mist">Mist</button></div></div></section>
    <section class="card rise" style="--i:2"><h3 class="sec-title" style="margin-bottom:6px">Money</h3>
      <div class="set-row"><span>Currency symbol</span><input class="input" data-set="currency" value="${esc(curSym())}" maxlength="3" placeholder="₹" style="width:80px;text-align:center"></div>
      <div class="set-row"><div><div>Carry leftover money</div><div class="small muted">Offer to add what's left to next month</div></div><button class="switch ${S.carry ? 'on' : ''}" data-act="toggle-carry"></button></div></section>
    <section class="card rise" style="--i:3"><h3 class="sec-title" style="margin-bottom:6px">Your data</h3>
      <div class="set-row"><div><div>Back up</div><div class="small muted">Save everything to a file</div></div><button class="btn" data-act="export">${icon('download', 14)} Export</button></div>
      <div class="set-row"><div><div>Restore</div><div class="small muted">Load a backup file</div></div><button class="btn" data-act="import">${icon('upload', 14)} Import</button></div>
      <div class="set-row"><div><div>Start fresh</div><div class="small muted">Delete all habits, logs and money data</div></div><button class="btn danger" data-act="reset">${icon('trash', 14)} Reset</button></div></section>
    <section class="card rise" style="--i:4"><h3 class="sec-title" style="margin-bottom:6px">Shortcuts</h3>
      <div class="small muted" style="line-height:1.9">1–8 switch pages · ← → previous / next day on Today · T jump to today · Esc close a window</div></section></div>`;
}

// ---------------------------------------------------------------- modal, toast, fx
let curModal = null;
function modal(html, opts = {}) {
  closeModal(true);
  const m = document.createElement('div');
  m.className = 'modal' + (opts.wide ? ' wide' : '');
  m.innerHTML = `<div class="box">${html}</div>`;
  m.addEventListener('mousedown', e => { if (e.target === m) closeModal(); });
  document.body.appendChild(m); curModal = m;
  setTimeout(() => { const a = m.querySelector('[autofocus]'); if (a) a.focus(); }, 60);
  return m;
}
function closeModal(instant) { const m = curModal; if (!m) return; curModal = null; if (instant) { m.remove(); return; } m.classList.add('out'); setTimeout(() => m.remove(), 220); }
function confirmBox(text, yes, onYes) {
  modal(`<h2>Are you sure?</h2><p class="muted">${text}</p><div class="foot"><button class="btn" data-act="modal-close">Cancel</button><button class="btn primary" id="cf-yes" style="background:var(--danger)">${yes}</button></div>`);
  $('#cf-yes').onclick = () => { closeModal(); onYes(); };
}
function nameModal() {
  modal(`<h2>${S.name ? 'Change your name' : 'Welcome to Bloom Planner'}</h2><p class="muted">${S.name ? 'This is the name in your greeting.' : 'What should we call you? You can change it any time.'}</p>
    <form data-form="name"><input class="input" name="who" value="${esc(S.name)}" maxlength="30" placeholder="Your name" autocomplete="off" required autofocus>
    <div class="foot"><button type="button" class="btn" data-act="modal-close">${S.name ? 'Cancel' : 'Skip'}</button><button class="btn primary">Save</button></div></form>`);
}
let toastT;
function toast(html) { const t = $('#toast'); t.innerHTML = html; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }
function burst(el, color) {
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 16; i++) {
    const p = document.createElement('span'); p.className = 'petal'; p.style.background = i % 3 ? color : '#fff4c9';
    p.style.left = cx + 'px'; p.style.top = cy + 'px'; document.body.appendChild(p);
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
    p.animate([{ transform: 'translate(-50%,-50%) rotate(0) scale(.4)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 30}px)) rotate(${Math.random() * 540}deg) scale(1)`, opacity: 1, offset: .6 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * d * 1.2}px), calc(-50% + ${Math.sin(a) * d + 40}px)) rotate(${Math.random() * 720}deg) scale(.7)`, opacity: 0 }],
      { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
  }
}

// ---------------------------------------------------------------- render
const VIEWS = { today: viewToday, habits: viewHabits, sleep: viewSleep, budget: viewBudget, reading: viewReading, calendar: viewCalendar, settings: viewSettings };
function render(keepScroll) {
  const main = $('#main'), y = main.scrollTop;
  renderSide();
  $('#view').innerHTML = VIEWS[view]();
  if (view === 'today') { snapshotDone(); $$('.tile .acts').forEach(a => { a.dataset.v = a.innerHTML; }); }
  main.scrollTop = keepScroll ? y : 0;
}
function go(v, keepScroll) {
  if (curModal) closeModal(true);
  const run = () => { view = v; render(keepScroll); };
  if (document.startViewTransition && !keepScroll && document.visibilityState === 'visible') quiet(document.startViewTransition(run)); else run();
}
function setTheme(t, ev) {
  if (t === S.theme) return;
  const apply = () => { S.theme = t; document.documentElement.dataset.theme = t; render(true); save(); tellNativeTheme(); };
  if (!document.startViewTransition || document.visibilityState !== 'visible') { apply(); return; }
  const x = ev ? ev.clientX : innerWidth / 2, y = ev ? ev.clientY : innerHeight / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.documentElement.classList.add('themeswap');
  const tr = quiet(document.startViewTransition(apply));
  tr.ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 750, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => { });
  tr.finished.catch(() => { }).then(() => document.documentElement.classList.remove('themeswap'));
}
// A skipped/aborted transition rejects its promises; that's normal, so keep it quiet.
function quiet(tr) { tr.ready.catch(() => { }); tr.finished.catch(() => { }); tr.updateCallbackDone.catch(() => { }); return tr; }
function tellNativeTheme() { native('theme', { bg: getComputedStyle(document.documentElement).getPropertyValue('--bg2').trim(), dark: S.theme === 'forest' }); }

// ---------------------------------------------------------------- actions
function changed(cards) { save(); refreshToday({ cards }); }
const ACT = {
  nav: a => go(a.dataset.view),
  theme: (a, e) => setTheme(S.theme === 'forest' ? 'mist' : 'forest', e),
  'theme-set': (a, e) => setTheme(a.dataset.t, e),
  today: () => { sel = todayKey(); go('today'); },
  day: a => { sel = a.dataset.k; go('today', true); },
  flower: a => { const h = habit(a.dataset.hid); if (h) ACT.tile({ dataset: { hid: h.id } }); },
  tile: a => {
    const h = habit(a.dataset.hid); if (!h) return;
    if (h.link === 'meals') { go('today', true); setTimeout(() => $('#c-meals') && $('#c-meals').scrollIntoView({ behavior: 'smooth', block: 'center' }), 50); return; }
    if (h.type === 'sleep') return sleepModal(sel);
    if (h.type === 'check') { setVal(h.id, rawVal(h.id, sel) >= 1 ? 0 : 1); return changed(); }
    if (h.type === 'timer') { if (sel === todayKey()) return ACT.timer(a); return valueModal(h); }
    setVal(h.id, rawVal(h.id, sel) + (+h.step || 1)); changed();
  },
  'tile-minus': a => { const h = habit(a.dataset.hid); if (!h) return; if (S.timer && S.timer.hid === h.id) stopTimer(); setVal(h.id, rawVal(h.id, sel) - (h.type === 'timer' ? 5 : (+h.step || 1))); changed(['workout']); },
  'tile-edit': a => { const h = habit(a.dataset.hid); if (!h) return; if (h.type === 'sleep') return sleepModal(sel); if (h.link === 'meals') return ACT.tile(a); valueModal(h); },
  timer: a => {
    const t = S.timer;
    if (t && t.hid === a.dataset.hid && t.date === sel) stopTimer();
    else { if (t) stopTimer(); S.timer = { hid: a.dataset.hid, date: sel, start: Date.now() }; toast(`${icon('play', 13)} ${esc(habit(a.dataset.hid).name)} timer started`); }
    changed(['workout']);
  },
  cup: a => { const h = linked('water'); const n = +a.dataset.n; setVal(h.id, Math.floor(rawVal(h.id, sel)) === n ? n - 1 : n); changed(); },
  mood: a => { const nt = $('#note'); if (nt) { if (nt.value.trim()) S.notes[sel] = nt.value; else delete S.notes[sel]; } const m = +a.dataset.m; if (S.moods[sel] === m) delete S.moods[sel]; else S.moods[sel] = m; save(); swapCard('c-mood', moodCard(false)); },
  'meal-tick': a => { const m = S.meals[sel] = S.meals[sel] || {}; const x = m[a.dataset.meal] = m[a.dataset.meal] || {}; x.on = !x.on; changed(['meals']); },
  wtype: a => { const w = S.workouts[sel] = S.workouts[sel] || {}; w.type = w.type === a.dataset.t ? '' : a.dataset.t; save(); swapCard('c-workout', workoutCard(false)); },
  'sleep-open': a => sleepModal(a.dataset.k || sel),
  'sleep-q': a => { $$('#sleep-q button').forEach(b => b.classList.toggle('on', b === a)); $('form[data-form="sleep"]').q.value = a.dataset.q; },
  'sleep-del': a => { delete S.sleep[a.dataset.k]; const h = S.habits.find(x => x.type === 'sleep'); if (h && S.logs[a.dataset.k]) delete S.logs[a.dataset.k][h.id]; save(); closeModal(); afterChange(); },
  'habit-add': () => habitModal(null),
  'habit-edit': a => habitModal(habit(a.dataset.hid)),
  'habit-move': a => { const i = S.habits.findIndex(h => h.id === a.dataset.hid), j = i + +a.dataset.d; if (j < 0 || j >= S.habits.length) return; [S.habits[i], S.habits[j]] = [S.habits[j], S.habits[i]]; save(); render(true); },
  'habit-del': a => { const h = habit(a.dataset.hid); confirmBox(`Delete “${esc(h.name)}”? Its flower and history will be removed.`, 'Delete', () => { S.habits = S.habits.filter(x => x.id !== h.id); if (S.timer && S.timer.hid === h.id) S.timer = null; save(); render(true); toast('Habit deleted'); }); },
  'hd-type': a => { draft.type = a.dataset.t; $$('#hd-type button').forEach(b => b.classList.toggle('on', b === a)); syncDraftFields(); },
  'hd-icon': a => { draft.icon = a.dataset.n; $$('.icon-grid button').forEach(b => b.classList.toggle('on', b === a)); },
  'hd-color': a => { draft.color = a.dataset.c; $$('.swatches button').forEach(b => b.classList.toggle('on', b === a)); },
  'month-start': a => monthStartModal(a.dataset.mk),
  'goal-pct': a => { const f = a.closest('form'), base = f.amount ? (+f.amount.value || 0) + (f.carry && f.carry.checked ? Math.max(0, leftIn(addMonths(f.dataset.mk, -1))) : 0) : moneyIn(f.dataset.mk); if (!base) { toast('Type your money first'); return; } f.goal.value = Math.round(base * +a.dataset.p / 100); },
  'exp-open': () => expenseModal(),
  'exp-del': a => { S.expenses = S.expenses.filter(e => e.id !== a.dataset.id); save(); render(true); },
  bm: a => { budgetMonth = addMonths(budgetMonth, +a.dataset.d); go('budget'); },
  report: a => reportModal(a.dataset.mk, false),
  'book-add': () => bookModal(null),
  'book-edit': a => bookModal(S.books.find(b => b.id === a.dataset.id)),
  'book-tab': a => { bookTab = a.dataset.s; go('reading', true); },
  'book-status': a => { const b = S.books.find(x => x.id === a.dataset.id); b.status = a.dataset.s; if (b.status === 'reading' && b.read >= b.pages) b.read = 0; save(); render(true); },
  'book-pages': a => {
    const b = S.books.find(x => x.id === a.dataset.id); const n = Math.min(+a.dataset.n, b.pages - b.read); if (n <= 0) return;
    b.read += n; const rh = linked('read'); if (rh) setVal(rh.id, rawVal(rh.id, todayKey()) + n, todayKey());
    if (b.read >= b.pages) { b.status = 'done'; burst(a, '#e8c95a'); toast(`${icon('book', 14)} You finished “${esc(b.title)}”`); }
    save(); if (view === 'today') { render(true); } else render(true);
  },
  'book-del': a => { S.books = S.books.filter(b => b.id !== a.dataset.id); save(); closeModal(); render(true); },
  cm: a => { calMonth = addMonths(calMonth, +a.dataset.d); go('calendar'); },
  'cal-today': () => { calMonth = mkey(new Date()); calSel = todayKey(); go('calendar'); },
  'cal-day': a => { calSel = a.dataset.k; render(true); },
  'ev-color': a => { $$('#ev-colors button').forEach(b => b.classList.toggle('on', b === a)); $('form[data-form="event"]').color.value = a.dataset.c; },
  'ev-del': a => { S.events = S.events.filter(e => e.id !== a.dataset.id); save(); if (view === 'today') swapCard('c-plan', planCard(false)); else render(true); },
  'open-day': a => { sel = a.dataset.k; go('today'); },
  'toggle-carry': a => { S.carry = !S.carry; a.classList.toggle('on', S.carry); save(); },
  export: () => { const json = JSON.stringify(S, null, 2); if (!native('exportData', json)) { const u = URL.createObjectURL(new Blob([json], { type: 'application/json' })); const l = document.createElement('a'); l.href = u; l.download = `bloom-backup-${todayKey()}.json`; l.click(); } },
  import: () => { if (!native('importData', '')) toast('Import works inside the Mac app'); },
  reset: () => confirmBox('This deletes all your habits, logs, sleep, money, books and events. Export a backup first if you might want them.', 'Delete everything', () => { const keep = { name: S.name, theme: S.theme }; S = defaults(); Object.assign(S, keep); save(); sel = todayKey(); go('today'); toast('Fresh start'); }),
  'modal-close': () => closeModal(),
  'name-edit': () => nameModal(),
};
function stopTimer() { const t = S.timer; if (!t) return; setVal(t.hid, rawVal(t.hid, t.date) + (Date.now() - t.start) / 60000, t.date); S.timer = null; }
function afterChange() { if (view === 'today') refreshToday({ cards: ['meals', 'workout'] }); else render(true); }
function valueModal(h) {
  const v = liveVal(h);
  modal(`<h2>${esc(h.name)}</h2><form data-form="value" data-hid="${h.id}"><label class="field">${h.type === 'timer' ? 'Minutes' : h.type === 'check' ? 'Done? (1 = yes, 0 = no)' : `Amount (${esc(h.unit || 'count')})`}
    <input class="input" name="v" type="number" min="0" step="any" value="${Math.round(v * 10) / 10}" autofocus></label>
    <div class="foot"><button type="button" class="btn" data-act="modal-close">Cancel</button><button class="btn primary">Save</button></div></form>`);
}
window.importData = obj => { if (obj && typeof obj === 'object' && Array.isArray(obj.habits)) { const base = defaults(); for (const k of Object.keys(base)) if (obj[k] === undefined) obj[k] = base[k]; S = obj; document.documentElement.dataset.theme = S.theme; save(); tellNativeTheme(); go('today'); toast('Backup restored'); } else toast('That file is not a Bloom backup'); };
window.flushAll = () => { const n = $('#note'); if (n) S.notes[sel] = n.value; save(); return true; };

const FORM = {
  habit: f => {
    draft.name = f.elements.namedItem('name').value.trim() || 'New habit';
    draft.goal = draft.type === 'check' ? 1 : Math.max(0.1, +f.goal.value || 1);
    draft.unit = draft.type === 'count' ? f.unit.value.trim() : draft.type === 'timer' ? 'min' : draft.type === 'sleep' ? 'hours' : '';
    draft.step = Math.max(0.1, +f.step.value || 1);
    const i = S.habits.findIndex(h => h.id === draft.id);
    if (i >= 0) S.habits[i] = draft; else S.habits.push(draft);
    save(); closeModal(); render(true); toast(`${icon('leaf', 14)} ${esc(draft.name)} ${i >= 0 ? 'saved' : 'planted'}`);
  },
  sleep: f => {
    const k = f.dataset.k; S.sleep[k] = { bed: f.bed.value, wake: f.wake.value, q: +f.q.value || 0 };
    const h = S.habits.find(x => x.type === 'sleep'); if (h) setVal(h.id, sleepHoursOf(k), k);
    save(); closeModal(); afterChange();
  },
  value: f => { const h = habit(f.dataset.hid); if (S.timer && S.timer.hid === h.id) S.timer = null; setVal(h.id, +f.v.value || 0); save(); closeModal(); afterChange(); },
  name: f => { const n = f.who.value.trim(); if (!n) return; S.name = n; save(); closeModal(); render(true); },
  'event-quick': f => { S.events.push({ id: uid(), date: sel, time: f.time.value, title: f.elements.namedItem('title').value.trim(), color: EV_COLORS[0] }); save(); swapCard('c-plan', planCard(false)); },
  event: f => { S.events.push({ id: uid(), date: calSel, time: f.time.value, title: f.elements.namedItem('title').value.trim(), color: f.color.value }); save(); render(true); },
  goal: f => { const mk = f.dataset.mk, m = S.months[mk]; if (!m) return; m.goal = Math.min(moneyIn(mk), Math.max(0, +f.goal.value || 0)); save(); render(true); toast(`${icon('sparkle', 14)} Goal set: save ${money(m.goal)}`); },
  'month-start': f => {
    const mk = f.dataset.mk, prev = addMonths(mk, -1), old = S.months[mk];
    const carryAmt = f.carry && f.carry.checked ? (old && +old.carried ? +old.carried : Math.max(0, leftIn(prev))) : 0;
    const start = Math.max(0, +f.amount.value || 0), goal = f.goal ? Math.min(start + carryAmt, Math.max(0, +f.goal.value || 0)) : (old ? +old.goal || 0 : 0);
    S.months[mk] = { start, carried: carryAmt, goal };
    if (S.reportSeen < prev) S.reportSeen = prev;
    save(); closeModal(); budgetMonth = mk; render(true); toast(`${icon('wallet', 14)} ${monthName(mk)} started with ${money(moneyIn(mk))}`);
  },
  expense: f => {
    const amt = +f.amount.value; if (!(amt > 0)) return;
    const date = f.date.value || todayKey();
    S.expenses.push({ id: uid(), date, amount: amt, cat: f.cat.value, desc: f.desc.value.trim(), t: Date.now() });
    const mk = date.slice(0, 7);
    save(); if (curModal) closeModal();
    if (view === 'budget') { render(true); const nf = $('form[data-form="expense"]'); if (nf) nf.amount.focus(); } else render(true);
    toast(`${money(amt)} taken off · ${money(leftIn(mk))} left in ${MONTHS[mkDate(mk).getMonth()]}`);
  },
  book: f => {
    const id = f.dataset.id, pages = Math.max(1, +f.pages.value || 1);
    const b = { id: id || uid(), title: f.elements.namedItem('title').value.trim(), author: f.author.value.trim(), pages, read: clamp(+f.read.value || 0, 0, pages), status: f.status.value };
    if (id) S.books = S.books.map(x => x.id === id ? b : x); else S.books.push(b);
    bookTab = b.status; save(); closeModal(); render(true);
  },
};

// ---------------------------------------------------------------- workout + muscle map
const MUSCLES = [['chest', 'Chest'], ['shoulders', 'Shoulders'], ['biceps', 'Biceps'], ['triceps', 'Triceps'], ['forearms', 'Forearms'],
  ['abs', 'Abs'], ['obliques', 'Obliques'], ['traps', 'Traps'], ['lats', 'Lats'], ['lowerback', 'Lower back'],
  ['glutes', 'Glutes'], ['quads', 'Quads'], ['hamstrings', 'Hamstrings'], ['calves', 'Calves']];
const MNAME = Object.fromEntries(MUSCLES);
const dayList = k => { const w = S.workouts[k]; return (w && w.manual) || []; };
// how many days each muscle was trained, over `days` days ending at endK
function rangeSets(endK, days) {
  const m = {}, end = parseKey(endK); let active = 0;
  for (let i = 0; i < days; i++) { const l = dayList(dkey(addDays(end, -i))); if (l.length) active++; l.forEach(mu => { m[mu] = (m[mu] || 0) + 1; }); }
  return { m, active };
}
function heatOf(m) { const mx = Math.max(0, ...Object.values(m)), h = {}; for (const [mu, v] of Object.entries(m)) if (v > 0) h[mu] = clamp(v / mx, .25, 1); return h; }
const dayMuscles = k => heatOf(rangeSets(k, 1).m);
function lastTrained(mu, endK) { const end = parseKey(endK); for (let i = 0; i < 90; i++) { if (dayList(dkey(addDays(end, -i))).includes(mu)) return i; } return null; }
// yellow (a little) -> orange -> red/pink (the most)
const heatColor = v => `hsl(${Math.round((50 - v * 62 + 360) % 360)} 92% ${Math.round(62 - v * 4)}%)`;

// anatomy: left half drawn once, mirrored for the right half. Each muscle: [id, shapes, fibre lines]
const MIR = 'transform="translate(200 0) scale(-1 1)"';
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="bpSheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
  <linearGradient id="bpSkin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--skinTop)"/><stop offset="1" style="stop-color:var(--skinBot)"/></linearGradient>
  <radialGradient id="bpFloor"><stop offset="0" style="stop-color:var(--floor)"/><stop offset="1" style="stop-color:var(--floor)" stop-opacity="0"/></radialGradient>
  <filter id="bpGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4.5"/></filter></defs></svg>`);
const BASE = '<ellipse cx="100" cy="32" rx="16" ry="20"/><path d="M91 48h18l3 18H88z"/>';
const HALF = `<path d="M100 62L86 64C72 66 60 70 55 80L57 120C60 140 64 160 66 178C66 196 63 208 65 222L100 230Z"/>
  <path d="M58 78C46 80 40 92 40 108L36 165C36 173 48 175 51 166L60 118Z"/><path d="M37 166C32 184 28 204 26 228C26 235 34 237 36 231C42 210 47 190 51 170Z"/>
  <ellipse cx="29" cy="244" rx="7" ry="13"/><path d="M65 218C59 250 59 290 65 320C69 333 88 333 92 321C96 290 98 254 100 228Z"/>
  <path d="M67 326C63 350 65 380 71 408H86C90 380 92 350 90 326Z"/><ellipse cx="78" cy="416" rx="12" ry="6"/>`;
const DELT = ['<path d="M58 77C46 79 40 91 41 107C47 103 53 99 61 95C63 87 62 81 58 77Z"/>', 'M56 80C50 86 46 94 44 104M60 84C55 90 51 96 48 102'];
const FARM = ['<path d="M38 172C33 188 30 205 29 222L35 224C40 206 45 190 48 174Z"/>', 'M42 176C38 190 35 204 33 218'];
const FRONT = [['shoulders', ...DELT],
  ['chest', '<path d="M98 75H66C60 81 58 92 60 104C66 116 84 118 98 112Z"/>', 'M96 80C86 82 74 86 64 92M96 90C86 92 76 96 66 102M96 100C88 102 80 106 72 110'],
  ['biceps', '<path d="M44 111C40 124 40 144 42 158C46 161 50 157 52 149C54 134 55 120 53 107Z"/>', 'M48 116C47 130 47 144 48 155'], ['forearms', ...FARM],
  ['obliques', '<path d="M66 124C64 144 66 166 70 190L85 197L85 126C78 124 72 123 66 124Z"/><path d="M63 104l9 3-1 6-8-2z"/><path d="M63 113l9 3-1 6-8-2z"/>', 'M70 132C70 150 72 170 76 188M77 130C77 150 78 172 80 192'],
  ['abs', '<rect x="88" y="121" width="10.5" height="16" rx="3.5"/><rect x="88" y="140" width="10.5" height="16" rx="3.5"/><rect x="88" y="159" width="10.5" height="16" rx="3.5"/><path d="M88 178h10.5v24c-4 0-8-2-10.5-6z"/>', ''],
  ['quads', '<path d="M68 234C62 256 62 290 68 314C72 318 76 318 78 312C76 290 76 258 78 238C75 234 71 233 68 234Z"/><path d="M80 236C78 260 78 288 81 312C84 316 87 314 88 308C90 286 92 262 94 240C90 236 85 235 80 236Z"/><path d="M88 292C86 302 85 312 88 320C92 322 95 316 95 306C95 298 92 292 88 292Z"/><path d="M95 240C93 256 91 272 90 286C94 284 97 268 99 248Z"/>', 'M72 246C70 268 71 290 73 308M86 246C84 268 84 290 85 306'],
  ['calves', '<path d="M70 334C66 352 68 375 74 398L79 398C80 375 81 352 81 334Z"/><path d="M84 336C88 350 89 364 86 378C84 368 83 350 84 336Z"/>', 'M75 340C74 358 75 378 77 394']];
const BACK = [['traps', '<path d="M100 52L89 61C79 67 67 71 61 78C73 82 86 92 93 110L100 136Z"/>', 'M98 58L70 76M98 70L82 88M99 84L94 108'], ['shoulders', ...DELT],
  ['lats', '<path d="M70 84C65 90 63 98 66 104C75 105 84 101 88 95C84 89 77 85 70 84Z"/><path d="M62 106C60 120 62 140 68 160C76 170 88 172 96 170C94 150 89 128 82 110C76 106 68 104 62 106Z"/>', 'M66 112C70 130 76 148 86 166M73 110C79 126 85 144 92 162M68 94C74 96 80 96 85 94'],
  ['triceps', '<path d="M44 109C40 123 40 143 43 159C47 161 51 157 52 149C54 134 55 118 54 104Z"/>', 'M48 112C47 126 47 140 48 152'], ['forearms', ...FARM],
  ['lowerback', '<path d="M98 142L89 146C87 162 87 182 89 202L98 206Z"/>', 'M93.5 150V200'],
  ['glutes', '<path d="M98 212C86 207 71 211 67 225C65 241 71 256 84 258C92 258 98 252 100 246V212Z"/>', 'M96 218C88 226 80 238 74 252M90 214C82 222 76 232 70 242'],
  ['hamstrings', '<path d="M68 264C64 283 66 301 70 318C74 322 79 320 81 314C80 296 80 280 81 264C76 262 72 262 68 264Z"/><path d="M84 264C83 282 83 300 85 316C89 320 91 316 92 310C94 294 96 278 96 264C92 262 88 262 84 264Z"/>', 'M73 270C72 288 73 304 75 316M89 270C88 288 88 302 89 312'],
  ['calves', '<path d="M68 332C62 348 64 368 72 384C75 386 77 384 77 380C77 362 77 346 77 332C74 330 71 330 68 332Z"/><path d="M80 332C80 348 80 364 81 382C84 386 87 384 88 378C92 364 92 348 88 334C85 331 82 331 80 332Z"/>', 'M78.5 386V404M72 340C70 352 71 366 74 378']];
const both = s => `${s}<g ${MIR}>${s}</g>`;
function figure(parts, heat, interactive, label) {
  const shapes = parts.map(([mu, shape, fib]) => {
    const v = heat[mu] || 0, c = v ? heatColor(v) : 'var(--body2)', b = both(shape);
    return `<g class="mu-g ${v ? 'on' : ''} ${v >= .75 ? 'hot' : ''}" ${interactive ? `data-act="muscle" data-m="${mu}"` : ''}><title>${MNAME[mu]}</title>
      ${v ? `<g class="mglow" style="fill:${c}" filter="url(#bpGlow)">${b}</g>` : ''}<g class="mu" style="fill:${c}">${b}</g><g class="sheen" fill="url(#bpSheen)">${b}</g>${fib ? `<g class="fib">${both(`<path d="${fib}"/>`)}</g>` : ''}</g>`;
  }).join('');
  return `<div class="fig"><svg viewBox="18 8 164 424"><ellipse class="floor" cx="100" cy="420" rx="56" ry="9" fill="url(#bpFloor)"/><g class="bm-base">${BASE}${both(HALF)}</g>${shapes}</svg><span>${label}</span></div>`;
}
const bodyMap = (heat, interactive, cls = '') => `<div class="bodymap ${cls}">${figure(FRONT, heat, interactive, 'Front')}${figure(BACK, heat, interactive, 'Back')}</div>`;
const heatLegend = '<div class="heat-legend"><span>a little</span><i></i><span>the most</span></div>';
const andList = a => a.length <= 2 ? a.join(' and ') : `${a.slice(0, 2).join(', ')} and ${a.length - 2} more`;
const musclePicker = (k, cls = '') => { const on = dayList(k); return `<div class="mpick ${cls}">${MUSCLES.map(([mu, n]) => `<button class="wtype ${on.includes(mu) ? 'on hot' : ''}" data-act="muscle" data-m="${mu}">${n}</button>`).join('')}</div>`; };

function weekDays() {
  const end = parseKey(sel), vals = [];
  for (let wk = 7; wk >= 0; wk--) { let n = 0; for (let d = 0; d < 7; d++) if (dayList(dkey(addDays(end, -(wk * 7 + d)))).length) n++; vals.push(n); }
  return `<div class="small muted">Training days</div><div class="big-num">${vals[7]}<small> in the last 7 days</small></div>
    <div class="vol-bars">${vals.map((v, i) => `<i class="${i === 7 ? 'now' : ''}" style="height:${Math.max(5, v / 7 * 100).toFixed(0)}%" title="${v} days"></i>`).join('')}</div><div class="small faint">last 8 weeks</div>`;
}
function mostTrained(m) {
  const list = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6), mx = list.length ? list[0][1] : 1;
  return `<div class="small muted" style="margin-bottom:8px">Most trained, 28 days</div>${list.length ? `<div class="mt-list">${list.map(([mu, n]) => `<div><span>${MNAME[mu]}</span><i><b style="width:${(n / mx * 100).toFixed(0)}%;background:${heatColor(n / mx)}"></b></i><em>${n} day${n > 1 ? 's' : ''}</em></div>`).join('')}</div>` : '<div class="small faint">Nothing yet.</div>'}`;
}

function workoutCard(anim) {
  const w = S.workouts[sel] || {}, h = linked('workout'), mins = h ? Math.round(liveVal(h)) : (+w.min || 0), mus = dayList(sel);
  return `<section class="card ${anim ? 'rise' : ''}" id="c-workout" style="--i:4">
    <div class="sec-head"><h3 class="sec-title">${icon('dumbbell', 16)} Workout</h3>${mins > 0 || mus.length || w.type === 'Rest day' ? `<span class="chip"><span class="dot" style="background:var(--good)"></span>${w.type === 'Rest day' ? 'Rest day' : 'Done'}</span>` : '<span class="small muted">Not yet</span>'}</div>
    <div class="wtypes">${WORKOUTS.map(t => `<button class="wtype ${w.type === t ? 'on' : ''}" data-act="wtype" data-t="${t}">${t}</button>`).join('')}</div>
    <div class="wo-mini"><div class="grow">
      <div class="row"><label class="field" style="width:90px">Minutes<input class="input" type="number" min="0" max="600" data-workout="min" value="${mins || ''}" placeholder="0"></label>
        <label class="field grow">Notes<input class="input" data-workout="note" value="${esc(w.note || '')}" placeholder="how it went"></label></div>
      <div class="small muted" style="margin:12px 0 6px">Muscles you trained</div>${musclePicker(sel, 'sm')}
      <button class="btn ghost" style="margin-top:8px" data-act="nav" data-view="workout">Open muscle map ${icon('chevR', 12)}</button></div>
      <div class="mapcard mini">${bodyMap(dayMuscles(sel), true, 'small')}</div></div></section>`;
}
let mapRange = null;
function viewWorkout() {
  const isToday = sel === todayKey(), mus = dayList(sel);
  const range = mapRange || (mus.length ? 1 : 28);
  const r28 = rangeSets(sel, 28), rr = range === 28 ? r28 : rangeSets(sel, range), heat = heatOf(rr.m);
  const top = Object.entries(r28.m).sort((a, b) => b[1] - a[1])[0], untrained = MUSCLES.filter(([mu]) => !r28.m[mu]).map(x => x[1]);
  const hist = []; for (let i = 0; i < 28; i++) { const k = dkey(addDays(parseKey(sel), -i)); if (dayList(k).length) hist.push(k); }
  const rangeName = { 1: isToday ? 'today' : 'this day', 7: 'last 7 days', 28: 'last 28 days' }[range];
  const big = range === 1 ? `${mus.length}<small> muscle${mus.length === 1 ? '' : 's'}</small>` : `${rr.active}<small> training day${rr.active === 1 ? '' : 's'}</small>`;
  return `<div class="row rise"><div class="grow"><div class="small muted">${longDate(parseKey(sel))} · the last 28 days</div>
      <h1 class="wo-line">${top ? `${MNAME[top[0]]} ${['chest', 'lowerback'].includes(top[0]) ? 'gets' : 'get'} the most work. <span>Trained ${top[1]} day${top[1] > 1 ? 's' : ''} in the last 28.</span>` : 'Start tracking. <span>Tap the muscles you trained and they light up.</span>'}</h1>
      <div class="small muted">${r28.active} training days in 28 days · ${untrained.length ? `${andList(untrained)} untrained` : 'every muscle trained'}</div></div>
      ${isToday ? '' : `<button class="btn" data-act="wo-today">${icon('chevL', 13)} Back to today</button>`}</div>
    <div class="wo-hero rise" style="--i:1">
      <div class="mapcard"><div class="row"><div class="grow"><div class="small" style="opacity:.75">Muscle map, ${rangeName}</div><div class="big-num">${big}</div></div>
          <div class="seg">${[[1, isToday ? 'Today' : 'Day'], [7, '7 days'], [28, '28 days']].map(([r, n]) => `<button class="${range === r ? 'on' : ''}" data-act="wo-range" data-r="${r}">${n}</button>`).join('')}</div></div>
        ${bodyMap(heat, range === 1, 'big')}${heatLegend}
        ${range === 1 ? '<div class="small" style="opacity:.6;text-align:center;margin-top:4px">Tap a muscle on the body to mark it</div>' : ''}</div>
      <div class="wo-side">
        <section class="card"><div class="sec-head"><h3 class="sec-title">${icon('dumbbell', 16)} What did you train ${isToday ? 'today' : 'this day'}?</h3>${mus.length ? `<button class="btn ghost" data-act="mclear">Clear</button>` : ''}</div>${musclePicker(sel)}</section>
        <div class="two"><section class="card">${mostTrained(r28.m)}</section><section class="card">${weekDays()}</section></div>
      </div></div>
    <div class="wo-grid" style="margin-top:18px">
      <section class="card rise" style="--i:2"><h3 class="sec-title" style="margin-bottom:10px">Days since you trained each muscle</h3>
        <div class="since">${MUSCLES.map(([mu, n]) => { const d = lastTrained(mu, sel); return `<div class="${d == null ? 'never' : d === 0 ? 'now' : d >= 7 ? 'due' : ''}"><span>${n}</span><b>${d == null ? '—' : d === 0 ? 'today' : d === 1 ? '1 day' : d + ' days'}</b></div>`; }).join('')}</div></section>
      <section class="card rise" style="--i:3"><h3 class="sec-title" style="margin-bottom:6px">Recent days</h3>
        ${hist.length ? hist.slice(0, 10).map(k => `<div class="ev" data-act="day-wo" data-k="${k}" style="cursor:pointer"><span class="t" style="width:80px">${shortDate(parseKey(k))}</span><span class="grow small">${dayList(k).map(mu => MNAME[mu]).join(', ')}</span></div>`).join('') : '<div class="small muted">Nothing marked in the last 4 weeks.</div>'}</section>
    </div>`;
}
function refreshWorkout() { save(); if (view === 'today') swapCard('c-workout', workoutCard(false)); else if (view === 'workout') render(true); }
Object.assign(ACT, {
  muscle: a => { const w = S.workouts[sel] = S.workouts[sel] || {}, mu = a.dataset.m; w.manual = w.manual || [];
    const i = w.manual.indexOf(mu); if (i >= 0) w.manual.splice(i, 1); else { w.manual.push(mu); if (!w.type || w.type === 'Rest day') w.type = 'Gym'; } refreshWorkout(); },
  mclear: () => { const w = S.workouts[sel]; if (w) w.manual = []; refreshWorkout(); },
  'wo-range': a => { mapRange = +a.dataset.r; render(true); },
  b3turn: a => { if (window.body3dTurn) body3dTurn(a.dataset.s); },
  'wo-today': () => { sel = todayKey(); go('workout'); },
  'day-wo': a => { sel = a.dataset.k; mapRange = 1; go('workout', true); },
});
VIEWS.workout = viewWorkout;

// ---------------------------------------------------------------- events
document.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (!a) return; const fn = ACT[a.dataset.act]; if (fn) { e.preventDefault(); fn(a, e); } });
document.addEventListener('submit', e => { const f = e.target; const fn = FORM[f.dataset.form]; if (fn) { e.preventDefault(); fn(f); } });
let noteT;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'note') { clearTimeout(noteT); const k = sel; noteT = setTimeout(() => { if (t.value.trim()) S.notes[k] = t.value; else delete S.notes[k]; save(); }, 400); }
  if (t.dataset.mealText) { const m = S.meals[sel] = S.meals[sel] || {}; const x = m[t.dataset.mealText] = m[t.dataset.mealText] || {}; x.text = t.value; clearTimeout(noteT); noteT = setTimeout(save, 400); }
  if (t.dataset.workout === 'note') { (S.workouts[sel] = S.workouts[sel] || {}).note = t.value; clearTimeout(noteT); noteT = setTimeout(save, 400); }
  if (t.form && t.form.dataset.form === 'sleep') updateSleepCalc();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.mealText) { const x = S.meals[sel][t.dataset.mealText]; if (t.value.trim() && !x.on) { x.on = true; changed(['meals']); } else save(); }
  if (t.dataset.workout === 'min') {
    const v = Math.max(0, +t.value || 0), h = linked('workout');
    if (h) { if (S.timer && S.timer.hid === h.id) S.timer = null; setVal(h.id, v); } else (S.workouts[sel] = S.workouts[sel] || {}).min = v;
    changed(['workout']);
  }
  if (t.dataset.set) { S[t.dataset.set] = t.dataset.set === 'currency' ? cleanCur(t.value) : (t.value.trim() || defaults()[t.dataset.set]); save(); render(true); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && curModal) { closeModal(); return; }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (typing || curModal || e.metaKey || e.ctrlKey || e.altKey) return;
  const n = +e.key; if (n >= 1 && n <= NAV.length) { go(NAV[n - 1][0]); return; }
  if (e.key.toLowerCase() === 't') { sel = todayKey(); go('today'); }
  if (view === 'today' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const d = addDays(parseKey(sel), e.key === 'ArrowLeft' ? -1 : 1); if (dkey(d) <= todayKey()) { sel = dkey(d); go('today', true); }
  }
});

// live timers + midnight rollover
let lastDay = todayKey();
setInterval(() => {
  const tk = todayKey();
  if (tk !== lastDay) { if (sel === lastDay) sel = tk; lastDay = tk; render(true); checkMonth(); return; }
  if (S.timer && view === 'today' && S.timer.date === sel) refreshToday({ timerOnly: true });
}, 1000);

// month rollover: show last month's report, then ask for this month's money
function checkMonth() {
  const cur = mkey(new Date()), prev = addMonths(cur, -1);
  if (!S.months[cur] && (S.months[prev] || monthExp(prev).length) && S.reportSeen < prev) {
    S.reportSeen = prev; save(); setTimeout(() => reportModal(prev, true), 900);
  }
}

// ---------------------------------------------------------------- start
document.documentElement.dataset.theme = S.theme;
tellNativeTheme();
render();
checkMonth();
if (!S.name) setTimeout(() => { if (!curModal) nameModal(); }, 400);
