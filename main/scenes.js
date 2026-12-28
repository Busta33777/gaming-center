// Finds pictures for the trading cards: real screenshots of each game, so that every card of a set looks different. Steam's store has them
// for its own games and, by name, for most games from other services. Microsoft's store has the rest. The answers are kept on this PC.
const { image } = require('./card');
const covers = require('./covers');

const SHOTS = 5, // the sixth card shows the game's key art
  DAY = 86400000;
const KEEP = 45 * DAY, // stores change their pictures now and then
  RETRY = 7 * DAY; // for games without enough pictures
const STORE = 'https://shared.akamai.steamstatic.com/store_item_assets/';

// Steam marks screenshots that show violence, and those of most shooters are. They are fine here, but nothing from games with nudity or
// sexual content (1, 3 and 4) is.
const BARE = [1, 3, 4];
function pictures(item) {
  const s = item?.screenshots || {},
    bare = (item?.content_descriptorids || []).some(d => BARE.includes(d));
  return [s.all_ages_screenshots, bare ? [] : s.mature_content_screenshots]
    .flatMap(l => [...(l || [])].sort((a, b) => (a.ordinal || 0) - (b.ordinal || 0)))
    .map(x => String(x.filename || '').split('?')[0])
    .filter(f => /^steam\/apps\/\d+\/[\w/]+\.jpg$/.test(f))
    .map(f => image(STORE + f.replace(/\.jpg$/, '.600x338.jpg')))
    .filter((u, i, a) => u && a.indexOf(u) === i);
}

// Up to 50 games at once.
async function items(ids, load) {
  const q = {
    ids: ids.map(id => ({ appid: +id })),
    context: { language: 'english', country_code: 'US' },
    data_request: { include_assets: true, include_screenshots: true },
  };
  const d = await load('https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(q)));
  if (!Array.isArray(d.response?.store_items)) throw new Error('busy');
  return new Map(d.response.store_items.map(x => [String(x.appid || x.id), x]));
}
const icon = (id, x) => {
  const h = x?.assets?.community_icon;
  return h ? image(`https://shared.steamstatic.com/community_assets/images/apps/${id}/${h}.jpg`) : null;
};

const fresh = (x, now) => !!x && now - x.t < (x.s.length < SHOTS ? RETRY : KEEP) && x.t <= now;
// games: the library. saved: { key: { s: screenshots, i: icon, t: when } }, which is changed in place. Returns whether anything is new.
// step() is called when the first part is done. again: a store didn't answer, so it is worth asking later. more: there are more games to look up.
async function find(games, saved, step = () => {}, ask = fetch, now = Date.now()) {
  const load = u => covers.answer(ask, u),
    want = games.filter(g => g.kind === 'game' && !fresh(saved[g.key], now)),
    ids = new Map(want.filter(g => g.store === 'steam').map(g => [g.id, [g.key]]));
  let changed = false,
    again = false;
  const put = (k, s, i) => {
    const old = saved[k];
    // A set that is complete stays as it is while its pictures are still in the store, so nobody's cards change for no reason.
    const same = old?.s.length === SHOTS && old.s.every(u => s.includes(u));
    const x = { s: same ? old.s : s.slice(0, SHOTS), ...(i ? { i } : {}), t: now };
    if (JSON.stringify([old?.s, old?.i]) !== JSON.stringify([x.s, x.i])) changed = true;
    saved[k] = x;
  };
  const ask50 = async ids => {
    const all = [...ids.keys()];
    for (let i = 0; i < all.length; i += 50) {
      const part = all.slice(i, i + 50);
      try {
        const got = await items(part, load);
        // "Multiplayer" and the like are often separate entries without pictures. They get the ones their main game doesn't use.
        const base = id => {
          const n = games.find(g => g.store === 'steam' && g.id === id)?.name || '';
          return games.find(g => g.store === 'steam' && n.startsWith(g.name + ' - '))?.id;
        };
        const parent = id => String(got.get(id)?.related_items?.parent_appid || base(id) || ''),
          poor = part.filter(id => parent(id) && pictures(got.get(id)).length < SHOTS),
          main = poor.length ? await items([...new Set(poor.map(parent))], load) : new Map();
        for (const id of part) {
          const x = got.get(id);
          let s = pictures(x);
          if (poor.includes(id)) {
            const more = pictures(main.get(parent(id)));
            s = [...s, ...more.slice(SHOTS), ...more.slice(0, SHOTS)];
          }
          for (const k of ids.get(id)) put(k, s, icon(id, x));
        }
      } catch {
        again = true;
        break;
      }
    }
  };
  // Steam's own games take a few seconds, so they are shown before the others are looked up.
  await ask50(ids);
  if (changed) step();
  // Games from other services are looked up by name, a few each time.
  const found = new Map(),
    named = want.filter(x => x.store !== 'steam');
  for (const g of named.slice(0, 25)) {
    try {
      const id = await covers.steamId(g.name, load);
      if (id) found.set(String(id), [...(found.get(String(id)) || []), g.key]);
      else put(g.key, (await covers.microsoftShots(g.name, load)).filter(image));
    } catch {
      again = true;
    }
    await new Promise(r => setTimeout(r, 200));
  }
  await ask50(found);
  return { changed, again, more: !again && named.length > 25 };
}
// Only what this app would have written itself.
function clean(o) {
  const out = {};
  for (const [k, x] of Object.entries(o && typeof o === 'object' ? o : {}))
    if (Array.isArray(x?.s) && Number.isFinite(x.t)) {
      const i = image(x.i);
      out[k] = { s: x.s.filter(image).slice(0, SHOTS), ...(i ? { i } : {}), t: x.t };
    }
  return out;
}
module.exports = { find, clean, SHOTS };
