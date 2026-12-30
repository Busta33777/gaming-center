import * as art from './art.js';
import { intros, introOf } from './intros.js';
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
  sceneOf,
  pic,
  hue,
  levelMark,
  badgeMark,
  badgeNote,
  badgeRow,
  badgeSteps,
  rankName,
  setBadge as badgeOf,
  BADGE_GROUPS,
  avatarOf,
  styledName,
  bigPic,
  friendPic,
  friendPicBig,
  bar,
  cardOf,
  colors,
  DEF,
  setLight,
  lookClass,
  faceSize,
  STORES,
  storeOf,
  storesIn,
} from './look.js';
import * as gate from './gate.js';
import { inspect, inspecting, opens } from './inspect.js';
import { TABS, editBody, picked, looked, lookAny, moved, shown } from './edit.js';

const $ = (s, r = document) => r.querySelector(s);
// Follows Windows, unless Settings says light or dark: main.js passes that on, so there is one place to ask.
const lightNow = matchMedia('(prefers-color-scheme: light)');
setLight(lightNow.matches);
lightNow.addEventListener('change', () => {
  setLight(lightNow.matches);
  if (!D) return;
  theme();
  if (route.p === 'profile' || route.p === 'visit') redrawProfile();
});
let D = null,
  S = null,
  sum = null,
  L = [],
  G = {},
  running = [],
  V = null; // the visited person while their page is being drawn
const isRun = k => running.includes(k);
const starting = new Map(),
  stuck = new Set(); // games between Play and running, and games running without a window
const doing = g =>
  isRun(g.key)
    ? ['stop', 'stop', 'Stop']
    : starting.has(g.key)
      ? ['wait', 'refresh', 'Starting']
      : g.installed
        ? ['play', 'play', 'Play']
        : ['install', 'disk', 'Install'];
let route = { p: 'home' };
const hist = [];
const F = { q: '', store: 'all', inst: 'all', kind: 'game', genre: '', status: '', coll: '', played: '', hidden: false, desc: null };
const P = () => ({ ...DEF, name: D.lib.steam.name || gate.name() || 'Player', ...S.profile });
const set = k =>
  ({
    sound: true,
    motion: true,
    tray: false,
    startup: false,
    freeGames: true,
    overlay: true,
    overlayHint: true,
    overlayKeys: 'Shift+Tab',
    overlaySteam: 'Shift+F1',
    intro: true,
    introStyle: 'machine',
    share: true,
    shareGames: true,
    view: 'grid',
    tile: 160,
    sort: 'last',
    mode: 'auto',
    ...S.settings,
  })[k];
const meta = k => S.meta[k] || {};
const games = () => L.filter(g => g.kind === 'game' && !meta(g.key).hidden);

function take(d) {
  D = d;
  S = d.state;
  sum = d.sum;
  L = d.lib.games;
  running = d.running || running;
  G = Object.fromEntries(L.map(g => [g.key, g]));
}

// ---- theme ----
function theme() {
  const p = P(),
    r = document.documentElement.style;
  // The app has its own colors. Somebody's own look is for their profile page, or for everything if they choose that.
  for (const [k, v] of Object.entries({ ...colors(p.everywhere ? p : DEF), '--tile': set('tile') + 'px' })) r.setProperty(k, v);
  document.body.classList.toggle('still', !set('motion'));
  document.body.classList.toggle('everywhere', !!p.everywhere);
  $('#backdrop').innerHTML = p.everywhere ? scene(p) : '<div class="ambient"></div>';
}
const scene = (p, o = {}) => {
  const g = p.backgroundGame && G[p.backgroundGame];
  return sceneOf(
    p,
    p.backgroundFile ? `<img src="gc://user/${esc(p.backgroundFile)}" alt="">` : g ? pic([...g.art.hero, ...g.art.head]) : '',
    o.plain,
  );
};

// ---- shared pieces ----
const banner = g =>
  boxed(g)
    ? `${pic(g.art.cap, 'hbg blur')}<div class="hs"></div>${pic(g.art.cap, 'hbox')}`
    : `${pic([...g.art.hero, ...g.art.head], 'hbg')}<div class="hs"></div>`;
// Every card can be looked at up close. In a pack the button around it does that, once it is turned over.
const card = (k, slot, o = {}) => (G[k] ? cardOf(G[k], slot, { ...o, attr: o.dealt ? '' : opens(G[k], slot, o) }) : '');
const cap = g => `<div class="cap" style="--h:${hue(g.name)}"><b>${esc(g.name)}</b>${pic([...g.art.cap, ...g.art.head])}</div>`;
// A game without a picture gets its first letter.
const quickPic = g => {
  const l = [...g.art.icon, ...g.art.cap];
  return l.length
    ? `<span class="qp">${pic(l)}</span>`
    : `<span class="qp no" style="--h:${hue(g.name)}">${esc([...g.name][0] || '?').toUpperCase()}</span>`;
};
const storeTag = g => `<span class="st ${esc(g.store)}" title="${storeOf(g)[1]}">${storeOf(g)[0]}</span>`;
function tile(g) {
  const m = meta(g.key),
    pk = sum.packs[g.key];
  return `<div class="tile ${g.installed ? 'on' : ''}" data-menu="${esc(g.key)}"><button class="tmain" data-act="game" data-k="${esc(g.key)}" aria-label="${esc(g.name)}">${cap(g)}</button>
    <div class="tb">${storeTag(g)}${pk ? `<span class="pk" title="${plural(pk, 'booster pack')} ready">${ic('pack')}${n0(pk)}</span>` : ''}${m.fav ? `<span class="fv">${ic('heart')}</span>` : ''}</div>
    ${g.away ? '' : `<button class="tplay ${doing(g)[0]}" data-act="${doing(g)[0]}" data-k="${esc(g.key)}" aria-label="${doing(g)[2]} ${esc(g.name)}">${ic(doing(g)[1])}</button>`}
    <div class="tn"><span>${esc(g.name)}</span><small>${g.installed ? '<em>Installed</em> · ' : ''}${playtime(g)}</small></div></div>`;
}
const row = (title, list, more = '') =>
  list.length
    ? `<section class="row"><div class="rh"><h2>${title}</h2>${more}</div><div class="strip">${list.map(tile).join('')}</div></section>`
    : '';
const years = () => sum.badges.find(b => b.id === 'service');
const serviceBadge = (s = 84) => {
  const y = years();
  return y ? badgeMark(y, s) : '';
};
const creator = p =>
  D.owner
    ? `<span class="creator cs-${esc(p.creatorStyle)}" title="This person made Rovex">${art.logo(15, 'ct')}<b>${esc(p.creatorText || 'CREATOR')}</b></span>`
    : '';
function avatar(p, s = 48, o = {}) {
  const inner = p.face ? pic([p.face]) : p.avatarFile ? `<img src="gc://user/${esc(p.avatarFile)}" alt="">` : art.avatarSvg(p.avatar);
  return avatarOf(p, inner, s, o.frame ?? p.frame);
}
// ---- shell ----
// ---- updates ----
let UP = { state: 'off' };
const updBtn = () =>
  UP.state === 'ready'
    ? `<button class="nowupd" data-act="update" title="Version ${esc(UP.version)} is ready">${ic('disk')}Update</button>`
    : UP.state === 'downloading'
      ? `<span class="nowupd on" role="status">Updating <b id="upct">${UP.pct}%</b></span>`
      : UP.state === 'restarting'
        ? '<span class="nowupd on" role="status">Restarting</span>'
        : '';
const updText = () =>
  ({
    off: 'Automatic updates aren’t set up in this copy.',
    idle: 'Checking for updates.',
    latest: 'You have the newest version.',
    failed: esc(UP.error || ''),
    ready: `Version ${esc(UP.version)} is ready.`,
    downloading: 'Downloading.',
    restarting: 'Restarting to finish.',
  })[UP.state] || '';
// The change log. Every version is in main/changes.json, and tools/release.js won't prepare a version that isn't in it.
let CH = [];
const logOpen = new Set();
const longDate = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const changeLog = () =>
  CH.map(
    c =>
      `<details data-log="${esc(c.version)}" ${logOpen.has(c.version) ? 'open' : ''}><summary><b>Version ${esc(c.version)}</b><small>${longDate(c.date)}</small>${c.version === D.version ? '<em>You have this one</em>' : ''}</summary><ul class="upn">${c.changes.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`,
  ).join('');
function gotUpdate(s) {
  const was = UP.state;
  UP = s;
  if (s.state === 'downloading' && was === 'downloading') {
    const e = $('#upct');
    if (e) e.textContent = s.pct + '%';
    return;
  }
  if (!D) return;
  gate.redraw();
  if (!gate.signedIn()) return;
  shell();
  const e = $('#updt');
  if (e) {
    e.textContent = '';
    e.innerHTML = updText();
    const b = $('#updb');
    if (b) b.innerHTML = updAct();
  }
}
let portable = false; // the single file that needs no installing
const moveBtn = () =>
  portable && !['downloading', 'restarting'].includes(UP.state)
    ? '<button class="btn sm" data-act="movein">Install on this PC</button>'
    : '';
const updAct = () => updOne() + moveBtn();
const updOne = () =>
  UP.state === 'ready'
    ? '<button class="btn pri sm" data-act="update">Update</button>'
    : ['latest', 'failed'].includes(UP.state)
      ? '<button class="btn sm" data-act="updcheck">Check for updates</button>'
      : '';
function shell() {
  if (!gate.signedIn()) return;
  const p = P();
  const inst = games()
    .filter(g => g.installed)
    .sort((a, b) => b.last - a.last);
  // [page, icon, name, number, whether something is waiting there]
  const nav = [
    [
      ['home', 'home', 'Home'],
      ['library', 'lib', 'Library'],
    ],
    [
      ['packs', 'pack', 'Booster packs', sum.totalPacks, true],
      ['cards', 'cards', 'Cards & badges', sum.craftable.length, true],
      ['achievements', 'cup', 'Achievements'],
    ],
    [
      ['friends', 'user', 'Friends', SF.list.filter(f => f.state !== 'offline').length],
      ['stats', 'chart', 'Stats'],
      ['settings', 'gear', 'Settings'],
    ],
  ];
  const cur =
    route.p === 'library' && F.inst === 'yes'
      ? 'installed'
      : route.p === 'ach'
        ? 'achievements'
        : ['visit', 'chat'].includes(route.p)
          ? 'friends'
          : route.p;
  const item = ([id, i, t, c, hot]) =>
    `<button data-act="nav" data-p="${id}" ${cur === id ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span>${c ? `<em class="${hot ? 'hot' : ''}">${c > 9999 ? '9k+' : n0(c)}</em>` : ''}</button>`;
  const now = NOW[D.me?.state],
    y = $('#side .quick')?.scrollTop || 0;
  $('#side').innerHTML =
    `<button class="me" data-act="nav" data-p="profile" title="${n0(sum.into)} of ${n0(sum.need)} XP" ${route.p === 'profile' ? 'aria-current="page"' : ''}><span class="mav">${avatar(p, 46)}${now ? dot(D.me.state) : ''}</span><span class="mt"><b>${esc(p.name)}</b><small>Level ${n0(sum.level)}${now ? ` · ${now}` : ''}</small></span>${bar(sum.into, sum.need)}</button>
    ${nav.map(l => `<div class="nav">${l.map(item).join('')}</div>`).join('')}
    <div class="nav inst">${item(['installed', 'disk', 'Installed', inst.length])}</div>
    <div class="quick">${inst
      .slice(0, 12)
      .map(
        g =>
          `<div class="qi ${isRun(g.key) ? 'run' : ''}" data-menu="${esc(g.key)}"><button data-act="game" data-k="${esc(g.key)}">${quickPic(g)}<span>${esc(g.name)}</span></button><button class="qgo ${doing(g)[0]}" data-act="${doing(g)[0]}" data-k="${esc(g.key)}" title="${doing(g)[2]}" aria-label="${doing(g)[2]} ${esc(g.name)}">${ic(doing(g)[1])}</button></div>`,
      )
      .join('')}</div>
    <button class="brand" data-act="nav" data-p="home">${art.logo(20, 'sl')}${art.NAME}</button>`;
  $('#side .quick').scrollTop = y;
  $('#titlebar').innerHTML = `<button class="tbtn" data-act="back" aria-label="Back" ${hist.length ? '' : 'disabled'}>${ic('back')}</button>
    <button class="find" data-act="palette">${ic('search')}<span>Search ${n0(games().length)} games</span><kbd>Ctrl K</kbd></button>
    <span class="grow"></span>
    ${running
      .filter(k => G[k])
      .slice(0, 1)
      .map(
        k =>
          `<button class="now" data-act="game" data-k="${esc(k)}"><i></i><span>${stuck.has(k) ? `${esc(G[k].name)} may be stuck` : `Playing ${esc(G[k].name)}`}</span></button><button class="nowstop" data-act="stop" data-k="${esc(k)}" title="Force stop this game" aria-label="Force stop ${esc(G[k].name)}">${ic('stop')}Stop</button>`,
      )
      .join('')}
    ${updBtn()}
    <button class="tbtn txt" data-act="nav" data-p="packs" title="Gems. Recycle spare cards to earn more.">${ic('gem')}${n0(sum.gems)}</button>
    <button class="tbtn" data-act="surprise" title="Pick something for me" aria-label="Pick something for me">${ic('dice')}</button>
    <button class="tbtn" data-act="refresh" title="Rescan both libraries" aria-label="Rescan both libraries">${ic('refresh')}</button>`;
}
function draw(keep) {
  if (!gate.signedIn()) return;
  const v = $('#view'),
    y = v.scrollTop;
  if (route.p !== 'chat') leaveChat();
  shell();
  v.innerHTML = (pages[route.p] || pages.home)();
  v.className = v.querySelector('.visit') ? 'p-profile' : 'p-' + route.p; // a profile fills the whole page
  v.scrollTop = keep ? y : 0;
  after[route.p]?.();
}
function go(p, o = {}, replace) {
  if (!replace) {
    hist.push(route);
    if (hist.length > 60) hist.shift();
  }
  route = { p, ...o };
  if (p !== 'profile') editing = null;
  draw();
}

// ---- pages ----
let editing = null,
  free = null;
// ---- your own status and your Steam friends ----
const NOW = { game: 'In a game', online: 'Online', away: 'Away', offline: 'Offline' };
const dot = s => `<i class="sd s-${s}" aria-hidden="true"></i>`;
const meTag = () => {
  const m = D.me || {};
  return NOW[m.state]
    ? `<span class="mest s-${m.state}" data-me data-tip="${esc(m.why)}">${dot(m.state)}<span>${esc(m.text)}</span></span>`
    : '<span data-me hidden></span>';
};
function gotMe(m) {
  if (!D) return;
  D.me = m;
  shell();
  document.querySelectorAll('[data-me]').forEach(e => {
    e.outerHTML = meTag();
  });
  const w = $('#fwhy');
  if (w) w.textContent = m.why;
}
let SF = { list: [], at: 0, error: '', loading: false },
  fq = '',
  ftab = 'all';
const byName = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
const face = f =>
  `<span class="fp-av s-${f.state}" style="--h:${hue(f.name)}"><span>${esc([...f.name][0] || '?').toUpperCase()}${friendPic(f)}</span>${dot(f.state)}</span>`;
const reach = f =>
  `<span class="fp-do"><button class="btn ico sm" data-act="chat" data-id="${esc(f.id)}" title="Message" aria-label="Message ${esc(f.name)}">${ic('chat')}</button><button class="btn ico sm" data-act="sfriend" data-id="${esc(f.id)}" data-w="profile" title="Steam profile" aria-label="Open ${esc(f.name)}’s Steam profile">${ic('user')}</button></span>`;
// Clicking somebody's name visits their Rovex profile. HERE: the friends who have one.
let HERE = {},
  SH = { state: 'off', error: '', at: 0 };
const VS = {};
const who = (f, note) =>
  `<button class="fp-n" data-act="visit" data-id="${esc(f.id)}" title="${HERE[f.id] ? 'Visit on Rovex' : 'View profile'}"><b>${esc(f.name)}</b>${note ? `<small>${note}</small>` : ''}${HERE[f.id] ? `<em class="fgc">${art.logo(13, 'fg' + f.id)}Level ${n0(HERE[f.id].level)}</em>` : ''}</button>`;
const LINKED = 'Visiting friends works while the Steam account you linked is signed in to Steam on this PC.';
function shareHtml() {
  const err = SH.error ? `<p class="fr-note">${esc(SH.error)}</p>` : '';
  if (SH.state === 'none') return `<p class="mut fsh">${LINKED}</p>`;
  if (SH.state === 'on')
    return `<p class="mut fsh">People on Rovex can visit your profile. <button class="lnk" data-act="visit" data-id="${esc(D.lib.steam.account)}">See what they see</button> <button class="lnk" data-act="shoff">Stop sharing</button></p>`;
  if (SH.state === 'paused')
    return '<p class="mut fsh">Your profile isn’t shared, so nobody can visit it. <button class="lnk" data-act="shon">Share it</button></p>';
  return err;
}
function gotShare(s) {
  const was = SH.state;
  SH = s;
  const e = $('#fsh');
  if (e) e.innerHTML = shareHtml();
  const q = $('#shset');
  if (q) q.innerHTML = shareSet();
  if (was !== s.state && ['on', 'paused'].includes(s.state)) {
    loadHere(true);
    if (route.p === 'visit') loadVisit(route.id, true);
  } else if (was !== s.state && route.p === 'visit') draw(true);
  if ($('#phset')) $('#phset').innerHTML = phoneSet();
}
// ---- Steam Chat ----
// Steam's own chat page sits on top of #chatbox. It covers anything drawn there, so it steps aside while a menu or dialog is open.
let SCH = { state: 'off', host: '' },
  chatOn = false,
  chatTo = null;
const chatSize = new ResizeObserver(() => placeChat());
const covered = () => inspecting() || !$('#overlay').hidden || !$('#palette').hidden || !!$('.menu');
function placeChat() {
  const e = $('#chatbox');
  if (route.p !== 'chat' || !e) return;
  if (covered()) return gc.call('chatHide').catch(() => {});
  const { x, y, width, height } = e.getBoundingClientRect();
  const id = chatTo;
  chatTo = null;
  chatOn = true;
  gc.call('chatPlace', { x, y, width, height }, id).then(gotChat).catch(fail);
}
function leaveChat() {
  chatSize.disconnect();
  if (!chatOn) return;
  chatOn = false;
  gc.call('chatHide', true).catch(() => {});
}
new MutationObserver(() => {
  if (route.p === 'chat' && D) placeChat();
}).observe(document.body, { childList: true, subtree: false });
for (const q of ['#overlay', '#palette'])
  new MutationObserver(() => {
    if (route.p === 'chat' && D) placeChat();
  }).observe($(q), { attributes: true, attributeFilter: ['hidden'] });
const chatTop = () =>
  `${SCH.host ? `<span class="chost" title="The page shown below">${ic('lock')}${esc(SCH.host)}</span>` : ''}${
    SCH.state === 'on' ? '<button class="btn" data-act="chatout">Sign out</button>' : ''
  }<button class="btn" data-act="chatreload">${ic('refresh')}Reload</button>${
    route.id ? `<button class="btn" data-act="sfriend" data-id="${esc(route.id)}" data-w="chat">Open in Steam</button>` : ''
  }`;
const chatNote = () =>
  SCH.state === 'signin'
    ? '<p class="fr-note calm">Sign in once on Steam’s own page below. Rovex never sees your password. The quickest way is to scan the QR code with the Steam app on your phone.</p>'
    : '';
const chatWait = () =>
  SCH.state === 'error'
    ? '<b>Couldn’t reach Steam Chat</b><p class="mut">Check your internet connection and try again.</p><button class="btn pri" data-act="chatreload">Try again</button>'
    : '<p class="mut">Opening Steam Chat</p>';
function gotChat(s) {
  SCH = s;
  if (route.p !== 'chat' || !$('#chatbox')) return;
  for (const [q, h] of [
    ['#chtop', chatTop()],
    ['#chnote', chatNote()],
    ['#chatbox', chatWait()],
  ])
    if ($(q).innerHTML !== h) $(q).innerHTML = h;
}

let hereAt = 0;
async function loadHere(force) {
  if (!SF.list.length || !['on', 'paused', 'error'].includes(SH.state) || (!force && Date.now() - hereAt < 240000)) return;
  hereAt = Date.now();
  try {
    HERE = await gc.call(
      'shareHere',
      SF.list.map(f => f.id),
    );
    redoFriends();
  } catch {
    hereAt = 0;
  }
}
async function loadVisit(id, force) {
  const v = VS[id];
  if (v?.busy || (!force && v?.got && Date.now() - v.got < 60000)) return;
  VS[id] = { ...v, busy: true };
  try {
    VS[id] = { data: await gc.call('visit', id), got: Date.now() };
  } catch (e) {
    VS[id] = { data: v?.data, error: e.message, got: v?.data ? Date.now() : 0 };
  }
  if (route.p === 'visit' && route.id === id) draw(true);
}
// Draws something as if the app belonged to the visited person, then puts everything back.
function as(v, id, fn) {
  const was = [D, S, sum, L, G];
  const own = G;
  D = { ...D, owner: v.creator };
  S = { ...v.state, settings: S.settings };
  sum = v.sum;
  L = v.games.map(g => (own[g.key] ? { ...g, art: own[g.key].art } : g));
  G = Object.fromEntries(L.map(g => [g.key, g]));
  V = v;
  try {
    return fn();
  } finally {
    [D, S, sum, L, G] = was;
    V = null;
  }
}
const hasShow = p => ({
  cards: allCards().length,
  grid: p.favGrid.length,
  recent: L.some(g => g.last),
  top: L.some(g => g.minutes),
  achievements: L.some(g => g.ach?.got),
  note: p.note,
  crafted: Object.keys(S.badges).length,
});
const nowTag = f =>
  `<span class="mest s-${f.state}">${dot(f.state)}<span>${f.state === 'game' ? `Playing ${esc(f.game || 'a game')}` : NOW[f.state]}</span></span>`;
const reachBtns = id =>
  `<button class="btn sm" data-act="chat" data-id="${esc(id)}">${ic('chat')}Message</button><button class="btn sm" data-act="sfriend" data-id="${esc(id)}" data-w="profile">${ic('user')}Steam profile</button>`;
const lookOf = p =>
  esc(
    Object.entries({ ...colors(p), '--grad': 'linear-gradient(120deg, var(--a), var(--b))', '--rs': 'calc(var(--r) * 0.65)' })
      .map(([k, x]) => `${k}:${x}`)
      .join(';'),
  );
// A Steam friend who isn't on Rovex: the look everybody starts with, and only what Steam shows about them.
function guestHtml(f) {
  const p = { ...DEF, name: f.name },
    t = by(art.titles, p.title);
  return `<div class="prof visit guest ${lookClass(p)}" style="${lookOf(p)}"><div class="pmain"><div class="pbg">${scene(p)}</div><div class="pin">
      <header class="phead glass">${avatarOf(p, friendPicBig(f), 148)}<div class="pi"><div class="pl">${styledName(p, 'h1')}</div>${nowTag(f)}<span class="ttl">${esc(t.name)}</span></div></header>
      <div class="vbar glass"><span>${esc(f.name)} isn’t sharing a Rovex profile yet, so this is the default one.</span><span class="acts">${reachBtns(f.id)}<button class="btn sm" data-act="invite">Copy the download link</button></span></div></div></div></div>`;
}
function visitHtml(id, v) {
  const f = SF.list.find(x => x.id === id),
    mine = id === D.lib.steam.account,
    face = v.picture ? (mine ? null : bigPic(f)) : null,
    file = v.picture && mine ? P().avatarFile : null;
  return as(v, id, () => {
    const p = { ...P(), name: v.state.profile.name, face, avatarFile: file },
      t = by(art.titles, p.title),
      has = hasShow(p);
    const about = [p.mood].filter(Boolean).map(esc).join('');
    return `<div class="prof visit ${lookClass(p)}" style="${lookOf(p)}"><div class="pmain"><div class="pbg">${scene(p)}</div><div class="pin">
      <header class="phead glass">${avatar(p, faceSize(p, 148))}<div class="pi"><div class="pl">${styledName(p, 'h1')}${creator(p)}</div>${f ? nowTag(f) : ''}${t && t.id !== 'none' ? `<span class="ttl">${esc(t.name)}</span>` : ''}${p.tagline ? `<p class="tag">${esc(p.tagline)}</p>` : ''}${about ? `<p class="mut">${about}</p>` : ''}${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}</div>
        <div class="plv">${levelMark(sum.level, 84)}<div><b>Level ${n0(sum.level)}</b><small>${sum.max ? 'Max level' : `${n0(sum.into)} of ${n0(sum.need)} XP`}</small>${bar(sum.into, sum.need)}</div>${years() ? `<div class="psv">${serviceBadge(92)}</div>` : ''}</div></header>
      <div class="vbar glass"><span>${mine ? 'This is what other people see.' : `You’re visiting ${esc(p.name)}.`} <small>Updated ${ago(v.at / 1000).toLowerCase()}</small></span>${mine ? '<button class="btn sm" data-act="nav" data-p="profile">Back to my profile</button>' : `<span class="acts">${reachBtns(id)}</span>`}</div>
      <div class="shows">${p.showcases
        .filter(s => !(s in has) || has[s])
        .map(s => show[s]?.(p))
        .filter(Boolean)
        .join('')}</div></div></div></div>`;
  });
}
function topHtml() {
  const n = s => SF.list.filter(f => f.state === s).length;
  if (SF.error || !SF.list.length) return '';
  const gc = SF.list.filter(f => HERE[f.id]).length;
  return `<div class="ftabs" role="tablist">${[
    ['all', 'All', SF.list.length],
    ['game', 'Playing', n('game')],
    ['online', 'Online', n('online')],
    ['offline', 'Offline', n('offline')],
    ...(gc ? [['gc', 'On Rovex', gc]] : []),
  ]
    .map(
      ([v, t, c]) =>
        `<button role="tab" data-act="ftab" data-v="${v}" aria-selected="${ftab === v}">${['all', 'gc'].includes(v) ? '' : dot(v)}${t}<em>${c}</em></button>`,
    )
    .join('')}</div>`;
}
function steamHtml() {
  if (!SF.at && !SF.error) return '<p class="mut">Getting your friends from Steam</p>';
  const q = fq.trim().toLowerCase(),
    l = SF.list
      .filter(f => (ftab !== 'gc' || HERE[f.id]) && (!q || f.name.toLowerCase().includes(q) || f.game.toLowerCase().includes(q)))
      .sort(byName);
  const mine = Object.fromEntries(L.filter(g => g.kind === 'game').map(g => [g.name.toLowerCase(), g]));
  const note = SF.error
    ? `<p class="fr-note">${esc(SF.error)}${SF.list.length ? ' Showing the last saved list without online status.' : ''}</p>`
    : '';
  if (SF.error)
    return (
      note +
      (l.length ? `<div class="fp-grid">${l.map(f => `<div class="fp">${face(f)}${who(f, '')}${reach(f)}</div>`).join('')}</div>` : '')
    );
  const big = f => {
    const g = mine[f.game.toLowerCase()];
    return `<div class="fp-play" style="--h:${hue(f.game || f.name)}">${g ? pic([...g.art.hero, ...g.art.head], 'fp-bg') : ''}<div class="fp-in">${face(f)}${who(f, `Playing ${esc(f.game || 'a game')}`)}</div><div class="fp-ft">${g ? `<button class="btn sm" data-act="game" data-k="${esc(g.key)}">View game</button>` : '<span></span>'}${reach(f)}</div></div>`;
  };
  const small = f => `<div class="fp ${f.state}">${face(f)}${who(f, NOW[f.state])}${reach(f)}</div>`;
  const part = (s, t, how, cls) => {
    const x = l.filter(f => f.state === s);
    return x.length && (ftab === 'all' || ftab === 'gc' || ftab === s)
      ? `<section aria-label="${t}"><h3>${t} <em>${x.length}</em></h3><div class="${cls}">${x.map(how).join('')}</div></section>`
      : '';
  };
  const body =
    part('game', 'Playing now', big, 'fp-big') +
    part('online', 'Online', small, 'fp-grid') +
    part('offline', 'Offline', small, 'fp-grid low');
  return (
    body ||
    `<p class="mut">${q ? 'No friends match that.' : !SF.list.length ? 'No friends on this Steam account yet.' : { game: 'Nobody is in a game right now.', online: 'Nobody is online right now.', offline: 'Everyone is online.' }[ftab]}</p>`
  );
}
function redoFriends() {
  const e = $('#sfl');
  if (e) {
    e.innerHTML = steamHtml();
    $('#sft').innerHTML = topHtml();
  }
}
// One failed request must not leave the list empty: try again soon, then less often. After a good load, refresh every 5 minutes.
let sfBusy = false,
  sfTimer = null,
  sfFails = 0;
async function loadFriends() {
  if (sfBusy) return;
  sfBusy = true;
  SF.loading = true;
  try {
    const r = await gc.call('steamFriends');
    SF = { error: '', ...r, loading: false };
  } catch (e) {
    SF = { ...SF, error: e.message, loading: false };
  } finally {
    sfBusy = false;
  }
  sfFails = SF.error ? sfFails + 1 : 0;
  clearTimeout(sfTimer);
  sfTimer = setTimeout(loadFriends, SF.error ? [10000, 30000, 90000][sfFails - 1] || 300000 : 300000);
  if (D) {
    redoFriends();
    shell();
    loadHere();
  }
}
setInterval(() => {
  if (route.p === 'friends' && !document.hidden) loadFriends();
}, 60000);
// ---- achievements ----
// AC: totals for every game. AG: the full list of the games looked at so far.
let AC = { games: {}, left: 0, xbox: { games: {}, left: 0 } },
  acTab = 'all',
  acq = '',
  acTimer = null;
const AG = {},
  AE = {}, // why a list couldn't be loaded
  agBusy = new Set(),
  shownHidden = new Set();
let agTab = 'all',
  agSort = 'new',
  agq = '',
  agGroup = '';
const day = t => new Date(t * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const pctText = p => (p === null || p === undefined ? '' : `${p < 1 ? p.toFixed(1) : Math.round(p)}% of players have this`);
const rare = a => a.pct !== null && a.pct !== undefined && a.pct < 10;
const achPic = (a, got) =>
  `<span class="ai ${got ? '' : 'off'} ${got && rare(a) ? 'rare' : ''}">${ic('cup')}${pic([got ? a.icon : a.gray || a.icon])}</span>`;
const about = g => (g.xbox ? AC.xbox.games[g.xbox] : g.store === 'steam' ? AC.games[g.id] : null);
const achGames = () => games().filter(g => g.ach?.total);
const share = g => Math.floor((g.ach.got / g.ach.total) * 100);

function achRow(g, a) {
  const id = g.key + '|' + a.id,
    secret = a.hidden && !a.got && !shownHidden.has(id);
  const side = a.got
    ? `<b>Unlocked</b><small>${a.at ? day(a.at) : ''}</small>`
    : `<b>${ic('lock')}Locked</b>${a.max > 1 && a.now ? `<small>${n0(a.now)} of ${n0(a.max)}</small>${bar(a.now, a.max)}` : ''}`;
  return `<li class="ach ${a.got ? 'got' : ''}">${achPic(a, a.got)}<div class="an"><b>${esc(a.name)}</b><p>${
    secret
      ? `Hidden until you unlock it. <button class="lnk" data-act="achshow" data-id="${esc(id)}" aria-label="Show what ${esc(a.name)} is">Show</button>`
      : esc(a.desc)
  }</p><small class="${rare(a) ? 'rr' : ''}">${[(rare(a) ? 'Rare: ' : '') + pctText(a.pct), a.score ? `${a.score} G` : ''].filter(Boolean).join(' · ')}</small></div><div class="as">${side}</div></li>`;
}
const achSorts = {
  new: ['Newest and easiest', (a, b) => (a.got ? b.at - a.at : (b.pct || 0) - (a.pct || 0))],
  rare: ['Rarest first', (a, b) => (a.pct ?? 101) - (b.pct ?? 101)],
  name: ['Name', (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' })],
  game: ['Game’s own order', () => 0],
};
const from = g => (g.xbox ? 'Xbox' : 'Steam');
function achListHtml() {
  const g = G[route.k],
    d = AG[route.k];
  if (!g) return '';
  if (!d)
    return `<p class="mut">${agBusy.has(route.k) ? `Getting the list from ${from(g)}` : esc(AE[route.k] || 'The list couldn’t be loaded. Press Refresh to try again.')}</p>`;
  if (!d.items.length) return `<p class="mut">This game has no achievements on ${from(g)}.</p>`;
  const q = agq.trim().toLowerCase();
  const fits = a =>
    (agTab === 'all' || (agTab === 'got') === a.got) &&
    (!agGroup || String(a.group) === agGroup) &&
    (!q || a.name.toLowerCase().includes(q) || ((a.got || !a.hidden) && a.desc.toLowerCase().includes(q)));
  const l = d.items.filter(fits).sort(achSorts[agSort][1]);
  const part = (t, x) =>
    x.length ? `<section><h3>${t} <em>${x.length}</em></h3><ul class="alist">${x.map(a => achRow(g, a)).join('')}</ul></section>` : '';
  const got = l.filter(a => a.got),
    not = l.filter(a => !a.got);
  return (
    part('Unlocked', got) + part('Locked', not) ||
    `<p class="mut">${q ? 'No achievements match that.' : agTab === 'got' ? 'Nothing unlocked here yet.' : 'Nothing left to unlock here.'}</p>`
  );
}
function achTopHtml() {
  const d = AG[route.k],
    g = G[route.k];
  if (!g || !d?.items.length) return '';
  const got = d.items.filter(a => a.got).length,
    n = d.items.length;
  const notes = [
    d.error && `${d.error} Showing the last saved list.`,
    d.private &&
      'Steam isn’t sharing your unlocks, so some may be missing. In Steam, open Edit Profile, then Privacy Settings, and set Game details to Public.',
  ].filter(Boolean);
  return `<section class="panel ahero"><div class="apc" style="--v:${got / n}"><b>${Math.floor((got / n) * 100)}%</b></div><div class="gr"><b>${got === n ? 'All achievements unlocked' : `${n0(got)} of ${n0(n)} unlocked`}</b><small>${got === n ? `All ${n0(n)} are yours` : `${n0(n - got)} left to go`}${d.at ? `. Checked ${ago(d.at / 1000).toLowerCase()} at ${new Date(d.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''}</small>${bar(got, n)}</div></section>
    ${notes.map(x => `<p class="fr-note">${esc(x)}</p>`).join('')}
    <div class="tools"><div class="seg">${[
      ['all', 'All', n],
      ['got', 'Unlocked', got],
      ['not', 'Locked', n - got],
    ]
      .map(([v, t, c]) => `<button data-act="agtab" data-v="${v}" aria-pressed="${agTab === v}">${t} ${n0(c)}</button>`)
      .join('')}</div><span class="grow"></span>${
      d.groups.length > 1
        ? `<label class="sel"><span class="vh">Part of the game</span><select data-ag="group"><option value="">Whole game</option>${d.groups.map(x => `<option value="${x.id}" ${agGroup === String(x.id) ? 'selected' : ''}>${esc(x.name || 'Main game')}</option>`).join('')}</select></label>`
        : ''
    }<label class="sel"><span class="vh">Sort by</span><select data-ag="sort">${Object.entries(achSorts)
      .map(([v, [t]]) => `<option value="${v}" ${agSort === v ? 'selected' : ''}>${t}</option>`)
      .join('')}</select></label></div>`;
}
function redoAch() {
  if (route.p === 'ach' && $('#agl')) {
    $('#agt').innerHTML = achTopHtml();
    $('#agl').innerHTML = achListHtml();
  } else if (route.p === 'game' && $('#gach')) $('#gach').outerHTML = gameAch(G[route.k]);
}
// Shows the saved list at once, then asks Steam for the current one.
async function loadAch(k, force) {
  const g = G[k];
  if (!(g?.store === 'steam' || g?.xbox) || agBusy.has(k)) return;
  if (!force && AG[k] && Date.now() - AG[k].at < 60000) return;
  agBusy.add(k);
  try {
    if (!AG[k]) {
      const s = await gc.call('achSaved', k);
      if (s) {
        AG[k] = s;
        if (route.k === k) redoAch();
      }
    }
    if (force || !AG[k] || Date.now() - AG[k].at > 60000) AG[k] = await gc.call('achLoad', k);
    delete AE[k];
  } catch (e) {
    AE[k] = e.message;
    if (force) toast(esc(e.message), 'bad');
  } finally {
    agBusy.delete(k);
    if (route.k === k) redoAch();
  }
}
const typedAch = g =>
  `<section class="panel" id="gach"><div class="rh"><h2>${prize(g)}</h2><button class="lnk" data-act="typeedit" data-k="${esc(g.key)}">Update</button></div>${
    g.ach
      ? `<p class="mut">${g.ach.got === g.ach.total ? 'You have every one of them.' : `${n0(g.ach.got)} so far, ${n0(g.ach.total - g.ach.got)} to go.`}</p>${bar(g.ach.got, g.ach.total)}`
      : '<p class="mut">Add how many you have to see how far you are.</p>'
  }</section>`;
// The part on a game's own page: the newest unlocks and what is closest.
function gameAch(g) {
  const d = AG[g?.key];
  if (g?.typed) return typedAch(g);
  if (!g || !(g.store === 'steam' || g.xbox) || g.kind !== 'game' || (d ? !d.items.length : !g.ach)) return '<div id="gach" hidden></div>';
  const all = d?.items || [],
    got = all.filter(a => a.got).sort(achSorts.new[1]),
    next = all.filter(a => !a.got).sort((a, b) => (b.max ? b.now / b.max : 0) - (a.max ? a.now / a.max : 0) || (b.pct || 0) - (a.pct || 0));
  const n = d ? all.length : g.ach.total,
    have = d ? got.length : g.ach.got;
  return `<section class="panel" id="gach"><div class="rh"><h2>Achievements</h2><button class="lnk" data-act="ach" data-k="${esc(g.key)}">See all ${n0(n)}</button></div><p class="mut">${have === n ? 'You have every one of them.' : `${n0(have)} unlocked, ${n0(n - have)} locked.`}</p>${bar(have, n)}
    ${
      got.length
        ? `<div class="aicons">${got
            .slice(0, 9)
            .map(
              a =>
                `<span data-tip="${esc(`${a.name}${a.desc ? ': ' + a.desc : ''}`)}">${achPic(a, true)}<span class="vh">${esc(a.name)}</span></span>`,
            )
            .join('')}${got.length > 9 ? `<em>+${n0(got.length - 9)}</em>` : ''}</div>`
        : ''
    }
    ${
      next.length
        ? `<h3>Next up</h3><ul class="alist">${next
            .slice(0, 3)
            .map(a => achRow(g, a))
            .join('')}</ul>`
        : ''
    }</section>`;
}
async function loadAll() {
  try {
    AC = await gc.call('achAll');
    if (route.p === 'achievements') redoAll();
  } catch {
    /* the totals already on screen stay */
  }
}
function redoAll() {
  if (!$('#acl')) return;
  const f = document.activeElement?.closest('#act button,#acl button'),
    where =
      f &&
      `${f.closest('#act') ? '#act' : '#acl'} [data-act="${f.dataset.act}"]${f.dataset.k ? `[data-k="${f.dataset.k}"]` : `[data-v="${f.dataset.v}"]`}`;
  $('#act').innerHTML = allTopHtml();
  $('#acl').innerHTML = allListHtml();
  if (where) $(where)?.focus({ preventScroll: true });
}
function allTopHtml() {
  const l = achGames(),
    got = l.reduce((a, g) => a + g.ach.got, 0),
    tot = l.reduce((a, g) => a + g.ach.total, 0),
    begun = l.filter(g => g.ach.got),
    done = begun.filter(g => g.ach.got >= g.ach.total).length,
    rares = l.reduce((a, g) => a + (about(g)?.rare || 0), 0);
  const all = games().filter(g => g.store === 'steam').length;
  const recent = l
    .flatMap(g => (about(g)?.recent || []).map(a => ({ g, a })))
    .sort((x, y) => y.a.at - x.a.at)
    .slice(0, 12);
  const box = (v, t) => `<div class="panel stt"><b>${v}</b><small>${t}</small></div>`;
  return `${AC.left ? `<p class="fr-note calm">Getting your lists from Steam: ${n0(Math.max(0, all - AC.left))} of ${n0(all)} games. This happens in the background, and it waits while you play.</p>` : ''}${AC.xbox.left ? `<p class="fr-note calm">Getting your lists from Xbox: ${plural(AC.xbox.left, 'game')} to go.</p>` : ''}
    <div class="stts">${box(n0(got), `unlocked of ${n0(tot)}`)}${box(n0(done), done === 1 ? 'game at 100%' : 'games at 100%')}${box(begun.length ? Math.floor((begun.reduce((a, g) => a + g.ach.got / g.ach.total, 0) / begun.length) * 100) + '%' : '0%', 'average in games you’ve started')}${box(n0(rares), 'rare ones, held by under 10% of players')}</div>
    ${recent.length ? `<section class="row"><div class="rh"><h2>Latest unlocks</h2></div><div class="arec">${recent.map(({ g, a }) => `<button class="panel" data-act="ach" data-k="${esc(g.key)}">${achPic(a, true)}<span class="an"><b>${esc(a.name)}</b><small>${esc(g.name)}</small><small>${day(a.at)}</small></span></button>`).join('')}</div></section>` : ''}`;
}
const acTabs = {
  all: ['All games', () => true],
  part: ['In progress', g => g.ach.got && g.ach.got < g.ach.total],
  done: ['Complete', g => g.ach.got >= g.ach.total],
  none: ['Not started', g => !g.ach.got],
};
function allListHtml() {
  const q = acq.trim().toLowerCase(),
    all = achGames();
  const l = all
    .filter(g => acTabs[acTab][1](g) && (!q || g.name.toLowerCase().includes(q)))
    .sort((a, b) => !!b.ach.got - !!a.ach.got || b.last - a.last || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  return `<div class="tools"><div class="seg">${Object.entries(acTabs)
    .map(([v, [t, f]]) => `<button data-act="actab" data-v="${v}" aria-pressed="${acTab === v}">${t} ${n0(all.filter(f).length)}</button>`)
    .join('')}</div></div>${
    l.length
      ? `<div class="sets">${l
          .map(
            g =>
              `<button class="panel sett agame ${g.ach.got >= g.ach.total ? 'full' : ''}" data-act="${g.typed ? 'game' : 'ach'}" data-k="${esc(g.key)}"><span class="stc">${pic([...g.art.head, ...g.art.hero])}</span><b>${esc(g.name)}</b>${bar(g.ach.got, g.ach.total)}<small>${n0(g.ach.got)} of ${n0(g.ach.total)}<span>${share(g)}%</span></small></button>`,
          )
          .join('')}</div>`
      : `<p class="mut">${q ? 'No games match that.' : 'No games here yet.'}</p>`
  }`;
}
// Sent whenever a game's achievements were read again. fresh holds anything unlocked just now.
function gotAch({ k, ach, fresh }) {
  const g = G[k];
  if (!g) return;
  g.ach = ach;
  if (fresh.length) {
    snd.unlock();
    for (const a of fresh.slice(0, 3))
      toast(
        `${achPic({ ...a }, true)}<span><small>Achievement unlocked</small><b>${esc(a.name)}</b><small>${esc(a.desc || g.name)}</small></span>`,
        'ach-t',
        9000,
      );
    if (fresh.length > 3) toast(`And <b>${plural(fresh.length - 3, 'more achievement')}</b> in ${esc(g.name)}`, '', 9000);
  }
  if (AG[k] && !agBusy.has(k))
    gc.call('achSaved', k)
      .then(d => {
        if (d) AG[k] = d;
        if (route.k === k) redoAch();
      })
      .catch(() => {});
  // While the whole library is being filled in this arrives every couple of seconds, so the big page is only redrawn now and then.
  if (route.p !== 'achievements') return;
  if (fresh.length) loadAll();
  else
    acTimer =
      acTimer ||
      setTimeout(() => {
        acTimer = null;
        loadAll();
      }, 8000);
}
const pages = {
  visit() {
    const v = VS[route.id],
      f = SF.list.find(x => x.id === route.id),
      n = esc(f?.name || 'This person');
    if (v?.data) return visitHtml(route.id, v.data);
    const steam = `<div class="acts mid"><button class="btn" data-act="nav" data-p="friends">Back to friends</button>${f ? `<button class="btn" data-act="sfriend" data-id="${esc(f.id)}" data-w="profile">Open Steam profile</button>` : ''}</div>`;
    if (SH.state === 'none') return empty(n, LINKED, steam);
    if (SH.state === 'off') return empty('Visiting isn’t ready yet', 'This copy of Rovex isn’t connected to the profile service.', steam);
    if (v?.error)
      return empty(
        'Couldn’t load this profile',
        esc(v.error),
        `<div class="acts mid"><button class="btn pri" data-act="visit" data-id="${esc(route.id)}">Try again</button></div>`,
      );
    if (!v?.got) return empty(n, 'Getting their profile', '');
    if (f && route.id !== D.lib.steam.account) return guestHtml(f);
    return route.id === D.lib.steam.account
      ? empty('Your profile isn’t online yet', 'It’s sent within a minute of turning sharing on.', steam)
      : empty(
          `${n} isn’t here yet`,
          'They need a Rovex account with Steam linked, and sharing turned on.',
          `<div class="acts mid"><button class="btn pri" data-act="invite">Copy the download link</button></div>${steam}`,
        );
  },
  achievements() {
    return `<div class="fhead"><h1>Achievements</h1><div class="acts"><label class="inp">${ic('search')}<input id="acq" value="${esc(acq)}" placeholder="Find a game" aria-label="Find a game"></label></div></div><div id="act">${allTopHtml()}</div><div id="acl">${allListHtml()}</div><p class="mut epn">${withXbox() ? 'Steam and Xbox share' : 'Steam shares'} achievements with Rovex${L.some(g => g.store === 'epic') ? ', but Epic doesn’t' : ''}. For other console games you type in the numbers.${S.xbox?.id || !XB.ready ? '' : ' <button class="lnk" data-act="consoles">Link your Xbox account</button>'}</p>`;
  },
  ach() {
    const g = G[route.k];
    if (!g) return empty('Game not found', 'It may have been removed from your library.', '');
    return `<div class="fhead"><h1>${esc(g.name)}</h1><div class="acts"><label class="inp">${ic('search')}<input id="agq" value="${esc(agq)}" placeholder="Find an achievement" aria-label="Find an achievement"></label><button class="btn" data-act="game" data-k="${esc(g.key)}">Game page</button><button class="btn" data-act="achload" data-k="${esc(g.key)}">${ic('refresh')}Refresh</button></div></div><div id="agt">${achTopHtml()}</div><div id="agl">${achListHtml()}</div>`;
  },
  chat() {
    return `<div class="fhead"><h1>Steam Chat</h1><div class="acts" id="chtop">${chatTop()}</div></div><div id="chnote">${chatNote()}</div><div id="chatbox">${chatWait()}</div>`;
  },
  friends() {
    const p = P();
    return `<div class="fhead"><h1>Friends</h1><div class="acts"><label class="inp">${ic('search')}<input id="fq" value="${esc(fq)}" placeholder="Find a friend or game" aria-label="Find a friend or game"></label><button class="btn" data-act="chat">${ic('chat')}Steam Chat</button><button class="btn" data-act="sfload">${ic('refresh')}Refresh</button></div></div>
      <section class="panel fme" aria-label="You">${avatar(p, 64)}<div class="fp-n"><b>${esc(p.name)}</b>${meTag()}<small id="fwhy">${esc(D.me?.why || '')}</small></div><button class="btn" data-act="nav" data-p="profile">View profile</button></section>
      <div id="fsh">${shareHtml()}</div><div id="sft">${topHtml()}</div><div id="sfl">${steamHtml()}</div>`;
  },
  home() {
    const g = games();
    const recent = g.filter(x => x.last).sort((a, b) => b.last - a.last);
    const hero = recent.find(x => x.installed) || recent[0] || g[0];
    if (!hero)
      return empty(
        'No games found yet',
        'Install and sign in to Steam, the Epic Games Launcher or another game service on this PC, then rescan.',
        '<button class="btn pri" data-act="refresh">Rescan</button><button class="btn" data-act="addgame">Add a game</button>',
      );
    const inst = g.filter(x => x.installed).sort((a, b) => b.last - a.last);
    const back = g
      .filter(x => !started(x))
      .sort((a, b) => (b.review || b.meta) - (a.review || a.meta))
      .slice(0, 24);
    return `<section class="hero">${pic([...hero.art.hero, ...hero.art.head], 'hbg')}<div class="hs"></div><div class="hc">${hero.art.logo.length ? `<div class="hl">${pic(hero.art.logo)}</div>` : ''}<h1 class="${hero.art.logo.length ? 'vh' : ''}">${esc(hero.name)}</h1><p>${hrs(hero.minutes)} played. Last session ${ago(hero.last).toLowerCase()}.</p><div class="acts">${playBtn(hero)}<button class="btn" data-act="game" data-k="${esc(hero.key)}">Details</button></div></div></section>
    <div class="trio">
      <button class="panel tcard" data-act="nav" data-p="packs"><span class="tci">${ic('pack')}</span><span><b>${n0(sum.totalPacks)}</b><small>booster ${sum.totalPacks === 1 ? 'pack' : 'packs'} ready to open</small></span></button>
      <button class="panel tcard" data-act="nav" data-p="profile">${levelMark(sum.level, 54)}<span class="gr"><b>Level ${n0(sum.level)}</b><small>${sum.max ? 'Max level reached' : `${n0(sum.need - sum.into)} XP to level ${n0(sum.level + 1)}`}</small>${bar(sum.into, sum.need)}</span></button>
      <button class="panel tcard" data-act="daily" ${sum.dailyReady ? '' : 'disabled'}><span class="tci">${ic('gift')}</span><span><b>${sum.dailyReady ? 'Daily drop' : 'Claimed'}</b><small>${sum.dailyReady ? 'A free pack and 10 gems' : 'Next drop tomorrow'}</small></span></button>
    </div>
    ${row('Jump back in', recent.filter(x => x !== hero).slice(0, 16))}
    ${row('Installed', inst, `<button class="lnk" data-act="nav" data-p="installed">See all ${inst.length}</button>`)}
    <div id="free">${freeHtml()}</div>
    ${row(
      'Favorites',
      g.filter(x => meta(x.key).fav),
    )}
    ${row('Highly rated, never played', back, '<button class="lnk" data-act="backlog">See the backlog</button>')}`;
  },
  library() {
    const genres = [...new Set(L.flatMap(g => g.genres))].sort();
    const all = L.filter(g => !meta(g.key).hidden && (F.kind === 'all' || (F.kind === 'game' ? g.kind === 'game' : g.kind !== 'game')));
    const seg = (k, l) =>
      `<div class="seg" role="group">${l.map(([v, t]) => `<button data-act="filter" data-f="${k}" data-v="${v}" aria-pressed="${F[k] === v}">${t}</button>`).join('')}</div>`;
    const sel = (k, name, l) =>
      `<label class="sel"><span class="vh">${name}</span><select data-f="${k}"><option value="">${name}</option>${l.map(([v, t]) => `<option value="${esc(v)}" ${F[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    const from = storesIn(L);
    if (F.store !== 'all' && !from.some(([s]) => s === F.store)) F.store = 'all';
    return `<div class="ph"><h1>${F.inst === 'yes' ? 'Installed games' : 'Library'}</h1><span id="count"></span><span class="grow"></span><button class="btn" data-act="addgame">Add a game</button></div>
    <div class="tools">
      <label class="inp">${ic('search')}<input id="q" type="search" placeholder="Filter by name" value="${esc(F.q)}" aria-label="Filter by name"></label>
      ${seg('inst', [
        ['all', `All ${n0(all.length)}`],
        ['yes', `Installed ${n0(all.filter(g => g.installed).length)}`],
        ['no', 'Not installed'],
      ])}
      ${
        from.length < 4
          ? seg('store', [['all', 'All services'], ...from.map(([s]) => [s, STORES[s][0]])])
          : `<label class="sel"><span class="vh">Service</span><select data-f="store"><option value="all">All services</option>${from.map(([s, n]) => `<option value="${s}" ${F.store === s ? 'selected' : ''}>${STORES[s][1]} (${n0(n)})</option>`).join('')}</select></label>`
      }
      <span class="grow"></span>
      <label class="sel"><span class="vh">Sort by</span><select data-sort>${SORTS.map(([v, t]) => `<option value="${v}" ${set('sort') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <button class="btn ico" data-act="flip" title="Reverse order" aria-label="Reverse order">${ic(isDesc() ? 'down' : 'up')}</button>
      <button class="btn ico" data-act="viewmode" title="Switch between grid and list" aria-label="Switch between grid and list">${ic(set('view') === 'grid' ? 'list' : 'lib')}</button>
    </div>
    <div class="tools sub">
      ${sel(
        'genre',
        'Any genre',
        genres.map(g => [g, g]),
      )}${sel('played', 'Played or not', [
        ['no', 'Never played'],
        ['yes', 'Played'],
        ['ten', 'Over 10 hours'],
        ['hundred', 'Over 100 hours'],
      ])}
      ${sel('status', 'Any status', STATUS)}${sel('coll', 'Any collection', [['fav', 'Favorites'], ...S.collections.map(c => [c.id, c.name])])}
      <label class="sel"><span class="vh">Type</span><select data-f="kind">${[
        ['game', 'Games only'],
        ['other', 'Software and demos'],
        ['all', 'Everything'],
      ]
        .map(([v, t]) => `<option value="${v}" ${F.kind === v ? 'selected' : ''}>${t}</option>`)
        .join('')}</select></label>
      <button class="lnk" data-act="clear">Clear filters</button><span class="grow"></span>
      ${set('view') === 'grid' ? `<label class="rng">Cover size<input type="range" min="110" max="260" value="${set('tile')}" data-tile></label>` : ''}
    </div><div id="grid"></div>`;
  },
  game() {
    const g = G[route.k];
    if (!g) return empty('Game not found', 'It may have been removed from your library.', '');
    const m = meta(g.key),
      c = S.cards[g.key] || [],
      f = S.foils[g.key] || [],
      seen = S.seen[g.key] || 0,
      lvl = S.badges[g.key] || 0,
      pk = sum.packs[g.key] || 0;
    const next = g.minutes < 30 ? 30 - g.minutes : 60 - ((g.minutes - 30) % 60);
    const fact = (t, v) => (v ? `<div><dt>${t}</dt><dd>${v}</dd></div>` : '');
    return `<section class="hero gh" style="--h:${hue(g.name)}">${banner(g)}<div class="hc">${g.art.logo.length ? `<div class="hl">${pic(g.art.logo)}</div>` : ''}<h1 class="${g.art.logo.length ? 'vh' : ''}">${esc(g.name)}</h1></div></section>
    <div class="gbar panel">${playBtn(g)}<button class="btn ico ${m.fav ? 'lit' : ''}" data-act="fav" data-k="${esc(g.key)}" aria-pressed="${!!m.fav}" aria-label="Favorite" title="Favorite">${ic('heart')}</button><button class="btn ico" data-act="menu" data-k="${esc(g.key)}" aria-label="More actions" title="More actions">${ic('more')}</button>
      <div class="gs"><div><small>Playtime</small><b>${playtime(g)}</b></div><div><small>Last played</small><b>${lastPlayed(g)}</b></div>${g.ach ? `<div class="ga"><small>${prize(g)}</small><b>${g.ach.got} of ${g.ach.total}</b>${bar(g.ach.got, g.ach.total)}</div>` : ''}${g.installed && g.size ? `<div><small>On disk</small><b>${size(g.size)}</b></div>` : ''}${g.update ? '<div><small>Update</small><b>Available</b></div>' : ''}</div></div>
    ${stuck.has(g.key) ? `<section class="panel stuck"><h2>Running, but no window has opened</h2><p class="mut">${storeOf(g)[1]} started the game, but it hasn’t put anything on screen. Stop it and press Play again. If that doesn’t help, restart your PC, then check the game’s files.</p><div class="acts"><button class="btn" data-act="go" data-w="verify" data-k="${esc(g.key)}">${ic('check')}Verify game files</button></div></section>` : ''}
    <div class="two"><div>
      ${
        g.kind === 'game'
          ? `<section class="panel"><div class="rh"><h2>Trading cards</h2><span class="mut lvb">${lvl ? `Badge level ${lvl} of 5${setBadge(g, 74)}` : 'No badge yet'}</span></div>
        <div class="cset">${art.cardSet.map(i => card(g.key, i, { count: c[i], off: !c[i] })).join('')}</div>
        <p class="mut">${art.cardSet.filter(i => seen & (1 << i)).length} of 5 found. ${g.typed ? 'Hours you type in don’t give packs, but you can buy them and get them from daily drops.' : `Next pack after ${plural(next, 'more minute')} of play.`}</p>
        <div class="acts"><button class="btn pri" data-act="open" data-k="${esc(g.key)}" ${pk ? '' : 'disabled'}>${ic('pack')}${pk ? `Open a pack (${n0(pk)} ready)` : 'No packs ready'}</button>${pk > 1 ? `<button class="btn" data-act="openmany" data-k="${esc(g.key)}">Open all ${n0(pk)}</button>` : ''}<button class="btn" data-act="craft" data-k="${esc(g.key)}" ${lvl < 5 && art.cardSet.every(i => c[i]) ? '' : 'disabled'}>Craft badge</button><button class="btn" data-act="buy" data-k="${esc(g.key)}" ${sum.gems >= sum.packCost ? '' : 'disabled'}>${ic('gem')}Buy a pack for ${sum.packCost}</button></div></section>
        ${foilSet(g, f)}`
          : ''
      }
      ${gameAch(g)}
      <section class="panel"><h2>Your notes</h2><textarea id="notes" data-k="${esc(g.key)}" maxlength="4000" placeholder="Builds, passwords for doors, where you left off…" aria-label="Your notes">${esc(m.notes)}</textarea></section>
    </div><aside>
      <section class="panel"><h2>Progress</h2><div class="chips">${STATUS.map(([v, t]) => `<button data-act="status" data-k="${esc(g.key)}" data-v="${v}" aria-pressed="${m.status === v}">${t}</button>`).join('')}</div><div class="stars" role="group" aria-label="Your rating">${[1, 2, 3, 4, 5].map(i => `<button data-act="rate" data-k="${esc(g.key)}" data-v="${i}" class="${(m.rating || 0) >= i ? 'on' : ''}" aria-label="${i} out of 5">${ic('star')}</button>`).join('')}</div></section>
      <section class="panel"><div class="rh"><h2>Collections</h2><button class="lnk" data-act="newcoll" data-k="${esc(g.key)}">New</button></div>${S.collections.length ? `<div class="chips">${S.collections.map(x => `<button data-act="incoll" data-k="${esc(g.key)}" data-c="${esc(x.id)}" aria-pressed="${x.games.includes(g.key)}">${esc(x.name)}</button>`).join('')}</div>` : '<p class="mut">Group games however you like.</p>'}</section>
      <section class="panel"><h2>Details</h2><dl>${fact('Service', storeOf(g)[1])}${fact('Gamerscore', g.score && `${n0(g.score)} G`)}${fact('Developer', esc(g.dev))}${fact('Released', g.release && new Date(g.release * 1000).getFullYear())}${fact('Added', g.added && new Date(g.added * 1000).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }))}${fact('Genres', esc(g.genres.join(', ')))}${fact('Steam reviews', g.review && g.review + '% positive')}${fact('Metacritic', g.meta)}${fact('Controller', g.pad && (g.pad === 'full' ? 'Full support' : 'Partial support'))}${fact('Folder', g.dir && `<span class="path">${esc(g.dir)}</span>`)}</dl></section>
    </aside></div>`;
  },
  packs() {
    const l = games()
      .filter(g => sum.packs[g.key])
      .sort((a, b) => sum.packs[b.key] - sum.packs[a.key]);
    return `<div class="ph"><h1>Booster packs</h1></div>
    <section class="panel split"><div><h2>${sum.totalPacks ? `${n0(sum.totalPacks)} packs waiting` : 'All caught up'}</h2><p class="mut">Every game pays out from its total playtime: one pack at 30 minutes, then another for each hour after that. Hours you type in for console games don’t count for this. Each pack holds three cards, and every card is XP. About 1 in 50 is a foil, which goes into the game’s foil set.</p></div>
      <div class="acts"><button class="btn pri big" data-act="openall" ${sum.totalPacks ? '' : 'disabled'}>Open everything</button><button class="btn" data-act="daily" ${sum.dailyReady ? '' : 'disabled'}>${ic('gift')}${sum.dailyReady ? 'Claim daily drop' : 'Daily drop claimed'}</button></div></section>
    <section class="panel split"><div><h2>${ic('gem')} ${n0(sum.gems)} gems</h2><p class="mut">${sum.extras.cards ? `You have ${plural(sum.extras.cards, 'spare card')} worth ${n0(sum.extras.gems)} gems. Cards you still need for badges are never touched.` : 'Spare cards turn into gems. Gems buy packs for any game, from that game’s page.'}</p></div><div class="acts"><button class="btn" data-act="recycle" ${sum.extras.cards ? '' : 'disabled'}>Recycle spares</button></div></section>
    <div class="packs">${l
      .slice(0, 120)
      .map(
        g =>
          `<button class="pbtn" data-act="open" data-k="${esc(g.key)}">${packArt(g)}<b>${esc(g.name)}</b><small>${plural(sum.packs[g.key], 'pack')}</small></button>`,
      )
      .join('')}</div>${l.length > 120 ? `<p class="mut">And ${l.length - 120} more games. “Open everything” includes them all.</p>` : ''}`;
  },
  cards() {
    const t = route.t || 'games';
    const keys = Object.keys(S.seen).filter(k => G[k]);
    const bits = k => art.cardSet.filter(i => S.seen[k] & (1 << i)).length,
      shiny = k => art.cardSet.filter(i => S.foils[k]?.[i]).length;
    const l = keys.sort(
      (a, b) =>
        sum.craftable.includes(b) - sum.craftable.includes(a) ||
        (S.badges[b] || 0) - (S.badges[a] || 0) ||
        shiny(b) - shiny(a) ||
        bits(b) - bits(a) ||
        G[b].minutes - G[a].minutes,
    );
    return (
      `<div class="ph"><h1>Cards & badges</h1></div><div class="tools"><div class="seg"><button data-act="tab" data-v="games" aria-pressed="${t === 'games'}">Card sets</button><button data-act="tab" data-v="badges" aria-pressed="${t === 'badges'}">Account badges</button></div>${t === 'badges' ? `<div class="seg">${BFILTER.map(([v, n]) => `<button data-act="bshow" data-v="${v}" aria-pressed="${bshow === v}">${n}</button>`).join('')}</div>` : ''}<span class="grow"></span>${sum.craftable.length ? `<button class="btn pri" data-act="craft">Craft all ${sum.craftable.length} ready badges</button>` : ''}</div>` +
      (t === 'badges'
        ? accountBadges()
        : l.length
          ? `<div class="sets">${l
              .slice(0, 150)
              .map(k => {
                const g = G[k],
                  c = S.cards[k] || [];
                return `<button class="panel sett ${sum.craftable.includes(k) ? 'ready' : ''}" data-act="game" data-k="${esc(k)}"><span class="stc">${pic([...g.art.head, ...g.art.hero])}</span><b>${esc(g.name)}</b><span class="pips">${art.cardSet.map(i => `<i class="r${[0, 0, 1, 1, 2, 3][i]} ${c[i] ? 'has' : S.seen[k] & (1 << i) ? 'was' : ''}"></i>`).join('')}</span><small>${sum.craftable.includes(k) ? 'Ready to craft' : `${bits(k)} of 5${shiny(k) ? `, ${plural(shiny(k), 'foil')}` : ' found'}`}</small>${S.badges[k] || S.foilSets[k] ? setBadge(g, 58, !!S.foilSets[k]) : ''}</button>`;
              })
              .join('')}</div>`
          : empty(
              'No cards yet',
              'Open your first booster pack to start a set.',
              '<button class="btn pri" data-act="nav" data-p="packs">Go to packs</button>',
            ))
    );
  },
  profile() {
    const p = P();
    const t = by(art.titles, p.title);
    return `<div class="prof ${lookClass(p)} ${editing ? 'ed' : ''}"><div class="pmain" style="${lookOf(p)}">${p.everywhere ? '' : `<div class="pbg">${scene(p)}</div>`}<div class="pin">
      <header class="phead glass">${avatar(p, faceSize(p, 148))}<div class="pi"><div class="pl">${styledName(p, 'h1')}${creator(p)}</div>${meTag()}${t && t.id !== 'none' ? `<span class="ttl">${esc(t.name)}</span>` : ''}${p.tagline ? `<p class="tag">${esc(p.tagline)}</p>` : ''}${p.mood || p.location ? `<p class="mut">${[p.mood, p.location].filter(Boolean).map(esc).join(' · ')}</p>` : ''}${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}</div>
        <div class="plv">${levelMark(sum.level, 84)}<div><b>Level ${n0(sum.level)}</b><small>${sum.max ? 'Max level' : `${n0(sum.into)} of ${n0(sum.need)} XP`}</small>${bar(sum.into, sum.need)}</div>${years() ? `<div class="psv">${serviceBadge(92)}</div>` : ''}${editing ? '' : `<button class="btn" data-act="edit">${ic('brush')}Customize</button>`}</div></header>
      <div class="shows">${p.showcases
        .map(s => show[s]?.(p))
        .filter(Boolean)
        .join('')}</div></div></div>${editing ? editor(p) : ''}</div>`;
  },
  stats() {
    const g = games(),
      pl = g.filter(x => x.minutes),
      tot = pl.reduce((a, x) => a + x.minutes, 0),
      never = g.filter(x => !started(x)).length;
    const gen = {};
    for (const x of pl) for (const y of x.genres) gen[y] = (gen[y] || 0) + x.minutes;
    const yr = {};
    for (const x of g)
      if (x.release) {
        const y = Math.floor(new Date(x.release * 1000).getFullYear() / 5) * 5;
        yr[y] = (yr[y] || 0) + 1;
      }
    const st = s => pl.filter(x => x.store === s).reduce((a, x) => a + x.minutes, 0);
    const disk = L.reduce((a, x) => a + x.size, 0);
    return `<div class="ph"><h1>Stats</h1></div><div class="tiles">${[
      ['Total playtime', hrs(tot), `${(tot / 1440).toFixed(0)} full days`],
      [
        'Games owned',
        n0(g.length),
        storesIn(g)
          .slice(0, 3)
          .map(([s, n]) => `${n0(n)} ${STORES[s][0]}`)
          .join(', '),
      ],
      ['Never played', n0(never), `${Math.round((never / (g.length || 1)) * 100)}% of the library`],
      ['On disk', size(disk) || '0 GB', plural(L.filter(x => x.installed).length, 'install')],
    ]
      .map(([a, b, c]) => `<div class="panel stt"><small>${a}</small><b>${b}</b><span>${c}</span></div>`)
      .join('')}</div>
    <div class="charts">${chart(
      'Most played',
      'Hours, all time',
      pl
        .sort((a, b) => b.minutes - a.minutes)
        .slice(0, 10)
        .map(x => [x.name, x.minutes / 60, 'h', x.key]),
    )}${chart(
      'Hours by genre',
      'A game counts toward every genre it is tagged with',
      Object.entries(gen)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([a, b]) => [a, b / 60, 'h']),
    )}
    ${chart(
      'Hours by service',
      '',
      storesIn(pl)
        .map(([s]) => [STORES[s][1], st(s) / 60, 'h'])
        .sort((a, b) => b[1] - a[1]),
    )}${chart(
      'Games by release year',
      withXbox() ? 'Only Steam and Xbox share release dates' : 'Only Steam shares release dates',
      Object.entries(yr)
        .sort((a, b) => a[0] - b[0])
        .map(([y, c]) => [`${y} to ${String(+y + 4).slice(2)}`, c, c === 1 ? 'game' : 'games']),
    )}</div>`;
  },
  settings() {
    const tg = (k, t, d) =>
      `<label class="tog"><span><b>${t}</b><small>${d}</small></span><input type="checkbox" role="switch" data-set="${k}" ${set(k) ? 'checked' : ''}></label>`;
    const hid = L.filter(g => meta(g.key).hidden);
    const st = D.lib.steam,
      ep = D.lib.epic;
    const c = s => L.filter(g => g.store === s && g.kind === 'game').length;
    return `<div class="ph"><h1>Settings</h1></div><div class="two even"><div>
      ${gate.section()}
      <section class="panel"><div class="rh"><h2>Game services</h2><button class="btn" data-act="refresh">${ic('refresh')}Rescan</button></div>
        <div class="lk"><span class="st steam">Steam</span><span>${st.found ? `${n0(c('steam'))} games${st.name ? `, signed in as ${esc(st.name)}` : ''}` : 'Steam was not found on this PC'}</span></div>
        <div class="lk"><span class="st epic">Epic</span><span>${ep.linked ? `${n0(c('epic'))} games` : ep.found ? 'Open the Epic Games Launcher once and sign in, then rescan' : 'The Epic Games Launcher was not found on this PC'}</span></div>
        ${st.unnamed ? `<p class="mut">${plural(st.unnamed, 'played Steam title')} no longer ${st.unnamed === 1 ? 'has' : 'have'} a public name (usually test builds or delisted games) and ${st.unnamed === 1 ? 'is' : 'are'} left out.</p>` : ''}
        ${services()}
        <p class="mut">Your games are read from files the launchers keep on this PC. Rovex never asks for their passwords. Only Steam${withXbox() ? ', Epic and a linked Xbox account' : ' and Epic'} share playtime, so for the others it counts while you play.</p>
        <div class="acts"><button class="btn" data-act="addgame">Add a game yourself</button></div></section>
      <section class="panel" id="cons" tabindex="-1">${consolesSet()}</section>
      <section class="panel"><h2>Appearance</h2><div class="modes" role="group" aria-label="Appearance">${[
        ['auto', 'Automatic'],
        ['light', 'Light'],
        ['dark', 'Dark'],
      ]
        .map(([v, t]) => `<button data-act="mode" data-v="${v}" aria-pressed="${set('mode') === v}"><i class="m-${v}"></i>${t}</button>`)
        .join(
          '',
        )}</div><p class="mut">Automatic follows this PC: Windows Settings, Personalization, Colors. Your phone has its own setting.</p></section>
      <section class="panel"><h2>Behavior</h2>${tg('motion', 'Animations', 'Moving backgrounds and card effects')}${tg('sound', 'Sounds', 'Opening, pack and level-up sounds')}${tg('tray', 'Keep running in the tray', 'Closing the window hides it instead')}${tg('startup', 'Start with Windows', 'Opens when you sign in')}${tg('freeGames', 'Show free Epic games', 'Checks Epic’s public giveaway list')}</section>
      <section class="panel" id="ovset"><h2>In-game overlay</h2>${tg('overlay', 'Use it while you play', 'Friends, chat, achievements, notes and the web on top of your game')}${tg('overlayHint', 'Show the keys when a game starts', 'A small note in the corner for a few seconds')}
        ${keyPick('overlayKeys', 'Keys')}${keyPick('overlaySteam', 'Keys in Steam games')}
        <p class="mut">Steam’s own overlay uses Shift+Tab in Steam games. To use it for Rovex there too, turn Steam’s overlay off in Steam under Settings, In Game. If a game doesn’t show the overlay, set it to borderless or windowed.</p></section></div><div>
      ${SH.state === 'off' ? '' : `<section class="panel"><h2>Sharing</h2><div id="shset">${shareSet()}</div>${tg('share', 'Let people visit my profile', 'Anyone signed in to Rovex can see it. Turning this off deletes the online copy')}${tg('shareGames', 'Include my games', 'Playtime, achievements and cards from your games. Always left out if your Steam game details are private')}<p class="mut">Never shared: notes, ratings, hidden games, your location and pictures from your PC.</p></section>`}
      ${SH.state === 'off' ? '' : `<section class="panel"><h2>iPhone app</h2><div id="phset">${phoneSet()}</div></section>`}
      <section class="panel"><h2>Backup</h2><p class="mut">Saves your profile, cards, badges, notes and collections to one file.</p><div class="acts"><button class="btn" data-act="backup">Save a backup</button><button class="btn" data-act="restore">Restore</button></div></section>
      <section class="panel"><h2>Hidden games</h2>${hid.length ? hid.map(g => `<div class="lk"><span class="gr">${esc(g.name)}</span><button class="lnk" data-act="hide" data-k="${esc(g.key)}">Show again</button></div>`).join('') : '<p class="mut">Nothing hidden. Right-click any game to hide it.</p>'}</section>
      <section class="panel about">${art.logo(56, 'ab')}<div><b>Rovex ${esc(D.version)}</b><p class="mut">All your games. One fluid vertex.</p><p class="mut">A personal launcher, called Gaming Center before version 1.17.0. Not affiliated with Valve, Epic Games, Microsoft, Sony or any other game service.</p><p class="mut" id="updt" role="status">${updText()}</p><div id="updb" class="acts">${updAct()}</div></div></section></div></div>
      <section class="panel wide"><h2>Opening animation</h2>${tg('intro', 'Play when the app starts', 'Click or press a key to skip it')}<p class="mut">Pick one to use it and see it play.</p><div class="ipicks" id="ipicks">${introPicks()}</div></section>
      <section class="panel clog" id="clog" tabindex="-1"><h2>Change log</h2>${changeLog()}</section>`;
  },
};
// ---- the in-game overlay ----
const KEYS = ['Shift+Tab', 'Shift+F1', 'Shift+F2', 'Ctrl+Shift+G', 'Ctrl+Shift+Space'];
const keyPick = (k, t) =>
  `<label class="tog"><span><b>${t}</b></span><span class="sel"><select data-keys="${k}">${KEYS.map(x => `<option ${set(k) === x ? 'selected' : ''}>${x}</option>`).join('')}</select></span></label>`;
// ---- consoles ----
let XB = { ready: false, on: false, name: '', wait: false, busy: false, error: '', at: 0, left: 0 };
// Whether Xbox sync has a part in this copy of the app. Without it, Xbox games can still be typed in.
const withXbox = () => XB.ready || !!S.xbox?.id;
function consolesSet() {
  const x = S.xbox || {},
    n = L.filter(g => g.xbox).length,
    mine = s => L.filter(g => g.typed && g.store === s).length,
    b = (act, t, c = '') => `<button class="btn ${c}" data-act="${act}">${t}</button>`,
    adding = (s, what) =>
      `<div class="lk"><span class="st ${s}">${STORES[s][0]}</span><span class="gr">${mine(s) ? `${plural(mine(s), 'game')} added by you` : `Add your games with their hours and ${what}.`}</span></div>`,
    add = (s, t) => `<button class="btn" data-act="typeadd" data-on="${s}">${t}</button>`;
  const time = XB.at && new Date(XB.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const [note, acts] = XB.wait
    ? ['Finish signing in on Microsoft’s page in your browser.', b('xbcancel', 'Cancel')]
    : !x.id
      ? [
          `See your Xbox games, achievements and playtime here.${mine('xbox') ? ` ${plural(mine('xbox'), 'game')} added by you.` : ''}`,
          b('xbconnect', 'Sign in to Xbox', 'pri'),
        ]
      : [
          `${esc(x.name)}: ${plural(n, 'game')}, ${n0(x.score || 0)} Gamerscore${XB.busy ? '. Checking now' : time ? `. Checked at ${time}` : ''}${XB.left ? `. ${plural(XB.left, 'achievement list')} to go` : ''}`,
          XB.on
            ? `${b('xbcheck', 'Check now')}${b('xboff', 'Unlink')}`
            : `${XB.ready ? b('xbconnect', 'Sign in here too', 'pri') : ''}${b('xboff', 'Unlink')}`,
        ];
  return `<h2>Consoles</h2>${XB.error ? `<p class="fr-note">${esc(XB.error)}</p>` : ''}
    ${withXbox() ? `<div class="lk"><span class="st xbox">Xbox</span><span class="gr">${note}</span></div>` : adding('xbox', 'achievements')}<div class="acts">${withXbox() ? acts : ''}${add('xbox', 'Add an Xbox game')}</div>
    ${x.id && !XB.on && !XB.wait ? '<p class="mut">This PC shows what your other PC last saw. Sign in here too to keep it up to date from this one.</p>' : ''}${x.id && offNow().includes('xbox') ? '<p class="mut">Xbox is turned off under Game services, so its games are hidden.</p>' : ''}
    ${adding('psn', 'trophies')}<div class="acts">${add('psn', 'Add a PlayStation game')}</div>
    <p class="mut">${
      withXbox()
        ? 'You sign in to Xbox on Microsoft’s own page, so Rovex never sees your password. Sony has no official way for other apps to read your games, so PlayStation is typed in by hand.'
        : 'These games are typed in by hand, so update their numbers whenever you like. They count toward your stats and badges.'
    }</p>`;
}
function gotXbox(s) {
  const left = XB.left;
  XB = s;
  if (!D || !gate.signedIn()) return;
  if ($('#cons')) $('#cons').innerHTML = consolesSet();
  if (route.p === 'achievements' && left !== s.left) loadAll();
}
// Adds or changes a typed console game. What was typed stays when something isn't right.
function typedForm(k, store) {
  const g = k && G[k],
    ps = (g ? g.store : store) === 'psn',
    [title, got, all, where] = ps
      ? [
          'Add a PlayStation game',
          'Trophies earned',
          'Trophies in the game',
          'Your PlayStation shows hours and trophies on your profile there.',
        ]
      : [
          'Add an Xbox game',
          'Achievements unlocked',
          'Achievements in the game',
          'Your Xbox and the Xbox phone app show hours and achievements on your profile.',
        ],
    v = (x, y) => (x ? esc(x) : y || ''),
    day = g?.last ? new Date(g.last * 1000) : null,
    iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const f = (name, t, more, val) => `<label class="fld"><span>${t}</span><input name="${name}" value="${val}" ${more}></label>`;
  modal(
    `<h2>${g ? 'Update this game' : title}</h2><form id="typed" novalidate>${f('name', 'Name', 'maxlength="80" autocomplete="off" autofocus', v(g?.name))}<div class="duo">${f('hours', 'Hours played', 'inputmode="decimal" autocomplete="off" placeholder="0"', g?.minutes ? Math.round(g.minutes / 6) / 10 : '')}${f('last', 'Last played', `type="date" max="${iso(new Date())}"`, day ? iso(day) : '')}${f('got', got, 'inputmode="numeric" autocomplete="off" placeholder="0"', v(g?.ach?.got))}${f('total', all, 'inputmode="numeric" autocomplete="off" placeholder="0"', v(g?.ach?.total))}</div><p class="ferr" role="alert" hidden></p><p class="mut">${g ? '' : 'Type its full name and Rovex looks for its official cover, banner and icon. '}${where} Only the name is needed.</p><div class="acts mid"><button class="btn pri">${g ? 'Save' : 'Add game'}</button><button type="button" class="btn" data-act="close">Cancel</button></div></form>`,
    'small',
  );
  $('#typed').onsubmit = async e => {
    e.preventDefault();
    const err = $('.ferr'),
      go_ = $('#typed .pri'),
      form = Object.fromEntries(new FormData(e.target));
    for (const x of ['hours', 'got', 'total'])
      form[x] = form[x]
        .trim()
        .replace(/^(\d+),(\d{1,2})$/, '$1.$2')
        .replace(/,/g, '');
    go_.disabled = true;
    try {
      const key = await gc.call(...(g ? ['typedEdit', k, form] : ['typedAdd', store, form]));
      closeModal();
      toast(g ? `<b>${esc(form.name)}</b> was updated.` : `<b>${esc(form.name)}</b> is in your library.`);
      if (route.p === 'game' && route.k === key) draw(true);
      else go('game', { k: key });
    } catch (x) {
      err.textContent = x.message;
      err.hidden = false;
      go_.disabled = false;
    }
  };
}
const offNow = () =>
  String(set('noServices') || '')
    .split(',')
    .filter(Boolean);
function services() {
  const off = offNow();
  return (D.lib.services || [])
    .map(({ id, found }) => {
      // Xbox games that were only played on a console are counted under Consoles.
      const l = L.filter(g => g.store === id && !((g.xbox || g.typed) && !g.installed)),
        [tag, name] = STORES[id],
        no = off.includes(id);
      const note = no
        ? 'Turned off'
        : l.length
          ? `${plural(l.length, 'game')}${found ? '' : ', none on this PC'}`
          : found
            ? 'Found, but no games are installed'
            : 'Not found on this PC';
      return `<div class="lk"><span class="st ${id}">${tag}</span><span class="gr">${note}</span>${no ? '' : `<button class="lnk" data-act="svc" data-v="${id}" aria-label="${found ? 'Open' : 'Get'} ${name}">${found ? 'Open' : 'Get it'}</button>`}${found || l.length || no ? `<button class="lnk" data-act="svcoff" data-v="${id}" aria-label="Turn ${no ? 'on' : 'off'} ${name}">Turn ${no ? 'on' : 'off'}</button>` : ''}</div>`;
    })
    .join('');
}
const empty = (t, d, a) => `<div class="empty">${art.logo(72, 'em')}<h2>${t}</h2><p class="mut">${d}</p>${a}</div>`;
const playBtn = g =>
  g.typed
    ? `<button class="btn pri big" data-act="typeedit" data-k="${esc(g.key)}">${ic('brush')}Update hours and ${prize(g).toLowerCase()}</button>`
    : g.away
      ? `<span class="away">${ic('cup')}On your Xbox</span>`
      : isRun(g.key)
        ? `<button class="btn halt big" data-act="stop" data-k="${esc(g.key)}">${ic('stop')}Stop</button>`
        : starting.has(g.key)
          ? `<button class="btn pri big wait" disabled>${ic('refresh')}Starting</button>`
          : `<button class="btn pri big" data-act="${g.installed ? 'play' : 'install'}" data-k="${esc(g.key)}">${ic(g.installed ? 'play' : 'disk')}${g.installed ? 'Play' : 'Install'}</button>`;
const packArt = g =>
  `<span class="pack" style="--h:${hue(g.name)}">${pic([...g.art.cap, ...g.art.head])}<i class="crimp"></i><i class="crimp bt"></i><span class="plg">${art.logo(26, 'pk')}</span></span>`;
const freeHtml = () =>
  set('freeGames') && free?.length
    ? `<section class="row"><div class="rh"><h2>Free on Epic</h2></div><div class="strip wide">${free.map(f => `<button class="fcard" data-act="freegame" data-s="${esc(f.slug)}"><span class="fi">${pic([f.img])}</span><b>${esc(f.title)}</b><small>${f.free ? `Free until ${new Date(f.until).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : `Starts ${new Date(f.until).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}</small></button>`).join('')}</div></section>`
    : '';
function chart(t, d, rows) {
  if (!rows.length) return '';
  const m = Math.max(...rows.map(r => r[1]), 1);
  return `<section class="panel chart"><h2>${t}</h2>${d ? `<p class="mut">${d}</p>` : ''}<div class="hb">${rows.map(([n, v, u, k]) => `<${k ? `button data-act="game" data-k="${esc(k)}"` : 'div'} class="hr" data-tip="${esc(`${n}: ${n0(v)} ${u}`)}"><span class="hn">${esc(n)}</span><span class="ht"><i style="width:${(v / m) * 100}%"></i></span><span class="hv">${n0(v)}</span></${k ? 'button' : 'div'}>`).join('')}</div></section>`;
}

const shareSet = () =>
  `${SH.error ? `<p class="fr-note">${esc(SH.error)}</p>` : ''}<p class="mut">${{ on: `Your profile is online.${SH.at ? ` Last sent ${ago(SH.at / 1000).toLowerCase()}.` : ''}`, paused: 'Your profile isn’t online.', none: LINKED, wait: 'Checking.', error: 'It will try again by itself.' }[SH.state]}</p>`;
// ---- the phone app ----
let PH = { on: false, phones: [], code: '', until: 0, error: '', at: 0, address: '' };
function phoneSet() {
  if (SH.state === 'none') return '<p class="mut">This works while the Steam account you linked is signed in to Steam on this PC.</p>';
  const err = PH.error ? `<p class="fr-note">${esc(PH.error)}</p>` : '';
  if (PH.code)
    return `${err}<div class="phn"><img src="img/phone-qr.png" alt="Code to scan with your iPhone’s camera" width="148" height="148"><ol><li>Scan this with your iPhone’s camera, or open <b class="sel-t">${esc(PH.address.replace('https://', ''))}</b> in Safari.</li><li>In Safari, tap Share, then <b>Add to Home Screen</b>.</li><li>Open Rovex from your Home Screen and type this code:</li></ol></div><p class="phc" aria-label="Code ${esc(PH.code.split('').join(' '))}">${esc(PH.code.slice(0, 4))}<i></i>${esc(PH.code.slice(4))}</p><p class="mut">The code works once, until ${new Date(PH.until).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}. Only type it into your own phone.</p>`;
  if (PH.on && PH.phones.length)
    return `${err}<p class="mut">${plural(PH.phones.length, 'phone')} connected.${PH.at ? ` Last change sent ${ago(PH.at / 1000).toLowerCase()} at ${new Date(PH.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}.` : ''} New playtime is sent while Rovex is open on this PC.</p><div class="acts"><button class="btn" data-act="phconnect">Connect another phone</button><button class="btn" data-act="phoff">Disconnect</button></div>`;
  return `${err}<p class="mut">See your games, playtime, achievements and friends on your iPhone. This puts a private copy of your library, notes and friends list online that only your own phone can open. Disconnecting deletes it.</p><div class="acts"><button class="btn pri" data-act="phconnect">Connect a phone</button></div>`;
}
function gotPhone(s) {
  if (s.joined) toast('Your phone is connected', 'good');
  PH = s;
  const e = $('#phset');
  if (e) e.innerHTML = phoneSet();
}

// ---- library filtering and sorting ----
const STATUS = [
  ['playing', 'Playing'],
  ['backlog', 'Backlog'],
  ['beaten', 'Beaten'],
  ['shelved', 'Shelved'],
];
const SORTS = [
  ['last', 'Recently played'],
  ['name', 'Name'],
  ['minutes', 'Playtime'],
  ['size', 'Size on disk'],
  ['installed', 'Installed first'],
  ['release', 'Release date'],
  ['review', 'Review score'],
  ['ach', 'Achievements'],
  ['packs', 'Packs ready'],
  ['rating', 'Your rating'],
];
const isDesc = () => F.desc ?? set('sort') !== 'name';
function filtered() {
  const q = F.q.trim().toLowerCase(),
    s = set('sort'),
    d = isDesc() ? -1 : 1;
  const coll = F.coll && F.coll !== 'fav' && S.collections.find(c => c.id === F.coll);
  const val = {
    last: g => g.last,
    minutes: g => g.minutes,
    size: g => g.size,
    installed: g => +g.installed,
    release: g => g.release,
    review: g => g.review || g.meta,
    ach: g => (g.ach ? g.ach.got / g.ach.total : 0),
    packs: g => sum.packs[g.key] || 0,
    rating: g => meta(g.key).rating || 0,
  }[s];
  const nm = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' });
  return L.filter(g => {
    const m = meta(g.key);
    return (
      !m.hidden &&
      (!q || g.name.toLowerCase().includes(q)) &&
      (F.store === 'all' || g.store === F.store) &&
      (F.inst === 'all' || g.installed === (F.inst === 'yes')) &&
      (F.kind === 'all' || (g.kind === 'game') === (F.kind === 'game')) &&
      (!F.genre || g.genres.includes(F.genre)) &&
      (!F.status || m.status === F.status) &&
      (!F.coll || (F.coll === 'fav' ? m.fav : coll?.games.includes(g.key))) &&
      (!F.played || { no: !started(g), yes: started(g), ten: g.minutes >= 600, hundred: g.minutes >= 6000 }[F.played])
    );
  }).sort((a, b) => (val ? d * (val(a) - val(b)) || nm(a, b) : d * nm(a, b)));
}
function grid() {
  const l = filtered();
  const total = l.reduce((a, g) => a + g.size, 0);
  $('#count').textContent =
    `${plural(l.length, F.kind === 'game' ? 'game' : 'title')}${F.inst === 'yes' && total ? `, ${size(total)} on disk` : ''}`;
  $('#grid').innerHTML = !l.length
    ? empty('Nothing matches', 'Try removing a filter.', '<button class="btn" data-act="clear">Clear filters</button>')
    : set('view') === 'grid'
      ? `<div class="grid">${l.map(tile).join('')}</div>`
      : `<div class="list">${l.map(g => `<div class="li" data-menu="${esc(g.key)}"><button data-act="game" data-k="${esc(g.key)}"><span class="lc">${pic([...g.art.head, ...g.art.cap])}</span><b>${esc(g.name)}</b>${storeTag(g)}<span>${playtime(g)}</span><span>${ago(g.last)}</span><span>${g.installed ? size(g.size) || 'Installed' : ''}</span></button>${g.away ? `<button class="btn sm" data-act="game" data-k="${esc(g.key)}">Details</button>` : `<button class="btn sm ${isRun(g.key) ? 'halt' : ''}" data-act="${doing(g)[0]}" data-k="${esc(g.key)}">${doing(g)[2]}</button>`}</div>`).join('')}</div>`;
}
const after = {
  library: grid,
  visit() {
    loadVisit(route.id);
    // Games you own open their own page; the rest are only for looking at.
    document.querySelectorAll('.visit [data-act=game]').forEach(b => {
      if (G[b.dataset.k]) b.title = 'You have this game too';
      else {
        b.removeAttribute('data-act');
        b.disabled = true;
      }
    });
  },
  achievements: loadAll,
  ach: () => loadAch(route.k),
  game: () => loadAch(route.k),
  chat() {
    chatSize.disconnect();
    chatSize.observe($('#chatbox'));
  },
  friends: () => {
    if (!SF.loading && Date.now() - SF.at > 30000) loadFriends();
  },
  home() {
    if (free === null && set('freeGames')) {
      free = [];
      gc.call('freeGames')
        .then(f => {
          free = f;
          const e = $('#free');
          if (e) e.innerHTML = freeHtml();
        })
        .catch(() => {});
    }
  },
};

// ---- profile showcases ----
const sc = (t, b, c = '') => `<section class="glass sc ${c}"><h2>${t}</h2>${b}</section>`;
// The foils of a game are a set of their own.
function foilSet(g, f) {
  const got = art.cardSet.filter(i => f[i]).length,
    ready = sum.foilReady.includes(g.key);
  return `<section class="panel fset"><div class="rh"><h2>Foil set</h2><span class="mut lvb">${S.foilSets[g.key] ? `Foil badge earned${setBadge(g, 74, true)}` : `${got} of 5 found`}</span></div>
        <div class="cset">${art.cardSet.map(i => card(g.key, i, { count: f[i], foil: true, off: !f[i] })).join('')}</div>
        <p class="mut">Foils come from the same packs, about 1 in every 50 cards. You won’t get the same foil twice until you have all five. ${S.foilSets[g.key] ? 'You have the foil badge, and the foils are yours to keep.' : 'A full set earns the foil badge and 1,000 XP, and you keep the cards.'}</p>
        ${ready ? `<div class="acts"><button class="btn pri" data-act="craft" data-k="${esc(g.key)}">Get the foil badge</button></div>` : ''}</section>`;
}
const allCards = () => {
  const o = [];
  for (const src of ['foils', 'cards'])
    for (const [k, a] of Object.entries(S[src]))
      if (G[k])
        a.forEach((n, i) => {
          if (n && art.cardSet.includes(i))
            o.push({ k, i, foil: src === 'foils', n, v: [5, 5, 10, 10, 25, 100][i] * (src === 'foils' ? 3 : 1) });
        });
  return o.sort((a, b) => b.v - a.v || G[b.k].minutes - G[a.k].minutes);
};
const show = {
  favorite(p) {
    const g = G[p.favGame] || games().sort((a, b) => b.minutes - a.minutes)[0];
    return g
      ? `<section class="glass sc favg wide">${banner(g)}<button data-act="game" data-k="${esc(g.key)}"><small>Favorite game</small>${g.art.logo.length ? `<span class="hl">${pic(g.art.logo)}</span>` : `<b>${esc(g.name)}</b>`}<span>${playtime(g)} played${g.ach ? `, ${g.ach.got} of ${g.ach.total} achievements` : ''}</span></button></section>`
      : '';
  },
  stats() {
    const g = games(),
      m = V ? V.stats.minutes : g.reduce((a, x) => a + x.minutes, 0);
    return sc(
      'Player stats',
      `<div class="ps">${[
        [n0(V ? V.stats.games : g.length), 'games'],
        [n0(m / 60), 'hours'],
        [n0(S.totals.cards), 'cards found'],
        [n0(S.totals.crafted), 'badges crafted'],
      ]
        .map(([a, b]) => `<div><b>${a}</b><small>${b}</small></div>`)
        .join('')}</div>`,
    );
  },
  badges() {
    return sc(
      'Badges',
      badgeRow(sum.badges, 84, 12, b => `data-tip="${esc(`${b.name} (${badgeLine(b)}): ${badgeNote(b)}`)}"`),
    );
  },
  cards() {
    const l = allCards().slice(0, 5);
    return sc(
      'Rarest cards',
      l.length
        ? `<div class="crow">${l.map(x => card(x.k, x.i, { foil: x.foil, count: x.n })).join('')}</div>`
        : '<p class="mut">Open some booster packs to fill this.</p>',
      'wide',
    );
  },
  grid(p) {
    const l = (p.favGrid.length ? p.favGrid.map(k => G[k]) : games().filter(g => meta(g.key).fav)).filter(Boolean).slice(0, 6);
    return sc(
      'Game shelf',
      l.length
        ? `<div class="shelf">${l.map(g => `<button data-act="game" data-k="${esc(g.key)}" aria-label="${esc(g.name)}">${cap(g)}</button>`).join('')}</div>`
        : '<p class="mut">Favorite some games and they will line up here.</p>',
      'wide',
    );
  },
  recent() {
    return sc(
      'Recently played',
      mini(
        games()
          .filter(g => g.last)
          .sort((a, b) => b.last - a.last)
          .slice(0, 5),
        g => ago(g.last),
      ),
    );
  },
  top() {
    return sc(
      'Most played',
      mini(
        games()
          .filter(g => g.minutes)
          .sort((a, b) => b.minutes - a.minutes)
          .slice(0, 5),
        g => playtime(g),
      ),
    );
  },
  achievements() {
    const l = games()
      .filter(g => g.ach?.got)
      .sort((a, b) => b.ach.got / b.ach.total - a.ach.got / a.ach.total)
      .slice(0, 5);
    return sc('Achievements', l.length ? mini(l, g => `${g.ach.got} of ${g.ach.total}`) : '<p class="mut">No achievement data yet.</p>');
  },
  note(p) {
    return sc(
      esc(p.noteTitle || 'About me'),
      `<p class="bio">${esc(p.note) || '<span class="mut">Write anything here from Customize.</span>'}</p>`,
    );
  },
  crafted() {
    const l = [
      ...Object.keys(S.foilSets).map(k => [k, 0, true]),
      ...Object.entries(S.badges)
        .filter(([, v]) => v)
        .sort((a, b) => b[1] - a[1]),
    ]
      .filter(([k]) => G[k])
      .slice(0, 5);
    return sc(
      'Crafted badges',
      l.length
        ? `<div class="brow">${l.map(([k, n, foil]) => `<span data-tip="${esc(`${G[k].name}: ${foil ? 'foil set' : `level ${n}`}`)}">${setBadge(G[k], 96, foil)}</span>`).join('')}</div>`
        : '<p class="mut">Complete a set of five cards to craft one.</p>',
    );
  },
};
const mini = (l, f) =>
  `<div class="mini">${l.map(g => `<button data-act="game" data-k="${esc(g.key)}"><span class="lc">${pic([...g.art.head, ...g.art.cap])}</span><b>${esc(g.name)}</b><small>${f(g)}</small></button>`).join('')}</div>`;

// ---- profile editor ----
function editor(p) {
  const y = years();
  const body = editBody(editing, {
    pc: true,
    p,
    level: sum.level,
    owner: D.owner,
    games: games().sort((a, b) => a.name.localeCompare(b.name)),
    avatar,
    tag: creator,
    service: y
      ? `<div class="lockd">${serviceBadge(58)}<span><b>${plural(y.years, 'year')}</b><small>${ic('lock')}Counts up with your Steam account. This can’t be edited.</small></span></div>`
      : `<p class="mut">${{ ok: 'Your badge appears once your Steam account is a year old.', hidden: 'Steam isn’t sharing your join date. In Steam, set My Profile to Public under Edit Profile, Privacy Settings, then restart Rovex.', none: 'Sign in to Steam on this PC to get this badge.' }[D.service] || 'Getting your join date from Steam.'}</p>`,
  });
  return `<aside class="editor"><div class="etabs" role="tablist">${TABS.map(([v, t]) => `<button role="tab" data-act="etab" data-v="${v}" aria-selected="${editing === v}">${t}</button>`).join('')}</div><div class="ebody">${body}</div><div class="edone"><button class="btn pri" data-act="edit">Done</button></div></aside>`;
}
let ptimer;
const pend = {};
function setProfile(o, now, redraw = true) {
  Object.assign(S.profile, o);
  Object.assign(pend, o);
  theme();
  if (redraw) redrawProfile();
  clearTimeout(ptimer);
  ptimer = setTimeout(
    () => {
      const x = { ...pend };
      for (const k in pend) delete pend[k];
      gc.call('profile', x)
        .then(r => {
          if (D.owner || !('name' in x) || 'name' in pend || r.name === x.name) return;
          if (r.name === undefined) delete S.profile.name;
          else S.profile.name = r.name;
          const f = $('.editor [data-p=name]');
          if (f) f.value = P().name;
          redrawProfile();
          toast('Only the person who made Rovex can use “Creator” in their name.');
        })
        .catch(fail);
    },
    now ? 0 : 300,
  );
}
// Redraw the page but leave the editor's focused control alone while typing or dragging.
function redrawProfile() {
  const act = document.activeElement;
  if (act?.dataset?.p && act.closest('.editor') && act.tagName !== 'BUTTON' && act.tagName !== 'SELECT') {
    const t = document.createElement('div');
    t.innerHTML = pages.profile();
    $('.pmain').replaceWith($('.pmain', t));
    shell();
    return;
  }
  const y = $('.ebody')?.scrollTop,
    py = $('.pmain')?.scrollTop;
  draw(true);
  if ($('.ebody')) $('.ebody').scrollTop = y || 0;
  if ($('.pmain')) $('.pmain').scrollTop = py || 0;
}

// ---- badges ----
const BFILTER = [
  ['all', 'All'],
  ['near', 'Almost there'],
  ['has', 'Earned'],
  ['not', 'Locked'],
];
let bshow = 'all';
const setBadge = (g, s, foil) => badgeOf(g, S.badges[g.key], s, foil);
const badgeLine = b =>
  !b.tier ? 'Locked' : b.single || ['service', 'creator'].includes(b.id) ? rankName(b) : `${rankName(b)}, level ${b.tier}`;
function accountBadges() {
  const near = b => b.next && b.value >= b.next * 0.7,
    fits = { all: () => true, near, has: b => b.tier, not: b => !b.tier }[bshow],
    got = sum.badges.filter(b => b.tier).length;
  const one = b =>
    `<button class="panel bcard rk${b.tier ? b.rank : 0}" data-act="badge" data-v="${b.id}">${badgeMark(b, 88)}<div><b>${esc(b.name)}</b><em>${badgeLine(b)}</em><small>${esc(badgeNote(b))}</small>${b.next ? bar(b.value, b.next) : ''}</div></button>`;
  const groups = BADGE_GROUPS.map(([id, name]) => {
    const all = sum.badges.filter(b => b.group === id),
      l = all.filter(fits);
    return l.length
      ? `<section class="bsec"><div class="rh"><h2>${name}</h2><span class="mut">${all.filter(b => b.tier).length} of ${all.length}</span></div><div class="bgrid">${l.map(one).join('')}</div></section>`
      : '';
  }).join('');
  return `<p class="mut bsum"><b>${got} of ${sum.badges.length} badges earned.</b> A higher level gives a badge a rarer look, from Common to Mythic. Pick one to see what comes next.</p>${groups || '<p class="mut">Nothing here right now.</p>'}`;
}
function badgeInfo(id) {
  const b = by(sum.badges, id);
  modal(
    `<div class="binfo rk${b.tier ? b.rank : 0}">${badgeMark(b, 168)}<h2>${esc(b.name)}</h2><em>${badgeLine(b)}</em><p class="mut">${esc(badgeNote(b))}${b.xp ? `<br>${n0(b.xp)} XP earned` : ''}</p>${b.next ? bar(b.value, b.next) : ''}</div>${badgeSteps(b, 74)}<div class="acts mid"><button class="btn" data-act="close">Done</button></div>`,
    'bdlg',
  );
}
// Says so when badges go up while the app is open.
function risen(was) {
  const old = Object.fromEntries((was || []).map(b => [b.id, b.tier])),
    up = sum.badges.filter(b => b.tier > (old[b.id] ?? b.tier) && b.id !== 'service');
  if (up.length > 3)
    return toast(`${badgeMark(up[0], 52)}<span><b>${up.length} badges went up</b><small>See them in Cards & badges.</small></span>`, 'lvl');
  for (const b of up)
    toast(
      `${badgeMark(b, 52)}<span><b>${esc(b.name)}</b><small>${badgeLine(b)}. ${b.tier > 1 ? 'Your badge went up.' : 'New badge earned.'}</small></span>`,
      'lvl',
      6000,
    );
}

// ---- feedback ----
function toast(html, c = '', ms = 4200) {
  const t = document.createElement('div');
  t.className = 'toast ' + c;
  t.innerHTML = html;
  $('#toasts').append(t);
  while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  setTimeout(() => {
    t.classList.add('bye');
    setTimeout(() => t.remove(), 300);
  }, ms);
}
const fail = e => toast(esc(e.message || 'Something went wrong.'), 'bad');
let ac;
function beep(notes, type = 'triangle', vol = 0.06) {
  if (!set('sound')) return;
  ac = ac || new AudioContext();
  notes.forEach(([f, at, len]) => {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    const t = ac.currentTime + at;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + len);
  });
}
const snd = {
  rip: () =>
    beep(
      [
        [180, 0, 0.08],
        [260, 0.05, 0.08],
        [420, 0.1, 0.12],
      ],
      'sawtooth',
      0.03,
    ),
  flip: r =>
    beep([[[330], [392, 494], [440, 554, 659], [523, 659, 784, 1047]][r].map((f, i) => [f, i * 0.07, 0.22])].flat(), 'triangle', 0.06),
  unlock: () =>
    beep([
      [659, 0, 0.16],
      [880, 0.09, 0.16],
      [1175, 0.18, 0.45],
    ]),
  level: () =>
    beep([
      [523, 0, 0.2],
      [659, 0.1, 0.2],
      [784, 0.2, 0.2],
      [1047, 0.3, 0.5],
    ]),
};
let last = null;
function modal(html, cls = '') {
  const o = $('#overlay');
  if (o.hidden) last = document.activeElement;
  o.className = cls;
  o.innerHTML = `<div class="ov" role="dialog" aria-modal="true">${html}</div>`;
  o.hidden = false;
  ($('[autofocus]', o) || $('button:not([disabled])', o))?.focus();
}
function closeModal() {
  const o = $('#overlay');
  if (o.hidden) return;
  o.hidden = true;
  o.innerHTML = '';
  draw(true);
  if (last?.isConnected) last.focus();
}
async function mutate(name, ...a) {
  const r = await gc.call(name, ...a),
    was = sum.badges;
  S = { ...r.state, profile: S.profile };
  sum = r.sum;
  shell();
  risen(was);
  if (r.paid.gained) {
    snd.level();
    toast(
      `${levelMark(sum.level, 46)}<span><b>Level ${n0(sum.level)}</b><small>Up ${plural(r.paid.gained, 'level')}. ${n0(r.paid.gems)} gems earned.</small></span>`,
      'lvl',
    );
  }
  return r;
}
let busy = false;
const once = async f => {
  if (busy) return;
  busy = true;
  try {
    await f();
  } catch (e) {
    fail(e);
  } finally {
    busy = false;
  }
};
async function openOne(k) {
  const g = G[k];
  if (!sum.packs[k]) return;
  const r = await mutate('open', k, 1);
  const c = r.result.cards;
  const wait = set('motion') ? 620 : 0;
  modal(`<div class="rip"><div class="bigpack">${packArt(g)}</div></div>`, 'opening');
  snd.rip();
  setTimeout(() => {
    const left = sum.packs[k] || 0;
    modal(
      `<h2>${esc(g.name)}</h2><div class="deal">${c.map((x, i) => `<button class="flip r${x.rarity}" data-act="flip1" data-r="${x.rarity}" style="--i:${i}" aria-label="Reveal card ${i + 1}"><span class="fin"><span class="bk">${art.logo(64, 'bk')}</span><span class="fr">${card(k, x.slot, { foil: x.foil, fresh: x.fresh, dealt: true })}</span></span></button>`).join('')}</div><p class="xp">+${n0(r.result.xp)} XP</p><div class="acts mid"><button class="btn" data-act="flipall">Reveal all</button>${left ? `<button class="btn pri" data-act="open" data-k="${esc(k)}">Open another (${n0(left)} left)</button>` : ''}<button class="btn" data-act="close">Done</button></div>`,
      'opening dealt',
    );
  }, wait);
}
async function openLots(fn) {
  const before = sum.level;
  const r = await fn();
  const x = r.result;
  snd.level();
  modal(
    `<h2>${plural(x.packs, 'pack')} opened</h2><div class="res"><div><b>${n0(x.xp)}</b><small>XP</small></div>${x.tally.map((n, i) => `<div class="r${i}"><b>${n0(n)}</b><small>${art.rarities[i]}</small></div>`).join('')}<div><b>${n0(x.foils)}</b><small>Foil</small></div></div><p class="lvup">${levelMark(before, 58)}<span aria-hidden="true">→</span>${levelMark(sum.level, 78)}</p>${
      x.best.length
        ? `<h3>Best pulls</h3><div class="crow">${x.best
            .slice(0, 6)
            .map(c => card(c.key, c.slot, { foil: c.foil, fresh: c.fresh }))
            .join('')}</div>`
        : ''
    }<div class="acts mid">${sum.craftable.length ? `<button class="btn pri" data-act="craft">Craft ${plural(sum.craftable.length, 'badge')}</button>` : ''}<button class="btn" data-act="close">Done</button></div>`,
    'opening',
  );
}
const ask = (t, b, btn, extra = '') =>
  new Promise(res => {
    modal(
      `<h2>${t}</h2>${b}<div class="acts mid"><button class="btn pri" data-yes>${btn}</button><button class="btn" data-act="close">Cancel</button></div>${extra}`,
      'small',
    );
    const f = $('#overlay [data-yes]');
    const i = $('#overlay input');
    const ok = () => {
      const v = i ? i.value.trim() : true;
      if (!v) return;
      closeModal();
      res(v);
    };
    f.onclick = ok;
    if (i)
      i.onkeydown = e => {
        if (e.key === 'Enter') ok();
      };
  });
function surprise() {
  const l = games();
  const pool = l.filter(g => !g.away && g.minutes < 120 && (g.installed || (g.review || 70) >= 70));
  const g = (pool.length ? pool : l)[Math.floor(Math.random() * (pool.length || l.length))];
  if (!g) return;
  modal(
    `<h2>How about this one?</h2><div class="sur">${cap(g)}<div><h3>${esc(g.name)}</h3><p class="mut">${[g.minutes ? `${playtime(g)} so far` : started(g) ? 'You’ve played it before' : 'You’ve never played it', g.review ? `${g.review}% positive reviews` : '', g.genres.slice(0, 3).join(', ')].filter(Boolean).map(esc).join('. ')}.</p><div class="acts">${playBtn(g)}<button class="btn" data-act="surprise">${ic('dice')}Try again</button><button class="btn" data-act="close">Close</button></div></div></div>`,
    'mid',
  );
}
function menu(k, x, y) {
  $('.menu')?.remove();
  const g = G[k];
  if (!g) return;
  const m = meta(k);
  const it = (a, i, t, d = '') => `<button data-act="${a}" data-k="${esc(k)}" ${d}>${ic(i)}${t}</button>`;
  const e = document.createElement('div');
  e.className = 'menu';
  e.innerHTML = `<b>${esc(g.name)}</b>${isRun(k) ? it('stop', 'stop', 'Force stop') : g.typed ? it('typeedit', 'brush', `Update hours and ${prize(g).toLowerCase()}`) : g.away ? '' : g.installed ? it('play', 'play', 'Play') : it('install', 'disk', g.store === 'own' ? 'Find on this PC' : 'Install')}${it('fav', 'heart', m.fav ? 'Remove from favorites' : 'Add to favorites')}${g.store === 'own' ? it('ownname', 'brush', 'Rename') : it('go', 'shop', 'Store page', 'data-w="store"')}${g.dir ? it('go', 'folder', 'Open install folder', 'data-w="folder"') : ''}${g.installed && ['steam', 'epic'].includes(g.store) ? it('go', 'check', 'Verify game files', 'data-w="verify"') : ''}${g.typed ? it('typerem', 'trash', 'Remove from Rovex') : g.store === 'own' ? it('ownrem', 'trash', 'Remove from Rovex') : g.installed ? it('go', 'trash', `Uninstall in ${['steam', 'epic'].includes(g.store) ? storeOf(g)[0] : 'Windows'}`, 'data-w="uninstall"') : ''}${it('hide', 'eye', m.hidden ? 'Show in library' : 'Hide from library')}`;
  document.body.append(e);
  const r = e.getBoundingClientRect();
  e.style.left = Math.min(x, innerWidth - r.width - 8) + 'px';
  e.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
}

// ---- search palette ----
let pi = 0,
  pl = [];
function palette() {
  const e = $('#palette');
  e.hidden = false;
  e.innerHTML = `<div class="pal" role="dialog" aria-label="Search"><label class="inp">${ic('search')}<input id="pq" placeholder="Find a game or jump to a page" aria-label="Search"></label><div id="pr"></div></div>`;
  $('#pq').focus();
  palList('');
}
const closePal = () => {
  $('#palette').hidden = true;
  $('#palette').innerHTML = '';
};
function palList(q) {
  q = q.trim().toLowerCase();
  const pg = [
    ['Home', 'home', 'home'],
    ['Library', 'library', 'lib'],
    ['Installed games', 'installed', 'disk'],
    ['Booster packs', 'packs', 'pack'],
    ['Cards and badges', 'cards', 'cards'],
    ['Profile', 'profile', 'user'],
    ['Achievements', 'achievements', 'cup'],
    ['Friends', 'friends', 'user'],
    ['Steam Chat', 'chat', 'chat'],
    ['Stats', 'stats', 'chart'],
    ['Settings', 'settings', 'gear'],
  ].filter(x => !q || x[0].toLowerCase().includes(q));
  const score = g => {
    const n = g.name.toLowerCase();
    return (
      (n.startsWith(q)
        ? 3
        : n.includes(' ' + q)
          ? 2
          : n.includes(q)
            ? 1
            : n
                  .split(/[^a-z0-9]+/)
                  .map(w => w[0])
                  .join('')
                  .startsWith(q.replace(/ /g, ''))
              ? 0.5
              : 0) *
        1e9 +
      Math.min(g.last / 10, 9e8)
    );
  };
  const gs = games()
    .filter(g => (q ? score(g) >= 5e8 : g.last))
    .sort((a, b) => score(b) - score(a))
    .slice(0, 8);
  pl = [...gs.map(g => ({ g })), ...pg.slice(0, q ? 4 : 3).map(p => ({ p }))];
  pi = 0;
  $('#pr').innerHTML = pl.length
    ? pl
        .map(
          (x, i) =>
            `<button data-act="pal" data-i="${i}" class="${i ? '' : 'on'}">${x.g ? `<span class="lc">${pic([...x.g.art.head, ...x.g.art.cap])}</span><b>${esc(x.g.name)}</b><small>${x.g.installed ? 'Installed' : playtime(x.g)}</small>` : `${ic(x.p[2])}<b>${x.p[0]}</b>`}</button>`,
        )
        .join('')
    : '<p class="mut">No matches.</p>';
}
const palGo = i => {
  const x = pl[i];
  if (!x) return;
  closePal();
  if (x.g) go('game', { k: x.g.key });
  else actions.nav({ p: x.p[1] });
};

// ---- actions ----
const saveMeta = async (k, o) => {
  S.meta[k] = { ...meta(k), ...o };
  await gc.call('meta', k, o);
};
const store = g => esc(g.via || storeOf(g)[2]);
const settle = k => {
  clearTimeout(starting.get(k));
  return starting.delete(k);
};
const redraw = () => {
  if ($('#overlay').hidden && !document.activeElement?.matches('textarea,input')) draw(true);
  else shell();
};
async function play(d) {
  const g = G[d.k];
  if (starting.has(d.k)) return;
  starting.set(
    d.k,
    setTimeout(() => {
      if (settle(d.k)) {
        redraw();
        toast(
          `<b>${esc(g.name)}</b> hasn’t started yet. Open ${store(g)} to see what it’s waiting for, such as an update or a message.`,
          '',
          14000,
        );
      }
    }, 120000),
  );
  redraw();
  toast(`Starting <b>${esc(g.name)}</b>. This can take up to a minute.`, '', 8000);
  try {
    await gc.call('act', d.k, 'play');
  } catch (e) {
    settle(d.k);
    redraw();
    throw e;
  }
}
const launch = w => async d => {
  const g = G[d.k];
  if (!(await gc.call('act', d.k, w))) return;
  if (g.store === 'own') toast(`<b>${esc(g.name)}</b> is ready to play.`);
  else
    toast(
      ['steam', 'epic'].includes(g.store)
        ? `Opening <b>${esc(g.name)}</b> in ${store(g)}`
        : `Opening ${store(g)}. Install <b>${esc(g.name)}</b> there.`,
    );
};
const actions = {
  nav(d) {
    if (d.p === 'installed' || d.p === 'library') {
      F.inst = d.p === 'installed' ? 'yes' : 'all';
      go('library');
    } else go(d.p);
  },
  back() {
    const r = hist.pop();
    if (r) {
      route = r;
      if (r.p !== 'profile') editing = null;
      draw();
    }
  },
  game: d => {
    if (!$('#overlay').hidden) closeModal();
    go('game', { k: d.k });
  },
  ach: d => {
    agTab = 'all';
    agGroup = agq = '';
    go('ach', { k: d.k });
  },
  achload: async d => {
    await loadAch(d.k, true);
    if (AG[d.k] && !AG[d.k].error) toast('Achievements updated.');
  },
  achshow(d) {
    shownHidden.add(d.id);
    redoAch();
  },
  agtab(d) {
    agTab = d.v;
    redoAch();
    $(`#agt [data-v=${agTab}]`)?.focus();
  },
  actab(d) {
    acTab = d.v;
    redoAll();
    $(`#acl [data-v=${acTab}]`)?.focus();
  },
  play,
  install: launch('install'),
  addgame: () =>
    modal(
      `<h2>Add a game</h2><div class="where"><button data-act="ownadd">${ic('disk')}<span><b>A game on this PC</b><small>Pick its program or shortcut, then start it from here</small></span></button><button data-act="typeadd" data-on="xbox">${ic('cup')}<span><b>An Xbox game</b><small>Type in its hours and achievements</small></span></button><button data-act="typeadd" data-on="psn">${ic('cup')}<span><b>A PlayStation game</b><small>Type in its hours and trophies</small></span></button>${S.xbox?.id || !XB.ready ? '' : `<button data-act="consoles">${ic('user')}<span><b>All your Xbox games</b><small>Link your Xbox account in Settings</small></span></button>`}</div><div class="acts mid"><button class="btn" data-act="close">Cancel</button></div>`,
      'small',
    ),
  typeadd: d => typedForm('', d.on),
  typeedit: d => typedForm(d.k),
  async typerem(d) {
    const n = esc(G[d.k].name);
    if (
      !(await ask(
        `Remove ${n}?`,
        '<p class="mut">It leaves your library here and on your other PCs, with the numbers you typed in.</p>',
        'Remove',
      ))
    )
      return;
    await gc.call('typedRemove', d.k);
    if (route.k === d.k) go('library');
    toast(`<b>${n}</b> was removed.`);
  },
  consoles() {
    if (!$('#overlay').hidden) closeModal();
    go('settings');
    $('#cons').scrollIntoView({ block: 'center' });
    $('#cons').focus({ preventScroll: true });
  },
  xbconnect: () => gc.call('xboxConnect'),
  xbcancel: () => gc.call('xboxCancel'),
  async xbcheck() {
    gotXbox(await gc.call('xboxCheck'));
    if (!XB.error) toast('Your Xbox games are up to date.');
  },
  async xboff() {
    if (
      !(await ask(
        'Unlink your Xbox account?',
        '<p class="mut">Its games leave your library on all your PCs. Your cards, badges and level stay. You can link it again any time.</p>',
        'Unlink',
      ))
    )
      return;
    gotXbox(await gc.call('xboxForget'));
    draw(true);
    toast('Your Xbox account was unlinked.');
  },
  async ownadd() {
    closeModal();
    const guess = await gc.call('ownPick');
    if (!guess) return;
    const n = await ask(
      'Add a game',
      `<label class="fld"><span>Name</span><input maxlength="80" value="${esc(guess)}" autofocus></label><p class="mut">Type its full name and Rovex looks for its official cover, banner and icon.</p>`,
      'Add game',
    );
    const k = await gc.call('ownAdd', n);
    toast(`<b>${esc(n)}</b> is in your library.`);
    go('game', { k });
  },
  async ownname(d) {
    const n = await ask(
      'Rename game',
      `<label class="fld"><span>Name</span><input maxlength="80" value="${esc(G[d.k].name)}" autofocus></label>`,
      'Rename',
    );
    await gc.call('ownRename', d.k, n);
  },
  async ownrem(d) {
    const n = esc(G[d.k].name);
    if (
      !(await ask(
        `Remove ${n}?`,
        '<p class="mut">It leaves your library here and on your other PCs. The game itself stays on your PC.</p>',
        'Remove',
      ))
    )
      return;
    await gc.call('ownRemove', d.k);
    if (route.k === d.k) go('library');
    toast(`<b>${n}</b> was removed.`);
  },
  svc: d => gc.call('service', d.v),
  async svcoff(d) {
    const off = offNow();
    await setting({ noServices: (off.includes(d.v) ? off.filter(x => x !== d.v) : [...off, d.v]).join(',') });
    toast(
      off.includes(d.v)
        ? `${STORES[d.v][1]} games are back in your library.`
        : `${STORES[d.v][1]} games are hidden. Their cards and playtime are kept.`,
    );
  },
  async stop(d) {
    const n = esc(G[d.k].name);
    if (
      !(await ask(`Stop ${n}?`, '<p class="mut">This closes the game right away. Anything it hasn’t saved will be lost.</p>', 'Stop game'))
    )
      return;
    toast(`Stopping <b>${n}</b>`);
    await gc.call('stop', d.k);
    toast(`<b>${n}</b> was stopped.`);
  },
  go: d => gc.call('act', d.k, d.w),
  menu(d, e) {
    const r = e.getBoundingClientRect();
    setTimeout(() => menu(d.k, r.left, r.bottom + 6));
  },
  async fav(d) {
    await saveMeta(d.k, { fav: !meta(d.k).fav });
    draw(true);
  },
  async hide(d) {
    const h = !meta(d.k).hidden;
    await saveMeta(d.k, { hidden: h });
    toast(h ? 'Hidden. Bring it back from Settings.' : 'Back in your library.');
    draw(true);
  },
  async status(d) {
    await saveMeta(d.k, { status: meta(d.k).status === d.v ? null : d.v });
    draw(true);
  },
  async rate(d) {
    await saveMeta(d.k, { rating: meta(d.k).rating === +d.v ? 0 : +d.v });
    draw(true);
  },
  async newcoll(d) {
    const n = await ask('New collection', '<label class="fld"><span>Name</span><input maxlength="40" autofocus></label>', 'Create');
    S.collections = await gc.call('collections', [...S.collections, { name: n, games: d.k ? [d.k] : [] }]);
    draw(true);
  },
  async incoll(d) {
    S.collections = await gc.call(
      'collections',
      S.collections
        .map(c => (c.id !== d.c ? c : { ...c, games: c.games.includes(d.k) ? c.games.filter(x => x !== d.k) : [...c.games, d.k] }))
        .filter(c => c.games.length),
    );
    draw(true);
  },
  filter(d) {
    F[d.f] = d.v;
    draw(true);
  },
  clear() {
    Object.assign(F, { q: '', store: 'all', inst: 'all', kind: 'game', genre: '', status: '', coll: '', played: '' });
    draw();
  },
  flip() {
    F.desc = !isDesc();
    draw(true);
  },
  backlog() {
    Object.assign(F, { q: '', store: 'all', inst: 'all', kind: 'game', genre: '', status: '', coll: '', played: 'no' });
    go('library');
  },
  async viewmode() {
    await setting({ view: set('view') === 'grid' ? 'list' : 'grid' });
    draw(true);
  },
  tab(d) {
    route.t = d.v;
    draw();
    if (d.v === 'badges')
      mutate('tally')
        .then(() => route.t === 'badges' && $('#overlay').hidden && draw(true))
        .catch(fail);
  },
  bshow(d) {
    bshow = d.v;
    draw(true);
  },
  badge: d => badgeInfo(d.v),
  open: d => once(() => openOne(d.k)),
  openmany: d => once(() => openLots(() => mutate('open', d.k, 1e6))),
  openall: () => once(() => openLots(() => mutate('openAll'))),
  craft: d =>
    once(async () => {
      const r = await mutate('craft', d.k);
      $('#overlay').hidden = true;
      const top = r.result.done.sort((a, b) => b.foil - a.foil || b.level - a.level).find(x => G[x.key]);
      toast(
        `${top ? setBadge(G[top.key], 58, top.foil) : ''}<span><b>${plural(r.result.crafted, 'badge')} crafted</b><small>${n0(r.result.xp)} XP${r.result.done.length === 1 && top?.n ? `. Now level ${top.level} of 5.` : ''}</small></span>`,
        'lvl',
      );
      draw(true);
    }),
  recycle: () =>
    once(async () => {
      const r = await mutate('recycle');
      toast(`<b>${n0(r.result.gems)} gems</b> from ${plural(r.result.cards, 'spare card')}`);
      draw(true);
    }),
  buy: d =>
    once(async () => {
      await mutate('buy', d.k);
      toast('Pack added.');
      draw(true);
    }),
  daily: () =>
    once(async () => {
      const r = await mutate('daily');
      toast(`Free pack for <b>${esc(G[r.result.key].name)}</b>, plus 10 gems`);
      draw(true);
    }),
  flip1(d, e) {
    if (!e.classList.contains('up')) {
      e.classList.add('up');
      snd.flip(+d.r);
      e.setAttribute('aria-label', 'Look closer');
    } else inspect(e.querySelector('.card'), [...document.querySelectorAll('.flip.up .card')], set('motion'));
  },
  card: (d, e) => inspect(e, [...e.parentElement.querySelectorAll('[data-act=card]')], set('motion')),
  flipall() {
    document.querySelectorAll('.flip:not(.up)').forEach((e, i) => setTimeout(() => actions.flip1(e.dataset, e), i * 180));
  },
  close: closeModal,
  ...gate.actions,
  sfload: async () => {
    await loadFriends();
    toast(SF.error ? esc(SF.error) : 'Steam friends updated.', SF.error ? 'bad' : '');
  },
  sfriend: d => gc.call('steamFriend', d.id, d.w),
  chat(d) {
    chatTo = d.id || null;
    go('chat', d.id ? { id: d.id } : {});
  },
  chatreload: () => gc.call('chatReload'),
  async chatout() {
    if (
      !(await ask(
        'Sign out of Steam Chat?',
        '<p class="mut">This only signs out the chat in Rovex. The Steam app stays signed in.</p>',
        'Sign out',
      ))
    )
      return;
    actions.nav({ p: 'friends' }); // first, or the page would open the chat again
    await gc.call('chatSignOut');
    toast('Signed out of Steam Chat.');
  },
  visit(d) {
    if (route.p === 'visit' && route.id === d.id) return loadVisit(d.id, true);
    return go('visit', { id: d.id });
  },
  async shoff() {
    if (
      !(await ask(
        'Stop sharing your profile?',
        '<p class="mut">Your online copy is deleted and nobody can visit you. You can still visit other people.</p>',
        'Stop sharing',
      ))
    )
      return;
    await setting({ share: false });
    draw(true);
  },
  async shon() {
    await setting({ share: true });
    draw(true);
  },
  async invite() {
    await navigator.clipboard.writeText('https://github.com/Busta33777/gaming-center/releases/latest/download/Gaming-Center.exe');
    toast('Download link copied. Paste it in a message to them.');
  },
  ftab(d) {
    ftab = d.v;
    redoFriends();
    $(`#sft [data-v=${ftab}]`)?.focus();
  },
  async update() {
    if (UP.state !== 'ready') return;
    const notes = (UP.notes || '')
      .split('\n')
      .map(x => x.trim())
      .filter(Boolean);
    if (
      !(await ask(
        `Update to version ${esc(UP.version)}?`,
        `${notes.length ? `<ul class="upn">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<p class="mut">Rovex will close and open again by itself. Your level, packs and profile stay as they are.</p>`,
        'Update now',
      ))
    )
      return;
    await gc.call('updateInstall');
  },
  async movein() {
    if (
      !(await ask(
        'Install Rovex?',
        '<ul class="upn"><li>Open it from the Start menu or your desktop, like any other app</li><li>It opens faster</li><li>Updates replace the installed app, so there are no files to look after</li></ul><p class="mut">Rovex closes, installs and opens again by itself. Your level, cards and profile stay as they are. The file you open now goes to the Recycle Bin.</p>',
        'Install',
      ))
    )
      return;
    await gc.call('moveIn');
  },
  async updcheck() {
    gotUpdate({ state: 'idle' });
    gotUpdate(await gc.call('updateCheck'));
  },
  async phconnect(d, b) {
    b.disabled = true;
    try {
      gotPhone(await gc.call('phoneConnect'));
    } finally {
      b.disabled = false;
    }
  },
  async phoff() {
    if (
      await ask(
        'Disconnect your phone?',
        'Your phone stops showing your library, and the online copy is deleted. You can connect it again any time.',
        'Disconnect',
      )
    )
      gotPhone(await gc.call('phoneDisconnect'));
  },
  async intropick(d) {
    await setting({ introStyle: d.v });
    document.querySelectorAll('#ipicks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v));
    await intro(true);
  },
  whatsnew() {
    logOpen.add(D.version);
    go('settings');
    $('#clog').scrollIntoView();
    $('#clog').focus({ preventScroll: true });
  },
  surprise,
  palette,
  pal: d => palGo(+d.i),
  refresh: () =>
    once(async () => {
      document.body.classList.add('scan');
      try {
        const old = L.length;
        take(await gc.call('refresh'));
        draw(true);
        toast(`${n0(L.length)} titles found${L.length > old ? `, ${L.length - old} new` : ''}.`);
      } finally {
        document.body.classList.remove('scan');
      }
    }),
  freegame: d => gc.call('freeGame', d.s),
  edit() {
    editing = editing ? null : 'looks';
    draw();
  },
  etab(d) {
    editing = d.v;
    draw(true);
    $('.ebody').scrollTop = 0;
  },
  set(d) {
    setProfile(picked(d), true);
  },
  look: d => setProfile(looked(d.v), true),
  lookany: () => setProfile(lookAny(), true),
  async mode(d) {
    await setting({ mode: d.v });
    draw(true);
  },
  async upload(d) {
    const f = await gc.call('pickImage');
    if (f) setProfile({ [d.p]: f, ...(d.p === 'backgroundFile' ? { backgroundGame: null } : {}) }, true);
  },
  async steamav() {
    setProfile({ avatarFile: await gc.call('steamAvatar') }, true);
    toast('Steam avatar added.');
  },
  mv(d) {
    const o = moved(P().showcases, d.v, +d.d);
    if (o) setProfile(o, true);
  },
  async backup() {
    if (await gc.call('backup')) toast('Backup saved.');
  },
  async restore() {
    if (
      !(await ask(
        'Replace everything?',
        '<p class="mut">Restoring a backup overwrites your current cards, badges and profile.</p>',
        'Choose a backup',
      ))
    )
      return;
    const d = await gc.call('restore');
    if (d) {
      take(d);
      theme();
      draw();
      toast('Backup restored.');
    }
  },
};
async function setting(o) {
  S.settings = await gc.call('settings', o);
  theme();
}

document.addEventListener('click', e => {
  if (!e.target.closest('.menu')) $('.menu')?.remove();
  if (e.target.id === 'palette') return closePal();
  if (e.target.id === 'overlay') return closeModal();
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const inMenu = b.closest('.menu');
  Promise.resolve()
    .then(() => actions[b.dataset.act]?.(b.dataset, b))
    .catch(fail);
  if (inMenu) inMenu.remove();
});
document.addEventListener('keydown', e => {
  if (e.target.dataset?.act !== 'card' || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  e.target.click();
});
document.addEventListener('contextmenu', e => {
  const t = e.target.closest('[data-menu]');
  if (t) {
    e.preventDefault();
    menu(t.dataset.menu, e.clientX, e.clientY);
  }
});
let nt;
document.addEventListener('input', e => {
  const t = e.target,
    d = t.dataset;
  if (t.id === 'fq') {
    fq = t.value;
    $('#sfl').innerHTML = steamHtml();
  } else if (t.id === 'acq') {
    acq = t.value;
    $('#acl').innerHTML = allListHtml();
  } else if (t.id === 'agq') {
    agq = t.value;
    $('#agl').innerHTML = achListHtml();
  } else if (t.id === 'q') {
    F.q = t.value;
    grid();
  } else if (t.id === 'pq') palList(t.value);
  else if (t.id === 'notes') {
    clearTimeout(nt);
    const v = t.value;
    S.meta[d.k] = { ...meta(d.k), notes: v };
    nt = setTimeout(() => gc.call('meta', d.k, { notes: v }).catch(fail), 400);
  } else if (d.tile !== undefined) document.documentElement.style.setProperty('--tile', t.value + 'px');
  else if (d.p && !['checkbox'].includes(t.type) && t.tagName !== 'SELECT') {
    const v = t.type === 'range' ? +t.value : t.value;
    if (t.type === 'range') $('output', t.parentElement).textContent = v + d.u;
    setProfile(
      t.type === 'color' ? { accent: 'custom', accentA: $('[data-p=accentA]').value, accentB: $('[data-p=accentB]').value } : { [d.p]: v },
    );
  }
});
document.addEventListener('change', async e => {
  const t = e.target,
    d = t.dataset;
  try {
    if (d.ag) {
      if (d.ag === 'sort') agSort = t.value;
      else agGroup = t.value;
      $('#agl').innerHTML = achListHtml();
    } else if (d.f) {
      F[d.f] = t.value;
      draw(true);
    } else if (d.sort !== undefined) {
      F.desc = null;
      await setting({ sort: t.value });
      draw(true);
    } else if (d.tile !== undefined) await setting({ tile: +t.value });
    else if (d.keys) {
      if (!(await gc.call('overFree', t.value))) {
        toast(`Another program on this PC already uses <b>${esc(t.value)}</b>. Pick other keys.`, 'bad');
        t.value = set(d.keys);
        return;
      }
      await setting({ [d.keys]: t.value });
    } else if (d.set) {
      await setting({ [d.set]: t.checked });
      if (d.set === 'freeGames') free = null;
    } else if (d.show) {
      setProfile(shown(P().showcases, d.show, t.checked), true);
    } else if (d.p && t.type === 'checkbox') setProfile({ [d.p]: t.checked }, true);
    else if (d.p && t.tagName === 'SELECT')
      setProfile({ [d.p]: t.value || null, ...(d.p === 'backgroundGame' ? { backgroundFile: null } : {}) }, true);
  } catch (x) {
    fail(x);
  }
});
document.addEventListener('keydown', e => {
  const pal = !$('#palette').hidden;
  if (e.ctrlKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    pal ? closePal() : palette();
  } else if (e.key === 'Escape') {
    if ($('.menu')) $('.menu').remove();
    else if (pal) closePal();
    else if (!$('#overlay').hidden) closeModal();
  } else if (pal && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault();
    pi = (pi + (e.key === 'ArrowDown' ? 1 : -1) + pl.length) % (pl.length || 1);
    document.querySelectorAll('#pr button').forEach((b, i) => b.classList.toggle('on', i === pi));
    $('#pr .on')?.scrollIntoView({ block: 'nearest' });
  } else if (pal && e.key === 'Enter' && document.activeElement?.id === 'pq') {
    e.preventDefault();
    palGo(pi);
  } else if (e.altKey && e.key === 'ArrowLeft') actions.back();
  else if (e.key === 'F5') {
    e.preventDefault();
    actions.refresh();
  } else if (e.key === 'Tab' && !$('#overlay').hidden) {
    const f = [...document.querySelectorAll('#overlay button:not([disabled]),#overlay input')];
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === f.length - 1) {
      e.preventDefault();
      f[e.shiftKey ? f.length - 1 : 0].focus();
    }
  }
});
const tip = $('#tip');
document.addEventListener('mousemove', e => {
  const t = e.target.closest?.('[data-tip]');
  tip.hidden = !t;
  if (t) {
    tip.textContent = t.dataset.tip;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px';
    tip.style.top = Math.min(e.clientY + 16, innerHeight - tip.offsetHeight - 8) + 'px';
  }
});

gc.on('library', d => {
  const n = d.newPacks,
    was = gate.signedIn() && sum?.badges;
  if (editing) d.state.profile = { ...d.state.profile, ...pend };
  take(d);
  theme();
  if (!gate.signedIn()) return;
  if ($('#overlay').hidden && !document.activeElement?.matches('textarea,input')) draw(true);
  else shell();
  if (was) risen(was);
  if (n) toast(`<b>${plural(n, 'new booster pack')}</b> ${d.from ? `from your ${esc(d.from)} games` : 'from your last session'}`);
});
gc.on('running', l => {
  running = l;
  l.forEach(settle);
  for (const k of stuck) if (!l.includes(k)) stuck.delete(k);
  redraw();
});
gc.on('update', gotUpdate);
// Remembers which versions are open when the page is drawn again.
document.addEventListener(
  'toggle',
  e => {
    const v = e.target.dataset?.log;
    if (v) logOpen[e.target.open ? 'add' : 'delete'](v);
  },
  true,
);
gc.on('me', gotMe);
gc.on('ach', gotAch);
gc.on('share', gotShare);
gc.on('phone', gotPhone);
gc.on('xbox', gotXbox);
// Somebody changed their own profile on their phone.
gc.on('profile', p => {
  S.profile = { ...p, ...pend };
  theme();
  shell();
  if (route.p === 'profile') redrawProfile();
  toast('Your profile was updated from your phone.', 'good');
});
gc.on('chat', gotChat);
gc.on('acct', a => {
  if (!D) return;
  gate.got(a);
  if (gate.signedIn() && route.p === 'settings' && $('#acsec')) $('#acsec').outerHTML = gate.section();
});
gc.on('stuck', ({ k, on }) => {
  if (!on) stuck.delete(k);
  else if (isRun(k)) {
    stuck.add(k);
    toast(`<b>${esc(G[k]?.name)}</b> is running but hasn’t opened a window. It may be stuck. See its page for what to try.`, 'bad', 14000);
  }
  redraw();
});

// ---- opening animation ----
// What each one looks and sounds like is in intros.js. This plays the chosen one and then opens up into the app.
function introWhat() {
  const l = games().filter(g => g.art.cap.length);
  return {
    // The account that is signed in, not the Steam name of this PC. Nobody signed in: no name.
    name: gate.signedIn() ? esc(gate.name()) : '',
    level: gate.signedIn() ? n0(sum.level) : '',
    covers: l
      .sort((x, y) => y.minutes - x.minutes)
      .slice(0, 18)
      .map(g => pic(g.art.cap)),
    logo: art.logo,
  };
}
function introPicks() {
  const what = introWhat();
  return intros
    .map(
      x =>
        `<button class="ipick" data-act="intropick" data-v="${x.id}" aria-pressed="${introOf(set('introStyle')).id === x.id}"><span class="ith" aria-hidden="true">${x.thumb(what)}</span><b>${x.name}</b><small>${x.about}</small></button>`,
    )
    .join('');
}
async function intro(again) {
  const e = $('#intro');
  const quiet = !set('motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (quiet || (!again && !set('intro'))) {
    if (again) toast('Turn on Animations to see it.');
    e.hidden = true;
    e.innerHTML = '';
    return;
  }
  const x = introOf(set('introStyle'));
  e.className = x.id;
  e.hidden = false;
  e.innerHTML = x.html(introWhat());
  const fonts = ['Sora', 'Space Grotesk'].map(f => document.fonts.load(`700 50px "${f} Variable"`).catch(() => {}));
  // Game pictures get a moment to load, but a slow connection never holds up the app.
  const pics = [...e.querySelectorAll('img')].map(i => {
    i.loading = 'eager';
    return i.decode().catch(() => {});
  });
  await Promise.race([Promise.all([...fonts, ...pics]), new Promise(r => setTimeout(r, 900))]);
  if (!again) await gc.call('shown').catch(() => {});
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const w = $('.iword', e);
  if (w) e.style.setProperty('--dx', (w.offsetWidth + 30) / 2 + 'px');
  e.classList.add('go');
  x.sounds.forEach(s => beep(...s));
  let done = false;
  const out = quick => {
    if (done) return;
    done = true;
    clearTimeout(t);
    removeEventListener('keydown', key, true);
    e.onclick = null;
    if (quick && ac) {
      ac.close();
      ac = null;
    }
    const b = $('[data-hole]', e).getBoundingClientRect();
    e.style.setProperty('--hx', b.left + b.width / 2 + 'px');
    e.style.setProperty('--hy', b.top + b.height / 2 + 'px');
    e.classList.add('out');
    document.body.classList.add('enter');
    setTimeout(() => {
      e.hidden = true;
      e.innerHTML = '';
      e.className = '';
      document.body.classList.remove('enter');
    }, 700);
  };
  const key = k => {
    k.preventDefault();
    k.stopPropagation();
    out(true);
  };
  const t = setTimeout(out, x.ms);
  addEventListener('keydown', key, true);
  e.onclick = c => {
    c.stopPropagation();
    out(true);
  };
}

$('#view').innerHTML = `<div class="empty">${art.logo(84, 'ld')}<p class="mut">Reading your libraries</p></div>`;
// Asks once whether to install the single file, when nothing else is on the screen.
function offerInstall() {
  const t = setInterval(() => {
    if (!gate.signedIn() || !$('#intro').hidden || !$('#overlay').hidden || document.hidden) return;
    clearInterval(t);
    gc.call('offered').catch(() => {});
    actions.movein().catch(fail);
  }, 1500);
}
// The first time somebody is signed in, and again after somebody else signed in.
async function enter() {
  take(await gc.call('init'));
  route = { p: 'home' };
  hist.length = 0;
  theme();
  draw();
  loadFriends();
  gc.call('phoneState').then(gotPhone, () => {});
  gc.call('xboxState').then(gotXbox, () => {});
  if (D.acct.kept)
    toast(
      D.acct.kept === 'here'
        ? 'This PC was further than your account, so its progress is used everywhere now.'
        : 'Your progress from your account is here now. What this PC had before is kept in a backup.',
      'good',
      9000,
    );
}
gc.call('init')
  .then(d => {
    take(d);
    gate.start(d.acct, {
      ready: () => enter().catch(fail),
      update: () =>
        UP.state === 'ready'
          ? `<p class="mut">Version ${esc(UP.version)} is ready. ${updOne()}</p>`
          : ['downloading', 'restarting'].includes(UP.state)
            ? `<p class="mut">${updBtn()}</p>`
            : '',
      lib: () => D.lib,
      modal: h => modal(h, 'small'),
      close: closeModal,
      toast,
    });
    theme();
    draw();
    if (gate.signedIn()) loadFriends();
    gc.call('changes')
      .then(c => {
        CH = c;
        logOpen.add(D.version);
        if (route.p === 'settings') draw(true);
      })
      .catch(() => {});
    gc.call('updateState')
      .then(u => {
        portable = !!u.portable;
        gotUpdate(u);
        if (u.offer) offerInstall();
        if (u.outcome === 'installed')
          toast(
            '<b>Rovex is installed.</b> Open it from the Start menu or your desktop. The old file is in the Recycle Bin.',
            'good',
            12000,
          );
        else if (u.outcome)
          toast(
            u.outcome === 'updated'
              ? `Updated to version ${esc(D.version)}. <button class="lnk" data-act="whatsnew">What’s new</button>`
              : 'The update couldn’t be put in place, so this is still the old version. Try again.',
            u.outcome === 'updated' ? '' : 'bad',
            9000,
          );
      })
      .catch(() => {});
    gc.call('shareState')
      .then(gotShare)
      .catch(() => {});
    return intro().catch(() => {
      $('#intro').hidden = true;
    });
  })
  .catch(e => {
    $('#intro').hidden = true;
    $('#view').innerHTML = empty('Could not start', esc(e.message), '');
  });
