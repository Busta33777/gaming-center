// Steam achievements: every one in each game, locked and unlocked. The lists come from the person's own public Steam profile, and
// what Steam has saved on this PC is added on top. No sign-in and no password. While a game is running it keeps looking for new
// unlocks. Epic has no list here: it only shares achievements with apps the person has signed in to.
const fs = require('fs');
const path = require('path');
const { readBin } = require('./steam');

const DAY = 86400000;
const PACE = 1500; // between two games when filling in the whole library
const LOOK = 3000; // how often to look for a sign of a new unlock while a game is running
const POLL = 45000; // and how often to ask Steam anyway
const REST = 600000; // how long to leave Steam alone after it asks for a break

let at = { dir: null, account: null, steam: null },
  index = {},
  hooks = null,
  resting = 0;
const loading = new Map();
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---- saved copies: one small file per game, plus an index with the totals ----
const file = (a, n) => path.join(a.dir, a.account, n + '.json');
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
function use(dir, account, steam) {
  const acct = /^\d{17}$/.test(account || '') ? account : null;
  if (acct === at.account && dir === at.dir) {
    at.steam = steam;
    return;
  }
  at = { dir, account: acct, steam };
  index = (acct && readJson(file(at, 'index'))) || {};
  // Copies saved by version 1.3.0 don't say whether Steam was sharing.
  for (const [app, x] of Object.entries(index)) if (x.shared === undefined) x.shared = x.total && x.at ? saved(app)?.shared : null;
  live = { app: null };
  ended = { app: null, at: 0 };
  skip.clear();
}
// Steam leaves the same gap for a private profile and for a game with nothing unlocked yet, so only games that
// are shared, or that have unlocks and still aren't, say anything. The one checked last decides, and it is checked again every day.
const telling = () =>
  Object.entries(index)
    .filter(([, x]) => x.shared === true || (x.shared === false && x.got))
    .sort((a, b) => b[1].at - a[1].at)[0];
const isPublic = () => telling()?.[1].shared === true;
const isPrivate = () => !isPublic() && Object.values(index).filter(x => x.shared === false).length > 2;
const saved = app => (at.account && readJson(file(at, app))) || null;
const rare = () => Object.values(index).reduce((a, x) => a + (x.rare || 0), 0);
const counts = app => (index[app]?.total ? { got: index[app].got, total: index[app].total } : null);

// ---- Steam's page for one game ----
const pageUrl = (account, app) => `https://steamcommunity.com/profiles/${account}/achievements/${app}?l=english`;
const picture = (app, v) =>
  /^https:\/\/[\w.-]+\.steamstatic\.com\/[\w./-]+$/.test(v || '')
    ? v
    : /^[\w.-]+\.(jpg|jpeg|png|gif|webp)$/i.test(v || '')
      ? `https://shared.steamstatic.com/community_assets/images/apps/${app}/${v}`
      : null;
const open = v => (typeof v === 'string' ? JSON.parse(v) : v);
const text = (v, n) =>
  String(v ?? '')
    .trim()
    .slice(0, n);
const amount = v => (Number.isFinite(+v) ? +v : 0);

// null when the page isn't what was expected.
function parse(html, app) {
  const raw = /<script[^>]*id="valve-ssr-data"[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1];
  if (!raw) return null;
  let queries;
  try {
    queries = open(open(JSON.parse(raw).renderContext).queryData).queries;
  } catch {
    return null;
  }
  const part = name =>
    (queries || []).find(q => q.queryKey?.[0] === 'achievements' && String(q.queryKey[1]) === String(app) && q.queryKey[2] === name)?.state
      ?.data;
  const schema = part('schema_v2'),
    user = part('user_achievements'),
    share = part('globalpercentages')?.percentages || {};
  if (!Array.isArray(schema?.groups)) return null;
  const mine = user?.achievements || {},
    groups = [],
    items = [];
  for (const g of schema.groups) {
    if (g.developeronly || g.ispublic === false) continue;
    const before = items.length;
    for (const a of g.achievements || []) {
      const m = mine[a.internal_key] || {};
      if (a.archived && !m.unlocked) continue; // retired by the developer, so it can't be earned any more
      const pct = share[a.internal_key];
      items.push({
        id: text(a.api_name || a.internal_key, 200),
        name: text(a.name, 200) || 'Unnamed achievement',
        desc: text(a.description, 600),
        hidden: !!a.hidden,
        icon: picture(app, a.icon_achieved),
        gray: picture(app, a.icon_unachieved),
        group: amount(g.id),
        got: !!m.unlocked,
        at: amount(m.unlock_time),
        now: amount(m.progress),
        max: amount(a.max_progress),
        pct: Number.isFinite(pct) ? Math.round(pct * 10) / 10 : null,
      });
    }
    if (items.length > before) groups.push({ id: amount(g.id), name: text(g.name, 120) });
  }
  // A private profile still gets the list, but without the part that says how far the player is.
  return { groups, items, shared: !items.length || Object.keys(user?.groups || {}).length > 0 };
}

async function page(account, app) {
  if (Date.now() < resting) throw new Error('Steam is asking for a short break. Try again in a few minutes.');
  let r;
  try {
    r = await fetch(pageUrl(account, app), { signal: AbortSignal.timeout(20000) });
  } catch {
    throw new Error('Steam could not be reached.');
  }
  if (r.status === 429) {
    resting = Date.now() + REST;
    throw new Error('Steam is asking for a short break. Try again in a few minutes.');
  }
  if (!r.ok) throw new Error('Steam could not be reached.');
  const p = parse(await r.text(), app);
  if (!p) throw new Error('Steam didn’t send this game’s achievements.');
  return p;
}

// ---- what Steam has saved on this PC ----
const statFile = (a, app) => path.join(a.steam, 'appcache', 'stats', `UserGameStats_${BigInt(a.account) - 76561197960265728n}_${app}.bin`);
const inEnglish = v => (v && typeof v === 'object' ? v.english : v);
function local(a, app) {
  if (!a.steam) return null;
  let schema,
    mine = {};
  try {
    const s = readBin(fs.readFileSync(path.join(a.steam, 'appcache', 'stats', `UserGameStatsSchema_${app}.bin`)));
    schema = s[app] || Object.values(s)[0];
  } catch {
    return null;
  }
  try {
    const u = readBin(fs.readFileSync(statFile(a, app)));
    mine = u.cache || Object.values(u)[0] || {};
  } catch {
    /* this game hasn't saved anything here yet */
  }
  const items = [];
  for (const [n, s] of Object.entries(schema?.stats || {}))
    for (const [bit, x] of Object.entries(s.bits || {}))
      items.push({
        id: text(x.name, 200),
        name: text(inEnglish(x.display?.name), 200) || 'Unnamed achievement',
        desc: text(inEnglish(x.display?.desc), 600),
        hidden: +x.display?.hidden === 1,
        icon: picture(app, x.display?.icon),
        gray: picture(app, x.display?.icon_gray),
        group: 0,
        got: !!((mine[n]?.data >>> +bit) & 1),
        at: amount(mine[n]?.AchievementTimes?.[bit]),
        now: 0,
        max: 0,
        pct: null,
      });
  return { groups: [{ id: 0, name: '' }], items, shared: true };
}

// ---- putting it together ----
function merge(into, from) {
  const have = new Map((from?.items || []).filter(x => x.got).map(x => [x.id, x]));
  for (const x of into.items) {
    const h = have.get(x.id);
    if (!h) continue;
    x.got = true;
    x.at = x.at || h.at;
  }
}
function note(a, app, d) {
  const got = d.items.filter(x => x.got);
  index[app] = {
    got: got.length,
    total: d.items.length,
    shared: d.asked && d.items.length ? d.shared : (index[app]?.shared ?? null),
    at: d.at,
    rare: got.filter(x => x.pct !== null && x.pct < 10).length,
    recent: got
      .filter(x => x.at)
      .sort((x, y) => y.at - x.at)
      .slice(0, 6)
      .map(({ name, icon, at: when, pct }) => ({ name, icon, at: when, pct })),
  };
  writeJson(file(a, 'index'), index);
}
// Gets one game from Steam and saves it. Anything new since last time is announced if the game is being played.
function load(app) {
  const a = at,
    id = String(app);
  if (!/^\d+$/.test(id) || !a.account) return Promise.reject(new Error('No Steam account was found on this PC.'));
  if (loading.has(id)) return loading.get(id);
  const job = (async () => {
    let error = '',
      d = await page(a.account, id).catch(e => {
        error = e.message;
        return null;
      });
    if (a !== at) throw new Error('The Steam account changed.');
    const old = saved(id),
      here = local(a, id),
      asked = !!d;
    d = d || old || here;
    if (!d) throw new Error(error);
    if (asked && !d.shared) merge(d, old);
    merge(d, here);
    d.at = asked ? Date.now() : old?.at || 0;
    d.asked = asked;
    writeJson(file(a, id), d);
    note(a, id, d);
    const had = new Set((old?.items || []).filter(x => x.got).map(x => x.id));
    const since = live.app === id ? live.since : ended.app === id && Date.now() - ended.at < 180000 ? ended.since : 0;
    const fresh = old && since ? d.items.filter(x => x.got && !had.has(x.id) && (!x.at || x.at * 1000 > since - 300000)) : [];
    hooks?.changed(id, fresh);
    return { ...d, error };
  })().finally(() => loading.delete(id));
  loading.set(id, job);
  return job;
}

// ---- while a game is running ----
// Steam writes a line in its own log, or changes the game's file, when a game reports an achievement. Seeing that means asking
// Steam right away, and once more a little later in case the profile was slower to catch up.
let live = { app: null },
  ended = { app: null, at: 0 };
function mark(app) {
  let m = '';
  try {
    m = String(fs.statSync(statFile(at, app)).mtimeMs);
  } catch {
    /* no file for this game yet */
  }
  try {
    const f = path.join(at.steam, 'logs', 'stats_log.txt'),
      n = fs.statSync(f).size,
      len = Math.min(n, 16384),
      b = Buffer.alloc(len),
      h = fs.openSync(f, 'r');
    try {
      fs.readSync(h, b, 0, len, n - len);
    } finally {
      fs.closeSync(h);
    }
    m += b
      .toString('utf8')
      .split('\n')
      .filter(l => l.includes(`[AppID ${app}]`) && l.includes('StoreUserStats'))
      .pop();
  } catch {
    /* the log is only a hint */
  }
  return m;
}
async function watch() {
  const now = Date.now(),
    app = at.account ? hooks.running() : null;
  if (app !== live.app) {
    if (live.app) ended = { app: live.app, since: live.since, at: now, due: [now + 5000, now + 45000] };
    live = { app, since: now, mark: app && mark(app), due: [now], polled: now };
  }
  if (app) {
    const m = mark(app);
    if (m !== live.mark) {
      live.mark = m;
      live.due = [now, now + 10000];
    } else if (now - live.polled > POLL) live.due.push(now);
  }
  for (const x of [live, ended]) {
    if (!x.app || !x.due?.some(t => t <= now)) continue;
    x.due = x.due.filter(t => t > now);
    x.polled = now;
    if (index[x.app]?.total !== 0 || now - index[x.app].at > DAY) await load(x.app).catch(() => {});
  }
}

// ---- the rest of the library, a little at a time ----
const skip = new Map(); // games that failed, and when to try them again
const stale = g => {
  const x = index[g.id];
  return !x || !x.at || g.last * 1000 > x.at || Date.now() - x.at > (g.minutes ? 7 : 60) * DAY;
};
const waiting = () => {
  if (!at.account) return [];
  const t = telling(),
    daily = t && Date.now() - t[1].at > DAY ? t[0] : null;
  return hooks.games().filter(g => (stale(g) || String(g.id) === daily) && !(skip.get(g.id) > Date.now()));
};
async function fill() {
  let did = 0,
    fails = 0;
  for (;;) {
    await sleep(PACE);
    if (live.app || Date.now() < resting) {
      await sleep(5000);
      continue;
    }
    const next = waiting().sort((a, b) => b.last - a.last || b.minutes - a.minutes)[0];
    if (!next) {
      if (did) hooks.filled();
      did = 0;
      await sleep(30000);
      continue;
    }
    did++;
    const ok = await load(next.id).then(
      d => !d.error,
      () => false,
    );
    fails = ok ? 0 : fails + 1;
    if (!ok) skip.set(next.id, Date.now() + 3600000);
    if (fails >= 3) {
      // Probably offline, so none of these games is really at fault.
      resting = Math.max(resting, Date.now() + 120000);
      skip.clear();
      fails = 0;
    }
  }
}
// hooks: games() the Steam games, running() the app number being played, changed(app, fresh) and filled().
function start(h) {
  hooks = h;
  let busy = false;
  setInterval(() => {
    if (busy) return;
    busy = true;
    watch()
      .catch(() => {})
      .finally(() => {
        busy = false;
      });
  }, LOOK);
  setTimeout(() => fill().catch(e => console.error('achievements stopped', e.message)), 8000);
}

const overview = () => ({ games: index, left: hooks ? waiting().length : 0, resting: Date.now() < resting });

const folder = () => at.account && path.join(at.dir, at.account);
// The newest unlocks across the whole library.
const latest = n =>
  Object.entries(index)
    .flatMap(([app, x]) => (x.recent || []).map(r => ({ k: 'steam:' + app, ...r })))
    .sort((a, b) => b.at - a.at)
    .slice(0, n);

module.exports = { rare, folder, latest, use, start, load, saved, counts, overview, parse, local, isPublic, isPrivate };
