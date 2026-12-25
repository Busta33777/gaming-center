import * as art from './art.js';
import { intros, introOf } from './intros.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const by = (l, id) => l.find(x => x.id === id);
const n0 = n => Math.round(n).toLocaleString('en-US');
const hrs = m =>
  !m ? 'Not played' : m < 60 ? `${m} min` : `${(m / 60).toLocaleString('en-US', { maximumFractionDigits: m < 6000 ? 1 : 0 })} h`;
const size = b => (!b ? '' : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`);
const plural = (n, w) => `${n0(n)} ${w}${n === 1 ? '' : 's'}`;
function ago(t) {
  if (!t) return 'Never';
  const d = (Date.now() / 1000 - t) / 86400;
  if (d < 1) return 'Today';
  if (d < 2) return 'Yesterday';
  if (d < 30) return `${Math.floor(d)} days ago`;
  return new Date(t * 1000).toLocaleDateString('en-US', { month: 'short', year: 'numeric', ...(d < 300 ? { day: 'numeric' } : {}) });
}
const I = {
  home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z',
  lib: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  disk: 'M12 3v11m0 0l-4-4m4 4l4-4M4 17v4h16v-4',
  pack: 'M5 7l7-4 7 4v10l-7 4-7-4zM5 7l7 4 7-4M12 11v10',
  cards: 'M8 3h11v15H8zM8 6H5v15h11v-3',
  user: 'M12 12a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM4 21c0-5 4-7 8-7s8 2 8 7',
  chart: 'M4 21V10M10 21V4M16 21v-8M22 21H2',
  gear: 'M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM19 12l2.500-1.500-2-3.500-2.800 1a7 7 0 0 0-2-1.200L14.200 4H9.800l-.5 2.800a7 7 0 0 0-2 1.200l-2.800-1-2 3.500L5 12l-2.500 1.500 2 3.500 2.800-1a7 7 0 0 0 2 1.200l.5 2.800h4.400l.5-2.800a7 7 0 0 0 2-1.200l2.800 1 2-3.500z',
  play: 'M7 4l13 8-13 8z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  back: 'M15 5l-7 7 7 7',
  refresh: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6',
  heart: 'M12 20S3 14.500 3 8.500A4.700 4.700 0 0 1 12 6.500 4.700 4.700 0 0 1 21 8.500C21 14.500 12 20 12 20z',
  gem: 'M7 4h10l4 6-9 11L3 10zM3 10h18M9 10l3 11 3-11',
  dice: 'M4 4h16v16H4zM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01',
  folder: 'M3 6h6l2 2h10v11H3z',
  shop: 'M4 9h16l-1 11H5zM8 9V7a4 4 0 0 1 8 0v2',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  brush: 'M20 3L9 14M9 14c-4 0-3 6-7 6 4 3 10 1 10-3 0-2-1-3-3-3z',
  list: 'M4 6h16M4 12h16M4 18h16',
  x: 'M5 5l14 14M19 5L5 19',
  stop: 'M6 6h12v12H6z',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  lock: 'M6 11h12v10H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  gift: 'M3 9h18v4H3zM5 13h14v8H5zM12 9v12M12 9S9 3 6.500 5 9 9 12 9s8-2 5.500-4S12 9 12 9z',
  star: 'M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200l-5.600 3.100 1.200-6.300L3 9.600l6.300-.8z',
  check: 'M4 12l5 6L20 6',
  cup: 'M8 21h8M12 16v5M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4',
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;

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
const DEF = {
  avatar: 'pad',
  avatarFile: null,
  avatarShape: 'squircle',
  frame: 'line',
  background: 'deepsea',
  backgroundFile: null,
  backgroundGame: null,
  bgDim: 25,
  bgBlur: 0,
  accent: 'tide',
  base: 'midnight',
  font: 'sora',
  nameStyle: 'plain',
  title: 'newcomer',
  layout: 'classic',
  radius: 14,
  glass: 80,
  everywhere: false,
  tagline: '',
  bio: '',
  location: '',
  mood: '',
  showcases: ['favorite', 'stats', 'badges', 'cards', 'recent'],
  note: '',
  noteTitle: 'About me',
  creatorText: 'CREATOR',
  creatorStyle: 'forge',
  favGrid: [],
  cardPicks: [],
};
const P = () => ({ ...DEF, name: D.lib.steam.name || 'Player', ...S.profile });
const set = k =>
  ({
    sound: true,
    motion: true,
    tray: false,
    startup: false,
    freeGames: true,
    intro: true,
    introStyle: 'machine',
    share: true,
    shareGames: true,
    view: 'grid',
    tile: 160,
    sort: 'last',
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
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const lum = h => {
  const [r, g, b] = rgb(h).map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const mix = (a, b, t) => {
  const x = rgb(a),
    y = rgb(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};
function colors(p) {
  const c = p.accent === 'custom' ? { a: p.accentA || '#3b8cff', b: p.accentB || '#2fd4f0' } : by(art.accents, p.accent) || art.accents[0];
  const b = by(art.bases, p.base) || art.bases[0];
  let t = c.a;
  for (let i = 0; i < 20 && contrast(t, b.s2) < 4.6; i++) t = mix(t, '#ffffff', 0.1);
  const mid = mix(c.a, c.b, 0.5);
  const ink = contrast('#ffffff', mid) >= 3.4 && contrast('#ffffff', c.b) > 2 ? '#ffffff' : '#0a0d14';
  return {
    '--a': c.a,
    '--b': c.b,
    '--at': t,
    '--ink': ink,
    '--bg': b.bg,
    '--s1': b.s1,
    '--s2': b.s2,
    '--r': p.radius + 'px',
    '--font': (by(art.fonts, p.font) || art.fonts[0]).css,
    '--glass': p.glass + '%',
  };
}
function theme() {
  const p = P(),
    r = document.documentElement.style;
  for (const [k, v] of Object.entries({ ...colors(p), '--tile': set('tile') + 'px' })) r.setProperty(k, v);
  document.body.classList.toggle('still', !set('motion'));
  document.body.classList.toggle('everywhere', !!p.everywhere);
  $('#backdrop').innerHTML = p.everywhere ? scene(p) : '<div class="ambient"></div>';
}
function scene(p, o = {}) {
  const dim = o.plain ? 0 : p.bgDim,
    blur = o.plain ? 0 : p.bgBlur;
  let inner;
  if (p.backgroundFile) inner = `<img src="gc://user/${esc(p.backgroundFile)}" alt="">`;
  else if (p.backgroundGame && G[p.backgroundGame]) inner = pic([...G[p.backgroundGame].art.hero, ...G[p.backgroundGame].art.head]);
  else {
    const b = by(art.backgrounds, p.background) || art.backgrounds[0];
    inner =
      `<div class="fill" style="${esc('background:' + b.css)}"></div>` +
      (art.fx[b.fx] || [])
        .map(([img, sz, pos, rep, an]) => {
          const [w, h] = sz.split(' ');
          return `<i class="fx fx-${b.fx}" style="${esc(`background-image:${img};background-size:${sz};background-position:${pos};background-repeat:${rep};--tw:${w};--th:${h || w};${an && !o.plain ? 'animation:' + an : ''}`)}"></i>`;
        })
        .join('');
  }
  return `<div class="scene"><div class="sc-in" style="filter:blur(${+blur}px);inset:-${+blur * 2}px">${inner}</div><div class="sc-dim" style="opacity:${dim / 100}"></div></div>`;
}

// ---- shared pieces ----
// Images carry a list of fallbacks; if all fail the tile underneath shows the game's name.
function pic(list, cls = '', style = '') {
  const l = (list || []).filter(Boolean);
  if (!l.length) return '';
  return `<img class="${cls}" loading="lazy" decoding="async" draggable="false" alt="" src="${esc(l[0])}" data-next="${esc(l.slice(1).join('|'))}" style="${esc(style)}">`;
}
document.addEventListener(
  'error',
  e => {
    const i = e.target;
    if (i.tagName !== 'IMG' || i.dataset.next === undefined) return;
    const l = i.dataset.next.split('|').filter(Boolean);
    if (l.length) {
      i.dataset.next = l.slice(1).join('|');
      i.src = l[0];
    } else i.remove();
  },
  true,
);
const hue = s => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
const cap = g => `<div class="cap" style="--h:${hue(g.name)}"><b>${esc(g.name)}</b>${pic([...g.art.cap, ...g.art.head])}</div>`;
const storeTag = g =>
  `<span class="st ${g.store}" title="${g.store === 'steam' ? 'Steam' : 'Epic Games'}">${g.store === 'steam' ? 'Steam' : 'Epic'}</span>`;
function tile(g) {
  const m = meta(g.key),
    pk = sum.packs[g.key];
  return `<div class="tile ${g.installed ? 'on' : ''}" data-menu="${esc(g.key)}"><button class="tmain" data-act="game" data-k="${esc(g.key)}" aria-label="${esc(g.name)}">${cap(g)}</button>
    <div class="tb">${storeTag(g)}${pk ? `<span class="pk" title="${plural(pk, 'booster pack')} ready">${ic('pack')}${n0(pk)}</span>` : ''}${m.fav ? `<span class="fv">${ic('heart')}</span>` : ''}</div>
    <button class="tplay ${doing(g)[0]}" data-act="${doing(g)[0]}" data-k="${esc(g.key)}" aria-label="${doing(g)[2]} ${esc(g.name)}">${ic(doing(g)[1])}</button>
    <div class="tn"><span>${esc(g.name)}</span><small>${g.installed ? '<em>Installed</em> · ' : ''}${hrs(g.minutes)}</small></div></div>`;
}
const row = (title, list, more = '') =>
  list.length
    ? `<section class="row"><div class="rh"><h2>${title}</h2>${more}</div><div class="strip">${list.map(tile).join('')}</div></section>`
    : '';
function levelMark(l, s = 44) {
  const h = (205 + Math.floor(l / 100) * 47) % 360,
    t = Math.floor(l / 10) % 10,
    sides = [0, 4, 5, 6, 8, 3][Math.min(5, Math.floor(l / 500))] || 0;
  const poly = sides
    ? Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * 2 * Math.PI - Math.PI / 2 + (sides === 4 ? Math.PI / 4 : 0);
        const R = sides === 3 ? 54 : 47;
        return `${50 + R * Math.cos(a)},${50 + R * Math.sin(a) + (sides === 3 ? 8 : 0)}`;
      }).join(' ')
    : '';
  const paint = `fill="hsl(${h} 60% 12%)" stroke="hsl(${h} ${t ? 88 : 60}% ${46 + t * 3}%)" stroke-width="7"`;
  const txt = String(l);
  return `<svg class="lm" width="${s}" height="${s}" viewBox="0 0 100 100" role="img" aria-label="Level ${l}">${sides ? `<polygon points="${poly}" ${paint} stroke-linejoin="round"/>` : `<circle cx="50" cy="50" r="44" ${paint}/>`}<text x="50" y="${sides === 3 ? 66 : 51}" text-anchor="middle" dominant-baseline="central" font-size="${[0, 42, 38, 31, 25][txt.length]}" font-weight="750" fill="#fff">${txt}</text></svg>`;
}
const years = () => sum.badges.find(b => b.id === 'service');
const serviceBadge = (s = 84) => {
  const y = years();
  return y ? art.service(y.years, s) : '';
};
const roman = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || n;
const BI = {
  collector: ['lib', 210],
  veteran: ['play', 28],
  explorer: ['search', 160],
  perfection: ['star', 48],
  ripper: ['pack', 285],
  artisan: ['cards', 335],
  crossover: ['refresh', 190],
};
function badgeMark(b, s = 64) {
  if (b.id === 'service') return serviceBadge(s);
  if (b.id === 'creator') return `<span class="bm creatorm" style="--s:${s}px">${art.logo(Math.round(s * 0.7), 'cr' + s)}</span>`;
  const [i, h] = BI[b.id];
  return `<span class="bm ${b.tier ? '' : 'off'}" style="--s:${s}px;--h:${h}">${ic(i)}${b.tier ? `<i>${roman(b.tier)}</i>` : ''}</span>`;
}
const badgeNote = b =>
  b.id === 'service'
    ? `${plural(b.years, 'year')}. Member since ${new Date(b.since[0], b.since[1] - 1, b.since[2]).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.`
    : b.id === 'creator'
      ? 'Made this app.'
      : b.id === 'crossover'
        ? b.tier
          ? 'Steam and Epic in one library.'
          : 'Own a game on both stores.'
        : b.next
          ? `${n0(b.value)} of ${n0(b.next)} ${b.unit}`
          : `${n0(b.value)} ${b.unit}. Maxed out.`;
const creator = p =>
  D.owner
    ? `<span class="creator cs-${esc(p.creatorStyle)}" title="This person made Gaming Center">${art.logo(15, 'ct')}<b>${esc(p.creatorText || 'CREATOR')}</b></span>`
    : '';
function avatar(p, s = 48, o = {}) {
  const inner = p.face ? pic([p.face]) : p.avatarFile ? `<img src="gc://user/${esc(p.avatarFile)}" alt="">` : art.avatarSvg(p.avatar);
  return `<span class="av f-${esc(o.frame ?? p.frame)} sh-${esc(p.avatarShape)}" style="--s:${s}px"><span class="avf"></span><span class="avi">${inner}</span></span>`;
}
const styledName = (p, tag = 'span') => `<${tag} class="pn ns-${esc(p.nameStyle)}" data-t="${esc(p.name)}">${esc(p.name)}</${tag}>`;
const bar = (v, m) => `<div class="bar"><i style="width:${m ? Math.min(100, (v / m) * 100) : 100}%"></i></div>`;
function card(k, slot, o = {}) {
  const g = G[k];
  if (!g) return '';
  const r = [0, 0, 1, 1, 2, 3][slot];
  const wide = [...g.art.hero, ...g.art.head, ...g.art.cap],
    tall = [...g.art.cap, ...g.art.hero];
  const [list, pos] = [
    [[...g.art.head, ...wide], '50% 50%'],
    [wide, '18% 40%'],
    [wide, '50% 30%'],
    [wide, '84% 40%'],
    [tall, '50% 20%'],
    [tall, '50% 50%'],
  ][slot];
  return `<div class="card r${r} ${o.foil ? 'foil' : ''} ${o.off ? 'off' : ''}" style="--h:${hue(g.name)}"><div class="ca">${pic(list, '', `object-position:${pos}`)}</div><div class="cf"><b>${art.cardNames[slot]}</b><small>${esc(g.name)}</small></div><span class="cr">${o.foil ? 'Foil ' : ''}${art.rarities[r]}</span>${o.count > 1 ? `<span class="cc">×${n0(o.count)}</span>` : ''}${o.fresh ? '<span class="cn">New</span>' : ''}</div>`;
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
    downloading: 'Downloading the update.',
    restarting: 'Restarting to finish the update.',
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
  shell();
  const e = $('#updt');
  if (e) {
    e.textContent = '';
    e.innerHTML = updText();
    const b = $('#updb');
    if (b) b.innerHTML = updAct();
  }
}
const updAct = () =>
  UP.state === 'ready'
    ? '<button class="btn pri sm" data-act="update">Update</button>'
    : ['latest', 'failed'].includes(UP.state)
      ? '<button class="btn sm" data-act="updcheck">Check for updates</button>'
      : '';
function shell() {
  const p = P();
  const inst = games()
    .filter(g => g.installed)
    .sort((a, b) => b.last - a.last);
  const nav = [
    ['home', 'home', 'Home'],
    ['library', 'lib', 'Library'],
    ['installed', 'disk', 'Installed', inst.length],
    ['packs', 'pack', 'Booster packs', sum.totalPacks],
    ['cards', 'cards', 'Cards & badges', sum.craftable.length],
    ['achievements', 'cup', 'Achievements'],
    ['friends', 'user', 'Friends', SF.list.filter(f => f.state !== 'offline').length],
    ['stats', 'chart', 'Stats'],
    ['settings', 'gear', 'Settings'],
  ];
  const cur =
    route.p === 'library' && F.inst === 'yes'
      ? 'installed'
      : route.p === 'ach'
        ? 'achievements'
        : route.p === 'visit'
          ? 'friends'
          : route.p;
  $('#side').innerHTML = `<button class="brand" data-act="nav" data-p="home">${art.logo(34, 'sl')}<span>Gaming<br>Center</span></button>
    <div class="nav">${nav.map(([id, i, t, c]) => `<button data-act="nav" data-p="${id}" ${cur === id ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span>${c ? `<em>${c > 9999 ? '9k+' : n0(c)}</em>` : ''}</button>`).join('')}</div>
    <div class="quick">${
      inst.length
        ? `<h3>Ready to play</h3>${inst
            .slice(0, 12)
            .map(
              g =>
                `<div class="qi ${isRun(g.key) ? 'run' : ''}" data-menu="${esc(g.key)}"><button data-act="game" data-k="${esc(g.key)}"><span class="qp">${pic([...g.art.icon, ...g.art.cap])}</span><span>${esc(g.name)}</span></button><button class="qgo ${doing(g)[0]}" data-act="${doing(g)[0]}" data-k="${esc(g.key)}" title="${doing(g)[2]}" aria-label="${doing(g)[2]} ${esc(g.name)}">${ic(doing(g)[1])}</button></div>`,
            )
            .join('')}`
        : ''
    }</div>
    <button class="me" data-act="nav" data-p="profile" ${route.p === 'profile' ? 'aria-current="page"' : ''}><span class="mav">${avatar(p, 42)}${NOW[D.me?.state] ? dot(D.me.state) : ''}</span><span class="mt"><b>${esc(p.name)}</b><small>Level ${n0(sum.level)}${NOW[D.me?.state] ? ` · ${NOW[D.me.state]}` : ''}</small>${bar(sum.into, sum.need)}</span></button>`;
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
  const v = $('#view'),
    y = v.scrollTop;
  shell();
  v.className = route.p === 'visit' && VS[route.id]?.data ? 'p-profile' : 'p-' + route.p;
  v.innerHTML = (pages[route.p] || pages.home)();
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
  `<span class="fp-av s-${f.state}" style="--h:${hue(f.name)}"><span>${esc([...f.name][0] || '?').toUpperCase()}${f.img ? pic([f.img]) : ''}</span>${dot(f.state)}</span>`;
const reach = f =>
  `<span class="fp-do"><button class="btn ico sm" data-act="sfriend" data-id="${esc(f.id)}" data-w="chat" title="Message on Steam" aria-label="Message ${esc(f.name)} on Steam">${ic('chat')}</button><button class="btn ico sm" data-act="sfriend" data-id="${esc(f.id)}" data-w="profile" title="Steam profile" aria-label="Open ${esc(f.name)}’s Steam profile">${ic('user')}</button></span>`;
// Clicking somebody's name visits their Gaming Center profile. HERE: the friends who have one.
let HERE = {},
  SH = { state: 'off', error: '', at: 0 };
const VS = {};
const who = (f, note) =>
  `<button class="fp-n" data-act="visit" data-id="${esc(f.id)}" title="${HERE[f.id] ? 'Visit on Gaming Center' : 'See if they’re on Gaming Center'}"><b>${esc(f.name)}</b>${note ? `<small>${note}</small>` : ''}${HERE[f.id] ? `<em class="fgc">${art.logo(13, 'fg' + f.id)}Level ${n0(HERE[f.id].level)}</em>` : ''}</button>`;
const SHARED = 'your name, level, badges, best cards, look and showcases, with the games, playtime and achievements in them';
function shareHtml() {
  const err = SH.error ? `<p class="fr-note">${esc(SH.error)}</p>` : '';
  if (SH.state === 'signin')
    return `${err}<section class="panel fshare"><div class="gr"><h2>Visit your friends’ profiles</h2><p class="mut">Sign in once on Steam’s own page to prove it’s you. ${S.settings.share === false ? 'Sharing is off, so nobody can visit you.' : `After that your profile is shared too: ${SHARED}. Anyone signed in to Gaming Center can see it, and you can stop any time.`}</p></div><button class="btn pri" data-act="shsignin">Sign in through Steam</button></section>`;
  if (SH.state === 'waiting')
    return '<section class="panel fshare"><div class="gr"><h2>Finish in your browser</h2><p class="mut">Steam’s sign-in page is open there. This changes by itself when you’re done.</p></div><button class="btn" data-act="shcancel">Cancel</button></section>';
  if (SH.state === 'on')
    return `<p class="mut fsh">People on Gaming Center can visit your profile. <button class="lnk" data-act="visit" data-id="${esc(D.lib.steam.account)}">See what they see</button> <button class="lnk" data-act="shoff">Stop sharing</button></p>`;
  if (SH.state === 'paused')
    return '<p class="mut fsh">Your profile isn’t shared, so nobody can visit it. <button class="lnk" data-act="shon">Share it</button></p>';
  return err;
}
function gotShare(s) {
  const was = SH.state;
  SH = s;
  if (was === 'wait' && s.state === 'signin') setTimeout(askShare, 2000);
  const e = $('#fsh');
  if (e) e.innerHTML = shareHtml();
  const q = $('#shset');
  if (q) q.innerHTML = shareSet();
  if (was !== s.state && ['on', 'paused'].includes(s.state)) {
    loadHere(true);
    if (was === 'waiting') {
      if (!$('#overlay').hidden) closeModal();
      toast('You’re signed in. You can visit your friends now.');
    }
    if (route.p === 'visit') loadVisit(route.id, true);
  } else if (was !== s.state && route.p === 'visit') draw(true);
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
function visitHtml(id, v) {
  const f = SF.list.find(x => x.id === id),
    mine = id === D.lib.steam.account,
    face = v.picture ? (mine ? null : f?.img?.replace(/(_medium|_full)?\.jpg$/, '_full.jpg')) : null,
    file = v.picture && mine ? P().avatarFile : null;
  return as(v, id, () => {
    const p = { ...P(), name: v.state.profile.name, face, avatarFile: file },
      t = by(art.titles, p.title),
      has = hasShow(p);
    const vars = {
      ...colors(p),
      '--grad': 'linear-gradient(120deg, var(--a), var(--b))',
      '--rs': 'calc(var(--r) * 0.65)',
    };
    const about = [p.mood].filter(Boolean).map(esc).join('');
    return `<div class="prof visit lay-${esc(p.layout)}" style="${esc(
      Object.entries(vars)
        .map(([k, x]) => `${k}:${x}`)
        .join(';'),
    )}"><div class="pmain"><div class="pbg">${scene(p)}</div><div class="pin">
      <header class="phead glass">${avatar(p, p.layout === 'compact' ? 96 : 148)}<div class="pi"><div class="pl">${styledName(p, 'h1')}${creator(p)}</div>${f ? `<span class="mest s-${f.state}">${dot(f.state)}<span>${f.state === 'game' ? `Playing ${esc(f.game || 'a game')}` : NOW[f.state]}</span></span>` : ''}${t && t.id !== 'none' ? `<span class="ttl">${esc(t.name)}</span>` : ''}${p.tagline ? `<p class="tag">${esc(p.tagline)}</p>` : ''}${about ? `<p class="mut">${about}</p>` : ''}${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}</div>
        <div class="plv">${levelMark(sum.level, 84)}<div><b>Level ${n0(sum.level)}</b><small>${sum.max ? 'Max level' : `${n0(sum.into)} of ${n0(sum.need)} XP`}</small>${bar(sum.into, sum.need)}</div>${years() ? `<div class="psv">${serviceBadge(92)}</div>` : ''}</div></header>
      <div class="vbar glass"><span>${mine ? 'This is what other people see.' : `You’re visiting ${esc(p.name)}.`} <small>Updated ${ago(v.at / 1000).toLowerCase()}</small></span>${mine ? '<button class="btn sm" data-act="nav" data-p="profile">Back to my profile</button>' : `<span class="acts"><button class="btn sm" data-act="sfriend" data-id="${esc(id)}" data-w="chat">${ic('chat')}Message</button><button class="btn sm" data-act="sfriend" data-id="${esc(id)}" data-w="profile">${ic('user')}Steam profile</button></span>`}</div>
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
    ...(gc ? [['gc', 'On Gaming Center', gc]] : []),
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
let AC = { games: {}, left: 0 },
  acTab = 'all',
  acq = '',
  acTimer = null;
const AG = {},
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
  }</p><small class="${rare(a) ? 'rr' : ''}">${rare(a) ? 'Rare: ' : ''}${pctText(a.pct)}</small></div><div class="as">${side}</div></li>`;
}
const achSorts = {
  new: ['Newest and easiest', (a, b) => (a.got ? b.at - a.at : (b.pct || 0) - (a.pct || 0))],
  rare: ['Rarest first', (a, b) => (a.pct ?? 101) - (b.pct ?? 101)],
  name: ['Name', (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' })],
  game: ['Game’s own order', () => 0],
};
function achListHtml() {
  const g = G[route.k],
    d = AG[route.k];
  if (!g) return '';
  if (!d)
    return `<p class="mut">${agBusy.has(route.k) ? 'Getting the list from Steam' : 'The list couldn’t be loaded. Press Refresh to try again.'}</p>`;
  if (!d.items.length) return '<p class="mut">This game has no achievements on Steam.</p>';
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
  if (g?.store !== 'steam' || agBusy.has(k)) return;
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
  } catch (e) {
    if (force) toast(esc(e.message), 'bad');
  } finally {
    agBusy.delete(k);
    if (route.k === k) redoAch();
  }
}
// The part on a game's own page: the newest unlocks and what is closest.
function gameAch(g) {
  const d = AG[g?.key];
  if (!g || g.store !== 'steam' || g.kind !== 'game' || (d ? !d.items.length : !g.ach)) return '<div id="gach" hidden></div>';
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
    rares = l.reduce((a, g) => a + (AC.games[g.id]?.rare || 0), 0);
  const all = games().filter(g => g.store === 'steam').length;
  const recent = l
    .flatMap(g => (g.store === 'steam' ? AC.games[g.id]?.recent || [] : []).map(a => ({ g, a })))
    .sort((x, y) => y.a.at - x.a.at)
    .slice(0, 12);
  const box = (v, t) => `<div class="panel stt"><b>${v}</b><small>${t}</small></div>`;
  return `${AC.left ? `<p class="fr-note calm">Getting your lists from Steam: ${n0(Math.max(0, all - AC.left))} of ${n0(all)} games. This happens in the background, and it waits while you play.</p>` : ''}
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
              `<button class="panel sett agame ${g.ach.got >= g.ach.total ? 'full' : ''}" data-act="ach" data-k="${esc(g.key)}"><span class="stc">${pic([...g.art.head, ...g.art.hero])}</span><b>${esc(g.name)}</b>${bar(g.ach.got, g.ach.total)}<small>${n0(g.ach.got)} of ${n0(g.ach.total)}<span>${share(g)}%</span></small></button>`,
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
    if (SH.state === 'signin' || SH.state === 'waiting')
      return `<div class="vsign"><h1>${n}</h1><div id="fsh">${shareHtml()}</div>${steam}</div>`;
    if (SH.state === 'off')
      return empty('Visiting isn’t ready yet', 'This copy of Gaming Center isn’t connected to the profile service.', steam);
    if (v?.error)
      return empty(
        'Couldn’t load this profile',
        esc(v.error),
        `<div class="acts mid"><button class="btn pri" data-act="visit" data-id="${esc(route.id)}">Try again</button></div>`,
      );
    if (!v?.got) return empty(n, 'Getting their profile', '');
    return route.id === D.lib.steam.account
      ? empty('Your profile isn’t online yet', 'It’s sent within a minute of turning sharing on.', steam)
      : empty(
          `${n} isn’t here yet`,
          'They need Gaming Center 1.4 or newer, signed in through Steam, with sharing on.',
          `<div class="acts mid"><button class="btn pri" data-act="invite">Copy the download link</button></div>${steam}`,
        );
  },
  achievements() {
    return `<div class="fhead"><h1>Achievements</h1><div class="acts"><label class="inp">${ic('search')}<input id="acq" value="${esc(acq)}" placeholder="Find a game" aria-label="Find a game"></label></div></div><div id="act">${allTopHtml()}</div><div id="acl">${allListHtml()}</div>${L.some(g => g.store === 'epic') ? '<p class="mut epn">These are your Steam games. Epic only shares achievements with apps you sign in to, so its games aren’t here.</p>' : ''}`;
  },
  ach() {
    const g = G[route.k];
    if (!g) return empty('Game not found', 'It may have been removed from your library.', '');
    return `<div class="fhead"><h1>${esc(g.name)}</h1><div class="acts"><label class="inp">${ic('search')}<input id="agq" value="${esc(agq)}" placeholder="Find an achievement" aria-label="Find an achievement"></label><button class="btn" data-act="game" data-k="${esc(g.key)}">Game page</button><button class="btn" data-act="achload" data-k="${esc(g.key)}">${ic('refresh')}Refresh</button></div></div><div id="agt">${achTopHtml()}</div><div id="agl">${achListHtml()}</div>`;
  },
  friends() {
    const p = P();
    return `<div class="fhead"><h1>Friends</h1><div class="acts"><label class="inp">${ic('search')}<input id="fq" value="${esc(fq)}" placeholder="Find a friend or game" aria-label="Find a friend or game"></label><button class="btn" data-act="sfload">${ic('refresh')}Refresh</button></div></div>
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
        'Install and sign in to Steam or the Epic Games Launcher on this PC, then rescan.',
        '<button class="btn pri" data-act="refresh">Rescan</button>',
      );
    const inst = g.filter(x => x.installed).sort((a, b) => b.last - a.last);
    const back = g
      .filter(x => !x.minutes)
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
    return `<div class="ph"><h1>${F.inst === 'yes' ? 'Installed games' : 'Library'}</h1><span id="count"></span></div>
    <div class="tools">
      <label class="inp">${ic('search')}<input id="q" type="search" placeholder="Filter by name" value="${esc(F.q)}" aria-label="Filter by name"></label>
      ${seg('inst', [
        ['all', `All ${n0(all.length)}`],
        ['yes', `Installed ${n0(all.filter(g => g.installed).length)}`],
        ['no', 'Not installed'],
      ])}
      ${seg('store', [
        ['all', 'Both stores'],
        ['steam', 'Steam'],
        ['epic', 'Epic'],
      ])}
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
    return `<section class="hero gh">${pic([...g.art.hero, ...g.art.head], 'hbg')}<div class="hs"></div><div class="hc">${g.art.logo.length ? `<div class="hl">${pic(g.art.logo)}</div>` : ''}<h1 class="${g.art.logo.length ? 'vh' : ''}">${esc(g.name)}</h1></div></section>
    <div class="gbar panel">${playBtn(g)}<button class="btn ico ${m.fav ? 'lit' : ''}" data-act="fav" data-k="${esc(g.key)}" aria-pressed="${!!m.fav}" aria-label="Favorite" title="Favorite">${ic('heart')}</button><button class="btn ico" data-act="menu" data-k="${esc(g.key)}" aria-label="More actions" title="More actions">${ic('more')}</button>
      <div class="gs"><div><small>Playtime</small><b>${hrs(g.minutes)}</b></div><div><small>Last played</small><b>${ago(g.last)}</b></div>${g.ach ? `<div class="ga"><small>Achievements</small><b>${g.ach.got} of ${g.ach.total}</b>${bar(g.ach.got, g.ach.total)}</div>` : ''}${g.installed && g.size ? `<div><small>On disk</small><b>${size(g.size)}</b></div>` : ''}${g.update ? '<div><small>Update</small><b>Available</b></div>' : ''}</div></div>
    ${stuck.has(g.key) ? `<section class="panel stuck"><h2>Running, but no window has opened</h2><p class="mut">${g.store === 'steam' ? 'Steam' : 'Epic'} started the game, but it hasn’t put anything on screen. Stop it and press Play again. If that doesn’t help, restart your PC, then check the game’s files.</p><div class="acts"><button class="btn" data-act="go" data-w="verify" data-k="${esc(g.key)}">${ic('check')}Verify game files</button></div></section>` : ''}
    <div class="two"><div>
      ${
        g.kind === 'game'
          ? `<section class="panel"><div class="rh"><h2>Trading cards</h2><span class="mut">${lvl ? `Badge level ${lvl} of 5` : 'No badge yet'}</span></div>
        <div class="cset">${[0, 1, 2, 3, 4, 5].map(i => card(g.key, i, { count: (c[i] || 0) + (f[i] || 0), foil: f[i] > 0, off: !((c[i] || 0) + (f[i] || 0)) })).join('')}</div>
        <p class="mut">${[0, 1, 2, 3, 4, 5].filter(i => seen & (1 << i)).length} of 6 found. Next pack after ${plural(next, 'more minute')} of play.</p>
        <div class="acts"><button class="btn pri" data-act="open" data-k="${esc(g.key)}" ${pk ? '' : 'disabled'}>${ic('pack')}${pk ? `Open a pack (${n0(pk)} ready)` : 'No packs ready'}</button>${pk > 1 ? `<button class="btn" data-act="openmany" data-k="${esc(g.key)}">Open all ${n0(pk)}</button>` : ''}<button class="btn" data-act="craft" data-k="${esc(g.key)}" ${sum.craftable.includes(g.key) ? '' : 'disabled'}>Craft badge</button><button class="btn" data-act="buy" data-k="${esc(g.key)}" ${sum.gems >= sum.packCost ? '' : 'disabled'}>${ic('gem')}Buy a pack for ${sum.packCost}</button></div></section>`
          : ''
      }
      ${gameAch(g)}
      <section class="panel"><h2>Your notes</h2><textarea id="notes" data-k="${esc(g.key)}" maxlength="4000" placeholder="Builds, passwords for doors, where you left off…" aria-label="Your notes">${esc(m.notes)}</textarea></section>
    </div><aside>
      <section class="panel"><h2>Progress</h2><div class="chips">${STATUS.map(([v, t]) => `<button data-act="status" data-k="${esc(g.key)}" data-v="${v}" aria-pressed="${m.status === v}">${t}</button>`).join('')}</div><div class="stars" role="group" aria-label="Your rating">${[1, 2, 3, 4, 5].map(i => `<button data-act="rate" data-k="${esc(g.key)}" data-v="${i}" class="${(m.rating || 0) >= i ? 'on' : ''}" aria-label="${i} out of 5">${ic('star')}</button>`).join('')}</div></section>
      <section class="panel"><div class="rh"><h2>Collections</h2><button class="lnk" data-act="newcoll" data-k="${esc(g.key)}">New</button></div>${S.collections.length ? `<div class="chips">${S.collections.map(x => `<button data-act="incoll" data-k="${esc(g.key)}" data-c="${esc(x.id)}" aria-pressed="${x.games.includes(g.key)}">${esc(x.name)}</button>`).join('')}</div>` : '<p class="mut">Group games however you like.</p>'}</section>
      <section class="panel"><h2>Details</h2><dl>${fact('Store', g.store === 'steam' ? 'Steam' : 'Epic Games')}${fact('Developer', esc(g.dev))}${fact('Released', g.release && new Date(g.release * 1000).getFullYear())}${fact('Added', g.added && new Date(g.added * 1000).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }))}${fact('Genres', esc(g.genres.join(', ')))}${fact('Steam reviews', g.review && g.review + '% positive')}${fact('Metacritic', g.meta)}${fact('Controller', g.pad && (g.pad === 'full' ? 'Full support' : 'Partial support'))}${fact('Folder', g.dir && `<span class="path">${esc(g.dir)}</span>`)}</dl></section>
    </aside></div>`;
  },
  packs() {
    const l = games()
      .filter(g => sum.packs[g.key])
      .sort((a, b) => sum.packs[b.key] - sum.packs[a.key]);
    return `<div class="ph"><h1>Booster packs</h1></div>
    <section class="panel split"><div><h2>${sum.totalPacks ? `${n0(sum.totalPacks)} packs waiting` : 'All caught up'}</h2><p class="mut">Every game pays out from its total playtime: one pack at 30 minutes, then another for each hour after that. Each pack holds three cards, and every card is XP.</p></div>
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
    const bits = k => [0, 1, 2, 3, 4, 5].filter(i => S.seen[k] & (1 << i)).length;
    const l = keys.sort(
      (a, b) =>
        sum.craftable.includes(b) - sum.craftable.includes(a) ||
        (S.badges[b] || 0) - (S.badges[a] || 0) ||
        bits(b) - bits(a) ||
        G[b].minutes - G[a].minutes,
    );
    return (
      `<div class="ph"><h1>Cards & badges</h1></div><div class="tools"><div class="seg"><button data-act="tab" data-v="games" aria-pressed="${t === 'games'}">Card sets</button><button data-act="tab" data-v="badges" aria-pressed="${t === 'badges'}">Account badges</button></div><span class="grow"></span>${sum.craftable.length ? `<button class="btn pri" data-act="craft">Craft all ${sum.craftable.length} ready badges</button>` : ''}</div>` +
      (t === 'badges'
        ? `<div class="bgrid">${sum.badges.map(b => `<div class="panel bcard">${badgeMark(b, 84)}<div><b>${esc(b.name)}</b><small>${badgeNote(b)}</small>${b.next ? bar(b.value, b.next) : ''}<em>${b.xp ? `+${n0(b.xp)} XP` : 'Locked'}</em></div></div>`).join('')}</div>`
        : l.length
          ? `<div class="sets">${l
              .slice(0, 150)
              .map(k => {
                const g = G[k],
                  c = S.cards[k] || [],
                  f = S.foils[k] || [];
                return `<button class="panel sett ${sum.craftable.includes(k) ? 'ready' : ''}" data-act="game" data-k="${esc(k)}"><span class="stc">${pic([...g.art.head, ...g.art.hero])}</span><b>${esc(g.name)}</b><span class="pips">${[0, 1, 2, 3, 4, 5].map(i => `<i class="r${[0, 0, 1, 1, 2, 3][i]} ${(c[i] || 0) + (f[i] || 0) ? 'has' : S.seen[k] & (1 << i) ? 'was' : ''}"></i>`).join('')}</span><small>${sum.craftable.includes(k) ? 'Ready to craft' : `${bits(k)} of 6 found`}${S.badges[k] ? `, badge level ${S.badges[k]}` : ''}</small></button>`;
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
    return `<div class="prof lay-${esc(p.layout)} ${editing ? 'ed' : ''}"><div class="pmain">${p.everywhere ? '' : `<div class="pbg">${scene(p)}</div>`}<div class="pin">
      <header class="phead glass">${avatar(p, p.layout === 'compact' ? 96 : 148)}<div class="pi"><div class="pl">${styledName(p, 'h1')}${creator(p)}</div>${meTag()}${t && t.id !== 'none' ? `<span class="ttl">${esc(t.name)}</span>` : ''}${p.tagline ? `<p class="tag">${esc(p.tagline)}</p>` : ''}${p.mood || p.location ? `<p class="mut">${[p.mood, p.location].filter(Boolean).map(esc).join(' · ')}</p>` : ''}${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ''}</div>
        <div class="plv">${levelMark(sum.level, 84)}<div><b>Level ${n0(sum.level)}</b><small>${sum.max ? 'Max level' : `${n0(sum.into)} of ${n0(sum.need)} XP`}</small>${bar(sum.into, sum.need)}</div>${years() ? `<div class="psv">${serviceBadge(92)}</div>` : ''}${editing ? '' : `<button class="btn" data-act="edit">${ic('brush')}Customize</button>`}</div></header>
      <div class="shows">${p.showcases
        .map(s => show[s]?.(p))
        .filter(Boolean)
        .join('')}</div></div></div>${editing ? editor(p) : ''}</div>`;
  },
  stats() {
    const g = games(),
      pl = g.filter(x => x.minutes),
      tot = pl.reduce((a, x) => a + x.minutes, 0);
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
        `${n0(g.filter(x => x.store === 'steam').length)} Steam, ${n0(g.filter(x => x.store === 'epic').length)} Epic`,
      ],
      ['Never played', n0(g.length - pl.length), `${Math.round(((g.length - pl.length) / (g.length || 1)) * 100)}% of the library`],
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
    ${chart('Hours by store', '', [
      ['Steam', st('steam') / 60, 'h'],
      ['Epic Games', st('epic') / 60, 'h'],
    ])}${chart(
      'Steam games by release year',
      'Epic does not share release dates',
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
      <section class="panel"><div class="rh"><h2>Libraries</h2><button class="btn" data-act="refresh">${ic('refresh')}Rescan</button></div>
        <div class="lk"><span class="st steam">Steam</span><span>${st.found ? `${n0(c('steam'))} games${st.name ? `, signed in as ${esc(st.name)}` : ''}` : 'Steam was not found on this PC'}</span></div>
        <div class="lk"><span class="st epic">Epic</span><span>${ep.linked ? `${n0(c('epic'))} games` : ep.found ? 'Open the Epic Games Launcher once and sign in, then rescan' : 'The Epic Games Launcher was not found on this PC'}</span></div>
        ${st.unnamed ? `<p class="mut">${plural(st.unnamed, 'played Steam title')} no longer ${st.unnamed === 1 ? 'has' : 'have'} a public name (usually test builds or delisted games) and ${st.unnamed === 1 ? 'is' : 'are'} left out.</p>` : ''}
        <p class="mut">Both libraries are read from files the launchers keep on this PC. Gaming Center never asks for your Steam or Epic password.</p></section>
      <section class="panel"><h2>Behavior</h2>${tg('motion', 'Animations', 'Moving backgrounds and card effects')}${tg('sound', 'Sounds', 'Opening, pack and level-up sounds')}${tg('tray', 'Keep running in the tray', 'Closing the window hides it instead')}${tg('startup', 'Start with Windows', 'Opens when you sign in')}${tg('freeGames', 'Show free Epic games', 'Checks Epic’s public giveaway list')}</section></div><div>
      ${SH.state === 'off' ? '' : `<section class="panel"><h2>Sharing</h2><div id="shset">${shareSet()}</div>${tg('share', 'Let people visit my profile', 'Anyone signed in to Gaming Center can see it. Turning this off deletes the online copy')}${tg('shareGames', 'Include my games', 'Playtime, achievements and cards from your games. Always left out if your Steam game details are private')}<p class="mut">Never shared: notes, ratings, hidden games, your location and pictures from your PC.</p></section>`}
      <section class="panel"><h2>Backup</h2><p class="mut">Saves your profile, cards, badges, notes and collections to one file.</p><div class="acts"><button class="btn" data-act="backup">Save a backup</button><button class="btn" data-act="restore">Restore</button></div></section>
      <section class="panel"><h2>Hidden games</h2>${hid.length ? hid.map(g => `<div class="lk"><span class="gr">${esc(g.name)}</span><button class="lnk" data-act="hide" data-k="${esc(g.key)}">Show again</button></div>`).join('') : '<p class="mut">Nothing hidden. Right-click any game to hide it.</p>'}</section>
      <section class="panel about">${art.logo(56, 'ab')}<div><b>Gaming Center ${esc(D.version)}</b><p class="mut">A personal launcher. Not affiliated with Valve or Epic Games.</p><p class="mut" id="updt" role="status">${updText()}</p><div id="updb">${updAct()}</div></div></section></div></div>
      <section class="panel wide"><h2>Opening animation</h2>${tg('intro', 'Play when the app starts', 'Click or press a key to skip it')}<p class="mut">Pick one to use it and see it play.</p><div class="ipicks" id="ipicks">${introPicks()}</div></section>
      <section class="panel clog" id="clog" tabindex="-1"><h2>Change log</h2>${changeLog()}</section>`;
  },
};
const empty = (t, d, a) => `<div class="empty">${art.logo(72, 'em')}<h2>${t}</h2><p class="mut">${d}</p>${a}</div>`;
const playBtn = g =>
  isRun(g.key)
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
  `${SH.error ? `<p class="fr-note">${esc(SH.error)}</p>` : ''}<p class="mut">${{ signin: 'Sign in through Steam to share your profile and visit friends.', waiting: 'Finish signing in in your browser.', on: `Your profile is online.${SH.at ? ` Last sent ${ago(SH.at / 1000).toLowerCase()}.` : ''}`, paused: 'Your profile isn’t online.', none: 'Sign in to Steam on this PC to use this.', wait: 'Checking.', error: 'It will try again by itself.' }[SH.state]}</p>${SH.state === 'signin' ? '<div class="acts"><button class="btn pri" data-act="shsignin">Sign in through Steam</button></div>' : ''}`;
// Shown once, the first time this version opens.
function askShare() {
  if (SH.state !== 'signin' || S.settings.shareAsked || S.settings.share === false || !$('#overlay').hidden || !$('#intro').hidden) return;
  setting({ shareAsked: true });
  modal(
    `<div class="askshare"><h2>Visit your friends</h2><p class="mut">You can now click a friend’s name to see their Gaming Center profile, and they can see yours.</p><p class="mut">Sign in once on Steam’s own page to prove it’s you. Then your profile goes online: ${SHARED}. Anyone signed in to Gaming Center can see it. You can turn it off in Settings.</p><div class="acts mid"><button class="btn pri" data-act="shsignin">Sign in through Steam</button><button class="btn" data-act="close">Not now</button></div></div>`,
    'small',
  );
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
      (!F.played || { no: !g.minutes, yes: g.minutes > 0, ten: g.minutes >= 600, hundred: g.minutes >= 6000 }[F.played])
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
      : `<div class="list">${l.map(g => `<div class="li" data-menu="${esc(g.key)}"><button data-act="game" data-k="${esc(g.key)}"><span class="lc">${pic([...g.art.head, ...g.art.cap])}</span><b>${esc(g.name)}</b>${storeTag(g)}<span>${hrs(g.minutes)}</span><span>${ago(g.last)}</span><span>${g.installed ? size(g.size) || 'Installed' : ''}</span></button><button class="btn sm ${isRun(g.key) ? 'halt' : ''}" data-act="${doing(g)[0]}" data-k="${esc(g.key)}">${doing(g)[2]}</button></div>`).join('')}</div>`;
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
const allCards = () => {
  const o = [];
  for (const src of ['foils', 'cards'])
    for (const [k, a] of Object.entries(S[src]))
      if (G[k])
        a.forEach((n, i) => {
          if (n) o.push({ k, i, foil: src === 'foils', n, v: [5, 5, 10, 10, 25, 100][i] * (src === 'foils' ? 3 : 1) });
        });
  return o.sort((a, b) => b.v - a.v || G[b.k].minutes - G[a.k].minutes);
};
const show = {
  favorite(p) {
    const g = G[p.favGame] || games().sort((a, b) => b.minutes - a.minutes)[0];
    return g
      ? `<section class="glass sc favg wide">${pic([...g.art.hero, ...g.art.head], 'hbg')}<div class="hs"></div><button data-act="game" data-k="${esc(g.key)}"><small>Favorite game</small>${g.art.logo.length ? `<span class="hl">${pic(g.art.logo)}</span>` : `<b>${esc(g.name)}</b>`}<span>${hrs(g.minutes)} played${g.ach ? `, ${g.ach.got} of ${g.ach.total} achievements` : ''}</span></button></section>`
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
      `<div class="brow">${sum.badges
        .filter(b => b.tier)
        .map(b => `<span data-tip="${esc(`${b.name}: ${badgeNote(b)}`)}">${badgeMark(b, 68)}</span>`)
        .join('')}</div>`,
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
        g => hrs(g.minutes),
      ),
    );
  },
  achievements() {
    const l = games()
      .filter(g => g.ach?.got)
      .sort((a, b) => b.ach.got / b.ach.total - a.ach.got / a.ach.total)
      .slice(0, 5);
    return sc(
      'Achievements',
      l.length ? mini(l, g => `${g.ach.got} of ${g.ach.total}`) : '<p class="mut">No achievement data from Steam yet.</p>',
    );
  },
  note(p) {
    return sc(
      esc(p.noteTitle || 'About me'),
      `<p class="bio">${esc(p.note) || '<span class="mut">Write anything here from Customize.</span>'}</p>`,
    );
  },
  crafted() {
    const l = Object.entries(S.badges)
      .filter(([k, v]) => v && G[k])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    return sc(
      'Crafted badges',
      l.length
        ? mini(
            l.map(([k]) => G[k]),
            g => `Level ${S.badges[g.key]}`,
          )
        : '<p class="mut">Complete a six-card set to craft one.</p>',
    );
  },
};
const mini = (l, f) =>
  `<div class="mini">${l.map(g => `<button data-act="game" data-k="${esc(g.key)}"><span class="lc">${pic([...g.art.head, ...g.art.cap])}</span><b>${esc(g.name)}</b><small>${f(g)}</small></button>`).join('')}</div>`;

// ---- profile editor ----
function editor(p) {
  const T = [
    ['you', 'You'],
    ['avatar', 'Avatar'],
    ['bg', 'Background'],
    ['color', 'Colors'],
    ['style', 'Style'],
    ['shows', 'Showcases'],
  ];
  const txt = (k, t, m, area) =>
    `<label class="fld"><span>${t}</span>${area ? `<textarea data-p="${k}" maxlength="${m}">${esc(p[k])}</textarea>` : `<input data-p="${k}" maxlength="${m}" value="${esc(p[k])}">`}</label>`;
  const rng = (k, t, a, b, u) =>
    `<label class="fld"><span>${t} <output>${p[k]}${u}</output></span><input type="range" min="${a}" max="${b}" value="${p[k]}" data-p="${k}" data-u="${u}"></label>`;
  const pick = (k, l, f, c = '') =>
    `<div class="picks ${c}">${l
      .map(x => {
        const lock = x.lvl > sum.level;
        return `<button data-act="set" data-p="${k}" data-v="${x.id}" aria-pressed="${p[k] === x.id}" ${lock ? 'disabled' : ''} title="${esc(x.name)}${lock ? `, unlocks at level ${n0(x.lvl)}` : ''}">${f(x)}${lock ? `<em>${ic('lock')}${n0(x.lvl)}</em>` : ''}</button>`;
      })
      .join('')}</div>`;
  const gsel = (k, t, none) =>
    `<label class="fld"><span>${t}</span><select data-p="${k}"><option value="">${none}</option>${games()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(g => `<option value="${esc(g.key)}" ${p[k] === g.key ? 'selected' : ''}>${esc(g.name)}</option>`)
      .join('')}</select></label>`;
  const body = {
    you: () =>
      txt('name', 'Display name', 32) +
      txt('tagline', 'Tagline', 80) +
      txt('mood', 'Current mood', 60) +
      txt('location', 'Location', 40) +
      txt('bio', 'Bio', 600, 1) +
      `<h3>Title</h3>${pick('title', art.titles, x => esc(x.name), 'txt')}` +
      (D.owner
        ? `<h3>Creator tag</h3>${txt('creatorText', 'Tag text', 18)}${pick('creatorStyle', art.creatorStyles, x => creator({ ...p, creatorStyle: x.id }), 'txt')}`
        : '') +
      `<h3>Years of service</h3>${years() ? `<div class="lockd">${serviceBadge(58)}<span><b>${plural(years().years, 'year')}</b><small>${ic('lock')}Counts up with your Steam account. This can’t be edited.</small></span></div>` : `<p class="mut">${{ ok: 'Your badge appears once your Steam account is a year old.', hidden: 'Steam isn’t sharing your join date. In Steam, set My Profile to Public under Edit Profile, Privacy Settings, then restart Gaming Center.', none: 'Sign in to Steam on this PC to get this badge.' }[D.service] || 'Getting your join date from Steam.'}</p>`}`,
    avatar: () =>
      `<div class="acts"><button class="btn" data-act="upload" data-p="avatarFile">Upload a picture</button><button class="btn" data-act="steamav">Use my Steam avatar</button></div><h3>Characters</h3>${pick('avatar', art.avatars, x => art.avatarSvg(x.id), 'avs')}<h3>Shape</h3>${pick('avatarShape', art.shapes, x => avatar({ ...p, avatarShape: x.id, frame: 'none' }, 46), 'avs')}<h3>Frame</h3>${pick('frame', art.frames, x => avatar(p, 46, { frame: x.id }), 'avs')}`,
    bg: () =>
      `<div class="acts"><button class="btn" data-act="upload" data-p="backgroundFile">Upload a background</button></div>${gsel('backgroundGame', 'Use a game’s artwork', 'None')}<label class="tog"><span><b>Use across the whole app</b><small>Shows behind every page</small></span><input type="checkbox" role="switch" data-p="everywhere" ${p.everywhere ? 'checked' : ''}></label>${rng('bgDim', 'Dim', 0, 90, '%')}${rng('bgBlur', 'Blur', 0, 30, 'px')}<h3>Backgrounds</h3>${pick('background', art.backgrounds, x => scene({ background: x.id }, { plain: 1 }) + `<span>${esc(x.name)}</span>`, 'bgs')}`,
    color: () =>
      `<h3>Accent</h3>${pick('accent', art.accents, x => `<i style="background:linear-gradient(135deg,${x.a},${x.b})"></i>`, 'sw')}<h3>Mix your own</h3><div class="mix"><label>Start<input type="color" data-p="accentA" value="${esc(p.accentA || '#3b8cff')}"></label><label>End<input type="color" data-p="accentB" value="${esc(p.accentB || '#2fd4f0')}"></label></div><h3>Base theme</h3>${pick('base', art.bases, x => `<i style="background:linear-gradient(135deg,${x.bg} 0 40%,${x.s1} 40% 70%,${x.s2} 70%)"></i><span>${x.name}</span>`, 'ths')}`,
    style: () =>
      `<h3>Name effect</h3>${pick('nameStyle', art.nameStyles, x => `<span class="pn ns-${x.id}" data-t="${x.name}">${x.name}</span>`, 'txt')}<h3>Layout</h3>${pick('layout', art.layouts, x => x.name, 'txt')}<h3>Font</h3>${pick('font', art.fonts, x => `<span style="${esc('font-family:' + x.css)}">${x.name}</span>`, 'txt')}${rng('radius', 'Corner roundness', 0, 28, 'px')}${rng('glass', 'Panel opacity', 20, 100, '%')}`,
    shows: () =>
      `<p class="mut">Turn sections on or off and put them in any order.</p>${[
        ...p.showcases.map(i => by(art.showcases, i)).filter(Boolean),
        ...art.showcases.filter(x => !p.showcases.includes(x.id)),
      ]
        .map(x => {
          const i = p.showcases.indexOf(x.id);
          return `<div class="shr"><label><input type="checkbox" data-show="${x.id}" ${i >= 0 ? 'checked' : ''}>${x.name}</label>${i >= 0 ? `<button class="btn ico sm" data-act="mv" data-v="${x.id}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move ${x.name} up">${ic('up')}</button><button class="btn ico sm" data-act="mv" data-v="${x.id}" data-d="1" ${i < p.showcases.length - 1 ? '' : 'disabled'} aria-label="Move ${x.name} down">${ic('down')}</button>` : ''}</div>`;
        })
        .join(
          '',
        )}${gsel('favGame', 'Favorite game', 'Most played')}${txt('noteTitle', 'Text box title', 40)}${txt('note', 'Text box', 1000, 1)}`,
  }[editing]();
  return `<aside class="editor"><div class="etabs" role="tablist">${T.map(([v, t]) => `<button role="tab" data-act="etab" data-v="${v}" aria-selected="${editing === v}">${t}</button>`).join('')}</div><div class="ebody">${body}</div><div class="edone"><button class="btn pri" data-act="edit">Done</button></div></aside>`;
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
          toast('Only the person who made Gaming Center can use “Creator” in their name.');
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
  const r = await gc.call(name, ...a);
  S = { ...r.state, profile: S.profile };
  sum = r.sum;
  shell();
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
      `<h2>${esc(g.name)}</h2><div class="deal">${c.map((x, i) => `<button class="flip r${x.rarity}" data-act="flip1" data-r="${x.rarity}" style="--i:${i}" aria-label="Reveal card ${i + 1}"><span class="fin"><span class="bk">${art.logo(64, 'bk')}</span><span class="fr">${card(k, x.slot, { foil: x.foil, fresh: x.fresh })}</span></span></button>`).join('')}</div><p class="xp">+${n0(r.result.xp)} XP</p><div class="acts mid"><button class="btn" data-act="flipall">Reveal all</button>${left ? `<button class="btn pri" data-act="open" data-k="${esc(k)}">Open another (${n0(left)} left)</button>` : ''}<button class="btn" data-act="close">Done</button></div>`,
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
  const pool = l.filter(g => g.minutes < 120 && (g.installed || (g.review || 70) >= 70));
  const g = (pool.length ? pool : l)[Math.floor(Math.random() * (pool.length || l.length))];
  if (!g) return;
  modal(
    `<h2>How about this one?</h2><div class="sur">${cap(g)}<div><h3>${esc(g.name)}</h3><p class="mut">${[g.minutes ? `${hrs(g.minutes)} so far` : 'You’ve never played it', g.review ? `${g.review}% positive reviews` : '', g.genres.slice(0, 3).join(', ')].filter(Boolean).map(esc).join('. ')}.</p><div class="acts">${playBtn(g)}<button class="btn" data-act="surprise">${ic('dice')}Try again</button><button class="btn" data-act="close">Close</button></div></div></div>`,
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
  e.innerHTML = `<b>${esc(g.name)}</b>${isRun(k) ? it('stop', 'stop', 'Force stop') : g.installed ? it('play', 'play', 'Play') : it('install', 'disk', 'Install')}${it('fav', 'heart', m.fav ? 'Remove from favorites' : 'Add to favorites')}${it('go', 'shop', 'Store page', 'data-w="store"')}${g.dir ? it('go', 'folder', 'Open install folder', 'data-w="folder"') : ''}${g.installed ? it('go', 'check', 'Verify game files', 'data-w="verify"') + it('go', 'trash', `Uninstall in ${g.store === 'steam' ? 'Steam' : 'Epic'}`, 'data-w="uninstall"') : ''}${it('hide', 'eye', m.hidden ? 'Show in library' : 'Hide from library')}`;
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
            `<button data-act="pal" data-i="${i}" class="${i ? '' : 'on'}">${x.g ? `<span class="lc">${pic([...x.g.art.head, ...x.g.art.cap])}</span><b>${esc(x.g.name)}</b><small>${x.g.installed ? 'Installed' : hrs(x.g.minutes)}</small>` : `${ic(x.p[2])}<b>${x.p[0]}</b>`}</button>`,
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
const store = g => (g.store === 'steam' ? 'Steam' : 'the Epic Games Launcher');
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
  await gc.call('act', d.k, w);
  toast(
    w === 'play'
      ? `Starting <b>${esc(g.name)}</b>`
      : `Opening <b>${esc(g.name)}</b> in ${g.store === 'steam' ? 'Steam' : 'the Epic Games Launcher'}`,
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
  },
  open: d => once(() => openOne(d.k)),
  openmany: d => once(() => openLots(() => mutate('open', d.k, 1e6))),
  openall: () => once(() => openLots(() => mutate('openAll'))),
  craft: d =>
    once(async () => {
      const r = await mutate('craft', d.k);
      $('#overlay').hidden = true;
      toast(`<b>${plural(r.result.crafted, 'badge')} crafted</b> for ${n0(r.result.xp)} XP`);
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
    }
  },
  flipall() {
    document.querySelectorAll('.flip:not(.up)').forEach((e, i) => setTimeout(() => actions.flip1(e.dataset, e), i * 180));
  },
  close: closeModal,
  sfload: async () => {
    await loadFriends();
    toast(SF.error ? esc(SF.error) : 'Steam friends updated.', SF.error ? 'bad' : '');
  },
  sfriend: d => gc.call('steamFriend', d.id, d.w),
  visit(d) {
    if (route.p === 'visit' && route.id === d.id) return loadVisit(d.id, true);
    return go('visit', { id: d.id });
  },
  shsignin: () => gc.call('shareSignIn'),
  shcancel: () => gc.call('shareCancel'),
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
        `${notes.length ? `<ul class="upn">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<p class="mut">Gaming Center will close and open again by itself. Your level, packs and profile stay as they are.</p>`,
        'Update now',
      ))
    )
      return;
    await gc.call('updateInstall');
  },
  async updcheck() {
    gotUpdate({ state: 'idle' });
    gotUpdate(await gc.call('updateCheck'));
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
    editing = editing ? null : 'you';
    draw();
  },
  etab(d) {
    editing = d.v;
    draw(true);
    $('.ebody').scrollTop = 0;
  },
  set(d) {
    const o = { [d.p]: d.v };
    if (d.p === 'avatar') o.avatarFile = null;
    if (d.p === 'background') {
      o.backgroundFile = null;
      o.backgroundGame = null;
    }
    setProfile(o, true);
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
    const l = [...P().showcases],
      i = l.indexOf(d.v),
      j = i + +d.d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    setProfile({ showcases: l }, true);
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
    else if (d.set) {
      await setting({ [d.set]: t.checked });
      if (d.set === 'freeGames') free = null;
    } else if (d.show) {
      const l = P().showcases.filter(x => x !== d.show);
      setProfile({ showcases: t.checked ? [...l, d.show] : l }, true);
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
  const n = d.newPacks;
  take(d);
  if ($('#overlay').hidden && !document.activeElement?.matches('textarea,input')) draw(true);
  else shell();
  if (n) toast(`<b>${plural(n, 'new booster pack')}</b> from your last session`);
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
    name: esc(P().name),
    level: n0(sum.level),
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
gc.call('init')
  .then(d => {
    take(d);
    theme();
    draw();
    loadFriends();
    gc.call('changes')
      .then(c => {
        CH = c;
        logOpen.add(D.version);
        if (route.p === 'settings') draw(true);
      })
      .catch(() => {});
    gc.call('updateState')
      .then(u => {
        gotUpdate(u);
        if (u.outcome)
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
    return intro()
      .catch(() => {
        $('#intro').hidden = true;
      })
      .then(() => setTimeout(askShare, 4000));
  })
  .catch(e => {
    $('#intro').hidden = true;
    $('#view').innerHTML = empty('Could not start', esc(e.message), '');
  });
