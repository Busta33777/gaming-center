// The opening animations people can pick from in Settings. Each one is some markup, its length and its sounds; the movement and
// its timings are in style.css under the same name. Whatever has data-hole is where the app shows through at the end.
// what: { name (who is signed in, already safe to use as HTML; empty if nobody is), level (empty too), covers (pictures of the most played games), logo(size, id) }
import { mark, NAME } from './art.js';

const hello = what => (what.name ? `<span>Welcome back, ${what.name}</span>` : '');
const word = what => `<div class="iw2"><b>${NAME}</b>${hello(what)}</div>`;

// ---- letters made of blocks, for Arcade ----
const LETTERS = {
  R: '11110 10001 10001 11110 10100 10010 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  E: '11111 10000 10000 11110 10000 10000 11111',
  X: '10001 10001 01010 00100 01010 10001 10001',
};
function blocks(lines, id) {
  const wide = Math.max(...lines.map(l => l.length)) * 6 - 1,
    high = lines.length * 9 - 2;
  let out = '';
  lines.forEach((line, n) =>
    [...line].forEach((ch, c) =>
      LETTERS[ch].split(' ').forEach((row, y) =>
        [...row].forEach((on, x) => {
          if (on !== '1') return;
          const px = c * 6 + x,
            py = n * 9 + y;
          out += `<rect x="${px}" y="${py}" width=".92" height=".92" style="--d:${(0.55 + px * 0.014 + ((px * 7 + py * 13) % 11) * 0.022).toFixed(3)}s"/>`;
        }),
      ),
    ),
  );
  return `<svg viewBox="0 0 ${wide} ${high}"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${high}"><stop offset="0" stop-color="color-mix(in srgb, var(--b) 62%, #fff)"/><stop offset="1" stop-color="color-mix(in srgb, var(--a) 80%, #fff)"/></linearGradient></defs><g fill="url(#${id})">${out}</g></svg>`;
}

const WALL = 18;
const tile = (what, i) => what.covers[i % what.covers.length] || what.logo(56, 'gw' + i);

export const intros = [
  {
    // The ribbon is drawn in one go, from the foot of the R to the tip of the X, then the other arm crosses behind it.
    id: 'machine',
    name: 'Ribbon',
    about: 'The logo draws itself',
    ms: 2600,
    sounds: [
      [
        [
          [98, 0, 0.5],
          [147, 0.3, 0.35],
          [196, 0.5, 0.3],
          [247, 0.7, 0.25],
        ],
        'sine',
        0.05,
      ],
      [
        [
          [392, 1.2, 0.5],
          [494, 1.2, 0.6],
          [587, 1.26, 0.7],
          [784, 1.34, 0.9],
        ],
        'triangle',
        0.045,
      ],
    ],
    html: what => {
      const m = mark('ing');
      return `<div class="iglow"></div><div class="istage"><div class="ilogo" data-hole><i class="iring"></i><i class="iring two"></i><svg viewBox="40 40 1640 930"><defs>${m.defs}
<mask id="ingm" maskUnits="userSpaceOnUse" x="0" y="0" width="1720" height="1000"><path class="iarc" pathLength="100" d="M90 960C230 700 230 430 380 270C520 100 820 60 885 280C920 440 800 540 690 525C560 520 500 580 560 690C640 850 860 960 1040 800C1220 640 1360 200 1680 90"/></mask>
<mask id="ingn" maskUnits="userSpaceOnUse" x="0" y="0" width="1720" height="1000"><path class="iarc bk" pathLength="100" d="M780 60C1000 180 1200 600 1360 780C1460 880 1560 900 1700 920"/></mask></defs>
<g mask="url(#ingn)">${m.back}</g><g mask="url(#ingm)">${m.front}</g></svg></div>
<div class="iword"><b>${NAME}</b>${hello(what)}</div></div>`;
    },
    thumb: what => `<i class="th-ring"></i>${what.logo(46, 'th1')}`,
  },
  {
    // A booster pack rips open and the card in the middle turns out to be the logo.
    id: 'pull',
    name: 'Rare pull',
    about: 'A booster pack rips open',
    ms: 3000,
    sounds: [
      [
        [
          [110, 0.05, 0.1],
          [116, 0.2, 0.1],
          [123, 0.35, 0.1],
          [130, 0.5, 0.12],
        ],
        'triangle',
        0.05,
      ],
      [
        [
          [220, 0.68, 0.18],
          [330, 0.76, 0.18],
          [440, 0.84, 0.2],
        ],
        'sine',
        0.05,
      ],
      [
        [
          [523, 1.52, 0.5],
          [659, 1.6, 0.55],
          [784, 1.68, 0.65],
          [1047, 1.78, 0.9],
        ],
        'triangle',
        0.045,
      ],
    ],
    html: what =>
      `<div class="istg pl"><div class="pl-box" data-hole><i class="pl-rays"></i>${[-2, -1, 1, 2].map(n => `<i class="pl-card" style="--n:${n}"></i>`).join('')}<div class="pl-win"><i class="pl-back"></i><div class="pl-face">${what.logo(112, 'plf')}${what.level ? `<small>Level ${what.level}</small>` : ''}</div></div><div class="pl-pack"><i class="pl-top"></i><div class="pl-bot">${what.logo(84, 'plp')}</div></div><i class="pl-flash"></i></div>${word(what)}</div>`,
    thumb: what =>
      `<i class="th-card" style="--n:-1"></i><i class="th-card" style="--n:1"></i><i class="th-card top" style="--n:0">${what.logo(24, 'th2')}</i>`,
  },
  {
    // An old screen switches on, the name builds out of blocks, and the player's level loads in.
    id: 'arcade',
    name: 'Arcade',
    about: 'An old screen switches on',
    ms: 3000,
    sounds: [
      [
        [
          [60, 0, 0.12],
          [1800, 0.04, 0.03],
        ],
        'square',
        0.02,
      ],
      [
        [
          [262, 0.6, 0.07],
          [330, 0.72, 0.07],
          [392, 0.84, 0.07],
          [523, 0.96, 0.07],
          [392, 1.08, 0.07],
          [523, 1.2, 0.07],
          [659, 1.32, 0.12],
        ],
        'square',
        0.018,
      ],
      [
        [
          [784, 2.05, 0.08],
          [1047, 2.15, 0.3],
        ],
        'square',
        0.02,
      ],
    ],
    html: what =>
      `<div class="istg ar"><div class="ar-tube"><i class="ar-sun"></i><i class="ar-floor"></i><div class="ar-mid"><div class="ar-word" data-hole>${blocks(['ROVEX'], 'arw')}</div><div class="ar-load"><i></i></div><p>${what.name ? `<b>Player 1</b><span>${what.name}</span>` : ''}${what.level ? `<b>Level</b><span>${what.level}</span>` : ''}</p></div><i class="ar-lines"></i></div></div>`,
    thumb: () => `<i class="th-floor"></i>${blocks(['RX'], 'th3')}`,
  },
  {
    // The player's most played games fly in as a wall, then get pulled into the logo.
    id: 'games',
    name: 'Your games',
    about: 'Your most played games fly in',
    ms: 3200,
    covers: true,
    sounds: [
      [
        [
          [131, 0, 0.7],
          [165, 0.2, 0.6],
          [196, 0.4, 0.6],
        ],
        'sine',
        0.05,
      ],
      [
        [
          [392, 1.42, 0.14],
          [330, 1.52, 0.14],
          [262, 1.62, 0.16],
        ],
        'sine',
        0.045,
      ],
      [
        [
          [196, 1.88, 0.8],
          [392, 1.88, 0.7],
          [587, 1.94, 0.8],
          [784, 2.02, 1],
        ],
        'triangle',
        0.04,
      ],
    ],
    html: what =>
      `<div class="istg gw"><i class="gw-glow"></i><div class="gw-wall">${Array.from({ length: WALL }, (_, i) => {
        const x = (i % 6) - 2.5,
          y = Math.floor(i / 6) - 1;
        return `<div class="gw-c" style="--x:${x};--y:${y};--i:${((i * 7) % WALL) * 0.024}s;--o:${((Math.abs(x) + Math.abs(y)) * 0.05).toFixed(3)}s;--h:${i % 2 ? 1 : -1}">${tile(what, i)}</div>`;
      }).join(
        '',
      )}</div><div class="gw-mid"><div class="gw-logo" data-hole><i class="gw-ring"></i>${what.logo(150, 'gwl')}</div>${word(what)}</div></div>`,
    thumb: what => `<div class="th-wall">${Array.from({ length: 8 }, (_, i) => `<div>${tile(what, i)}</div>`).join('')}</div>`,
  },
];
export const introOf = id => intros.find(x => x.id === id) || intros[0];
