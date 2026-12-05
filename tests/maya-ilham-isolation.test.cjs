const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const site = path.join(root, 'sites', 'maya-ilham');

test('Maya Ilham site is self-contained', () => {
  assert.equal(fs.existsSync(path.join(site, 'index.html')), true);
  assert.equal(fs.existsSync(path.join(site, 'admin.html')), true);
  assert.equal(fs.existsSync(path.join(site, 'vercel.json')), true);
});

test('invitation contains Maya and Ilham content only', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  for (const expected of [
    'Maya Septiari',
    'Ilham Pauzi',
    'Mesjid Nurul Ihsan',
    'Lapang Parkiran TK-IT Fatimah',
    '08:00 WIB',
    '10:00 WIB s/d 13:00 WIB'
  ]) {
    assert.equal(html.includes(expected), true, `missing ${expected}`);
  }
  assert.doesNotMatch(html, /Shofa\s*(?:&amp;|&)\s*Ari/i);
  assert.doesNotMatch(html, /Gedung Renald/i);
});

test('Wedding Gift is absent', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /id="gift"/i);
  assert.doesNotMatch(html, /7219136131/);
  assert.doesNotMatch(html, /Wedding Gift/i);
});
