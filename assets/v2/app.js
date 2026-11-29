(function () {
  'use strict';
  const $ = (q, el) => (el || document).querySelector(q);
  const $$ = (q, el) => Array.from((el || document).querySelectorAll(q));
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text; // guest input is never parsed as HTML
    return el;
  };
  const store = (key, value) => {
    try {
      if (value === undefined) return JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { return null; }
    return value;
  };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* guest: ?to= / ?nama=, ?tamu= / ?guest=, ?open=1 */
  const query = new URLSearchParams(location.search);
  const to = (query.get('to') || query.get('nama') || '').trim();
  const fromLink = parseInt(query.get('tamu') || query.get('guest'), 10);
  let guestCount = fromLink > 0 ? Math.min(10, fromLink) : 2;
  $('#guest-name').textContent = to || 'Tamu Undangan';
  $('#guest-info').textContent = fromLink > 0 ? 'Jumlah tamu: ' + guestCount + ' orang' : '';
  $('#name').value = to;

  /* music + YouTube */
  const audio = $('#audio'), musicButton = $('.music'), help = $('.yt-help');
  const frame = $('#yt-player');
  frame.src = 'https://www.youtube.com/embed/iGtmUJMhaIw?enablejsapi=1&autoplay=0&playsinline=1&rel=0&origin=' + encodeURIComponent(location.origin);
  let youtube = null, wantsMusic = false;
  function initYouTube() {
    if (youtube || !window.InvitationYouTubePlayer) return;
    youtube = new window.InvitationYouTubePlayer('yt-player', status => {
      help.hidden = !status.needsTap;
      $('p', help).textContent = status.error ? 'Video belum dapat dimuat. Coba putar lagi atau buka langsung di YouTube.' : 'Ketuk untuk memutar video dengan suara.';
      $('button', help).textContent = status.muted ? 'Aktifkan suara video' : 'Putar video';
    });
    youtube.init();
  }
  function playYouTube() { initYouTube(); if (youtube) youtube.start(true); }
  function showMusic(on) { musicButton.classList.toggle('on', on); musicButton.setAttribute('aria-pressed', on); }
  function play() {
    wantsMusic = true; showMusic(true); playYouTube();
    audio.volume = 0.45;
    const p = audio.play();
    if (p) p.catch(() => showMusic(false));
  }
  function pause() { wantsMusic = false; showMusic(false); audio.pause(); if (youtube) youtube.pause(); }
  initYouTube();
  $('button', help).addEventListener('click', playYouTube);
  musicButton.addEventListener('click', () => (audio.paused ? play() : pause()));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
    else if (wantsMusic) audio.play().catch(() => showMusic(false));
  });

  /* fullscreen */
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function enterFull() {
    const root = document.documentElement, fn = root.requestFullscreen || root.webkitRequestFullscreen;
    if (fn) { const p = fn.call(root); if (p && p.catch) p.catch(() => {}); }
  }
  $('.fullscreen').addEventListener('click', () => {
    if (!isFull()) return enterFull();
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  });

  /* envelope */
  const gate = $('.gate');
  /* the flower string is reeled into the heart: every flower slides along the thread, none of them shrinks in place */
  const GARLAND = { path: [[30,918],[75,875],[110,822],[160,768],[190,725],[230,690],[265,660],[312,618],[345,592],[392,552],[440,528],[490,505],[545,487],[600,460],[670,437],[760,402],[835,378],[905,362],[990,353],[1065,354],[1120,361],[1192,378],[1275,415],[1325,440],[1372,478],[1405,522],[1400,575],[1370,630],[1308,690],[1230,730],[1165,760],[1065,790],[998,798],[940,815],[862,813],[790,803],[705,782],[625,757],[535,725],[490,690],[443,672],[418,620],[415,560],[440,505],[485,450],[537,385],[568,338],[592,288],[600,228],[578,170],[515,114],[430,84],[365,86],[310,114],[268,154],[238,212],[260,252],[280,300],[322,314],[368,343],[455,368],[537,388]], beads: [[428,84,26],[364,86,24],[474,80,16],[522,115,36],[312,114,24],[566,135,16],[269,153,29],[580,172,26],[236,211,22],[600,232,32],[264,252,28],[590,290,28],[280,301,19],[321,313,26],[368,341,23],[562,340,20],[1068,351,25],[978,351,28],[906,363,29],[1118,362,26],[454,368,28],[1014,368,22],[404,366,16],[1190,378,28],[833,380,28],[536,386,28],[761,402,31],[1230,394,16],[1276,416,26],[518,418,20],[669,438,30],[719,424,16],[1326,438,26],[484,446,24],[600,460,26],[1372,478,32],[546,485,20],[441,504,26],[492,502,20],[1408,522,26],[396,552,44],[1397,574,29],[344,594,20],[308,618,29],[420,616,28],[1370,630,30],[268,658,21],[444,674,22],[1353,672,18],[1307,690,29],[225,690,24],[494,690,26],[535,726,25],[1272,720,16],[1230,730,26],[189,725,19],[628,760,30],[1165,762,32],[578,756,16],[158,771,23],[704,782,26],[1064,788,26],[995,798,28],[1118,792,16],[789,802,27],[864,813,28],[734,803,16],[936,816,24],[108,825,24],[78,876,20],[42,908,24]] };
  function pullGarland(duration) {
    const img = $('img.env-garland');
    if (!img || !img.naturalWidth || reducedMotion) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'env-garland';
    canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    const k0 = img.naturalWidth / 1486; // trace coordinates are for a 1486px wide drawing
    ctx.setTransform(k0, 0, 0, k0, 0, 0);
    // smooth the traced points into closely spaced samples with their distance from the heart
    const p = GARLAND.path, line = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      for (let s = 0; s < 12; s++) {
        const t = s / 12;
        const at = k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
        const x = at(0), y = at(1), last = line[line.length - 1];
        line.push({ x: x, y: y, s: last ? last.s + Math.hypot(x - last.x, y - last.y) : 0 });
      }
    }
    const length = line[line.length - 1].s;
    function point(s) {
      let lo = 0, hi = line.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (line[mid].s < s) lo = mid; else hi = mid; }
      const a = line[lo], b = line[hi], t = Math.max(0, Math.min(1, (s - a.s) / ((b.s - a.s) || 1)));
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    const beads = GARLAND.beads.map(([x, y, r]) => {
      const near = line.reduce((best, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(best.x - x, best.y - y) ? q : best));
      return { x: x, y: y, r: r, s: near.s, home: point(near.s) };
    }).sort((a, b) => b.s - a.s);
    function draw(pulled) {
      ctx.clearRect(0, 0, canvas.width / k0, canvas.height / k0);
      if (pulled < length) {
        ctx.beginPath();
        ctx.moveTo(line[0].x, line[0].y);
        for (const q of line) { if (q.s > length - pulled) break; ctx.lineTo(q.x, q.y); }
        ctx.strokeStyle = '#b8892f'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
      }
      beads.forEach(b => {
        const s = b.s - pulled;
        if (s < 0) return;
        const now = point(s), near = Math.min(1, 0.35 + s / 140);
        const keep = pulled ? Math.max(0, 1 - pulled / 220) : 1; // offset from the thread settles once it moves
        ctx.save();
        ctx.translate(now.x + (b.x - b.home.x) * keep, now.y + (b.y - b.home.y) * keep);
        ctx.rotate(now.angle - b.home.angle);
        const k = pulled && b.s < 140 ? 1 : near;
        ctx.scale(pulled ? k : 1, pulled ? k : 1);
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(img, (b.x - b.r) * k0, (b.y - b.r) * k0, b.r * 2 * k0, b.r * 2 * k0, -b.r, -b.r, b.r * 2, b.r * 2);
        ctx.restore();
      });
    }
    draw(0);
    canvas.style.animation = 'none';
    img.replaceWith(canvas);
    const started = performance.now();
    (function frame(now) {
      const t = Math.min(1, Math.max(0, (now - started) / duration));
      draw(t < 1 ? length * t * t * (1.6 - 0.6 * t) : length + 1); // slow tug first, then faster
      if (t < 1 && canvas.isConnected) requestAnimationFrame(frame);
    })(started);
  }
  /* once everything is inside, the flap folds down; built up front so no frame waits for an image */
  const flap = node('div', 'env-flap');
  ['env-flap', 'env-flap-out'].forEach(name => {
    const img = node('img', name === 'env-flap' ? 'in' : 'out');
    img.src = 'assets/v2/' + name + '.webp';
    img.alt = '';
    if (img.decode) img.decode().catch(() => {});
    flap.appendChild(img);
  });
  if (!reducedMotion) $('.stage').appendChild(flap);
  function closeFlap() { $('.stage').classList.add('closing'); }
  function finishOpen() { gate.remove(); reveal(); }
  function reveal() {
    document.body.classList.remove('locked');
    document.body.classList.add('opened');
    startReveals();
  }
  function open() {
    if (gate.classList.contains('opening')) return;
    play();
    scrollTo(0, 0);
    const stage = $('.stage').getBoundingClientRect();
    const cx = stage.left + stage.width / 2, cy = stage.bottom - stage.height * 0.15;
    $$('.env-photo, .env-to, .env-peony, .env-flora').forEach(el => {
      el.style.animation = 'none'; // measure the resting position, not a half-finished entrance
      const r = el.getBoundingClientRect();
      el.style.setProperty('--fx', (cx - r.left - r.width / 2) + 'px');
      el.style.setProperty('--fy', (cy - r.top - r.height / 2) + 'px');
    });
    void gate.offsetWidth;
    gate.classList.add('opening');
    prepareText();
    pullGarland(1500);
    if (!reducedMotion) setTimeout(closeFlap, 850);
    // the screen starts lifting while the flap is still half way down
    setTimeout(() => { reveal(); gate.classList.add('leaving'); }, reducedMotion ? 900 : 1400);
    setTimeout(finishOpen, reducedMotion ? 1900 : 3250);
  }
  $$('[data-open]').forEach(b => b.addEventListener('click', open));
  if (gate) gate.addEventListener('click', open); // a tap anywhere on the envelope screen opens it

  /* where each item waits inside the pocket before it comes out; offsets ignore running animations */
  function tuckInside() {
    const stage = $('.stage');
    if (!stage) return;
    $$('.env-photo, .env-to, .env-flora').forEach(el => {
      el.style.setProperty('--ix', (stage.offsetWidth * 0.5 - el.offsetLeft - el.offsetWidth / 2) + 'px');
      el.style.setProperty('--iy', (stage.offsetHeight * 0.815 - el.offsetTop - el.offsetHeight / 2) + 'px');
    });
  }
  tuckInside();
  addEventListener('load', tuckInside, { once: true });
  addEventListener('resize', tuckInside);

  /* loading screen: stays long enough to be seen, and never waits forever */
  const loader = $('.loader');
  if (loader) {
    document.body.classList.add('loading');
    const started = performance.now();
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      setTimeout(() => {
        loader.classList.add('done');
        document.body.classList.remove('loading');
        setTimeout(() => loader.remove(), 800);
      }, Math.max(0, 2600 - (performance.now() - started)));
    };
    if (document.readyState === 'complete') done();
    else addEventListener('load', done, { once: true });
    setTimeout(done, 6000);
  }

  /* text motion: each kind of text arrives its own way, and replays when it comes back into view */
  function textMotion() {
    const waiting = [];
    const seen = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('tx-in', e.isIntersecting)), { threshold: 0.2 });
    // one span per word keeps the script letters joined while they appear in order
    function split(el) {
      let i = 0;
      Array.from(el.childNodes).forEach(child => {
        if (child.nodeType !== 3 || !child.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(part => {
          if (!part.trim()) { if (part) frag.appendChild(document.createTextNode(' ')); return; }
          const word = document.createElement('span');
          word.className = 'tx-word';
          word.textContent = part;
          word.style.setProperty('--w', i++);
          frag.appendChild(word);
        });
        child.replaceWith(frag);
      });
    }
    function use(selector, type, words) {
      $$(selector).forEach((el, n) => {
        if (el.classList.contains('tx')) return;
        el.classList.remove('reveal');
        el.classList.add('tx', 'tx-' + (typeof type === 'function' ? type(n) : type));
        if (words) split(el);
        if (type === 'arab') { // clip an inner box: a clipped element is never reported as visible
          const ink = document.createElement('span');
          ink.className = 'tx-ink';
          ink.append(...el.childNodes);
          el.appendChild(ink);
        }
        waiting.push(el);
      });
    }
    const side = n => (n % 2 ? 'right' : 'left');
    use('.cover h1, .title, .person h2, .event h3, .place h3, .timeline h3', 'write', true);
    use('.verse .arab, .card .arab', 'arab');
    use('.verse p:not(.arab), blockquote.card, .closing .italic', 'words', true);
    use('.couple-intro, .eyebrow:not(#cd-note), .person .role, .cover > p', 'track');
    use('.big-date, .date-line, .number, .owner, .event .time', 'pop');
    use('.person.bride h2 + p', 'right');
    use('.person.groom h2 + p', 'left');
    use('.parents p', side);
    use('.lead, .closing > p:not(.eyebrow), #cd-note, .timeline .card > p:not(.eyebrow), .card.arch > p:not(.arab):not(.eyebrow), .place > p:not(.eyebrow)', side);
    return () => waiting.forEach(el => seen.observe(el));
  }
  let preparedText = null;
  function prepareText() { return preparedText || (preparedText = textMotion()); }

  /* closing: a plum curtain parts, then the envelope and its thank-you card appear */
  function thankYouCurtain() {
    const ty = $('.ty'), stage = $('.ty-section');
    const curtain = node('div', 'curtain');
    curtain.setAttribute('aria-hidden', 'true');
    ['drape l', 'drape r', 'valance', 'tie l', 'tie r'].forEach(name => {
      const part = node('div', name);
      part.appendChild(node('i', ''));
      curtain.appendChild(part);
    });
    for (let i = 0; i < 16; i++) {
      const petal = node('b', '');
      petal.style.cssText = '--x:' + (8 + Math.random() * 84) + '%;--d:' + (1.2 + Math.random() * 4) + 's;--t:' + (4.5 + Math.random() * 3) +
        's;--s:' + (6 + Math.random() * 7) + 'px;--m:' + (Math.random() * 80 - 40) + 'px';
      curtain.appendChild(petal);
    }
    stage.appendChild(curtain);
    // the closing envelope arrives shut, like the opening one
    const lid = node('div', 'ty-lid');
    [['env-flap', 'in'], ['env-flap-out', 'out']].forEach(([file, side]) => {
      const img = node('img', side);
      img.src = 'assets/v2/' + file + '.webp';
      img.alt = '';
      lid.appendChild(img);
    });
    ty.appendChild(lid);
    let timers = [];
    new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.45 && !timers.length) {
        // hold the closed curtain a moment so it is seen, then part it
        timers = [setTimeout(() => stage.classList.add('parted'), 500), setTimeout(() => ty.classList.add('open'), 1300)];
      } else if (!e.isIntersecting) { // replay only after it has fully left the screen
        timers.forEach(clearTimeout);
        timers = [];
        stage.classList.remove('parted');
        ty.classList.remove('open');
      }
    }, { threshold: [0, 0.45] }).observe(stage);
  }

  /* reveal on scroll: started once the envelope is gone */
  let revealing = false;
  function startReveals() {
    if (revealing) return;
    revealing = true;
    const seen = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: 0.08 });
    prepareText()(); // before observing, as it takes some elements over from .reveal
    $$('.reveal').forEach(el => seen.observe(el));
    thankYouCurtain();
  }

  /* rest off-screen sections: their looping animations pause until they come near */
  const rest = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('away', !e.isIntersecting)), { rootMargin: '200px 0px' });
  $$('.page > section').forEach(s => rest.observe(s));

  /* floating petals on the cover */
  (function petals() {
    const canvas = $('.cover canvas'), ctx = canvas.getContext('2d');
    if (reducedMotion) return;
    let list = [], frameId = 0, onScreen = false;
    new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight;
      list = Array.from({ length: 22 }, () => ({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height, size: Math.random() * 3 + 1.5,
        vx: Math.random() * 0.6 + 0.2, vy: Math.random() * 0.4 + 0.15, angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.03, alpha: Math.random() * 0.45 + 0.25
      }));
    }).observe(canvas);
    function draw() {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      list.forEach(p => {
        p.x += p.vx + Math.sin(p.angle) * 0.3; p.y += p.vy; p.angle += p.spin;
        if (p.x > w + 10) p.x = -10;
        if (p.y > h + 10) { p.y = h * 0.45; p.x = Math.random() * w; }
        ctx.fillStyle = 'rgba(224,200,180,' + p.alpha + ')';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * 1.4, p.size * 0.8, p.angle, 0, Math.PI * 2); ctx.fill();
      });
      frameId = onScreen ? requestAnimationFrame(draw) : 0;
    }
    new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      if (onScreen && !frameId) frameId = requestAnimationFrame(draw);
    }).observe(canvas);
  })();

  /* countdown */
  const target = Date.parse('2026-12-26T07:00:00+07:00');
  function tick() {
    const left = Math.max(0, target - Date.now()), s = Math.floor(left / 1000);
    const parts = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    Object.keys(parts).forEach(k => { $('[data-cd="' + k + '"]').textContent = parts[k]; });
    if (!left) $('#cd-note').textContent = 'Alhamdulillah, hari bahagia telah tiba.';
  }
  tick(); setInterval(tick, 1000);

  /* story progress */
  const timeline = $('.timeline'), progress = $('.progress');
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking || !timeline) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const r = timeline.getBoundingClientRect();
      progress.style.transform = 'scaleY(' + Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height)) + ')';
    });
  }, { passive: true });

  /* copy buttons */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const t = node('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy');
      t.remove();
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }
  $$('[data-copy]').forEach(b => {
    const label = b.textContent;
    b.addEventListener('click', () => {
      copyText(b.dataset.copy).then(() => { b.textContent = b.dataset.done; }, () => { b.textContent = 'Gagal menyalin'; });
      setTimeout(() => { b.textContent = label; }, 1800);
    });
  });

  /* RSVP, wishes, love */
  let db = null, attend = 'hadir', filter = 'all', search = '', page = 1, sending = false;
  let wishes = (store('shofa_ari_wishes') || []).filter(w => w && w.status !== 'Love');
  let love = Number(store('shofa_ari_love')) || 88;
  const note = $('#form-note'), output = $('.stepper output') || {};
  const doaMode = document.body.dataset.mode === 'doa'; // doa restu page: no attendance
  $$('[data-doa]').forEach(b => b.addEventListener('click', () => { $('#message').value = b.dataset.doa; note.textContent = ''; }));
  const saveWishes = () => { store('shofa_ari_wishes', wishes.slice(0, 50)); render(); };
  const showLove = () => { $('.love span').textContent = love; store('shofa_ari_love', love); };

  function render() {
    const found = wishes.filter(w => {
      const status = String(w.status || '').toLowerCase();
      if (filter === 'hadir' && (!status.includes('hadir') || status.includes('tidak'))) return false;
      if (filter === 'tidak' && !status.includes('tidak')) return false;
      return !search || (w.name + ' ' + w.msg).toLowerCase().includes(search);
    });
    const per = 5, pages = Math.max(1, Math.ceil(found.length / per));
    page = Math.min(Math.max(1, page), pages);
    const start = (page - 1) * per, list = $('#wish-list');
    list.textContent = '';
    found.slice(start, start + per).forEach(w => {
      const name = String(w.name || 'Tamu').trim() || 'Tamu', msg = String(w.msg || '');
      const li = node('li'), body = node('div');
      li.appendChild(node('span', 'avatar', name.split(/\s+/).slice(0, 2).map(p => p.charAt(0).toUpperCase()).join('')));
      const button = node('button', '', 'Kartu Ucapan');
      button.type = 'button';
      button.addEventListener('click', () => openCard(name, msg));
      body.append(node('strong', '', name), node('em', '', String(w.status || 'Hadir')), node('p', '', msg), button);
      li.appendChild(body);
      list.appendChild(li);
    });
    $('#wish-count').textContent = found.length ? 'Menampilkan ' + (start + 1) + '–' + Math.min(start + per, found.length) + ' dari ' + found.length + ' ucapan' : 'Belum ada ucapan';
    const pager = $('.pager');
    pager.hidden = pages <= 1;
    $('span', pager).textContent = 'Hal. ' + page + ' / ' + pages;
    $('[data-page="-1"]', pager).disabled = page <= 1;
    $('[data-page="1"]', pager).disabled = page >= pages;
  }
  function chips(id, set) {
    const buttons = $$(id + ' button');
    buttons.forEach(b => b.addEventListener('click', () => {
      buttons.forEach(o => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', o === b); });
      set(b.dataset.v);
    }));
  }
  chips('#attend', v => { attend = v; $('.guests').hidden = v !== 'hadir'; });
  chips('#filter', v => { filter = v; page = 1; render(); });
  $('#search').addEventListener('input', e => { search = e.target.value.toLowerCase().trim(); page = 1; render(); });
  $$('.pager button').forEach(b => b.addEventListener('click', () => { page += Number(b.dataset.page); render(); }));
  output.textContent = guestCount;
  $$('.stepper button').forEach(b => b.addEventListener('click', () => {
    guestCount = Math.min(10, Math.max(1, guestCount + Number(b.dataset.step)));
    output.textContent = guestCount;
  }));
  function say(text, error) { note.textContent = text; note.classList.toggle('error', !!error); }

  $('#rsvp-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    const name = $('#name').value.trim(), msg = $('#message').value.trim();
    if (!name || !msg) return say('Mohon isi nama dan ' + (doaMode ? 'doa' : 'ucapan') + ' terlebih dahulu.', true);
    const record = doaMode ? { name: name, msg: msg, status: 'Doa Restu', count: 0 }
      : { name: name, msg: msg, status: attend === 'hadir' ? 'Hadir · ' + guestCount + ' tamu' : 'Tidak hadir', count: attend === 'hadir' ? guestCount : 0 };
    sending = true; say('Mengirim...');
    let error = db ? null : new Error('Supabase tidak tersambung');
    if (db) {
      try { error = (await db.from('wishes').insert([record])).error; } catch (e) { error = e; }
    }
    sending = false;
    if (error) { console.error('Gagal simpan ucapan:', error); return say('Ucapan belum terkirim. Periksa koneksi lalu coba lagi.', true); }
    // the realtime subscription may already have delivered it
    if (!wishes.some(w => w.name === name && w.msg === msg)) wishes.unshift(Object.assign({ id: 'temp_' + Date.now() }, record));
    $('#name').value = ''; $('#message').value = ''; page = 1; saveWishes();
    say(doaMode ? 'Jazakumullahu khairan, doa restu Anda sudah terkirim.' : 'Terima kasih, ucapanmu sudah terkirim.');
  });

  // counted by the database, so a tap is never added twice
  function refreshLove() {
    if (!db) return;
    db.from('wishes').select('id', { count: 'exact', head: true }).eq('status', 'Love').then(r => {
      if (!r.error && typeof r.count === 'number') { love = 88 + r.count; showLove(); }
    });
  }

  function connect() {
    const cfg = window.SUPABASE_CONFIG || {};
    const url = (cfg.url || '').trim().replace(/\/rest\/v1\/?$/, '');
    if (!url || !cfg.anonKey || !window.supabase) return;
    db = window.supabase.createClient(url, cfg.anonKey.trim());
    db.from('wishes').select('*').neq('status', 'Love').order('created_at', { ascending: false }).limit(100).then(r => {
      if (!r.error && Array.isArray(r.data)) { wishes = r.data; saveWishes(); }
    });
    refreshLove();
    db.channel('public:wishes').on('postgres_changes', { event: '*', schema: 'public', table: 'wishes' }, p => {
      if (p.eventType === 'DELETE' && p.old) { wishes = wishes.filter(w => w.id !== p.old.id); refreshLove(); }
      else if (p.eventType === 'INSERT' && p.new) {
        const item = p.new;
        if (item.status === 'Love') { refreshLove(); return; }
        if (wishes.some(w => w.id === item.id)) return;
        const i = wishes.findIndex(w => String(w.id).startsWith('temp_') && w.name === item.name && w.msg === item.msg);
        if (i >= 0) wishes[i] = item; else wishes.unshift(item);
      } else return;
      saveWishes();
    }).subscribe();
  }

  $('.love').addEventListener('click', () => {
    love += 1; showLove();
    if (db) db.from('wishes').insert([{ name: to || 'Tamu Undangan', msg: '❤️ Kirim Doa Cinta', status: 'Love', count: 1 }])
      .then(r => { if (r.error) console.error('Gagal simpan love:', r.error); refreshLove(); });
    for (let i = 0; i < 12; i++) setTimeout(() => {
      const img = node('img', 'particle');
      img.src = 'assets/' + (i % 3 ? 'plum-blossom-real.webp' : 'plum-petal-real.webp');
      img.alt = ''; img.width = 18 + Math.random() * 14;
      img.style.setProperty('--x', (Math.random() * -70 + 10) + 'px');
      img.style.setProperty('--r', (Math.random() * 140 - 70) + 'deg');
      img.style.animation = 'rise ' + (1.8 + Math.random() * 0.7) + 's cubic-bezier(.18,.85,.32,1) forwards';
      document.body.appendChild(img);
      setTimeout(() => img.remove(), 2600);
    }, i * 45);
  });

  /* greeting card */
  const dialog = $('#card-dialog'), card = $('#card-canvas');
  let current = { name: '', msg: '' };
  async function openCard(name, msg) {
    current = { name: name, msg: msg };
    try { await document.fonts.load('48px "Alex Brush"'); } catch (e) {}
    drawCard();
    dialog.showModal();
  }
  function drawCard() {
    const ctx = card.getContext('2d'), w = card.width, h = card.height;
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#fffaf3'); bg.addColorStop(1, '#f0dfe8');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(140,91,115,.4)'; ctx.lineWidth = 3; ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = 'rgba(201,166,107,.8)'; ctx.lineWidth = 1; ctx.strokeRect(32, 32, w - 64, h - 64);
    const text = (value, y, font, color) => { ctx.font = font; ctx.fillStyle = color; ctx.fillText(value, w / 2, y); };
    ctx.textAlign = 'center';
    text('WEDDING WISHES', 80, 'bold 15px "DM Sans", sans-serif', '#8c5673');
    text('Shofa & Ari', 142, '56px "Alex Brush", cursive', '#5a3547');
    text('SABTU, 26 DESEMBER 2026', 178, '500 13px "DM Sans", sans-serif', '#9c6f84');
    text(current.name, 270, 'bold 19px "DM Sans", sans-serif', '#5a3547');
    text('mendoakan:', 298, '13px "DM Sans", sans-serif', '#9c6f84');
    ctx.font = 'italic 17px "DM Sans", sans-serif'; ctx.fillStyle = '#374151';
    let line = '', y = 345;
    for (const word of current.msg.split(/\s+/)) {
      if (line && ctx.measureText(line + ' ' + word).width > w - 140) {
        if (y >= 580) { line += ' ...'; break; }
        ctx.fillText(line, w / 2, y); y += 27; line = word;
      } else line = line ? line + ' ' + word : word;
    }
    ctx.fillText(line, w / 2, y, w - 100);
    text('undangan.astacode.id', 680, '500 13px "DM Sans", sans-serif', '#94849c');
  }
  $('#card-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  $('#card-download').addEventListener('click', () => {
    const link = node('a');
    link.download = 'Kartu_Ucapan_' + current.name.replace(/[^a-zA-Z0-9]/g, '_') + '_Shofa_Ari.png';
    link.href = card.toDataURL('image/png');
    link.click();
  });
  $('#card-share').addEventListener('click', () => {
    const message = 'Halo Shofa & Ari! Saya mengirimkan kartu ucapan & doa pernikahan: "' + current.msg + '" - Dari ' + current.name;
    window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener');
  });

  render(); showLove(); connect();
  if (query.get('open') === '1' || query.get('open') === 'true') { finishOpen(); if (loader) loader.remove(); }
})();
