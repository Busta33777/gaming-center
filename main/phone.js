// The phone app. When somebody connects a phone, this keeps a private copy of their library and profile on the online service
// (server/worker.js), which only their own connected phones can open. Nothing is sent before a phone is being connected, and
// disconnecting deletes the copy.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { cleanProfile, image, str } = require('./card');

const DAY = 86400000;
const MAX = { main: 1000000, ach: 1900000 }; // the service refuses anything bigger
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const pack = o => zlib.gzipSync(JSON.stringify(o), { level: 9 });

// ---- what the phone gets ----
// pictures: { avatar, background } as data addresses, for people who use their own.
// edited: the last profile change from a phone that arrived here, so the phone knows it was saved.
function build({ save, library, sum, name, who, owner, version, friends, latest, pictures, edited = 0 }) {
  const src = save.profile || {},
    shown = library.filter(g => !save.meta[g.key]?.hidden),
    has = new Set(shown.map(g => g.key));
  const only = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => has.has(k)));
  const profile = { ...cleanProfile(src), location: str(src.location, 40), favGrid: (src.favGrid || []).filter(k => has.has(k)) };
  profile.name = str(src.name, 32) || str(name, 32) || 'Player';
  if (!owner) {
    delete profile.creatorText;
    delete profile.creatorStyle;
  }
  for (const k of ['favGame', 'backgroundGame']) if (!has.has(profile[k])) delete profile[k];
  return {
    v: 1,
    app: version,
    edit: true,
    edited,
    owner: !!owner,
    who: str(who, 32) || '', // the username of the account, for the opening animation
    profile,
    pictures,
    sum: {
      ...Object.fromEntries(['level', 'into', 'need', 'max', 'gems', 'totalPacks', 'badges'].map(k => [k, sum[k]])),
      packs: only(sum.packs),
      craftable: sum.craftable.filter(k => has.has(k)).length,
    },
    totals: save.totals,
    cards: only(save.cards),
    foils: only(save.foils),
    crafted: only(save.badges),
    foilSets: only(save.foilSets),
    collections: save.collections.map(c => ({ name: c.name, games: c.games.filter(k => has.has(k)) })).filter(c => c.games.length),
    latest: latest.filter(x => has.has(x.k)),
    friends,
    games: shown.map(g => {
      const m = save.meta[g.key] || {},
        art = {};
      for (const a of ['cap', 'hero', 'logo', 'head']) {
        const u = (g.art[a] || []).filter(image).slice(0, 2);
        if (u.length) art[a] = u;
      }
      // Only for games that show them, because the whole library goes to the phone.
      const shots = save.cards[g.key] || save.foils[g.key] ? (g.art.shots || []).filter(image) : [],
        mark = save.badges[g.key] || save.foilSets[g.key] ? [...(g.art.mark || []), ...(g.art.icon || [])].filter(image).slice(0, 2) : [];
      if (shots.length) art.shots = shots;
      if (mark.length) art.mark = mark;
      return {
        key: g.key,
        name: str(g.name, 160),
        store: g.store,
        kind: g.kind,
        ...(g.xbox ? { xbox: true } : {}),
        ...(g.typed ? { typed: true } : {}),
        minutes: g.minutes,
        last: g.last,
        ...(g.installed ? { installed: true, size: g.size } : {}),
        ...(g.ach ? { ach: { got: g.ach.got, total: g.ach.total } } : {}),
        ...(m.fav ? { fav: true } : {}),
        ...(m.status ? { status: m.status } : {}),
        ...(m.rating ? { rating: m.rating } : {}),
        ...(m.notes ? { notes: m.notes } : {}),
        art,
      };
    }),
  };
}
// Every achievement in every game, from its saved file (g.file, or in dir), as short lists because there are thousands of them. The games played last go in first, in case
// it ever gets too big.
async function buildAch(dir, games) {
  const out = {},
    order = [...games].sort((a, b) => b.last - a.last || b.minutes - a.minutes);
  for (const g of order) {
    let d;
    try {
      d = JSON.parse(await fs.promises.readFile(g.file || path.join(dir, g.id + '.json'), 'utf8'));
    } catch {
      continue;
    }
    if (!d.items?.length) continue;
    out[g.key] = d.items.map(a => [
      a.name,
      a.desc,
      (a.got ? a.icon : a.gray || a.icon) || '',
      a.got ? 1 : 0,
      a.at,
      a.pct,
      a.hidden ? 1 : 0,
      a.now,
      a.max,
    ]);
  }
  let buf = pack({ v: 1, games: out });
  const keys = Object.keys(out);
  while (buf.length > MAX.ach && keys.length) {
    for (const k of keys.splice(-Math.ceil(keys.length / 10))) delete out[k];
    buf = pack({ v: 1, games: out });
  }
  return buf;
}

// ---- keeping it up to date ----
let hooks = null,
  file = null,
  kept = {}, // per Steam account: { on, sent, at, achSent, achAt, edited }
  now = { phones: [], code: '', until: 0, error: '' },
  timer = null,
  due = Infinity,
  running = null,
  watch = null;
const mine = () => kept[hooks.account()] || {};
function keep(o) {
  const id = hooks.account();
  kept[id] = { ...kept[id], ...o };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(kept));
  fs.renameSync(file + '.tmp', file);
}
const current = () => ({ ...now, on: !!mine().on, at: mine().at || 0, address: hooks.address });
const tell = o => {
  Object.assign(now, o);
  hooks.changed(current());
};
function touch(ms = hooks.local ? 500 : 15000) {
  if (!mine().on || Date.now() + ms >= due) return;
  due = Date.now() + ms;
  clearTimeout(timer);
  timer = setTimeout(() => {
    due = Infinity;
    // What is being sent right now may be older than what changed, so look again afterwards.
    if (running) touch(1000);
    else sync();
  }, ms);
}
function sync() {
  running =
    running ||
    work()
      .then(() => now.error && tell({ error: '' }))
      .catch(e => {
        if (e.status !== 401) touch(120000);
        tell({ error: e.message });
      })
      .finally(() => {
        running = null;
      });
  return running;
}
async function work() {
  const id = hooks.account();
  if (!id || !mine().on) return;
  const m = mine(),
    data = hooks.data();
  if (!data) return;
  // The same friends in a different state isn't worth sending: the phone asks Steam for that itself.
  const h = hash(JSON.stringify({ ...data, friends: (data.friends?.list || []).map(f => f.id).sort() }));
  const gap = hooks.local ? 1000 : 45000;
  if (h !== m.sent || Date.now() - m.at > DAY) {
    if (m.at && Date.now() - m.at < gap) touch(gap - (Date.now() - m.at) + 200);
    else {
      const buf = pack(data);
      if (buf.length > MAX.main) throw new Error('Your library is too big to send to your phone.');
      const r = await hooks.call('PUT', '/phone/data?part=main', buf);
      if (hooks.account() !== id || !mine().on) return;
      // Every phone was removed from its own side, so there is nobody left to keep a copy for.
      if (!r.phones && !(now.until > Date.now())) return void (await disconnect());
      if (!r.kept) return void touch(3000);
      keep({ sent: h, at: Date.now() });
      hooks.changed(current());
    }
  }
  const a = hash(JSON.stringify(hooks.games().map(g => [g.key, g.ach?.got, g.ach?.total])));
  if (a !== mine().achSent || Date.now() - mine().achAt > DAY) {
    const wait = (hooks.local ? 2000 : 600000) - (Date.now() - (mine().achAt || 0));
    if (wait > 0) return void touch(wait + 200);
    const buf = await buildAch(hooks.achDir(), hooks.games());
    if (hooks.account() !== id || !mine().on) return;
    const r = await hooks.call('PUT', '/phone/data?part=ach', buf);
    if (!r.kept) return void touch(3000);
    if (hooks.account() === id && mine().on) keep({ achSent: a, achAt: Date.now() });
  }
}

// ---- profile changes made on the phone ----
// Looks once a minute, and every few seconds for a while after something arrived.
let lively = 0,
  looked = 0,
  pulling = null;
const edited = () => mine().edited || 0;
async function pull() {
  const id = hooks.account();
  if (!id) return;
  looked = Date.now();
  if (!mine().on) return void (await join());
  const r = await hooks.call('GET', '/phone/edits', undefined, true);
  if (hooks.account() !== id || !mine().on || !Number.isFinite(r.at) || !r.at) return;
  lively = Date.now() + 180000;
  if (r.at > edited()) {
    hooks.apply(r);
    keep({ edited: r.at });
    touch(0);
  }
  // Only what was just used is removed: something newer stays for the next look.
  await hooks.call('DELETE', '/phone/edits?at=' + r.at);
}
// A phone that was connected on another of the person's PCs gets news from this one too. Asked once per person and start.
const asked = new Set();
async function join() {
  const id = hooks.account();
  if (asked.has(id)) return;
  const { phones } = await look();
  asked.add(id);
  if (hooks.account() !== id || mine().on || !phones.length || now.code) return;
  keep({ on: true, sent: '', achSent: '', at: 0, achAt: 0 });
  hooks.changed(current());
  touch(0);
}
const hurry = () => {
  const gap = hooks.local ? 700 : Date.now() < lively ? 8000 : 60000;
  if (pulling || Date.now() - looked < gap) return;
  pulling = pull()
    .catch(() => {}) // tried again at the next look
    .finally(() => {
      pulling = null;
    });
};

// ---- connecting ----
async function look() {
  if (!hooks.account()) return current();
  const r = await hooks.call('GET', '/phone');
  tell({ phones: r.phones || [] });
  return current();
}
async function connect() {
  const had = (await look()).phones.length;
  const r = await hooks.call('POST', '/phone/code', {});
  keep({ on: true, sent: '', achSent: '', at: 0, achAt: 0 });
  tell({ code: r.code, until: r.until, error: '' });
  sync();
  // Wait for the phone to use the code.
  clearInterval(watch);
  watch = setInterval(async () => {
    const over = Date.now() > now.until;
    const n = await look().then(
      s => s.phones.length,
      () => -1,
    );
    if (n > had) {
      clearInterval(watch);
      tell({ code: '', until: 0, joined: true });
      tell({ joined: false });
    } else if (over && n >= 0) {
      clearInterval(watch);
      tell({ code: '', until: 0 });
      if (!n) await disconnect().catch(() => {});
    }
  }, 4000);
  return current();
}
async function disconnect() {
  clearInterval(watch);
  clearTimeout(timer);
  due = Infinity;
  await hooks.call('DELETE', '/phone');
  keep({ on: false, sent: '', achSent: '', at: 0, achAt: 0 });
  tell({ phones: [], code: '', until: 0, error: '' });
  return current();
}

// hooks: account(), data() what build() returned, apply(change) a profile change from the phone, games() the games with achievements, achDir(), call(method, where, body, soft),
// changed(state), address of the phone app, local true while testing against a service on this PC
function start(f, h) {
  file = f;
  hooks = h;
  try {
    kept = JSON.parse(fs.readFileSync(f, 'utf8')) || {};
  } catch {
    kept = {};
  }
  touch(hooks.local ? 500 : 9000);
  setInterval(() => touch(0), 300000);
  setInterval(hurry, hooks.local ? 500 : 4000);
}

module.exports = { start, touch, current, edited, look, connect, disconnect, build, buildAch };
