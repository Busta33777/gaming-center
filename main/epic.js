// Reads the Epic library from the Epic Games Launcher's own cache files. No login needed.
// Never opens the launcher's auth folder.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');

const V2 = path.join(process.env.LOCALAPPDATA || '', 'com.epicgames.eglv2');
const V1 = path.join(process.env.ProgramData || 'C:\\ProgramData', 'Epic', 'EpicGamesLauncher', 'Data');
const json = f => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};
const mtime = f => {
  try {
    return fs.statSync(f).mtimeMs;
  } catch {
    return 0;
  }
};

function installed(root, v1) {
  const out = {};
  // Current launcher: an append-only journal, where the last line for an install wins.
  try {
    const last = {};
    for (const line of fs.readFileSync(path.join(root, 'installations.jsonl'), 'utf8').split('\n')) {
      let o;
      try {
        o = JSON.parse(line);
      } catch {
        continue;
      }
      if (o.installationId) last[o.installationId] = o;
    }
    const sizes = {};
    for (const e of json(path.join(root, 'cache', 'disk-size-cache.json'))?.entries || []) sizes[e.app_id?.appName] = e.bytes;
    for (const o of Object.values(last))
      if (o.dir && !o.removed && !o.deleted && fs.existsSync(o.dir))
        out[o.artifactId] = {
          dir: path.normalize(o.dir),
          size: sizes[o.artifactId] || 0,
          ns: o.namespace,
          cat: o.itemId,
          update: !!o.pendingVersion || o.complete === false,
        };
  } catch {
    /* launcher not present */
  }
  // Older launcher: one .item manifest per game.
  try {
    for (const f of fs.readdirSync(path.join(v1, 'Manifests'))) {
      const m = f.endsWith('.item') && json(path.join(v1, 'Manifests', f));
      if (!m || out[m.AppName]) continue;
      if (m.bIsIncompleteInstall || (m.MainGameAppName && m.MainGameAppName !== m.AppName) || !fs.existsSync(m.InstallLocation)) continue;
      if (!(m.AppCategories || []).includes('games')) continue;
      out[m.AppName] = {
        name: m.DisplayName,
        dir: m.InstallLocation,
        size: +m.InstallSize || 0,
        ns: m.CatalogNamespace,
        cat: m.CatalogItemId,
        update: false,
      };
    }
  } catch {
    /* launcher not present */
  }
  return out;
}

const img = (l, ...types) => types.map(t => (l || []).find(i => i.type === t)?.url).filter(u => /^https:\/\//.test(u || ''));
const sized = (u, w, h) => `${u}${u.includes('?') ? '&' : '?'}h=${h}&quality=medium&resize=1&w=${w}`;

function toGame(rec, item, inst, seconds, last) {
  const im = item?.keyImages || [];
  const wide = img(im, 'DieselGameBox', 'OfferImageWide', 'DieselStoreFrontWide');
  const tall = img(im, 'DieselGameBoxTall', 'OfferImageTall');
  return {
    key: 'epic:' + rec.app,
    store: 'epic',
    id: rec.app,
    ns: rec.ns,
    cat: rec.cat,
    name: rec.title || item?.title || inst?.name || rec.app,
    kind: 'game',
    minutes: Math.round((seconds || 0) / 60),
    recent: 0,
    last: last || 0,
    installed: !!inst,
    size: inst?.size || 0,
    dir: inst?.dir || null,
    update: !!inst?.update,
    genres: rec.genres || [],
    release: 0,
    added: rec.added || 0,
    review: 0,
    meta: 0,
    pad: null,
    dev: item?.developer || null,
    ach: null,
    art: {
      cap: tall.map(u => sized(u, 540, 720)),
      hero: wide.map(u => sized(u, 1920, 1080)),
      logo: img(im, 'DieselGameBoxLogo'),
      head: wide.map(u => sized(u, 640, 360)),
      icon: [],
    },
  };
}
const notGame = (rec, item) => {
  if (rec.ns === 'ue' || (rec.type && rec.type !== 'APPLICATION')) return true;
  const cats = (item?.categories || []).map(c => c.path || '');
  return !!item?.mainGameItem?.id || cats.some(c => /^(addons|digitalextras|engines|plugins|asset)/.test(c));
};

// `saved` is our own copy of the last good read, so the library survives Epic clearing its cache.
function scan(saved = {}, root = V2, v1 = V1) {
  const inst = installed(root, v1);
  const base = path.join(root, 'cache', 'prod');
  let acct = null;
  try {
    acct =
      fs
        .readdirSync(path.join(base, 'account'))
        .map(a => path.join(base, 'account', a))
        .filter(a => fs.existsSync(path.join(a, 'library-cache.json')))
        .sort((a, b) => mtime(path.join(b, 'library-cache.json')) - mtime(path.join(a, 'library-cache.json')))[0] || null;
  } catch {
    /* none */
  }
  const live = acct && json(path.join(acct, 'library-cache.json'));
  let changed = false;
  if (live) {
    // Only a scrambled version of the account's number, to recognize the same account on another PC.
    const who = crypto
      .createHash('sha256')
      .update('gaming-center-epic|' + path.basename(acct))
      .digest('hex')
      .slice(0, 32);
    changed = who !== saved.account;
    saved.account = who;
  }
  if (live?.items?.length) {
    saved.records = live.items
      .filter(i => i.owned !== false && i.appId?.appName)
      .map(i => ({
        app: i.appId.appName,
        ns: i.appId.namespaceId,
        cat: i.appId.itemId,
        title: i.title,
        type: i.recordType,
        added: Date.parse(i.acquisitionDate) / 1000 || 0,
        genres: [...new Set((i.tags || []).filter(t => t.groupName === 'genre').map(t => t.name))].slice(0, 6),
      }));
    changed = true;
  }
  saved.items = saved.items || {};
  saved.times = saved.times || {};
  for (const [id, v] of Object.entries(json(path.join(base, 'catalog-cache.json'))?.items || {})) {
    const i = v.item;
    if (!i) continue;
    saved.items[id] = {
      title: i.title,
      developer: i.developer,
      keyImages: (i.keyImages || []).map(k => ({ type: k.type, url: k.url })),
      categories: i.categories,
      mainGameItem: i.mainGameItem && { id: i.mainGameItem.id },
    };
    changed = true;
  }
  for (const t of (acct && json(path.join(acct, 'playtime-cache.json'))?.items) || [])
    saved.times[t.artifactId] = Math.max(saved.times[t.artifactId] || 0, t.totalTime);
  const last = {};
  for (const a of Object.values(json(path.join(root, 'last-played.json')) || {}))
    for (const [k, v] of Object.entries(a || {})) last[k.split(':').pop()] = Date.parse(v) / 1000 || 0;

  const games = [];
  const seen = new Set();
  for (const r of saved.records || []) {
    if (seen.has(r.app) || notGame(r, saved.items[r.cat])) continue;
    seen.add(r.app);
    games.push(toGame(r, saved.items[r.cat], inst[r.app], saved.times[r.app], last[r.app]));
  }
  for (const [app, i] of Object.entries(inst))
    if (!seen.has(app) && i.ns !== 'ue')
      games.push(toGame({ app, ns: i.ns, cat: i.cat }, saved.items[i.cat], i, saved.times[app], last[app]));
  return {
    found: !!live || fs.existsSync(root) || fs.existsSync(v1),
    linked: !!saved.records?.length,
    account: saved.account || null,
    games,
    saved,
    changed,
  };
}

async function launcherPath() {
  for (const k of ['HKCU\\Software\\Classes', 'HKLM\\SOFTWARE\\Classes']) {
    const v = await new Promise(res =>
      execFile('reg.exe', ['query', `${k}\\com.epicgames.launcher\\shell\\open\\command`, '/ve'], { windowsHide: true }, (e, o) =>
        res(e ? '' : o),
      ),
    );
    const m = /"([^"]+\.exe)"/i.exec(v);
    if (m && fs.existsSync(m[1])) return m[1];
  }
  return null;
}

// Epic's public weekly giveaway list. Sends nothing about the user.
async function freeGames() {
  const r = await fetch(
    'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US',
    { signal: AbortSignal.timeout(12000) },
  );
  const d = await r.json();
  const now = Date.now();
  const out = [];
  for (const e of d?.data?.Catalog?.searchStore?.elements || []) {
    const offers = l => (l || []).flatMap(p => p.promotionalOffers || []).filter(o => o.discountSetting?.discountPercentage === 0);
    const cur = offers(e.promotions?.promotionalOffers).find(o => Date.parse(o.startDate) <= now && Date.parse(o.endDate) > now);
    const next = offers(e.promotions?.upcomingPromotionalOffers)[0];
    if (!cur && !next) continue;
    const slug = (e.catalogNs?.mappings?.[0]?.pageSlug || e.offerMappings?.[0]?.pageSlug || e.productSlug || '').replace(/\/home$/, '');
    out.push({
      title: e.title,
      free: !!cur,
      until: cur?.endDate || next.startDate,
      img: img(e.keyImages, 'OfferImageWide', 'DieselStoreFrontWide', 'Thumbnail')[0] || null,
      slug: /^[\w\-/]+$/.test(slug) ? slug : '',
    });
  }
  return out.sort((a, b) => b.free - a.free).slice(0, 6);
}

module.exports = { scan, launcherPath, freeGames };
