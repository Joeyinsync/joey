/* Sync Games, the store: featured carousel, boxes you can turn, workshop panels,
   achievements and the picture that comes out of the noise. No storage, no network. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = matchMedia('(min-width: 1001px)');
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  function near(el, cb, m) { new IntersectionObserver(function (en) { cb(en[en.length - 1].isIntersecting); }, { rootMargin: m || '0px' }).observe(el); }

  /* ── thumbnails show their picture in the big frame ── */
  $$('.cap').forEach(function (cap) {
    var main = $('.cap-m', cap), row = $('.th', cap), btns = $$('.th button', cap), imgs = {};
    if (!row) return;
    function show(b) {
      btns.forEach(function (x) { x.classList.toggle('on', x === b); });
      $$('img.sh', main).forEach(function (i) { i.classList.remove('on'); });
      if (!b) return;
      var u = b.getAttribute('data-src'), im = imgs[u];
      if (!im) {
        im = imgs[u] = new Image(); im.alt = ''; im.className = 'sh'; im.decoding = 'async';
        im.onload = function () { if (b.classList.contains('on')) im.classList.add('on'); };
        main.appendChild(im); im.src = u;
      } else if (im.complete) im.classList.add('on');
    }
    btns.forEach(function (b) {
      b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(b); });
      b.addEventListener('focus', function () { if (b.matches(':focus-visible')) show(b); });
      b.addEventListener('click', function () { show(b); });
    });
    row.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') show(null); });
  });

  /* ── featured: a turntable on computers, a swipe on phones ── */
  $$('[data-fe]').forEach(function (fe) {
    var track = $('.fe-t', fe), sl = $$('.fe-s', fe), dots = $$('.fe-d button', fe), n = sl.length, at = 0;
    var hold = $('[data-hold]', fe), run = !calm, over = false, seen = true, t = 0, last = 0, DUR = 8000;

    function paint(d) {
      sl.forEach(function (s, i) {
        var o = ((i - at) % n + n) % n; if (o > n / 2) o -= n;
        var on = o === 0; s.classList.toggle('on', on);
        if (on) s.removeAttribute('data-wall-off'); else s.setAttribute('data-wall-off', '');
        /* only the slide in front plays, and only that one is downloaded */
        var v = $('video', s); if (v && !d && v.hasAttribute('data-hold') === on) { v.toggleAttribute('data-hold', !on); if (!on) v.pause(); else if (seen && !calm) { v.preload = 'auto'; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
        if (wide.matches) {
          s.inert = !on; var p = o + (d || 0), a = Math.abs(p), g = p < 0 ? -1 : 1;
          var k = Math.min(1, a), x = g * (k * 66 + Math.max(0, a - 1) * 26), z = -(k * 420 + Math.max(0, a - 1) * 320), r = -g * k * 38;
          s.style.transform = a < .001 ? 'none' : 'translate3d(' + x.toFixed(2) + '%,0,' + z.toFixed(0) + 'px) rotateY(' + r.toFixed(1) + 'deg)';
          s.style.opacity = a > 1.6 ? 0 : 1; s.style.zIndex = 10 - Math.round(a * 2);
        } else { s.inert = false; s.style.cssText = ''; }
      });
      dots.forEach(function (b, i) { if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }
    function go(i, mine) {
      at = (i % n + n) % n; t = 0; if (mine) stop(); paint();
      if (!wide.matches) track.scrollTo({ left: sl[at].offsetLeft - (track.clientWidth - sl[at].offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    }
    function stop() { run = false; if (hold) { hold.classList.add('is-off'); hold.setAttribute('aria-label', 'Play the slides'); } dots.forEach(function (b) { b.style.setProperty('--t', 1); }); }
    $('[data-prev]', fe).addEventListener('click', function () { go(at - 1, true); });
    $('[data-next]', fe).addEventListener('click', function () { go(at + 1, true); });
    dots.forEach(function (b, i) { b.addEventListener('click', function () { go(i, true); }); });
    if (hold) hold.addEventListener('click', function () { if (run) stop(); else { run = true; t = 0; over = false; hold.classList.remove('is-off'); hold.setAttribute('aria-label', 'Pause the slides'); } });
    if (calm && hold) hold.hidden = true;
    fe.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1, true); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1, true); } });
    track.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over = true; });
    track.addEventListener('pointerleave', function () { over = false; });
    fe.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) over = true; });
    fe.addEventListener('focusout', function () { over = false; });

    /* drag the turntable */
    var x0 = null, dx = 0, moved = false;
    track.addEventListener('pointerdown', function (e) { if (!wide.matches || e.button) return; x0 = e.clientX; dx = 0; moved = false; track.classList.remove('is-dragged'); });
    addEventListener('pointermove', function (e) {
      if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 8) { moved = true; track.classList.add('is-dragged'); }
      if (moved) { sl.forEach(function (s) { s.style.transitionDuration = '0s'; }); paint(clamp(dx / 620, -1, 1)); }
    });
    addEventListener('pointerup', function (e) {
      if (x0 === null) return; x0 = null; sl.forEach(function (s) { s.style.transitionDuration = ''; });
      if (moved) go(at + (dx < -70 ? 1 : dx > 70 ? -1 : 0), true);
      else if (wide.matches && track.contains(e.target) && !sl[at].contains(e.target)) { var r = sl[at].getBoundingClientRect(); if (e.clientX < r.left) go(at - 1, true); else if (e.clientX > r.right) go(at + 1, true); }
    });
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    fe.addEventListener('click', function (e) { if (!wide.matches || e.target.closest('.fe-s,.fe-c')) return; var r = sl[at].getBoundingClientRect(); if (e.clientY > r.bottom) return; if (e.clientX < r.left) go(at - 1, true); else if (e.clientX > r.right) go(at + 1, true); });

    var st = 0; track.addEventListener('scroll', function () {
      if (wide.matches) return; clearTimeout(st); st = setTimeout(function () {
        var mid = track.scrollLeft + track.clientWidth / 2, b = 0, bd = 1e9;
        sl.forEach(function (s, i) { var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < bd) { bd = d; b = i; } });
        if (b !== at) { at = b; stop(); paint(); }
      }, 90);
    }, { passive: true });
    if (wide.addEventListener) wide.addEventListener('change', function () { paint(); });
    paint();
    near(fe, function (v) { seen = v; if (v && !calm) { last = 0; requestAnimationFrame(tick); } });
    function tick(now) {
      if (!seen) return; var dt = last ? Math.min(100, now - last) : 0; last = now;
      if (run && !over && x0 === null && wide.matches && !document.hidden) { t += dt; dots[at].style.setProperty('--t', Math.min(1, t / DUR).toFixed(3)); if (t >= DUR) go(at + 1); }
      requestAnimationFrame(tick);
    }
  });

  /* ── the store search: five games, honestly ── */
  $$('[data-find]').forEach(function (box) {
    var inp = $('input', box), ul = $('ul', box), cur = -1, hits = [];
    var ALL = [
      ['The Internet Graveyard', 'Coming soon', '/assets/games/ig/key.webp', '/games/internet-graveyard/', '', 'exploration pixel art internet history relaxing candle lantern cat dead websites free browser phone'],
      ['Nobody Reads #rules', 'Coming soon', '/assets/games/nrr/key.webp', '/games/nobody-reads-rules/', '', 'management choices comedy paper art cats discord server launch rules free browser phone'],
      ['Nobody Is Typing', 'In development', '/assets/games/soon/nobody-is-typing.webp', '#workshop', 'nit', 'night chat line lamps strangers machine human'],
      ['The Big Mute', 'In development', '/assets/games/soon/the-big-mute.webp', '#workshop', 'tbm', 'detective 1946 noir raffle letters lou carbon'],
      ['Humanarium', 'In development', '/assets/games/soon/humanarium.webp', '#workshop', 'hum', 'jar community keeper soup simulation']
    ];
    box.hidden = false;
    function close() { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); cur = -1; inp.removeAttribute('aria-activedescendant'); }
    function draw() {
      var q = inp.value.trim().toLowerCase(), w = q.split(/\s+/);
      hits = ALL.filter(function (g) { var s = (g[0] + ' ' + g[1] + ' ' + g[5]).toLowerCase(); return w.every(function (x) { return s.indexOf(x) > -1; }); });
      ul.textContent = '';
      hits.forEach(function (g, i) {
        var li = document.createElement('li'), a = document.createElement('a'), im = new Image(), d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small');
        li.setAttribute('role', 'option'); li.id = 'fo' + i; li.setAttribute('aria-selected', 'false');
        a.href = g[3]; a.tabIndex = -1; if (g[4]) a.setAttribute('data-panel', g[4]); else a.setAttribute('data-to', g[0]);
        im.src = g[2]; im.alt = ''; b.textContent = g[0]; s.textContent = g[1]; d.appendChild(b); d.appendChild(s); a.appendChild(im); a.appendChild(d); li.appendChild(a); ul.appendChild(li);
      });
      if (!hits.length) { var li = document.createElement('li'); li.className = 'no'; li.textContent = 'No game like that here. There are five so far.'; ul.appendChild(li); }
      cur = -1; ul.hidden = false; inp.setAttribute('aria-expanded', 'true');
    }
    function pick(i) {
      if (!hits.length) return; cur = (i + hits.length) % hits.length;
      $$('li', ul).forEach(function (l, k) { l.setAttribute('aria-selected', k === cur ? 'true' : 'false'); $('a', l).classList.toggle('on', k === cur); });
      inp.setAttribute('aria-activedescendant', 'fo' + cur);
    }
    inp.addEventListener('focus', draw); inp.addEventListener('input', draw);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (ul.hidden) draw(); pick(cur + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); pick(cur < 0 ? hits.length - 1 : cur - 1); }
      else if (e.key === 'Enter') { var a = $$('a', ul)[Math.max(0, cur)]; if (a) { e.preventDefault(); a.click(); inp.blur(); close(); } }
      else if (e.key === 'Escape') { if (!ul.hidden) { e.stopPropagation(); close(); } }
    });
    document.addEventListener('pointerdown', function (e) { if (!box.contains(e.target)) close(); });
    ul.addEventListener('click', function () { setTimeout(close, 0); });
    inp.addEventListener('blur', function () { setTimeout(function () { if (!box.contains(document.activeElement)) close(); }, 150); });
  });

  /* ── game boxes: drag, scroll or press to turn ── */
  var scrollers = [];
  $$('[data-box]').forEach(function (st) {
    var box = $('.box', st), flip = 0, drag = 0, sway = 0, tilt = 0, x0 = null, d0 = 0, vis = false, ry = -26, rx = 4, vel = 0, raf = 0, px = 0, py = 0;
    var flo = $$('.flo span', st).map(function (e) { return [e, parseFloat(e.getAttribute('data-z')) || 1]; });
    $('[data-turn]', st).addEventListener('click', function () { flip += 180; vel = 0; drag = Math.round(drag / 180) * 180; if (calm) put(); });
    st.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; x0 = e.clientX; d0 = drag; vel = 0; try { st.setPointerCapture(e.pointerId); } catch (x) {} });
    st.addEventListener('pointermove', function (e) {
      var r = st.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
      if (x0 === null) return; var nd = d0 + (e.clientX - x0) * .55; vel = nd - drag; drag = nd; if (calm) put();
    });
    function up() { x0 = null; }
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); st.addEventListener('pointerleave', function () { px = py = 0; });
    st.addEventListener('dragstart', function (e) { e.preventDefault(); });
    function put() {
      if (calm) { ry = -26 + flip + drag; }
      box.style.setProperty('--by', ry.toFixed(2) + 'deg'); box.style.setProperty('--bx', rx.toFixed(2) + 'deg');
      var a = ((ry % 360) + 540) % 360 - 180; box.style.setProperty('--sh', (a * 2.2).toFixed(1) + '%');
    }
    function tick(now) {
      raf = 0; if (!vis) return;
      var r = st.getBoundingClientRect(), s = clamp((innerHeight * .5 - (r.top + r.height / 2)) / innerHeight, -1, 1);
      if (x0 === null) { drag += vel; vel *= .94; }
      sway = -20 + s * 70 + Math.sin(now / 1700) * 5 + px * 14; tilt = 3 - s * 8 - py * 10;
      ry += (sway + flip + drag - ry) * .09; rx += (tilt - rx) * .09; put();
      flo.forEach(function (f, i) { f[0].style.setProperty('--fx', (-px * 34 * f[1]).toFixed(1)); f[0].style.setProperty('--fy', (-s * 90 * f[1] + Math.sin(now / 1100 + i * 2) * 7).toFixed(1)); });
      raf = requestAnimationFrame(tick);
    }
    put();
    if (!calm) near(st, function (v) { vis = v; if (v && !raf) raf = requestAnimationFrame(tick); }, '80px');
  });

  /* ── picture reels ride on the scroll ── */
  $$('[data-reel]').forEach(function (r) {
    var row = r.firstElementChild, rev = r.classList.contains('rev');
    $$('img', row).forEach(function (i) { row.appendChild(i.cloneNode()); });
    scrollers.push(function () {
      var b = r.getBoundingClientRect(); if (b.bottom < -50 || b.top > innerHeight + 50) return;
      var p = clamp((innerHeight - b.top) / (innerHeight + b.height), 0, 1), k = innerWidth * .5 + 260;
      r.style.setProperty('--rx', (-(rev ? 1 - p : p) * k - 60).toFixed(1) + 'px');
    });
  });

  /* ── the workshop: one door open at a time ── */
  $$('[data-panels]').forEach(function (w) {
    var ps = $$('.wp', w);
    function open(p) { ps.forEach(function (x) { var on = x === p; x.classList.toggle('on', on); $('h3 button', x).setAttribute('aria-expanded', on || !wide.matches ? 'true' : 'false'); }); if (p.id === 'p-nit') type(); }
    ps.forEach(function (p) { $('h3 button', p).addEventListener('click', function () { open(p); }); });
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-panel]'); if (!a || a.closest('.is-dragged')) return; var p = $('#p-' + a.getAttribute('data-panel')); if (!p) return;
      e.preventDefault(); e.stopPropagation(); open(p); var y = (wide.matches ? w : p).getBoundingClientRect().top + scrollY - (wide.matches ? (innerHeight - w.offsetHeight) / 2 : 80);
      if (window.__lenis && !calm) window.__lenis.scrollTo(y); else scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' });
    }, true);
    open(ps[0]);

    /* Nobody Is Typing types its own name, stops, and thinks about it */
    var btn = $('#p-nit h3 button'), full = btn ? btn.textContent : '', tm = 0;
    function type() {
      if (calm || !btn) return; clearTimeout(tm); btn.setAttribute('aria-label', full);
      var i = 0, back = false, once = false; btn.textContent = ''; var tx = document.createTextNode(''), ca = document.createElement('span'); ca.className = 'ca'; btn.appendChild(tx); btn.appendChild(ca);
      (function step() {
        tx.data = full.slice(0, i) || '\u200b';
        if (!back && i === full.length) return;
        if (!once && i === 9) { once = back = true; tm = setTimeout(step, 900); return; }
        if (back) { i--; if (i <= 7) back = false; tm = setTimeout(step, 70); return; }
        i++; tm = setTimeout(step, 60 + Math.random() * 130);
      })();
    }
    near(w, function (v) { if (v && $('#p-nit').classList.contains('on')) type(); }, '-25% 0px');

    /* sixteen lamps, and you hold the switch */
    var L = $('.lamps', w); if (!L) return;
    [[17.8, [23.4, 30.8, 38.3, 45.9, 53.8, 61.9, 70, 78.8]], [54.7, [25.3, 32.5, 39.2, 46.4, 53.8, 60.9, 68.6, 76.4]]].forEach(function (r, ri) {
      r[1].forEach(function (x, i) { var e = document.createElement('i'); e.style.left = x + '%'; e.style.top = r[0] + '%'; if (ri === 1 && i === 7) e.className = 'off'; e.addEventListener('click', function () { e.classList.toggle('off'); }); L.appendChild(e); });
    });
  });

  /* ── achievements pop one after another ── */
  $$('.ach').forEach(function (a) {
    $$('li', a).forEach(function (l, i) { l.style.setProperty('--i', i); });
    if (calm) return; a.classList.add('wait');
    new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { ob.disconnect(); a.classList.remove('wait'); } }, { threshold: .2 }).observe($('.ach-r', a));
  });

  /* ── made with AI: a real picture from one of the games, pulled out of noise by the scroll ── */
  $$('[data-mai]').forEach(function (sec) {
    var cv = $('canvas', sec), g = cv.getContext('2d'), cre = $('.cre', sec), pic = new Image(), lv = [], ready = false, vis = false, p = 0, want = 0, nz = document.createElement('canvas'), ng = nz.getContext('2d'), raf = 0, fr = 0;
    nz.width = 200; nz.height = 112;
    function noise() {
      var d = ng.createImageData(nz.width, nz.height), a = d.data;
      for (var i = 0; i < a.length; i += 4) { var v = Math.random(), h = Math.random(); a[i] = v * (h < .5 ? 190 : 60); a[i + 1] = v * (h < .5 ? 80 : 190); a[i + 2] = v * 255; a[i + 3] = 255; }
      ng.putImageData(d, 0, 0);
    }
    function size() { cv.width = Math.min(1600, cv.clientWidth); cv.height = Math.round(cv.width * cv.clientHeight / Math.max(1, cv.clientWidth)); }
    pic.onload = function () {
      [10, 20, 40, 80, 160, 320].forEach(function (w) { var c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16); c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); lv.push(c); });
      lv.push(pic); ready = true; if (calm) { p = 1; size(); draw(); } };
    function cover(im, a) {
      var W = cv.width, H = cv.height, r = 16 / 9, w = Math.max(W, H * r), h = w / r; g.globalAlpha = a; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    }
    function draw() {
      g.globalAlpha = 1; g.fillStyle = '#05050f'; g.fillRect(0, 0, cv.width, cv.height); if (!ready) return;
      var q = clamp(p * 1.25, 0, 1), f = q * (lv.length - 1), i = Math.floor(f), k = f - i;
      g.imageSmoothingEnabled = false; cover(lv[i], 1); if (k > 0 && lv[i + 1]) cover(lv[i + 1], k * k);
      var n = Math.pow(1 - q, 1.15); if (n > .01) { g.globalCompositeOperation = 'source-over'; cover(nz, n * .92); }
      g.globalAlpha = 1;
    }
    function tick() {
      raf = 0; if (!vis) return; var r = sec.getBoundingClientRect(); want = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
      p += (want - p) * .16; if (fr++ % 3 === 0 && p < .8) noise(); if (cre) cre.style.setProperty('--at', (clamp(p * 1.3 - .15, 0, 1) * 4).toFixed(3)); draw(); raf = requestAnimationFrame(tick);
    }
    pic.src = cv.getAttribute('data-pic'); size(); noise(); addEventListener('resize', function () { size(); if (calm) draw(); }, { passive: true });
    if (!calm) near(sec, function (v) { vis = v; if (v && !raf) raf = requestAnimationFrame(tick); }, '100px');
  });

  if (!calm && scrollers.length) {
    var ask = false, run = function () { ask = false; scrollers.forEach(function (f) { f(); }); };
    addEventListener('scroll', function () { if (!ask) { ask = true; requestAnimationFrame(run); } }, { passive: true }); addEventListener('resize', run, { passive: true }); run();
  }
})();
