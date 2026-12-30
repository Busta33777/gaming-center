// Every account badge: what it counts, how far each level is, and how rare it looks. Pure logic, also used by the online service.
//
// Most badges have ten levels, and a higher level looks rarer. Single badges have no levels: they are earned once and always look
// the same. The drawings are in ui/badge.js.
const RANK = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6]; // level to look: common, uncommon, rare, epic, legendary, mythic
const SINGLE_XP = [0, 100, 150, 250, 500, 750, 1500];
const LEVEL_XP = 100;

const HOURS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000];
const FEW = [1, 3, 5, 10, 15, 25, 40, 60, 80, 100];
const PULLS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500];
const GROUPS = ['library', 'time', 'genres', 'ach', 'cards', 'you', 'special'];
// These say something about what somebody owns or plays, so they stay private together with their games.
const GAMES = ['library', 'time', 'genres', 'ach'];
// These count things that are never shared, so visitors don't see them.
const OWN = ['friends', 'finisher', 'critic', 'journal', 'curator', 'favorites'];

// [id, group, name, what is counted, levels]. The first six are the oldest: they stay first, because versions before 1.11.0 only look
// at the beginning of a visitor's list. A level that was once reached must never need more than before.
const LEVELED = [
  ['collector', 'library', 'Collector', 'games owned', [1, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000]],
  ['veteran', 'time', 'Time Served', 'hours played', [10, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000]],
  ['explorer', 'library', 'Explorer', 'games played', [5, 10, 25, 50, 100, 150, 200, 400, 800, 1500]],
  ['perfection', 'ach', 'Perfectionist', 'games at 100%', [1, 3, 5, 10, 15, 25, 40, 50, 100, 200]],
  ['ripper', 'cards', 'Pack Ripper', 'packs opened', [1, 25, 100, 250, 500, 1000, 2500, 5000, 10000, 25000]],
  ['artisan', 'cards', 'Artisan', 'game badges crafted', [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500]],

  ['launcher', 'library', 'Launch Crew', 'game services with games', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
  ['ready', 'library', 'Ready to Play', 'games installed at once', [1, 5, 10, 15, 20, 30, 40, 60, 80, 100]],
  ['hoarder', 'library', 'Full Drive', 'GB installed at once', [25, 50, 100, 250, 500, 750, 1000, 2000, 3000, 5000]],
  ['timetravel', 'library', 'Time Traveler', 'release years played', [1, 3, 5, 8, 11, 14, 17, 20, 25, 30]],
  ['hopper', 'library', 'Genre Hopper', 'genres played', [2, 4, 6, 8, 10, 12, 15, 18, 22, 26]],

  ['specialist', 'time', 'Main Game', 'hours in one game', [10, 25, 50, 100, 250, 500, 1000, 2000, 3500, 5000]],
  ['regular', 'time', 'Regular', 'games with 10 hours', [1, 3, 5, 10, 15, 20, 30, 50, 75, 100]],
  ['devoted', 'time', 'Devoted', 'games with 100 hours', [1, 2, 3, 5, 8, 12, 16, 20, 30, 50]],
  ['steamtime', 'time', 'Full Steam', 'hours in Steam games', [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000]],
  ['epictime', 'time', 'Epic Journey', 'hours in Epic games', [5, 10, 50, 100, 250, 500, 1000, 2500, 5000, 10000]],
  ['blocks', 'time', 'Block by Block', 'hours in Minecraft', [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500]],
  ['beyond', 'time', 'New Worlds', 'hours on other services', [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500]],

  ['action', 'genres', 'Action Hero', 'hours in action games', HOURS],
  ['adventure', 'genres', 'Pathfinder', 'hours in adventure games', HOURS],
  ['strategy', 'genres', 'Mastermind', 'hours in strategy games', HOURS],
  ['rpg', 'genres', 'Potion Master', 'hours in RPGs', HOURS],
  ['simulation', 'genres', 'Dream Builder', 'hours in simulation games', HOURS],
  ['racing', 'genres', 'Speedster', 'hours in racing games', HOURS],
  ['sports', 'genres', 'MVP', 'hours in sports games', HOURS],
  ['indie', 'genres', 'Bright Idea', 'hours in indie games', HOURS],
  ['casual', 'genres', 'Easy Does It', 'hours in casual games', HOURS],
  ['mmo', 'genres', 'Realm Walker', 'hours in MMOs', HOURS],
  ['free', 'genres', 'Free Spirit', 'hours in free to play games', HOURS],
  ['early', 'genres', 'Early Adopter', 'hours in early access games', HOURS],

  ['trophies', 'ach', 'Achiever', 'achievements unlocked', [1, 25, 100, 250, 500, 1000, 2500, 5000, 10000, 20000]],
  ['rare', 'ach', 'Rare Hunter', 'achievements under 10% have', [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500]],
  ['halfway', 'ach', 'Halfway There', 'games at 50% or more', [1, 3, 5, 10, 20, 35, 50, 75, 100, 200]],

  ['dealer', 'cards', 'Card Shark', 'cards found', [3, 50, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000]],
  ['binder', 'cards', 'Full Binder', 'games with cards', [1, 5, 10, 25, 50, 100, 150, 250, 400, 600]],
  ['sets', 'cards', 'Set Builder', 'regular card sets found', [1, 3, 5, 10, 25, 50, 75, 100, 200, 300]],
  ['shiny', 'cards', 'Foil Finder', 'foil cards held at once', PULLS],
  ['epicpull', 'cards', 'Epic Pull', 'Epic cards held at once', PULLS],
  ['master', 'cards', 'Master Crafter', 'game badges at level 5', [1, 3, 5, 10, 20, 35, 50, 75, 100, 200]],
  ['treasury', 'cards', 'Treasury', 'gems held at once', [100, 500, 1000, 2500, 5000, 10000, 25000, 100000, 250000, 1000000]],

  ['climber', 'you', 'Climber', 'levels reached', [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000]],
  ['hunter', 'you', 'Badge Hunter', 'badges earned', [3, 6, 10, 15, 20, 27, 35, 43, 50, 57]],
  ['daily', 'you', 'Daily Visitor', 'daily packs claimed', [1, 3, 7, 14, 30, 60, 100, 180, 270, 365]],
  ['friends', 'you', 'Good Company', 'Steam friends', [1, 5, 10, 20, 35, 50, 75, 100, 150, 250]],
  ['finisher', 'you', 'Finisher', 'games marked Beaten', FEW],
  ['critic', 'you', 'Critic', 'games rated', FEW],
  ['journal', 'you', 'Journal', 'games with notes', FEW],
  ['curator', 'you', 'Curator', 'collections with games', [1, 2, 3, 4, 5, 6, 8, 10, 12, 15]],
  ['favorites', 'you', 'Big Heart', 'favorite games', FEW],
];
// [id, look, name, what to do, shown even without games]
const SINGLES = [
  ['crossover', 3, 'Crossover', 'Own a game on both Steam and Epic.'],
  ['grand', 4, 'Grand Slam', 'Have games from 5 different services.'],
  ['blockparty', 3, 'Block Party', 'Play both Minecraft Java and Bedrock.'],
  ['nightowl', 2, 'Night Owl', 'Finish a game between midnight and 5 AM.'],
  ['sunrise', 2, 'Sunrise Session', 'Finish a game between 5 and 8 AM.'],
  ['pile', 2, 'Someday', 'Own 100 games you have never played.'],
  ['oldschool', 3, 'Old School', 'Play a game that came out before 2005.'],
  ['allrounder', 4, 'All-Rounder', 'Play 10 hours in each of 10 genres.'],
  ['stone', 5, 'No Stone Unturned', 'Get 100% in a game with 100 achievements.'],
  ['showoff', 1, 'Show Off', 'Give your profile a tagline, a bio and a favorite game.', true],
  ['jackpot', 4, 'Jackpot', 'Pull a foil Epic card.', true],
  ['glitter', 5, 'All That Glitters', 'Hold all five foil cards of one game.', true],
  ['legend', 6, 'Living Legend', 'Get 10 other badges to Legendary or better.', true],
];
const INFO = {
  service: { name: 'Years of Service', group: 'special' },
  creator: { name: 'Creator of Rovex', group: 'special' },
};
for (const [id, group, name, unit, levels] of LEVELED)
  INFO[id] = { name, group, unit, levels, games: GAMES.includes(group), own: OWN.includes(id) };
for (const [id, rank, name, how, open] of SINGLES) INFO[id] = { name, group: 'special', rank, how, single: true, games: !open };

const serviceRank = y => [20, 15, 10, 6, 3, 1].reduce((r, from, i) => r || (y >= from ? 6 - i : 0), 0);
// Everything about one badge that isn't the same for everybody, plus what is needed to draw it.
function badge(id, value) {
  const { name, group, unit, levels, rank, how, single } = INFO[id];
  if (single) return { id, name, group, how, single, tier: value ? 1 : 0, max: 1, rank, xp: value ? SINGLE_XP[rank] : 0 };
  const v = Math.floor(value || 0),
    tier = levels.filter(x => v >= x).length;
  return {
    id,
    name,
    group,
    value: v,
    unit,
    tier,
    max: levels.length,
    levels,
    next: levels[tier] ?? null,
    rank: RANK[tier],
    xp: tier * LEVEL_XP,
  };
}
const service = (years, since) => ({ id: 'service', ...INFO.service, years, tier: years, rank: serviceRank(years), since });
const creator = () => ({ id: 'creator', ...INFO.creator, tier: 1, rank: 6 });

// ---- counting ----
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
const PLAYED = 30; // minutes
const FULL = [0, 1, 2, 4, 5]; // the five cards of a set, see SET in progress.js
const typed = g => !!g.typed;
// These can simply be added up, so what was typed in comes on top of the most there ever was.
const ADDS = ['collector', 'veteran', 'explorer', 'perfection', 'regular', 'devoted', 'beyond', 'trophies', 'halfway'];
// What can be seen in the library right now. Games from somebody else's Steam or Epic account don't count.
function fromLibrary(lib) {
  const g = lib.filter(x => x.kind === 'game' && !x.guest),
    played = g.filter(x => x.minutes >= PLAYED),
    hours = f => sum(g.filter(f), x => x.minutes) / 60,
    real = g.filter(x => x.store !== 'own'), // anything can be added by hand
    stores = new Set(real.map(x => x.store)),
    here = g.filter(x => x.installed),
    ach = g.filter(x => x.ach?.total),
    genres = {};
  for (const x of g) for (const n of x.genres || []) genres[n] = (genres[n] || 0) + x.minutes;
  const genre = (...l) => hours(x => x.genres?.some(n => l.includes(n)));
  const ended = (from, to) =>
    +g.some(x => x.last && x.minutes && new Date(x.last * 1000).getHours() >= from && new Date(x.last * 1000).getHours() < to);
  return {
    collector: real.length,
    veteran: hours(() => true),
    explorer: played.length,
    perfection: ach.filter(x => x.ach.got >= x.ach.total).length,
    launcher: stores.size,
    ready: here.length,
    hoarder: sum(here, x => x.size || 0) / 1e9,
    timetravel: new Set(played.filter(x => x.release).map(x => new Date(x.release * 1000).getUTCFullYear())).size,
    hopper: Object.values(genres).filter(m => m >= PLAYED).length,
    specialist: Math.max(0, ...g.map(x => x.minutes)) / 60,
    regular: g.filter(x => x.minutes >= 600).length,
    devoted: g.filter(x => x.minutes >= 6000).length,
    steamtime: hours(x => x.store === 'steam'),
    epictime: hours(x => x.store === 'epic'),
    blocks: hours(x => x.store === 'mc'),
    beyond: hours(x => !['steam', 'epic'].includes(x.store)),
    action: genre('Action', 'Action-Adventure'),
    adventure: genre('Adventure', 'Action-Adventure'),
    strategy: genre('Strategy', 'Turn-Based Strategy', 'RTS'),
    rpg: genre('RPG'),
    simulation: genre('Simulation', 'City Builder'),
    racing: genre('Racing'),
    sports: genre('Sports'),
    indie: genre('Indie'),
    casual: genre('Casual'),
    mmo: genre('MMO'),
    free: genre('Free to Play'),
    early: genre('Early Access'),
    trophies: sum(ach, x => x.ach.got),
    halfway: ach.filter(x => x.ach.got * 2 >= x.ach.total).length,
    crossover: +(stores.has('steam') && stores.has('epic')),
    grand: +(stores.size >= 5),
    blockparty: +['mc:java', 'mc:bedrock'].every(k => g.some(x => x.key === k && x.minutes)),
    nightowl: ended(0, 5),
    sunrise: ended(5, 8),
    pile: +(real.filter(x => !x.minutes && !(x.away && x.last)).length >= 100),
    oldschool: +played.some(x => x.release && x.release < Date.UTC(2005, 0, 1) / 1000),
    allrounder: +(Object.values(genres).filter(m => m >= 600).length >= 10),
    stone: +ach.some(x => x.ach.total >= 100 && x.ach.got >= x.ach.total),
  };
}
function fromSave(s) {
  const foils = Object.values(s.foils),
    meta = Object.values(s.meta),
    p = s.profile;
  return {
    ripper: s.totals.packs,
    artisan: s.totals.crafted,
    dealer: s.totals.cards,
    daily: s.totals.daily || 0,
    binder: Object.values(s.seen).filter(Boolean).length,
    sets: Object.values(s.seen).filter(x => FULL.every(i => x & (1 << i))).length,
    shiny: sum(foils, l => sum(l, n => n)),
    epicpull: sum([...Object.values(s.cards), ...foils], l => l[5] || 0),
    master: Object.values(s.badges).filter(n => n >= 5).length,
    treasury: s.gems,
    finisher: meta.filter(m => m.status === 'beaten').length,
    critic: meta.filter(m => m.rating).length,
    journal: meta.filter(m => m.notes?.trim()).length,
    curator: s.collections.filter(c => c.games.length).length,
    favorites: meta.filter(m => m.fav).length,
    showoff: +!!(p.tagline && p.bio && p.favGame),
    jackpot: +foils.some(l => l[5]),
    glitter: +foils.some(l => FULL.every(i => l[i])),
  };
}
// Remembers the most this person has ever had (s.peak). Without it a badge could be lost by crafting cards or removing a game, and the
// level would be lower on a PC that can't see their whole library. more: { friends, rare }, which only the PC app knows.
// Some console games are typed in by hand. They are left out here: a typing mistake must not count forever.
function raise(s, lib, more = {}) {
  for (const [k, v] of Object.entries({ ...fromLibrary(lib.filter(g => !typed(g))), ...fromSave(s), ...more }))
    if (v > (s.peak[k] || 0)) s.peak[k] = Math.floor(v);
}
// levelFor: from XP to level, for the badge that counts levels.
function all(s, lib, { owner, years, since, yearXp, levelFor }) {
  const now = { ...fromLibrary(lib), ...fromSave(s) },
    extra = fromLibrary(lib.filter(typed)),
    most = id => Math.max(now[id] || 0, (s.peak?.[id] || 0) + (ADDS.includes(id) ? extra[id] : 0)),
    out = [];
  if (years > 0) out.push({ ...service(years, since), xp: years * yearXp });
  if (owner) out.push({ ...creator(), xp: 500 });
  for (const id of [...LEVELED, ...SINGLES].map(x => x[0]))
    if (!['climber', 'hunter', 'legend'].includes(id)) out.push(badge(id, most(id)));
  // These count the others.
  const earned = out.filter(b => b.tier).length,
    great = out.filter(b => b.tier && b.rank >= 5).length;
  out.push(badge('hunter', earned), badge('legend', great >= 10));
  const xp = s.xp + sum(out, b => b.xp);
  let c = badge('climber', levelFor(xp));
  // Its own XP can lead to the next level.
  for (let i = 0; i < 10; i++) {
    const n = badge('climber', levelFor(xp + c.xp));
    if (n.value === c.value) break;
    c = n;
  }
  out.push(c);
  return out;
}

module.exports = { INFO, GROUPS, LEVELED, SINGLES, badge, service, creator, typed, raise, all };
