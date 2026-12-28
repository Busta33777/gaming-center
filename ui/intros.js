// The opening animations people can pick from in Settings. Each one is some markup, its length and its sounds; the movement and
// its timings are in style.css under the same name. Whatever has data-hole is where the app shows through at the end.
// what: { name (who is signed in, already safe to use as HTML; empty if nobody is), level (empty too), covers (pictures of the most played games), logo(size, id) }
const hello = what => (what.name ? `<span>Welcome back, ${what.name}</span>` : '');
const word = what => `<div class="iw2"><b>Gaming Center</b>${hello(what)}</div>`;

// ---- letters made of blocks, for Arcade ----
const LETTERS = {
  G: '01110 10001 10000 10111 10001 10001 01110',
  A: '01110 10001 10001 11111 10001 10001 10001',
  M: '10001 11011 10101 10101 10001 10001 10001',
  I: '11111 00100 00100 00100 00100 00100 11111',
  N: '10001 11001 10101 10011 10001 10001 10001',
  C: '01110 10001 10000 10000 10000 10001 01110',
  E: '11111 10000 10000 11110 10000 10000 11111',
  T: '11111 00100 00100 00100 00100 00100 00100',
  R: '11110 10001 10001 11110 10100 10010 10001',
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
    // The logo assembles like the machine it is drawn from: disc, G, then the arm swings round and locks.
    id: 'machine',
    name: 'Machine',
    about: 'The logo builds itself',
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
    html: what => `<div class="iglow"></div><div class="istage"><div class="ilogo" data-hole><i class="iring"></i><i class="iring two"></i><svg viewBox="0 0 256 256"><defs><linearGradient id="ing" x1=".15" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#0b1a38"/><stop offset=".5" stop-color="#124a94"/><stop offset="1" stop-color="#25b4f2"/></linearGradient></defs>
<circle class="idisc" cx="128" cy="128" r="124" fill="url(#ing)"/><path class="iarc" pathLength="100" d="M181 83 A69 69 0 1 0 197 128" fill="none" stroke="#fff" stroke-width="25" stroke-linecap="round"/>
<g class="iarm"><path d="M112 114 L190 109 A21 21 0 0 1 193 150 L118 146 Z" fill="#fff"/><circle cx="193" cy="129" r="29" fill="#fff"/><circle cx="193" cy="129" r="14" fill="#1a78c4"/></g>
<g class="ihub"><circle cx="116" cy="130" r="32" fill="#fff"/><circle cx="116" cy="130" r="19" fill="none" stroke="#124a94" stroke-width="7"/></g></svg></div>
<div class="iword"><b>Gaming Center</b>${hello(what)}</div></div>`,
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
      `<div class="istg ar"><div class="ar-tube"><i class="ar-sun"></i><i class="ar-floor"></i><div class="ar-mid"><div class="ar-word" data-hole>${blocks(['GAMING', 'CENTER'], 'arw')}</div><div class="ar-load"><i></i></div><p>${what.name ? `<b>Player 1</b><span>${what.name}</span>` : ''}${what.level ? `<b>Level</b><span>${what.level}</span>` : ''}</p></div><i class="ar-lines"></i></div></div>`,
    thumb: () => `<i class="th-floor"></i>${blocks(['GC'], 'th3')}`,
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
