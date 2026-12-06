const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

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
    'Bapak Agus Abdul Salam (Alm)',
    'Ibu Ai Suryati',
    'Bapak Hasim Daud',
    'Ibu Ratini (Almh)',
    'Ibu Kusmiati',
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

test('approved shared photo assets are used for bride, groom, and couple', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.match(html, /assets\/shofa-half-body\.webp/i);
  assert.match(html, /assets\/ari-half-body\.webp/i);
  assert.match(html, /assets\/couple-121212\.webp/i);
  assert.match(html, /\.unprovided-section,[\s\S]*#love-reaction-box\s*\{\s*display:\s*none/i);
  assert.match(html, /class="unprovided-section" aria-hidden="true"/i);
});

test('provided journey contains only the supplied wedding milestone', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.match(html, /id="story"/i);
  assert.match(html, /A Journey Written by Allah/i);
  assert.match(html, /step:\s*"01"/);
  assert.match(html, /tag:\s*"26 Desember 2026"/);
  assert.match(html, /title:\s*"The Beginning of Forever"/);
  assert.match(html, /InsyaAllah menjadi awal perjalanan Maya dan Ilham/);
  assert.equal((html.match(/step:\s*"\d+"/g) || []).length, 1);
});

test('closing invitation uses the inviting families from the supplied card', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  const closing = html.slice(
    html.indexOf('<!-- ================= PENUTUP ================= -->'),
    html.indexOf('<!-- ================= FOOTER ATELIER CREDIT')
  );
  assert.match(closing, /TURUT MENGUNDANG/i);
  assert.match(closing, /PIHAK WANITA/i);
  assert.match(closing, /Bapak Agus Abdul Salam \(Alm\)/i);
  assert.match(closing, /Ibu Ai Suryati/i);
  assert.match(closing, /PIHAK PRIA/i);
  assert.match(closing, /Bapak Hasim Daud/i);
  assert.match(closing, /Ibu Ratini \(Almh\)/i);
  assert.match(closing, /Ibu Kusmiati/i);
  assert.doesNotMatch(closing, /Aep Saepullah|Maryam Oyom|Sahidin|Ibu Noneng/i);
});

test('invitation auto-scrolls after opening and stops on manual interaction', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.match(html, /startAutoScroll\(\)/);
  assert.match(html, /stopAutoScroll\(\)/);
  assert.match(html, /(?:wheel|touchstart|pointerdown)/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /pendingPixels \+= delta \* 0\.12/);
});

test('auto-scroll advances on browsers that round each scrollBy call to whole pixels', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  const code = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
  const frames = [];
  const listeners = new Map();
  const window = {
    location: { search: '' },
    scrollY: 0,
    innerHeight: 800,
    matchMedia: () => ({ matches: false }),
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: name => listeners.delete(name),
    requestAnimationFrame: fn => { frames.push(fn); return frames.length; },
    cancelAnimationFrame() {},
    scrollBy: (_x, y) => { window.scrollY += Math.trunc(y); }
  };
  const context = vm.createContext({
    DCLogic: class {}, window,
    document: { documentElement: { scrollHeight: 5000 } },
    URLSearchParams,
    localStorage: { getItem: () => null },
    setTimeout, clearTimeout
  });
  vm.runInContext(code + '\nwindow.TestComponent = Component;', context);
  const component = new context.window.TestComponent({});
  component.state.opened = true;
  component.startAutoScroll();
  let now = 0;
  for (let i = 0; i < 12; i++) {
    const frame = frames.shift();
    assert.ok(frame, 'auto-scroll should request the next animation frame');
    frame(now += 16);
  }
  assert.ok(window.scrollY > 0, 'page should visibly move down');
  listeners.get('touchstart')();
  assert.equal(component._autoScrollFrame, null, 'manual interaction should stop auto-scroll');
});

test('Wedding Gift is absent', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /id="gift"/i);
  assert.doesNotMatch(html, /7219136131/);
  assert.doesNotMatch(html, /Wedding Gift/i);
});

test('database configuration never references the legacy project', () => {
  const files = ['index.html', 'admin.html', 'supabase-config.js', 'schema.sql'];
  const joined = files
    .map(file => fs.existsSync(path.join(site, file))
      ? fs.readFileSync(path.join(site, file), 'utf8')
      : '')
    .join('\n');
  assert.doesNotMatch(joined, /jsgctqjcsjlrqnulugkk/i);
  assert.doesNotMatch(joined, /Public can delete wishes/i);
  assert.doesNotMatch(joined, /\.from\("wishes"\)\s*\.delete\(\)/);
  assert.equal(fs.existsSync(path.join(site, 'supabase-config.js')), true);
  assert.equal(fs.existsSync(path.join(site, 'schema.sql')), true);
});

test('all local invitation references exist inside the isolated site', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  const refs = new Set();

  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const value = match[1];
    if (/^(?:https?:|data:|mailto:|tel:|#|\{\{)/i.test(value)) continue;
    refs.add(value.split(/[?#]/)[0]);
  }
  for (const match of html.matchAll(/assets\/[A-Za-z0-9_./-]+/g)) {
    refs.add(match[0]);
  }

  for (const ref of refs) {
    const resolved = path.resolve(site, ref);
    assert.equal(resolved.startsWith(`${site}${path.sep}`), true, `outside site: ${ref}`);
    assert.equal(fs.existsSync(resolved), true, `missing local reference: ${ref}`);
  }
});

test('RSVP never reports success without a Supabase write', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  const submit = html.slice(
    html.indexOf('async submitWish()'),
    html.indexOf('renderVals()', html.indexOf('async submitWish()'))
  );
  assert.ok(submit.indexOf('if (!this.supabase)') >= 0, 'RSVP needs an offline guard');
  assert.ok(
    submit.indexOf('if (!this.supabase)') < submit.indexOf('const newRecord'),
    'RSVP must stop before creating an optimistic record'
  );
  assert.ok(
    submit.indexOf('await this.supabase.from("wishes").insert') < submit.indexOf('sent: true'),
    'RSVP success must follow the database insert'
  );
});
