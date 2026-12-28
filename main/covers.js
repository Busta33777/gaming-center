// Finds a game's official cover, banner and icon by its name. It asks Steam's store first, then Microsoft's, then Wikipedia, which has
// the box art of games that are only on PlayStation. Each of them is sent the game's name and nothing else.
const { image } = require('./card');

const plain = n =>
  String(n || '')
    .replace(/[™®©]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const same = n => {
  const s = plain(n).toLowerCase().normalize('NFKD');
  return s.replace(/[^\p{L}\p{N}]/gu, '') || s;
};

// ---- names ----
const ROMAN = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi'];
const SHORT = {
  gta: 'Grand Theft Auto',
  cod: 'Call of Duty',
  rdr: 'Red Dead Redemption',
  tlou: 'The Last of Us',
  nfs: 'Need for Speed',
};
const ALSO = { overwatch2: 'Overwatch' }; // different names in the stores
const EDITION =
  /[\s:–—-]*\(?\b(?:(?:standard|deluxe|digital deluxe|ultimate|gold|premium|complete|definitive|special|anniversary|legendary|game of the year|goty)(?: edition)|xbox series x ?[|/&]? ?s|(?:for )?xbox one|ps4(?: (?:&|and) ps5)?|ps5)\)?$/i;
const MAKER = /^(?:the|marvels|tom clancys|sid meiers|ea sports|disney) /;
const EXTRA =
  /\b(?:soundtrack|score|demo|dlc|packs?|upgrade|pass|artbook|costume|tools|expansion|beta|trial|bundle|bonus(?:es)?|skins?|content)\b/i;

// "GTA 6" becomes "Grand Theft Auto 6".
const long = n =>
  plain(n)
    .replace(/^[a-z]+(?=\s?\d|\s|$)/i, w => (Object.hasOwn(SHORT, w.toLowerCase()) ? SHORT[w.toLowerCase()] + ' ' : w))
    .replace(/\s+/g, ' ')
    .trim();
// The words of a name in one spelling, so that "VI" and "6" or "&" and "and" are the same.
function words(n) {
  let s = long(n).replace(EDITION, '').replace(EDITION, '');
  s = s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(MAKER, '');
  return s.split(' ').map((w, i) => (i && ROMAN.indexOf(w) > 0 ? String(ROMAN.indexOf(w)) : w));
}
// How well a name from a store fits: 0 the same, 1 the same but spelled differently, 2 the same with a subtitle, 9 another game.
function fits(want, found) {
  if (same(want) === same(found) || same(long(want)) === same(found)) return 0;
  const a = words(want),
    b = words(found);
  if (a.join(' ') === b.join(' ')) return 1;
  // "Uncharted 4" is "Uncharted 4: A Thief's End". Without a number it could be any game of the series.
  if (a.length > 1 && /^\d+$/.test(a.at(-1)) && a.every((w, i) => b[i] === w) && /[:–—]| - /.test(found) && !EXTRA.test(found)) return 2;
  return 9;
}
const best = (want, list, name) =>
  list
    .map(x => ({ x, fit: fits(want, name(x)) }))
    .filter(r => r.fit < 9)
    .sort((a, b) => a.fit - b.fit || (a.fit === 2 ? name(a.x).length - name(b.x).length : 0))[0];
// Stores often find "VI" but not "6", or the other way round.
function spellings(n) {
  const l = long(n),
    swap = f =>
      l
        .split(' ')
        .map((w, i) => (i ? w.replace(/^([\divx]+)(?=:?$)/i, f) : w))
        .join(' ');
  const roman = swap(w => (/^\d+$/.test(w) && ROMAN[+w] ? ROMAN[+w].toUpperCase() : w)),
    digits = swap(w => (ROMAN.indexOf(w.toLowerCase()) > 0 ? String(ROMAN.indexOf(w.toLowerCase())) : w));
  return [...new Set([l, roman, digits])];
}

// ---- where to look ----
const keep = o => Object.fromEntries(Object.entries(o).filter(([, u]) => image(u)));
async function search(want, find, name) {
  let hit = null;
  for (const q of spellings(want)) {
    const r = best(want, await find(encodeURIComponent(q)), name);
    if (r && (!hit || r.fit < hit.fit)) hit = r;
    if (hit?.fit < 2) break;
  }
  return hit;
}
const steamHit = (want, load) =>
  search(
    want,
    async q =>
      ((await load(`https://store.steampowered.com/api/storesearch/?l=english&cc=US&term=${q}`)).items || []).filter(i => i.type === 'app'),
    i => i.name,
  );
async function steam(want, load) {
  const hit = await steamHit(want, load);
  if (!hit) return null;
  const q = { ids: [{ appid: +hit.x.id }], context: { language: 'english', country_code: 'US' }, data_request: { include_assets: true } };
  const d = await load('https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(q)));
  const v = d.response?.store_items?.[0]?.assets || {},
    at = f =>
      v[f] &&
      `https://shared.akamai.steamstatic.com/store_item_assets/${String(v.asset_url_format).split('?')[0].replace('${FILENAME}', v[f])}`;
  return {
    fit: hit.fit,
    art: keep({
      cap: at('library_capsule'),
      hero: at('library_hero'),
      logo: at('library_logo'),
      head: at('header'),
      icon: v.community_icon && `https://shared.steamstatic.com/community_assets/images/apps/${+hit.x.id}/${v.community_icon}.jpg`,
    }),
  };
}
function microsoftHit(want, load) {
  const store = 'https://displaycatalog.mp.microsoft.com/v7.0/',
    us = 'market=US&languages=en-US';
  return search(
    want,
    async q => {
      const r = await load(`${store}productFamilies/autosuggest?${us}&productFamilyNames=Games&query=${q}`);
      const ids = (r.Results || [])
        .flatMap(x => x.Products || [])
        .filter(p => /^[A-Z0-9]{12}$/.test(p.ProductId) && fits(want, p.Title) < 9)
        .slice(0, 6)
        .map(p => p.ProductId);
      if (!ids.length) return [];
      // Add-ons can have the same name as the game.
      return ((await load(`${store}products?bigIds=${ids.join()}&${us}&fieldsTemplate=Details`)).Products || [])
        .filter(p => p.ProductKind === 'Game')
        .map(p => p.LocalizedProperties?.[0])
        .filter(p => p?.ProductTitle);
    },
    p => p.ProductTitle,
  );
}
async function microsoft(want, load) {
  const hit = await microsoftHit(want, load);
  if (!hit) return null;
  const at = (w, ...kinds) => {
    const i = kinds.map(k => (hit.x.Images || []).find(x => x.ImagePurpose === k)).find(Boolean);
    return i && `${String(i.Uri).replace(/^(?:https?:)?\/\//, 'https://')}?q=85&w=${w}`;
  };
  return {
    fit: hit.fit,
    art: keep({
      cap: at(440, 'Poster', 'BoxArt'),
      hero: at(1920, 'SuperHeroArt', 'TitledHeroArt'),
      head: at(920, 'TitledHeroArt', 'SuperHeroArt'),
      icon: at(160, 'BoxArt', 'Logo'),
    }),
  };
}
async function wikipedia(want, load) {
  const get = async q => {
    const r = await load(
      `https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&prop=pageimages|description&piprop=original&pilicense=any&${q}`,
    );
    if (r.error) throw new Error('busy');
    return best(
      want,
      (r.query?.pages || [])
        .sort((a, b) => (a.index || 0) - (b.index || 0))
        .filter(
          p => /\bgame\b/i.test(p.description) && !/series|franchise|character|soundtrack|score|album|film|content/i.test(p.description),
        )
        .filter(p => /^https:\/\/upload\.wikimedia\.org\/.+\.(?:jpe?g|png|webp)(?:\?|$)/i.test(p.original?.source)),
      p => p.title.replace(/ \([^)]*game\)$/, ''),
    );
  };
  const names = spellings(want)
    .flatMap(n => [n, n + ' (video game)'])
    .map(n => n.replace(/[|#<>[\]{}]/g, ' '));
  const hit =
    (await get('redirects=1&titles=' + encodeURIComponent(names.join('|')))) ||
    (await get('generator=search&gsrlimit=6&gsrsearch=' + encodeURIComponent(long(want) + ' video game')));
  if (!hit) return null;
  const o = hit.x.original,
    u = o.source.split('?')[0];
  return { fit: hit.fit, art: keep(o.width > o.height * 1.2 ? { head: u } : { cap: u }) };
}

// A site that asks for a break gets one.
const resting = new Map();
async function answer(ask, u) {
  const { host } = new URL(u);
  if (resting.get(host) > Date.now()) throw new Error('resting');
  const r = await ask(u, {
    signal: AbortSignal.timeout(9000),
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; game-cover-lookup/1.0)' },
  });
  if (r.status === 429 || r.status === 503) {
    const s = +r.headers.get('retry-after');
    resting.set(host, Date.now() + Math.min(3600, Math.max(30, s || 60)) * 1000);
  }
  if (!r.ok) throw new Error('busy');
  return r.json();
}

// Gives the pictures it found. down says that nobody answered at all. sure is false if a store didn't answer, so it is worth asking again later.
async function look(name, ask = fetch) {
  const want = official(name),
    load = u => answer(ask, u);
  let art = {},
    fit = 9,
    sure = true,
    failed = 0;
  for (const from of [steam, microsoft, wikipedia]) {
    if (fit < 2 && art.cap && (from === wikipedia || (art.hero && art.icon))) break;
    try {
      const r = await from(want, load);
      if (!r || !Object.keys(r.art).length) continue;
      // Pictures of two different games are never mixed.
      if (r.fit < 2 && fit < 2) art = { ...r.art, ...art };
      else if (r.fit < fit) art = r.art;
      fit = Math.min(fit, r.fit);
    } catch {
      sure = false;
      failed++;
    }
  }
  return { art, sure, down: failed === 3 };
}

// For the trading cards, see scenes.js.
const official = name => ALSO[same(name)] || plain(name);
const steamId = async (name, load) => +(await steamHit(official(name), load))?.x.id || null;
const microsoftShots = async (name, load) =>
  ((await microsoftHit(official(name), load))?.x.Images || [])
    .filter(i => i.ImagePurpose === 'Screenshot' && i.Width > i.Height)
    // The same picture is often there once for the Xbox and once for the PC.
    .filter((i, n, l) => !i.UnscaledImageSHA256Hash || l.findIndex(x => x.UnscaledImageSHA256Hash === i.UnscaledImageSHA256Hash) === n)
    .map(i => `${String(i.Uri).replace(/^(?:https?:)?\/\//, 'https://')}?q=85&w=600`);

module.exports = { look, fits, spellings, same, answer, steamId, microsoftShots };
