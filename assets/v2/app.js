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
    setTimeout(() => { reveal(); gate.classList.add('leaving'); }, 750);
    setTimeout(finishOpen, 2600);
    // fullscreen resizes the screen and would disturb the animation; the tap still counts for a few seconds
    setTimeout(enterFull, 2650);
  }
  $$('[data-open]').forEach(b => b.addEventListener('click', open));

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

  /* reveal on scroll: started once the envelope is gone */
  let revealing = false;
  function startReveals() {
    if (revealing) return;
    revealing = true;
    const seen = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: 0.08 });
    $$('.reveal').forEach(el => seen.observe(el));
    const ty = $('.ty');
    new IntersectionObserver(([e]) => {
      // replay only after it has fully left the screen
      if (e.intersectionRatio >= 0.35) ty.classList.add('open');
      else if (!e.isIntersecting) ty.classList.remove('open');
    }, { threshold: [0, 0.35] }).observe(ty);
  }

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
        ctx.fillStyle = 'rgba(238,208,212,' + p.alpha + ')';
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
    if (ticking) return;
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
  const note = $('#form-note'), output = $('.stepper output');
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
    if (!name || !msg) return say('Mohon isi nama dan ucapan terlebih dahulu.', true);
    const record = { name: name, msg: msg, status: attend === 'hadir' ? 'Hadir · ' + guestCount + ' tamu' : 'Tidak hadir', count: attend === 'hadir' ? guestCount : 0 };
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
    say('Terima kasih, ucapanmu sudah terkirim.');
  });

  function connect() {
    const cfg = window.SUPABASE_CONFIG || {};
    const url = (cfg.url || '').trim().replace(/\/rest\/v1\/?$/, '');
    if (!url || !cfg.anonKey || !window.supabase) return;
    db = window.supabase.createClient(url, cfg.anonKey.trim());
    db.from('wishes').select('*').neq('status', 'Love').order('created_at', { ascending: false }).limit(100).then(r => {
      if (!r.error && Array.isArray(r.data)) { wishes = r.data; saveWishes(); }
    });
    db.from('wishes').select('id', { count: 'exact', head: true }).eq('status', 'Love').then(r => {
      if (!r.error && typeof r.count === 'number') { love = 88 + r.count; showLove(); }
    });
    db.channel('public:wishes').on('postgres_changes', { event: '*', schema: 'public', table: 'wishes' }, p => {
      if (p.eventType === 'DELETE' && p.old) wishes = wishes.filter(w => w.id !== p.old.id);
      else if (p.eventType === 'INSERT' && p.new) {
        const item = p.new;
        if (item.status === 'Love') { love += 1; showLove(); return; }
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
      .then(r => { if (r.error) console.error('Gagal simpan love:', r.error); });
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
    try { await document.fonts.load('48px "Pinyon Script"'); await document.fonts.load('48px "Great Vibes"', '&'); } catch (e) {}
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
    text('Shofa & Ari', 142, '52px "Great Vibes", "Pinyon Script", cursive', '#5a3547');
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
