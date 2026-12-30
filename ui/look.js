// Drawing helpers shared by the PC app (app.js) and the phone app (phone/app.js): text, icons, colors, levels and cards. The badges are in badge.js.
// Everything here only depends on what it is given.
import * as art from './art.js';
import { badge, gameBadge, rankOf, RANKS } from './badge.js';

export const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const by = (l, id) => l.find(x => x.id === id);
export const n0 = n => Math.round(n).toLocaleString('en-US');
export const hrs = m =>
  !m ? 'Not played' : m < 60 ? `${m} min` : `${(m / 60).toLocaleString('en-US', { maximumFractionDigits: m < 6000 ? 1 : 0 })} h`;
// Xbox doesn't share the time of its oldest games, and typed hours can be left empty.
export const prize = g => (g.store === 'psn' ? 'Trophies' : 'Achievements');
export const started = g => g.minutes > 0 || ((g.xbox || g.typed) && !!(g.last || g.ach?.got));
export const playtime = g => (!g.minutes && started(g) ? 'Time unknown' : hrs(g.minutes));
export const size = b => (!b ? '' : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(b / 1e6))} MB`);
export const plural = (n, w) => `${n0(n)} ${w}${n === 1 ? '' : 's'}`;
// Every service a game can come from: the tag, the full name, and the launcher as it is called in a sentence.
export const STORES = {
  steam: ['Steam', 'Steam', 'Steam'],
  epic: ['Epic', 'Epic Games', 'the Epic Games Launcher'],
  ea: ['EA', 'EA app', 'the EA app'],
  bnet: ['Battle.net', 'Battle.net', 'Battle.net'],
  mc: ['Minecraft', 'Minecraft', 'the Minecraft Launcher'],
  xbox: ['Xbox', 'Xbox', 'the Xbox app'],
  ubi: ['Ubisoft', 'Ubisoft Connect', 'Ubisoft Connect'],
  gog: ['GOG', 'GOG', 'GOG Galaxy'],
  rgl: ['Rockstar', 'Rockstar Games', 'the Rockstar Games Launcher'],
  riot: ['Riot', 'Riot Games', 'the Riot Client'],
  amazon: ['Amazon', 'Amazon Games', 'Amazon Games'],
  roblox: ['Roblox', 'Roblox', 'Roblox'],
  psn: ['PlayStation', 'PlayStation', 'your PlayStation'],
  own: ['Added', 'Added by you', 'Windows'],
};
export const storeOf = g => STORES[g.store] || ['Other', 'Another service', 'its launcher'];
// The services in a list of games, the biggest first.
export const storesIn = l =>
  Object.keys(STORES)
    .map(s => [s, l.filter(g => g.store === s).length])
    .filter(([, n]) => n)
    .sort((a, b) => b[1] - a[1]);
export function ago(t) {
  if (!t) return 'Never';
  const d = (Date.now() / 1000 - t) / 86400;
  if (d < 1) return 'Today';
  if (d < 2) return 'Yesterday';
  if (d < 30) return `${Math.floor(d)} days ago`;
  return new Date(t * 1000).toLocaleDateString('en-US', { month: 'short', year: 'numeric', ...(d < 300 ? { day: 'numeric' } : {}) });
}
// Only box art, without a wide picture.
export const boxed = g => !g.art.hero.length && !g.art.head.length && g.art.cap.length > 0;
export const lastPlayed = g => (!g.last && started(g) && (g.typed || g.xbox) ? 'Unknown' : ago(g.last));
export const I = {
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
export const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;

// ---- profile defaults ----
export const DEF = {
  avatar: 'pad',
  avatarFile: null,
  avatarShape: 'squircle',
  frame: 'line',
  background: 'rovex',
  backgroundFile: null,
  backgroundGame: null,
  bgDim: 25,
  bgBlur: 0,
  accent: 'rovex',
  base: 'void',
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
  effect: 'none',
  avatarSize: 'normal',
  nameSize: 'normal',
  columns: 'two',
  panel: 'soft',
};

// ---- colors ----
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export const lum = h => {
  const [r, g, b] = rgb(h).map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const x = lum(a),
    y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
export const mix = (a, b, t) => {
  const x = rgb(a),
    y = rgb(b);
  return toHex(x.map((v, i) => v + (y[i] - v) * t));
};
// Light or dark belongs to the device, never to a profile: everybody's page is shown the way this screen is set.
export function setLight(on) {
  const c = document.documentElement.classList;
  c.toggle('light', on);
  c.toggle('dark', !on);
}
export const isLight = () => document.documentElement.classList.contains('light');
export function colors(p, light = isLight()) {
  const c =
    p.accent === 'custom' ? { a: p.accentA || '#8000ff', b: p.accentB || '#00f5ff' } : { ...(by(art.accents, p.accent) || art.accents[0]) };
  const b = by(art.bases, p.base) || art.bases[0],
    [bg, s1, s2] = light ? b.light : [b.bg, b.s1, b.s2];
  const text = (to, ...on) => {
    let t = c.a;
    for (let i = 0; i < 20 && on.some(x => contrast(t, x) < 4.6); i++) t = mix(t, to, 0.1);
    return t;
  };
  const onArt = text('#ffffff', b.s2);
  // White and other very pale accents would disappear on a light page.
  if (light) for (const k of ['a', 'b']) for (let i = 0; i < 12 && contrast(c[k], s1) < 1.7; i++) c[k] = mix(c[k], '#1a2436', 0.08);
  const t = light ? text('#0a0d14', s2, bg) : onArt;
  const mid = mix(c.a, c.b, 0.5);
  let ink = contrast('#ffffff', mid) >= 3.4 && contrast('#ffffff', c.b) > 2 ? '#ffffff' : '#0a0d14',
    fill = 'linear-gradient(120deg, var(--a), var(--b))';
  // From dark to very bright, no color of text can be read on both ends. Behind words the bright end is left out.
  if (Math.min(contrast(ink, c.a), contrast(ink, c.b)) < 3.2 && contrast('#ffffff', c.a) >= 4.5) {
    let t = 1;
    while (t > 0 && contrast('#ffffff', mix(c.a, c.b, t)) < 4.5) t -= 0.05;
    ink = '#ffffff';
    fill = `linear-gradient(120deg, ${c.a}, ${mix(c.a, c.b, Math.max(0, t))})`;
  }
  return {
    '--a': c.a,
    '--b': c.b,
    '--at': t,
    '--ink': ink,
    '--fill': fill,
    '--bg': bg,
    '--s1': s1,
    '--s2': s2,
    '--dat': onArt,
    '--dbg': b.bg,
    '--ds1': b.s1,
    '--ds2': b.s2,
    '--r': p.radius + 'px',
    '--font': (by(art.fonts, p.font) || art.fonts[0]).css,
    // Dark letters need more of the light panel behind them.
    '--glass': (light ? 60 + p.glass * 0.4 : p.glass) + '%',
  };
}

// picture: HTML of an image to use in place of the drawn background
const layers = (id, plain) =>
  (art.fx[id] || [])
    .map(([img, sz, pos, rep, an]) => {
      const [w, h] = sz.split(' ');
      return `<i class="fx fx-${id}" style="${esc(`background-image:${img};background-size:${sz};background-position:${pos};background-repeat:${rep};--tw:${w};--th:${h || w};${an && !plain ? 'animation:' + an : ''}`)}"></i>`;
    })
    .join('');
export function sceneOf(p, picture, plain) {
  const dim = plain ? 0 : p.bgDim,
    blur = plain ? 0 : p.bgBlur;
  let inner = picture;
  if (!inner) {
    const b = by(art.backgrounds, p.background) || art.backgrounds[0];
    inner = `<div class="fill" style="${esc('background:' + b.css)}"></div>` + layers(b.fx, plain);
  }
  return `<div class="scene"><div class="sc-in" style="filter:blur(${+blur}px);inset:-${+blur * 2}px">${inner}</div><div class="sc-dim" style="opacity:${dim / 100}"></div>${by(art.effects, p.effect) ? layers(p.effect, plain) : ''}</div>`;
}

// ---- pieces ----
// Images carry a list of fallbacks; if all fail the tile underneath shows the game's name.
export function pic(list, cls = '', style = '') {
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
export const hue = s => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
};
export function levelMark(l, s = 44) {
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
export const badgeMark = (b, s = 64) => badge(b, s);
export const rankName = b => RANKS[rankOf(b)];
export const badgeNote = b =>
  b.id === 'service'
    ? `${plural(b.years, 'year')}. Member since ${new Date(b.since[0], b.since[1] - 1, b.since[2]).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.`
    : b.id === 'creator'
      ? 'Made this app.'
      : b.how || b.value === undefined
        ? b.how || 'Own a game on both Steam and Epic.'
        : b.next
          ? `${n0(b.value)} of ${n0(b.next)} ${b.unit}`
          : `${n0(b.value)} ${b.unit}. Highest level.`;
export const BADGE_GROUPS = [
  ['special', 'Special'],
  ['library', 'Library'],
  ['time', 'Playtime'],
  ['genres', 'Genres'],
  ['ach', 'Achievements'],
  ['cards', 'Cards'],
  ['you', 'You'],
];
// The rarest first. Years of service and the creator's badge always lead.
export const bestBadges = l => {
  const lead = b => (b.id === 'service' ? 2 : b.id === 'creator' ? 1 : 0);
  return l.filter(b => b.tier).sort((a, b) => lead(b) - lead(a) || rankOf(b) - rankOf(a) || b.tier - a.tier);
};
// A profile's badges: the best ones, and the rest behind a button. tip(b): attributes for each one.
export function badgeRow(l, s, first, tip) {
  const all = bestBadges(l),
    row = x => `<div class="brow">${x.map(b => `<span ${tip(b)}>${badgeMark(b, s)}</span>`).join('')}</div>`,
    more = all.slice(first);
  return (
    row(all.slice(0, first)) +
    (more.length ? `<details class="bmore"><summary>Show ${n0(more.length)} more</summary>${row(more)}</details>` : '')
  );
}
// All ten looks of one badge, with what each level needs.
export const badgeSteps = (b, s) =>
  b.levels
    ? `<div class="bsteps">${b.levels.map((n, i) => `<div class="${b.tier > i ? 'has' : b.tier === i ? 'next' : ''}">${badge({ ...b, tier: i + 1, rank: undefined }, s)}<b>${n0(n)}</b></div>`).join('')}</div>`
    : '';
// Steam gives everybody without a picture the same grey question mark. They get one of the characters instead, always the same one.
const NOPIC = /\/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb(_|\.)/;
const steamPic = f => (f?.img && !NOPIC.test(f.img) ? f.img : null);
export const bigPic = f => steamPic(f)?.replace(/(_medium|_full)?\.jpg$/, '_full.jpg') || null;
// Only the first 30, so nobody's character changes when new ones are added.
const standIn = f => art.avatarSvg(art.avatars[hue(f.id) % 30].id);
// A friend's picture, small for lists or big for their page.
export const friendPic = f => (steamPic(f) ? pic([f.img]) : standIn(f));
export const friendPicBig = f => standIn(f) + (steamPic(f) ? pic([f.img]) + pic([bigPic(f)]) : '');
// inner: HTML of the picture
export const avatarOf = (p, inner, s = 48, frame = p.frame) =>
  `<span class="av f-${esc(frame)} sh-${esc(p.avatarShape)}" style="--s:${s}px"><span class="avf"></span><span class="avi">${inner}</span></span>`;
// Avatar and name sizes, panel style and layout of a profile, as class names.
export const lookClass = p => ['lay-' + p.layout, 'pan-' + p.panel, 'nsz-' + p.nameSize, 'cols-' + p.columns].map(esc).join(' ');
export const faceSize = (p, s) => Math.round(s * ({ small: 0.72, large: 1.3 }[p.avatarSize] || 1) * (p.layout === 'compact' ? 0.65 : 1));
export const styledName = (p, tag = 'span') => `<${tag} class="pn ns-${esc(p.nameStyle)}" data-t="${esc(p.name)}">${esc(p.name)}</${tag}>`;
export const bar = (v, m) => `<div class="bar"><i style="width:${m ? Math.min(100, (v / m) * 100) : 100}%"></i></div>`;
// A game's crafted badge: its own icon in the middle, in front of the same colors. Games without an icon use their cover.
// foil: the badge for its foil set
export function setBadge(g, level, s, foil) {
  const l = [...(g.art.mark || []), ...(g.art.icon || []), ...g.art.cap, ...g.art.head];
  return gameBadge(pic(l, 'gbb') + pic(l, 'gbi'), level, s, hue(g.name), foil);
}
// Every card of a set has its own picture. The first four are scenes from the game, and the last one is its key art with the logo.
// Games without enough scenes use their banner and cover once each, then a drawing around their icon.
function face(g, slot) {
  const a = g.art,
    shots = a.shots || [];
  if (slot === 5) {
    // Without a separate logo, the cover has the title on it and the right shape for a card.
    const named = a.logo.length > 0,
      l = named ? [...a.hero, ...a.cap, ...a.head] : [...a.cap, ...a.hero, ...a.head];
    if (l.length) return pic(l, 'ck') + (named && a.hero.length ? pic(a.logo, 'cl') : '');
  }
  // Card 4 is the fourth of the set, see cardSet in art.js.
  const nth = art.cardSet.indexOf(slot),
    shot = shots[slot] || (nth === 3 && shots[3]);
  if (shot && slot < 5) return pic([shot, ...a.hero, ...a.head]);
  const spare = [a.head, a.hero.length ? a.cap : []].filter(l => l.length)[nth - Math.min(4, shots.length)];
  // These have a title on them, so they are shown whole.
  if (spare && slot < 5) return pic(spare, 'cb') + pic(spare, 'ch');
  const mark = [...(a.mark || []), ...(a.icon || []), ...a.logo, ...a.cap];
  return mark.length ? pic(mark, 'ce') : `<b class="cw">${esc(g.name)}</b>`;
}
// o.attr: extra HTML attributes, for cards that can be opened up close.
export function cardOf(g, slot, o = {}) {
  const r = [0, 0, 1, 1, 2, 3][slot];
  return `<div class="card r${r} ${r > 1 ? 'full' : ''} ${o.foil ? 'foil' : ''} ${o.off ? 'off' : ''}" style="--h:${hue(g.name)};--n:${slot}" data-r="${r}" ${o.attr || ''}><div class="ca cs${slot}">${face(g, slot)}${o.foil ? '<i class="fl"></i><i class="fs"></i>' : ''}</div><div class="cf"><span class="ct"><b>${art.cardNames[slot]}</b>${o.count > 1 ? `<span class="cc">×${n0(o.count)}</span>` : ''}</span><small>${esc(g.name)}</small></div><span class="cr">${o.foil ? 'Foil ' : ''}${art.rarities[r]}</span>${o.fresh ? '<span class="cn">New</span>' : ''}</div>`;
}
