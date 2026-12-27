// Notices the overlay's keys in any order. Windows' own shortcuts only work if Shift is pressed first, and many people press Tab first.
// It asks Windows whether these few keys are down, only about the ones chosen for the overlay, and only while a game is running.
// Nothing is written down, and no other key is ever looked at.
const CODES = { Shift: 0x10, Ctrl: 0x11, Tab: 0x09, F1: 0x70, F2: 0x71, G: 0x47, Space: 0x20 };
const EVERY = 30;

let ask = null,
  timer = null;
try {
  ask = require('koffi').load('user32.dll').func('short __stdcall GetAsyncKeyState(int key)');
} catch {
  /* then only Windows' own shortcut is used */
}

// Whether all of these are down: 'Shift+Tab'
const down = keys => !!ask && !!keys && keys.split('+').every(k => CODES[k] && ask(CODES[k]) < 0);

module.exports = {
  works: !!ask,
  down,
  // pressed: all of them are down. let go: at least one isn't any more.
  watch(keys, pressed, letGo) {
    clearInterval(timer);
    if (!ask || !keys) return;
    let was = down(keys);
    timer = setInterval(() => {
      const is = down(keys);
      if (is && !was) pressed();
      if (!is) letGo();
      was = is;
    }, EVERY);
  },
};
