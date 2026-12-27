// Xbox: the games, playtime and achievements of the person's own Xbox account.
//
// Signing in happens on Microsoft's own page in the person's browser, so no Microsoft password ever comes near this app. What the app
// gets back is a key that only works for Xbox. Windows locks it to this account on this PC, and it is never sent anywhere but Microsoft.
// The app only reads: it asks for the list of games, the minutes played and the achievements.
const { shell } = require('electron');
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const pkg = require('../package.json');
const { lock, unlock } = require('./online');
const { image, str } = require('./card');

// Only a server on this same PC can stand in for Microsoft, for testing.
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.GC_XBOX_URL || '') ? process.env.GC_XBOX_URL : null;
// The number Microsoft gave Gaming Center. It isn't a secret: it only names the app on Microsoft's page.
const CLIENT = LOCAL ? '00000000-0000-0000-0000-000000000000' : /^[0-9a-f-]{36}$/.test(pkg.xbox?.client || '') ? pkg.xbox.client : null;
const SCOPE = 'XboxLive.signin XboxLive.offline_access';
const url = (host, rest) => (LOCAL ? `${LOCAL}/${host}${rest}` : `https://${host}${rest}`);
const LOGIN = 'login.microsoftonline.com';

const LOOK = LOCAL ? 3000 : 300000; // how often to look for new playtime while the app is open
const PACE = LOCAL ? 50 : 3500; // between two achievement lists: Xbox allows 300 in 5 minutes
const REST = 300000; // how long to leave Xbox alone after it asks for a break
const NEW = 2 * 86400000; // older unlocks aren't announced

let file = null,
  dir = null,
  hooks = null,
  kept = {}, // per Gaming Center account: { key, id, name }
  who = null,
  pass = null, // the short-lived ticket for Xbox: { id, auth, until }
  now = { wait: false, busy: false, error: '', at: 0, left: 0 },
  resting = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const mine = () => (who && kept[who]) || null;
const current = () => ({ ...now, ready: !!CLIENT, on: !!mine(), name: mine()?.name || '' });
const tell = o => {
  Object.assign(now, o);
  hooks.changed(current());
};
function readJson(f) {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
}
function writeJson(f, o) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify(o));
  fs.renameSync(f + '.tmp', f);
}
function keep(o) {
  if (o) kept[who] = o;
  else delete kept[who]; // the lists stay for when the person signs in again
  writeJson(file, kept);
}

// ---- asking Microsoft and Xbox ----
async function ask(where, { method = 'GET', headers = {}, body } = {}) {
  let r;
  try {
    r = await fetch(where, { method, headers, body, redirect: 'error', signal: AbortSignal.timeout(25000) });
  } catch {
    throw new Error('Xbox couldn’t be reached. Check your internet and try again.');
  }
  if (r.status === 429) {
    resting = Date.now() + Math.min(3600000, Math.max(REST, (+r.headers.get('retry-after') || 0) * 1000));
    throw new Error('Xbox is asking for a short break. Gaming Center will try again by itself.');
  }
  const o = await r.json().catch(() => null);
  if (!r.ok || !o)
    throw Object.assign(new Error('Xbox didn’t answer the way it should. Try again in a few minutes.'), { status: r.status, answer: o });
  return o;
}
const tokens = o =>
  ask(url(LOGIN, '/consumers/oauth2/v2.0/token'), {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: CLIENT, scope: SCOPE, ...o }).toString(),
  });
const ticket = (host, rest, RelyingParty, Properties) =>
  ask(url(host, rest), {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json', 'x-xbl-contract-version': '1' },
    body: JSON.stringify({ RelyingParty, TokenType: 'JWT', Properties }),
  });
const REFUSED = {
  2148916233: 'This Microsoft account has no Xbox profile yet. Sign in once at xbox.com to make one, then try again.',
  2148916235: 'Xbox isn’t available in the country of this Microsoft account.',
  2148916236: 'Xbox wants to check your age first. Sign in at xbox.com, then try again.',
  2148916237: 'Xbox wants to check your age first. Sign in at xbox.com, then try again.',
  2148916238: 'This is a child’s account. An adult in its Microsoft family has to allow this first.',
};
async function enter(access) {
  const user = await ticket('user.auth.xboxlive.com', '/user/authenticate', 'http://auth.xboxlive.com', {
    AuthMethod: 'RPS',
    SiteName: 'user.auth.xboxlive.com',
    RpsTicket: 'd=' + access,
  });
  const x = await ticket('xsts.auth.xboxlive.com', '/xsts/authorize', 'http://xboxlive.com', {
    SandboxId: 'RETAIL',
    UserTokens: [user.Token],
  }).catch(e => {
    throw REFUSED[e.answer?.XErr] ? new Error(REFUSED[e.answer.XErr]) : e;
  });
  const me = x.DisplayClaims?.xui?.[0];
  if (!/^\d{5,20}$/.test(me?.xid || '') || !me.uhs || !x.Token) throw new Error('Xbox didn’t say which account this is. Try again.');
  return {
    id: me.xid,
    name: str(me.gtg, 32) || 'Xbox player',
    auth: `XBL3.0 x=${me.uhs};${x.Token}`,
    until: Math.min(Date.parse(x.NotAfter) || 0, Date.now() + 12 * 3600000) || Date.now() + 3600000,
  };
}
// The ticket for asking Xbox. When it runs out a new one is made with the saved key.
async function session(fresh) {
  const m = mine(),
    by = who;
  if (!m) throw new Error('Sign in to Xbox first.');
  if (!fresh && pass?.id === m.id && pass.until > Date.now() + 60000) return pass;
  const key = unlock(m.key);
  let t;
  try {
    if (!key) throw Object.assign(new Error(), { status: 400 });
    t = await tokens({ grant_type: 'refresh_token', refresh_token: key });
  } catch (e) {
    if (e.status !== 400 && e.status !== 401) throw e;
    if (who === by) keep(null);
    throw new Error('Your Xbox sign-in has run out. Sign in again to keep your games up to date.');
  }
  const p = await enter(t.access_token);
  if (who !== by || !mine()) throw new Error('Canceled.');
  if (p.id !== m.id) throw new Error('That was a different Xbox account.');
  keep({ id: p.id, name: p.name, key: (t.refresh_token && lock(t.refresh_token)) || m.key });
  pass = p;
  return p;
}
async function xbox(host, rest, version, body) {
  if (Date.now() < resting) throw new Error('Xbox is asking for a short break. Gaming Center will try again by itself.');
  const go = async p =>
    ask(url(host, rest.replace('{me}', `xuid(${p.id})`)), {
      method: body ? 'POST' : 'GET',
      headers: {
        authorization: p.auth,
        'x-xbl-contract-version': String(version),
        'accept-language': 'en-US',
        accept: 'application/json',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      body: body && JSON.stringify(body(p)),
    });
  try {
    return await go(await session());
  } catch (e) {
    if (e.status !== 401) throw e;
    return go(await session(true));
  }
}

// ---- signing in ----
const DONE = ok =>
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>Gaming Center</title><style>body{background:#0a0e16;color:#eef2f9;font:16px/1.5 system-ui,sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;text-align:center}p{color:#a3afc3}</style><h1>${ok ? 'You’re signed in' : 'That didn’t work'}</h1><p>${ok ? 'You can close this tab and go back to Gaming Center.' : 'Close this tab and try again from Gaming Center.'}</p></html>`;
let trying = null;
function stop(why) {
  const a = trying;
  if (!a) return;
  trying = null;
  clearTimeout(a.timer);
  setTimeout(() => {
    a.server.close();
    a.server.closeAllConnections();
  }, 500);
  if (why) a.bad(new Error(why));
}
// Opens Microsoft's page and waits for the one-time code, which arrives on a tiny page on this PC that only exists while signing in.
async function code() {
  stop('Canceled.');
  const proof = crypto.randomBytes(48).toString('base64url'),
    state = crypto.randomBytes(24).toString('hex');
  let ok, bad;
  const answer = new Promise((a, b) => {
    ok = a;
    bad = b;
  });
  answer.catch(() => {});
  const server = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://localhost'),
      v = n => u.searchParams.get(n) || '';
    const good = trying === me && q.method === 'GET' && u.pathname === '/' && v('state') === state && (v('code') || v('error'));
    const yes = !!(good && v('code'));
    r.writeHead(good ? 200 : 404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', connection: 'close' });
    r.end(DONE(yes));
    if (!good) return;
    stop();
    if (yes) ok({ code: v('code'), code_verifier: proof, redirect_uri: back });
    else bad(new Error(v('error') === 'access_denied' ? 'Canceled.' : 'Microsoft didn’t finish the sign-in. Try again.'));
  });
  await new Promise((a, b) => server.once('error', b).listen(0, '127.0.0.1', a));
  const back = `http://localhost:${server.address().port}`;
  const me = {
    server,
    bad,
    timer: setTimeout(() => trying === me && stop('That took too long. Try again when you’re ready.'), 300000),
  };
  trying = me;
  const q = new URLSearchParams({
    client_id: CLIENT,
    response_type: 'code',
    response_mode: 'query',
    redirect_uri: back,
    scope: SCOPE,
    state,
    code_challenge: crypto.createHash('sha256').update(proof).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  await shell.openExternal(url(LOGIN, '/consumers/oauth2/v2.0/authorize?' + q));
  return answer;
}
async function connect() {
  if (!CLIENT) throw new Error('Xbox sign-in isn’t set up in this copy of Gaming Center yet.');
  if (!who) throw new Error('Sign in to Gaming Center first.');
  const by = who;
  tell({ wait: true, error: '' });
  try {
    const t = await tokens({ grant_type: 'authorization_code', ...(await code()) });
    const p = await enter(t.access_token),
      key = t.refresh_token && lock(t.refresh_token);
    if (who !== by) return;
    if (!key) throw new Error('Windows couldn’t lock your Xbox sign-in on this PC, so it wasn’t saved.');
    pass = p;
    resting = 0;
    keep({ id: p.id, name: p.name, key });
    reopen();
    hooks.linked({ id: p.id, name: p.name });
    tell({ wait: false, error: '' });
    hooks.focus();
    check(true);
  } catch (e) {
    if (who === by) tell({ wait: false, error: e.message === 'Canceled.' ? '' : e.message });
  }
}
// Forgets somebody's key on this PC. The lists saved here go too.
function clear(name) {
  const m = kept[name];
  if (!m) return;
  delete kept[name];
  writeJson(file, kept);
  if (!Object.values(kept).some(x => x.id === m.id)) fs.rmSync(path.join(dir, 'xbox-' + m.id), { recursive: true, force: true });
}
function forget() {
  stop('Canceled.');
  pass = null;
  clear(who);
  reopen();
  tell({ wait: false, busy: false, error: '', at: 0, left: 0 });
}

// ---- games and playtime ----
const amount = v => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);
const when = v => {
  const t = Date.parse(v) / 1000;
  return t > 1e9 && t < 5e9 ? Math.floor(t) : 0;
};
// Xbox names its genres differently from Steam.
const GENRES = [
  [/action/i, 'Action'],
  [/adventure/i, 'Adventure'],
  [/shoot|fight|platform/i, 'Action'],
  [/role.?play|rpg/i, 'RPG'],
  [/strateg|battle arena/i, 'Strategy'],
  [/simulat/i, 'Simulation'],
  [/racing/i, 'Racing'],
  [/sport/i, 'Sports'],
  [/family|puzzle|card|casino|word|trivia|music|party/i, 'Casual'],
];
const genres = l => [...new Set((Array.isArray(l) ? l : []).flatMap(g => GENRES.filter(([r]) => r.test(g)).map(([, n]) => n)))];
const sized = (v, w, h) => {
  const u = String(v || '').replace(/^http:/, 'https:');
  const s = /^https:\/\/store-images\.s-microsoft\.com\//.test(u) ? `${u.split('?')[0]}?q=90&w=${w}&h=${h}` : u;
  return image(s) || undefined;
};
function art(t) {
  const of = (...types) => types.map(x => (t.images || []).find(i => i?.type === x)?.url).find(Boolean);
  const wide = of('SuperHeroArt', 'TitledHeroArt', 'Hero'),
    named = of('TitledHeroArt', 'SuperHeroArt', 'Hero');
  return {
    cap: sized(of('Poster'), 400, 600),
    hero: sized(wide, 1600, 900),
    head: sized(named, 640, 360),
    box: sized(of('BoxArt') || t.displayImage, 400, 400),
  };
}
const PC = ['PC', 'Win32'];
// One game as the rest of the app needs it. null for apps, and for PC games Xbox only saw running and knows nothing about.
function tidy(t) {
  const devices = Array.isArray(t?.devices) ? t.devices : [],
    a = t?.achievement || {},
    id = String(t?.titleId ?? '');
  const name = str(
    String(t?.name || '')
      .replace(/[™®©]/g, '')
      .replace(/\s*(\((PC|Windows( 10)?)\)|(- |for )Windows( 10)?)\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim(),
    80,
  );
  if (!/^\d{1,12}$/.test(id) || !name || t.titleHistory?.visible === false) return null;
  if ((t.type && t.type !== 'Game') || /^application$/i.test(t.mediaItemType || '')) return null;
  const pfn = /^([\w.-]{3,55})_[a-z0-9]{13}$/i.exec(t.pfn || '')?.[1] || '',
    pc = devices.some(d => PC.includes(d)),
    console_ = devices.some(d => /^Xbox/.test(d));
  if (pfn === 'Microsoft.4297127D64EC6' || (pc && !console_ && !pfn && !amount(a.totalGamerscore))) return null;
  return {
    id,
    name,
    pfn,
    pc,
    console: console_ || !pc,
    old: devices.includes('Xbox360'),
    last: when(t.titleHistory?.lastTimePlayed),
    got: amount(a.currentAchievements),
    total: amount(a.totalAchievements),
    score: amount(a.currentGamerscore),
    most: amount(a.totalGamerscore),
    genres: genres(t.detail?.genres),
    release: when(t.detail?.releaseDate),
    art: art(t),
  };
}
const history = async () => {
  const r = await xbox('titlehub.xboxlive.com', '/users/{me}/titles/titlehistory/decoration/achievement,image,detail', 2);
  if (!Array.isArray(r.titles)) throw new Error('Xbox didn’t send your games.');
  return r.titles.map(tidy).filter(Boolean);
};
// Minutes played per game. Some games, mostly older ones, never report any, so they are left out of the answer.
async function minutes(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 200) {
    const r = await xbox('userstats.xboxlive.com', '/batch', 2, p => ({
      arrangebyfield: 'xuid',
      xuids: [p.id],
      stats: ids.slice(i, i + 200).map(titleId => ({ name: 'MinutesPlayed', titleId })),
    }));
    for (const s of r.statlistscollection?.[0]?.stats || []) {
      const id = String(s.titleid ?? s.titleId ?? '');
      if (id && amount(s.value)) out[id] = Math.min(6e6, amount(s.value));
    }
  }
  return out;
}

// ---- achievements ----
// Saved like the ones from Steam: one small file per game, plus an index with the totals.
let index = {};
const folder = () => (mine() ? path.join(dir, 'xbox-' + mine().id) : null);
const listFile = id => (folder() && /^\d+$/.test(id) ? path.join(folder(), id + '.json') : null);
const saved = id => (listFile(id) ? readJson(listFile(id)) : null);
// Whose Xbox it is: the name of the Gaming Center account, so everybody on a shared PC has their own.
function use(name) {
  if (name === who) return;
  stop('Canceled.');
  who = name;
  pass = null;
  Object.assign(now, { wait: false, busy: false, error: '', at: 0, left: 0 });
  reopen();
  if (!hooks) return;
  tell({});
  if (mine()) soon(LOCAL ? 300 : 5000);
}
function reopen() {
  seen = {};
  queue = [];
  index = (folder() && readJson(path.join(folder(), 'index.json'))) || {};
}
async function pages(rest, version) {
  const out = [];
  let next = '';
  for (let i = 0; i < 20; i++) {
    const r = await xbox('achievements.xboxlive.com', rest + (next ? '&continuationToken=' + encodeURIComponent(next) : ''), version);
    out.push(...(Array.isArray(r.achievements) ? r.achievements : []));
    next = r.pagingInfo?.continuationToken;
    if (!next) break;
  }
  return out;
}
const share = r => (Number.isFinite(r?.currentPercentage) ? Math.round(r.currentPercentage * 10) / 10 : null);
function modern(a) {
  const got = a.progressState === 'Achieved',
    q = a.progression?.requirements?.length === 1 ? a.progression.requirements[0] : {};
  const icon = image(String((a.mediaAssets || []).find(m => m.type === 'Icon')?.url || '').replace(/^http:/, 'https:'));
  return {
    id: str(String(a.id ?? ''), 200),
    name: str(a.name, 200) || 'Unnamed achievement',
    desc: str((got ? a.description : a.lockedDescription) || a.description, 600),
    hidden: !!a.isSecret,
    icon,
    gray: icon,
    group: 0,
    got,
    at: got ? when(a.progression?.timeUnlocked) : 0,
    now: got ? 0 : amount(q.current),
    max: amount(q.target),
    pct: share(a.rarity),
    score: amount((a.rewards || []).find(r => r.type === 'Gamerscore')?.value),
  };
}
const classic = (a, mine_) => ({
  id: str(String(a.id ?? ''), 200),
  name: str(a.name, 200) || 'Unnamed achievement',
  desc: str((mine_ ? a.description : a.lockedDescription) || a.description, 600),
  hidden: !!a.isSecret,
  icon: null,
  gray: null,
  group: 0,
  got: !!mine_,
  at: when(mine_?.timeUnlocked),
  now: 0,
  max: 0,
  pct: share(a.rarity),
  score: amount(a.gamerscore),
});
async function listOf(id, old) {
  const now_ = async () =>
    (await pages(`/users/{me}/achievements?titleId=${id}&maxItems=1000`, 2)).filter(a => a.achievementType !== 'Challenge').map(modern);
  const then = async () => {
    const all = await pages(`/users/{me}/titleachievements?titleId=${id}&maxItems=1000`, 1),
      have = new Map((await pages(`/users/{me}/achievements?titleId=${id}&maxItems=1000`, 1)).map(a => [String(a.id), a]));
    return all.map(a => classic(a, have.get(String(a.id)) || (a.unlocked && a)));
  };
  const first = await (old ? then() : now_());
  return first.length || !old ? first : now_();
}
const loading = new Map();
// Gets one game's list and saves it. Anything new since last time is announced, wherever it was played.
function load(id) {
  id = String(id);
  if (!/^\d+$/.test(id) || !mine()) return Promise.reject(new Error('Sign in to Xbox on this PC to see this list.'));
  if (loading.has(id)) return loading.get(id);
  const by = who;
  const job = (async () => {
    const before = saved(id),
      t = seen[id];
    let items;
    try {
      items = await listOf(id, t ? t.old : before?.old);
    } catch (e) {
      if (!before) throw e;
      return { ...before, error: e.message };
    }
    if (who !== by || !mine()) throw new Error('Canceled.');
    const d = { groups: [{ id: 0, name: '' }], items, shared: true, old: t ? t.old : before?.old, at: Date.now() },
      got = items.filter(a => a.got);
    writeJson(listFile(id), d);
    index[id] = {
      got: got.length,
      total: items.length,
      rare: got.filter(a => a.pct !== null && a.pct < 10).length,
      last: t?.last ?? index[id]?.last ?? 0,
      had: t?.got ?? index[id]?.had ?? 0,
      recent: got
        .filter(a => a.at)
        .sort((a, b) => b.at - a.at)
        .slice(0, 6)
        .map(({ name, icon, at, pct }) => ({ name, icon, at, pct })),
    };
    writeJson(path.join(folder(), 'index.json'), index);
    const had = new Set((before?.items || []).filter(a => a.got).map(a => a.id));
    hooks.list(id, index[id], before ? got.filter(a => !had.has(a.id) && a.at * 1000 > Date.now() - NEW) : []);
    return d;
  })().finally(() => loading.delete(id));
  loading.set(id, job);
  return job;
}

// ---- keeping it up to date ----
let seen = {}, // the last answer about each game
  queue = [],
  checking = null,
  filling = false,
  timer = null;
function check(all) {
  checking =
    checking ||
    work(all).finally(() => {
      checking = null;
    });
  return checking;
}
async function work(all) {
  const by = who;
  if (!mine() || !hooks.ready() || Date.now() < resting) return;
  // Unlinked on another PC, or linked to a different Xbox account there.
  if (!hooks.wanted(mine().id)) return forget();
  tell({ busy: true });
  try {
    const l = await history();
    const ask_ = l.filter(t => all || !seen[t.id] || seen[t.id].last !== t.last || seen[t.id].min === undefined).map(t => t.id);
    let min = {},
      failed = false;
    try {
      min = await minutes(ask_);
    } catch (e) {
      if (Date.now() < resting) throw e;
      failed = true; // the games are still worth having, and the playtime is asked for again next time
    }
    if (who !== by || !mine()) return;
    seen = Object.fromEntries(
      l.map(t => [t.id, { ...t, min: min[t.id] ?? (ask_.includes(t.id) ? (failed ? undefined : 0) : seen[t.id]?.min) }]),
    );
    hooks.games({ name: mine().name, score: l.reduce((a, t) => a + t.score, 0), list: Object.values(seen) });
    queue = l
      .filter(t => !index[t.id] || index[t.id].last !== t.last || index[t.id].had !== t.got)
      .sort((a, b) => b.last - a.last)
      .map(t => t.id);
    tell({ busy: false, error: '', at: Date.now(), left: queue.length });
    fill();
  } catch (e) {
    if (who === by && e.message !== 'Canceled.') tell({ busy: false, error: e.message });
  }
}
async function fill() {
  if (filling) return;
  filling = true;
  const by = who;
  try {
    while (queue.length && who === by && mine() && Date.now() >= resting) {
      const id = queue.shift();
      // A game that fails is tried again at the next look.
      await load(id).catch(() => {});
      now.left = queue.length;
      if (!queue.length || queue.length % 10 === 0) tell({});
      await sleep(PACE);
    }
    if (who === by) hooks.filled();
  } finally {
    filling = false;
  }
}
const soon = ms => {
  clearTimeout(timer);
  timer = setTimeout(() => check(), ms);
};

// Per game, by its Xbox number: what the achievements page needs.
const overview = () => ({ games: index, left: queue.length });
const latest = n =>
  Object.entries(index)
    .flatMap(([id, x]) => (x.recent || []).map(r => ({ id, ...r })))
    .sort((a, b) => b.at - a.at)
    .slice(0, n);

// hooks: changed(state), linked({ id, name }), ready() whether the progress has been loaded, wanted(id) whether the progress still belongs to this Xbox account, games({ name, score,
// list }), list(id, totals, fresh) after a game's achievements were read, filled() after a round of them, focus()
function start(folderName, h) {
  dir = path.join(folderName, 'achievements');
  file = path.join(folderName, 'xbox.json');
  hooks = h;
  kept = readJson(file) || {};
  setInterval(() => check(), LOOK);
}

module.exports = {
  start,
  use,
  current,
  connect,
  cancel: () => stop('Canceled.'),
  forget,
  clear,
  check,
  soon,
  load,
  saved,
  overview,
  latest,
  listFile,
  tidy,
};
