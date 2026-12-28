// The profile editor's controls. The PC app and the phone app both show these, so they always offer the same choices.
import * as art from './art.js';
import { esc, by, n0, ic, sceneOf } from './look.js';

export const TABS = [
  ['looks', 'Looks'],
  ['you', 'You'],
  ['avatar', 'Avatar'],
  ['bg', 'Background'],
  ['color', 'Colors'],
  ['style', 'Style'],
  ['shows', 'Showcases'],
];

// c: p the profile, level, owner, games (sorted), avatar(p, size, options), tag(p) the creator tag, service the HTML about years of
// service, and pc: true on the PC, which has a few more choices. upload: false when this phone can't send a picture.
export function editBody(tab, c) {
  const p = c.p;
  const txt = (k, t, m, area) =>
    `<label class="fld"><span>${t}</span>${area ? `<textarea data-p="${k}" maxlength="${m}">${esc(p[k])}</textarea>` : `<input data-p="${k}" maxlength="${m}" value="${esc(p[k])}">`}</label>`;
  const rng = (k, t, a, b, u) =>
    `<label class="fld"><span>${t} <output>${p[k]}${u}</output></span><input type="range" min="${a}" max="${b}" value="${p[k]}" data-p="${k}" data-u="${u}"></label>`;
  const pick = (k, l, f, cls = '') =>
    `<div class="picks ${cls}">${l
      .map(x => {
        const lock = x.lvl > c.level;
        return `<button data-act="set" data-p="${k}" data-v="${x.id}" aria-pressed="${p[k] === x.id}" ${lock ? 'disabled' : ''} title="${esc(x.name)}${lock ? `, unlocks at level ${n0(x.lvl)}` : ''}">${f(x)}${lock ? `<em>${ic('lock')}${n0(x.lvl)}</em>` : ''}</button>`;
      })
      .join('')}</div>`;
  const gsel = (k, t, none) =>
    `<label class="fld"><span>${t}</span><select data-p="${k}"><option value="">${none}</option>${c.games
      .map(g => `<option value="${esc(g.key)}" ${p[k] === g.key ? 'selected' : ''}>${esc(g.name)}</option>`)
      .join('')}</select></label>`;
  const send = (k, t) =>
    c.upload === false
      ? ''
      : c.pc
        ? `<button class="btn" data-act="upload" data-p="${k}">${t}</button>`
        : `<label class="btn">${t}<input type="file" accept="image/*" data-photo="${k}" class="vh"></label>`;
  const acts = b => (b ? `<div class="acts">${b}</div>` : '');
  const small = x => sceneOf(x, '', true);
  return {
    looks: () =>
      `<p class="mut">Tap one to change your colors, background and style together. Your name, pictures and showcases stay as they are.</p><div class="picks lks">${art.looks
        .map(l => {
          const a = by(art.accents, l.set.accent);
          return `<button data-act="look" data-v="${l.id}">${small(l.set)}<span><i style="background:linear-gradient(135deg,${a.a},${a.b})"></i>${esc(l.name)}</span></button>`;
        })
        .join('')}</div>${acts('<button class="btn" data-act="lookany">Surprise me</button>')}`,
    you: () =>
      txt('name', 'Display name', 32) +
      txt('tagline', 'Tagline', 80) +
      txt('mood', 'Current mood', 60) +
      txt('location', 'Location', 40) +
      txt('bio', 'Bio', 600, 1) +
      `<h3>Title</h3>${pick('title', art.titles, x => esc(x.name), 'txt')}` +
      (c.owner
        ? `<h3>Creator tag</h3>${txt('creatorText', 'Tag text', 18)}${pick('creatorStyle', art.creatorStyles, x => c.tag({ ...p, creatorStyle: x.id }), 'txt')}`
        : '') +
      `<h3>Years of service</h3>${c.service}`,
    avatar: () =>
      `${acts(send('avatarFile', c.pc ? 'Upload a picture' : 'Choose a photo') + (c.pc ? '<button class="btn" data-act="steamav">Use my Steam avatar</button>' : ''))}<h3>Characters</h3>${pick('avatar', art.avatars, x => art.avatarSvg(x.id), 'avs')}<h3>Shape</h3>${pick('avatarShape', art.shapes, x => c.avatar({ ...p, avatarShape: x.id, frame: 'none' }, 46), 'avs')}<h3>Frame</h3>${pick('frame', art.frames, x => c.avatar(p, 46, { frame: x.id }), 'avs')}<h3>Size</h3>${pick('avatarSize', art.avatarSizes, x => x.name, 'txt')}`,
    bg: () =>
      `${acts(send('backgroundFile', c.pc ? 'Upload a background' : 'Choose a photo'))}${gsel('backgroundGame', 'Use a game’s artwork', 'None')}${c.pc ? `<label class="tog"><span><b>Use my look across the whole app</b><small>Your colors, font and background on every page</small></span><input type="checkbox" role="switch" data-p="everywhere" ${p.everywhere ? 'checked' : ''}></label>` : ''}${rng('bgDim', 'Fade', 0, 90, '%')}${rng('bgBlur', 'Blur', 0, 30, 'px')}<h3>Moving effect</h3>${pick('effect', art.effects, x => x.name, 'txt')}<h3>Backgrounds</h3>${pick('background', art.backgrounds, x => small({ background: x.id }) + `<span>${esc(x.name)}</span>`, 'bgs')}`,
    color: () =>
      `<h3>Accent</h3>${pick('accent', art.accents, x => `<i style="background:linear-gradient(135deg,${x.a},${x.b})"></i>`, 'sw')}<h3>Mix your own</h3><div class="mix"><label>Start<input type="color" data-p="accentA" value="${esc(p.accentA || '#8000ff')}"></label><label>End<input type="color" data-p="accentB" value="${esc(p.accentB || '#00f5ff')}"></label></div><h3>Base theme</h3>${pick(
        'base',
        art.bases,
        x => {
          const [bg, s1, s2] = document.documentElement.classList.contains('light') ? x.light : [x.bg, x.s1, x.s2];
          return `<i style="background:linear-gradient(135deg,${bg} 0 40%,${s1} 40% 70%,${s2} 70%)"></i><span>${x.name}</span>`;
        },
        'ths',
      )}<p class="mut">Every theme has a light and a dark version.</p>`,
    style: () =>
      `<h3>Name effect</h3>${pick('nameStyle', art.nameStyles, x => `<span class="pn ns-${x.id}" data-t="${x.name}">${x.name}</span>`, 'txt')}<h3>Name size</h3>${pick('nameSize', art.nameSizes, x => x.name, 'txt')}<h3>Layout</h3>${pick('layout', art.layouts, x => x.name, 'txt')}${c.pc ? `<h3>Showcase columns</h3>${pick('columns', art.columns, x => x.name, 'txt')}` : ''}<h3>Panels</h3>${pick('panel', art.panels, x => x.name, 'txt')}<h3>Font</h3>${pick('font', art.fonts, x => `<span style="${esc('font-family:' + x.css)}">${x.name}</span>`, 'txt')}${rng('radius', 'Corner roundness', 0, 28, 'px')}${rng('glass', 'Panel opacity', 20, 100, '%')}`,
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
  }[tab]();
}

// What a tap or a typed value changes, as profile fields.
export function picked(d) {
  const o = { [d.p]: d.v };
  if (d.p === 'avatar') o.avatarFile = null;
  if (d.p === 'background') o.backgroundFile = o.backgroundGame = null;
  return o;
}
export const looked = id => ({ ...by(art.looks, id).set, backgroundFile: null, backgroundGame: null });
export function lookAny() {
  const one = l => l[Math.floor(Math.random() * l.length)].id;
  return {
    accent: one(art.accents),
    base: one(art.bases),
    background: one(art.backgrounds),
    effect: Math.random() < 0.5 ? 'none' : one(art.effects),
    nameStyle: one(art.nameStyles),
    panel: one(art.panels),
    font: one(art.fonts),
    backgroundFile: null,
    backgroundGame: null,
  };
}
export function moved(list, id, by_) {
  const l = [...list],
    i = l.indexOf(id),
    j = i + by_;
  if (i < 0 || j < 0 || j >= l.length) return null;
  [l[i], l[j]] = [l[j], l[i]];
  return { showcases: l };
}
export const shown = (list, id, on) => ({ showcases: [...list.filter(x => x !== id), ...(on ? [id] : [])] });
