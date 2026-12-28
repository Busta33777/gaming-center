const {
  app,
  BrowserWindow,
  ipcMain,
  protocol,
  net,
  shell,
  dialog,
  Tray,
  Menu,
  nativeImage,
  nativeTheme,
  screen,
  powerMonitor,
} = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { spawn } = require('child_process');
const steam = require('./steam');
const epic = require('./epic');
const others = require('./others');
const consoles = require('./consoles');
const xbox = require('./xbox');
const procs = require('./procs');
const friends = require('./friends');
const presence = require('./presence');
const ach = require('./achievements');
const online = require('./online');
const account = require('./account');
const share = require('./share');
const phone = require('./phone');
const chat = require('./chat');
const ingame = require('./ingame');
const cards = require('./card');
const scenes = require('./scenes');
const { isCreator } = require('./creator');
const P = require('./progress');
const update = require('./update');

if (process.env.GC_DATA) app.setPath('userData', process.env.GC_DATA);
app.setAppUserModelId('com.gamingcenter.app');
if (!app.requestSingleInstanceLock({ installed: update.installed })) app.exit(0);

const DATA = app.getPath('userData');
const USER = path.join(DATA, 'images');
const SAVE = path.join(DATA, 'save.json');
const UI = path.join(__dirname, '..', 'ui');
const OFFERED = path.join(DATA, 'install-offered.json');
let moved = false; // this is the installed app's first start

let win = null,
  tray = null,
  quitting = false,
  steamPath = null;
let lib = { games: [], steam: {}, epic: {}, services: [] },
  main = []; // the games from Steam and Epic
let S = P.blank(),
  epicHere = null, // the Epic account on this PC, scrambled
  steamHere = '', // the name of the Steam account on this PC, linked or not
  owner = false,
  joined = null,
  service = 'wait';

// ---- save file ----
const readJson = f => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};
function writeJson(f, o) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const t = f + '.tmp';
  fs.writeFileSync(t, JSON.stringify(o));
  fs.renameSync(t, f);
}
function load() {
  const main = readJson(SAVE),
    old = readJson(SAVE + '.bak');
  const s = main || old;
  if (main)
    try {
      fs.copyFileSync(SAVE, SAVE + '.bak');
    } catch {
      /* best effort */
    }
  return normalize(s);
}
function normalize(s) {
  const b = P.blank();
  if (!s || typeof s !== 'object') return b;
  for (const k of Object.keys(b))
    if (s[k] === undefined || s[k] === null || typeof s[k] !== typeof b[k] || Array.isArray(s[k]) !== Array.isArray(b[k])) s[k] = b[k];
  s.totals = { ...b.totals, ...s.totals };
  return s;
}
let timer = null;
const save = () => {
  account.touch();
  share.touch();
  phone.touch();
  clearTimeout(timer);
  timer = setTimeout(flush, 250);
};
function flush() {
  clearTimeout(timer);
  timer = null;
  try {
    writeJson(SAVE, S);
  } catch (e) {
    console.error('save failed', e.message);
  }
}

// ---- library ----
const names = () => readJson(path.join(DATA, 'names.json')) || {};
let resolving = false;
async function refresh() {
  const cache = names();
  let st, ep;
  const first = steam.scan(cache).then(x => {
    st = x;
    ep = epic.scan(readJson(path.join(DATA, 'epic.json')) || {});
    return [...st.games, ...ep.games].map(g => g.installed && g.dir);
  });
  await others.scan({ taken: first });
  if (ep.changed) writeJson(path.join(DATA, 'epic.json'), ep.saved);
  steamPath = st.path || null;
  // Nothing in the save file, the profile editor or an imported backup can turn this on. Only the Gaming Center account that is
  // linked to the creator's own Steam account has it, and only while that Steam account is signed in.
  owner = !!st.signedIn && (!account.name() || account.steam() === st.signedIn) && (isCreator(st.signedIn) || account.creator());
  epicHere = ep.account;
  steamHere = posing(st.name) ? '' : st.name || '';
  const own = { steam: account.mine('steam', st.account), epic: account.mine('epic', ep.account) };
  main = [...st.games, ...ep.games];
  lib = {
    games: main,
    services: [],
    steam: {
      found: st.found,
      name: !own.steam || (!owner && posing(st.name)) ? null : st.name,
      account: st.account,
      unnamed: st.unknown.length,
      own: own.steam,
    },
    epic: { found: ep.found, linked: ep.linked, own: own.epic },
  };
  for (const g of main) if (!own[g.store]) g.guest = true;
  ach.use(path.join(DATA, 'achievements'), st.account, steamPath);
  for (const g of main) if (g.store === 'steam') g.ach = ach.counts(g.id) || g.ach;
  seatXbox();
  shelve();
  findArt();
  findScenes();
  loadJoined(account.name() ? account.steam() : st.account);
  if (st.unknown.length && !resolving) {
    resolving = true;
    steam
      .resolveNames(st.unknown, cache)
      .then(async changed => {
        writeJson(path.join(DATA, 'names.json'), cache);
        if (changed) {
          await refresh();
          push('library', view());
        }
      })
      .catch(() => {})
      .finally(() => {
        resolving = false;
      });
  }
}
const seatXbox = () => xbox.use(account.state() === 'in' ? account.name() || 'here' : null);
const friendCount = () => {
  const f = readJson(FRIENDS);
  return f && f.account === lib.steam.account && Array.isArray(f.list) ? f.list.length : 0;
};
// Puts the whole library together. The other launchers don't say whose games they are, so on a PC with somebody else's Steam
// account they don't count.
function shelve() {
  const mine = !lib.steam.account || lib.steam.own,
    ready = account.state() === 'in';
  others.alias(consoles.aliases(S));
  if (mine && ready && others.mark(S)) save();
  const more = others.games(S);
  if (!mine) for (const g of more) if (!S.known[g.key] && !S.titles[g.key]) g.guest = true;
  lib.games = [...main, ...consoles.shelve(S, main, more)];
  dress();
  lib.services = others.services();
  if (ready) P.raise(S, lib.games, mine ? { friends: friendCount(), rare: ach.rare() + consoles.rare(S) } : {});
}
// The pictures on the trading cards.
const SCENES = path.join(DATA, 'scenes.json');
let shots = null,
  posting = false,
  postMore = false, // games were added in the meantime
  postAgain = null,
  postWait = 60;
function dress() {
  shots = shots || scenes.clean(readJson(SCENES));
  for (const g of lib.games) {
    const x = shots[g.key];
    if (x) g.art = { ...g.art, shots: x.s, ...(!g.art.mark?.length && !g.art.icon?.length && x.i ? { mark: [x.i] } : {}) };
  }
}
function findScenes() {
  if (account.state() !== 'in') return;
  if (posting) {
    postMore = true;
    return;
  }
  posting = true;
  postMore = false;
  clearTimeout(postAgain);
  const show = () => {
    writeJson(SCENES, shots);
    dress();
    share.touch();
    phone.touch();
    push('library', view());
  };
  scenes
    .find(lib.games, shots, show)
    .then(r => {
      writeJson(SCENES, shots);
      postWait = r.again ? Math.min(3600, postWait * 2) : 60;
      if (r.again) postAgain = setTimeout(findScenes, postWait * 1000);
      if (r.more) postMore = true;
      if (r.changed) show();
    })
    .catch(() => {})
    .finally(() => {
      posting = false;
      if (postMore) findScenes();
    });
}
let drawing = false,
  drawAgain = null,
  drawWait = 60;
function findArt() {
  if (drawing || account.state() !== 'in') return;
  drawing = true;
  clearTimeout(drawAgain);
  let more = false;
  others
    .findPictures(() => S)
    .then(r => {
      more = r.more;
      // A store was busy. The app waits longer each time, up to an hour.
      if (r.changed) drawWait = 60;
      if (r.again) drawAgain = setTimeout(findArt, drawWait * 1000);
      if (r.again) drawWait = Math.min(3600, drawWait * 2);
      if (!r.changed) return;
      save();
      shelve();
      push('library', view());
    })
    .catch(() => {})
    .finally(() => {
      drawing = false;
      if (more) findArt();
    });
}
// Every few seconds: who is signed in to Steam, and what the player's own status is. If somebody else signs in while the app is
// open, everything switches over to them, the creator tag included.
let seat,
  me = { state: 'wait', text: '', why: '' },
  shown = null,
  shownAt = 0,
  beating = null;
function beat() {
  return (beating =
    beating ||
    pulse()
      .catch(() => {})
      .finally(() => {
        beating = null;
      }));
}
async function pulse() {
  const a = await steam.activeUser(),
    was = seat;
  if (a) seat = a;
  if (a && was !== undefined && was !== a) {
    shown = null;
    shownAt = 0;
    await refresh();
    push('library', view());
  }
  if (!a) {
    shown = null;
    shownAt = 0;
  } else if (Date.now() - shownAt > (shown === 'offline' ? 15000 : 60000)) {
    shownAt = Date.now();
    shown = await friends.shownState(a).catch(() => null);
  }
  const k = runningKeys()[0],
    g = k && lib.games.find(x => x.key === k);
  const now = presence.decide({
    net: net.isOnline(),
    account: !!lib.steam.account || !!a,
    active: !!a,
    page: shown,
    game: k ? g?.name || 'a game' : '',
    idle: powerMonitor.getSystemIdleTime(),
    locked: powerMonitor.getSystemIdleState(presence.AWAY_AFTER) === 'locked',
    picked: presence.picked(steamPath, a),
  });
  if (now.state !== me.state || now.text !== me.text || now.why !== me.why) {
    me = now;
    push('me', me);
  }
}
// Each person's join date, from their own Steam profile. It is asked for once per start, and the last good answer is kept for
// when Steam can't be reached. service: ok, wait (no answer yet), hidden (private profile), none (no account).
const JOINS = path.join(DATA, 'steam-joined.json');
let joinFor,
  joinTimer = null;
function setJoined(d, state) {
  const was = joined && joined.join();
  joined = d;
  service = state;
  if ((d && d.join()) !== was && lib.games.length) {
    if (account.ready()) change(() => null);
    push('library', view());
  }
}
function loadJoined(acct) {
  const id = acct || null;
  if (id === joinFor) return undefined;
  joinFor = id;
  clearTimeout(joinTimer);
  if (!id) {
    joined = null;
    service = 'none';
    return undefined;
  }
  const c = readJson(JOINS)?.[id];
  joined = Array.isArray(c) && c.length === 3 && c.every(Number.isInteger) ? c : null;
  service = joined ? 'ok' : 'wait';
  const ask = n =>
    steam
      .fetchJoined(id)
      .then(d => {
        if (joinFor !== id) return;
        if (!d) return setJoined(joined, joined ? 'ok' : 'hidden');
        writeJson(JOINS, { ...readJson(JOINS), [id]: d });
        setJoined(d, 'ok');
      })
      .catch(() => {
        if (joinFor === id) joinTimer = setTimeout(() => ask(n + 1), [10000, 30000, 90000][n] || 300000);
      });
  return ask(0);
}
const sum = () => P.summary(S, lib.games, owner, joined);
function view() {
  return {
    lib,
    state: publicState(),
    sum: sum(),
    owner,
    service,
    me,
    acct: account.current(),
    running: runningKeys(),
    version: app.getVersion(),
  };
}
// For everyone except the creator, tag settings are refused and "Creator" can't be used as a name.
const { posing } = cards;
function allowed(p) {
  if (owner || !p || typeof p !== 'object') return p;
  const { creatorText, creatorStyle, ...rest } = p;
  if (posing(rest.name)) delete rest.name;
  return rest;
}
function publicState() {
  const { cards, foils, seen, badges, totals, profile, meta, collections, settings, xbox: linked } = S;
  return { cards, foils, seen, badges, totals, profile: allowed(profile), meta, collections, settings, xbox: linked };
}
// Every change to progress goes through here, so level rewards are always paid exactly once.
function change(fn) {
  const before = sum().level;
  const result = fn();
  if (account.state() === 'in') P.raise(S, lib.games);
  const paid = P.payLevels(S, sum().level);
  save();
  return { result, before, paid, state: publicState(), sum: sum() };
}
const game = k => {
  const g = lib.games.find(x => x.key === k);
  if (!g) throw new Error('That game is no longer in your library.');
  return g;
};
const push = (ch, d) => {
  if (win && !win.isDestroyed()) win.webContents.send(ch, d);
  if (['chat', 'ach'].includes(ch)) ingame.send(ch, d);
};

// ---- input cleaning ----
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
  overlayKeys: v => (ingame.KEYS.includes(v) ? v : undefined),
  overlaySteam: v => (ingame.KEYS.includes(v) ? v : undefined),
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

// ---- the Gaming Center account ----
// The Steam account to use online: the one on this PC, if it is the linked one.
const linkedSteam = () =>
  account.state() === 'in' && lib.steam.account && lib.steam.account === account.steam() ? lib.steam.account : null;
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
const isPicture = b =>
  /^(89504e47|ffd8ff|47494638)/.test(b.toString('hex', 0, 4)) ||
  (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP');
let wasIn = false;
const accountHooks = {
  save: () => S,
  flush,
  clean: fromOnline,
  use(s) {
    S = normalize(s);
    seatXbox();
    shelve();
    if (P.payLevels(S, sum().level).gained) save();
    flush();
    applySettings();
    push('library', view());
    share.touch(share.current().state === 'none' ? 0 : undefined);
    phone.touch();
  },
  steam: () => lib.steam.account || null,
  epic: () => epicHere,
  async who() {
    await refresh();
    push('library', view());
    share.touch(0);
    phone.touch();
  },
  here: () => ({
    steam: !!lib.steam.account,
    steamName: steamHere,
    epic: !!epicHere,
    epicGames: lib.games.filter(g => g.store === 'epic' && g.kind === 'game').length,
    level: sum().level,
    cards: S.totals.cards,
  }),
  out() {
    share.drop();
    refresh()
      .then(() => push('library', view()))
      .catch(() => {});
  },
  steamKey: (who, key) => share.useKey(who, key),
  hasPicture: n => fs.existsSync(path.join(USER, path.basename(n))),
  // As it is when it is small enough, or else made smaller.
  picture(n) {
    try {
      const f = path.join(USER, path.basename(n));
      if (fs.statSync(f).size < 1800000) return fs.readFileSync(f);
      const i = nativeImage.createFromPath(f);
      if (i.isEmpty()) return null;
      for (const width of [1920, 1280]) {
        const b = (i.getSize().width > width ? i.resize({ width }) : i).toJPEG(82);
        if (b.length < 1800000) return b;
      }
    } catch {
      /* the other PC shows the drawn one instead */
    }
    return null;
  },
  keepPicture(n, b) {
    if (!isPicture(b)) return;
    fs.mkdirSync(USER, { recursive: true });
    fs.writeFileSync(path.join(USER, path.basename(n)), b);
    push('library', view());
  },
  changed(s) {
    push('acct', s);
    // Somebody just signed in, so their games may still need pictures.
    const now = account.state() === 'in';
    if (now && !wasIn) {
      findArt();
      findScenes();
    }
    wasIn = now;
  },
  focus: () => show(),
};

// ---- friends ----
// The list comes from Steam, and the last good copy is kept for when it can't be reached. There is no Epic list: Epic only shares
// friends who have each approved the app asking.
const FRIENDS = path.join(DATA, 'steam-friends.json');
let fetched = 0;
async function steamList() {
  const acct = lib.steam.account;
  let c = readJson(FRIENDS);
  if (!c || c.account !== acct || !Array.isArray(c.list)) c = null;
  if (c && Date.now() - fetched < 25000) return { list: c.list, at: c.at };
  try {
    const list = await friends.steamFriends(acct);
    fetched = Date.now();
    writeJson(FRIENDS, { account: acct, at: fetched, list });
    return { list, at: fetched };
  } catch (e) {
    try {
      writeJson(path.join(DATA, 'steam-friends-error.json'), { at: new Date().toISOString(), error: e.message, detail: e.detail || '' });
    } catch {
      /* only a note for later */
    }
    return { list: c ? c.list.map(f => ({ ...f, state: 'offline', game: '' })) : [], at: c?.at || 0, error: e.message };
  }
}
const steamId = v => {
  if (!/^\d{17}$/.test(v || '')) throw new Error('That friend could not be found.');
  return v;
};

// ---- sharing ----
// What visitors get. Games are left out when the person says so, and also when their Steam profile keeps games private.
function shareCard() {
  if (!lib.games.length) return null;
  const games = S.settings.shareGames !== false && ach.isPublic();
  return cards.build({
    save: S,
    library: lib.games,
    sum: sum(),
    name: lib.steam.name || account.name(),
    owner,
    version: app.getVersion(),
    games,
  });
}

// ---- the phone app ----
// The person's own pictures, made small enough to send. Remembered, because they rarely change.
const shrunk = {};
function small(kind, name, width) {
  if (!name) return undefined;
  if (shrunk[kind]?.name === name) return shrunk[kind].data;
  let data;
  try {
    const f = path.join(USER, path.basename(name)),
      i = nativeImage.createFromPath(f);
    if (!i.isEmpty())
      data = 'data:image/jpeg;base64,' + (i.getSize().width > width ? i.resize({ width }) : i).toJPEG(80).toString('base64');
    else if (fs.statSync(f).size < 200000) data = `data:image/${path.extname(f).slice(1)};base64,` + fs.readFileSync(f).toString('base64');
  } catch {
    /* the phone shows the drawn one instead */
  }
  shrunk[kind] = { name, data };
  return data;
}
const xboxLatest = n =>
  xbox
    .latest(n)
    .map(({ id: i, ...x }) => ({ k: consoles.titleKey(S, i), ...x }))
    .filter(x => x.k);
// The games whose list of achievements is on this PC.
const listed = () =>
  lib.games
    .filter(g => !S.meta[g.key]?.hidden)
    .map(g => (g.store === 'steam' ? g : { ...g, file: g.xbox && g.ach && xbox.listFile(g.xbox) }))
    .filter(g => g.store === 'steam' || g.file);
function phoneData() {
  if (!lib.games.length) return null;
  const f = readJson(FRIENDS),
    mine = f && f.account === lib.steam.account && Array.isArray(f.list) ? { at: f.at, list: f.list } : null;
  return phone.build({
    who: account.state() === 'in' ? account.name() : '',
    save: S,
    library: lib.games,
    sum: sum(),
    name: lib.steam.name || account.name(),
    owner,
    version: app.getVersion(),
    friends: mine,
    latest: [...ach.latest(60), ...xboxLatest(60)].sort((a, b) => b.at - a.at).slice(0, 60),
    edited: Math.max(phone.edited(), S.edited),
    pictures: { avatar: small('avatar', S.profile.avatarFile, 320), background: small('background', S.profile.backgroundFile, 1280) },
  });
}

// A profile change made on the person's own phone goes through the same rules as one made here. The names of picture files are
// never taken from outside: a picture arrives as the picture itself.
function fromPhone({ fields, photos, at }) {
  const o = { ...fields };
  for (const k of ['avatarFile', 'backgroundFile']) {
    if (o[k] !== null) delete o[k];
    const b = Buffer.from(/^data:image\/jpeg;base64,([\w+/=]+)$/.exec(photos?.[k] || '')?.[1] || '', 'base64');
    if (b.length < 1500000 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && !nativeImage.createFromBuffer(b).isEmpty())
      o[k] = store(b, '.jpg');
  }
  assign(S.profile, allowed(o), PROFILE);
  S.edited = Math.max(S.edited, +at || 0);
  save();
  push('profile', publicState().profile);
}

// ---- achievements ----
const steamGame = k => {
  const g = game(k);
  if (g.store !== 'steam') throw new Error('This game doesn’t share its list of achievements.');
  return g;
};
const achFor = d => d && { ...d, private: d.shared === false && ach.isPrivate() };
// One game changed: pass on the new totals, and announce anything just unlocked.
function achChanged(id, fresh) {
  const g = lib.games.find(x => x.key === 'steam:' + id);
  if (!g) return;
  g.ach = ach.counts(id);
  push('ach', { k: g.key, ach: g.ach, fresh });
  share.touch();
  phone.touch();
  if (fresh.length && g.ach?.got === g.ach?.total) achFilled();
}
// Finished games count towards the Perfectionist badge.
function achFilled() {
  if (account.state() === 'in') P.raise(S, lib.games);
  if (account.ready()) change(() => null);
  push('library', view());
}

// ---- Xbox ----
const xboxHooks = {
  changed: s => push('xbox', s),
  ready: () => account.state() === 'in',
  wanted: x => S.xbox.id === x,
  linked(x) {
    consoles.link(S, x);
    changedConsole();
  },
  games(answer) {
    if (consoles.take(S, answer)) changedConsole();
  },
  list(i, totals, fresh) {
    if (consoles.counted(S, i, totals)) {
      save();
      shelve();
    }
    const g = lib.games.find(x => x.xbox === i);
    if (!g) return;
    push('ach', { k: g.key, ach: g.ach, fresh });
    phone.touch();
    if (fresh.length) share.touch();
  },
  filled: achFilled,
  focus: () => show(),
};
// After console games were added, changed or removed.
function changedConsole() {
  const old = sum().totalPacks;
  shelve();
  change(() => null);
  push('library', { ...view(), newPacks: Math.max(0, sum().totalPacks - old), from: 'Xbox' });
  findArt();
  findScenes();
}

// ---- opening things outside the app ----
async function openStore(url) {
  await shell.openExternal(url);
  return true;
}
async function act(k, what) {
  const g = game(k);
  if (what === 'folder') {
    if (g.dir && fs.existsSync(g.dir)) await shell.openPath(g.dir);
    return true;
  }
  if (g.store === 'steam') {
    if (!/^\d+$/.test(g.id)) throw new Error('Bad app id.');
    const u = {
      play: `steam://rungameid/${g.id}`,
      install: `steam://install/${g.id}`,
      uninstall: `steam://uninstall/${g.id}`,
      store: `steam://store/${g.id}`,
      verify: `steam://validate/${g.id}`,
    }[what];
    if (!u) throw new Error('Not available for Steam games.');
    if (!steamPath) throw new Error('Steam is not installed on this PC.');
    if (what === 'play') {
      watchStart(k);
      let n = 0;
      const t = setInterval(() => {
        tick();
        if (++n > 20) clearInterval(t);
      }, 2000);
    }
    return openStore(u);
  }
  if (g.store !== 'epic') return actOther(g, what);
  if (what === 'store') return openStore('https://store.epicgames.com/en-US/browse?q=' + encodeURIComponent(g.name));
  if (!(await epic.launcherPath())) throw new Error('The Epic Games Launcher is not installed on this PC.');
  const u = 'com.epicgames.launcher://apps/' + [g.ns, g.cat, g.id].map(encodeURIComponent).join('%3A');
  const a = { play: 'launch&silent=true', install: 'install', uninstall: 'uninstall', verify: 'verify' }[what];
  if (!a) throw new Error('Not available for Epic games.');
  if (what === 'play') {
    epicUntil = Date.now() + 180000;
    watchStart(k);
  }
  return openStore(u + '?action=' + a);
}

async function actOther(g, what) {
  if (g.store === 'psn' && what === 'store') return openStore('https://store.playstation.com/en-us/search/' + encodeURIComponent(g.name));
  if (g.store === 'xbox' && g.away && what === 'store')
    return openStore('https://www.xbox.com/en-us/search/results/games?q=' + encodeURIComponent(g.name));
  if (g.away && what !== 'store') throw new Error('This game is on your console, so it can’t be started from here.');
  if (what === 'play') {
    epicUntil = Date.now() + 180000;
    await others.play(g.key, {
      link: openStore,
      file: async f => {
        const e = await shell.openPath(f);
        if (e) throw new Error(e);
        return true;
      },
    });
    watchStart(g.key);
    return true;
  }
  if (what === 'install') {
    if (g.store !== 'own') return others.service(g.store, { link: openStore });
    const f = await pickProgram(`Find ${g.name} on this PC`);
    if (!f) return false;
    others.locate(g.key, { exe: f });
    shelve();
    push('library', view());
    return true;
  }
  if (what === 'store' && others.SERVICES[g.store].shop) return openStore(others.SERVICES[g.store].shop);
  if (what === 'uninstall') return openStore('ms-settings:appsfeatures');
  throw new Error('Not available for this game.');
}
// A program picked by the person. Shortcuts lead to the program they open.
async function pickProgram(title) {
  const r = await dialog.showOpenDialog(win, {
    title,
    properties: ['openFile'],
    filters: [{ name: 'Games and shortcuts', extensions: ['exe', 'lnk'] }],
  });
  if (r.canceled) return null;
  let f = r.filePaths[0];
  if (/\.lnk$/i.test(f))
    try {
      f = shell.readShortcutLink(f).target;
    } catch {
      f = '';
    }
  if (!/^[a-z]:\\.+\.exe$/i.test(f) || !fs.existsSync(f))
    throw new Error('That doesn’t open a program on this PC. Pick the game’s .exe file.');
  const self = [process.execPath, process.env.PORTABLE_EXECUTABLE_FILE].filter(Boolean).map(x => x.toLowerCase());
  if (self.includes(f.toLowerCase()) || f.toLowerCase().startsWith((process.env.SystemRoot || 'C:\\Windows').toLowerCase() + '\\'))
    throw new Error('That isn’t a game. Pick the game’s .exe file.');
  return f;
}
let picked = null;
const guess = f =>
  path
    .basename(f, path.extname(f))
    .replace(/[-_](win(64|32)?|shipping|x64|x86|dx1[12]|vulkan)\b/gi, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim();

// ---- running games ----
// Steam says which game is running. For all others the app looks for programs running from an installed game's folder. It does
// that after it starts one, when its window gets focus, and now and then while nothing is running, so nothing heavy happens while a
// game is being played.
let steamRun = 0,
  epicRun = [],
  epicUntil = 0,
  epicLast = 0,
  ticking = null;
const runningKeys = () => [...(steamRun ? ['steam:' + steamRun] : []), ...epicRun.map(x => x.key)];
async function scanEpic() {
  epicLast = Date.now();
  epicRun = await procs.running(lib.games.filter(g => g.store !== 'steam' && g.installed && (g.dir || g.dirs)));
}
function tick(look) {
  return (ticking =
    ticking ||
    check(look)
      .catch(() => {})
      .finally(() => {
        ticking = null;
      }));
}
async function check(look) {
  const before = runningKeys();
  steamRun = await steam.runningAppId();
  // Games started outside this app. Epic counts its own hours, so its games only matter here for the overlay.
  const matters = g => g.installed && (others.isOther(g.key) || (g.store === 'epic' && S.settings.overlay !== false));
  const due = !steamRun && Date.now() - epicLast > 60000 && lib.games.some(matters);
  if (epicRun.length ? !epicRun.every(x => x.pids.some(procs.alive)) : look || due || Date.now() < epicUntil) await scanEpic();
  if (epicRun.length) epicUntil = 0;
  const now = runningKeys();
  ingame.running(now);
  const count = k => others.isOther(k) && !!S.known[k] && account.ready();
  if (others.tick(now.filter(count)) && others.settle(S)) save();
  if (now.join() === before.join()) return;
  push('running', now);
  beat();
  if (before.some(k => !now.includes(k) && lib.games.some(g => g.key === k && g.xbox))) xbox.soon(20000);
  if (before.some(k => !now.includes(k)))
    setTimeout(async () => {
      const old = sum().totalPacks;
      if (account.ready() && others.settle(S)) save();
      await refresh();
      push('library', { ...view(), newPacks: Math.max(0, sum().totalPacks - old) });
    }, 4000);
}
// After Play, tell the window if a game is running but never puts anything on screen, so it doesn't look like nothing happened.
const STUCK_AFTER = +process.env.GC_STUCK_MS || 45000;
const watching = new Set();
async function watchStart(k) {
  if (watching.has(k)) return;
  watching.add(k);
  try {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const end = Date.now() + 180000;
    while (!runningKeys().includes(k)) {
      if (Date.now() > end) return;
      await sleep(1000);
    }
    let told = false;
    await sleep(STUCK_AFTER);
    for (let i = 0; i < 20 && runningKeys().includes(k); i++) {
      const w = await procs.hasWindow(game(k));
      if (w) {
        if (told) push('stuck', { k, on: false });
        return;
      }
      if (w === false && !told && runningKeys().includes(k)) {
        told = true;
        push('stuck', { k, on: true });
      }
      await sleep(15000);
    }
  } catch {
    /* only a hint, so never let it get in the way */
  } finally {
    watching.delete(k);
  }
}
async function stopGame(k) {
  const g = game(k);
  if (!runningKeys().includes(k)) throw new Error('That game isn’t running any more.');
  const closed = await procs.stop(g);
  if (!closed)
    throw new Error(
      'No running program was found in this game’s folder, so nothing was closed. If it’s still open, close it from Task Manager.',
    );
  for (let i = 0; i < 16 && runningKeys().includes(k); i++) {
    await tick();
    if (runningKeys().includes(k)) await new Promise(r => setTimeout(r, 500));
  }
  return closed;
}

async function pickImage() {
  const r = await dialog.showOpenDialog(win, {
    title: 'Choose an image',
    properties: ['openFile'],
    filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
  });
  if (r.canceled) return null;
  const src = r.filePaths[0];
  if (fs.statSync(src).size > 40e6) throw new Error('That image is over 40 MB. Pick a smaller one.');
  return store(fs.readFileSync(src), path.extname(src).toLowerCase());
}
function store(buf, ext) {
  const n = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 20) + ext;
  fs.mkdirSync(USER, { recursive: true });
  fs.writeFileSync(path.join(USER, n), buf);
  return n;
}

const chrome = () => (nativeTheme.shouldUseDarkColors ? { back: '#0a0e16', symbols: '#dfe7f5' } : { back: '#e9eef6', symbols: '#1a2436' });
function applySettings() {
  ingame.bind();
  nativeTheme.themeSource = { light: 'light', dark: 'dark' }[S.settings.mode] || 'system';
  if (app.isPackaged)
    app.setLoginItemSettings({
      openAtLogin: !!S.settings.startup,
      path: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath,
      args: ['--hidden'],
    });
  if (S.settings.tray && !tray) {
    tray = new Tray(nativeImage.createFromPath(path.join(UI, 'img', 'icon.png')).resize({ width: 16, height: 16 }));
    tray.setToolTip('Gaming Center');
    tray.on('click', show);
    trayMenu();
  } else if (!S.settings.tray && tray) {
    tray.destroy();
    tray = null;
  }
}
function trayMenu() {
  if (!tray) return;
  const recent = lib.games
    .filter(g => g.installed && g.kind === 'game')
    .sort((a, b) => b.last - a.last)
    .slice(0, 6);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      ...recent.map(g => ({ label: g.name.replace(/&/g, '&&'), click: () => act(g.key, 'play').catch(() => {}) })),
      { type: 'separator' },
      { label: 'Open Gaming Center', click: show },
      {
        label: 'Quit',
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]),
  );
}
const show = () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
};

function changedOwn(k) {
  save();
  shelve();
  push('library', view());
  findArt();
  findScenes();
  return k;
}

const api = {
  init: async () => {
    if (!lib.games.length) await refresh();
    if (lib.games.length && account.ready()) change(() => null);
    account.go();
    trayMenu();
    if (!epicLast) tick(true);
    return view();
  },
  refresh: async () => {
    await refresh();
    const before = sum().level;
    if (account.ready()) change(() => null);
    trayMenu();
    return { ...view(), before };
  },
  open: (k, n) => change(() => P.open(S, [game(k)], num(n, 1, 1e6) || 1)),
  openAll: () => change(() => P.open(S, lib.games, 1e6)),
  craft: k => change(() => P.craft(S, k ? [game(k).key] : Object.keys(S.cards))),
  recycle: k => change(() => P.recycle(S, k ? [game(k).key] : Object.keys(S.cards))),
  buy: k => change(() => P.buyPack(S, game(k).key)),
  // Some badges count things that don't change anything else, like ratings and notes.
  tally: () => change(() => null),
  daily: () =>
    change(() =>
      P.daily(
        S,
        lib.games.filter(g => !S.meta[g.key]?.hidden),
      ),
    ),
  profile: p => {
    assign(S.profile, allowed(p), PROFILE);
    save();
    return publicState().profile;
  },
  settings: p => {
    assign(S.settings, p, SETTINGS);
    save();
    applySettings();
    if (p && ('share' in p || 'shareGames' in p)) share.touch(0);
    if (p && 'noServices' in p) {
      shelve();
      push('library', view());
    }
    return S.settings;
  },
  meta: (k, p) => {
    const m = (S.meta[game(k).key] = S.meta[k] || {});
    assign(m, p, META);
    save();
    return m;
  },
  collections: l => {
    S.collections = cleanLists(l);
    save();
    return S.collections;
  },
  act,
  service: k => others.service(k, { link: openStore }),
  ownPick: async () => {
    picked = await pickProgram('Pick a game');
    return picked && guess(picked);
  },
  ownAdd: name => {
    if (!picked) throw new Error('Pick the game’s program first.');
    const k = others.add(S, name, { exe: picked });
    picked = null;
    return changedOwn(k);
  },
  ownRename: (k, name) => {
    others.rename(S, game(k).key, name);
    return changedOwn(k);
  },
  ownRemove: k => {
    others.remove(S, game(k).key);
    return changedOwn(null);
  },
  pickImage,
  stop: stopGame,
  updateState: () => {
    // The single file offers to be installed, but only once on each PC. It stays possible in Settings.
    const offer = update.portable && !fs.existsSync(OFFERED);
    return { ...update.current(), outcome: moved ? 'installed' : update.outcome, portable: update.portable, offer };
  },
  offered: () => void writeJson(OFFERED, { at: Date.now() }),
  moveIn: () =>
    update.moveIn(() => {
      flush();
      quitting = true;
      setTimeout(() => app.quit(), 700);
    }),
  updateCheck: () => update.check(),
  changes: () => require('./changes.json'),
  updateInstall: () =>
    update.install(() => {
      flush();
      quitting = true;
      setTimeout(() => app.quit(), 700);
    }),
  achAll: () => ({ ...ach.overview(), xbox: xbox.overview() }),
  achSaved: k => (game(k).xbox ? xbox.saved(game(k).xbox) : achFor(ach.saved(steamGame(k).id))),
  achLoad: async k => (game(k).xbox ? xbox.load(game(k).xbox) : achFor(await ach.load(steamGame(k).id))),
  xboxState: () => xbox.current(),
  xboxConnect: () => void xbox.connect().catch(e => push('xbox', { ...xbox.current(), error: e.message })),
  xboxCancel: () => xbox.cancel(),
  xboxCheck: async () => {
    await xbox.check(true);
    return xbox.current();
  },
  xboxForget: () => {
    consoles.unlink(S);
    xbox.forget();
    changedConsole();
    return xbox.current();
  },
  typedAdd: (store, form) => {
    const k = consoles.add(S, store, form);
    changedConsole();
    return k;
  },
  typedEdit: (k, form) => {
    consoles.edit(S, game(k).key, form);
    changedConsole();
    return k;
  },
  typedRemove: k => {
    consoles.remove(S, game(k).key);
    changedConsole();
  },
  accountState: () => account.current(),
  accountNew: (name, pass) => account.create(name, pass),
  accountIn: (name, pass) => account.enter(name, pass),
  accountProve: () => void account.prove(),
  accountReset: (name, code, pass) => account.reset(name, code, pass),
  accountCancel: () => account.cancel(),
  accountSteam: () => void account.linkSteam(),
  accountEpic: async () => {
    await refresh(); // the launcher may have been opened just now
    return account.linkEpic();
  },
  // Only for people who really don't have one.
  accountNoSteam: () => {
    if (lib.steam.account) throw new Error('Steam is on this PC, so link that account.');
    return account.noSteam();
  },
  accountNoEpic: () => {
    if (epicHere) throw new Error('An Epic Games account is on this PC, so link that one.');
    return account.noEpic();
  },
  accountRetry: () => account.retry(),
  accountSync: async () => {
    await account.sync();
    return account.current();
  },
  accountPass: (old, pass) => account.password(old, pass),
  accountOut: () => account.out(),
  accountDelete: async pass => {
    const name = account.name();
    const r = await account.erase(pass);
    xbox.clear(name);
    return r;
  },
  accountFile: async (name, code) => {
    const r = await dialog.showSaveDialog(win, {
      defaultPath: 'gaming-center-recovery-code.txt',
      filters: [{ name: 'Text', extensions: ['txt'] }],
    });
    if (r.canceled) return false;
    fs.writeFileSync(
      r.filePath,
      `Gaming Center recovery code\r\n\r\nUsername: ${str(name, 40)}\r\nRecovery code: ${str(code, 40)}\r\n\r\nUse it to set a new password if you forget yours. Don't share it.\r\n`,
    );
    return true;
  },
  shareState: () => share.current(),
  shareHere: ids => share.here(ids),
  phoneState: () => phone.current(),
  phoneLook: () => phone.look(),
  phoneConnect: () => phone.connect(),
  phoneDisconnect: () => phone.disconnect(),
  visit: async who => {
    const r = await share.visit(who);
    const c = r && cards.clean(r.card, { creator: r.creator === true, banned: posing });
    return c ? { ...c, at: +r.at || 0 } : null;
  },
  steamFriends: steamList,
  chatState: () => chat.current(),
  chatPlace: (box, id) => chat.place(box, id ? steamId(id) : null),
  chatHide: leaving => chat.hide(leaving === true),
  overState: () => ingame.state(),
  overFree: keys => ingame.free(keys),
  overClose: () => ingame.close(),
  overTab: t => ingame.setTab(t),
  overNote: (k, t) => ingame.setNote(k, t),
  overApp: () => {
    ingame.close();
    show();
  },
  overChat: (box, id) => (box && ingame.isOpen() ? chat.place(box, id ? steamId(id) : null, ingame.window()) : chat.hide(true, true)),
  overWeb: box => (box && ingame.isOpen() ? ingame.web.place(box) : ingame.web.hide()),
  webGo: (what, text) => ingame.web.go(what, text),
  chatReload: () => chat.reload(),
  chatSignOut: () => chat.signOut(),
  steamFriend: (id, what) =>
    openStore(what === 'chat' ? 'steam://friends/message/' + steamId(id) : 'steam://url/SteamIDPage/' + steamId(id)),
  steamAvatar: async () => {
    if (!lib.steam.account) throw new Error('No Steam account found on this PC.');
    return store(await steam.fetchAvatar(lib.steam.account), '.jpg');
  },
  freeGames: () => epic.freeGames(),
  freeGame: slug => openStore('https://store.epicgames.com/en-US/' + (/^[\w\-/]+$/.test(slug || '') ? 'p/' + slug : 'free-games')),
  backup: async () => {
    const r = await dialog.showSaveDialog(win, {
      defaultPath: 'gaming-center-backup.json',
      filters: [{ name: 'Backup', extensions: ['json'] }],
    });
    if (r.canceled) return false;
    const { link, ...rest } = S;
    writeJson(r.filePath, rest);
    return true;
  },
  restore: async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Backup', extensions: ['json'] }] });
    if (r.canceled) return null;
    const s = readJson(r.filePaths[0]);
    if (!s || s.v !== 1 || !s.cards) throw new Error('That file is not a Gaming Center backup.');
    const clean = {};
    assign(clean, allowed(s.profile), PROFILE);
    const set = {};
    assign(set, s.settings, SETTINGS);
    // A backup must never turn sharing back on.
    for (const k of ['share', 'shareGames', 'shareAsked']) {
      delete set[k];
      if (S.settings[k] !== undefined) set[k] = S.settings[k];
    }
    // What belongs to the account stays as it is.
    S = consoles.tidy(
      others.tidy(
        normalize({
          ...s,
          profile: clean,
          settings: set,
          epicFriends: undefined,
          link: S.link,
          sync: S.sync,
          peak: S.peak,
          edited: S.edited,
          xbox: S.xbox,
          titles: S.titles,
        }),
      ),
    );
    shelve();
    save();
    flush();
    applySettings();
    return view();
  },
  // Resolves once the window is really on screen, so the opening animation isn't spent while it is hidden.
  shown: () =>
    new Promise(r => {
      if (!win || win.isVisible()) r(true);
      else win.once('show', () => r(true));
    }),
};
// Without an account only these work.
const BEFORE = /^(init|refresh|shown|changes|update\w+|account\w+|shareState|phoneState|chatState|chatHide)$/;
ipcMain.handle('gc', async (e, name, ...args) => {
  if (!e.senderFrame?.url.startsWith('gc://app/') || !Object.hasOwn(api, name)) return { error: 'Not allowed.' };
  if (!account.ready() && !BEFORE.test(name)) return { error: 'Sign in to Gaming Center first.' };
  try {
    return { ok: await api[name](...args) };
  } catch (err) {
    return { error: err.message || 'Something went wrong.' };
  }
});

// ---- window ----
protocol.registerSchemesAsPrivileged([{ scheme: 'gc', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
function serve(req) {
  const u = new URL(req.url);
  const root = { app: UI, user: USER, art: steamPath && path.join(steamPath, 'appcache', 'librarycache') }[u.host];
  if (!root) return new Response('', { status: 404 });
  const f = path.normalize(path.join(root, decodeURIComponent(u.pathname)));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return new Response('', { status: 404 });
  return net.fetch(pathToFileURL(f).toString());
}
function create() {
  const b = readJson(path.join(DATA, 'window.json')) || {};
  // If the monitor it was last on is gone, open centered instead of off screen.
  const seen = screen
    .getAllDisplays()
    .some(({ workArea: a }) => b.x + 80 < a.x + a.width && b.x + (b.width || 0) - 80 > a.x && b.y >= a.y - 10 && b.y + 40 < a.y + a.height);
  if (!seen) {
    delete b.x;
    delete b.y;
  }
  win = new BrowserWindow({
    width: b.width || 1440,
    height: b.height || 900,
    x: b.x,
    y: b.y,
    minWidth: 980,
    minHeight: 640,
    show: false,
    backgroundColor: chrome().back,
    title: 'Gaming Center',
    icon: path.join(UI, 'img', 'icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: chrome().symbols, height: 44 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });
  if (b.max) win.maximize();
  win.setMenu(null);
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.once('ready-to-show', () => {
    if (!process.argv.includes('--hidden') || !S.settings.tray) win.show();
  });
  win.on('blur', () => ingame.bind());
  win.on('closed', () => ingame.end());
  win.on('focus', () => {
    ingame.bind();
    beat();
    account.looked();
    if (Date.now() - epicLast > 20000) tick(true);
  });
  win.on('close', e => {
    writeJson(path.join(DATA, 'window.json'), { ...win.getNormalBounds(), max: win.isMaximized() });
    if (S.settings.tray && !quitting) {
      e.preventDefault();
      win.hide();
    }
  });
  chat.start(win, s => push('chat', s));
  win.loadURL('gc://app/index.html');
}
app.on('second-instance', (e, argv, dir, from) => {
  // Somebody opened the installed app while the single file was still running, so that one takes over.
  if (!update.portable || !from?.installed) return show();
  flush();
  quitting = true;
  const exe = argv[0];
  app.once('quit', () => {
    if (/\.exe$/i.test(exe || '') && fs.existsSync(exe)) spawn(exe, [], { detached: true, stdio: 'ignore', env: update.clear() }).unref();
  });
  app.quit();
});
// The last changes are sent before closing, so another PC has them right away. Never waits longer than a few seconds.
let sent = false;
app.on('before-quit', e => {
  quitting = true;
  if (account.ready() && others.settle(S)) save();
  if (sent || !account.dirty()) return;
  sent = true;
  e.preventDefault();
  if (win && !win.isDestroyed()) win.hide();
  flush();
  Promise.race([account.sync(), new Promise(r => setTimeout(r, 4000))])
    .catch(() => {})
    .finally(() => app.quit());
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', flush);
app.whenReady().then(async () => {
  protocol.handle('gc', serve);
  S = load();
  others.start(path.join(DATA, 'others.json'));
  xbox.start(DATA, xboxHooks);
  account.start(DATA, accountHooks);
  ingame.start({
    settings: () => S.settings,
    ready: () => account.ready(),
    game: k => lib.games.find(g => g.key === k) || null,
    focused: () => !!win && !win.isDestroyed() && win.isFocused(),
    state: k => ({ profile: publicState().profile, motion: S.settings.motion, notes: S.meta[k]?.notes || '' }),
    note: (k, t) => {
      if (t !== (S.meta[k]?.notes || '')) api.meta(k, { notes: t });
    },
    // Notes written in the overlay show up in the app too.
    closed: () => push('library', view()),
  });
  steamPath = await steam.findSteam();
  applySettings();
  create();
  nativeTheme.on('updated', () => {
    if (!win || win.isDestroyed()) return;
    win.setBackgroundColor(chrome().back);
    win.setTitleBarOverlay({ color: '#00000000', symbolColor: chrome().symbols, height: 44 });
  });
  moved = update.movedIn(f => shell.trashItem(f));
  update.start(s => push('update', s));
  share.start(path.join(DATA, 'share.json'), {
    account: linkedSteam,
    key: account.keyFor,
    sharing: () => S.settings.share !== false,
    card: shareCard,
    changed: s => push('share', s),
  });
  phone.start(path.join(DATA, 'phone.json'), {
    account: linkedSteam,
    data: phoneData,
    apply: fromPhone,
    games: listed,
    achDir: () => ach.folder(),
    call: share.asMe,
    changed: s => push('phone', s),
    address: online.ADDRESS ? online.ADDRESS + '/app/' : '',
    local: online.LOCAL,
  });
  ach.start({
    games: () => lib.games.filter(g => g.store === 'steam' && g.kind === 'game'),
    running: () => (steamRun ? String(steamRun) : null),
    changed: achChanged,
    filled: achFilled,
  });
  // Watch for a game starting or stopping, then pick up the new playtime.
  setInterval(() => tick(), 5000);
  beat();
  setInterval(beat, 10000);
  for (const e of ['lock-screen', 'unlock-screen', 'resume']) powerMonitor.on(e, () => beat());
});
