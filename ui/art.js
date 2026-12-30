// Everything visual the person can pick from: logo, accents, themes, avatars, backgrounds, frames, titles.

// Logo: an R and an X made of one ribbon. back is the arm of the X behind it, front the ribbon itself.
export function mark(id = 'rx') {
  const u = n => `url(#${id}${n})`;
  return {
    defs: `<linearGradient id="${id}x" gradientUnits="userSpaceOnUse" x1="850" y1="110" x2="1600" y2="910"><stop offset="0" stop-color="#4a94e6"/><stop offset="0.2" stop-color="#4663b8"/><stop offset="0.42" stop-color="#5433a6"/><stop offset="0.62" stop-color="#40309a"/><stop offset="0.8" stop-color="#4f79c4"/><stop offset="1" stop-color="#4cc8ec"/></linearGradient>
<linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="820" y1="400" x2="610" y2="580"><stop offset="0" stop-color="#33327f"/><stop offset="1" stop-color="#4a2fa6"/></linearGradient>
<linearGradient id="${id}l" gradientUnits="userSpaceOnUse" x1="500" y1="170" x2="190" y2="910"><stop offset="0" stop-color="#381c90"/><stop offset="0.2" stop-color="#4a25b6"/><stop offset="0.36" stop-color="#6a2ce8"/><stop offset="0.56" stop-color="#6d78de"/><stop offset="0.76" stop-color="#3fb8e6"/><stop offset="1" stop-color="#2ff0ea"/></linearGradient>
<linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="420" y1="350" x2="270" y2="840"><stop offset="0" stop-color="#a99cff" stop-opacity="0"/><stop offset="0.35" stop-color="#8fb4ff" stop-opacity="0.5"/><stop offset="0.7" stop-color="#6ff0f2" stop-opacity="0.6"/><stop offset="1" stop-color="#6ff0f2" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="230" y1="420" x2="900" y2="470"><stop offset="0" stop-color="#7fb4ee"/><stop offset="0.25" stop-color="#35eee8"/><stop offset="0.6" stop-color="#2fe0ea"/><stop offset="0.85" stop-color="#45e0f6"/><stop offset="1" stop-color="#4c98ea"/></linearGradient>
<linearGradient id="${id}d" gradientUnits="userSpaceOnUse" x1="850" y1="250" x2="780" y2="580"><stop offset="0" stop-color="#4f86d6" stop-opacity="0"/><stop offset="1" stop-color="#4f7bd2" stop-opacity="0.95"/></linearGradient>
<linearGradient id="${id}u" gradientUnits="userSpaceOnUse" x1="560" y1="520" x2="850" y2="930"><stop offset="0" stop-color="#a94cfa"/><stop offset="0.2" stop-color="#b04dfa"/><stop offset="0.42" stop-color="#5d74dc"/><stop offset="0.7" stop-color="#38bfe8"/><stop offset="1" stop-color="#2ff2ea"/></linearGradient>
<linearGradient id="${id}a" gradientUnits="userSpaceOnUse" x1="840" y1="820" x2="1600" y2="120"><stop offset="0" stop-color="#341c92"/><stop offset="0.2" stop-color="#4c25b8"/><stop offset="0.4" stop-color="#7d22f5"/><stop offset="0.62" stop-color="#8f48ff"/><stop offset="1" stop-color="#9a2cff"/></linearGradient>
<linearGradient id="${id}h" gradientUnits="userSpaceOnUse" x1="1370" y1="190" x2="1130" y2="640"><stop offset="0" stop-color="#b9b4ff" stop-opacity="0.25"/><stop offset="0.45" stop-color="#c3c9ff" stop-opacity="0.8"/><stop offset="1" stop-color="#8f7cf5" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}w" gradientUnits="userSpaceOnUse" x1="420" y1="200" x2="820" y2="560"><stop offset="0" stop-color="#d8fbff" stop-opacity="0.35"/><stop offset="0.5" stop-color="#e6fbff" stop-opacity="0.95"/><stop offset="1" stop-color="#a9dcff" stop-opacity="0.7"/></linearGradient>
<linearGradient id="${id}v" gradientUnits="userSpaceOnUse" x1="600" y1="470" x2="1200" y2="720"><stop offset="0" stop-color="#f0a8ff" stop-opacity="0.8"/><stop offset="0.45" stop-color="#dff6ff" stop-opacity="0.95"/><stop offset="1" stop-color="#bdf3ff" stop-opacity="0.75"/></linearGradient>
<linearGradient id="${id}e" gradientUnits="userSpaceOnUse" x1="1620" y1="130" x2="1200" y2="700"><stop offset="0" stop-color="#c77bff" stop-opacity="0.3"/><stop offset="1" stop-color="#e2a6ff" stop-opacity="0.85"/></linearGradient>`,
    back: `<path fill="${u('x')}" d="M790 94C930 118 1030 226 1190 428L1303 566C1440 744 1530 850 1648 903C1500 930 1380 906 1290 806C1230 744 1180 676 1100 574L946 384L860 240Z"/>`,
    front: `<path fill="${u('f')}" d="M822 362C790 432 712 462 622 467C586 490 594 552 632 601C664 599 690 592 712 585C800 540 842 452 822 362Z"/>
<path fill="${u('l')}" d="M75 913C176 720 208 500 280 372C340 228 440 157 560 157C634 157 694 176 730 212C600 212 504 258 440 398C388 514 372 640 312 756C262 870 172 916 75 913Z"/>
<path fill="${u('s')}" d="M440 330C322 420 292 530 301 640C306 710 292 770 250 850C318 790 338 690 350 612C364 520 396 430 440 330Z"/>
<path fill="${u('b')}" d="M75 913C166 740 206 476 300 306C384 160 530 78 680 80C846 82 950 190 949 322C947 452 848 552 712 585C796 536 842 446 822 360C796 244 690 166 560 167C440 168 340 246 285 390C226 540 190 716 75 913Z"/>
<path fill="${u('d')}" d="M845 160C920 200 950 262 949 322C947 452 848 552 712 585C796 536 842 446 822 360Z"/>
<path fill="${u('w')}" d="M400 226C450 168 510 147 570 147C710 149 824 246 844 366C856 456 806 540 712 585C796 536 836 446 818 362C792 246 690 168 560 167C500 167 446 186 400 226Z"/>
<path fill="${u('a')}" d="M800 779C950 776 1040 680 1100 574C1190 416 1266 268 1370 188C1440 130 1540 108 1643 120C1530 190 1452 316 1392 418C1330 520 1262 636 1200 706C1120 796 1040 833 945 833C880 832 834 812 800 779Z"/>
<path fill="${u('h')}" d="M1196 412C1250 316 1300 240 1368 190C1312 268 1300 340 1284 410C1264 494 1230 566 1160 640C1110 690 1060 700 1020 690C1090 610 1140 510 1196 412Z"/>
<path fill="${u('e')}" d="M1643 120C1530 190 1452 316 1392 418C1330 520 1262 636 1200 706C1250 622 1310 520 1362 432C1430 312 1520 180 1643 120Z"/>
<path fill="${u('u')}" d="M622 467C540 494 476 540 475 600C478 720 600 936 834 936C1010 936 1130 800 1200 706C1120 796 1040 833 945 833C780 830 660 690 612 584C588 526 596 482 622 467Z"/>
<path fill="${u('v')}" d="M622 467C584 480 572 532 594 590C640 706 770 856 950 856C1050 854 1140 790 1200 706C1120 796 1040 833 945 833C780 830 660 690 612 584C590 528 598 484 622 467Z"/>`,
  };
}
// size is its height. The ribbon is wide, so the picture is a third wider than that.
export const logo = (size = 32, id = 'lg') => {
  const m = mark(id);
  return `<svg class="logo" width="${Math.round(size * 1.35)}" height="${size}" viewBox="40 -100 1640 1215" aria-hidden="true"><defs>${m.defs}</defs>${m.back}${m.front}</svg>`;
};
// The logo in white, for badges. It fits in 256 by 256.
export const logoLines = `<g transform="translate(0 53) scale(.149)" fill="#fff"><path d="M790 94C930 118 1030 226 1190 428L1303 566C1440 744 1530 850 1648 903C1500 930 1380 906 1290 806C1230 744 1180 676 1100 574L946 384L860 240Z" opacity="0.55"/><path d="M822 362C790 432 712 462 622 467C586 490 594 552 632 601C664 599 690 592 712 585C800 540 842 452 822 362Z" opacity="0.5"/><path d="M75 913C176 720 208 500 280 372C340 228 440 157 560 157C634 157 694 176 730 212C600 212 504 258 440 398C388 514 372 640 312 756C262 870 172 916 75 913Z" opacity="0.75"/><path d="M75 913C166 740 206 476 300 306C384 160 530 78 680 80C846 82 950 190 949 322C947 452 848 552 712 585C796 536 842 446 822 360C796 244 690 166 560 167C440 168 340 246 285 390C226 540 190 716 75 913Z"/><path d="M800 779C950 776 1040 680 1100 574C1190 416 1266 268 1370 188C1440 130 1540 108 1643 120C1530 190 1452 316 1392 418C1330 520 1262 636 1200 706C1120 796 1040 833 945 833C880 832 834 812 800 779Z" opacity="0.85"/><path d="M622 467C540 494 476 540 475 600C478 720 600 936 834 936C1010 936 1130 800 1200 706C1120 796 1040 833 945 833C780 830 660 690 612 584C588 526 596 482 622 467Z"/></g>`;
export const NAME = '<i class="wm">ROVEX</i>';

export const accents = [
  ['rovex', 'Aurora Wave', '#8000ff', '#00f5ff'],
  ['tide', 'Tide', '#3b8cff', '#2fd4f0'],
  ['cobalt', 'Cobalt', '#4a6bff', '#7aa2ff'],
  ['steamy', 'Harbor', '#66c0f4', '#1f74b8'],
  ['ice', 'Ice', '#8fe3ff', '#c9f3ff'],
  ['mint', 'Mint', '#3ee6b0', '#8df5d4'],
  ['emerald', 'Emerald', '#18c37e', '#6be08a'],
  ['lime', 'Lime', '#a8e636', '#d8f35a'],
  ['toxic', 'Toxic', '#5dff3b', '#c8ff2e'],
  ['gold', 'Gold', '#ffc83d', '#ffe48a'],
  ['amber', 'Amber', '#ff9f1c', '#ffcf5c'],
  ['ember', 'Ember', '#ff6a2b', '#ffb04a'],
  ['lava', 'Lava', '#ff3d2e', '#ff8a3d'],
  ['crimson', 'Crimson', '#f0304f', '#ff7188'],
  ['ruby', 'Ruby', '#d81e5b', '#ff5c8d'],
  ['rose', 'Rose', '#ff6fa3', '#ffb3cd'],
  ['bubblegum', 'Bubblegum', '#ff5fd2', '#ffa8ea'],
  ['magenta', 'Magenta', '#e53dff', '#ff7ad9'],
  ['violet', 'Violet', '#9a5cff', '#c79bff'],
  ['ultraviolet', 'Ultraviolet', '#6b2cff', '#d13bff'],
  ['indigo', 'Indigo', '#5a55f4', '#9f8bff'],
  ['sunset', 'Sunset', '#ff5e62', '#ffb347'],
  ['vapor', 'Vaporwave', '#ff71ce', '#01cdfe'],
  ['aurora', 'Aurora', '#00e0a4', '#8b6bff'],
  ['peacock', 'Peacock', '#00b8a9', '#2f6fff'],
  ['copper', 'Copper', '#d98452', '#f3c19a'],
  ['sand', 'Sand', '#e0c9a0', '#f6e8cc'],
  ['silver', 'Silver', '#b9c4d6', '#eef3fb'],
  ['mono', 'White', '#ffffff', '#cfd6e4'],
  ['blood', 'Blood Moon', '#b3122f', '#ff5a36'],
  ['cyber', 'Cyber', '#fcee0a', '#00f0ff'],
  ['matrix', 'Terminal', '#22ff6c', '#0c9c42'],
  ['royal', 'Royal', '#7b3ff2', '#ffc94d'],
  ['ocean', 'Ocean', '#0077ff', '#00e5c0'],
  ['peach', 'Peach', '#ff8f70', '#ffd3a5'],
  ['grape', 'Grape', '#8e2de2', '#ff6ec4'],
  ['cherry', 'Cherry', '#e6194b', '#ffb3c1'],
  ['forest', 'Forest', '#2f9e44', '#b2f2bb'],
  ['galaxy', 'Galaxy', '#5f2cff', '#22d3ee'],
  ['firefly', 'Firefly', '#d4ff3a', '#ffd43b'],
  ['slate', 'Slate', '#6b7f99', '#a9bacf'],
].map(([id, name, a, b]) => ({ id, name, a, b }));

export const bases = [
  // Behind everything, panels, buttons. The last three are the same theme in light mode.
  ['void', 'Void Night', '#070512', '#120a2e', '#1e1446', '#edebfb', '#ffffff', '#dedaf6'],
  ['midnight', 'Midnight', '#0a0e16', '#131a27', '#1c2536', '#e9eef6', '#ffffff', '#dde5f1'],
  ['oled', 'Pure', '#000000', '#0c0d10', '#17191e', '#ffffff', '#f6f7f9', '#e8eaee'],
  ['graphite', 'Graphite', '#121315', '#1c1e21', '#282b30', '#ebebed', '#ffffff', '#dfe0e4'],
  ['harbor', 'Harbor', '#101a26', '#1a2838', '#25384d', '#e2ecf5', '#f8fcff', '#d2e0ed'],
  ['plum', 'Plum', '#130d1a', '#1f162b', '#2d203e', '#f1eaf7', '#fffcff', '#e5d9ef'],
  ['forest', 'Forest', '#0b1310', '#14201b', '#1e3028', '#e6f0ea', '#fbfffc', '#d5e5db'],
  ['oxblood', 'Oxblood', '#150b0d', '#231417', '#341e23', '#f6eaeb', '#fffbfb', '#ecd9db'],
  ['espresso', 'Espresso', '#14100d', '#211b16', '#312820', '#f3ece3', '#fffcf7', '#e7dccf'],
  ['indigo', 'Indigo', '#0b0c1e', '#161832', '#22254a', '#e9eafa', '#fcfcff', '#d9dcf3'],
  ['teal', 'Deep Teal', '#061416', '#0e2326', '#17363a', '#e0f1f1', '#f9ffff', '#cde5e6'],
  ['wine', 'Wine', '#180a14', '#281322', '#3a1d32', '#f8e8f1', '#fffbfd', '#efd6e4'],
  ['steel', 'Steel', '#11161b', '#1c242b', '#2a353f', '#e6eaee', '#fcfdfe', '#d7dee5'],
  ['moss', 'Moss', '#10120a', '#1c2013', '#2b311e', '#eff1e2', '#fefff8', '#e0e4cc'],
  ['sapphire', 'Sapphire', '#050d24', '#0d1a3c', '#172857', '#e2e9fb', '#fafcff', '#cfdbf6'],
  ['dune', 'Dune', '#17130a', '#262012', '#38301d', '#f7f0dc', '#fffdf5', '#ebe1c5'],
  ['ash', 'Ash Rose', '#161113', '#241d20', '#352c30', '#f3edef', '#fffdfe', '#e5dbde'],
].map(([id, name, bg, s1, s2, ...light]) => ({ id, name, bg, s1, s2, light }));

export const fonts = [
  ['sora', 'Sora', "'Sora Variable'"],
  ['space', 'Space Grotesk', "'Space Grotesk Variable'"],
  ['exo', 'Exo 2', "'Exo 2 Variable'"],
  ['nunito', 'Nunito', "'Nunito Variable'"],
  ['system', 'Device default', "'Segoe UI Variable Display','Segoe UI',system-ui"],
  ['serif', 'Storybook', "Georgia,'Times New Roman',serif"],
  ['mono', 'Terminal', "'Cascadia Mono',ui-monospace,Menlo,Consolas,monospace"],
  ['narrow', 'Scoreboard', "Bahnschrift,'Avenir Next Condensed','DIN Condensed'"],
  ['hand', 'Handwritten', "'Segoe Print','Bradley Hand',Noteworthy"],
].map(([id, name, css]) => ({ id, name, css }));

// ---- backgrounds: a CSS background plus an optional moving or patterned layer ----
export const backgrounds = [
  [
    'rovex',
    'Aurora Wave',
    'linear-gradient(#ffffff0c 1px,transparent 1px) 0 0/100% 132px,linear-gradient(90deg,#ffffff0c 1px,transparent 1px) 0 0/132px 100%,radial-gradient(70% 70% at 100% 60%,#0c5a78b0,transparent),radial-gradient(90% 80% at 0% 100%,#4a12a0c0,transparent),linear-gradient(160deg,#070512,#120a2e)',
  ],
  ['deepsea', 'Deep Sea', 'radial-gradient(120% 90% at 80% 0%,#1767a8 0%,#0b2c55 40%,#050d1c 100%)', 'bubbles'],
  ['aurora', 'Northern Lights', 'linear-gradient(180deg,#04101c 0%,#07243a 55%,#0b3a3d 100%)', 'aurora'],
  ['starfield', 'Starfield', 'radial-gradient(90% 90% at 30% 20%,#232a5c 0%,#0b0f26 55%,#03040b 100%)', 'stars'],
  ['synthwave', 'Synthwave', 'linear-gradient(180deg,#1a0b3b 0%,#5b1a7a 38%,#ff5e8e 56%,#160a30 57%,#0b0620 100%)', 'grid'],
  [
    'nebula',
    'Nebula',
    'radial-gradient(60% 80% at 20% 30%,#c23a8e88,transparent),radial-gradient(60% 80% at 80% 60%,#3558e0aa,transparent),#0a0820',
    'stars',
  ],
  ['ember', 'Ember Fall', 'radial-gradient(100% 80% at 50% 110%,#ff6a2b 0%,#7a1f16 35%,#170707 80%)', 'embers'],
  ['blizzard', 'Blizzard', 'linear-gradient(180deg,#1b2c44 0%,#4a6d92 70%,#a9c6de 100%)', 'snow'],
  ['matrix', 'Terminal Rain', 'linear-gradient(180deg,#010a04,#03200d)', 'rain'],
  ['hexcore', 'Hexcore', 'radial-gradient(80% 90% at 70% 30%,#0f5e78 0%,#0a2233 50%,#060d15 100%)', 'hex'],
  ['circuit', 'Circuit', 'linear-gradient(135deg,#0c1f1c,#0c3a33 60%,#0b1716)', 'circuit'],
  ['sunrise', 'Alpine Sunrise', 'linear-gradient(180deg,#26345f 0%,#b2597c 48%,#ffb273 78%,#ffd9a0 100%)', 'mountains'],
  ['dusk', 'Violet Dusk', 'linear-gradient(180deg,#120c2c 0%,#432a78 50%,#c46aa8 100%)', 'mountains'],
  ['forest', 'Night Forest', 'linear-gradient(180deg,#071a24 0%,#0f3b3e 60%,#2a6b57 100%)', 'pines'],
  ['city', 'Neon City', 'linear-gradient(180deg,#0b0a24 0%,#2b1457 55%,#e0397f 100%)', 'city'],
  ['bluecity', 'Midnight City', 'linear-gradient(180deg,#050c1a 0%,#0e2b52 60%,#2f86c9 100%)', 'city'],
  ['arcade', 'Arcade Carpet', 'linear-gradient(135deg,#1a1150,#35106b)', 'confetti'],
  ['topo', 'Topographic', 'linear-gradient(135deg,#17202c,#24374a)', 'topo'],
  ['carbon', 'Carbon', 'linear-gradient(135deg,#17191d,#262a31)', 'carbon'],
  ['dots', 'Halftone', 'linear-gradient(135deg,#ff4d6d,#7a1fa2)', 'dots'],
  ['mango', 'Halftone Mango', 'linear-gradient(135deg,#ff9f1c,#e0397f)', 'dots'],
  ['lagoon', 'Lagoon Waves', 'linear-gradient(180deg,#083047 0%,#0b6d85 60%,#19b8b0 100%)', 'waves'],
  [
    'bloodmoon',
    'Blood Moon',
    'radial-gradient(18% 32% at 74% 34%,#ff6a4a 0 60%,#ff6a4a00 100%),linear-gradient(180deg,#1a0508,#4a0d15 70%,#7a1a1c)',
    'pines',
  ],
  ['royal', 'Royal Hall', 'radial-gradient(80% 100% at 50% 0%,#5a36a8 0%,#24124f 50%,#0f0824 100%)', 'diamonds'],
  ['goldrush', 'Gold Vault', 'radial-gradient(90% 100% at 70% 10%,#c9932b 0%,#5b3a0f 45%,#1b1106 100%)', 'diamonds'],
  ['candy', 'Cotton Candy', 'linear-gradient(135deg,#7bc6ff,#c79bff 50%,#ff9fd6)', 'clouds'],
  ['dawn', 'Cloud Deck', 'linear-gradient(180deg,#2d5c9c 0%,#7fb1dc 60%,#f6d3b8 100%)', 'clouds'],
  [
    'mesh',
    'Prism Mesh',
    'radial-gradient(50% 70% at 10% 20%,#ff5e62,transparent),radial-gradient(50% 70% at 90% 10%,#ffb347,transparent),radial-gradient(60% 80% at 80% 90%,#7b3ff2,transparent),radial-gradient(60% 80% at 10% 90%,#1fb6ff,transparent),#1b1430',
    '',
  ],
  ['slate', 'Plain Slate', 'linear-gradient(135deg,#1d2736,#111824)', ''],
  ['sakura', 'Sakura Night', 'linear-gradient(180deg,#1b1238 0%,#6a2f6e 60%,#e58fb1 100%)', 'petals'],
  ['blossom', 'Blossom Day', 'linear-gradient(180deg,#8ecdf5 0%,#d8ecfb 60%,#ffd9e6 100%)', 'petals'],
  ['fireflies', 'Firefly Field', 'linear-gradient(180deg,#04121a 0%,#0c2f2a 60%,#1f4a2a 100%)', 'fireflies'],
  ['storm', 'Rainstorm', 'linear-gradient(180deg,#0c121b 0%,#233446 60%,#40586d 100%)', 'rainfall'],
  ['neonrain', 'Neon Rain', 'linear-gradient(180deg,#120726 0%,#4a1466 55%,#0fa3b8 100%)', 'rainfall'],
  ['volcano', 'Volcano', 'linear-gradient(180deg,#120404 0%,#6b140c 50%,#ff7a2b 100%)', 'mountains'],
  ['tundra', 'Polar Morning', 'linear-gradient(180deg,#5c86b8 0%,#b9d6ec 60%,#f1f7fb 100%)', 'mountains'],
  ['honey', 'Honeycomb', 'radial-gradient(90% 90% at 30% 20%,#e8a317 0%,#7a4a06 55%,#241502 100%)', 'hex'],
  ['bubblegum', 'Bubble Pop', 'linear-gradient(160deg,#ff8ad4,#8a6bff 60%,#3ec6ff)', 'bubbles'],
  [
    'galaxy',
    'Spiral Galaxy',
    'radial-gradient(30% 22% at 55% 45%,#ffe7c4aa,transparent),radial-gradient(70% 50% at 55% 45%,#7a4bffaa,transparent),radial-gradient(90% 90% at 20% 90%,#0f6a8a66,transparent),#05050f',
    'stars',
  ],
  ['toxic', 'Toxic Lab', 'radial-gradient(90% 90% at 50% 110%,#7dff3b 0%,#1c5a1f 35%,#061008 80%)', 'bubbles'],
  ['valentine', 'Heartbeat', 'linear-gradient(160deg,#4a0d2c,#c2275f 60%,#ff8aa8)', 'hearts'],
  ['paper', 'Paper White', 'linear-gradient(135deg,#f4f1ea,#dcd6ca)', 'topo'],
  ['horizon', 'Desert Horizon', 'linear-gradient(180deg,#2b1a4d 0%,#d0574b 45%,#f6b45c 58%,#a8552b 59%,#43200f 100%)', ''],
  ['oceanfloor', 'Ocean Floor', 'linear-gradient(180deg,#0fa0c4 0%,#07587f 45%,#04203a 100%)', 'waves'],
  ['velvet', 'Velvet', 'radial-gradient(120% 100% at 20% 0%,#8a1440 0%,#3a0a22 55%,#14040c 100%)', 'diamonds'],
].map(([id, name, css, fx]) => ({ id, name, css, fx }));

const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const svg = (w, h, b) => uri(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${b}</svg>`);
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, f).join('');
const dotsAt = (n, w, h, r0, r1, c) =>
  many(
    n,
    () =>
      `<circle cx='${(rand() * w).toFixed(1)}' cy='${(rand() * h).toFixed(1)}' r='${(r0 + rand() * (r1 - r0)).toFixed(1)}' fill='${c}' opacity='${(0.25 + rand() * 0.75).toFixed(2)}'/>`,
  );
const tree = (x, y, h, c) =>
  `<path d='M${x} ${y - h}l${h * 0.22} ${h * 0.4}h-${h * 0.1}l${h * 0.2} ${h * 0.34}h-${h * 0.12}l${h * 0.14} ${h * 0.26}h-${h * 0.68}l${h * 0.14}-${h * 0.26}h-${h * 0.12}l${h * 0.2}-${h * 0.34}h-${h * 0.1}z' fill='${c}'/>`;
const block = c => {
  let x = 0,
    o = '';
  while (x < 600) {
    const w = 22 + rand() * 40,
      h = 50 + rand() * 170;
    o += `<rect x='${x}' y='${240 - h}' width='${w}' height='${h}' fill='${c}'/>`;
    for (let i = 0; i < 7; i++)
      if (rand() > 0.45)
        o += `<rect x='${x + 4 + rand() * (w - 12)}' y='${246 - h + rand() * (h - 14)}' width='3' height='4' fill='#ffe08a' opacity='.8'/>`;
    x += w;
  }
  return o;
};
// [image, size, position, repeat, animation]
export const fx = {
  stars: [
    [svg(500, 500, dotsAt(90, 500, 500, 0.4, 1.5, '#fff')), '500px', '0 0', 'repeat', 'fx-drift 120s linear infinite'],
    [svg(700, 700, dotsAt(22, 700, 700, 1.2, 2.4, '#cfe3ff')), '700px', '0 0', 'repeat', 'fx-twinkle 5s ease-in-out infinite'],
  ],
  bubbles: [
    [
      svg(
        400,
        600,
        many(
          26,
          () =>
            `<circle cx='${rand() * 400}' cy='${rand() * 600}' r='${2 + rand() * 9}' fill='none' stroke='#bfeaff' opacity='${0.12 + rand() * 0.3}'/>`,
        ),
      ),
      '400px 600px',
      '0 0',
      'repeat',
      'fx-rise 40s linear infinite',
    ],
  ],
  embers: [[svg(400, 600, dotsAt(46, 400, 600, 0.6, 2.4, '#ffb04a')), '400px 600px', '0 0', 'repeat', 'fx-rise 22s linear infinite']],
  snow: [[svg(400, 600, dotsAt(60, 400, 600, 0.8, 3, '#fff')), '400px 600px', '0 0', 'repeat', 'fx-fall 24s linear infinite']],
  rain: [
    [
      svg(
        300,
        600,
        many(34, () => {
          const x = Math.floor(rand() * 25) * 12,
            y = rand() * 600;
          return many(
            6,
            (_, i) =>
              `<text x='${x}' y='${(y + i * 14) % 600}' font-family='monospace' font-size='12' fill='#3dff7c' opacity='${(i + 1) / 8}'>${rand() > 0.5 ? 1 : 0}</text>`,
          );
        }),
      ),
      '300px 600px',
      '0 0',
      'repeat',
      'fx-fall 16s linear infinite',
    ],
  ],
  aurora: [
    [
      'radial-gradient(50% 40% at 30% 40%,#1effb6aa,transparent),radial-gradient(45% 35% at 65% 30%,#5b8cff99,transparent),radial-gradient(40% 40% at 85% 50%,#b35cff88,transparent)',
      '140% 140%',
      '0 0',
      'no-repeat',
      'fx-sway 18s ease-in-out infinite alternate',
    ],
    [svg(500, 500, dotsAt(60, 500, 500, 0.4, 1.2, '#fff')), '500px', '0 0', 'repeat', ''],
  ],
  grid: [
    [
      svg(80, 40, `<path d='M0 0H80M0 20H80M0 0V40M40 0V40' stroke='#ff7ad9' stroke-width='1.2' opacity='.7'/>`),
      '80px 40px',
      '0 0',
      'repeat',
      'fx-grid 3s linear infinite',
    ],
  ],
  hex: [
    [
      svg(
        56,
        97,
        `<path d='M28 1l27 15.6v31.2L28 63.4 1 47.8V16.6zM28 63.4V97M1 47.8L-27 63.4M55 47.8L83 63.4' fill='none' stroke='#5fe0ff' opacity='.28'/>`,
      ),
      '56px 97px',
      '0 0',
      'repeat',
      'fx-twinkle 7s ease-in-out infinite',
    ],
  ],
  circuit: [
    [
      svg(
        160,
        160,
        `<g fill='none' stroke='#3ee6b0' opacity='.35' stroke-width='1.5'><path d='M0 30H50L70 50V110L90 130H160M30 160V120L50 100V70M110 0V40L130 60H160M90 160V150'/><circle cx='50' cy='70' r='4'/><circle cx='90' cy='148' r='4'/><circle cx='110' cy='40' r='4'/></g>`,
      ),
      '160px',
      '0 0',
      'repeat',
      '',
    ],
  ],
  mountains: [
    [
      svg(
        1200,
        400,
        `<path d='M0 400V250L140 130 250 220 400 70 560 230 700 120 860 260 1010 110 1200 260V400z' fill='#1b1a3f' opacity='.55'/><path d='M0 400V320L180 210 330 310 520 180 700 320 880 220 1050 330 1200 250V400z' fill='#100f28' opacity='.85'/>`,
      ),
      '1200px 100%',
      '50% 100%',
      'repeat-x',
      '',
    ],
  ],
  pines: [
    [
      svg(
        600,
        260,
        many(16, (_, i) => tree(i * 40 + rand() * 20, 260, 110 + rand() * 90, '#0a2a2b')) +
          many(20, (_, i) => tree(i * 31 + rand() * 16, 264, 60 + rand() * 60, '#05161a')),
      ),
      '600px 260px',
      '0 100%',
      'repeat-x',
      '',
    ],
  ],
  city: [
    [svg(600, 240, block('#140d30')), '600px 240px', '0 100%', 'repeat-x', ''],
    [svg(500, 300, dotsAt(30, 500, 300, 0.4, 1.2, '#fff')), '500px', '0 0', 'repeat', ''],
  ],
  confetti: [
    [
      svg(
        220,
        220,
        `<g fill='none' stroke-width='5' stroke-linecap='round'><path d='M20 40q12-20 24 0t24 0' stroke='#ff5fd2'/><path d='M140 30l20 24-32 4z' stroke='#fcee0a'/><circle cx='60' cy='130' r='14' stroke='#2fd4f0'/><path d='M150 120l30 30M180 120l-30 30' stroke='#5dff3b'/><path d='M100 190q12-20 24 0t24 0' stroke='#ff9f1c'/><path d='M20 190h24v18h-24z' stroke='#9a5cff'/></g>`,
      ),
      '220px',
      '0 0',
      'repeat',
      '',
    ],
  ],
  topo: [
    [
      svg(
        400,
        400,
        `<g fill='none' stroke='#9ec5e8' opacity='.22'>${many(9, (_, i) => `<path d='M${200 - 20 * i - 10} 200c0-${30 + 18 * i} ${40 + 6 * i}-${40 + 20 * i} ${20 * i + 20}-${20 * i + 14}s${20 * i + 20} ${10 + 12 * i} ${18 * i + 14} ${20 * i + 26}-${30 + 20 * i} ${16 * i + 18}-${36 * i + 30} ${14 * i}-0-20-4-${22 + 14 * i}z'/>`)}</g>`,
      ),
      '400px',
      '0 0',
      'repeat',
      '',
    ],
  ],
  carbon: [[svg(12, 12, `<path d='M0 0h6v6H0zM6 6h6v6H6z' fill='#000' opacity='.28'/>`), '12px', '0 0', 'repeat', '']],
  dots: [
    [svg(24, 24, `<circle cx='12' cy='12' r='5' fill='#000' opacity='.2'/>`), '24px', '0 0', 'repeat', 'fx-drift 60s linear infinite'],
  ],
  waves: [
    [
      svg(800, 200, `<path d='M0 90q100-60 200 0t200 0 200 0 200 0V200H0z' fill='#0fd1c4' opacity='.25'/>`),
      '800px 200px',
      '0 100%',
      'repeat-x',
      'fx-slide 26s linear infinite',
    ],
    [
      svg(600, 160, `<path d='M0 90q75-50 150 0t150 0 150 0 150 0V160H0z' fill='#062c3f' opacity='.55'/>`),
      '600px 160px',
      '0 100%',
      'repeat-x',
      'fx-slide 15s linear infinite reverse',
    ],
  ],
  diamonds: [
    [
      svg(60, 60, `<path d='M30 4l26 26-26 26L4 30zM30 18l12 12-12 12-12-12z' fill='none' stroke='#ffdf9a' opacity='.2'/>`),
      '60px',
      '0 0',
      'repeat',
      '',
    ],
  ],
  clouds: [
    [
      svg(
        900,
        300,
        `<g fill='#fff' opacity='.4'><ellipse cx='150' cy='230' rx='120' ry='30'/><ellipse cx='190' cy='205' rx='70' ry='38'/><ellipse cx='560' cy='140' rx='130' ry='26'/><ellipse cx='520' cy='118' rx='60' ry='32'/><ellipse cx='800' cy='255' rx='110' ry='28'/></g>`,
      ),
      '900px 300px',
      '0 60%',
      'repeat-x',
      'fx-slide9 70s linear infinite',
    ],
  ],
  petals: [
    [
      svg(
        600,
        600,
        many(26, () => {
          const x = rand() * 600,
            y = rand() * 600;
          return `<ellipse cx='${x.toFixed(1)}' cy='${y.toFixed(1)}' rx='${(3 + rand() * 4).toFixed(1)}' ry='${(6 + rand() * 5).toFixed(1)}' fill='#ffb7d0' opacity='${(0.4 + rand() * 0.55).toFixed(2)}' transform='rotate(${(rand() * 180).toFixed()} ${x.toFixed(1)} ${y.toFixed(1)})'/>`;
        }),
      ),
      '600px 600px',
      '0 0',
      'repeat',
      'fx-drift 34s linear infinite',
    ],
  ],
  fireflies: [
    [
      svg(
        500,
        500,
        many(
          26,
          () =>
            `<g transform='translate(${(rand() * 500).toFixed()} ${(rand() * 500).toFixed()})' opacity='${(0.35 + rand() * 0.65).toFixed(2)}'><circle r='7' fill='#e9ff70' opacity='.22'/><circle r='2.200' fill='#f6ffb0'/></g>`,
        ),
      ),
      '500px 500px',
      '0 0',
      'repeat',
      'fx-rise 60s linear infinite,fx-twinkle 4s ease-in-out infinite',
    ],
  ],
  rainfall: [
    [
      svg(
        300,
        400,
        many(46, () => {
          const x = (rand() * 300).toFixed(1),
            y = rand() * 400;
          return `<path d='M${x} ${y.toFixed(1)}v${(12 + rand() * 20).toFixed(1)}' stroke='#d6ecff' stroke-width='1.300' opacity='${(0.15 + rand() * 0.4).toFixed(2)}'/>`;
        }),
      ),
      '300px 400px',
      '0 0',
      'repeat',
      'fx-fall 1.6s linear infinite',
    ],
  ],
  hearts: [
    [
      svg(
        500,
        600,
        many(
          20,
          () =>
            `<path transform='translate(${(rand() * 480).toFixed()} ${(rand() * 570).toFixed()}) scale(${(0.5 + rand() * 0.9).toFixed(2)})' d='M12 21S2 14 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 6-10 13-10 13z' fill='#ffc2d4' opacity='${(0.25 + rand() * 0.5).toFixed(2)}'/>`,
        ),
      ),
      '500px 600px',
      '0 0',
      'repeat',
      'fx-rise 40s linear infinite',
    ],
  ],
};
// Something moving in front of any background, a game's artwork and people's own pictures included.
export const effects = [
  ['none', 'None'],
  ['snow', 'Snow'],
  ['rainfall', 'Rain'],
  ['petals', 'Petals'],
  ['hearts', 'Hearts'],
  ['fireflies', 'Fireflies'],
  ['stars', 'Stars'],
  ['embers', 'Embers'],
  ['bubbles', 'Bubbles'],
  ['confetti', 'Confetti'],
].map(([id, name]) => ({ id, name }));

// ---- avatars ----
const eyes = (c = '#fff', y = 52, r = 6, d = 15) =>
  `<circle cx="${50 - d}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${50 + d}" cy="${y}" r="${r}" fill="${c}"/>`;
const pup = (y = 52, r = 3, d = 15, c = '#12131c') => eyes(c, y, r, d);
const smile = (y = 68, w = 10, c = '#12131c') =>
  `<path d="M${50 - w} ${y}q${w} ${w} ${w * 2} 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
const A = [
  [
    'robot',
    'Robot',
    '#1d4f8f',
    '#35c2f0',
    `<path d="M50 14v12" stroke="#fff" stroke-width="4"/><circle cx="50" cy="13" r="5" fill="#ff5e62"/><rect x="20" y="26" width="60" height="52" rx="14" fill="#e9f1fb"/><rect x="28" y="38" width="44" height="20" rx="10" fill="#10233f"/>${eyes('#35f0c8', 48, 5, 11)}<path d="M36 68h28" stroke="#8ea6c4" stroke-width="5" stroke-dasharray="4 4"/><rect x="12" y="42" width="8" height="20" rx="4" fill="#b9cbe2"/><rect x="80" y="42" width="8" height="20" rx="4" fill="#b9cbe2"/>`,
  ],
  [
    'cat',
    'Cat',
    '#3a2a63',
    '#8c5cff',
    `<path d="M20 20l20 16-18 20zM80 20L60 36l18 20z" fill="#1b1430"/><ellipse cx="50" cy="56" rx="34" ry="29" fill="#1b1430"/>${eyes('#d8ff5a', 52, 8)}<rect x="34" y="45" width="2.6" height="14" rx="1.3" fill="#12131c"/><rect x="64" y="45" width="2.6" height="14" rx="1.3" fill="#12131c"/><path d="M46 64h8l-4 5z" fill="#ff8fb3"/><path d="M50 69q-5 7-10 2M50 69q5 7 10 2" stroke="#8c7bb5" stroke-width="2" fill="none"/>`,
  ],
  [
    'fox',
    'Fox',
    '#0f3d3e',
    '#1fa187',
    `<path d="M16 18l24 18-20 22zM84 18L60 36l20 22z" fill="#e8622c"/><path d="M16 40q34-16 68 0-4 30-34 46Q20 70 16 40z" fill="#ff7f3f"/><path d="M17 50q22 2 33 36Q22 72 17 50zM83 50q-22 2-33 36 28-14 33-36z" fill="#fff"/>${pup(52, 5, 14)}<circle cx="50" cy="82" r="5" fill="#12131c"/>`,
  ],
  [
    'panda',
    'Panda',
    '#2c7a4b',
    '#9be15d',
    `<circle cx="24" cy="28" r="13" fill="#17181f"/><circle cx="76" cy="28" r="13" fill="#17181f"/><circle cx="50" cy="54" r="34" fill="#fff"/><ellipse cx="35" cy="52" rx="10" ry="12" fill="#17181f" transform="rotate(20 35 52)"/><ellipse cx="65" cy="52" rx="10" ry="12" fill="#17181f" transform="rotate(-20 65 52)"/>${eyes('#fff', 51, 4)}<ellipse cx="50" cy="66" rx="6" ry="4" fill="#17181f"/>${smile(71, 6)}`,
  ],
  [
    'alien',
    'Alien',
    '#1a1147',
    '#5b2fd0',
    `<path d="M50 14c26 0 36 18 32 38-4 18-20 36-32 36S22 70 18 52C14 32 24 14 50 14z" fill="#8cf07a"/><ellipse cx="34" cy="50" rx="13" ry="9" fill="#0d1020" transform="rotate(28 34 50)"/><ellipse cx="66" cy="50" rx="13" ry="9" fill="#0d1020" transform="rotate(-28 66 50)"/><circle cx="31" cy="46" r="3" fill="#fff"/><circle cx="63" cy="46" r="3" fill="#fff"/>${smile(73, 6, '#2c7a35')}`,
  ],
  [
    'ghost',
    'Ghost',
    '#2a2f6b',
    '#ff7ab8',
    `<path d="M20 88V48a30 30 0 0 1 60 0v40l-10-8-10 8-10-8-10 8-10-8z" fill="#fff"/>${pup(48, 6, 11, '#2a2f6b')}<ellipse cx="50" cy="63" rx="5" ry="7" fill="#2a2f6b"/><circle cx="28" cy="60" r="4" fill="#ffc2dc"/><circle cx="72" cy="60" r="4" fill="#ffc2dc"/>`,
  ],
  [
    'skull',
    'Skull',
    '#2b0b12',
    '#c2203e',
    `<path d="M50 14c22 0 34 15 34 33 0 12-6 19-14 23v14H30V70c-8-4-14-11-14-23 0-18 12-33 34-33z" fill="#f4efe4"/>${eyes('#2b0b12', 50, 10, 16)}<path d="M50 60l-5 9h10z" fill="#2b0b12"/><path d="M40 76v9M50 76v9M60 76v9" stroke="#2b0b12" stroke-width="3"/>`,
  ],
  [
    'ninja',
    'Ninja',
    '#7a1020',
    '#ff5a3c',
    `<circle cx="50" cy="50" r="34" fill="#16171f"/><path d="M18 42q32-10 64 0v16q-32 8-64 0z" fill="#f2c79c"/>${pup(51, 5, 14)}<path d="M28 43l14 4M72 43l-14 4" stroke="#12131c" stroke-width="3"/><path d="M80 34l16-8-6 16zM80 38l16 6-10 8z" fill="#e02440"/><path d="M17 38q33-12 66 0v-8q-33-12-66 0z" fill="#e02440"/>`,
  ],
  [
    'astronaut',
    'Astronaut',
    '#0a1230',
    '#3b5bdb',
    `<circle cx="50" cy="50" r="36" fill="#eef3fb"/><rect x="22" y="30" width="56" height="42" rx="20" fill="#10204a"/><path d="M30 42q10-9 24-7" stroke="#7fd4ff" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="62" cy="58" r="2" fill="#fff"/><circle cx="44" cy="60" r="1.6" fill="#fff"/><circle cx="54" cy="50" r="1.4" fill="#fff"/><rect x="8" y="42" width="8" height="18" rx="4" fill="#ff8a3d"/><rect x="84" y="42" width="8" height="18" rx="4" fill="#ff8a3d"/>`,
  ],
  [
    'wizard',
    'Wizard',
    '#24104f',
    '#7b3ff2',
    `<circle cx="50" cy="58" r="22" fill="#f2c79c"/><path d="M26 62q24 14 48 0-2 32-24 34-22-2-24-34z" fill="#eef0f7"/><path d="M50 2l24 44H26z" fill="#2f6fff"/><ellipse cx="50" cy="46" rx="36" ry="8" fill="#2356d0"/><path d="M50 18l2.500 5 5.500.8-4 3.900 1 5.500-5-2.600-5 2.600 1-5.500-4-3.900 5.500-.8z" fill="#ffd84d"/>${pup(57, 3, 9)}<path d="M36 68q14-8 28 0" stroke="#d8dbe8" stroke-width="5" fill="none"/>`,
  ],
  [
    'knight',
    'Knight',
    '#27405f',
    '#7fa3c9',
    `<path d="M50 4q14 6 12 20H38Q36 10 50 4z" fill="#e02440"/><path d="M20 46a30 30 0 0 1 60 0v26q-14 18-30 20-16-2-30-20z" fill="#cfd8e6"/><path d="M50 18v72" stroke="#94a4bb" stroke-width="3"/><path d="M24 46h52v10H24z" fill="#1a2233"/><path d="M36 66v14M42 68v14M58 68v14M64 66v14" stroke="#5b6c86" stroke-width="3" stroke-linecap="round"/>`,
  ],
  [
    'slime',
    'Slime',
    '#0b3a4a',
    '#22d3a6',
    `<path d="M12 84c-2-34 14-60 38-60s40 26 38 60q-38 10-76 0z" fill="#4df0b8"/><path d="M26 50q6-14 18-17" stroke="#d5fff0" stroke-width="6" stroke-linecap="round" fill="none"/>${pup(60, 6, 14)}<circle cx="38" cy="58" r="2" fill="#fff"/><circle cx="68" cy="58" r="2" fill="#fff"/>${smile(70, 8)}`,
  ],
  [
    'frog',
    'Frog',
    '#f4b63f',
    '#ff7d4d',
    `<circle cx="30" cy="32" r="14" fill="#58c04b"/><circle cx="70" cy="32" r="14" fill="#58c04b"/><ellipse cx="50" cy="58" rx="36" ry="28" fill="#58c04b"/><circle cx="30" cy="31" r="9" fill="#fff"/><circle cx="70" cy="31" r="9" fill="#fff"/><circle cx="31" cy="32" r="5" fill="#12131c"/><circle cx="69" cy="32" r="5" fill="#12131c"/><path d="M24 60q26 20 52 0" stroke="#23652a" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  ],
  [
    'owl',
    'Owl',
    '#1c2340',
    '#4a5fb0',
    `<path d="M18 16l18 10h28l18-10-4 34q0 38-28 38T22 50z" fill="#8a5a3c"/><ellipse cx="50" cy="72" rx="17" ry="16" fill="#e2bd93"/>${eyes('#fff', 44, 14, 15)}${eyes('#ffb52e', 44, 9, 15)}${pup(44, 5)}<path d="M45 54h10l-5 9z" fill="#ff9f1c"/>`,
  ],
  [
    'pumpkin',
    'Jack',
    '#1a0f2e',
    '#5a2a82',
    `<path d="M48 10q8 2 5 16h-8q0-10 3-16z" fill="#3f8a3a"/><ellipse cx="32" cy="56" rx="20" ry="28" fill="#ef7a1a"/><ellipse cx="68" cy="56" rx="20" ry="28" fill="#ef7a1a"/><ellipse cx="50" cy="56" rx="20" ry="31" fill="#ff9330"/><path d="M28 54l8-12 8 12zM56 54l8-12 8 12z" fill="#ffe27a"/><path d="M26 64l8 4 6-4 6 5 8-5 6 5 6-5 8 0q-8 16-24 16T26 64z" fill="#ffe27a"/>`,
  ],
  [
    'penguin',
    'Penguin',
    '#86c9f0',
    '#e6f5ff',
    `<ellipse cx="50" cy="52" rx="33" ry="37" fill="#1c2536"/><path d="M50 40c-6-12-26-8-24 12 1 20 14 32 24 32s23-12 24-32c2-20-18-24-24-12z" fill="#fff"/>${pup(50, 5, 12)}<path d="M41 60h18l-9 10z" fill="#ffa01f"/>`,
  ],
  [
    'bunny',
    'Bunny',
    '#ff9ac1',
    '#ffd6e5',
    `<ellipse cx="36" cy="24" rx="9" ry="22" fill="#fff" transform="rotate(-8 36 24)"/><ellipse cx="64" cy="24" rx="9" ry="22" fill="#fff" transform="rotate(8 64 24)"/><ellipse cx="36" cy="26" rx="4" ry="15" fill="#ffb3cd" transform="rotate(-8 36 26)"/><ellipse cx="64" cy="26" rx="4" ry="15" fill="#ffb3cd" transform="rotate(8 64 26)"/><circle cx="50" cy="62" r="29" fill="#fff"/>${pup(58, 4, 12)}<path d="M46 67h8l-4 5z" fill="#ff6fa3"/><path d="M47 74h6v8h-6z" fill="#f3f3f7" stroke="#c9c9d6"/>`,
  ],
  [
    'samurai',
    'Samurai',
    '#0f1420',
    '#a3182f',
    `<path d="M50 24Q30 4 14 10q10 6 20 22zM50 24Q70 4 86 10q-10 6-20 22z" fill="#ffc83d"/><path d="M18 50q0-28 32-28t32 28l8 10H10z" fill="#c2203e"/><rect x="26" y="48" width="48" height="20" fill="#f2c79c"/>${pup(56, 4, 12)}<path d="M26 64h48l-6 20q-18 10-36 0z" fill="#1b1f2c"/><path d="M38 74q12-7 24 0" stroke="#ffc83d" stroke-width="3" fill="none"/><circle cx="50" cy="32" r="6" fill="#ffc83d"/>`,
  ],
  [
    'demon',
    'Imp',
    '#2b0713',
    '#ff3d2e',
    `<path d="M22 34Q8 24 14 6q8 14 22 16zM78 34q14-10 8-28-8 14-22 16z" fill="#f6e4c8"/><circle cx="50" cy="54" r="33" fill="#b0162c"/><path d="M26 44l18 8M74 44l-18 8" stroke="#3a0510" stroke-width="5" stroke-linecap="round"/>${eyes('#ffe14d', 55, 6, 14)}${pup(55, 2.5, 14)}<path d="M32 70q18 12 36 0l-4 8-5-4-4 6-5-5-5 5-4-6-5 4z" fill="#fff"/>`,
  ],
  [
    'pirate',
    'Pirate',
    '#0e4a63',
    '#f0b45a',
    `<circle cx="50" cy="56" r="30" fill="#e8b48a"/><path d="M10 38Q26 8 50 12q24-4 40 26-40-12-80 0z" fill="#17181f"/><path d="M45 20l10 10M55 20L45 30" stroke="#fff" stroke-width="3"/><circle cx="50" cy="22" r="4" fill="#fff"/><path d="M20 44l60 6" stroke="#17181f" stroke-width="3"/><ellipse cx="65" cy="54" rx="10" ry="9" fill="#17181f"/><circle cx="36" cy="54" r="4" fill="#12131c"/><path d="M28 70q22 26 44 0-10 4-22 2-12 2-22-2z" fill="#6b3a1e"/>`,
  ],
  [
    'bear',
    'Bear',
    '#d2873c',
    '#ffd08a',
    `<circle cx="24" cy="28" r="12" fill="#7a4a28"/><circle cx="76" cy="28" r="12" fill="#7a4a28"/><circle cx="24" cy="28" r="6" fill="#c48a5a"/><circle cx="76" cy="28" r="6" fill="#c48a5a"/><circle cx="50" cy="54" r="34" fill="#7a4a28"/><ellipse cx="50" cy="66" rx="17" ry="13" fill="#d9a878"/>${pup(48, 5, 14)}<ellipse cx="50" cy="60" rx="6" ry="4" fill="#12131c"/>${smile(67, 6)}`,
  ],
  [
    'wolf',
    'Wolf',
    '#0d1b33',
    '#5f86b8',
    `<path d="M18 8l22 24-20 18zM82 8L60 32l20 18z" fill="#5a6a82"/><path d="M14 46l22-20h28l22 20-14 16-22 30-22-30z" fill="#8797b0"/><path d="M50 40l22 20-22 32-22-32z" fill="#eef2f8"/><path d="M28 46l14 6-10 4zM72 46l-14 6 10 4z" fill="#ffd84d"/><path d="M43 78h14l-7 9z" fill="#12131c"/>`,
  ],
  [
    'cyclops',
    'Cyclops',
    '#5a1d8a',
    '#ff8ad4',
    `<path d="M24 30L16 12l18 10zM76 30l8-18-18 10z" fill="#ffe8b0"/><rect x="18" y="22" width="64" height="66" rx="30" fill="#7a5cff"/><circle cx="50" cy="46" r="17" fill="#fff"/><circle cx="50" cy="46" r="9" fill="#1fb6ff"/><circle cx="50" cy="46" r="4.500" fill="#12131c"/><path d="M34 70q16 12 32 0" stroke="#2d1a7a" stroke-width="4" fill="none"/><path d="M40 73l4 7 4-5zM56 75l4 5 3-7z" fill="#fff"/>`,
  ],
  [
    'cactus',
    'Cactus',
    '#f2a65a',
    '#ffe3a8',
    `<rect x="34" y="16" width="32" height="74" rx="16" fill="#3f9b58"/><path d="M34 60H24q-8 0-8-8V42M66 54h10q8 0 8-8V36" stroke="#3f9b58" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M42 24v8M50 20v8M58 26v8M42 72v8M58 74v8" stroke="#9be0a5" stroke-width="2.500"/>${pup(48, 4, 7)}${smile(57, 5)}<circle cx="62" cy="16" r="7" fill="#ff6fa3"/>`,
  ],
  [
    'pilot',
    'Mech Pilot',
    '#101827',
    '#ff8a3d',
    `<path d="M16 58V44a34 30 0 0 1 68 0v14l-10 26H26z" fill="#e8462f"/><path d="M50 14v18" stroke="#ffd84d" stroke-width="8"/><path d="M20 42h60v18q-30 10-60 0z" fill="#101827"/><path d="M24 46h24v8q-14 2-24 0zM52 46h24v6q-10 4-24 2z" fill="#5ff0ff"/><path d="M36 72h28v12H36z" fill="#b8c2d0"/><path d="M41 72v12M47 72v12M53 72v12M59 72v12" stroke="#101827" stroke-width="2"/>`,
  ],
  [
    'duck',
    'Duck',
    '#1f7bd1',
    '#8fe3ff',
    `<path d="M46 14q6-10 12-2-2 6-6 8z" fill="#ffd23d"/><circle cx="50" cy="48" r="31" fill="#ffd23d"/>${pup(42, 5, 13)}<circle cx="37" cy="40" r="1.800" fill="#fff"/><circle cx="67" cy="40" r="1.800" fill="#fff"/><ellipse cx="50" cy="60" rx="20" ry="9" fill="#ff8a1f"/><path d="M31 60q19 7 38 0" stroke="#c75c06" stroke-width="2.500" fill="none"/>`,
  ],
  [
    'pad',
    'Controller',
    '#241a55',
    '#2fd4f0',
    `<path d="M28 32h44c14 0 20 18 20 34 0 12-12 14-18 4l-4-6H30l-4 6c-6 10-18 8-18-4 0-16 6-34 20-34z" fill="#f2f5fb"/><path d="M30 40v14M23 47h14" stroke="#241a55" stroke-width="5" stroke-linecap="round"/><circle cx="66" cy="42" r="3.500" fill="#ffc83d"/><circle cx="74" cy="48" r="3.500" fill="#f0304f"/><circle cx="66" cy="54" r="3.500" fill="#18c37e"/><circle cx="58" cy="48" r="3.500" fill="#3b8cff"/>`,
  ],
  [
    'd20',
    'Lucky Twenty',
    '#3a0d2e',
    '#d81e5b',
    `<path d="M50 8l36 21v42L50 92 14 71V29z" fill="#ff5c8d"/><path d="M50 26l22 38H28z" fill="#ffd0de"/><path d="M50 8v18M86 29L50 26 14 29M14 71l14-7M86 71l-14-7M50 92L28 64h44z" stroke="#a11347" stroke-width="2.500" fill="none"/><text x="50" y="59" text-anchor="middle" font-size="17" font-weight="800" font-family="Segoe UI" fill="#7a0d38">20</text>`,
  ],
  [
    'potion',
    'Potion',
    '#10273d',
    '#7a5cff',
    `<path d="M40 12h20v8h-3v16l22 34q8 18-12 18H33q-20 0-12-18l22-34V20h-3z" fill="#dcecff" opacity=".9"/><path d="M34 56h32l10 16q5 12-9 12H33q-14 0-9-12z" fill="#ff5fd2"/><circle cx="42" cy="70" r="4" fill="#ffc4f0"/><circle cx="56" cy="64" r="3" fill="#ffc4f0"/><circle cx="60" cy="76" r="4.500" fill="#ffc4f0"/><rect x="38" y="6" width="24" height="9" rx="3" fill="#b9793f"/>`,
  ],
  [
    'crown',
    'Crown',
    '#3a1466',
    '#ffb83d',
    `<path d="M14 34l18 16 18-32 18 32 18-16-8 44H22z" fill="#ffd84d"/><rect x="21" y="74" width="58" height="11" rx="3" fill="#f0a21a"/><circle cx="50" cy="16" r="6" fill="#ff5c8d"/><circle cx="13" cy="32" r="5" fill="#2fd4f0"/><circle cx="87" cy="32" r="5" fill="#2fd4f0"/><path d="M50 52l7 9-7 9-7-9z" fill="#e02460"/>`,
  ],
  [
    'dragon',
    'Dragon',
    '#0f5a3c',
    '#7be08a',
    `<path d="M24 30L14 8l20 12zM76 30l10-22-20 12z" fill="#ffd36b"/><path d="M22 40q0-22 28-22t28 22l-6 30q-8 18-22 18T28 70z" fill="#2fb56d"/><path d="M36 62h28l-4 18q-10 8-20 0z" fill="#a8efb6"/><circle cx="44" cy="69" r="2.5" fill="#12131c"/><circle cx="56" cy="69" r="2.5" fill="#12131c"/><path d="M30 42l16 6-14 5zM70 42l-16 6 14 5z" fill="#ffe14a"/><path d="M44 18l6-10 6 10-6 8z" fill="#ffd36b"/>`,
  ],
  [
    'shark',
    'Shark',
    '#0b3f6b',
    '#4fb8e8',
    `<path d="M50 6q32 26 32 56 0 26-32 28-32-2-32-28 0-30 32-56z" fill="#6f8ba6"/><path d="M28 62q22-12 44 0 0 20-22 24-22-4-22-24z" fill="#eef4fa"/><path d="M30 63h40q-4 14-20 15-16-1-20-15z" fill="#8c2038"/><path d="M31 63l5 7 5-7 5 7 4-7 5 7 5-7 5 7 4-7z" fill="#fff"/><circle cx="34" cy="46" r="4" fill="#12131c"/><circle cx="66" cy="46" r="4" fill="#12131c"/>`,
  ],
  [
    'unicorn',
    'Unicorn',
    '#7a3fd0',
    '#ffb3e6',
    `<path d="M45 26L50 2l5 24z" fill="#ffd84d"/><path d="M24 34l4-18 14 12zM76 34l-4-18-14 12z" fill="#fff"/><path d="M26 46q0-24 24-24t24 24q0 42-24 42T26 46z" fill="#fff"/><path d="M30 26q16-16 30-2-14 2-16 18-10-4-14-16z" fill="#ff7ac8"/><path d="M30 26q-10 10-8 28 8-6 10-18z" fill="#7ad0ff"/><circle cx="39" cy="54" r="4.500" fill="#2a1a4a"/><circle cx="61" cy="54" r="4.500" fill="#2a1a4a"/><ellipse cx="50" cy="76" rx="13" ry="9" fill="#ffd3ea"/><circle cx="45" cy="75" r="2" fill="#b45a8a"/><circle cx="55" cy="75" r="2" fill="#b45a8a"/>`,
  ],
  [
    'dino',
    'Dino',
    '#14532d',
    '#c6e85a',
    `<path d="M50 6l8 10H42zM28 14l12 6-10 8zM72 14l-12 6 10 8z" fill="#ff8a3d"/><rect x="22" y="20" width="56" height="42" rx="18" fill="#58b84a"/><path d="M18 52h64v12q0 22-32 22T18 64z" fill="#6fd05c"/><path d="M26 66h48q-4 12-24 12T26 66z" fill="#244f1d"/><path d="M30 66l4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6 4-6z" fill="#fff"/><circle cx="37" cy="40" r="7" fill="#fff"/><circle cx="63" cy="40" r="7" fill="#fff"/><circle cx="38" cy="41" r="3.500" fill="#12131c"/><circle cx="62" cy="41" r="3.500" fill="#12131c"/>`,
  ],
  [
    'vampire',
    'Vampire',
    '#2a0a1c',
    '#b3122f',
    `<path d="M10 92q0-34 18-34h44q18 0 18 34z" fill="#8c1027"/><ellipse cx="50" cy="48" rx="25" ry="31" fill="#efe6ee"/><path d="M24 46q-2-34 26-34t26 34q-6-16-14-18l-12 12-12-12q-8 2-14 18z" fill="#17131f"/><circle cx="40" cy="50" r="4" fill="#d81e3b"/><circle cx="60" cy="50" r="4" fill="#d81e3b"/><path d="M39 64h22q-11 6-22 0z" fill="#7a0d22"/><path d="M42 65l2.500 7 2.500-7zM53 65l2.500 7 2.500-7z" fill="#fff"/>`,
  ],
  [
    'octopus',
    'Octopus',
    '#3b1470',
    '#ff7ab6',
    `<path d="M20 44q0-32 30-32t30 32v18q8 2 8 14-8 0-12-6-2 16-10 16-6-2-6-12-2 14-10 14t-10-14q0 10-6 12-8 0-10-16-4 6-12 6 0-12 8-14z" fill="#ff5c93"/><circle cx="39" cy="46" r="8" fill="#fff"/><circle cx="61" cy="46" r="8" fill="#fff"/><circle cx="40" cy="48" r="4" fill="#12131c"/><circle cx="60" cy="48" r="4" fill="#12131c"/><path d="M43 61q7 6 14 0" stroke="#12131c" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  ],
  [
    'snowman',
    'Snowman',
    '#1f5f9c',
    '#d6f0ff',
    `<rect x="32" y="4" width="36" height="22" rx="3" fill="#1b2233"/><rect x="24" y="23" width="52" height="7" rx="3" fill="#1b2233"/><rect x="32" y="17" width="36" height="6" fill="#d8324a"/><circle cx="50" cy="54" r="29" fill="#fff"/><path d="M24 76q26 14 52 0l2 10q-28 14-56 0z" fill="#d8324a"/><circle cx="40" cy="48" r="4" fill="#1b2233"/><circle cx="60" cy="48" r="4" fill="#1b2233"/><path d="M48 54l22 5-22 4z" fill="#ff8a2b"/>`,
  ],
  [
    'koala',
    'Koala',
    '#3e5a4a',
    '#b7d6a4',
    `<circle cx="22" cy="34" r="17" fill="#8d98a8"/><circle cx="78" cy="34" r="17" fill="#8d98a8"/><circle cx="22" cy="34" r="9" fill="#e6c4cf"/><circle cx="78" cy="34" r="9" fill="#e6c4cf"/><ellipse cx="50" cy="54" rx="32" ry="31" fill="#a3aebd"/><ellipse cx="50" cy="60" rx="8" ry="12" fill="#262b36"/><circle cx="35" cy="50" r="4.500" fill="#12131c"/><circle cx="65" cy="50" r="4.500" fill="#12131c"/>`,
  ],
  [
    'bee',
    'Bee',
    '#c97a00',
    '#ffe48a',
    `<path d="M36 18q-4-12-14-12M64 18q4-12 14-12" stroke="#1d1810" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="16" cy="50" rx="13" ry="20" fill="#eaf7ff" opacity=".9"/><ellipse cx="84" cy="50" rx="13" ry="20" fill="#eaf7ff" opacity=".9"/><circle cx="50" cy="52" r="33" fill="#ffc62e"/><path d="M22 34h56l5 12H17zM17 60h66l-6 12H23z" fill="#1d1810"/><circle cx="38" cy="53" r="6" fill="#fff"/><circle cx="62" cy="53" r="6" fill="#fff"/><circle cx="39" cy="54" r="3" fill="#12131c"/><circle cx="61" cy="54" r="3" fill="#12131c"/>`,
  ],
  [
    'rocket',
    'Rocket',
    '#141a4a',
    '#5a7bff',
    `<path d="M34 66q-16 4-16 22 12-2 20-8zM66 66q16 4 16 22-12-2-20-8z" fill="#ff5c5c"/><path d="M50 4q22 22 20 56l-8 14H38l-8-14Q28 26 50 4z" fill="#eef2f9"/><path d="M50 4q10 10 15 24H35Q40 14 50 4z" fill="#ff5c5c"/><circle cx="50" cy="44" r="9" fill="#2f6fff"/><circle cx="50" cy="44" r="5.500" fill="#9fd4ff"/><path d="M42 76h16l-8 20z" fill="#ffb347"/>`,
  ],
  [
    'ufo',
    'Saucer',
    '#120c34',
    '#3ee6b0',
    `<path d="M36 58l-14 34h56L64 58z" fill="#b8ffe0" opacity=".45"/><path d="M30 44q0-24 20-24t20 24z" fill="#a8e6ff"/><circle cx="50" cy="36" r="7" fill="#58d66b"/><circle cx="47" cy="35" r="1.800" fill="#12131c"/><circle cx="53" cy="35" r="1.800" fill="#12131c"/><ellipse cx="50" cy="50" rx="42" ry="13" fill="#9aa7bd"/><ellipse cx="50" cy="46" rx="30" ry="7" fill="#c9d3e3"/><circle cx="22" cy="52" r="3.500" fill="#ffd84d"/><circle cx="41" cy="57" r="3.500" fill="#ff5c93"/><circle cx="59" cy="57" r="3.500" fill="#ffd84d"/><circle cx="78" cy="52" r="3.500" fill="#ff5c93"/>`,
  ],
  [
    'heart',
    'Extra Life',
    '#4a0d2c',
    '#ff7ab0',
    `<path d="M14 20h12v-8h16v8h16v-8h16v8h12v28H74v12H62v12H50v12-12H38V60H26V48H14z" fill="#1c0813"/><path d="M20 24h10v-6h10v8h20v-8h10v6h10v20H70v12H58v12H42V56H30V44H20z" fill="#ff3d5e"/><rect x="28" y="26" width="10" height="8" fill="#ffd0da"/>`,
  ],
];
export const avatars = A.map(([id, name, a, b]) => ({ id, name, a, b }));
const AV = Object.fromEntries(A.map(x => [x[0], x]));
export function avatarSvg(id) {
  const [, , a, b, body] = AV[id] || AV.robot;
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="av-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100" height="100" fill="url(#av-${id})"/><g transform="translate(9 9) scale(.82)">${body}</g></svg>`;
}

export const shapes = [
  ['circle', 'Circle'],
  ['squircle', 'Rounded'],
  ['square', 'Square'],
  ['hexagon', 'Hexagon'],
  ['shield', 'Shield'],
  ['ticket', 'Ticket'],
  ['diamond', 'Diamond'],
  ['octagon', 'Octagon'],
  ['star', 'Star'],
  ['leaf', 'Leaf'],
  ['arch', 'Arch'],
  ['pebble', 'Pebble'],
].map(([id, name]) => ({ id, name }));
export const frames = [
  ['none', 'None', 0],
  ['line', 'Accent Line', 0],
  ['duo', 'Two Tone', 0],
  ['glow', 'Soft Glow', 0],
  ['dash', 'Orbit', 5],
  ['pulse', 'Pulse', 10],
  ['spin', 'Spectrum', 25],
  ['neon', 'Neon Tube', 50],
  ['frost', 'Frost', 75],
  ['flame', 'Wildfire', 100],
  ['gold', 'Gilded', 150],
  ['void', 'Void', 250],
  ['prism', 'Prism', 500],
  ['eternal', 'Eternal', 1000],
  ['double', 'Double Ring', 0],
  ['stripe', 'Candy Stripe', 0],
  ['sakura', 'Sakura', 15],
  ['ocean', 'Tidal', 35],
  ['toxic', 'Toxic', 60],
  ['laser', 'Laser', 90],
  ['galaxy', 'Galaxy', 200],
  ['ruby', 'Ruby', 350],
].map(([id, name, lvl]) => ({ id, name, lvl }));
export const nameStyles = [
  ['plain', 'Plain'],
  ['accent', 'Accent'],
  ['gradient', 'Gradient'],
  ['glow', 'Glow'],
  ['outline', 'Outline'],
  ['chrome', 'Chrome'],
  ['gold', 'Gold'],
  ['fire', 'Fire'],
  ['ice', 'Ice'],
  ['rainbow', 'Rainbow'],
  ['shimmer', 'Shimmer'],
  ['glitch', 'Glitch'],
  ['neon', 'Neon'],
  ['retro', 'Retro Shadow'],
  ['ocean', 'Ocean'],
  ['sunset', 'Sunset'],
  ['toxic', 'Toxic'],
  ['wide', 'Wide Caps'],
  ['marker', 'Marker'],
  ['pill', 'Name Plate'],
].map(([id, name]) => ({ id, name }));
export const titles = [
  ['none', 'No title', 0],
  ['newcomer', 'Newcomer', 0],
  ['regular', 'Regular', 10],
  ['collector', 'Card Collector', 20],
  ['nightowl', 'Night Owl', 30],
  ['completionist', 'Completionist', 50],
  ['backlog', 'Backlog Slayer', 75],
  ['veteran', 'Veteran', 100],
  ['tactician', 'Tactician', 150],
  ['elite', 'Elite', 200],
  ['champion', 'Champion', 300],
  ['legend', 'Living Legend', 500],
  ['mythic', 'Mythic', 1000],
  ['ascended', 'Ascended', 2500],
  ['titan', 'Titan', 5000],
  ['eternal', 'The Eternal', 9999],
  ['casual', 'Casual Player', 0],
  ['couch', 'Couch Champion', 0],
  ['coop', 'Co-op Buddy', 0],
  ['explorer', 'World Explorer', 15],
  ['speed', 'Speedrunner', 40],
  ['boss', 'Boss Hunter', 60],
  ['loot', 'Loot Goblin', 125],
  ['archivist', 'Archivist', 250],
].map(([id, name, lvl]) => ({ id, name, lvl }));
export const layouts = [
  ['classic', 'Classic'],
  ['center', 'Centered'],
  ['compact', 'Compact'],
  ['mirror', 'Mirrored'],
  ['banner', 'Banner'],
].map(([id, name]) => ({ id, name }));
export const panels = [
  ['soft', 'Soft'],
  ['flat', 'Flat'],
  ['outline', 'Outline'],
  ['tint', 'Tinted'],
  ['glow', 'Glow'],
  ['raised', 'Raised'],
  ['line', 'Top Line'],
].map(([id, name]) => ({ id, name }));
export const avatarSizes = [
  ['small', 'Small'],
  ['normal', 'Normal'],
  ['large', 'Large'],
].map(([id, name]) => ({ id, name }));
export const nameSizes = [
  ['small', 'Small'],
  ['normal', 'Normal'],
  ['large', 'Large'],
  ['huge', 'Huge'],
].map(([id, name]) => ({ id, name }));
export const columns = [
  ['one', 'One'],
  ['two', 'Two'],
  ['three', 'Three'],
].map(([id, name]) => ({ id, name }));
// Ready-made looks: colors, background and style that go together.
export const looks = [
  [
    'rovex',
    'Rovex',
    { accent: 'rovex', base: 'void', background: 'rovex', effect: 'none', nameStyle: 'plain', panel: 'soft', font: 'sora' },
  ],
  [
    'classic',
    'Deep Sea',
    { accent: 'tide', base: 'midnight', background: 'deepsea', effect: 'none', nameStyle: 'plain', panel: 'soft', font: 'sora' },
  ],
  [
    'neon',
    'Neon Rain',
    { accent: 'vapor', base: 'indigo', background: 'neonrain', effect: 'none', nameStyle: 'neon', panel: 'glow', font: 'exo' },
  ],
  [
    'sakura',
    'Sakura',
    { accent: 'rose', base: 'wine', background: 'sakura', effect: 'none', nameStyle: 'gradient', panel: 'tint', font: 'nunito' },
  ],
  [
    'arctic',
    'Arctic',
    { accent: 'steamy', base: 'steel', background: 'tundra', effect: 'snow', nameStyle: 'ice', panel: 'soft', font: 'space' },
  ],
  [
    'inferno',
    'Inferno',
    { accent: 'ember', base: 'oxblood', background: 'volcano', effect: 'embers', nameStyle: 'fire', panel: 'line', font: 'narrow' },
  ],
  [
    'terminal',
    'Terminal',
    { accent: 'matrix', base: 'oled', background: 'matrix', effect: 'none', nameStyle: 'accent', panel: 'outline', font: 'mono' },
  ],
  [
    'cosmos',
    'Cosmos',
    { accent: 'galaxy', base: 'indigo', background: 'galaxy', effect: 'stars', nameStyle: 'shimmer', panel: 'glow', font: 'space' },
  ],
  [
    'woodland',
    'Woodland',
    { accent: 'forest', base: 'forest', background: 'fireflies', effect: 'fireflies', nameStyle: 'plain', panel: 'soft', font: 'nunito' },
  ],
  [
    'royalty',
    'Royalty',
    { accent: 'gold', base: 'plum', background: 'royal', effect: 'none', nameStyle: 'gold', panel: 'line', font: 'serif' },
  ],
  [
    'arcade',
    'Arcade',
    { accent: 'cyber', base: 'indigo', background: 'arcade', effect: 'confetti', nameStyle: 'retro', panel: 'raised', font: 'space' },
  ],
  [
    'lagoon',
    'Lagoon',
    { accent: 'ocean', base: 'teal', background: 'oceanfloor', effect: 'bubbles', nameStyle: 'ocean', panel: 'tint', font: 'sora' },
  ],
  [
    'desert',
    'Desert',
    { accent: 'sunset', base: 'dune', background: 'horizon', effect: 'none', nameStyle: 'sunset', panel: 'flat', font: 'narrow' },
  ],
  [
    'notebook',
    'Notebook',
    { accent: 'cobalt', base: 'graphite', background: 'paper', effect: 'none', nameStyle: 'marker', panel: 'raised', font: 'hand' },
  ],
  [
    'heart',
    'Heartbeat',
    { accent: 'cherry', base: 'wine', background: 'valentine', effect: 'hearts', nameStyle: 'glow', panel: 'soft', font: 'nunito' },
  ],
].map(([id, name, set]) => ({ id, name, set }));
export const creatorStyles = [
  ['forge', 'Forge'],
  ['holo', 'Hologram'],
  ['stealth', 'Stealth'],
  ['royal', 'Royal'],
].map(([id, name]) => ({ id, name }));
export const showcases = [
  ['favorite', 'Favorite game'],
  ['stats', 'Player stats'],
  ['badges', 'Badges'],
  ['cards', 'Rarest cards'],
  ['grid', 'Game shelf'],
  ['recent', 'Recently played'],
  ['top', 'Most played'],
  ['achievements', 'Achievements'],
  ['note', 'Custom text box'],
  ['crafted', 'Crafted badges'],
].map(([id, name]) => ({ id, name }));
// The numbers of the five cards in a set. Number 3 was the sixth card until 1.19.0.
export const cardSet = [0, 1, 2, 4, 5];
export const cardNames = ['Opening Act', 'Side Quest', 'Checkpoint', 'Critical Hit', 'Boss Fight', 'Final Form'];
export const rarities = ['Common', 'Uncommon', 'Rare', 'Epic'];
