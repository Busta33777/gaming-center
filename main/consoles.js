// Console games in the library: Xbox games from the person's linked Xbox account (xbox.js asks for them), and Xbox and PlayStation
// games they type in themselves. Sony has no official way for other apps to read them. Pure logic, no files and no internet.
//
// In the progress: xbox { id, name, score } is the linked account, titles are its games and typed those typed in. An entry has
// n name, m minutes, t last played, g and o achievements unlocked and in total, a pictures. Xbox adds i its number, p its Windows
// name, d where it runs (c console, w Windows), r rare unlocks, s Gamerscore, y genres, e release date and x a square picture.
const crypto = require('crypto');
const { image, str } = require('./card');

const ART = ['cap', 'hero', 'logo', 'head', 'icon'];
const MAX_MINUTES = 6e6;
const MAX_HOURS = 50000;
const MAX_TROPHIES = 5000;

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const whole = (v, max) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
const plain = n =>
  String(n || '')
    .replace(/[™®©]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const same = n => {
  const s = plain(n).toLowerCase().normalize('NFKD');
  return s.replace(/[^\p{L}\p{N}]/gu, '') || s;
};
// Leaves out what is empty, so the progress stays small.
const slim = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v && !(Array.isArray(v) && !v.length)));
const pictures = a => {
  const o = Object.fromEntries(ART.filter(k => image(obj(a)[k])).map(k => [k, a[k]]));
  return Object.keys(o).length || a ? o : undefined;
};

const TITLE = /^(xbox:[\w\-:.]{1,60}|mc:bedrock)$/;
const TYPED = /^(psn:|xbox:typed-)[0-9a-f]{16}$/;
// What came from a file or from online follows the same rules as what is made here.
function tidy(s) {
  const each = (v, ok, f) =>
    Object.fromEntries(
      Object.entries(obj(v))
        .slice(0, 5000)
        .filter(([k, x]) => ok.test(k) && str(x?.n, 80))
        .map(([k, x]) => [k, slim(f(x))]),
    );
  const base = x => ({
    n: str(x.n, 80),
    m: whole(x.m, MAX_MINUTES),
    t: whole(x.t, 5e9),
    g: Math.min(whole(x.g, 1e5), whole(x.o, 1e5)),
    o: whole(x.o, 1e5),
    a: pictures(x.a),
  });
  s.titles = each(s.titles, TITLE, x => ({
    ...base(x),
    i: /^\d{1,12}$/.test(x.i || '') ? x.i : '',
    p: /^[\w.-]{3,55}$/.test(x.p || '') ? x.p : '',
    d: /^c?w?$/.test(x.d || '') ? x.d : '',
    r: whole(x.r, 1e5),
    s: whole(x.s, 1e6),
    y: (Array.isArray(x.y) ? x.y : []).filter(g => /^[A-Z][A-Za-z ]{1,20}$/.test(g)).slice(0, 8),
    e: whole(x.e, 5e9),
    x: image(x.x) || '',
  }));
  for (const [k, x] of Object.entries(s.titles)) if (!x.i) delete s.titles[k];
  s.typed = each(s.typed, TYPED, base);
  const x = obj(s.xbox);
  s.xbox = /^\d{5,20}$/.test(x.id || '') ? { id: x.id, name: str(x.name, 32) || 'Xbox player', score: whole(x.score, 1e8) } : {};
  return s;
}

// ---- Xbox ----
// The key the same game has when others.js finds it installed on a PC.
const onPc = p => (!p ? '' : p === 'Microsoft.MinecraftUWP' ? 'mc:bedrock' : 'xbox:' + p);
// A game keeps the key it first had, because its cards and packs belong to that key.
function link(s, { id, name }) {
  if (s.xbox.id && s.xbox.id !== id) unlink(s);
  s.xbox = { id, name, score: s.xbox.score || 0 };
}
// Puts the newest answer from Xbox in the progress. Says whether anything changed.
function take(s, { name, score, list }) {
  const before = JSON.stringify([s.xbox, s.titles]),
    keyOf = new Map(Object.entries(s.titles).map(([k, x]) => [x.i, k]));
  for (const t of list) {
    const pc = onPc(t.pfn);
    let k = keyOf.get(t.id);
    if (!k) {
      // A game that was typed in before keeps its cards too.
      const mine = Object.keys(s.typed).find(o => on(o) === 'xbox' && same(s.typed[o].n) === same(t.name));
      k = pc === 'mc:bedrock' || (pc && s.known[pc]) ? pc : mine || 'xbox:' + t.id;
      if (s.titles[k]) k = 'xbox:' + t.id;
    }
    const old = s.titles[k] || {};
    // Xbox often leaves out the total for newer games. The game's own list has it, see counted(). Until then nothing is shown, so an
    // unfinished game never looks complete.
    const total = old.o >= t.got ? old.o : t.total >= t.got ? t.total : 0;
    s.titles[k] = slim({
      ...old,
      i: t.id,
      n: t.name,
      p: t.pfn,
      d: (t.console ? 'c' : '') + (t.pc ? 'w' : ''),
      m: Math.max(t.min || 0, old.m || 0),
      t: Math.max(t.last, old.t || 0),
      g: t.got,
      o: total,
      s: t.score,
      y: t.genres,
      e: t.release,
      // Without a proper cover, others.js looks for one, and the square picture is used if there is none.
      a: t.art.cap ? pictures(t.art) : old.a,
      x: t.art.cap ? '' : t.art.box,
    });
  }
  s.xbox = { ...s.xbox, name, score };
  return JSON.stringify([s.xbox, s.titles]) !== before;
}
const titleKey = (s, id) => Object.keys(s.titles).find(k => s.titles[k].i === String(id));
// The totals from a game's own list of achievements.
function counted(s, id, { got, total, rare }) {
  const x = s.titles[titleKey(s, id)];
  if (!x || ((x.g || 0) === got && (x.o || 0) === total && (x.r || 0) === rare)) return false;
  Object.assign(x, { g: got, o: total, r: rare });
  return true;
}
// Games that are also on one of the person's PCs keep their place, everything else from Xbox leaves the library.
function unlink(s) {
  s.xbox = {};
  for (const [k, x] of Object.entries(s.titles))
    if (s.known[k] && x.p) s.titles[k] = { n: x.n, i: x.i, p: x.p, d: x.d || 'w' };
    else delete s.titles[k];
}
// Names under which others.js finds games that already have another key here.
const aliases = s =>
  new Map(
    Object.entries(s.titles)
      .map(([k, x]) => [onPc(x.p), k])
      .filter(([pc, k]) => pc && pc !== k),
  );
const rare = s => Object.values(s.titles).reduce((a, x) => a + (x.r || 0), 0);

// ---- typed in ----
const ON = {
  psn: { name: 'PlayStation', start: 'psn:', prize: 'trophies', got: 'Trophies earned', all: 'Trophies in the game' },
  xbox: { name: 'Xbox', start: 'xbox:typed-', prize: 'achievements', got: 'Achievements unlocked', all: 'Achievements in the game' },
};
const on = k => k.split(':')[0];
const DAY = /^(20\d\d|19\d\d)-(\d\d)-(\d\d)$/;
function check(c, { name, hours, got, total, last } = {}) {
  const n = str(plain(name), 80);
  if (!n) throw new Error('Give the game a name.');
  const num = (v, max, what, exact) => {
    if (v === '' || v === undefined || v === null) return 0;
    const x = +v;
    if (!Number.isFinite(x) || x < 0 || (exact && !Number.isInteger(x))) throw new Error(`${what} should be a number, or left empty.`);
    if (x > max) throw new Error(`${what} can’t be more than ${max.toLocaleString('en-US')}.`);
    return x;
  };
  const h = num(hours, MAX_HOURS, 'Hours played'),
    g = num(got, MAX_TROPHIES, c.got, true),
    o = num(total, MAX_TROPHIES, c.all, true);
  if (g && !o) throw new Error(`Fill in how many ${c.prize} the game has too.`);
  if (g > o) throw new Error(`You can’t have more ${c.prize} than the game has.`);
  let t = 0;
  if (last) {
    const m = DAY.exec(last),
      d = m && new Date(+m[1], m[2] - 1, +m[3], 12);
    if (!d || d.getDate() !== +m[3]) throw new Error('That date doesn’t exist.');
    if (d.getTime() > Date.now() + 86400000) throw new Error('That date is still to come.');
    t = Math.floor(d.getTime() / 1000);
  }
  return { n, m: Math.round(h * 60), g, o, t };
}
// Whether a game with this name is there already, typed in or from the linked Xbox account.
const taken = (s, store, n, but) =>
  Object.entries(s.typed).some(([k, x]) => k !== but && on(k) === store && same(x.n) === same(n)) ||
  (store === 'xbox' && !!s.xbox.id && Object.values(s.titles).some(x => same(x.n) === same(n)));
// store: psn or xbox. The key comes from the name, so the same game added on two PCs is one game.
function add(s, store, form) {
  const c = Object.hasOwn(ON, store) && ON[store];
  if (!c) throw new Error('Pick Xbox or PlayStation.');
  const x = check(c, form),
    hash = crypto.createHash('sha256').update(`${store}|${same(x.n)}`);
  let k = c.start + hash.digest('hex').slice(0, 16);
  if (taken(s, store, x.n)) throw new Error(`That ${c.name} game is already in your library. Open its page to change it.`);
  // Another game had this name before it was renamed.
  if (s.typed[k]) k = c.start + crypto.randomBytes(8).toString('hex');
  s.typed[k] = slim(x);
  return k;
}
function edit(s, k, form) {
  const old = s.typed[k];
  if (!old) throw new Error('That game is no longer in your library.');
  const c = ON[on(k)],
    x = check(c, form);
  if (taken(s, on(k), x.n, k)) throw new Error(`Another ${c.name} game already has that name.`);
  // A new name may lead to a different picture.
  s.typed[k] = slim({ ...x, a: same(old.n) === same(x.n) ? old.a : undefined });
  return k;
}
function remove(s, k) {
  if (!s.typed[k]) throw new Error('That game is no longer in your library.');
  delete s.typed[k];
}

// ---- the library ----
const blank = {
  kind: 'game',
  recent: 0,
  installed: false,
  size: 0,
  dir: null,
  update: false,
  genres: [],
  release: 0,
  added: 0,
  review: 0,
  meta: 0,
  pad: null,
  dev: null,
  ach: null,
};
const artOf = x => {
  const a = x.a || {},
    l = p => (a[p] ? [a[p]] : []),
    box = x.x ? [x.x] : [];
  return { cap: [...l('cap'), ...box], hero: l('hero'), logo: l('logo'), head: l('head'), icon: [...l('icon'), ...box] };
};
const achOf = x => (x.o ? { got: Math.min(x.g || 0, x.o), total: x.o } : null);
// main: the games from Steam and Epic. more: those others.js found. Gives more back with the console games added. A game that is also
// installed here shows up once, with whichever playtime is longer: Xbox counts the same hours the app does.
function shelve(s, main, more) {
  const off = String(s.settings.noServices || '').split(','),
    out = [...more],
    at = new Map(out.map((g, i) => [g.key, i])),
    twins = new Map();
  for (const g of main) if (g.kind === 'game' && !g.guest && !twins.has(same(g.name))) twins.set(same(g.name), g);
  for (const [key, x] of Object.entries(s.titles)) {
    const store = key.split(':')[0];
    if (off.includes('xbox') || off.includes(store)) continue;
    const i = at.get(key),
      twin = (x.d || '').includes('w') ? twins.get(same(x.n)) : null;
    // The same game on Steam or Epic signs in to Xbox too, so Xbox counts those hours a second time.
    if (twin && i === undefined && x.d === 'w') continue;
    const min = Math.max(0, (x.m || 0) - (twin?.minutes || 0));
    const extra = { ach: achOf(x), score: x.s || 0, genres: x.y || [], release: x.e || 0, xbox: x.i, console: x.d !== 'w' };
    if (i === undefined)
      out.push({
        ...blank,
        key,
        store,
        id: key.slice(store.length + 1),
        name: x.n,
        via: 'the Xbox app',
        minutes: min,
        last: x.t || 0,
        art: artOf(x),
        ...extra,
        away: !(x.d || '').includes('w'),
      });
    else {
      const g = out[i],
        art = artOf(x);
      out[i] = { ...g, ...extra, minutes: Math.max(g.minutes, min), last: Math.max(g.last, x.t || 0), art: g.art.cap.length ? g.art : art };
    }
  }
  // Once Xbox itself shares a game, its numbers are used and the typed ones wait in case the account is unlinked.
  const real = new Set(s.xbox.id ? Object.values(s.titles).map(x => same(x.n)) : []);
  for (const [key, x] of Object.entries(s.typed)) {
    const store = on(key);
    if (store === 'xbox' && real.has(same(x.n))) continue;
    out.push({
      ...blank,
      key,
      store,
      id: key.slice(store.length + 1),
      name: x.n,
      typed: true,
      via: 'your ' + ON[store].name,
      minutes: x.m || 0,
      last: x.t || 0,
      ach: achOf(x),
      art: artOf(x),
      console: true,
      away: true, // can't be started or installed from this PC
    });
  }
  return out;
}

module.exports = { tidy, link, unlink, take, counted, titleKey, aliases, rare, add, edit, remove, shelve, same, TITLE, TYPED };
