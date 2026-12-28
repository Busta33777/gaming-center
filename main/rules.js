// What may be in somebody's profile, settings and notes, whether it was typed here or came from online. Pure logic, no files and no
// internet, so the iPhone app uses the same rules.
const crypto = require('crypto');
const P = require('./progress');
const others = require('./others');
const consoles = require('./consoles');

// The keys that can open the overlay. Only the PC has one, see ingame.js.
let KEYS = [];
const key = v => (KEYS.includes(v) ? v : undefined);
const useKeys = l => void (KEYS = l);

function normalize(s) {
  const b = P.blank();
  if (!s || typeof s !== 'object') return b;
  for (const k of Object.keys(b))
    if (s[k] === undefined || s[k] === null || typeof s[k] !== typeof b[k] || Array.isArray(s[k]) !== Array.isArray(b[k])) s[k] = b[k];
  s.totals = { ...b.totals, ...s.totals };
  return s;
}

const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, n) : undefined);
const num = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : undefined);
const hex = v => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : undefined);
const id = v => (/^[\w\-:.]{1,80}$/.test(v || '') ? v : undefined);
const ids = (v, n) => (Array.isArray(v) ? v.map(id).filter(Boolean).slice(0, n) : undefined);
const bool = v => (typeof v === 'boolean' ? v : undefined);
const file = v => (v === null ? null : /^[\w-]+\.(png|jpg|jpeg|webp|gif)$/i.test(v || '') ? v : undefined);
// Years of service is deliberately absent: there is no way to send one in.
const PROFILE = {
  name: v => str(v, 32),
  tagline: v => str(v, 80),
  bio: v => str(v, 600),
  location: v => str(v, 40),
  mood: v => str(v, 60),
  avatar: id,
  avatarFile: file,
  avatarShape: id,
  frame: id,
  background: id,
  backgroundFile: file,
  backgroundGame: v => (v === null ? null : id(v)),
  bgDim: v => num(v, 0, 90),
  bgBlur: v => num(v, 0, 30),
  accent: id,
  accentA: hex,
  accentB: hex,
  base: id,
  font: id,
  nameStyle: id,
  title: id,
  layout: id,
  radius: v => num(v, 0, 28),
  glass: v => num(v, 20, 100),
  everywhere: bool,
  showcases: v => ids(v, 12),
  favGame: v => (v === null ? null : id(v)),
  favGrid: v => ids(v, 6),
  cardPicks: v => ids(v, 6),
  note: v => str(v, 1000),
  noteTitle: v => str(v, 40),
  creatorText: v => str(v, 18),
  creatorStyle: id,
  effect: id,
  avatarSize: id,
  nameSize: id,
  columns: id,
  panel: id,
};
const SETTINGS = {
  sound: bool,
  motion: bool,
  tray: bool,
  startup: bool,
  freeGames: bool,
  intro: bool,
  introStyle: v => (['machine', 'pull', 'arcade', 'games'].includes(v) ? v : undefined),
  share: bool,
  shareGames: bool,
  shareAsked: bool,
  overlay: bool,
  overlayHint: bool,
  overlayKeys: v => key(v),
  overlaySteam: v => key(v),
  view: id,
  tile: v => num(v, 110, 260),
  sort: id,
  mode: v => (['auto', 'light', 'dark'].includes(v) ? v : undefined),
  noServices: v => (typeof v === 'string' && /^[a-z,]{0,80}$/.test(v) ? v : undefined), // the ones switched off
};
const META = { fav: bool, hidden: bool, status: v => (v === null ? null : id(v)), rating: v => num(v, 0, 5), notes: v => str(v, 4000) };
function assign(target, src, rules) {
  for (const [k, v] of Object.entries(src || {})) {
    if (!Object.hasOwn(rules, k)) continue;
    const c = rules[k](v);
    if (c !== undefined) target[k] = c;
  }
}

const cleanLists = l =>
  (Array.isArray(l) ? l : [])
    .slice(0, 100)
    .map(c => ({ id: id(c?.id) || crypto.randomUUID(), name: str(c?.name, 40) || 'Collection', games: ids(c?.games, 5000) || [] }));
// What came from online follows the same rules as what is typed here. Simple values this version doesn't know are passed on, because
// another PC may already have a newer version.
function fromOnline(d) {
  if (!d || typeof d !== 'object' || d.v !== 1) throw new Error('Your online progress couldn’t be read.');
  const checked = (src, rules) => {
    const o = {};
    for (const [k, v] of Object.entries(src || {}))
      if (
        !Object.hasOwn(rules, k) &&
        /^\w{1,30}$/.test(k) &&
        k !== '__proto__' &&
        (['number', 'boolean'].includes(typeof v) || (typeof v === 'string' && v.length < 1000))
      )
        o[k] = v;
    assign(o, src, rules);
    return o;
  };
  const { link, epicFriends, ...s } = consoles.tidy(others.tidy(normalize({ ...d })));
  return {
    ...s,
    profile: checked(d.profile, PROFILE),
    settings: checked(d.settings, SETTINGS),
    meta: Object.fromEntries(
      Object.entries(s.meta)
        .filter(([k]) => id(k))
        .map(([k, v]) => [k, checked(v, META)]),
    ),
    collections: cleanLists(d.collections),
  };
}

module.exports = { PROFILE, SETTINGS, META, assign, normalize, cleanLists, fromOnline, useKeys, str, num, hex, id, ids, bool, file };
