// Who gets the Creator tag: only the person who made Gaming Center.
// Their PC has a small file with a signature over their own Steam account number, made with the same private key that signs
// updates. The tag needs that file AND that exact account signed in to Steam, so a copied file is useless to anybody else.
// Nothing about the account itself is in this code. On another PC of theirs the online service says it, to that one Gaming Center
// account and only while the Steam account linked to it is signed in (see refresh() in main.js).
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const pkg = require('../package.json');

const file = () => path.join(os.homedir(), '.gaming-center', 'creator.json');
const signedPart = id => Buffer.from(JSON.stringify(['gaming-center-creator', String(id)]));

function isCreator(steamId, key = pkg.updates?.key) {
  if (!/^\d{17}$/.test(steamId || '')) return false;
  try {
    const { sig } = JSON.parse(fs.readFileSync(file(), 'utf8'));
    return crypto.verify(
      null,
      signedPart(steamId),
      { key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' },
      Buffer.from(sig, 'base64'),
    );
  } catch {
    return false;
  }
}

module.exports = { isCreator, signedPart, file };
