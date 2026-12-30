// Levels, booster packs, cards, badges. Pure logic: takes the save object, mutates it, returns results.
const crypto = require('crypto');
const B = require('./badges');

const MAX_LEVEL = 9999;
const CARDS_PER_PACK = 3;
const PACK_COST = 100; // gems
const MAX_BADGE = 5;
const CRAFT_XP = 250;
const FOIL_CHANCE = 0.02;
const FOIL_XP = 1000; // for a complete foil set, once per game
const LEVEL_GEMS = 25;
// Rarity of each of a game's cards. There were six until 1.19.0. Number 3 isn't given out any more, but the numbers of the others are in
// everybody's saved progress, so they stay the same.
const SLOTS = [0, 0, 1, 1, 2, 3];
const SET = [0, 1, 2, 4, 5];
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
// Hours somebody typed in themselves don't pay out packs. Bought packs and daily drops work for those games too.
const available = (s, g) =>
  g.kind !== 'game' || g.guest ? 0 : Math.max(0, (B.typed(g) ? 0 : earned(g.minutes)) + (s.bonus[g.key] || 0) - (s.opened[g.key] || 0));

const rnd = () => crypto.randomInt(0, 2 ** 32) / 2 ** 32;
// foils: the foils of this game somebody already has. A foil is always one they are missing, until they have all five.
function roll(foils) {
  if (rnd() < FOIL_CHANCE) {
    const missing = SET.filter(i => !foils[i]),
      pool = missing.length ? missing : SET,
      slot = pool[crypto.randomInt(pool.length)];
    return { slot, rarity: SLOTS[slot], foil: true };
  }
  let r = rnd(),
    rarity = 0;
  while (rarity < 3 && r >= RARITY[rarity].odds) r -= RARITY[rarity++].odds;
  const slots = SET.filter(i => SLOTS[i] === rarity);
  return { slot: slots[crypto.randomInt(slots.length)], rarity, foil: false };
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
      const d = roll(f);
      // The two sets are separate: finding a foil doesn't count as finding the regular card.
      const seen = s.seen[g.key] || 0,
        bit = 1 << d.slot;
      const fresh = d.foil ? !f[d.slot] : !(seen & bit);
      const xp = RARITY[d.rarity].xp * (d.foil ? 3 : 1);
      (d.foil ? f : c)[d.slot]++;
      s.seen[g.key] = d.foil ? seen : seen | bit;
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

const canCraft = (s, k) => (s.badges[k] || 0) < MAX_BADGE && SET.every(i => s.cards[k]?.[i] > 0);
// The foil badge is for having all five foils. They aren't used up.
const canFoil = (s, k) => !s.foilSets[k] && SET.every(i => s.foils[k]?.[i] > 0);
function craft(s, keys) {
  let crafted = 0,
    xp = 0;
  const done = [];
  for (const k of keys) {
    let n = 0;
    while (canCraft(s, k)) {
      const c = six(s.cards, k);
      for (const i of SET) c[i]--;
      s.badges[k] = (s.badges[k] || 0) + 1;
      xp += CRAFT_XP;
      n++;
    }
    const foil = canFoil(s, k);
    if (foil) {
      s.foilSets[k] = 1;
      xp += FOIL_XP;
    }
    crafted += n + foil;
    if (n || foil) done.push({ key: k, level: s.badges[k] || 0, n, foil });
  }
  s.xp += xp;
  s.totals.crafted += crafted;
  return { crafted, xp, done };
}

// Keeps every card that could still go into a badge, plus one of each for show. The old sixth card has no use any more.
function extras(s, k) {
  const keep = Math.max(1, MAX_BADGE - (s.badges[k] || 0));
  let gems = 0,
    cards = 0;
  const next = { c: [], f: [] };
  for (let i = 0; i < 6; i++) {
    const c = s.cards[k]?.[i] || 0,
      f = s.foils[k]?.[i] || 0,
      v = RARITY[SLOTS[i]].gems;
    const used = SET.includes(i),
      dc = Math.max(0, c - (used ? keep : 0)),
      df = Math.max(0, f - (used ? 1 : 0));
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
  s.totals.daily = (s.totals.daily || 0) + 1;
  return { key: g.key };
}

// lib and more: see badges.js.
const raise = B.raise;
const badges = (s, lib, owner, joined) =>
  B.all(s, lib, { owner, years: serviceYears(joined), since: joined, yearXp: XP_PER_YEAR, levelFor: xp => levelFor(xp).level });

function summary(s, lib, owner, joined) {
  const b = badges(s, lib, owner, joined);
  const lv = levelFor(s.xp + b.reduce((a, x) => a + x.xp, 0));
  const packs = {};
  let total = 0;
  const craftable = [],
    foilReady = [];
  let ex = { gems: 0, cards: 0 };
  for (const g of lib) {
    const n = available(s, g);
    if (n) {
      packs[g.key] = n;
      total += n;
    }
  }
  for (const k of Object.keys(s.cards)) {
    if (canFoil(s, k)) foilReady.push(k);
    if (canCraft(s, k) || canFoil(s, k)) craftable.push(k);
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
    craftable, // foilReady: the ones among them with a complete foil set
    foilReady,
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
  foilSets: {}, // the games with a foil badge
  totals: { packs: 0, cards: 0, crafted: 0, daily: 0 },
  daily: '',
  paidLevel: 0,
  profile: {},
  meta: {},
  collections: [],
  settings: {},
  peak: {}, // see raise() in badges.js
  edited: 0, // the last profile change that came from a phone
  sync: {}, // see merge.js
  known: {}, // games from other services, see others.js
  played: {}, // the minutes counted for them
  worlds: {},
  xbox: {}, // the linked Xbox account, its games, and PlayStation games added by hand, see consoles.js
  titles: {},
  typed: {},
});

module.exports = {
  MAX_LEVEL,
  serviceYears,
  SLOTS,
  SET,
  TOTAL,
  levelFor,
  earned,
  nextPackIn,
  available,
  open,
  craft,
  canCraft,
  canFoil,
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
