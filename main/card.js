// What other people see when they visit. build() picks the few things that are shared, and clean() checks every part of a profile
// that came from somebody else before it is shown. Pure logic, no network.
//
// Never shared: notes on games, ratings, collections, hidden games, folders, location, and pictures from this PC.
const TEXT = { name: 32, tagline: 80, bio: 600, mood: 60, note: 1000, noteTitle: 40, creatorText: 18 };
const LOOK = [
  'avatar',
  'avatarShape',
  'frame',
  'background',
  'accent',
  'base',
  'font',
  'nameStyle',
  'title',
  'layout',
  'creatorStyle',
  'effect',
  'avatarSize',
  'nameSize',
  'columns',
  'panel',
];
const HEX = ['accentA', 'accentB'];
const NUM = { bgDim: [0, 90], bgBlur: [0, 30], radius: [0, 28], glass: [20, 100] };
const SHOWS = ['favorite', 'stats', 'badges', 'cards', 'grid', 'recent', 'top', 'achievements', 'note', 'crafted'];
const GAME_SHOWS = ['favorite', 'stats', 'cards', 'grid', 'recent', 'top', 'achievements', 'crafted'];
const { INFO, badge, service, creator: creatorBadge } = require('./badges');
const BADGES = Object.keys(INFO).length;
const ART = ['cap', 'hero', 'logo', 'head', 'mark'];

const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const int = (v, max) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '');
const word = v => (typeof v === 'string' && /^[a-z][\w-]{0,30}$/i.test(v) ? v : undefined);
const key = v =>
  typeof v === 'string' && /^(steam|epic|ea|bnet|mc|xbox|ubi|gog|rgl|riot|amazon|roblox|own|psn):[\w\-:.]{1,74}$/.test(v) ? v : null;
// Pictures may only come from Steam's, Epic's, Xbox's and Wikipedia's own servers.
const image = v =>
  typeof v === 'string' &&
  v.length < 300 &&
  /^https:\/\/(?:(?:[\w-]+\.)+(?:steamstatic\.com|epicgames\.com)|store-images\.s-microsoft\.com|images-eds(?:-ssl)?\.xboxlive\.com|upload\.wikimedia\.org)\/[\w./%~+-]+(?:\?[\w=&.%-]*)?$/.test(
    v,
  )
    ? v
    : null;

function cleanProfile(p) {
  const o = {};
  for (const [k, n] of Object.entries(TEXT)) if (str(p[k], n)) o[k] = str(p[k], n);
  for (const k of LOOK) if (word(p[k])) o[k] = p[k];
  for (const k of HEX) if (/^#[0-9a-f]{6}$/i.test(p[k] || '')) o[k] = p[k];
  for (const [k, [a, b]] of Object.entries(NUM)) if (Number.isFinite(p[k])) o[k] = Math.min(b, Math.max(a, p[k]));
  for (const k of ['favGame', 'backgroundGame']) if (key(p[k])) o[k] = p[k];
  if (Array.isArray(p.showcases)) o.showcases = [...new Set(p.showcases.filter(x => SHOWS.includes(x)))];
  return o;
}

const DEFAULT_SHOWS = ['favorite', 'stats', 'badges', 'cards', 'recent'];
const worth = (i, foil) => [5, 5, 10, 10, 25, 100][i] * (foil ? 3 : 1);
// games: false leaves out everything that says what somebody owns or plays.
function build({ save, library, sum, name, owner, version, games }) {
  const src = obj(save.profile);
  const profile = cleanProfile(src);
  delete profile.name;
  if (!owner) {
    delete profile.creatorText;
    delete profile.creatorStyle;
  }
  const shows = (profile.showcases || DEFAULT_SHOWS).filter(x => games || !GAME_SHOWS.includes(x)),
    on = x => shows.includes(x);
  profile.showcases = shows;
  if (!on('note')) {
    delete profile.note;
    delete profile.noteTitle;
  }
  const out = {
    v: 1,
    app: version,
    name: str(src.name, 32) || str(name, 32) || 'Player',
    picture: !!src.avatarFile,
    profile,
    level: { level: sum.level, into: sum.into, need: sum.need, max: sum.max },
    badges: sum.badges
      .filter(b => b.tier && b.id !== 'creator' && !INFO[b.id].own && (games || !INFO[b.id].games))
      .map(({ id, tier, value, next, years, since }) => ({ id, tier, value, next, years, since })),
    totals: { cards: save.totals.cards, crafted: save.totals.crafted },
  };
  if (!games) {
    delete profile.favGame;
    delete profile.backgroundGame;
    return out;
  }
  const mine = library.filter(g => g.kind === 'game' && !save.meta[g.key]?.hidden),
    G = new Map(mine.map(g => [g.key, g])),
    use = new Set();
  const take = l => l.forEach(g => use.add(g.key));
  const most = [...mine].sort((a, b) => b.minutes - a.minutes);
  const fav = G.get(src.favGame) || most[0];
  delete profile.favGame;
  if (on('favorite') && fav) {
    profile.favGame = fav.key;
    use.add(fav.key);
  }
  if (G.has(src.backgroundGame) && !src.backgroundFile) use.add(src.backgroundGame);
  else delete profile.backgroundGame;
  if (on('recent'))
    take(
      mine
        .filter(g => g.last)
        .sort((a, b) => b.last - a.last)
        .slice(0, 5),
    );
  if (on('top')) take(most.filter(g => g.minutes).slice(0, 5));
  if (on('achievements'))
    take(
      mine
        .filter(g => g.ach?.got)
        .sort((a, b) => b.ach.got / b.ach.total - a.ach.got / a.ach.total)
        .slice(0, 5),
    );
  if (on('grid')) {
    const own = arr(src.favGrid, 6);
    out.grid = (own.length ? own : mine.filter(g => save.meta[g.key]?.fav).map(g => g.key)).filter(k => G.has(k)).slice(0, 6);
    out.grid.forEach(k => use.add(k));
  }
  const carded = new Set();
  if (on('cards')) {
    out.cards = [];
    for (const [from, foil] of [
      [save.foils, true],
      [save.cards, false],
    ])
      for (const [k, a] of Object.entries(from)) if (G.has(k)) a.forEach((n, i) => n && i !== 3 && out.cards.push({ k, i, n, foil }));
    out.cards = out.cards.sort((a, b) => worth(b.i, b.foil) - worth(a.i, a.foil) || G.get(b.k).minutes - G.get(a.k).minutes).slice(0, 5);
    out.cards.forEach(c => use.add(c.k) && carded.add(c.k));
  }
  if (on('crafted')) {
    // [game, level, 1 with a foil badge]
    out.crafted = [...new Set([...Object.keys(save.foilSets), ...Object.keys(save.badges)])]
      .filter(k => G.has(k) && (save.badges[k] || save.foilSets[k]))
      .map(k => [k, save.badges[k] || 0, save.foilSets[k] ? 1 : 0])
      .sort((a, b) => b[2] - a[2] || b[1] - a[1])
      .slice(0, 5);
    out.crafted.forEach(([k]) => use.add(k));
  }
  if (on('stats')) out.stats = { games: mine.length, minutes: mine.reduce((a, g) => a + g.minutes, 0) };
  out.games = [...use].map(k => {
    const g = G.get(k),
      art = {};
    for (const a of ART) {
      const u = (g.art[a] || []).find(image);
      if (u) art[a] = u;
    }
    // The pictures of its cards, and only where cards are shown.
    const shots = carded.has(k) ? (g.art.shots || []).filter(image) : [];
    if (shots.length) art.shots = shots;
    return {
      key: k,
      name: str(g.name, 120),
      minutes: g.minutes,
      last: g.last,
      ach: g.ach ? { got: g.ach.got, total: g.ach.total } : null,
      art,
    };
  });
  return out;
}

// Turns a profile from the online service into the same shapes the profile page already draws. banned: names nobody else may use.
function clean(raw, { creator = false, banned = () => false } = {}) {
  const c = obj(raw);
  if (c.v !== 1) return null;
  const profile = cleanProfile({ ...obj(c.profile), name: c.name });
  if (!profile.name || (!creator && banned(profile.name))) profile.name = 'Player';
  if (!creator) {
    delete profile.creatorText;
    delete profile.creatorStyle;
  }
  const games = arr(c.games, 60)
    .map(obj)
    .filter(g => key(g.key) && str(g.name, 120))
    .map(g => {
      const art = { icon: [] },
        got = obj(g.ach);
      for (const a of ART) art[a] = [image(obj(g.art)[a])].filter(Boolean);
      art.shots = arr(obj(g.art).shots, 5).filter(image);
      const total = int(got.total, 1e5);
      return {
        key: g.key,
        name: str(g.name, 120),
        store: g.key.split(':')[0],
        kind: 'game',
        minutes: int(g.minutes, 1e8),
        last: int(g.last, 1e10),
        ach: total ? { got: Math.min(total, int(got.got, 1e5)), total } : null,
        art,
      };
    });
  const known = new Set(games.map(g => g.key));
  for (const k of ['favGame', 'backgroundGame']) if (!known.has(profile[k])) delete profile[k];
  profile.favGrid = arr(c.grid, 6).filter(k => known.has(k));
  const cards = {},
    foils = {},
    badges = {},
    foilSets = {};
  for (const x of arr(c.cards, 6).map(obj)) {
    if (!known.has(x.k) || !Number.isInteger(x.i) || x.i < 0 || x.i > 5) continue;
    const to = x.foil ? foils : cards;
    (to[x.k] = to[x.k] || [0, 0, 0, 0, 0, 0])[x.i] = int(x.n, 1e6);
  }
  for (const x of arr(c.crafted, 6))
    if (Array.isArray(x) && known.has(x[0])) {
      badges[x[0]] = int(x[1], 5);
      if (x[2] === 1) foilSets[x[0]] = 1;
    }
  const lv = obj(c.level),
    level = int(lv.level, 9999);
  const seen = new Set(),
    list = [];
  for (const b of arr(c.badges, BADGES).map(obj)) {
    if (!Object.hasOwn(INFO, b.id) || b.id === 'creator' || INFO[b.id].own || seen.has(b.id)) continue;
    seen.add(b.id);
    if (b.id === 'service') {
      const since = arr(b.since, 3),
        years = int(b.years, 60);
      if (years && since.length === 3 && since.every(Number.isInteger) && since[0] > 2002) list.push(service(years, since));
      continue;
    }
    const x = badge(b.id, INFO[b.id].single ? int(b.tier, 1) : int(b.value, 1e9));
    if (x.tier) list.push(x);
  }
  if (creator) list.splice(seen.has('service') ? 1 : 0, 0, creatorBadge());
  const totals = obj(c.totals),
    stats = c.stats ? { games: int(obj(c.stats).games, 1e6), minutes: int(obj(c.stats).minutes, 1e9) } : null;
  profile.showcases = (profile.showcases || []).filter(x => (x !== 'stats' || stats) && (x !== 'favorite' || profile.favGame));
  return {
    picture: !!c.picture,
    creator,
    games,
    stats,
    state: {
      profile,
      cards,
      foils,
      badges,
      foilSets,
      totals: { cards: int(totals.cards, 1e9), crafted: int(totals.crafted, 1e9) },
      meta: {},
    },
    sum: { level, into: int(lv.into, 1e6), need: int(lv.need, 1e6), max: level === 9999, badges: list },
  };
}

// Nobody but the creator can call themselves "Creator", common look-alikes included.
const posing = n => /c[\W_]*r[\W_]*[e3][\W_]*[a4@][\W_]*t[\W_]*[o0][\W_]*r/i.test(String(n || '').normalize('NFKC'));

module.exports = { build, clean, cleanProfile, image, str, posing };
