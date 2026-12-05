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
