// Brings together the progress from two of a person's PCs. Pure logic, no files and no internet.
//
// base is the copy both started from, mine is this PC's and theirs is the online one. Whatever this PC changed since base is added
// to theirs, so cards opened on a laptop and cards opened on a desktop both count, and nothing is counted twice.
const MAX_BADGE = 5;
const LEVEL_GEMS = 25;
// These belong to the PC, not to the person.
const DEVICE = ['startup', 'tray', 'mode', 'sound', 'motion', 'tile', 'overlay', 'overlayHint', 'overlayKeys', 'overlaySteam'];
// Only used by the PC itself, so they are never sent.
const LOCAL = ['link', 'epicFriends'];

const sorted = v =>
  Array.isArray(v)
    ? v.map(sorted)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .filter(k => v[k] !== undefined)
            .map(k => [k, sorted(v[k])]),
        )
      : v;
const text = v => JSON.stringify(sorted(v)) ?? '';
const same = (a, b) => text(a) === text(b);
const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const num = v => (Number.isFinite(v) ? v : 0);
const keys = (...l) => [...new Set(l.flatMap(o => Object.keys(obj(o))))].filter(k => k !== '__proto__');

// What goes online: everything except what belongs to this PC.
function portable(s) {
  const o = { ...s, settings: { ...s.settings } };
  for (const k of LOCAL) delete o[k];
  for (const k of DEVICE) delete o.settings[k];
  return JSON.parse(JSON.stringify(o));
}
// The count of uploads per PC (sync) changes with every upload, so it doesn't make two copies different.
const equal = (a, b) => same({ ...a, sync: 0 }, { ...b, sync: 0 });

const add = (b, m, t) => Math.max(0, num(t) + num(m) - num(b));
const adds = (b, m, t) => Object.fromEntries(keys(m, t).map(k => [k, add(obj(b)[k], obj(m)[k], obj(t)[k])]));
const six = (b, m, t) =>
  Object.fromEntries(keys(m, t).map(k => [k, [0, 1, 2, 3, 4, 5].map(i => add(obj(b)[k]?.[i], obj(m)[k]?.[i], obj(t)[k]?.[i]))]));
const most = (m, t) => Object.fromEntries(keys(m, t).map(k => [k, Math.max(num(obj(m)[k]), num(obj(t)[k]))]));
// Field by field: what this PC changed wins, the rest comes from the other copy.
function fields(b, m, t) {
  const out = {};
  for (const k of keys(m, t)) {
    const v = same(obj(b)[k], obj(m)[k]) ? obj(t)[k] : obj(m)[k];
    if (v !== undefined) out[k] = v;
  }
  return out;
}
function lists(b, m, t) {
  const by = l => Object.fromEntries((Array.isArray(l) ? l : []).filter(c => c?.id).map(c => [c.id, c])),
    [B, M, T] = [by(b), by(m), by(t)];
  return keys(T, M)
    .map(k => (same(B[k], M[k]) ? T[k] : M[k]))
    .filter(Boolean);
}
const day = s => {
  const [y, m, d] = String(s || '')
    .split('-')
    .map(Number);
  return y ? y * 10000 + m * 100 + d : 0;
};

function merge(base, mine, theirs) {
  const b = obj(base),
    m = obj(mine),
    t = obj(theirs);
  const paid = [b, m, t].map(x => num(x.paidLevel));
  // Both PCs may have paid out the gems for the same level.
  const twice = Math.max(0, Math.min(paid[1], paid[2]) - paid[0]) * LEVEL_GEMS;
  const out = {
    v: 1,
    xp: add(b.xp, m.xp, t.xp),
    gems: Math.max(0, add(b.gems, m.gems, t.gems) - twice),
    opened: adds(b.opened, m.opened, t.opened),
    bonus: adds(b.bonus, m.bonus, t.bonus),
    cards: six(b.cards, m.cards, t.cards),
    foils: six(b.foils, m.foils, t.foils),
    seen: Object.fromEntries(keys(m.seen, t.seen).map(k => [k, num(obj(m.seen)[k]) | num(obj(t.seen)[k])])),
    badges: Object.fromEntries(Object.entries(adds(b.badges, m.badges, t.badges)).map(([k, v]) => [k, Math.min(MAX_BADGE, v)])),
    foilSets: most(m.foilSets, t.foilSets),
    totals: adds(b.totals, m.totals, t.totals),
    daily: day(m.daily) >= day(t.daily) ? m.daily || '' : t.daily,
    paidLevel: Math.max(paid[1], paid[2]),
    profile: fields(b.profile, m.profile, t.profile),
    meta: Object.fromEntries(keys(m.meta, t.meta).map(k => [k, fields(obj(b.meta)[k], obj(m.meta)[k], obj(t.meta)[k])])),
    collections: lists(b.collections, m.collections, t.collections),
    settings: fields(b.settings, m.settings, t.settings),
    peak: most(m.peak, t.peak),
    edited: Math.max(num(m.edited), num(t.edited)),
    sync: most(m.sync, t.sync),
    known: fields(b.known, m.known, t.known),
    played: adds(b.played, m.played, t.played),
    worlds: most(m.worlds, t.worlds),
    xbox: same(obj(b.xbox), obj(m.xbox)) ? obj(t.xbox) : obj(m.xbox),
    titles: fields(b.titles, m.titles, t.titles),
    typed: fields(b.typed, m.typed, t.typed),
  };
  // Anything a newer version of the app added is passed on untouched.
  for (const [k, v] of Object.entries(fields(b, m, t))) if (!(k in out) && !LOCAL.includes(k)) out[k] = v;
  return out;
}

// The first time a PC with its own progress signs in to an account that already has some. Both were earned from the same games, so
// they aren't added up: whichever got further is used, and only notes, looks and collections are filled in from the other one.
const EARNED = [
  'xp',
  'gems',
  'opened',
  'bonus',
  'cards',
  'foils',
  'seen',
  'badges',
  'foilSets',
  'totals',
  'daily',
  'paidLevel',
  'played',
  'worlds',
];
const further = (a, b) => num(a.xp) - num(b.xp) || num(a.gems) - num(b.gems);
function join(here, online) {
  const [win, other] = further(here, online) > 0 ? [here, online] : [online, here];
  const out = merge({}, win, other),
    only = merge({}, win, {});
  for (const k of EARNED) out[k] = only[k];
  return out;
}

module.exports = { merge, join, portable, equal, further, DEVICE };
