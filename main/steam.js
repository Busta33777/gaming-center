// Reads the Steam library straight from Steam's own local files. No API key, no login.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const ID64_BASE = 76561197960265728n;
const CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/';
const GENRES = {
  1: 'Action',
  2: 'Strategy',
  3: 'RPG',
  4: 'Casual',
  9: 'Racing',
  18: 'Sports',
  23: 'Indie',
  25: 'Adventure',
  28: 'Simulation',
  29: 'MMO',
  37: 'Free to Play',
  70: 'Early Access',
};

function regValue(key, name) {
  return new Promise(res => {
    execFile('reg.exe', ['query', key, '/v', name], { windowsHide: true }, (err, out) => {
      if (err) return res(null);
      const m = new RegExp(`${name}\\s+REG_\\w+\\s+(.*)`, 'i').exec(out);
      res(m ? m[1].trim() : null);
    });
  });
}

async function findSteam() {
  for (const [k, n] of [
    ['HKCU\\Software\\Valve\\Steam', 'SteamPath'],
    ['HKLM\\SOFTWARE\\WOW6432Node\\Valve\\Steam', 'InstallPath'],
  ]) {
    const p = await regValue(k, n);
    if (p && fs.existsSync(p)) return path.normalize(p);
  }
  return null;
}

async function runningAppId() {
  const v = await regValue('HKCU\\Software\\Valve\\Steam', 'RunningAppID');
  return v ? parseInt(v, 16) || 0 : 0;
}

// ---- text VDF ----
function parseVdf(text) {
  const root = {};
  const stack = [root];
  let key = null;
  const re = /"((?:\\.|[^"\\])*)"|([{}])|\/\/[^\n]*/g;
  let m;
  while ((m = re.exec(text))) {
    const top = stack[stack.length - 1];
    if (m[2] === '{') {
      const o = {};
      if (key !== null) top[key] = o;
      stack.push(o);
      key = null;
    } else if (m[2] === '}') {
      if (stack.length > 1) stack.pop();
      key = null;
    } else if (m[1] !== undefined) {
      const s = m[1].replace(/\\(.)/g, (_, c) => (c === 'n' ? '\n' : c === 't' ? '\t' : c));
      if (key === null) key = s;
      else {
        top[key] = s;
        key = null;
      }
    }
  }
  return root;
}
const ci = (o, k) => {
  if (!o) return undefined;
  const f = Object.keys(o).find(x => x.toLowerCase() === k.toLowerCase());
  return f === undefined ? undefined : o[f];
};
const dig = (o, ...ks) => ks.reduce((a, k) => ci(a, k), o);
const readVdf = f => {
  try {
    return parseVdf(fs.readFileSync(f, 'utf8'));
  } catch {
    return {};
  }
};

// ---- binary VDF ----
function parseBin(b, p, key) {
  const o = {};
  while (p.i < b.length) {
    const t = b[p.i++];
    if (t === 8) break;
    const k = key(p);
    if (t === 0) o[k] = parseBin(b, p, key);
    else if (t === 1) {
      const e = b.indexOf(0, p.i);
      o[k] = b.toString('utf8', p.i, e);
      p.i = e + 1;
    } else if (t === 2) {
      o[k] = b.readInt32LE(p.i);
      p.i += 4;
    } else if (t === 3) {
      o[k] = b.readFloatLE(p.i);
      p.i += 4;
    } else if (t === 7 || t === 10) {
      o[k] = b.readBigUInt64LE(p.i).toString();
      p.i += 8;
    } else throw new Error('Unknown VDF type ' + t);
  }
  return o;
}
const inlineKey = b => p => {
  const e = b.indexOf(0, p.i);
  const s = b.toString('utf8', p.i, e);
  p.i = e + 1;
  return s;
};

const readBin = b => parseBin(b, { i: 0 }, inlineKey(b));

// Sharded format used by current Steam clients: appcache/appinfo/appinfo_XX.vdf
function readShards(dir, out) {
  for (const f of fs.readdirSync(dir)) {
    if (!/^appinfo_.*\.vdf$/i.test(f)) continue;
    let b;
    try {
      b = fs.readFileSync(path.join(dir, f));
    } catch {
      continue;
    }
    if (b.length < 44) continue;
    const n = b.readUInt32LE(16),
      idx = b.readUInt32LE(20),
      sb = b.readUInt32LE(28);
    const base = 44 + idx + sb;
    const strs = b.toString('utf8', 44 + idx, base).split('\0');
    for (let i = 0; i < n; i++) {
      try {
        const e = 44 + i * 80;
        const id = b.readUInt32LE(e),
          off = b.readUInt32LE(e + 4),
          size = b.readUInt32LE(e + 8);
        const s = b.subarray(base + off, base + off + size);
        const o = parseBin(s, { i: 20 }, p => {
          const k = strs[s.readUInt32LE(p.i)];
          p.i += 4;
          return k;
        });
        out.set(id, o.appinfo || o);
      } catch {
        /* skip one damaged entry */
      }
    }
  }
}
// Older single-file format: appcache/appinfo.vdf (v27, v28, v29)
function readSingle(file, out) {
  const b = fs.readFileSync(file);
  const magic = b.readUInt32LE(0);
  let i = 8,
    strs = null,
    end = b.length;
  if (magic === 0x07564429) {
    end = Number(b.readBigInt64LE(8));
    i = 16;
    strs = b.toString('utf8', end + 4).split('\0');
  }
  const head = magic === 0x07564427 ? 40 : 60;
  while (i < end - 8) {
    const id = b.readUInt32LE(i);
    if (!id) break;
    const size = b.readUInt32LE(i + 4);
    try {
      const s = b.subarray(i + 8 + head, i + 8 + size);
      const o = parseBin(
        s,
        { i: 0 },
        strs
          ? p => {
              const k = strs[s.readUInt32LE(p.i)];
              p.i += 4;
              return k;
            }
          : inlineKey(s),
      );
      out.set(id, o.appinfo || o);
    } catch {
      /* skip */
    }
    i += 8 + size;
  }
}
function readAppInfo(steam) {
  const out = new Map();
  const dir = path.join(steam, 'appcache', 'appinfo');
  const one = path.join(steam, 'appcache', 'appinfo.vdf');
  try {
    if (fs.existsSync(one)) readSingle(one, out);
  } catch {
    /* ignore */
  }
  try {
    if (fs.existsSync(dir)) readShards(dir, out);
  } catch {
    /* ignore */
  }
  return out;
}
function readOwned(steam) {
  const owned = new Set();
  try {
    const b = fs.readFileSync(path.join(steam, 'appcache', 'packageinfo.vdf'));
    const skip = b.readUInt32LE(0) === 0x06565527 ? 28 : 36;
    const p = { i: 8 };
    const key = inlineKey(b);
    while (p.i < b.length - 4) {
      const id = b.readUInt32LE(p.i);
      if (id === 0xffffffff) break;
      p.i += skip;
      const pkg = Object.values(parseBin(b, p, key))[0] || {};
      if (id !== 0) for (const a of Object.values(pkg.appids || {})) owned.add(a);
    }
  } catch {
    /* return what we have */
  }
  return owned;
}

// ---- artwork ----
const gcUrl = rel => 'gc://art/' + rel.split(/[\\/]/).map(encodeURIComponent).join('/');
function localArt(steam, id) {
  const dir = path.join(steam, 'appcache', 'librarycache', String(id));
  const a = {};
  let files;
  try {
    files = fs.readdirSync(dir, { recursive: true }).map(String);
  } catch {
    return a;
  }
  for (const f of files) {
    const n = path.basename(f).toLowerCase();
    const u = gcUrl(`${id}/${f}`);
    if (/^library_(600x900|capsule)/.test(n)) a.cap = u;
    else if (/^library_hero\.(jpg|png)/.test(n)) a.hero = u;
    else if (/^logo\.png/.test(n)) a.logo = u;
    else if (/^(library_)?header/.test(n)) a.head = u;
    else if (/^[0-9a-f]{40}\.jpg$/.test(n)) a.icon = u;
  }
  return a;
}
function artFor(steam, id, c) {
  const l = localArt(steam, id);
  const full = c?.library_assets_full || {};
  const img = k => {
    const i = full[k]?.image;
    const v = i && (i.english || Object.values(i)[0]);
    return v ? `${CDN}${id}/${v}` : null;
  };
  const list = (...x) => x.filter(Boolean);
  const hdr = c?.header_image?.english;
  return {
    cap: list(l.cap, img('library_capsule'), `${CDN}${id}/library_600x900.jpg`),
    hero: list(l.hero, img('library_hero'), `${CDN}${id}/library_hero.jpg`),
    logo: list(l.logo, img('library_logo')),
    head: list(l.head, hdr && `${CDN}${id}/${hdr}`, `${CDN}${id}/header.jpg`),
    icon: list(l.icon),
    // The icon of the game's own program, which is much sharper.
    mark: list(
      /^[0-9a-f]{40}$/.test(c?.clienticon) && `https://shared.steamstatic.com/community_assets/images/apps/${id}/${c.clienticon}.ico`,
    ),
  };
}

function pickAccount(steam, active) {
  const users = dig(readVdf(path.join(steam, 'config', 'loginusers.vdf')), 'users') || {};
  const ids = Object.keys(users).filter(k => /^\d{17}$/.test(k));
  let dirs = [];
  try {
    dirs = fs.readdirSync(path.join(steam, 'userdata')).filter(d => /^\d+$/.test(d) && d !== '0');
  } catch {
    /* none */
  }
  const all = [...new Set([...ids, ...dirs.map(d => String(BigInt(d) + ID64_BASE))])];
  const a64 = active ? String(BigInt(active) + ID64_BASE) : null;
  const recent = ids.find(i => dig(users[i], 'MostRecent') === '1');
  const id = (a64 && all.includes(a64) && a64) || recent || all[0] || null;
  // Who is really signed in. When Steam is closed that is whoever used it last. Old accounts left on the PC never count.
  return { id, signedIn: a64 || recent || null, name: id && users[id] ? dig(users[id], 'PersonaName') : null };
}

async function scan(names = {}) {
  const steam = await findSteam();
  if (!steam) return { found: false, games: [], signedIn: null, unknown: [] };
  const active = await regValue('HKCU\\Software\\Valve\\Steam\\ActiveProcess', 'ActiveUser');
  const acct = pickAccount(steam, active ? parseInt(active, 16) || 0 : 0);
  const info = readAppInfo(steam);
  const owned = readOwned(steam);
  const uid = acct.id ? String(BigInt(acct.id) - ID64_BASE) : null;
  const cfg = uid ? path.join(steam, 'userdata', uid, 'config') : null;
  const played = cfg
    ? dig(readVdf(path.join(cfg, 'localconfig.vdf')), 'UserLocalConfigStore', 'Software', 'Valve', 'Steam', 'apps') || {}
    : {};
  const ach = {};
  try {
    for (const [id, v] of JSON.parse(fs.readFileSync(path.join(cfg, 'librarycache', 'achievement_progress.json'), 'utf8')).mapCache)
      if (v.total) ach[id] = { got: v.unlocked, total: v.total };
  } catch {
    /* none */
  }

  const installed = {};
  const folders = dig(readVdf(path.join(steam, 'steamapps', 'libraryfolders.vdf')), 'libraryfolders') || {};
  const roots = new Set(
    [
      steam,
      ...Object.values(folders)
        .map(f => typeof f === 'object' && ci(f, 'path'))
        .filter(Boolean),
    ].map(p => path.normalize(p).toLowerCase()),
  );
  for (const r of roots) {
    const dir = path.join(r, 'steamapps');
    let files = [];
    try {
      files = fs.readdirSync(dir);
    } catch {
      continue;
    }
    for (const f of files) {
      if (!/^appmanifest_\d+\.acf$/.test(f)) continue;
      const s = ci(readVdf(path.join(dir, f)), 'AppState');
      if (!s) continue;
      const flags = +ci(s, 'StateFlags') || 0;
      if (flags & 4)
        installed[ci(s, 'appid')] = {
          name: ci(s, 'name'),
          size: +ci(s, 'SizeOnDisk') || 0,
          dir: path.join(dir, 'common', ci(s, 'installdir') || ''),
          update: !!(flags & 2),
          at: +ci(s, 'LastUpdated') || 0,
        };
    }
  }

  const games = [],
    unknown = [];
  const ids = new Set([
    ...owned,
    ...Object.keys(played)
      .filter(k => /^\d+$/.test(k))
      .map(Number),
    ...Object.keys(installed).map(Number),
  ]);
  for (const id of ids) {
    if (id === 228980 || id < 10) continue;
    const c = info.get(id)?.common;
    const p = played[id] || {};
    const inst = installed[id];
    const minutes = +ci(p, 'Playtime') || 0;
    let name = c?.name || inst?.name,
      type = (c?.type || '').toLowerCase();
    if (!name) {
      if (!minutes && !owned.has(id)) continue;
      if (names[id]?.name) {
        name = names[id].name;
        type = names[id].type || 'game';
      } else {
        if (minutes) unknown.push(id);
        continue;
      }
    }
    let kind = null;
    if (type === 'game' || type === 'mod' || (!type && inst)) kind = 'game';
    else if (type === 'demo' || type === 'beta') kind = 'demo';
    else if (type === 'application' || (type === 'tool' && (minutes || inst))) kind = 'software';
    if (!kind) continue;
    if (c && c.ReleaseState && !/released|preload/i.test(c.ReleaseState) && !minutes && !inst) continue;
    const dev = Object.values(c?.associations || {}).find(a => a.type === 'developer')?.name;
    games.push({
      key: 'steam:' + id,
      store: 'steam',
      id: String(id),
      name,
      kind,
      minutes,
      recent: +ci(p, 'Playtime2wks') || 0,
      last: +ci(p, 'LastPlayed') > 86400 ? +ci(p, 'LastPlayed') : 0,
      installed: !!inst,
      size: inst?.size || 0,
      dir: inst?.dir || null,
      update: !!inst?.update,
      genres: Object.values(c?.genres || {})
        .map(g => GENRES[g])
        .filter(Boolean),
      release: +(c?.original_release_date || c?.steam_release_date) || 0,
      review: +c?.review_percentage || 0,
      meta: +c?.metacritic_score || 0,
      pad: c?.controller_support || null,
      dev: dev || null,
      ach: ach[id] || null,
      art: artFor(steam, id, c),
    });
  }
  return { found: true, path: steam, account: acct.id, signedIn: acct.signedIn, name: acct.name, games, unknown };
}

// Names for played games Steam no longer caches. Sends only the app number.
async function resolveNames(ids, cache) {
  let changed = false;
  for (const id of ids.slice(0, 60)) {
    if (cache[id] && Date.now() - cache[id].t < 30 * 864e5) continue;
    try {
      const r = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic`, {
        signal: AbortSignal.timeout(9000),
      });
      if (r.status === 429) break;
      const d = (await r.json())?.[id];
      cache[id] = d?.success ? { t: Date.now(), name: d.data.name, type: d.data.type } : { t: Date.now() };
      changed = changed || !!d?.success;
    } catch {
      break;
    }
    await new Promise(r => setTimeout(r, 300));
  }
  return changed;
}

async function fetchAvatar(steamId) {
  const r = await fetch(`https://steamcommunity.com/profiles/${steamId}?xml=1`, { signal: AbortSignal.timeout(10000) });
  const m = /<avatarFull><!\[CDATA\[(https:\/\/[^\]]+)\]\]>/.exec(await r.text());
  if (!m) throw new Error('Steam did not return an avatar for this profile.');
  const img = await fetch(m[1], { signal: AbortSignal.timeout(10000) });
  if (!img.ok) throw new Error('Could not download the avatar.');
  return Buffer.from(await img.arrayBuffer());
}

// "Member since" from the account's public Steam profile, as [year, month, day]. Null when the profile does not show it.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
function parseJoined(xml, now = new Date()) {
  const m = /<memberSince>\s*([A-Za-z]+)\s+(\d{1,2})(?:,\s*(\d{4}))?\s*<\/memberSince>/.exec(xml);
  if (!m) return null;
  const mo = MONTHS.indexOf(m[1].toLowerCase()) + 1,
    d = +m[2],
    y = m[3] ? +m[3] : now.getFullYear();
  if (!mo || d < 1 || d > 31 || y < 2003 || new Date(y, mo - 1, d) > now) return null;
  return [y, mo, d];
}
async function fetchJoined(steamId) {
  const r = await fetch(`https://steamcommunity.com/profiles/${steamId}?xml=1&l=english`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('status ' + r.status);
  const t = await r.text();
  if (!/<steamID64>/.test(t)) throw new Error('not a profile');
  return parseJoined(t);
}

// The account number Steam is running with, or 0 when nobody is signed in.
const activeUser = async () => parseInt(await regValue('HKCU\\Software\\Valve\\Steam\\ActiveProcess', 'ActiveUser'), 16) || 0;

module.exports = {
  scan,
  activeUser,
  findSteam,
  runningAppId,
  resolveNames,
  parseJoined,
  fetchJoined,
  fetchAvatar,
  regValue,
  parseVdf,
  readBin,
};
