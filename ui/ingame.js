// The page inside the in-game overlay, and the small "press these keys" note. main/ingame.js opens both.
import * as art from './art.js';
import { esc, n0, hrs, plural, ic, pic, hue, bar, colors, DEF, friendPic, prize, storeOf } from './look.js';

const $ = s => document.querySelector(s);
const HINT = location.search === '?hint';
let O = null, // what main/ingame.js says: the game, since when, the keys
  tab = 'friends',
  F = { list: [], error: '', loading: true },
  A = null, // the game's achievements
  chatTo = null,
  CH = { state: 'off' },
  W = { url: '' },
  sure = false,
  noteTimer = null;

const theme = () => {
  for (const [k, v] of Object.entries(colors(O.profile?.everywhere ? { ...DEF, ...O.profile } : DEF, false))) document.documentElement.style.setProperty(k, v);
  document.body.classList.toggle('still', O.motion === false);
};
const keys = k =>
  k
    .split('+')
    .map(x => `<kbd>${x}</kbd>`)
    .join('<i>+</i>');
const session = () => {
  const m = Math.floor((Date.now() - O.since) / 60000);
  return m < 1 ? 'Just started' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};
const clock = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const face = g =>
  g.art.icon.length || g.art.cap.length
    ? `<span class="ig-i">${pic([...g.art.icon, ...g.art.cap])}</span>`
    : `<span class="ig-i no" style="--h:${hue(g.name)}">${esc([...g.name][0] || '?').toUpperCase()}</span>`;

// ---- the parts ----
const top = g => `<header class="ig-top">
  ${face(g)}<div class="ig-n"><h1>${esc(g.name)}</h1><small>${storeOf(g)[1]}</small></div>
  <div class="ig-c"><b id="clock">${clock()}</b><small id="power"></small></div>
  <button class="btn pri" data-act="close">${ic('play')}Back to game</button></header>`;
const times = g =>
  `<section class="panel ig-t"><div><small>This session</small><b id="sess">${session()}</b></div><div><small>All time</small><b>${hrs(g.minutes)}</b></div></section>`;
function achHtml(g) {
  if (!g.ach?.total) return '';
  const all = A?.items || [],
    next = all
      .filter(a => !a.got)
      .sort((a, b) => (b.max ? b.now / b.max : 0) - (a.max ? a.now / a.max : 0) || (b.pct || 0) - (a.pct || 0))
      .slice(0, 12);
  const row = a =>
    `<li><span class="ai off">${ic('cup')}${pic([a.gray || a.icon])}</span><div><b>${esc(a.name)}</b><small>${a.hidden ? 'Hidden until you unlock it' : esc(a.desc)}</small>${a.max > 1 && a.now ? bar(a.now, a.max) : ''}</div></li>`;
  return `<section class="panel ig-a"><div class="rh"><h2>${prize(g)}</h2><span class="mut">${n0(g.ach.got)} of ${n0(g.ach.total)}</span></div>${bar(g.ach.got, g.ach.total)}
    ${next.length ? `<ul tabindex="0" aria-label="Still to unlock">${next.map(row).join('')}</ul>` : g.ach.got >= g.ach.total ? '<p class="mut">You have every one of them.</p>' : ''}</section>`;
}
const notes = () =>
  `<section class="panel ig-w"><h2>Notes</h2><textarea id="note" maxlength="4000" placeholder="Builds, codes, where you left off…" aria-label="Notes for this game">${esc(O.notes || '')}</textarea></section>`;
const TABS = [
  ['friends', 'user', 'Friends'],
  ['chat', 'chat', 'Steam Chat'],
  ['web', 'search', 'Web'],
];
const NAMES = { game: 'In a game', online: 'Online' };
const friend = f =>
  `<li><span class="fp-av s-${f.state}" style="--h:${hue(f.name)}"><span>${esc([...f.name][0] || '?').toUpperCase()}${friendPic(f)}</span><i class="sd s-${f.state}"></i></span>
    <div><b>${esc(f.name)}</b><small>${f.state === 'game' ? esc(f.game || 'In a game') : NAMES[f.state]}</small></div>
    <button class="btn ico sm" data-act="msg" data-id="${esc(f.id)}" title="Message" aria-label="Message ${esc(f.name)}">${ic('chat')}</button></li>`;
function friendsHtml() {
  const l = [...F.list].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })),
    part = s => {
      const x = l.filter(f => f.state === s);
      return x.length ? `<h3>${NAMES[s]} <em>${x.length}</em></h3><ul class="ig-f">${x.map(friend).join('')}</ul>` : '';
    };
  const here = part('game') + part('online'),
    off = l.filter(f => f.state === 'offline').length;
  if (!l.length)
    return `<p class="mut">${F.loading ? 'Getting your friends from Steam' : esc(F.error || 'No friends on this Steam account yet.')}</p>`;
  return `${F.error ? `<p class="fr-note">${esc(F.error)}</p>` : ''}${here || '<p class="mut">Nobody is online right now.</p>'}${off ? `<p class="mut ig-off">${plural(off, 'friend')} offline</p>` : ''}`;
}
const chatHtml = () =>
  `<div class="ig-box" id="box">${
    CH.state === 'error'
      ? '<b>Couldn’t reach Steam Chat</b><button class="btn pri" data-act="chatreload">Try again</button>'
      : '<p class="mut">Opening Steam Chat</p>'
  }</div>`;
const quick = g => [
  ['Guides', `https://www.google.com/search?q=${encodeURIComponent(g.name + ' guide')}`],
  ['Videos', `https://www.youtube.com/results?search_query=${encodeURIComponent(g.name)}`],
  ['Wiki', `https://www.google.com/search?q=${encodeURIComponent(g.name + ' wiki')}`],
];
const webHtml = g => `<form id="go" class="ig-bar">
    <button type="button" class="btn ico sm" data-act="web" data-w="back" aria-label="Back" ${W.back ? '' : 'disabled'}>${ic('back')}</button>
    <button type="button" class="btn ico sm ig-fw" data-act="web" data-w="fwd" aria-label="Forward" ${W.fwd ? '' : 'disabled'}>${ic('back')}</button>
    <button type="button" class="btn ico sm" data-act="web" data-w="reload" aria-label="Reload" ${W.url ? '' : 'disabled'}>${ic('refresh')}</button>
    <input id="url" autocomplete="off" spellcheck="false" placeholder="Search Google or type an address" aria-label="Search or address" value="${esc(W.url)}">
    ${W.url ? '<button type="button" class="btn sm" data-act="web" data-w="out">Open in browser</button><button type="button" class="btn sm" data-act="web" data-w="home">Close page</button>' : ''}</form>
  <div class="ig-box" id="box">${
    W.url
      ? ''
      : `<b>Look something up without leaving ${esc(g.name)}</b><div class="acts">${quick(g)
          .map(([t, u]) => `<button class="btn" data-act="to" data-u="${esc(u)}">${t}</button>`)
          .join('')}</div>`
  }</div>`;
const inner = () => ({ friends: friendsHtml, chat: chatHtml, web: () => webHtml(O.game) })[tab]();
const foot = () => `<footer class="ig-foot"><button class="btn" data-act="app">${art.logo(18, 'igl')}Open Rovex</button>
  <button class="btn ${sure ? 'halt' : ''}" data-act="stop">${ic('stop')}${sure ? 'Close it without saving?' : 'Force stop game'}</button>
  <span class="grow"></span><span class="mut ig-k">${keys(O.keys)} or ${keys('Esc')} to go back</span></footer>`;

function draw() {
  const g = O?.game;
  if (!g) return;
  theme();
  document.body.innerHTML = `<div class="ig" style="--h:${hue(g.name)}">${top(g)}
    <div class="ig-m"><aside>${times(g)}<div id="ach">${achHtml(g)}</div>${notes()}</aside>
      <section class="panel ig-r"><div class="seg" role="group">${TABS.map(([v, i, t]) => `<button data-act="tab" data-v="${v}" aria-pressed="${tab === v}">${ic(i)}${t}</button>`).join('')}</div><div class="ig-in" id="in">${inner()}</div></section></div>
    ${foot()}<div id="toasts" role="status" aria-live="polite"></div></div>`;
  power();
  place();
}
function redo() {
  const e = $('#in');
  if (!e) return;
  document.querySelectorAll('[data-act=tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === tab));
  const typing = document.activeElement?.id === 'url' && $('#url').value;
  e.innerHTML = inner();
  if (typing !== false && $('#url') && document.activeElement !== $('#url') && typing) {
    $('#url').value = typing;
    $('#url').focus();
  }
  place();
}
function say(t) {
  const e = document.createElement('div');
  e.className = 'toast bad';
  e.textContent = t;
  $('#toasts')?.append(e);
  setTimeout(() => e.remove(), 5000);
}

// Steam Chat and web pages are drawn by their own windows, on top of #box.
const sizes = new ResizeObserver(() => place());
let watched = null;
function place() {
  const e = $('#box');
  if (e !== watched) {
    sizes.disconnect();
    watched = e;
    if (e) sizes.observe(e);
  }
  if (!O?.open) return;
  const r = e?.getBoundingClientRect(),
    b = r && { x: r.x, y: r.y, width: r.width, height: r.height };
  if (tab === 'chat' && b) {
    const id = chatTo;
    chatTo = null;
    gc.call('overChat', b, id).then(gotChat, x => say(x.message));
  } else gc.call('overChat', null).catch(() => {});
  gc.call('overWeb', tab === 'web' ? b : null).catch(() => {});
}
function gotChat(s) {
  const was = CH.state;
  CH = s;
  if (tab === 'chat' && (was === 'error') !== (s.state === 'error')) redo();
}
function gotWeb(s) {
  const was = W;
  W = s;
  if (tab !== 'web') return;
  // The bar is only drawn again when something on it changes, so typing isn't interrupted.
  if (['back', 'fwd'].some(k => !!was[k] !== !!s[k]) || !!was.url !== !!s.url) redo();
  else if ($('#url') && document.activeElement !== $('#url')) $('#url').value = s.url;
}

// ---- keeping it up to date ----
async function loadFriends() {
  try {
    F = { error: '', ...(await gc.call('steamFriends')), loading: false };
  } catch (e) {
    F = { ...F, error: e.message, loading: false };
  }
  if (tab === 'friends') redo();
}
async function loadAch() {
  const g = O.game,
    k = g?.key;
  if (!g?.ach?.total || g.typed || !(g.store === 'steam' || g.xbox)) return;
  const got = d => {
    if (!d || O.game?.key !== k) return;
    A = d;
    if ($('#ach')) $('#ach').innerHTML = achHtml(O.game);
  };
  got(await gc.call('achSaved', k).catch(() => null));
  got(await gc.call('achLoad', k).catch(() => null));
}
function saveNote() {
  clearTimeout(noteTimer);
  const e = $('#note');
  if (!e || !O?.game || e.value === (O.notes || '')) return;
  O.notes = e.value;
  gc.call('meta', O.game.key, { notes: e.value }).catch(x => say(x.message));
}
async function power() {
  const b = await navigator.getBattery?.().catch(() => null),
    e = $('#power');
  if (e && b && !(b.charging && b.level === 1)) e.textContent = `Battery ${Math.round(b.level * 100)}%${b.charging ? ', charging' : ''}`;
}
function got(s) {
  const same = O?.game?.key === s.game?.key,
    fresh = !O?.open;
  if (same && !fresh) saveNote();
  if (!same) A = null;
  O = s;
  if (fresh) tab = s.tab;
  CH = s.chat;
  W = s.web;
  sure = false;
  draw();
  if (fresh) {
    loadFriends();
    loadAch();
  }
}
const actions = {
  close: () => gc.call('overClose'),
  app: () => gc.call('overApp'),
  tab: d => {
    tab = d.v;
    gc.call('overTab', tab);
    redo();
  },
  msg: d => {
    chatTo = d.id;
    tab = 'chat';
    gc.call('overTab', tab);
    redo();
  },
  web: async d => gotWeb(await gc.call('webGo', d.w)),
  to: async d => {
    W = { ...W, url: d.u };
    redo();
    await gc.call('webGo', 'to', d.u);
  },
  chatreload: () => gc.call('chatReload'),
  stop: async (d, b) => {
    if (!sure) {
      sure = true;
      b.outerHTML = `<button class="btn halt" data-act="stop">${ic('stop')}Close it without saving?</button>`;
      setTimeout(() => {
        sure = false;
        const e = $('.ig-foot');
        if (e) e.outerHTML = foot();
      }, 5000);
      return;
    }
    saveNote();
    await gc.call('stop', O.game.key);
  },
};

if (HINT) {
  document.documentElement.classList.add('hint');
  O = await gc.call('overState');
  theme();
  document.body.innerHTML = `<div class="ig-h">${art.logo(40, 'igh')}<div><b>${art.NAME}</b><small>${keys(O.keys)} opens it while you play</small></div></div>`;
} else {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled)
      Promise.resolve()
        .then(() => actions[b.dataset.act]?.(b.dataset, b))
        .catch(x => say(x.message));
    // Clicking beside the panels goes back to the game, as in Steam.
    else if (e.target.matches('.ig, .ig-m, .ig-m > aside')) actions.close();
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const t = $('#url').value.trim();
    if (t) actions.to({ u: t });
  });
  document.addEventListener('input', e => {
    if (e.target.id !== 'note') return;
    gc.call('overNote', O.game.key, e.target.value);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(saveNote, 400);
  });
  gc.on('over', got);
  gc.on('web', gotWeb);
  gc.on('chat', gotChat);
  gc.on('ach', ({ k, ach }) => {
    if (O?.game?.key !== k) return;
    O.game.ach = ach;
    if (O.open) loadAch();
  });
  setInterval(() => {
    if (!O?.open || !$('#clock')) return;
    $('#clock').textContent = clock();
    $('#sess').textContent = session();
  }, 5000);
  setInterval(() => {
    if (O?.open && tab === 'friends') loadFriends();
  }, 60000);
}
