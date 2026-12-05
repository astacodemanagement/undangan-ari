# Maya & Ilham Invitation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an isolated Maya & Ilham wedding invitation that preserves the Shofa & Ari production site and database unchanged.

**Architecture:** Add a self-contained static site under `sites/maya-ilham/`, suitable for a separate Vercel project whose root directory is that folder. Copy the current visual template and required assets, then replace couple/event content, hide Wedding Gift, and connect only to a new Supabase configuration with a disabled-safe fallback.

**Tech Stack:** Static HTML/CSS/JavaScript, Supabase JavaScript client, Node.js built-in test runner, Vercel static hosting.

**Spec:** `docs/superpowers/specs/2026-12-05-maya-ilham-invitation-design.md`

## Global Constraints

- Do not modify runtime files used by `https://undangan.astacode.id`.
- Do not use or copy the Shofa & Ari Supabase URL or publishable key.
- Deploy the new site separately at `https://maya-ilham.undangan.astacode.id`.
- Keep Wedding Gift and its navigation entry hidden.
- Copy old visual assets only as placeholders; never move, overwrite, or delete their sources.
- If the new Supabase configuration is absent, the invitation must remain readable and must not fall back to the old database.

---

### Task 1: Isolated site scaffold and regression guard

**Files:**
- Create: `sites/maya-ilham/index.html`
- Create: `sites/maya-ilham/admin.html`
- Create: `sites/maya-ilham/assets/`
- Create: `sites/maya-ilham/vercel.json`
- Create: `tests/maya-ilham-isolation.test.cjs`

**Interfaces:**
- Consumes: current `index.html`, `admin.html`, and assets as read-only template sources.
- Produces: independent static site root `sites/maya-ilham/` and an isolation test suite.

- [ ] **Step 1: Write the failing isolation test**

```js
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
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `node --test tests/maya-ilham-isolation.test.cjs`

Expected: FAIL because `sites/maya-ilham/index.html` does not exist.

- [ ] **Step 3: Copy the template into the isolated site root**

Copy the current visual template files into `sites/maya-ilham/` without editing the originals. Copy only assets referenced by the copied page, preserving relative paths. Add a local `vercel.json` with the existing security and cache headers.

- [ ] **Step 4: Run the test and verify it passes**

Run: `node --test tests/maya-ilham-isolation.test.cjs`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add sites/maya-ilham tests/maya-ilham-isolation.test.cjs
git commit -m "chore: scaffold isolated Maya Ilham invitation"
```

### Task 2: Replace invitation identity and event content

**Files:**
- Modify: `sites/maya-ilham/index.html`
- Modify: `tests/maya-ilham-isolation.test.cjs`

**Interfaces:**
- Consumes: isolated HTML from Task 1.
- Produces: Maya & Ilham metadata, couple copy, event schedule, Maps searches, calendars, and personalized-card copy.

- [ ] **Step 1: Add failing content assertions**

```js
test('invitation contains Maya and Ilham content only', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  for (const expected of [
    'Maya Septiari',
    'Ilham Pauzi',
    'Mesjid Nurul Ihsan',
    'Lapang Parkiran TK-IT Fatimah',
    '08:00 WIB',
    '10:00 WIB s/d 13:00 WIB'
  ]) assert.match(html, new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(html, /Shofa\s*(?:&amp;|&)\s*Ari/i);
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `node --test --test-name-pattern="Maya and Ilham content" tests/maya-ilham-isolation.test.cjs`

Expected: FAIL because the copied template still contains Shofa & Ari content.

- [ ] **Step 3: Replace all identity-dependent content**

Update title, Open Graph/Twitter metadata, visible names, parent descriptions, event tabs, Maps links, Google Calendar/ICS values, alt text, image-card filenames, WhatsApp card copy, and all other identity-dependent strings. Use these exact facts:

```text
Maya Septiari
Putri pertama dari Bapak Agus Abdul Salam (Alm) dan Ibu Ai Suryati
Ilham Pauzi
Putra keempat dari Bapak Hasim Daud dan Ibu Ratini (Almh)
Sabtu, 26 Desember 2026
Akad: 08:00 WIB — Mesjid Nurul Ihsan
Resepsi: 10:00 WIB s/d 13:00 WIB — Lapang Parkiran TK-IT Fatimah
```

- [ ] **Step 4: Run tests and search for stale couple identity**

Run: `node --test tests/maya-ilham-isolation.test.cjs`

Run: `rg -n "Shofa|Ari Fauzi|Gedung Renald" sites/maya-ilham/index.html`

Expected: tests PASS and the search returns no stale identity/location strings.

- [ ] **Step 5: Commit**

```bash
git add sites/maya-ilham/index.html tests/maya-ilham-isolation.test.cjs
git commit -m "feat: personalize invitation for Maya and Ilham"
```

### Task 3: Hide Wedding Gift completely

**Files:**
- Modify: `sites/maya-ilham/index.html`
- Modify: `tests/maya-ilham-isolation.test.cjs`

**Interfaces:**
- Consumes: personalized invitation from Task 2.
- Produces: invitation with no gift section, bank account, gift WhatsApp action, or gift navigation button.

- [ ] **Step 1: Add the failing Wedding Gift test**

```js
test('Wedding Gift is absent', () => {
  const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /id="gift"/i);
  assert.doesNotMatch(html, /7219136131/);
  assert.doesNotMatch(html, /Wedding Gift/i);
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `node --test --test-name-pattern="Wedding Gift" tests/maya-ilham-isolation.test.cjs`

Expected: FAIL because the copied template contains the gift section.

- [ ] **Step 3: Remove gift markup and navigation behavior**

Remove the gift section, bank data, notification link, gift navigation button, `gift` scroll target, and gift-specific event handlers/state. Preserve the remaining navigation layout.

- [ ] **Step 4: Run tests**

Run: `node --test tests/maya-ilham-isolation.test.cjs`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add sites/maya-ilham/index.html tests/maya-ilham-isolation.test.cjs
git commit -m "feat: hide Maya Ilham wedding gift section"
```

### Task 4: Create a separate, secure Supabase contract

**Files:**
- Create: `sites/maya-ilham/supabase-config.js`
- Create: `sites/maya-ilham/schema.sql`
- Modify: `sites/maya-ilham/index.html`
- Modify: `sites/maya-ilham/admin.html`
- Modify: `tests/maya-ilham-isolation.test.cjs`

**Interfaces:**
- Consumes: `window.SUPABASE_CONFIG` with optional `url` and `anonKey` strings.
- Produces: database-disabled fallback when either value is empty, plus a new schema whose public role can select and insert but cannot delete.

- [ ] **Step 1: Add failing database-isolation tests**

```js
test('database configuration never references the legacy project', () => {
  const files = ['index.html', 'admin.html', 'supabase-config.js', 'schema.sql'];
  const joined = files.map(file => fs.readFileSync(path.join(site, file), 'utf8')).join('\n');
  assert.doesNotMatch(joined, /jsgctqjcsjlrqnulugkk/i);
  assert.doesNotMatch(joined, /Public can delete wishes/i);
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `node --test --test-name-pattern="database configuration" tests/maya-ilham-isolation.test.cjs`

Expected: FAIL until isolated configuration and schema exist.

- [ ] **Step 3: Add disabled-safe configuration and schema**

Create:

```js
window.SUPABASE_CONFIG = Object.freeze({
  url: '',
  anonKey: ''
});
```

Create `schema.sql` for `public.wishes`, public select/insert policies, Realtime publication, and no public delete policy. Make the frontend/admin check both configuration values before constructing the client; show a non-destructive unavailable state when missing.

- [ ] **Step 4: Run tests**

Run: `node --test tests/maya-ilham-isolation.test.cjs`

Expected: PASS and no legacy Supabase project reference.

- [ ] **Step 5: Commit**

```bash
git add sites/maya-ilham tests/maya-ilham-isolation.test.cjs
git commit -m "feat: isolate Maya Ilham database configuration"
```

### Task 5: Validate the complete static site

**Files:**
- Modify: `tests/maya-ilham-isolation.test.cjs`
- Create: `sites/maya-ilham/README.md`

**Interfaces:**
- Consumes: complete invitation from Tasks 1–4.
- Produces: reproducible deployment instructions and final static integrity checks.

- [ ] **Step 1: Add failing local-reference validation**

Add a test that extracts local `src` and `href` paths from `index.html` and asserts every non-anchor, non-HTTP, non-data asset exists below `sites/maya-ilham/`.

- [ ] **Step 2: Run the test and record missing assets**

Run: `node --test tests/maya-ilham-isolation.test.cjs`

Expected: FAIL listing any missing local assets.

- [ ] **Step 3: Copy missing assets and write deployment instructions**

Document a separate Vercel project with root directory `sites/maya-ilham`, a preview-first deployment, creation of a new Supabase project from `schema.sql`, insertion of only the new publishable configuration, and assignment of `maya-ilham.undangan.astacode.id` without changing the old hostname record.

- [ ] **Step 4: Run all verification commands**

Run: `node --test tests/*.test.cjs`

Run: `git diff --check`

Run: `git status --short`

Expected: all tests PASS; no whitespace errors; only intended new-site files are changed.

- [ ] **Step 5: Commit**

```bash
git add sites/maya-ilham tests/maya-ilham-isolation.test.cjs
git commit -m "docs: add Maya Ilham deployment guide"
```

### Task 6: Push isolated implementation without changing production

**Files:**
- No source changes.

**Interfaces:**
- Consumes: verified commits from Tasks 1–5.
- Produces: remote branch `feature/maya-ilham-invitation`; no merge or production deployment.

- [ ] **Step 1: Confirm the commit contents**

Run: `git diff --name-status origin/master...HEAD`

Expected: only the design/plan documents, `sites/maya-ilham/**`, and `tests/maya-ilham-isolation.test.cjs`.

- [ ] **Step 2: Re-run the full test suite**

Run: `node --test tests/*.test.cjs`

Expected: PASS.

- [ ] **Step 3: Push the feature branch**

```bash
git push origin HEAD:refs/heads/feature/maya-ilham-invitation
```

- [ ] **Step 4: Verify production boundaries**

Confirm no merge, Vercel production deployment, DNS edit, or Supabase legacy change occurred. Report that Supabase creation and domain attachment still require the new project credentials and hosting access.
