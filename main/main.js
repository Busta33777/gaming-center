const { app, BrowserWindow, ipcMain, protocol, net, shell, dialog, Tray, Menu, nativeImage, screen, powerMonitor } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const steam = require('./steam');
const epic = require('./epic');
const procs = require('./procs');
const friends = require('./friends');
const presence = require('./presence');
const ach = require('./achievements');
const share = require('./share');
const phone = require('./phone');
const cards = require('./card');
const { isCreator } = require('./creator');
const P = require('./progress');
const update = require('./update');

if (process.env.GC_DATA) app.setPath('userData', process.env.GC_DATA);
app.setAppUserModelId('com.gamingcenter.app');
if (!app.requestSingleInstanceLock()) app.exit(0);

const DATA = app.getPath('userData');
const USER = path.join(DATA, 'images');
const SAVE = path.join(DATA, 'save.json');
const UI = path.join(__dirname, '..', 'ui');

let win = null,
  tray = null,
  quitting = false,
  steamPath = null;
let lib = { games: [], steam: {}, epic: {} };
let S = P.blank(),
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
  const [st, saved] = [await steam.scan(cache), readJson(path.join(DATA, 'epic.json')) || {}];
  const ep = epic.scan(saved);
  if (ep.changed) writeJson(path.join(DATA, 'epic.json'), ep.saved);
  steamPath = st.path || null;
  // Nothing in the save file, the profile editor or an imported backup can turn this on.
  owner = isCreator(st.signedIn);
  lib = {
    games: [...st.games, ...ep.games],
    steam: { found: st.found, name: !owner && posing(st.name) ? null : st.name, account: st.account, unnamed: st.unknown.length },
    epic: { found: ep.found, linked: ep.linked },
  };
  ach.use(path.join(DATA, 'achievements'), st.account, steamPath);
  for (const g of lib.games) if (g.store === 'steam') g.ach = ach.counts(g.id) || g.ach;
  loadJoined(st.account);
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
    change(() => null);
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
  return { lib, state: publicState(), sum: sum(), owner, service, me, running: runningKeys(), version: app.getVersion() };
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
  const { cards, foils, seen, badges, totals, profile, meta, collections, settings } = S;
  return { cards, foils, seen, badges, totals, profile: allowed(profile), meta, collections, settings };
}
// Every change to progress goes through here, so level rewards are always paid exactly once.
function change(fn) {
  const before = sum().level;
  const result = fn();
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
  view: id,
  tile: v => num(v, 110, 260),
  sort: id,
};
const META = { fav: bool, hidden: bool, status: v => (v === null ? null : id(v)), rating: v => num(v, 0, 5), notes: v => str(v, 4000) };
function assign(target, src, rules) {
  for (const [k, v] of Object.entries(src || {})) {
    if (!Object.hasOwn(rules, k)) continue;
    const c = rules[k](v);
    if (c !== undefined) target[k] = c;
  }
}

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
  return cards.build({ save: S, library: lib.games, sum: sum(), name: lib.steam.name, owner, version: app.getVersion(), games });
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
function phoneData() {
  if (!lib.games.length) return null;
  const f = readJson(FRIENDS),
    mine = f && f.account === lib.steam.account && Array.isArray(f.list) ? { at: f.at, list: f.list } : null;
  return phone.build({
    save: S,
    library: lib.games,
    sum: sum(),
    name: lib.steam.name,
    owner,
    version: app.getVersion(),
    friends: mine,
    latest: ach.latest(60),
    pictures: { avatar: small('avatar', S.profile.avatarFile, 320), background: small('background', S.profile.backgroundFile, 1280) },
  });
}

// ---- achievements ----
const steamGame = k => {
  const g = game(k);
  if (g.store !== 'steam') throw new Error('Epic Games doesn’t share achievements with other apps.');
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
  change(() => null);
  push('library', view());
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

// ---- running games ----
// Steam says which game is running. For Epic the app looks for programs running from an installed game's folder, but only
// after it starts one, when its window gets focus, and once at launch, so nothing heavy happens while a game is being played.
let steamRun = 0,
  epicRun = [],
  epicUntil = 0,
  epicLast = 0,
  ticking = null;
const runningKeys = () => [...(steamRun ? ['steam:' + steamRun] : []), ...epicRun.map(x => x.key)];
async function scanEpic() {
  epicLast = Date.now();
  epicRun = await procs.running(lib.games.filter(g => g.store === 'epic' && g.installed && g.dir));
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
  if (epicRun.length ? !epicRun.every(x => x.pids.some(procs.alive)) : look || Date.now() < epicUntil) await scanEpic();
  if (epicRun.length) epicUntil = 0;
  const now = runningKeys();
  if (now.join() === before.join()) return;
  push('running', now);
  beat();
  if (before.some(k => !now.includes(k)))
    setTimeout(async () => {
      const old = sum().totalPacks;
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
      const w = await procs.hasWindow(game(k).dir);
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
  const closed = await procs.stop(g.dir);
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

function applySettings() {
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

const api = {
  init: async () => {
    if (!lib.games.length) await refresh();
    if (lib.games.length) change(() => null);
    trayMenu();
    if (!epicLast) tick(true);
    return view();
  },
  refresh: async () => {
    await refresh();
    const r = change(() => null);
    trayMenu();
    return { ...view(), before: r.before };
  },
  open: (k, n) => change(() => P.open(S, [game(k)], num(n, 1, 1e6) || 1)),
  openAll: () => change(() => P.open(S, lib.games, 1e6)),
  craft: k => change(() => P.craft(S, k ? [game(k).key] : Object.keys(S.cards))),
  recycle: k => change(() => P.recycle(S, k ? [game(k).key] : Object.keys(S.cards))),
  buy: k => change(() => P.buyPack(S, game(k).key)),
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
    return S.settings;
  },
  meta: (k, p) => {
    const m = (S.meta[game(k).key] = S.meta[k] || {});
    assign(m, p, META);
    save();
    return m;
  },
  collections: l => {
    S.collections = (Array.isArray(l) ? l : [])
      .slice(0, 100)
      .map(c => ({ id: id(c.id) || crypto.randomUUID(), name: str(c.name, 40) || 'Collection', games: ids(c.games, 5000) || [] }));
    save();
    return S.collections;
  },
  act,
  pickImage,
  stop: stopGame,
  updateState: () => ({ ...update.current(), outcome: update.outcome }),
  updateCheck: () => update.check(),
  changes: () => require('./changes.json'),
  updateInstall: () =>
    update.install(() => {
      flush();
      quitting = true;
      setTimeout(() => app.quit(), 700);
    }),
  achAll: () => ach.overview(),
  achSaved: k => achFor(ach.saved(steamGame(k).id)),
  achLoad: async k => achFor(await ach.load(steamGame(k).id)),
  shareState: () => share.current(),
  shareSignIn: () => share.signIn(),
  shareCancel: () => share.cancel(),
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
    writeJson(r.filePath, S);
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
    S = normalize({ ...s, profile: clean, settings: set, epicFriends: undefined });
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
  titlebar: c => {
    if (win && hex(c)) win.setTitleBarOverlay({ color: '#00000000', symbolColor: c, height: 44 });
  },
};
ipcMain.handle('gc', async (e, name, ...args) => {
  if (!e.senderFrame?.url.startsWith('gc://app/') || !Object.hasOwn(api, name)) return { error: 'Not allowed.' };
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
    backgroundColor: '#0a0e16',
    title: 'Gaming Center',
    icon: path.join(UI, 'img', 'icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#00000000', symbolColor: '#dfe7f5', height: 44 },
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
  win.on('focus', () => {
    beat();
    if (Date.now() - epicLast > 20000) tick(true);
  });
  win.on('close', e => {
    writeJson(path.join(DATA, 'window.json'), { ...win.getNormalBounds(), max: win.isMaximized() });
    if (S.settings.tray && !quitting) {
      e.preventDefault();
      win.hide();
    }
  });
  win.loadURL('gc://app/index.html');
}
app.on('second-instance', show);
app.on('before-quit', () => {
  quitting = true;
});
app.on('window-all-closed', () => app.quit());
app.on('will-quit', flush);
app.whenReady().then(async () => {
  protocol.handle('gc', serve);
  S = load();
  steamPath = await steam.findSteam();
  create();
  applySettings();
  update.start(s => push('update', s));
  share.start(path.join(DATA, 'share.json'), {
    account: () => lib.steam.account || null,
    sharing: () => S.settings.share !== false,
    card: shareCard,
    changed: s => push('share', s),
    focus: show,
  });
  phone.start(path.join(DATA, 'phone.json'), {
    account: () => lib.steam.account || null,
    data: phoneData,
    games: () => lib.games.filter(g => g.store === 'steam' && !S.meta[g.key]?.hidden),
    achDir: () => ach.folder(),
    call: share.asMe,
    changed: s => push('phone', s),
    address: share.address ? share.address + '/app/' : '',
    local: share.local,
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
