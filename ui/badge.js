// Draws the badges, for the PC app and the phone app. The level decides the metal, the shape and everything around it, so a badge
// looks better every time it goes up. The picture in the middle and its color belong to the badge.

import { logoLines } from './art.js';

export const RANKS = ['Locked', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'];
const BY_LEVEL = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6];
// Badges sent by an older version of the app don't say how rare they are.
export const rankOf = b => (b.tier ? (b.rank ?? BY_LEVEL[Math.min(10, b.tier)]) : 0);

const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const SQUARE = 'M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z';
const HEART = 'M12 21.500S1.500 15 1.500 8.200A5.700 5.700 0 0 1 12 5.300a5.700 5.700 0 0 1 10.500 2.900C22.500 15 12 21.500 12 21.500z';
// [color, drawing on a 24 by 24 grid]
const ART = {
  collector: [212, 'M3 4h4v15H3zM8.500 4h4v15h-4zM14.200 5.200l3.900-1 3.700 14.500-3.900 1zM2 20.500h20V22H2z'],
  veteran: [
    28,
    'M5 2h14v3h-1.500c0 4-2.500 5.500-4 7 1.500 1.500 4 3 4 7H19v3H5v-3h1.500c0-4 2.500-5.500 4-7-1.500-1.500-4-3-4-7H5zM9 18.500h6c-.4-1.700-1.700-2.800-3-4-1.300 1.200-2.600 2.300-3 4z',
  ],
  explorer: [165, `${dot(12, 12, 10)}M16.800 7.200l-3 6.600-6.600 3 3-6.600z${dot(12, 12, 1.2)}`],
  perfection: [45, 'M12 1.500l3.100 6.600 7.200.9-5.300 5 1.400 7.200L12 17.700l-6.400 3.500L7 14 1.700 9l7.200-.9z'],
  ripper: [
    288,
    'M5 10l2 1.500L9 10l2 1.500L13 10l2 1.500L17 10l2 1.500V22H5zM12 1l1.300 4L12 7.500 10.700 5zM5 2.500l3.300 3.400-.6 2.300L5 6.200zM19 2.500l-3.300 3.400.6 2.300L19 6.200z',
  ],
  artisan: [338, 'M3 6.500L8 2h7l3 3-2.500 2.500L13 7l-1.500 1.500 10 10-3 3-10-10L6 14 2 10z'],
  crossover: [192, `${dot(8.2, 12, 6.7)}${dot(8.2, 12, 3.7)}${dot(15.8, 12, 6.7)}${dot(15.8, 12, 3.7)}`],
  launcher: [222, `M12 1c4 3 5.500 7 5 12l3 3.500V21l-4.500-2h-7L4 21v-4.500L7 13C6.500 8 8 4 12 1z${dot(12, 9, 2.2)}M10 20h4l-2 3.500z`],
  hoarder: [255, 'M5 3h14l3 10v8H2v-8zM4.600 14.500v4h14.800v-4zM14.500 15.500h3v2h-3z'],
  ready: [140, `${SQUARE}M9 6.500v11l9-5.500z`],
  hopper: [310, `M3 3h8v8H3zM17 2.500l5 8.500H12z${dot(7, 17.5, 4.5)}M17.500 13l4.500 4.500-4.500 4.500-4.500-4.500z`],
  timetravel: [
    188,
    'M12 3a9 9 0 1 1-8.700 11.300l2.900-.8A6 6 0 1 0 7.500 8L10 10.500H2.500V3l2.800 2.800A9 9 0 0 1 12 3zM11 7.500h2v4.200l3 2-1.100 1.700-3.900-2.600z',
  ],
  specialist: [4, `${dot(12, 12, 10.5)}${dot(12, 12, 7)}${dot(12, 12, 3.7)}`],
  regular: [
    24,
    'M3 6h13v2h2.500a3.500 3.500 0 0 1 0 8H16v1a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM16 10.200v3.600h2.300a1.800 1.800 0 0 0 0-3.600zM6 1.500h1.800v3H6zM11 1.500h1.800v3H11z',
  ],
  devoted: [
    14,
    'M12.500 1c1 4.500 6.500 6.500 6.500 13a7 7 0 0 1-14 0c0-3 1.500-5 3-6.500.2 2 .8 3 2 3.500C9.500 7 10.500 3.500 12.500 1zM12 13c-1.500 1.500-2.500 2.500-2.500 4.300a2.500 2.500 0 0 0 5 0c0-1.800-1-2.800-2.500-4.300z',
  ],
  steamtime: [
    208,
    `M10.500 1.500h3l.6 2.700 2 .8 2.300-1.500 2.100 2.100L19 7.900l.8 2 2.700.6v3l-2.700.6-.8 2 1.500 2.300-2.100 2.100-2.300-1.500-2 .8-.6 2.700h-3l-.6-2.700-2-.8-2.300 1.500-2.100-2.100L5 16.100l-.8-2-2.700-.6v-3l2.700-.6.8-2-1.500-2.300 2.100-2.100L7.900 5l2-.8z${dot(12, 12, 3.5)}`,
  ],
  epictime: [
    350,
    'M20.500 1.500h2v2L11.500 15 9 12.500zM6.500 11l6.500 6.500-1.800 1.800-2.200-1.600-3.500 3.500.2 1.300H4L1.500 20v-1.700l1.300.2L6.300 15l-1.600-2.200z',
  ],
  blocks: [112, 'M12 1.500l9 5-9 5-9-5zM2 8.200l9 5V23l-9-5zM22 8.200l-9 5V23l9-5z'],
  beyond: [
    270,
    `${dot(12, 12, 7)}M18.800 8.300c3 .2 4.200 1.200 3.900 2.500-.6 2.500-6.600 5.200-12 6.500C5.500 18.500 1.500 18.200 1.300 16.200c-.1-1 1.300-2.300 3.500-3.500l.4 1.800c-.8.500-1.200.9-1.100 1.100.3.500 3.300.3 6.900-.6 4.800-1.200 9-3.300 9.200-4.200.1-.3-.4-.5-1-.6z`,
  ],
  action: [18, 'M14 1L4 13.500h6.500L8.500 23 20 9.500h-7z'],
  strategy: [232, 'M5 2h3.500v2.500h2V2h3v2.500h2V2H19v6l-2.500 2v6l2 3V22h-13v-3l2-3v-6L5 8z'],
  adventure: [150, 'M1 21L9 7l4 6 2.500-3.500L23 21zM9 10.500L6.500 15l2.500-1 2 1.500.5-1zM8.400 1h1.200l4 2-4 2v2H8.400z'],
  rpg: [
    282,
    'M8.500 1.500h7V4H14v4.500l5.500 9.500a3 3 0 0 1-2.600 4.500H7.100A3 3 0 0 1 4.500 18L10 8.500V4H8.500zM9 14.500L7 18a1 1 0 0 0 .9 1.500h8.200A1 1 0 0 0 17 18l-2-3.500z',
  ],
  simulation: [176, 'M12 2L1 11.500h3V22h6v-6h4v6h6V11.500h3z'],
  racing: [
    358,
    'M4 1.500h2V23H4zM7.500 3h14v11h-14zM11 3v3.700h3.500V3zM18 3v3.700h3.500V3zM7.500 6.700v3.600H11V6.700zM14.500 6.700v3.600H18V6.700zM11 10.300V14h3.500v-3.700zM18 10.300V14h3.500v-3.700z',
  ],
  sports: [
    36,
    'M6 1h4.500L12 5l1.500-4H18l-3.500 8.200a7 7 0 1 1-5 0zM12 11.500l-1.200 2.700-2.900.3 2.200 2-.6 2.900 2.500-1.500 2.500 1.500-.6-2.900 2.200-2-2.900-.3z',
  ],
  indie: [
    52,
    'M12 1.500A7.500 7.500 0 0 1 16.500 15c-.8.700-1 1.500-1 2.500h-7c0-1-.2-1.800-1-2.500A7.500 7.500 0 0 1 12 1.500zM8.500 18.700h7v1.600h-7zM9.700 21.300h4.600l-1 1.700h-2.600z',
  ],
  casual: [
    325,
    'M11 1.500h2v1.600A10 10 0 0 1 22.500 13c-1.600-1.700-4-1.700-5.200 0-1-1.500-2.800-1.900-4.300-1v7a3.500 3.500 0 0 1-7 0h2a1.500 1.500 0 0 0 3 0v-7c-1.500-.9-3.300-.5-4.300 1-1.200-1.700-3.600-1.700-5.200 0A10 10 0 0 1 11 3.100z',
  ],
  mmo: [245, 'M2 4h3v2h2V4h3v4h4V4h3v2h2V4h3v18h-7v-5a3 3 0 0 0-6 0v5H2z'],
  free: [
    128,
    'M2 7h9v5H2zM13 7h9v5h-9zM3.500 13.500H11V22H3.500zM13 13.500h7.500V22H13zM11.500 6s-6 0-6-2.500C5.500 1 10 .8 12 4.500 14 .8 18.500 1 18.500 3.500c0 2.500-6 2.500-6 2.500z',
  ],
  early: [96, 'M11 22v-8C6 14 3 11 2.500 5.500 8 5.500 11 8 12 11c.8-4 4-7.500 9.500-7.500C21.500 10 18 13 13 13.200V22z'],
  trophies: [
    42,
    'M6 2h12v2h4v3a5 5 0 0 1-5 5 6 6 0 0 1-3.500 2.800V18H17v4H7v-4h3.500v-3.200A6 6 0 0 1 7 12a5 5 0 0 1-5-5V4h4zM4 6v1a3 3 0 0 0 2 2.800V6zM18 6v3.800A3 3 0 0 0 20 7V6z',
  ],
  rare: [186, 'M6 3h12l5 6.500L12 22 1 9.500zM7.500 5L4.500 9h4zM12 5L9.800 9h4.400zM16.500 5l-1 4h4zM8.800 11l3.200 7.500L15.200 11z'],
  halfway: [200, `${dot(12, 12, 10)}M12 5v14a7 7 0 0 0 0-14z`],
  dealer: [6, 'M2 6.500L10.500 3 16 16.500 7.500 20zM9 7.500L7.500 11.700 9.500 15.500 11 11.300zM13.500 3h8v14.500h-2.200z'],
  shiny: [
    184,
    'M10 2l2.300 6.700L19 11l-6.700 2.300L10 20l-2.300-6.700L1 11l6.700-2.300zM19 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM19 15l1.100 2.900L23 19l-2.900 1.100L19 23l-1.100-2.900L15 19l2.900-1.100z',
  ],
  binder: [
    16,
    'M1.500 4.500C5 3 9 3.200 11.200 5v16c-2.200-1.800-6.200-2-9.700-.7zM22.500 4.500C19 3 15 3.200 12.800 5v16c2.200-1.800 6.200-2 9.700-.7z',
  ],
  sets: [
    158,
    'M9 2.700a2.500 2.500 0 0 1 5 0V5h5v5h1.400a2.700 2.700 0 0 1 0 5.400H19V21h-5.300v-1.600a2.200 2.200 0 0 0-4.400 0V21H4v-5.700h1.400a2.200 2.200 0 0 0 0-4.400H4V5h5z',
  ],
  epicpull: [
    292,
    'M5 1.500h14a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2zM12 5.500l-1.900 4.200-4.600.5 3.400 3.100-.9 4.500 4-2.200 4 2.200-.9-4.500 3.400-3.100-4.600-.5z',
  ],
  master: [
    20,
    'M7 4h16v2c-3.500 0-6 1.800-6.500 5 0 2 1 3.500 3 4.500V18H21v3H5v-3h1.500v-2.500c2.500-1 3.500-2.800 3.200-5H8C4.500 10.500 2 8.500 1 5.500h6z',
  ],
  treasury: [
    48,
    'M5.500 4h13A4.500 4.500 0 0 1 23 8.500V11h-8.500V9.500h-5V11H1V8.500A4.500 4.500 0 0 1 5.500 4zM1 12.500h8.500V15h5v-2.500H23V21H1zM11 11h2v2.500h-2z',
  ],
  climber: [218, 'M12 1.500l10 8v5l-10-8-10 8v-5zM12 10l10 8v4.500l-10-8-10 8V18z'],
  daily: [344, 'M6 1.500h2.500V4h7V1.500H18V4h4v18H2V4h4zM4.500 9v10.500h15V9zM7 11h3v3H7zM12 11h3v3h-3zM7 15.500h3V18H7z'],
  friends: [
    172,
    'M8.500 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM1 20.500c0-5.500 3-8 7.500-8s7.500 2.500 7.500 8zM16.500 4.500a3.500 3.500 0 1 1-1.300 6.700 6 6 0 0 0 0-6.500zM15.800 12.500c4.500-.5 7.200 2.500 7.200 8h-5c0-3.500-.7-6-2.200-8z',
  ],
  finisher: [40, 'M2 6.500l5.500 4L12 3l4.500 7.500 5.500-4L20 18H4zM4 19.500h16V22H4z'],
  critic: [
    204,
    'M3 2.500h18A1.500 1.500 0 0 1 22.500 4v12a1.500 1.500 0 0 1-1.500 1.500h-8.500L6 22.500v-5H3A1.500 1.500 0 0 1 1.500 16V4A1.500 1.500 0 0 1 3 2.500zM12 4.800l-1.600 3.400-3.700.5 2.700 2.600-.7 3.700 3.300-1.800 3.300 1.800-.7-3.700 2.700-2.600-3.700-.5z',
  ],
  journal: [60, 'M17 1.500L22.500 7l-3 3L14 4.500zM12.800 5.700l5.500 5.500L7.500 22l-6 .5.5-6z'],
  curator: [195, 'M2 4h7.500L12 7h10v13H2zM4.500 10.500v1.600h15v-1.600z'],
  favorites: [346, HEART],
  hunter: [
    265,
    `M12 1.500l2.400 1.800 3-.1.800 2.900 2.500 1.600-1 2.800 1 2.800-2.500 1.600-.5 1.900L20 23l-4-.8L13.500 24 12 18.500 10.500 24 8 22.200 4 23l2.300-6.200-.5-1.900-2.500-1.600 1-2.800-1-2.800 2.500-1.600.8-2.900 3 .1z${dot(12, 10.5, 3.5)}`,
  ],
  grand: [32, [dot(12, 4.5, 3), dot(20, 10.5, 3), dot(17, 19, 3), dot(7, 19, 3), dot(4, 10.5, 3), dot(12, 12, 2.6)].join('')],
  blockparty: [
    100,
    'M4 3.500C9 .5 16 2 19.500 4.500 22 8 23.500 15 20.500 20c0-6-2-9.500-4-11.200L5 20.500 3.500 19 15.200 7.500C13.500 5.500 10 3.500 4 3.500z',
  ],
  nightowl: [
    240,
    'M14 1.500A10.500 10.500 0 1 0 22.500 16 8.500 8.500 0 0 1 14 1.500zM18.500 3l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z',
  ],
  sunrise: [
    34,
    'M12 8a6 6 0 0 1 6 6H6a6 6 0 0 1 6-6zM1 16h22v2H1zM5 20h14v2H5zM11 1.500h2V6h-2zM3.200 5.600l1.500-1.400 3 3.200-1.400 1.400zM20.800 5.600l-1.500-1.400-3 3.200 1.400 1.400z',
  ],
  oldschool: [22, 'M2 2h16l4 4v16H2zM6 4v6h10V4zM12.500 5h2v4h-2zM5.500 13v7h13v-7z'],
  pile: [
    250,
    'M12 1.500l10.500 5L12 11.500l-10.500-5zM3.700 10.500l8.300 4 8.300-4 2.200 1L12 16.500l-10.500-5zM3.700 15.500l8.300 4 8.300-4 2.200 1L12 21.500l-10.500-5z',
  ],
  stone: [170, `M10 1.500a8.500 8.500 0 0 1 6.800 13.600l6 6-2.200 2.200-6-6A8.500 8.500 0 1 1 10 1.500z${dot(10, 10, 5.5)}`],
  jackpot: [0, 'M4 2h17v4l-7.500 16H8l7.200-15H8v3H4z'],
  glitter: [
    300,
    'M12 0l2.500 7.500L21 3l-4.500 6.500L24 12l-7.500 2.500L21 21l-6.500-4.500L12 24l-2.500-7.500L3 21l4.500-6.500L0 12l7.500-2.500L3 3l6.500 4.500z',
  ],
  showoff: [
    320,
    `M12 2c6 0 10.500 3.800 10.500 8.500 0 3.500-2.800 5.500-6 5.500h-2c-1.500 0-2 1.200-1.200 2.300 1 1.500.3 3.700-2 3.700A10 10 0 0 1 12 2z${dot(7, 10.2, 1.7)}${dot(11.5, 6.7, 1.7)}${dot(16.8, 9.2, 1.7)}`,
  ],
  allrounder: [145, SQUARE + [dot(7, 7, 1.9), dot(17, 7, 1.9), dot(12, 12, 1.9), dot(7, 17, 1.9), dot(17, 17, 1.9)].join('')],
  legend: [
    12,
    'M12 1l2 5 5.500.3-4.300 3.400 1.500 5.300L12 12l-4.700 3 1.500-5.300L4.500 6.300 10 6zM1 9c1 6 5 10.500 10 11.500V23C5 22 .5 17 1 9zM23 9c-1 6-5 10.500-10 11.500V23C19 22 23.500 17 23 9z',
  ],
  service: [205, ''],
  creator: [215, ''],
};

// ---- frames ----
// All of them are drawn on a 120 by 120 grid around 60, 57.
const CX = 60,
  CY = 57;
const at = (deg, r) => {
  const t = ((deg - 90) * Math.PI) / 180;
  return `${(CX + r * Math.cos(t)).toFixed(1)} ${(CY + r * Math.sin(t)).toFixed(1)}`;
};
const poly = (n, r, turn = 0) => 'M' + Array.from({ length: n }, (_, i) => at((i * 360) / n + turn, r)).join('L') + 'Z';
const star = (n, out, inn) => 'M' + Array.from({ length: n * 2 }, (_, i) => at((i * 180) / n, i % 2 ? inn : out)).join('L') + 'Z';
const SHIELD = 'M60 18C70 25 82 27 93 26C96 52 90 78 60 97C30 78 24 52 27 26C38 27 50 25 60 18Z';
const CREST = 'M60 16L72 24L93 23L95 44C95 66 84 84 60 98C36 84 25 66 25 44L27 23L48 24Z';
export const SHAPES = ['', `M22 57a38 38 0 1 0 76 0a38 38 0 1 0 -76 0Z`, poly(8, 41, 22.5), SHIELD, poly(6, 43), CREST, CREST];
const both = d => `<path d="${d}"/><path d="${d}" transform="matrix(-1 0 0 1 120 0)"/>`;
const WING = {
  3: 'M28 44L10 38L16 50L8 54L18 62L13 68L29 70Z',
  4: 'M27 34L6 24L10 38L2 40L10 52L4 56L14 66L10 71L30 78Z',
  5: 'M28 36C18 32 10 26 5 16C2 28 4 36 9 42L1 42C3 52 8 57 14 60L7 63C12 72 20 76 31 77Z',
  6: 'M30 38C18 32 8 20 4 6C-1 20 0 30 5 38L-3 36C-2 48 3 55 10 59L2 61C7 71 15 75 22 76L16 80C23 86 32 86 40 84Z',
};
const CROWN = 'M43 20L40 4L50 11L60 0L70 11L80 4L77 20Z';
const LEAF = [0, 1, 2, 3, 4]
  .map(i => {
    const a = 205 + i * 17,
      [x, y] = at(a, 48).split(' ');
    return `<ellipse cx="${x}" cy="${y}" rx="3.600" ry="8" transform="rotate(${a + 28} ${x} ${y})"/>`;
  })
  .join('');
const gem = (x, y, r) =>
  `<path class="bgem" d="M${x} ${y - r}L${x + r * 0.8} ${y}L${x} ${y + r}L${x - r * 0.8} ${y}Z"/><path d="M${x} ${y - r}L${x + r * 0.8} ${y}L${x} ${y}Z" fill="#fff" opacity=".55"/>`;
const spark = (x, y, r, i) =>
  `<path class="bsp" style="--i:${i}" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;

// [light, middle, dark] of each metal
const METAL = [
  ['#8a94a6', '#5b6476', '#333b49'],
  ['#d5dbe5', '#8b95a6', '#4a5363'],
  ['#b9f5cd', '#37b56f', '#0f5a35'],
  ['#c4e6ff', '#2f86f0', '#0c3b94'],
  ['#f0ccff', '#a83cf0', '#4c0f94'],
  ['#fff6c2', '#f5b524', '#8f4c04'],
  ['#ffd0e6', '#ff3d7f', '#6a1cff'],
];
const stops = l => l.map((c, i) => `<stop offset="${i / (l.length - 1)}" stop-color="${c}"/>`).join('');
// One set of paints for every badge on the page.
const PAINTS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${METAL.map(
  (m, i) => `<linearGradient id="bdm${i}" x1=".2" y1="0" x2=".8" y2="1">${stops([m[0], m[1], m[2], m[1]])}</linearGradient>`,
).join(
  '',
)}<linearGradient id="bdp" x1="0" y1="0" x2="1" y2="1">${stops(['#ff5c8a', '#ffb13d', '#fff27a', '#4df0c0', '#4aa8ff', '#b566ff', '#ff5cc8'])}</linearGradient><linearGradient id="bdf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></linearGradient><linearGradient id="bdg" x1="0" y1="0" x2="0" y2="1">${stops(['#ffffff', '#cfdcf2'])}</linearGradient><linearGradient id="bdgg" x1="0" y1="0" x2="0" y2="1">${stops(['#fffbe0', '#ffd257'])}</linearGradient><linearGradient id="bds" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>${SHAPES.map((d, i) => (d ? `<clipPath id="bdc${i}"><path d="${d}"/></clipPath>` : '')).join('')}</defs></svg>`;
document.body.insertAdjacentHTML('beforeend', PAINTS);

const metal = r => `url(#${r === 6 ? 'bdp' : 'bdm' + r})`;
// Behind the badge: rays, wings, leaves. plus: the second level with the same look, which gets something extra.
function behind(r, plus) {
  let o = '';
  if (r >= 5)
    o += `<path class="brays" d="${star(r === 6 ? 16 : 12, r === 6 ? 60 : 57, 30)}" fill="${metal(r)}" opacity="${r === 6 ? 0.55 : 0.42}"/>`;
  if (r === 4) o += `<path d="${star(plus ? 12 : 8, 54, 42)}" fill="url(#bdm4)" opacity=".75"/>`;
  if (WING[r]) o += `<g fill="${metal(r)}" stroke="${METAL[r][2]}" stroke-width="1.500" stroke-linejoin="round">${both(WING[r])}</g>`;
  return o;
}
function inFront(r, plus, label) {
  let o = '';
  if (r === 1 && plus)
    o += [45, 135, 225, 315]
      .map(a => at(a, 38).split(' '))
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="#f1f4fa" stroke="#4a5363" stroke-width="1.500"/>`)
      .join('');
  if (r === 5) o += `<g fill="url(#bdm5)" stroke="#8f4c04" stroke-width=".8">${LEAF}<g transform="matrix(-1 0 0 1 120 0)">${LEAF}</g></g>`;
  if (r >= 5)
    o += `<path d="${CROWN}" transform="${r === 6 ? '' : 'translate(12 5) scale(.8)'}" fill="${metal(r)}" stroke="${METAL[r][2]}" stroke-width="1.500" stroke-linejoin="round"/>`;
  if (r === 2 && plus) o += gem(60, 17, 6);
  if (r === 3) o += gem(60, 19, plus ? 8 : 6) + (plus ? gem(27, 28, 5) + gem(93, 28, 5) : '');
  if (r === 4) o += gem(60, 14, plus ? 10 : 8) + (plus ? gem(23, 36, 6) + gem(97, 36, 6) : '');
  if (r === 5) o += gem(60, 14, 5);
  if (r === 6) o += gem(60, 13, 6) + gem(26, 26, 5) + gem(94, 26, 5);
  if (label) {
    const w = Math.max(26, 14 + label.length * 8.5),
      x = 60 - w / 2;
    if (r >= 3)
      o += `<path d="M${x - 11} 90L${x + 6} 88V106L${x - 11} 109L${x - 6} 99.500ZM${120 - x + 11} 90L${120 - x - 6} 88V106L${120 - x + 11} 109L${120 - x + 6} 99.500Z" fill="${METAL[r][2]}"/>`;
    o += `<rect x="${x}" y="86" width="${w}" height="21" rx="${r === 1 ? 10.5 : 5}" fill="#0b101b" stroke="${metal(r)}" stroke-width="3"/><text class="bdt" x="60" y="97" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="800" fill="#fff">${label}</text>`;
  }
  if (r === 5) o += spark(96, 20, 7, 0) + spark(22, 70, 5, 2);
  if (r === 6) o += spark(104, 34, 8, 0) + spark(14, 26, 6, 1) + spark(20, 88, 7, 2) + spark(100, 80, 5, 3);
  return o;
}
const ring = r =>
  `<path d="${SHAPES[r]}" fill="none" stroke="#070b14" stroke-width="${r === 1 ? 9 : 11}" stroke-linejoin="round" opacity=".55"/><path d="${SHAPES[r]}" fill="none" stroke="${metal(r)}" stroke-width="${[0, 6, 7, 7.5, 8, 8, 8.5][r]}" stroke-linejoin="round"/><path d="${SHAPES[r]}" fill="none" stroke="#fff" stroke-width="1.200" opacity=".45" transform="translate(6 5.300) scale(.9)" stroke-linejoin="round"/>`;
const shine = r =>
  r >= 5 ? `<g clip-path="url(#bdc${r})"><rect class="bshine" x="-40" y="0" width="30" height="120" fill="url(#bds)"/></g>` : '';
const svg = (s, cls, h, inner, label) =>
  `<svg class="bd ${cls}" width="${s}" height="${s}" viewBox="0 0 120 120" style="--h:${h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${inner}</svg>`;

// Each look of the service badge lasts for some years. From this year on it has something extra, and keeps it.
const EXTRA_FROM = [0, 2, 4, 8, 12, 15, 20];
// One piece of the ring for every year.
function yearRing(y, gold) {
  const step = 360 / y,
    gap = y === 1 ? 0 : Math.min(9, step * 0.3);
  const ring =
    y === 1
      ? `<circle cx="60" cy="57" r="26"/>`
      : Array.from(
          { length: y },
          (_, i) => `<path d="M${at(i * step + gap / 2, 26)}A26 26 0 ${step - gap > 180 ? 1 : 0} 1 ${at((i + 1) * step - gap / 2, 26)}"/>`,
        ).join('');
  return `<circle cx="60" cy="57" r="21" fill="#0b101b" opacity=".55"/><g fill="none" stroke="url(#${gold})" stroke-width="4">${ring}</g><text class="bdt" x="60" y="58" text-anchor="middle" dominant-baseline="central" font-size="${y > 9 ? 25 : 30}" font-weight="800" fill="#fff">${y}</text>`;
}
export function badge(b, s = 64) {
  const r = rankOf(b),
    look = r || 1,
    [h, d] = ART[b.id] || ART.collector;
  const plus = b.id === 'service' ? b.years >= EXTRA_FROM[r] : !b.single && b.tier < 10 && b.tier % 2 === 0;
  const label = !r ? '' : b.id === 'service' ? (b.years === 1 ? 'YEAR' : 'YEARS') : b.single || b.id === 'creator' ? '★' : String(b.tier);
  const gold = r >= 5 ? 'bdgg' : 'bdg';
  const face =
    b.id === 'service'
      ? yearRing(b.years, gold)
      : b.id === 'creator'
        ? `<g transform="translate(27.500 23) scale(.265)">${logoLines}</g>`
        : `<g transform="translate(36.500 ${r ? 30 : 34}) scale(1.960)" fill-rule="evenodd"><path d="${d}" fill="#000" opacity=".4" transform="translate(0 1.200)"/><path d="${d}" fill="url(#${gold})"/></g>`;
  const lock = r
    ? ''
    : '<g fill="#0b101b" stroke="#8a94a6" stroke-width="2.500"><circle cx="60" cy="97" r="11"/></g><path d="M56.800 96.500v-3a3.200 3.200 0 0 1 6.400 0v3" fill="none" stroke="#dfe5ee" stroke-width="1.900"/><rect x="54.700" y="96" width="10.600" height="7.600" rx="1.500" fill="#dfe5ee"/>';
  return svg(
    s,
    `bk${r}`,
    h,
    `${behind(r, plus)}<path class="bfield" d="${SHAPES[look]}"/><path d="${SHAPES[look]}" fill="url(#bdf)"/>${face}${shine(r)}${ring(look)}${inFront(r, plus, label)}${lock}`,
    `${RANKS[r]} badge`,
  );
}
// The badge crafted from a game's cards: the same frames around the game's own picture.
// foil: the one for a complete foil set, which has no levels.
export function gameBadge(picture, level, s, h, foil) {
  const r = foil ? 6 : Math.min(5, Math.max(1, level));
  return `<span class="gbd" style="--s:${s}px;--h:${h}">${svg(s, `bk${r}`, h, behind(r, false))}<span class="gbp gb${r}">${picture}</span>${svg(s, `bk${r}`, h, shine(r) + ring(r) + inFront(r, false, foil ? 'Foil' : String(level)))}</span>`;
}
