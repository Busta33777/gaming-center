// Levels, booster packs, cards, badges. Pure logic: takes the save object, mutates it, returns results.
const crypto = require('crypto');

const MAX_LEVEL = 9999;
const CARDS_PER_PACK = 3;
const PACK_COST = 100; // gems
const MAX_BADGE = 5;
const CRAFT_XP = 250;
const FOIL_CHANCE = 0.04;
const LEVEL_GEMS = 25;
const SLOTS = [0, 0, 1, 1, 2, 3]; // rarity of each of a game's six cards
const RARITY = [
  { xp: 5, gems: 5, odds: 0.55 },
  { xp: 10, gems: 10, odds: 0.3 },
  { xp: 25, gems: 30, odds: 0.11 },
  { xp: 100, gems: 100, odds: 0.04 },
];

// Years of service come from the Steam account itself. Nothing in the save file or the interface can change them.
// Whole years since a join date, so it goes up on the same day as the Steam badge.
function serviceYears(joined, d = new Date()) {
  if (!joined) return 0;
  const [y, m, day] = joined;
  return d.getFullYear() - y - (d.getMonth() + 1 < m || (d.getMonth() + 1 === m && d.getDate() < day) ? 1 : 0);
}
const XP_PER_YEAR = 50;

// Steam's curve up to level 100, then a flat 1,000 XP per level so 9,999 can really be reached.
const cost = l => Math.min(1000, 100 * Math.ceil((l + 1) / 10));
const TOTAL = new Float64Array(MAX_LEVEL + 1);
for (let l = 1; l <= MAX_LEVEL; l++) TOTAL[l] = TOTAL[l - 1] + cost(l - 1);
function levelFor(xp) {
  let lo = 0,
    hi = MAX_LEVEL;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (TOTAL[m] <= xp) lo = m;
    else hi = m - 1;
  }
  const max = lo === MAX_LEVEL;
  return { level: lo, into: max ? 0 : xp - TOTAL[lo], need: max ? 0 : cost(lo), xp, max };
}

const earned = min => (min < 30 ? 0 : 1 + Math.floor((min - 30) / 60));
const nextPackIn = min => (min < 30 ? 30 - min : 60 - ((min - 30) % 60));
const available = (s, g) =>
  g.kind !== 'game' || g.guest ? 0 : Math.max(0, earned(g.minutes) + (s.bonus[g.key] || 0) - (s.opened[g.key] || 0));

const rnd = () => crypto.randomInt(0, 2 ** 32) / 2 ** 32;
function roll() {
  let r = rnd(),
    rarity = 0;
  while (rarity < 3 && r >= RARITY[rarity].odds) r -= RARITY[rarity++].odds;
  const slots = SLOTS.map((x, i) => (x === rarity ? i : -1)).filter(i => i >= 0);
  return { slot: slots[crypto.randomInt(slots.length)], rarity, foil: rnd() < FOIL_CHANCE };
}
const six = (o, k) => (o[k] = o[k] || [0, 0, 0, 0, 0, 0]);

function open(s, games, count) {
  const res = { packs: 0, xp: 0, cards: [], tally: [0, 0, 0, 0], foils: 0, fresh: 0, games: 0, best: [] };
  for (const g of games) {
    const n = Math.min(count, available(s, g));
    if (!n) continue;
    res.games++;
    const c = six(s.cards, g.key),
      f = six(s.foils, g.key);
    for (let i = 0; i < n * CARDS_PER_PACK; i++) {
      const d = roll();
      const bit = 1 << d.slot;
      const fresh = !((s.seen[g.key] || 0) & bit);
      const xp = RARITY[d.rarity].xp * (d.foil ? 3 : 1);
      (d.foil ? f : c)[d.slot]++;
      s.seen[g.key] = (s.seen[g.key] || 0) | bit;
      res.xp += xp;
      res.tally[d.rarity]++;
      if (d.foil) res.foils++;
      if (fresh) res.fresh++;
      const card = { key: g.key, ...d, fresh, xp };
      if (res.cards.length < 30) res.cards.push(card);
      if (d.rarity === 3 || d.foil) {
        res.best.push(card);
        if (res.best.length > 400) {
          res.best.sort((a, b) => b.xp - a.xp);
          res.best.length = 60;
        }
      }
    }
    s.opened[g.key] = (s.opened[g.key] || 0) + n;
    res.packs += n;
  }
  res.best.sort((a, b) => b.xp - a.xp);
  res.best.length = Math.min(res.best.length, 24);
  s.xp += res.xp;
  s.totals.packs += res.packs;
  s.totals.cards += res.packs * CARDS_PER_PACK;
  return res;
}

const canCraft = (s, k) => (s.badges[k] || 0) < MAX_BADGE && SLOTS.every((_, i) => (s.cards[k]?.[i] || 0) + (s.foils[k]?.[i] || 0) > 0);
function craft(s, keys) {
  let crafted = 0;
  const done = [];
  for (const k of keys) {
    let n = 0;
    while (canCraft(s, k)) {
      const c = six(s.cards, k),
        f = six(s.foils, k);
      SLOTS.forEach((_, i) => {
        if (c[i]) c[i]--;
        else f[i]--;
      });
      s.badges[k] = (s.badges[k] || 0) + 1;
      s.xp += CRAFT_XP;
      crafted++;
      n++;
    }
    if (n) done.push({ key: k, level: s.badges[k], n });
  }
  s.totals.crafted += crafted;
  return { crafted, xp: crafted * CRAFT_XP, done };
}

// Keeps every card that could still go into a badge, plus one of each for show.
function extras(s, k) {
  const keep = Math.max(1, MAX_BADGE - (s.badges[k] || 0));
  let gems = 0,
    cards = 0;
  const next = { c: [], f: [] };
  for (let i = 0; i < 6; i++) {
    const c = s.cards[k]?.[i] || 0,
      f = s.foils[k]?.[i] || 0,
      v = RARITY[SLOTS[i]].gems;
    const dc = Math.max(0, c - keep),
      df = Math.max(0, f - 1 - Math.max(0, keep - c));
    gems += dc * v + df * v * 5;
    cards += dc + df;
    next.c.push(c - dc);
    next.f.push(f - df);
  }
  return { gems, cards, next };
}
function recycle(s, keys) {
  let gems = 0,
    cards = 0;
  for (const k of keys) {
    const e = extras(s, k);
    if (!e.cards) continue;
    gems += e.gems;
    cards += e.cards;
    s.cards[k] = e.next.c;
    s.foils[k] = e.next.f;
  }
  s.gems += gems;
  return { gems, cards };
}
function buyPack(s, key, n = 1) {
  if (s.gems < PACK_COST * n) throw new Error('Not enough gems.');
  s.gems -= PACK_COST * n;
  s.bonus[key] = (s.bonus[key] || 0) + n;
  return { bought: n };
}
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
function daily(s, games) {
  if (s.daily === today()) throw new Error('Already claimed today. Come back tomorrow.');
  const pool = games.filter(g => g.kind === 'game');
  if (!pool.length) throw new Error('Add a game to your library first.');
  const g = pool[crypto.randomInt(pool.length)];
  s.daily = today();
  s.bonus[g.key] = (s.bonus[g.key] || 0) + 1;
  s.gems += 10;
  return { key: g.key };
}

const TIERS = {
  collector: [1, 10, 25, 50, 100, 250, 500, 1000, 2500],
  veteran: [10, 100, 250, 500, 1000, 2500, 5000, 10000, 25000],
  explorer: [5, 25, 50, 100, 200, 400, 800],
  perfection: [1, 3, 5, 10, 25, 50, 100],
  ripper: [1, 25, 100, 500, 1000, 5000, 10000],
  artisan: [1, 5, 25, 50, 100, 250, 500, 1000],
};
// Games from a Steam or Epic account that isn't the person's own don't count.
function totals(lib) {
  const g = lib.filter(x => x.kind === 'game' && !x.guest);
  return {
    collector: g.filter(x => x.store !== 'own').length, // anything can be added by hand
    veteran: Math.floor(g.reduce((a, x) => a + x.minutes, 0) / 60),
    explorer: g.filter(x => x.minutes >= 30).length,
    perfection: g.filter(x => x.ach && x.ach.got >= x.ach.total).length,
    crossover: +(g.some(x => x.store === 'epic') && g.some(x => x.store === 'steam')),
  };
}
// The most this person has ever had. It keeps their level the same on a PC that can't see their whole library.
function raise(s, lib) {
  for (const [k, v] of Object.entries(totals(lib))) if (v > (s.peak[k] || 0)) s.peak[k] = v;
}
function badges(s, lib, owner, joined) {
  const now = totals(lib),
    best = k => Math.max(now[k], s.peak?.[k] || 0);
  const tier = (id, name, value, unit) => {
    const t = TIERS[id];
    const n = t.filter(x => value >= x).length;
    return { id, name, value: Math.floor(value), unit, tier: n, max: t.length, next: t[n] || null, xp: n * 100 };
  };
  const out = [];
  const y = serviceYears(joined);
  if (y > 0) out.push({ id: 'service', name: 'Years of Service', years: y, tier: y, since: joined, xp: y * XP_PER_YEAR });
  if (owner) out.push({ id: 'creator', name: 'Creator of Gaming Center', tier: 1, xp: 500 });
  out.push(
    tier('collector', 'Collector', best('collector'), 'games owned'),
    tier('veteran', 'Time Served', best('veteran'), 'hours played'),
    tier('explorer', 'Explorer', best('explorer'), 'games played'),
    tier('perfection', 'Perfectionist', best('perfection'), 'games at 100%'),
    tier('ripper', 'Pack Ripper', s.totals.packs, 'packs opened'),
    tier('artisan', 'Artisan', s.totals.crafted, 'badges crafted'),
  );
  const both = best('crossover') > 0;
  out.push({ id: 'crossover', name: 'Crossover', tier: both ? 1 : 0, max: 1, xp: both ? 250 : 0 });
  return out;
}

function summary(s, lib, owner, joined) {
  const b = badges(s, lib, owner, joined);
  const lv = levelFor(s.xp + b.reduce((a, x) => a + x.xp, 0));
  const packs = {};
  let total = 0;
  const craftable = [];
  let ex = { gems: 0, cards: 0 };
  for (const g of lib) {
    const n = available(s, g);
    if (n) {
      packs[g.key] = n;
      total += n;
    }
  }
  for (const k of Object.keys(s.cards)) {
    if (canCraft(s, k)) craftable.push(k);
    const e = extras(s, k);
    ex.gems += e.gems;
    ex.cards += e.cards;
  }
  return {
    ...lv,
    maxLevel: MAX_LEVEL,
    badges: b,
    packs,
    totalPacks: total,
    craftable,
    extras: ex,
    gems: s.gems,
    dailyReady: s.daily !== today(),
    packCost: PACK_COST,
  };
}
// Pay out gems for levels gained since the last payout.
function payLevels(s, level) {
  const gained = Math.max(0, level - (s.paidLevel || 0));
  if (gained) {
    s.gems += gained * LEVEL_GEMS;
    s.paidLevel = level;
  }
  return { gained, gems: gained * LEVEL_GEMS };
}

const blank = () => ({
  v: 1,
  xp: 0,
  gems: 0,
  opened: {},
  bonus: {},
  cards: {},
  foils: {},
  seen: {},
  badges: {},
  totals: { packs: 0, cards: 0, crafted: 0 },
  daily: '',
  paidLevel: 0,
  profile: {},
  meta: {},
  collections: [],
  settings: {},
  peak: {}, // see raise()
  edited: 0, // the last profile change that came from a phone
  sync: {}, // see merge.js
  known: {}, // games from other services, see others.js
  played: {}, // the minutes counted for them
  worlds: {},
});

module.exports = {
  MAX_LEVEL,
  serviceYears,
  SLOTS,
  TOTAL,
  levelFor,
  earned,
  nextPackIn,
  available,
  open,
  craft,
  canCraft,
  extras,
  recycle,
  buyPack,
  daily,
  badges,
  raise,
  summary,
  payLevels,
  blank,
};
