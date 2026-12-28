/* Sync Games: capsule previews, the picture viewer, the lantern and the red button. No storage, no network. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── store: a thumbnail shows its picture in the big frame ── */
  $$('[data-cap]').forEach(function (cap) {
    var main = $('.sg-main', cap), btns = $$('.sg-th button', cap), imgs = {};
    function show(b) {
      btns.forEach(function (x) { x.classList.toggle('on', x === b); });
      $$('img', main).forEach(function (i) { i.classList.remove('on'); });
      if (!b) return;
      var u = b.getAttribute('data-src'), im = imgs[u];
      if (!im) {
        im = imgs[u] = new Image(); im.alt = ''; im.decoding = 'async';
        im.onload = function () { if (b.classList.contains('on')) im.classList.add('on'); };
        main.appendChild(im); im.src = u;
      } else if (im.complete) im.classList.add('on');
    }
    btns.forEach(function (b) {
      b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(b); });
      b.addEventListener('focus', function () { if (b.matches(':focus-visible')) show(b); });
      b.addEventListener('click', function () { show(b); });
    });
    $('.sg-th', cap).addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') show(null); });
  });

  /* ── game page: trailer and pictures in one frame ── */
  $$('[data-mv]').forEach(function (mv) {
    var stage = $('.mv-stage', mv), vid = $('video', stage), play = $('.mv-play', stage), big = $('[data-big]', stage);
    var items = $$('.mv-strip a', mv), strip = $('.mv-strip', mv), cur = 0;
    var bx = $('#bx'), bxi = bx && $('img', bx), bxp = bx && $('p', bx);

    function go(i, focus) {
      cur = (i + items.length) % items.length;
      var a = items[cur], isVid = a.classList.contains('is-vid');
      items.forEach(function (x, k) { if (k === cur) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
      if (!isVid) { if (vid) vid.pause(); big.src = a.href; big.alt = a.getAttribute('data-alt'); }
      big.hidden = isVid;
      if (vid) { vid.hidden = !isVid; play.hidden = !isVid || vid.currentTime > 0; }
      strip.scrollTo({ left: a.offsetLeft - strip.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
      if (focus) a.focus({ preventScroll: true });
    }
    items.forEach(function (a, i) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(i); }); });
    strip.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(cur + (e.key === 'ArrowRight' ? 1 : -1), true); }
    });
    /* a page without a trailer yet has pictures only */
    if (vid) {
    vid.controls = false; play.hidden = false;
    var start = function () { vid.controls = true; play.hidden = true; var p = vid.play(); if (p && p.catch) p.catch(function () { play.hidden = false; }); };
    play.addEventListener('click', start);
    vid.addEventListener('play', function () { vid.controls = true; play.hidden = true; });
    $$('[data-watch]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); go(0); stage.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); start(); });
    });
    }

    if (!bx || !bx.showModal) return;
    var pics = items.filter(function (a) { return !a.classList.contains('is-vid'); }), at = 0;
    function zoom(i) { at = (i + pics.length) % pics.length; bxi.src = pics[at].href; bxi.alt = pics[at].getAttribute('data-alt'); bxp.textContent = bxi.alt; }
    big.addEventListener('click', function () { zoom(pics.indexOf(items[cur])); bx.showModal(); });
    $('.x', bx).addEventListener('click', function () { bx.close(); });
    $('.p', bx).addEventListener('click', function () { zoom(at - 1); });
    $('.n', bx).addEventListener('click', function () { zoom(at + 1); });
    bx.addEventListener('click', function (e) { if (e.target === bx) bx.close(); });
    bx.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') zoom(at + 1); if (e.key === 'ArrowLeft') zoom(at - 1); });
    bx.addEventListener('close', function () { go(items.indexOf(pics[at])); });
  });

  /* ── The Internet Graveyard: the visitor carries the light ── */
  $$('[data-lantern]').forEach(function (el) {
    var x = .5, y = .5, tx = .5, ty = .5, held = 0, on = false, raf = 0;
    function put() { el.style.setProperty('--x', (x * 100).toFixed(2) + '%'); el.style.setProperty('--y', (y * 100).toFixed(2) + '%'); }
    function aim(e) { var r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; held = performance.now(); if (calm) { x = tx; y = ty; put(); } }
    el.addEventListener('pointermove', aim); el.addEventListener('pointerdown', aim);
    put();
    if (calm) return;
    function tick(t) {
      if (!on) { raf = 0; return; }
      if (t - held > 2600) { var a = t / 5200; tx = .5 + Math.sin(a) * .3; ty = .44 + Math.sin(a * 1.7) * .22; }
      x += (tx - x) * .07; y += (ty - y) * .07; put(); raf = requestAnimationFrame(tick);
    }
    new IntersectionObserver(function (en) { on = en[0].isIntersecting; if (on && !raf) raf = requestAnimationFrame(tick); }).observe(el);
  });

  /* ── Nobody Reads #rules: every @everyone pulls the two prints apart ── */
  $$('[data-sync]').forEach(function (el) {
    var house = $('.syn-h', el), word = $('.syn-e', el), num = $('[data-n]', el), note = $('.syn-n', el);
    var full = 92, s = full, shown = calm ? full : 46, hold = 0, last = 0, raf = 0, hits = 0, seen = false;
    function paint() { house.style.setProperty('--d', ((full - shown) * house.clientWidth / 5200).toFixed(2) + 'px'); num.textContent = Math.round(shown) + '%'; }
    function tick(t) {
      var dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (t > hold && s < full) s = Math.min(full, s + dt * 9);
      shown += (s - shown) * Math.min(1, dt * 7);
      if (Math.abs(s - shown) < .05 && s === full) { shown = full; paint(); raf = 0; return; }
      paint(); raf = requestAnimationFrame(tick);
    }
    function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    function press() {
      hits++; s = Math.max(22, s - 14); hold = performance.now() + 1500;
      word.classList.remove('hit'); void word.offsetWidth; word.classList.add('hit');
      note.textContent = 'You pinged 350 people at 22:00 to say nothing.' + (hits > 1 ? ' ' + hits + ' times.' : '');
      if (calm) { shown = s; paint(); s = full; setTimeout(function () { shown = full; paint(); }, 1800); } else run();
    }
    $$('[data-press]', el).forEach(function (b) { b.addEventListener('click', press); });
    paint();
    if (!calm) new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting && !seen) { seen = true; ob.disconnect(); setTimeout(run, 350); } }, { threshold: .35 }).observe(house);
  });
})();
