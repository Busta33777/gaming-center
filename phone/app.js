// Rovex on a phone. Shows the private copy that the PC app sends (see main/phone.js) and asks for friends live.
// Folded there is one page at a time; opened up, a list sits on the left of the fold and whatever was picked on the right.
import * as art from './art.js';
import {
  esc,
  by,
  n0,
  hrs,
  started,
  playtime,
  prize,
  boxed,
  lastPlayed,
  size,
  plural,
  ago,
  ic,
  DEF,
  colors,
  sceneOf,
  pic,
  hue,
  levelMark,
  badgeMark,
  badgeNote,
  badgeRow,
  badgeSteps,
  rankName,
  setBadge,
  BADGE_GROUPS,
  avatarOf,
  styledName,
  bigPic,
  friendPic,
  friendPicBig,
  bar,
  cardOf,
  setLight,
  isLight,
  lookClass,
  faceSize,
  STORES,
  storeOf,
  storesIn,
} from './look.js';
import { inspect, closeInspect, opens } from './inspect.js';
import { intros, introOf } from './intros.js';
import { TABS as PARTS, editBody, picked, looked, lookAny, moved, shown } from './edit.js';

const $ = (s, r = document) => r.querySelector(s);
const STATUS = { playing: 'Playing', backlog: 'Backlog', beaten: 'Beaten', shelved: 'Shelved' };
const NOW = { game: 'In a game', 'in-game': 'In a game', online: 'Online', away: 'Away', offline: 'Offline' };
const TABS = [
  ['home', 'Home', 'home'],
  ['games', 'Games', 'lib'],
  ['friends', 'Friends', 'user'],
  ['awards', 'Awards', 'cup'],
  ['me', 'Profile', 'star'],
];
const wide = matchMedia('(min-width: 700px)');

// ---- light and dark ----
// The iPhone app (App.swift) tells the phone too, so the clock at the top stays readable. The first version of that app can't, and
// always says the phone is dark.
const native = window.webkit?.messageHandlers,
  first_app = !!native?.tap && !native.look;
const day = matchMedia('(prefers-color-scheme: light)');
const mode = () => (first_app ? 'dark' : localStorage.getItem('gc-mode') || 'auto');
function shade() {
  const m = mode();
  setLight(m === 'auto' ? day.matches : m === 'light');
  document.documentElement.classList.toggle('web', !native?.tap);
  native?.look?.postMessage(m);
  if (D) paint();
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
}

let D = null, // what the PC sent
  at = 0,
  G = {},
  A = null, // every achievement, loaded when first needed
  F = { list: [], at: 0, me: null, live: false, error: '' },
  HERE = {}, // friends who have a Rovex profile
  offline = false,
  E = { fields: {}, photos: {}, next: {}, nextPhotos: {}, at: 0, saved: 0, error: '' }; // profile changes the PC doesn't have yet
const VS = {}; // visited profiles

// ---- talking to the service ----
const DATA = 'gc-data';
class Out extends Error {}
async function ask(where, o) {
  let r;
  try {
    r = await fetch('/phone/' + where, { credentials: 'same-origin', signal: AbortSignal.timeout(20000), ...o });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  if (r.ok) return r;
  const e = (await r.json().catch(() => ({}))).error || 'Something went wrong. Try again.';
  throw Object.assign(r.status === 401 ? new Out(e) : new Error(e), { status: r.status });
}
const post = (where, body) => ask(where, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const unpack = r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
// The last copy stays on the phone, so the app opens right away and still works without internet.
async function load(part, have) {
  const store = await caches.open(DATA),
    k = '/phone/data?part=' + part;
  const old = have ? null : await store.match(k);
  if (old) return { at: +old.headers.get('x-at'), data: await unpack(old), saved: true };
  const r = await ask(`data?part=${part}&since=${have || 0}`);
  if (r.status === 204) return null;
  await store.put(k, r.clone());
  return { at: +r.headers.get('x-at'), data: await unpack(r) };
}
async function forget() {
  await caches.delete(DATA);
  localStorage.removeItem('gc-edit');
  localStorage.removeItem('gc-who');
  E = { ...BLANK };
  D = A = null;
  at = 0;
  F = { list: [], at: 0, me: null, live: false, error: '' };
  HERE = {};
  for (const k of Object.keys(VS)) delete VS[k];
}

function take(x) {
  D = x.data;
  at = x.at;
  localStorage.setItem('gc-who', D.who || '');
  G = Object.fromEntries(D.games.map(g => [g.key, { ...g, art: { cap: [], hero: [], logo: [], head: [], icon: [], ...g.art } }]));
  if (!F.live && D.friends) F = { ...F, list: D.friends.list.map(f => ({ ...f, state: 'offline', game: '' })), at: D.friends.at };
  if (E.at && D.edited >= E.at)
    keepEdit({ fields: E.next, photos: E.nextPhotos, next: E.next, nextPhotos: E.nextPhotos, at: 0, saved: Date.now() });
  shade();
}
function paint() {
  const st = document.documentElement.style;
  const p = profile();
  for (const [k, v] of Object.entries(colors(p.everywhere ? p : DEF))) st.setProperty(k, v);
}
let busy = false;
async function refresh(by_hand) {
  if (busy) return;
  busy = true;
  document.body.classList.add('busy');
  try {
    const x = await load('main', at || 1),
      again = !!A?.error; // the achievement lists weren't there yet the last time
    if (x) take(x);
    if (x || again) A = null;
    offline = false;
    sendEdit();
    if (x || again) draw(true);
    await getFriends();
    if (by_hand) say(x ? 'Updated' : 'Everything is up to date');
  } catch (e) {
    if (e instanceof Out) {
      await forget();
      return welcome('This phone isn’t connected any more. Get a new code from Rovex on your PC.');
    }
    offline = !e.status;
    if (by_hand || !D) say(e.message);
    draw(true);
  } finally {
    busy = false;
    document.body.classList.remove('busy');
  }
}
async function getFriends() {
  try {
    const l = await (await ask('friends')).json();
    F = { list: l.list, at: l.at, me: l.me, live: true, error: '' };
  } catch (e) {
    if (e instanceof Out) throw e;
    F = { ...F, me: null, live: false, error: e.message, list: F.list.map(f => ({ ...f, state: 'offline', game: '' })) };
  }
  draw(true);
  if (!F.list.length) return;
  const r = await post('here', { ids: F.list.map(f => f.id) })
    .then(x => x.json())
    .catch(() => null);
  if (r) {
    HERE = Object.fromEntries(r.people.map(p => [p.id, p]));
    if (['friends', 'home'].includes(route().tab)) draw(true);
  }
}
let achJob = null;
const getAch = () =>
  (achJob =
    achJob ||
    (async () => {
      let x = await load('ach');
      if (x.saved) x = (await load('ach', x.at).catch(() => null)) || x;
      A = x.data.games;
    })()
      .catch(e => {
        A = { error: e.message };
      })
      .finally(() => {
        achJob = null;
        draw(true);
      }));

// ---- where we are ----
// The address holds the page, so the phone's own swipe back works: #games/game~steam:730
function route() {
  const [tab, rest = ''] = location.hash.slice(1).split('/');
  const [kind, id] = rest.split('~').map(decodeURIComponent);
  return { tab: TABS.some(t => t[0] === tab) ? tab : 'home', kind: kind || '', id: id || '' };
}
const to = (tab, kind, id) => `#${tab}${kind ? `/${kind}${id ? '~' + encodeURIComponent(id) : ''}` : ''}`;
const link = (kind, id) => `href="${esc(to(route().tab, kind, id))}"`;

// ---- small pieces ----
const profile = () => ({ ...DEF, name: 'Player', ...D.profile, ...E.fields });
const picture = (k, sent) => E.photos[k] || (E.fields[k] === null ? null : sent);
const games = () => Object.values(G).filter(g => g.kind === 'game');
const recent = () =>
  games()
    .filter(g => g.last)
    .sort((a, b) => b.last - a.last);
const most = () =>
  games()
    .filter(g => g.minutes)
    .sort((a, b) => b.minutes - a.minutes);
const cap = g => `<div class="cap" style="--h:${hue(g.name)}"><b>${esc(g.name)}</b>${pic([...g.art.cap, ...g.art.head])}</div>`;
const thumb = g => `<span class="lc">${pic([...g.art.head, ...g.art.cap])}</span>`;
const store = g => storeOf(g)[1];
const dot = s => `<i class="sd s-${s === 'in-game' ? 'game' : s}" aria-hidden="true"></i>`;
const pct = a => Math.floor((a.got / a.total) * 100);
const face = f =>
  `<span class="fp-av s-${f.state}" style="--h:${hue(f.name)}"><span>${esc([...f.name][0] || '?').toUpperCase()}${friendPic(f)}</span>${dot(f.state)}</span>`;
const box = (title, body, c = '') => `<section class="mbox ${c}">${title ? `<h2>${title}</h2>` : ''}${body}</section>`;
const line = (g, note, h = link('game', g.key)) =>
  `<a class="mline" ${h}>${thumb(g)}<span class="gr"><b>${esc(g.name)}</b><small>${note}</small></span></a>`;
const seg = (name, now, l) =>
  `<div class="seg mseg" role="group">${l.map(([v, t]) => `<button data-set="${name}" data-v="${v}" aria-pressed="${now === v}">${t}</button>`).join('')}</div>`;
const time = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const when = t => (new Date(t).toDateString() === new Date().toDateString() ? time(t) : `${ago(t / 1000).toLowerCase()}`);
const myFace = s => avatarOf(profile(), mine().face ? `<img src="${esc(mine().face)}" alt="">` : art.avatarSvg(profile().avatar), s);
const synced = () => `<p class="msync">${offline ? 'No connection. ' : ''}Last change from your PC: ${when(at)}</p>`;

// ---- lists: the left side of the fold ----
const U = { q: '', store: 'all', sort: 'last', view: 'grid', only: '', fq: '', aw: 'close', at: 'all' };
const SORTS = { last: 'Recently played', minutes: 'Most played', name: 'Name', ach: 'Achievements', rating: 'Your rating' };
function found() {
  const q = U.q.trim().toLowerCase(),
    c = U.only.startsWith('c:') ? D.collections[+U.only.slice(2)]?.games : null;
  return games()
    .filter(
      g =>
        (U.store === 'all' || g.store === U.store) &&
        (!q || g.name.toLowerCase().includes(q)) &&
        (!U.only ||
          (c
            ? c.includes(g.key)
            : U.only === 'installed'
              ? g.installed
              : U.only === 'fav'
                ? g.fav
                : U.only === 'new'
                  ? !started(g)
                  : g.status === U.only)),
    )
    .sort(
      {
        last: (a, b) => b.last - a.last || b.minutes - a.minutes,
        minutes: (a, b) => b.minutes - a.minutes,
        name: (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base', numeric: true }),
        ach: (a, b) => (b.ach ? b.ach.got / b.ach.total : -1) - (a.ach ? a.ach.got / a.ach.total : -1) || b.minutes - a.minutes,
        rating: (a, b) => (b.rating || 0) - (a.rating || 0) || b.minutes - a.minutes,
      }[U.sort],
    );
}
function gamesList() {
  const l = found();
  if (!l.length) return '<p class="mnone">No games match that.</p>';
  if (U.view === 'grid')
    return `<div class="mgrid">${l.map(g => `<a ${link('game', g.key)} data-k="${esc(g.key)}" aria-label="${esc(g.name)}, ${playtime(g)}">${cap(g)}${g.installed ? `<i class="mon" title="Installed">${ic('check')}</i>` : ''}<small>${playtime(g)}</small></a>`).join('')}</div>`;
  return `<div class="mlist">${l.map(g => line(g, `${store(g)} · ${playtime(g)}${g.ach ? ` · ${pct(g.ach)}%` : ''}`)).join('')}</div>`;
}
const friendRow = f =>
  `<a class="mline" ${link('friend', f.id)}>${face(f)}<span class="gr"><b>${esc(f.name)}</b><small class="s-${f.state}">${f.state === 'game' ? `Playing ${esc(f.game || 'a game')}` : F.live ? NOW[f.state] : 'Status unknown'}</small></span>${HERE[f.id] ? `<em class="mgc">${art.logo(14, 'h' + f.id)}${n0(HERE[f.id].level)}</em>` : ''}</a>`;
function friendsList() {
  const q = U.fq.trim().toLowerCase(),
    l = F.list
      .filter(f => !q || f.name.toLowerCase().includes(q) || f.game.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  if (!l.length)
    return `<p class="mnone">${q ? 'No friends match that.' : F.at ? 'No friends on this Steam account yet.' : 'Getting your friends from Steam'}</p>`;
  if (!F.live) return `<div class="mlist">${l.map(friendRow).join('')}</div>`;
  return [
    ['game', 'Playing now'],
    ['online', 'Online'],
    ['offline', 'Offline'],
  ]
    .map(([s, t]) => {
      const x = l.filter(f => f.state === s);
      return x.length ? `<h3>${t} <em>${x.length}</em></h3><div class="mlist">${x.map(friendRow).join('')}</div>` : '';
    })
    .join('');
}
const achGames = () => games().filter(g => g.ach?.total);
function awardsList() {
  const l = achGames();
  const pick = {
    close: l.filter(g => g.ach.got && g.ach.got < g.ach.total).sort((a, b) => b.ach.got / b.ach.total - a.ach.got / a.ach.total),
    last: l.filter(g => g.last).sort((a, b) => b.last - a.last),
    done: l.filter(g => g.ach.got === g.ach.total).sort((a, b) => b.ach.total - a.ach.total),
  }[U.aw];
  return pick.length
    ? `<div class="mlist">${pick
        .slice(0, 150)
        .map(
          g =>
            `<a class="mline" ${link('game', g.key)}>${thumb(g)}<span class="gr"><b>${esc(g.name)}</b>${bar(g.ach.got, g.ach.total)}</span><small>${n0(g.ach.got)} / ${n0(g.ach.total)}</small></a>`,
        )
        .join('')}</div>`
    : `<p class="mnone">${U.aw === 'done' ? 'No game is at 100% yet.' : 'Nothing here yet.'}</p>`;
}
const unlock = a =>
  `<a class="mline" ${link('game', a.k)}><span class="ai ${a.pct !== null && a.pct < 10 ? 'rare' : ''}">${ic('cup')}${pic([a.icon])}</span><span class="gr"><b>${esc(a.name)}</b><small>${esc(G[a.k]?.name || '')}</small></span><small>${ago(a.at)}</small></a>`;
const lists = {
  home() {
    const r = recent(),
      p = profile(),
      playing = F.list.filter(f => f.state === 'game'),
      on = F.list.filter(f => f.state === 'online'),
      g = r[0];
    const state = F.live && F.me ? `<small class="mst">${dot(F.me)}${NOW[F.me]}</small>` : '';
    return `<header class="mhi"><a href="#me" aria-label="Your profile">${myFace(54)}</a><div class="gr"><h1>${esc(p.name)}</h1>${state || `<small>Level ${n0(D.sum.level)}</small>`}</div>${reload()}<a href="#me" aria-label="Level ${D.sum.level}">${levelMark(D.sum.level, 48)}</a></header>
      ${g ? `<a class="mhero" ${link('game', g.key)}>${pic([...g.art.hero, ...g.art.head])}<span><small>Last played ${ago(g.last).toLowerCase()}</small><b>${esc(g.name)}</b><small>${playtime(g)}</small></span></a>` : ''}
      ${
        playing.length + on.length
          ? box(
              `Friends online <em>${playing.length + on.length}</em>`,
              `<div class="mlist">${[...playing, ...on].slice(0, 4).map(friendRow).join('')}</div>${playing.length + on.length > 4 ? '<a class="mmore" href="#friends">See everyone</a>' : ''}`,
            )
          : F.live
            ? box('Friends', '<p class="mut">Nobody is online right now.</p>')
            : ''
      }
      ${
        r.length > 1
          ? `<section class="mrow"><h2>Recently played</h2><div>${r
              .slice(1, 13)
              .map(x => `<a ${link('game', x.key)} aria-label="${esc(x.name)}">${cap(x)}<small>${ago(x.last)}</small></a>`)
              .join('')}</div></section>`
          : ''
      }
      ${D.latest.length ? box('Latest achievements', `<div class="mlist">${D.latest.slice(0, 5).map(unlock).join('')}</div>`) : ''}
      ${D.sum.totalPacks ? box('', `<p class="mpk">${ic('pack')}<span><b>${plural(D.sum.totalPacks, 'booster pack')} ready</b><small>Open them in Rovex on your PC</small></span></p>`) : ''}${synced()}`;
  },
  games() {
    const has = v => games().some(g => g.status === v);
    const opts = [
      ['', 'All games'],
      ['installed', 'Installed'],
      ['fav', 'Favorites'],
      ['new', 'Never played'],
      ...Object.entries(STATUS).filter(([v]) => has(v)),
      ...D.collections.map((c, i) => ['c:' + i, c.name]),
    ];
    const from = storesIn(games());
    if (U.store !== 'all' && !from.some(([s]) => s === U.store)) U.store = 'all';
    return `<header class="mtop"><h1>Games</h1><span class="gr"></span>${reload()}<button class="btn ico" data-set="view" data-v="${U.view === 'grid' ? 'list' : 'grid'}" aria-label="Show as ${U.view === 'grid' ? 'a list' : 'covers'}">${ic(U.view === 'grid' ? 'list' : 'lib')}</button></header>
      <label class="mfind">${ic('search')}<input type="search" id="gq" placeholder="Search ${n0(games().length)} games" value="${esc(U.q)}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Search your games"></label>
      ${from.length < 3 ? seg('store', U.store, [['all', 'All'], ...from.map(([s, c]) => [s, `${STORES[s][0]} ${n0(c)}`])]) : ''}
      <div class="mpick">${from.length < 3 ? '' : `<label><span class="vh">Service</span><select data-sel="store"><option value="all">All services</option>${from.map(([s, c]) => `<option value="${s}" ${U.store === s ? 'selected' : ''}>${STORES[s][0]} (${n0(c)})</option>`).join('')}</select></label>`}<label><span class="vh">Show</span><select data-sel="only">${opts.map(([v, t]) => `<option value="${esc(v)}" ${U.only === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label><label><span class="vh">Sort by</span><select data-sel="sort">${Object.entries(
        SORTS,
      )
        .map(([v, t]) => `<option value="${v}" ${U.sort === v ? 'selected' : ''}>${t}</option>`)
        .join('')}</select></label></div><div id="glist">${gamesList()}</div>`;
  },
  friends: () =>
    `<header class="mtop"><h1>Friends</h1><span class="gr"></span>${reload()}</header>${F.error ? `<p class="mnote">${esc(F.error)} Who’s online can’t be shown right now.</p>` : ''}
      <label class="mfind">${ic('search')}<input type="search" id="fq" placeholder="Search friends" value="${esc(U.fq)}" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Search your friends"></label><div id="flist">${friendsList()}</div>${F.live ? `<p class="msync">From Steam at ${time(F.at)}</p>` : ''}`,
  awards() {
    const l = achGames(),
      got = l.reduce((a, g) => a + g.ach.got, 0),
      all = l.reduce((a, g) => a + g.ach.total, 0),
      done = l.filter(g => g.ach.got === g.ach.total).length;
    if (!all) return `<header class="mtop"><h1>Awards</h1></header><p class="mnone">No achievements yet.</p>`;
    return `<header class="mtop"><h1>Awards</h1><span class="gr"></span>${reload()}</header><div class="mnums"><div><b>${n0(got)}</b><small>unlocked</small></div><div><b>${n0(all - got)}</b><small>still locked</small></div><div><b>${n0(done)}</b><small>${done === 1 ? 'game' : 'games'} at 100%</small></div></div>
      ${D.latest.length ? box('Latest', `<div class="mlist">${D.latest.slice(0, 4).map(unlock).join('')}</div>`) : ''}
      ${seg('aw', U.aw, [
        ['close', 'Closest to 100%'],
        ['last', 'Last played'],
        ['done', 'Finished'],
      ])}<div id="alist">${awardsList()}</div><p class="msync">From Steam and your console games.</p>`;
  },
  me() {
    const row = (k, i, t, d) => `<a class="mline mgo" ${link(k)}>${ic(i)}<span class="gr"><b>${t}</b><small>${d}</small></span></a>`;
    const links = `<a class="btn pri big mout" ${link('edit')}>${ic('brush')}Edit profile</a><div class="mbox mlist">${row('stats', 'chart', 'Playtime stats', `${n0(most().reduce((a, g) => a + g.minutes, 0) / 60)} hours in all`)}${row('cards', 'cards', 'Cards', `${n0(D.totals.cards)} found, ${plural(D.totals.crafted, 'badge')} crafted`)}${row('badges', 'cup', 'Badges', plural(D.sum.badges.filter(b => b.tier).length, 'badge'))}${row('settings', 'gear', 'This phone', 'Light or dark, connection and privacy')}</div>`;
    return person({ ...mine(), links }) + synced();
  },
};
const badgeItem = b => {
  const line = `${badgeMark(b, 66)}<span class="gr"><b>${esc(b.name)}</b><em>${b.tier ? rankName(b) + (b.levels ? `, level ${b.tier}` : '') : 'Locked'}</em><small>${esc(badgeNote(b))}</small>${b.next ? bar(b.value, b.next) : ''}</span>`,
    c = `mline mbd rk${b.tier ? b.rank : 0}`;
  return b.levels
    ? `<details class="mbdd"><summary class="${c}">${line}</summary>${badgeSteps(b, 54)}</details>`
    : `<div class="${c}">${line}</div>`;
};
// A PC with an older version sends them without groups.
const badgeLists = () =>
  [...BADGE_GROUPS, [undefined, '']]
    .map(([id, name]) => [name, D.sum.badges.filter(b => b.group === id)])
    .filter(([, l]) => l.length)
    .map(([name, l]) => `${name ? `<h2 class="mbh">${name}</h2>` : ''}<div class="mbox mlist">${l.map(badgeItem).join('')}</div>`)
    .join('');
const reload = () => `<button class="btn ico mre" data-act="refresh" aria-label="Refresh">${ic('refresh')}</button>`;

// ---- profiles: mine and other people's ----
const mine = () => ({
  p: profile(),
  sum: D.sum,
  G,
  cards: D.cards,
  foils: D.foils,
  crafted: D.crafted,
  foilSets: D.foilSets || {},
  totals: D.totals,
  owner: D.owner,
  stats: { games: games().length, minutes: games().reduce((a, g) => a + g.minutes, 0) },
  face: picture('avatarFile', D.pictures?.avatar),
  back: profile().backgroundGame && !E.photos.backgroundFile ? null : picture('backgroundFile', D.pictures?.background),
  state: F.me,
});
const allCards = c =>
  ['foils', 'cards']
    .flatMap(src =>
      Object.entries(c[src]).flatMap(([k, a]) =>
        c.G[k]
          ? a
              .map((n, i) => ({ k, i, n, foil: src === 'foils', v: [5, 5, 10, 10, 25, 100][i] * (src === 'foils' ? 3 : 1) }))
              .filter(x => x.n && art.cardSet.includes(x.i))
          : [],
      ),
    )
    .sort((a, b) => b.v - a.v || c.G[b.k].minutes - c.G[a.k].minutes);
// Tapping a card opens it up close.
const card = (g, i, o) => cardOf(g, i, { ...o, attr: opens(g, i, o) });
const cardRow = (c, l) => `<div class="mcards">${l.map(x => card(c.G[x.k], x.i, { foil: x.foil, count: x.n })).join('')}</div>`;
// A game somebody else plays opens my own page for it if I have it too.
const lineOf = (c, g, note) =>
  G[g.key] ? line(g, note) : `<div class="mline">${thumb(g)}<span class="gr"><b>${esc(g.name)}</b><small>${note}</small></span></div>`;
const shows = {
  favorite(c) {
    const g = c.G[c.p.favGame] || Object.values(c.G).sort((a, b) => b.minutes - a.minutes)[0];
    return g
      ? `<div class="mhero">${pic([...g.art.hero, ...g.art.head])}<span><small>Favorite game</small><b>${esc(g.name)}</b><small>${playtime(g)}${g.ach ? ` · ${g.ach.got} of ${g.ach.total} achievements` : ''}</small></span></div>`
      : '';
  },
  stats: c =>
    c.stats
      ? `<div class="mnums four">${[
          [c.stats.games, 'games'],
          [c.stats.minutes / 60, 'hours'],
          [c.totals.cards, 'cards'],
          [c.totals.crafted, 'crafted'],
        ]
          .map(([a, b]) => `<div><b>${n0(a)}</b><small>${b}</small></div>`)
          .join('')}</div>`
      : '',
  badges: c =>
    box(
      'Badges',
      badgeRow(c.sum.badges, 66, 10, b => `title="${esc(b.name)}"`),
    ),
  cards(c) {
    const l = allCards(c).slice(0, 6);
    return l.length ? box('Rarest cards', cardRow(c, l)) : '';
  },
  grid(c) {
    const own = (c.p.favGrid || []).map(k => c.G[k]).filter(Boolean),
      l = (own.length ? own : Object.values(c.G).filter(g => g.fav)).slice(0, 6);
    return l.length ? box('Game shelf', `<div class="mgrid three">${l.map(g => `<div>${cap(g)}</div>`).join('')}</div>`) : '';
  },
  recent: c =>
    some(
      c,
      'Recently played',
      g => g.last,
      (a, b) => b.last - a.last,
      g => ago(g.last),
    ),
  top: c =>
    some(
      c,
      'Most played',
      g => g.minutes,
      (a, b) => b.minutes - a.minutes,
      g => playtime(g),
    ),
  achievements: c =>
    some(
      c,
      'Achievements',
      g => g.ach?.got,
      (a, b) => b.ach.got / b.ach.total - a.ach.got / a.ach.total,
      g => `${g.ach.got} of ${g.ach.total}`,
    ),
  crafted(c) {
    const l = [
      ...Object.keys(c.foilSets).map(k => [c.G[k], 0, true]),
      ...Object.entries(c.crafted)
        .filter(([, v]) => v)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => [c.G[k], v]),
    ]
      .filter(([g]) => g)
      .slice(0, 8);
    return l.length
      ? box(
          'Crafted badges',
          `<div class="brow">${l.map(([g, n, foil]) => `<span title="${esc(g.name)}${foil ? ', foil set' : ''}">${setBadge(g, n, 66, foil)}</span>`).join('')}</div>`,
        )
      : '';
  },
  note: c => (c.p.note ? box(esc(c.p.noteTitle || 'About me'), `<p class="bio">${esc(c.p.note)}</p>`) : ''),
};
function some(c, title, has, order, note) {
  const l = Object.values(c.G)
    .filter(g => g.kind === 'game' && has(g))
    .sort(order)
    .slice(0, 5);
  return l.length ? box(title, `<div class="mlist">${l.map(g => lineOf(c, g, note(g))).join('')}</div>`) : '';
}
function person(c) {
  const p = c.p,
    t = by(art.titles, p.title),
    bg = p.backgroundGame && c.G[p.backgroundGame],
    image = c.back ? `<img src="${esc(c.back)}" alt="">` : bg ? pic([...bg.art.hero, ...bg.art.head]) : '';
  const vars = Object.entries({ ...colors(p), '--grad': 'linear-gradient(120deg, var(--a), var(--b))', '--rs': 'calc(var(--r) * 0.65)' })
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
  return `<div class="mper ${lookClass(p)}" style="${esc(vars)}"><header><div class="mbg">${sceneOf(p, image)}</div>${avatarOf(p, c.picture || (c.face ? pic([c.face]) : art.avatarSvg(p.avatar)), faceSize({ ...p, layout: '' }, 104))}
    <div class="mpn">${styledName(p, 'h1')}${c.owner ? `<span class="creator cs-${esc(p.creatorStyle)}">${art.logo(15, 'ct')}<b>${esc(p.creatorText || 'CREATOR')}</b></span>` : ''}</div>
    ${c.state ? `<small class="mst">${dot(c.state)}${c.playing ? `Playing ${esc(c.playing)}` : NOW[c.state]}</small>` : ''}${t && t.id !== 'none' ? `<span class="ttl">${esc(t.name)}</span>` : ''}${p.tagline ? `<p>${esc(p.tagline)}</p>` : ''}${p.mood || p.location ? `<p class="mut">${[p.mood, p.location].filter(Boolean).map(esc).join(' · ')}</p>` : ''}${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}
    ${c.sum ? `<div class="mlv">${levelMark(c.sum.level, 58)}<div class="gr"><b>Level ${n0(c.sum.level)}</b>${bar(c.sum.into, c.sum.need)}<small>${c.sum.max ? 'Max level' : `${n0(c.sum.into)} of ${n0(c.sum.need)} XP`}</small></div>${c.sum.badges.some(b => b.id === 'service') ? badgeMark(by(c.sum.badges, 'service'), 58) : ''}</div>` : ''}</header>
    ${c.links || ''}${(p.showcases || []).map(s => shows[s]?.(c) || '').join('')}</div>`;
}

// ---- pages: the right side of the fold ----
const open = {}; // hidden achievements the player asked to see
function achRows(g) {
  const from = g.xbox ? 'Xbox' : 'Steam';
  if (g.typed) return `<p class="mut">${g.ach ? '' : `No ${prize(g).toLowerCase()} yet. `}You can change this in Rovex on your PC.</p>`;
  if (g.store !== 'steam' && !g.xbox) return '<p class="mut">This service doesn’t share achievements with other apps.</p>';
  if (!g.ach) return `<p class="mut">This game has no achievements on ${from}, or your PC hasn’t checked it yet.</p>`;
  if (!A) {
    getAch();
    return '<p class="mut">Getting the achievements</p>';
  }
  const all = A[g.key];
  if (A.error || !all) return `<p class="mut">${esc(A.error || 'Your PC hasn’t sent this game’s list yet.')}</p>`;
  const l = all
    .map(([name, desc, icon, got, when_, share, hidden, now, max], i) => ({
      i,
      name,
      desc,
      icon,
      got,
      at: when_,
      pct: share,
      hidden,
      now,
      max,
    }))
    .filter(a => U.at === 'all' || (U.at === 'got') === !!a.got)
    .sort((a, b) => b.got - a.got || (a.got ? b.at - a.at : (b.pct || 0) - (a.pct || 0)));
  return `${seg('at', U.at, [
    ['all', 'All'],
    ['got', `Unlocked ${n0(g.ach.got)}`],
    ['not', `Locked ${n0(g.ach.total - g.ach.got)}`],
  ])}<div class="mlist mach">${
    l
      .map(a => {
        const id = g.key + a.i,
          rare = a.pct !== null && a.pct < 10,
          secret = a.hidden && !a.got && !open[id];
        return `<div class="mline ${a.got ? 'got' : ''}"><span class="ai ${a.got ? '' : 'off'} ${a.got && rare ? 'rare' : ''}">${ic('cup')}${pic([a.icon])}</span><span class="gr"><b>${esc(a.name)}</b><p>${secret ? `Hidden until you unlock it. <button class="lnk" data-act="show" data-id="${esc(id)}">Show</button>` : esc(a.desc)}</p><small class="${rare ? 'rr' : ''}">${a.got ? `Unlocked${a.at ? ' ' + new Date(a.at * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}` : 'Locked'}${a.pct === null ? '' : ` · ${a.pct < 1 ? a.pct.toFixed(1) : Math.round(a.pct)}% of players`}</small>${!a.got && a.max > 1 && a.now ? bar(a.now, a.max) : ''}</span></div>`;
      })
      .join('') || '<p class="mut">Nothing here.</p>'
  }</div>`;
}
// ---- editing my profile ----
// A change shows here right away and goes to the online service, where the PC picks it up, checks it and saves it. Until the PC says
// so, it is remembered on this phone. next: what still has to be sent.
const BLANK = { fields: {}, photos: {}, next: {}, nextPhotos: {}, at: 0, saved: 0, error: '' };
function keepEdit(o) {
  E = { ...E, ...o };
  try {
    localStorage.setItem('gc-edit', JSON.stringify(E));
  } catch {
    /* only matters if the app is closed before the PC has it */
  }
}
const unsent = () => Object.keys(E.next).length + Object.keys(E.nextPhotos).length > 0;
const editNote = () =>
  E.error
    ? E.error
    : unsent()
      ? 'Sending'
      : E.at
        ? 'Sent. Your PC saves it while Rovex is open there.'
        : E.saved
          ? 'Saved on your PC'
          : 'Changes show here right away and are saved on your PC.';
let part = 'looks',
  sendTimer = null,
  sending = false;
function change(fields, photos = {}) {
  const left = o => Object.fromEntries(Object.entries(o).filter(([k]) => !(k in fields)));
  keepEdit({
    fields: { ...E.fields, ...fields },
    photos: { ...left(E.photos), ...photos },
    next: { ...E.next, ...fields },
    nextPhotos: { ...left(E.nextPhotos), ...photos },
    error: '',
  });
  shade();
  draw(true);
  clearTimeout(sendTimer);
  sendTimer = setTimeout(sendEdit, 900);
}
async function sendEdit() {
  if (sending || !unsent()) return;
  sending = true;
  const { next, nextPhotos } = E;
  try {
    const { at: sent } = await (await post('edit', { fields: next, photos: nextPhotos })).json();
    // Whatever was changed again while this was on its way is sent next.
    const rest = (now, was) => Object.fromEntries(Object.entries(now).filter(([k, v]) => v !== was[k]));
    keepEdit({ at: sent, next: rest(E.next, next), nextPhotos: rest(E.nextPhotos, nextPhotos), error: '' });
  } catch (e) {
    if (e instanceof Out) return;
    keepEdit({ error: e.message });
  } finally {
    sending = false;
    note();
  }
  if (unsent()) sendEdit();
}
const note = () => $('#mst') && ($('#mst').textContent = editNote());
// The PC looks once a minute, so this asks often enough to say "saved" soon after, and stops when nothing is waiting.
setInterval(async () => {
  if (document.hidden || !D) return;
  if (E.error && unsent()) return void sendEdit();
  if (!E.at || unsent()) return;
  const r = await ask('edit')
    .then(x => x.json())
    .catch(() => null);
  if (!r || (r.at && r.at >= E.at)) return;
  const x = await load('main', at || 1).catch(() => null);
  if (!x) return;
  take(x);
  draw(true);
}, 6000);
const preview = () => {
  const p = profile(),
    m = mine(),
    bg = p.backgroundGame && G[p.backgroundGame];
  return `<div class="mbg">${sceneOf(p, m.back ? `<img src="${esc(m.back)}" alt="">` : bg ? pic([...bg.art.hero, ...bg.art.head]) : '')}</div>${myFace(60)}<span class="gr">${styledName(p, 'b')}<small id="mst" role="status">${esc(editNote())}</small></span>`;
};
// iPhone photos are far bigger than needed, so they are made smaller here first.
async function photo(input) {
  const k = input.dataset.photo,
    max = k === 'avatarFile' ? 512 : 1600,
    file = input.files[0];
  if (!file) return;
  const i = await createImageBitmap(file).catch(() => {
    throw new Error('That picture couldn’t be opened. Try another one.');
  });
  const by_ = Math.min(1, max / Math.max(i.width, i.height)),
    c = Object.assign(document.createElement('canvas'), { width: Math.round(i.width * by_), height: Math.round(i.height * by_) });
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  let q = 0.86,
    d = c.toDataURL('image/jpeg', q);
  while (d.length > 420000 && q > 0.3) d = c.toDataURL('image/jpeg', (q -= 0.12));
  const game = k === 'backgroundFile' ? { backgroundGame: null } : {};
  change(game, { [k]: d });
}

const pages = {
  edit() {
    if (!D.edit)
      return [
        'Edit profile',
        '<h1 class="mh">Edit profile</h1><p class="mnone">Rovex on your PC is an older version. Update it there, then open it once with your phone connected.</p>',
      ];
    const p = profile(),
      y = by(D.sum.badges, 'service');
    const body = editBody(part, {
      p,
      level: D.sum.level,
      owner: D.owner,
      upload: !first_app,
      games: games().sort((a, b) => a.name.localeCompare(b.name)),
      avatar: (q, s, o = {}) =>
        avatarOf(q, mine().face ? `<img src="${esc(mine().face)}" alt="">` : art.avatarSvg(q.avatar), s, o.frame ?? q.frame),
      tag: q => `<span class="creator cs-${esc(q.creatorStyle)}">${art.logo(15, 'ct')}<b>${esc(q.creatorText || 'CREATOR')}</b></span>`,
      service: y
        ? `<div class="lockd">${badgeMark(y, 58)}<span><b>${plural(y.years, 'year')}</b><small>${ic('lock')}Counts up with your Steam account. This can’t be edited.</small></span></div>`
        : '<p class="mut">Your badge appears once your Steam account is a year old.</p>',
    });
    return [
      'Edit profile',
      `<div class="mprev ${lookClass(p)}" id="mprev">${preview()}</div><div class="mparts" role="tablist">${PARTS.map(([v, t]) => `<button role="tab" data-act="part" data-v="${v}" aria-selected="${part === v}">${t}</button>`).join('')}</div><div class="mbox ebody">${body}</div>`,
    ];
  },
  game(k) {
    const g = G[k];
    if (!g) return ['', '<p class="mnone">That game isn’t in your library any more.</p>'];
    const playing = F.list.filter(f => f.state === 'game' && f.game.toLowerCase() === g.name.toLowerCase()),
      sets = [
        ['Cards', D.cards[k], false],
        ['Foil set', D.foils[k], true],
      ].map(([t, l, foil]) => {
        const has = art.cardSet.filter(i => l?.[i]).length;
        // The foil set is there as soon as there are any cards, so people know what else there is to find.
        return D.cards[k] || D.foils[k]
          ? box(
              `${t} <em>${has} of 5</em>`,
              `<div class="mcards">${art.cardSet.map(i => card(g, i, { foil, count: l?.[i], off: !l?.[i] })).join('')}</div>`,
            )
          : '';
      }),
      facts = [
        g.installed && ['On your PC', `Installed${g.size ? `, ${size(g.size)}` : ''}`],
        g.status && ['Your status', STATUS[g.status]],
        g.rating && ['Your rating', `<span aria-label="${g.rating} of 5">${'★'.repeat(g.rating)}${'☆'.repeat(5 - g.rating)}</span>`],
        D.sum.packs[k] && ['Booster packs', `${n0(D.sum.packs[k])} to open on your PC`],
        D.crafted[k] && ['Crafted badge', `Level ${D.crafted[k]} of 5`],
        D.foilSets?.[k] && ['Foil badge', 'Earned'],
      ].filter(Boolean);
    return [
      g.name,
      `<div class="mcover">${boxed(g) ? pic(g.art.cap, 'blur') + pic(g.art.cap, 'mbox2') : pic([...g.art.hero, ...g.art.head])}<div>${g.art.logo.length ? `<h1 class="vh">${esc(g.name)}</h1><span class="hl">${pic(g.art.logo)}</span>` : `<h1>${esc(g.name)}</h1>`}<span class="st ${g.store}">${store(g)}</span></div></div>
      <div class="mnums"><div><b>${started(g) ? playtime(g) : '0 h'}</b><small>played</small></div><div><b>${lastPlayed(g)}</b><small>last played</small></div><div><b>${g.ach ? pct(g.ach) + '%' : 'None'}</b><small>${prize(g).toLowerCase()}</small></div></div>
      ${playing.length ? box('Friends playing now', `<div class="mlist">${playing.map(friendRow).join('')}</div>`) : ''}
      ${facts.length ? box('', `<dl class="mfacts">${facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`) : ''}
      ${g.notes ? box('Your notes', `<p class="bio">${esc(g.notes)}</p>`) : ''}
      ${sets.join('')}
      ${box(`${prize(g)}${g.ach ? ` <em>${n0(g.ach.got)} of ${n0(g.ach.total)}</em>` : ''}`, `${g.ach ? bar(g.ach.got, g.ach.total) : ''}<div id="agl">${achRows(g)}</div>`)}
      ${g.store === 'steam' ? `<a class="btn mout" href="https://store.steampowered.com/app/${esc(g.key.split(':')[1])}" target="_blank" rel="noopener">${ic('shop')}Steam store page</a>` : ''}`,
    ];
  },
  friend(id) {
    const f = F.list.find(x => x.id === id);
    if (!/^7656119\d{10}$/.test(id)) return ['', '<p class="mnone">That friend could not be found.</p>'];
    const v = VS[id],
      name = f?.name || 'Friend',
      steam = `<a class="btn mout" href="https://steamcommunity.com/profiles/${id}" target="_blank" rel="noopener">${ic('user')}Steam profile</a>`;
    if (!v || Date.now() - v.when > 60000) visit(id);
    if (v?.c) {
      const s = v.c.state,
        g = Object.fromEntries(v.c.games.map(x => [x.key, x]));
      return [
        name,
        person({
          p: { ...DEF, ...s.profile },
          sum: v.c.sum,
          G: g,
          cards: s.cards,
          foils: s.foils,
          crafted: s.badges,
          foilSets: s.foilSets || {},
          totals: s.totals,
          stats: v.c.stats,
          owner: v.c.creator,
          face: v.c.picture ? bigPic(f) : null,
          state: F.live && f?.state,
          playing: f?.state === 'game' && (f.game || 'a game'),
        }) + `${steam}<p class="msync">Their profile changed ${ago(v.c.at / 1000).toLowerCase()}</p>`,
      ];
    }
    const own = f?.game && games().find(g => g.name.toLowerCase() === f.game.toLowerCase());
    const both = own ? box('You have this game too', line(own, hrs(own.minutes))) : '',
      looking = !v || v.busy;
    // Not on Rovex: the look everybody starts with, and only what Steam shows about them.
    if (f && (v?.none || (looking && !HERE[id])))
      return [
        name,
        person({
          p: { ...DEF, name, showcases: [] },
          G: {},
          picture: friendPicBig(f),
          state: F.live && f.state,
          playing: f.state === 'game' && (f.game || 'a game'),
          links: `${both}${box('', `<p class="mut">${looking ? 'Looking for their Rovex profile' : `${esc(name)} isn’t sharing a Rovex profile yet, so this is the default one.`}</p>`)}`,
        }) + steam,
      ];
    return [
      name,
      `<div class="mper"><header class="plain">${f ? face(f) : ''}<h1>${esc(name)}</h1>${f && F.live ? `<small class="mst">${dot(f.state)}${f.state === 'game' ? `Playing ${esc(f.game || 'a game')}` : NOW[f.state]}</small>` : ''}</header>${both}${box('', `<p class="mut">${looking ? 'Looking for their Rovex profile' : v.error ? esc(v.error) : `${esc(name)} isn’t on Rovex yet, or isn’t sharing a profile.`}</p>`)}</div>${steam}`,
    ];
  },
  stats() {
    const l = most(),
      total = l.reduce((a, g) => a + g.minutes, 0),
      of = s => games().filter(g => g.store === s),
      mins = s => of(s).reduce((a, g) => a + g.minutes, 0),
      top = l.slice(0, 10),
      from = storesIn(games())
        .map(([s]) => s)
        .sort((a, b) => mins(b) - mins(a));
    const chart = (rows, big) =>
      `<div class="mbars">${rows.map(([n, v, h, note]) => `<${h ? `a ${h}` : 'div'}><span>${esc(n)}</span><b>${note}</b><i><i style="width:${big ? Math.max(1, (v / big) * 100) : 0}%"></i></i></${h ? 'a' : 'div'}>`).join('')}</div>`;
    const never = games().filter(g => !started(g)).length;
    return [
      'Playtime stats',
      `<h1 class="mh">Playtime stats</h1><div class="mnums"><div><b>${n0(total / 60)}</b><small>hours</small></div><div><b>${n0(l.length)}</b><small>games played</small></div><div><b>${n0(never)}</b><small>never played</small></div></div>
      ${box(
        'By service',
        chart(
          from.map(s => [STORES[s][1], mins(s), '', `${n0(mins(s) / 60)} h in ${plural(of(s).length, 'game')}`]),
          Math.max(...from.map(mins)),
        ),
      )}${box(
        'Most played',
        chart(
          top.map(g => [g.name, g.minutes, link('game', g.key), playtime(g)]),
          top[0]?.minutes,
        ),
      )}`,
    ];
  },
  cards() {
    const l = allCards(mine());
    return [
      'Cards',
      `<h1 class="mh">Cards</h1><div class="mnums"><div><b>${n0(D.totals.cards)}</b><small>found</small></div><div><b>${n0(D.totals.crafted)}</b><small>crafted</small></div><div><b>${n0(D.sum.gems)}</b><small>gems</small></div></div>${l.length ? box('Rarest first', cardRow(mine(), l.slice(0, 60))) : '<p class="mnone">Open booster packs on your PC to find cards.</p>'}`,
    ];
  },
  badges: () => [
    'Badges',
    `<h1 class="mh">Badges</h1><p class="msync bcnt">${D.sum.badges.filter(b => b.tier).length} of ${D.sum.badges.length} earned. Tap one to see what comes next.</p>${badgeLists()}`,
  ],
  settings: () => [
    'This phone',
    `<h1 class="mh">This phone</h1>${box(
      'Appearance',
      first_app
        ? '<p class="mut">Light mode needs the newer iPhone app. Install the new .ipa file over this one.</p>'
        : `<div class="modes" role="group" aria-label="Appearance">${[
            ['auto', 'Automatic'],
            ['light', 'Light'],
            ['dark', 'Dark'],
          ]
            .map(([v, t]) => `<button data-act="mode" data-v="${v}" aria-pressed="${mode() === v}"><i class="m-${v}"></i>${t}</button>`)
            .join('')}</div><p class="mut">Automatic follows this iPhone, sunset schedule included. Your PC has its own setting.</p>`,
    )}${box('Opening animation', `<label class="tog"><span><b>Play when the app opens</b><small>Tap the screen to skip it</small></span><input type="checkbox" role="switch" data-introon ${introOn() ? 'checked' : ''}></label><p class="mut">Pick one to use it and see it play.</p><div class="ipicks">${introPicks()}</div>`)}${box('Connection', `<p class="mut">Connected to your PC’s Rovex ${esc(D.app)}. New playtime, achievements and cards arrive while the PC app is open. Friends come straight from Steam, so they work even when your PC is off.</p><p class="mut">Last change from your PC: ${when(at)}.</p>`)}
    ${box('Privacy', '<p class="mut">Only your own connected phones can open this copy of your library. They can change your profile, and nothing else on your PC. A change waits online until your PC has saved it.</p>')}
    <button class="btn mout" data-act="leave">Disconnect this phone</button><p class="msync">Not affiliated with Valve, Epic Games, Apple or any other game service.</p>`,
  ],
};
async function visit(id) {
  if (VS[id]?.busy) return;
  const had = VS[id];
  VS[id] = { ...had, busy: true, when: Date.now() };
  if (!had) delete VS[id].c;
  const r = await ask('u/' + id)
    .then(async x => ({ c: await x.json() }))
    .catch(e => (e.status === 404 ? { none: true } : { error: e.message, c: had?.c }));
  VS[id] = { ...r, when: Date.now() };
  if (drawn.key === 'friend~' + id) draw(true);
}

// ---- drawing ----
// Opened up, the right side is never empty: until something is picked it shows what makes sense for the list.
function first(tab) {
  if (tab === 'home') return recent()[0] && ['game', recent()[0].key];
  if (tab === 'games') return found()[0] && ['game', found()[0].key];
  if (tab === 'awards') return D.latest[0] && ['game', D.latest[0].k];
  if (tab === 'me') return ['stats'];
  const f = F.list.find(x => x.state === 'game') || F.list.find(x => HERE[x.id]) || F.list.find(x => x.state === 'online');
  return f && ['friend', f.id];
}
let drawn = {};
const put = (e, html) => {
  if (e.dataset.html === html.length + html) return;
  e.innerHTML = html;
};
function draw(keep) {
  if (!D) return;
  const r = route(),
    list = $('#list'),
    page = $('#page');
  const pick = r.kind ? [r.kind, r.id] : wide.matches ? first(r.tab) : null;
  document.body.className = `m tab-${r.tab} ${r.kind ? 'has-page' : ''} ${document.body.classList.contains('busy') ? 'busy' : ''}`;
  $('#tabs').innerHTML = TABS.map(([id, t, i]) => {
    const n = id === 'friends' ? F.list.filter(f => f.state !== 'offline').length : 0;
    return `<a href="#${id}" ${r.tab === id ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span>${n ? `<em aria-label="${n} online">${n}</em>` : ''}</a>`;
  }).join('');
  // Typing in a search box must not lose its place when fresh data arrives.
  const typing = list.contains(document.activeElement) && document.activeElement.matches('input');
  if (drawn.tab !== r.tab || (keep && !typing)) {
    const y = drawn.tab === r.tab ? list.scrollTop : 0;
    const row = list.querySelector('.mrow > div')?.scrollLeft;
    list.innerHTML = lists[r.tab]();
    list.scrollTop = y;
    if (row && drawn.tab === r.tab) list.querySelector('.mrow > div').scrollLeft = row;
  } else if (typing) relist();
  const key = pick?.join('~') || '';
  if (keep || drawn.key !== key) {
    const y = drawn.key === key ? page.scrollTop : 0,
      row = page.querySelector('.mparts')?.scrollLeft || 0;
    // A field being typed in, or a color or slider being dragged, has to stay as it is.
    const busy_ = document.activeElement;
    if (drawn.key === key && key === 'edit~' && page.contains(busy_) && busy_.matches('[data-p]:is(input, textarea)')) {
      $('#mprev').className = 'mprev ' + lookClass(profile());
      $('#mprev').innerHTML = preview();
      drawn.at = to(r.tab, ...pick);
      return mark();
    }
    const [title, html] = pick && pages[pick[0]] ? pages[pick[0]](pick[1]) : ['', '<p class="mnone">Pick something on the left.</p>'];
    page.innerHTML = `${r.kind ? `<header class="mback"><button data-act="back" aria-label="Back">${ic('back')}</button><b>${esc(title)}</b></header>` : ''}<div class="mbody">${html}</div>`;
    page.scrollTop = y;
    if (row) page.querySelector('.mparts')?.scrollTo(row, 0);
  }
  drawn = { tab: r.tab, key, at: pick && to(r.tab, ...pick) };
  mark();
}
// Opened up, the list shows what the right side belongs to.
function mark() {
  document.querySelectorAll('#list a').forEach(e => {
    if (wide.matches && e.getAttribute('href') === drawn.at) e.setAttribute('aria-current', 'true');
    else e.removeAttribute('aria-current');
  });
}
function relist() {
  if ($('#glist')) $('#glist').innerHTML = gamesList();
  if ($('#flist')) $('#flist').innerHTML = friendsList();
}
let sayTimer = null;
function say(t) {
  const e = $('#say');
  e.textContent = t;
  e.hidden = false;
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => {
    e.hidden = true;
  }, 3500);
}

// ---- opening animation ----
// The same ones as on the PC (see intros.js), without sound because an iPhone only allows that after a tap. This phone has its own choice.
const introStyle = () => introOf(localStorage.getItem('gc-intro')).id,
  introOn = () => localStorage.getItem('gc-intro-off') === null;
const NEED = { machine: [400, 330], pull: [470, 500], arcade: [1, 1], games: [420, 330] }; // the room each one wants
function introWhat() {
  return {
    name: esc(localStorage.getItem('gc-who') || ''), // kept by itself, in case the phone cleared the library
    level: D ? n0(D.sum.level) : '',
    covers: D
      ? most()
          .filter(g => g.art.cap.length)
          .slice(0, 18)
          .map(g => pic(g.art.cap))
      : [],
    logo: art.logo,
  };
}
const introPicks = () => {
  const what = introWhat();
  return intros
    .map(
      x =>
        `<button class="ipick" data-act="intropick" data-v="${x.id}" aria-pressed="${introStyle() === x.id}"><span class="ith" aria-hidden="true">${x.thumb(what)}</span><b>${x.name}</b><small>${x.about}</small></button>`,
    )
    .join('');
};
const nap = ms => new Promise(r => setTimeout(r, ms));
let playing = 0;
async function intro(again) {
  const e = $('#intro'),
    me = ++playing;
  const clear = () => {
    e.hidden = true;
    e.innerHTML = e.className = '';
    document.documentElement.classList.remove('enter');
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (again) say('Reduce Motion is on in this iPhone’s settings, so it stays off.');
    return clear();
  }
  if (!again && !introOn()) return clear();
  const x = introOf(introStyle()),
    [w, h] = NEED[x.id];
  clear();
  e.style.setProperty('--fit', Math.min(1, (innerWidth - 24) / w, (innerHeight - 24) / h).toFixed(3));
  e.style.setProperty('--dx', '0px'); // the name goes under the logo here, so the logo stays in the middle
  e.className = x.id;
  e.hidden = false;
  e.innerHTML = x.html(introWhat());
  const pics = [...e.querySelectorAll('img')].map(i => {
    i.loading = 'eager';
    return i.decode().catch(() => {});
  });
  const fonts = ['Sora', 'Space Grotesk'].map(f => document.fonts.load(`700 50px "${f} Variable"`).catch(() => {}));
  await Promise.race([Promise.all([...fonts, ...pics]), nap(900)]);
  // The iPhone app shows its launch picture until the page has loaded, and that fades first.
  if (!again && native?.tap) {
    if (document.readyState !== 'complete') await Promise.race([new Promise(r => addEventListener('load', r, { once: true })), nap(3000)]);
    await nap(350);
  }
  if (me !== playing) return;
  e.getBoundingClientRect(); // everything is in its first position before it starts moving
  e.classList.add('go');
  let done = false;
  const out = () => {
    if (done || me !== playing) return;
    done = true;
    clearTimeout(t);
    e.onclick = null;
    const b = $('[data-hole]', e).getBoundingClientRect();
    e.style.setProperty('--hx', b.left + b.width / 2 + 'px');
    e.style.setProperty('--hy', b.top + b.height / 2 + 'px');
    e.classList.add('out');
    document.documentElement.classList.add('enter');
    setTimeout(() => me === playing && clear(), 700);
  };
  const t = setTimeout(out, x.ms);
  e.onclick = c => {
    c.stopPropagation();
    out();
  };
}
const opening = () =>
  intro().catch(() => {
    $('#intro').hidden = true;
  });

// ---- first time ----
function welcome(note = '') {
  const home = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  document.body.className = 'm out';
  $('#page').innerHTML = $('#tabs').innerHTML = '';
  drawn = {};
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  const form = `<form id="pair"><label for="code">Code from your PC</label><input id="code" maxlength="9" placeholder="XXXX XXXX" autocomplete="one-time-code" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" required><p class="merr" role="alert">${esc(note)}</p><button class="btn pri big">Connect</button></form><p class="mut">On your PC, open Rovex, then Settings, then iPhone app, and press Connect a phone.</p>`;
  $('#list').innerHTML = `<div class="mwel">${art.logo(96, 'wl')}<h1>${art.NAME}</h1>${
    home || !iphone
      ? form
      : `<p>Put it on your Home Screen first, so it opens like any other app.</p><ol><li>Tap the Share button in Safari.</li><li>Choose <b>Add to Home Screen</b>, then Add.</li><li>Open Rovex from your Home Screen and type the code from your PC.</li></ol><details><summary>Use it here in Safari instead</summary>${form}</details>`
  }</div>`;
}
// Connected. The PC may still be sending the first copy, or be switched off for now.
async function begin(joined) {
  for (;;) {
    try {
      take(await load('main'));
      break;
    } catch (e) {
      if (e instanceof Out || (e.status !== 404 && !joined)) throw e;
      if (!$('.mwait')) {
        document.body.className = 'm out';
        $('#list').innerHTML =
          `<div class="mwel mwait">${art.logo(96, 'wt')}<h1>Connected</h1><p role="status">Waiting for your PC to send your library. Keep Rovex open there.</p></div>`;
      }
      await new Promise(r => setTimeout(r, 2500));
    }
  }
  draw();
  refresh();
}
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id !== 'pair') return;
  const b = $('#pair button'),
    err = $('#pair .merr');
  b.disabled = true;
  err.textContent = '';
  try {
    await caches.delete(DATA);
    await post('pair', { code: $('#code').value });
    navigator.storage?.persist?.().catch(() => {});
    history.replaceState(null, '', '#home');
    await begin(true);
  } catch (x) {
    err.textContent = x.message;
    b.disabled = false;
  }
});

// ---- taps ----
const actions = {
  card: (d, e) => inspect(e, [...e.parentElement.querySelectorAll('[data-act=card]')], true),
  refresh: () => refresh(true),
  part(d) {
    part = d.v;
    draw(true);
    const p = $('#page');
    p.scrollTop = Math.min(p.scrollTop, $('.mparts').offsetTop - 90);
    $('.mparts [aria-selected=true]').scrollIntoView({ inline: 'center', block: 'nearest' });
  },
  set: d => change(picked(d)),
  look: d => change(looked(d.v)),
  lookany: () => change(lookAny()),
  mv(d) {
    const o = moved(profile().showcases, d.v, +d.d);
    if (o) change(o);
  },
  mode(d) {
    localStorage.setItem('gc-mode', d.v);
    shade();
    draw(true);
  },
  async intropick(d) {
    localStorage.setItem('gc-intro', d.v);
    document.querySelectorAll('.ipicks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v));
    await intro(true);
  },
  back() {
    // Straight to the list when this page was opened from outside.
    if (history.state?.in) history.back();
    else location.replace('#' + route().tab);
  },
  show(d) {
    open[d.id] = true;
    draw(true);
  },
  async leave(d, b) {
    if (b.dataset.sure === undefined) {
      b.dataset.sure = '';
      b.textContent = 'Tap again to disconnect';
      return;
    }
    await post('leave', {});
    await forget();
    history.replaceState(null, '', '#home');
    welcome();
  },
};
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a) {
    e.preventDefault();
    const h = a.getAttribute('href'),
      was = route();
    if (h === location.hash) return void $('#list').scrollTo({ top: 0, behavior: 'smooth' });
    // With both sides showing, picking another thing on the left isn't a step to swipe back through.
    const same = wide.matches && was.kind && h.startsWith(`#${was.tab}/`) && $('#list').contains(a);
    history[same ? 'replaceState' : 'pushState']({ in: true }, '', h);
    return void draw();
  }
  const b = e.target.closest('[data-act],[data-set]');
  if (!b || b.disabled) return;
  if (b.dataset.set) {
    document.activeElement?.blur(); // Safari leaves the search box active, and a list being searched isn't redrawn
    U[b.dataset.set] = b.dataset.v;
    return void draw(true);
  }
  Promise.resolve()
    .then(() => actions[b.dataset.act]?.(b.dataset, b))
    .catch(x => say(x.message));
});
document.addEventListener('input', e => {
  if (e.target.id === 'gq') U.q = e.target.value;
  else if (e.target.id === 'fq') U.fq = e.target.value;
  else if (e.target.id === 'code') {
    const v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    e.target.value = v.length > 4 ? `${v.slice(0, 4)} ${v.slice(4, 8)}` : v;
    return;
  } else if (e.target.dataset.p && !['checkbox', 'file'].includes(e.target.type) && e.target.tagName !== 'SELECT') {
    const t = e.target,
      d = t.dataset;
    if (t.type === 'range') $('output', t.parentElement).textContent = t.value + d.u;
    return change(
      t.type === 'color'
        ? { accent: 'custom', accentA: $('[data-p=accentA]').value, accentB: $('[data-p=accentB]').value }
        : { [d.p]: t.type === 'range' ? +t.value : t.value },
    );
  } else return;
  relist();
  mark();
});
document.addEventListener('change', e => {
  const t = e.target,
    d = t.dataset;
  if (d.introon !== undefined) {
    if (t.checked) localStorage.removeItem('gc-intro-off');
    else localStorage.setItem('gc-intro-off', '1');
    return;
  }
  if (d.photo) return void photo(t).catch(x => say(x.message));
  if (d.show) return change(shown(profile().showcases, d.show, t.checked));
  if (d.p && t.tagName === 'SELECT') {
    t.blur();
    return change({ [d.p]: t.value || null, ...(d.p === 'backgroundGame' ? { backgroundFile: null } : {}) });
  }
  if (e.target.dataset.sel) {
    document.activeElement?.blur();
    U[e.target.dataset.sel] = e.target.value;
    draw(true);
  }
});
addEventListener('popstate', () => {
  closeInspect();
  draw();
});
day.addEventListener('change', () => {
  shade();
  draw(true);
});
wide.addEventListener('change', () => draw(true)); // folding or opening the phone
document.addEventListener('visibilitychange', () => !document.hidden && D && refresh());
setInterval(() => !document.hidden && D && refresh(), 60000);

// ---- start ----
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
try {
  E = { ...BLANK, ...JSON.parse(localStorage.getItem('gc-edit')) };
} catch {
  /* start without */
}
shade();
(async () => {
  const saved = await caches
    .open(DATA)
    .then(c => c.match('/phone/data?part=main'))
    .catch(() => null);
  if (saved) {
    take({ at: +saved.headers.get('x-at'), data: await unpack(saved) });
    draw();
    opening();
    return refresh();
  }
  opening();
  try {
    await begin();
  } catch (e) {
    welcome(e instanceof Out ? '' : e.message);
  }
})();
