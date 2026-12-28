// Looking at one card up close, on the PC and on the phone. It leans with the mouse or a finger and catches the light, and it can be
// turned over and zoomed.
// It sits on top of everything, so an opened pack is still there afterwards.
import * as art from './art.js';
import { esc, ic, n0 } from './look.js';

const XP = [5, 10, 25, 100]; // the same as in main/progress.js, which gives them out
let box = null,
  cards = [],
  at = 0,
  before = null,
  still = false;
// Where the light is and where it is going (0 to 1), and how far it is zoomed in.
let light, goal, zoom, goalZoom, moved, last;
// Fingers (or the pressed mouse) on the card: where each one is, whether it was dragged, and how far apart two of them started.
let down = new Map(),
  dragged = false,
  pinch = null;

export const inspecting = () => !!box;
// What makes a drawn card open up close (cardOf's o.attr). o.count: copies, o.foils: how many of them are foil
export const opens = (g, slot, o) =>
  `role="button" tabindex="0" data-act="card" data-n="${o.count || 0}" data-foils="${o.foils || 0}" aria-label="${esc(`Look closer: ${art.cardNames[slot]}, ${g.name}`)}"`;

const $ = s => box.querySelector(s);
const fact = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;

function facts(c) {
  const d = c.dataset,
    n = +d.n || 0,
    foils = +d.foils || 0,
    r = +d.r,
    foil = c.classList.contains('foil');
  if (c.classList.contains('off')) return '<p>You don’t have this card right now. Open this game’s booster packs to find it.</p>';
  const copies = foils && foils < n ? `${n0(n)}, ${n0(foils)} of them foil` : n0(n);
  return `<dl>${fact('Rarity', art.rarities[r])}${fact('Finish', foil ? 'Foil' : 'Regular')}${n ? fact('Copies', copies) : ''}${fact('Worth', `${n0(XP[r] * (foil ? 3 : 1))} XP`)}</dl>${foil ? '<p>About 1 in 25 cards is a foil, and foils give three times the XP.</p>' : ''}`;
}

// Scenes from the game are small on the page. Up close, the big picture takes over as soon as it is there.
function sharpen(e) {
  e.loading = 'eager';
  const src = e.getAttribute('src'),
    big = src.replace(/\.600x338\.jpg$/, '.1920x1080.jpg').replace(/&w=600$/, '&w=1600');
  if (big === src) return;
  const i = new Image();
  i.onload = () => (e.src = big);
  i.src = big;
}
function show(i) {
  at = (i + cards.length) % cards.length;
  const c = cards[at],
    copy = c.cloneNode(true);
  for (const a of ['role', 'tabindex', 'data-act', 'aria-label']) copy.removeAttribute(a);
  copy.querySelectorAll('.cc,.cn').forEach(e => e.remove());
  copy.querySelectorAll('img').forEach(sharpen);
  copy.insertAdjacentHTML('beforeend', '<i class="gl"></i>');
  $('.ins-turn').classList.remove('over');
  $('.ins-front').replaceChildren(copy);
  $('.ins-back').className = `ins-back r${c.dataset.r}`;
  $('.ins-info').innerHTML =
    `<h2>${c.querySelector('.cf b').innerHTML}</h2><p class="ins-game">${c.querySelector('.cf small').innerHTML}</p>${facts(c)}`;
  if (cards.length > 1) $('.ins-n').textContent = `${at + 1} of ${cards.length}`;
  goalZoom = 1;
  buttons();
}
function buttons() {
  $('[data-ins=zoom]').textContent = goalZoom > 1 ? 'Zoom out' : 'Zoom in';
}

function frame(t) {
  if (!box) return;
  // Left alone, the card sways a little, so a foil keeps moving.
  if (!still && t - moved > 2500) goal = [0.5 + 0.32 * Math.sin(t / 1500), 0.45 + 0.22 * Math.cos(t / 2100)];
  // The same speed on every screen, however many pictures a second it shows.
  const steps = Math.min(6, Math.max(0, t - last) / 16.7),
    ease = v => (still ? 1 : 1 - (1 - v) ** steps),
    k = ease(0.13);
  last = t;
  light = light.map((v, i) => v + (goal[i] - v) * k);
  zoom += (goalZoom - zoom) * ease(0.16);
  const [x, y] = light,
    s = $('.ins-card').style;
  s.setProperty('--px', x.toFixed(4));
  s.setProperty('--py', y.toFixed(4));
  // Zoomed in, the mouse also moves you around the card.
  const w = $('.ins-card').offsetWidth,
    h = $('.ins-card').offsetHeight,
    lean = still ? 0 : 1 / zoom;
  s.transform = `translate(${((0.5 - x) * (zoom - 1) * w).toFixed(1)}px,${((0.5 - y) * (zoom - 1) * h).toFixed(1)}px) scale(${zoom.toFixed(4)}) rotateX(${((0.5 - y) * 24 * lean).toFixed(2)}deg) rotateY(${((x - 0.5) * 30 * lean).toFixed(2)}deg)`;
  requestAnimationFrame(frame);
}

const apart = () => {
  const [a, b] = [...down.values()];
  return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
};
const turn = () => $('.ins-turn').classList.toggle('over');
const setZoom = z => {
  goalZoom = Math.min(2.6, Math.max(1, z));
  buttons();
};

// list: the cards next to it, to go through with the arrows
export function inspect(card, list, motion) {
  if (box) return;
  before = document.activeElement;
  cards = list.includes(card) ? list : [card];
  still = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  light = [0.5, 0.45];
  goal = [0.34, 0.3];
  zoom = still ? 1 : 0.8;
  moved = last = performance.now();
  down = new Map();
  dragged = false;
  pinch = null;
  box = document.createElement('div');
  box.id = 'inspect';
  box.className = 'onart';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Card up close');
  const many = cards.length > 1;
  box.innerHTML = `<div class="ins-stage"><div class="ins-card"><div class="ins-turn"><div class="ins-front"></div><div class="ins-back"><span>${art.logo(120, 'ins')}</span><i class="gl"></i></div></div></div></div>
    <div class="ins-side"><div class="ins-info" aria-live="polite"></div><div class="acts"><button class="btn pri" data-ins="turn">Turn over</button><button class="btn" data-ins="zoom">Zoom in</button><button class="btn" data-ins="close">Close</button></div>${many ? `<div class="ins-go"><button class="btn ico" data-ins="prev" aria-label="Previous card">${ic('back')}</button><span class="ins-n"></span><button class="btn ico next" data-ins="next" aria-label="Next card">${ic('back')}</button></div>` : ''}</div>`;
  document.body.append(box);
  show(cards.indexOf(card));
  box.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('[data-ins]')?.dataset.ins;
    if (!b && dragged) return; // the end of a drag, not a tap
    if (b === 'turn' || (!b && e.target.closest('.ins-card'))) turn();
    else if (b === 'zoom') setZoom(goalZoom > 1 ? 1 : 1.9);
    else if (b === 'prev') show(at - 1);
    else if (b === 'next') show(at + 1);
    else if (b === 'close' || !e.target.closest('.ins-side')) closeInspect();
  });
  box.addEventListener('pointerdown', e => {
    if (e.isPrimary) {
      down.clear();
      dragged = false;
    }
    if (!e.target.closest('.ins-side')) down.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    pinch = down.size === 2 ? { apart: apart(), zoom: goalZoom } : null;
  });
  for (const n of ['pointerup', 'pointercancel'])
    box.addEventListener(n, e => {
      down.delete(e.pointerId);
      pinch = null;
    });
  box.addEventListener('pointermove', e => {
    const p = down.get(e.pointerId);
    if (p) {
      p.x = e.clientX;
      p.y = e.clientY;
      if (Math.hypot(p.x - p.sx, p.y - p.sy) > 8) dragged = true;
    }
    if (pinch) {
      dragged = true;
      moved = performance.now();
      return setZoom((pinch.zoom * apart()) / pinch.apart);
    }
    const r = $('.ins-stage').getBoundingClientRect(),
      w = $('.ins-card').offsetWidth,
      h = $('.ins-card').offsetHeight;
    if (e.target.closest('.ins-side')) return;
    const in01 = v => Math.min(1, Math.max(0, v));
    goal = [in01((e.clientX - r.left - r.width / 2) / w + 0.5), in01((e.clientY - r.top - r.height / 2) / h + 0.5)];
    moved = performance.now();
  });
  box.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      setZoom(goalZoom * (e.deltaY < 0 ? 1.18 : 1 / 1.18));
    },
    { passive: false },
  );
  $('[data-ins=turn]').focus();
  requestAnimationFrame(frame);
}
export function closeInspect() {
  if (!box) return;
  box.remove();
  box = null;
  cards = [];
  if (before?.isConnected) before.focus({ preventScroll: true });
}
// Comes before the app's own keys, so Escape only closes this.
document.addEventListener(
  'keydown',
  e => {
    if (!box) return;
    e.stopPropagation();
    if (e.key === 'Escape') closeInspect();
    else if (e.key === 'ArrowLeft' && cards.length > 1) show(at - 1);
    else if (e.key === 'ArrowRight' && cards.length > 1) show(at + 1);
    else if (e.key === 'Tab') {
      const l = [...box.querySelectorAll('button')],
        i = l.indexOf(document.activeElement);
      l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
    } else return;
    e.preventDefault();
  },
  true,
);
