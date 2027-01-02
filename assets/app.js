/* ═══════════════════════════════════════════════════════════════
   JOEY — SYSTEM / interface layer
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse  = matchMedia('(pointer: coarse)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var hasGSAP = typeof window.gsap !== 'undefined';
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ─────────────────────────────────────────────
     SMOOTH SCROLL
     ───────────────────────────────────────────── */
  var lenis = null;
  if (!reduced && !coarse && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.95, touchMultiplier: 1.6 });
    if (hasGSAP) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function loop(t) { lenis.raf(t); requestAnimationFrame(loop); })(0);
    }
  }
  window.__lenis = lenis;
  /* a target may sit inside a closed "Read more" row: open it first */
  var openRowsFor = function () {};
  function scrollToEl(el) {
    openRowsFor(el);
    if (lenis) lenis.scrollTo(el, { offset: -70 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  /* Re-apply cross-page anchors after the smooth scroller initialises. */
  function restoreHashTarget() {
    if (!location.hash) return;
    var id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { id = location.hash.slice(1); }
    if (!id) return;
    var target = document.getElementById(id);
    if (target) scrollToEl(target);
  }
  if (location.hash) {
    requestAnimationFrame(function () { requestAnimationFrame(restoreHashTarget); });
    addEventListener('load', restoreHashTarget, { once: true });
  } else {
    /* a fresh visit (not Back/Forward or a reload) always opens at the top,
       even inside frames or browsers that carry the previous scroll over */
    var navEntry = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    if (navEntry.type === 'navigate') {
      scrollTo(0, 0);
      if (lenis) lenis.scrollTo(0, { immediate: true });
    }
  }

  /* ─────────────────────────────────────────────
     ARRIVAL  →  hand-off into the field reveal
     ───────────────────────────────────────────── */
  (function arrive() {
    /* content is on screen at first paint, the field fades up behind it */
    document.body.classList.add('ready');
    if (hasGSAP && !reduced && $('.hero-main')) {
      gsap.from('.hero-main > *, .hero-side > *', {
        duration: 1.1, y: 22, opacity: 0, stagger: 0.06, ease: 'expo.out', delay: 0.05, clearProps: 'all'
      });
    }
  })();

  /* ─────────────────────────────────────────────
     NAV · MENU · PROGRESS · CHAPTER
     ───────────────────────────────────────────── */
  (function chrome() {
    var nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
    var prog = $('#prog');

    if (burger && menu) {
      menu.setAttribute('aria-hidden', 'true');
      function setMenu(open) {
        document.body.classList.toggle('menu-open', open);
        document.body.classList.toggle('lock', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
        menu.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (lenis) open ? lenis.stop() : lenis.start();
      }
      burger.addEventListener('click', function () {
        setMenu(!document.body.classList.contains('menu-open'));
      });
      $$('a', menu).forEach(function (a) {
        a.addEventListener('click', function () {
          setMenu(false);
        });
      });
      addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
          setMenu(false);
          burger.focus();
        }
      });
    }

    var secs = $$('[data-chapter]');
    var ticking = false;
    function update() {
      var sy = window.scrollY || document.documentElement.scrollTop;
      var max = document.documentElement.scrollHeight - innerHeight;
      var p = max > 0 ? sy / max : 0;
      if (prog) prog.style.width = (p * 100) + '%';
      if (nav) nav.classList.toggle('solid', sy > 40);   // words must never slide under a see-through bar

      ticking = false;
    }
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();

    // in-page anchors go through the smooth scroller
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (id.length < 2) return;
        var t = document.querySelector(id);
        if (!t) return;
        e.preventDefault();
        scrollToEl(t);
      });
    });
  })();

  /* ─────────────────────────────────────────────
     REVEALS + HERO SCROLL TRANSFORM
     ───────────────────────────────────────────── */
  (function motion() {
    /* anything inside a "Read more" row is revealed when the row opens */
    var items = $$('[data-rv]').filter(function (e) { return !e.closest('details.more'); }), masks = $$('.ln-mask');
    if (reduced || !hasGSAP) {
      items.concat(masks).forEach(function (e) { e.classList.add('in'); });
      return;
    }
    items.forEach(function (el) {
      ScrollTrigger.create({
        trigger: el, start: innerWidth < 900 ? 'top 98%' : 'top 88%', once: true,
        onEnter: function () {
          var d = parseFloat(el.getAttribute('data-rv-d') || 0) * 0.09;
          gsap.delayedCall(d, function () { el.classList.add('in'); });
        }
      });
    });
    masks.forEach(function (el) {
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
        onEnter: function () { el.classList.add('in'); } });
    });

    /* hero: content eases back as you scroll past it */
    var hero = $('.hero'), heroIn = $('.hero-in');
    if (hero && heroIn && innerWidth > 900) {
      gsap.to(heroIn, {
        opacity: 0.25, y: -40, ease: 'none',
        scrollTrigger: { trigger: hero, start: '30% top', end: 'bottom top', scrub: 0.6 }
      });
    }

    /* counters */
    $$('[data-count]').forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-count'));
      var dec = (el.getAttribute('data-dec') | 0);
      var suffix = el.getAttribute('data-suffix') || '';
      var o = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: function () {
          var box = el.closest('.num-t') || el;   // hold the final width so the text beside it never rewraps
          box.style.minWidth = Math.ceil(box.getBoundingClientRect().width) + 'px';
          el.textContent = '0';   // real value ships in the HTML for no-JS
          gsap.to(o, {
            v: to, duration: 1.9, ease: 'power3.out',
            onComplete: function () { box.style.minWidth = ''; },
            onUpdate: function () {
              el.textContent = (dec ? o.v.toFixed(dec) : Math.round(o.v).toLocaleString('en-US')) + suffix;
            }
          });
        }
      });
    });

    /* portal parallax */
    $$('.portal-bg img').forEach(function (img) {
      gsap.to(img, {
        yPercent: 9, ease: 'none',
        scrollTrigger: { trigger: img.closest('.portal'), start: 'top bottom', end: 'bottom top', scrub: 0.8 }
      });
    });
  })();

  /* ─────────────────────────────────────────────
     v7 · LIGHT, TILT, WORDS, DECK, MESSAGE
     ───────────────────────────────────────────── */
  (function light() {
    if (coarse) return;
    var hot = null;
    addEventListener('pointermove', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.fx,.more') : null;
      if (hot && hot !== t) { hot.style.removeProperty('--mx'); hot.style.removeProperty('--my'); }
      hot = t; if (!t) return;
      var r = t.getBoundingClientRect();
      t.style.setProperty('--mx', (e.clientX - r.left) + 'px'); t.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
    if (reduced) return;
    $$('[data-tilt]').forEach(function (el) {
      var k = parseFloat(el.getAttribute('data-tilt')) || 5;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * k * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * k * 2).toFixed(2) + 'deg');
      }, { passive: true });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    });
  })();

  /* one loop for everything the scrollbar plays: fn(progress, element) */
  var plays = [];
  function play(el, fn, how) { plays.push({ el: el, fn: fn, how: how, last: -9 }); }
  function runPlays() {
    var vh = innerHeight;
    plays.forEach(function (o) {
      var r = o.el.getBoundingClientRect(); if (r.bottom < -vh * .5 || r.top > vh * 1.5) { if (o.last !== -9 && !o.off) { o.off = 1; if (o.out) o.out(); } return; }
      o.off = 0; var p = o.how === 'pass' ? clamp((vh * .86 - r.top) / (r.height + vh * .34), 0, 1) : clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      if (Math.abs(p - o.last) > .0004) { o.last = p; o.fn(p, o.el); }
    });
  }
  window.__play = play;
  addEventListener('scroll', function () { requestAnimationFrame(runPlays); }, { passive: true });
  addEventListener('resize', function () { plays.forEach(function (o) { o.last = -9; }); runPlays(); }, { passive: true });
  addEventListener('load', runPlays);

  (function lit() {
    if (reduced) return;
    $$('[data-lit]').forEach(function (el) {
      var words = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, list = [];
      while ((n = walk.nextNode())) list.push(n);
      list.forEach(function (t) {
        var f = document.createDocumentFragment();
        t.nodeValue.split(/(\s+)/).forEach(function (w) {
          if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span'); s.className = 'w'; s.textContent = w; words.push(s); f.appendChild(s);
        });
        t.parentNode.replaceChild(f, t);
      });
      play(el, function (p) { var k = p * 1.35 * words.length; words.forEach(function (w, i) { w.classList.toggle('on', i < k); }); }, 'pass');
    });
  })();

  /* four cases, one deck: the next card lands on the last one */
  (function deck() {
    var d = $('[data-deck]'); if (!d) return;
    var cards = $$('.dk', d), tabs = $$('.dk-tab', d), n = cards.length, cur = -1, wide = matchMedia('(min-width:901px) and (min-height:560px)');
    function set(i) {
      if (i === cur) return; cur = i;
      cards.forEach(function (c, k) { c.classList.toggle('on', k === i); });
      tabs.forEach(function (c, k) { c.classList.toggle('on', k === i); });
    }
    if (reduced) { d.classList.add('flat'); return; }
    play(d, function (p) {
      if (!wide.matches) { var m = innerHeight * .5, best = 0; cards.forEach(function (c, i) { c.style.transform = ''; if (c.getBoundingClientRect().top < m) best = i; }); set(best); return; }
      var x = p * (n - .55) - .0;
      cards.forEach(function (c, i) {
        var q = x - i, t;
        if (q < 0) { var k = Math.min(1, -q); k = k * k * (3 - 2 * k); t = 'translate3d(0,' + (k * 108) + '%,' + (k * 120) + 'px) rotateX(' + (-k * 34) + 'deg) rotateZ(' + (k * (i % 2 ? 5 : -5)) + 'deg)'; }
        else { var b = Math.max(0, q - .35); t = 'translate3d(0,' + (-b * 3) + '%,' + (-b * 130) + 'px)'; }
        c.style.transform = t; c.style.setProperty('--sh', clamp((q - .5) * .55, 0, .82)); c.style.visibility = q < -1.02 ? 'hidden' : 'visible';
        c.style.setProperty('--px', clamp(q, -1, 1).toFixed(3));
      });
      set(clamp(Math.floor(x + .42), 0, n - 1));
    });
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { var r = d.getBoundingClientRect(), y = r.top + scrollY + (r.height - innerHeight) * ((i + .2) / (n - .55)); if (lenis) lenis.scrollTo(y); else scrollTo({ top: y, behavior: 'smooth' }); }); });
  })();

  /* the light behind the page takes the colour of whoever is being talked about */
  (function tint() {
    var list = $$('[data-tint]'), deck = $('[data-deck]'), now = '';
    if (!list.length && !deck) return;
    function look() {
      if (!window.__world) return;
      var mid = innerHeight * .5, c = '';
      list.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) c = e.getAttribute('data-tint'); });
      if (deck) { var r = deck.getBoundingClientRect(), on = $('.dk.on', deck); if (on && r.top < mid && r.bottom > mid) c = on.getAttribute('data-rgb'); }
      if (c === now) return; now = c;
      window.__world.tint(c ? c.split(',').map(function (v) { return v / 255; }) : null, c ? .92 : 0);
    }
    addEventListener('scroll', function () { requestAnimationFrame(look); }, { passive: true }); addEventListener('load', look);
  })();

  /* the contact message writes itself from three answers */
  (function message() {
    var box = $('[data-msg]'); if (!box) return;
    var out = $('[data-msg-out]', box), mail = $('[data-msg-mail]', box), copy = $('[data-msg-copy]', box), more = $('[data-own-more]', box), pick = {}, own = {};
    function text() { return 'Hi Joey, ' + ['who', 'state', 'when'].map(function (k) { return own[k] || pick[k]; }).filter(Boolean).join(' ') + (more && more.value.trim() ? '\n\n' + more.value.trim() : ''); }
    function draw(still) {
      var t = text(); out.textContent = t; if (still !== true && !reduced && out.animate) out.animate([{ opacity: .3, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
      mail.href = 'mailto:joey@joeyinsync.com?subject=' + encodeURIComponent('Our community') + '&body=' + encodeURIComponent(t + '\n\n');
    }
    $$('[data-say]', box).forEach(function (b) {
      var g = b.closest('[data-q]').getAttribute('data-q'); if (b.getAttribute('aria-pressed') === 'true') pick[g] = b.getAttribute('data-say');
      b.addEventListener('click', function () { $$('[data-say]', b.closest('[data-q]')).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); }); pick[g] = b.getAttribute('data-say'); var f = $('[data-own]', b.closest('[data-q]')); if (f) { f.value = ''; own[g] = ''; } draw(); });
    });
    /* or say it in your own words: typing replaces the ready-made answer, clearing it brings it back */
    $$('[data-own]', box).forEach(function (f) {
      var q = f.closest('[data-q]'), g = q.getAttribute('data-q');
      f.addEventListener('input', function () {
        var v = f.value.trim().replace(/[.\s]+$/, ''); own[g] = v ? f.getAttribute('data-own').replace('{}', function () { return v; }) : '';
        $$('[data-say]', q).forEach(function (o) { o.setAttribute('aria-pressed', !v && o.getAttribute('data-say') === pick[g] ? 'true' : 'false'); }); draw(true);
      });
    });
    if (more) more.addEventListener('input', function () { draw(true); });
    if (copy) copy.addEventListener('click', function () {
      var l = $('span', copy), was = 'Copy it for Discord'; function done(t) { l.textContent = t; setTimeout(function () { l.textContent = was; }, 2200); }
      if (navigator.clipboard) navigator.clipboard.writeText(text()).then(function () { done('Copied. Paste it to joeyinsync'); }, function () { done('Select the text and copy it'); }); else done('Select the text and copy it');
    });
    draw();
  })();

  /* ─────────────────────────────────────────────
     READ MORE — native <details>, opened with light.
     Without scripts the rows still open and close on their own.
     ───────────────────────────────────────────── */
  (function readMore() {
    var rows = $$('details.more');
    if (!rows.length) return;

    function settle() {
      if (lenis && lenis.resize) lenis.resize();
      if (hasGSAP && window.ScrollTrigger) ScrollTrigger.refresh();
    }
    function reveal(d) {
      $$('[data-rv],.ln-mask', d).forEach(function (el, i) {
        if (reduced) { el.classList.add('in'); return; }
        setTimeout(function () { el.classList.add('in'); }, 140 + Math.min(i, 9) * 75);
      });
    }
    function label(d) { $('summary', d).setAttribute('aria-expanded', d.classList.contains('is-open') ? 'true' : 'false'); sync(); }

    function open(d, instant) {
      if (d.classList.contains('is-open')) return;
      var b = $('.more-b', d);
      if (d.__anim) { d.__anim.cancel(); d.__anim = null; }
      d.open = true;
      d.classList.add('is-open');
      reveal(d); label(d);
      if (instant || reduced || !b.animate) { settle(); return; }
      var h = b.scrollHeight;
      d.classList.add('is-moving');
      d.__anim = b.animate([{ height: '0px' }, { height: h + 'px' }],
        { duration: clamp(480 + h * 0.22, 560, 1100), easing: 'cubic-bezier(.16,1,.3,1)' });
      d.__anim.onfinish = function () { d.__anim = null; settle(); };
      setTimeout(function () { d.classList.remove('is-moving'); }, 950);
    }
    function close(d, instant) {
      if (!d.classList.contains('is-open')) return;
      var b = $('.more-b', d), h = b.offsetHeight;
      if (d.__anim) { d.__anim.cancel(); d.__anim = null; }
      d.classList.remove('is-open', 'is-moving');
      label(d);
      /* closing a tall row must not leave the reader stranded further down the page */
      if (d.getBoundingClientRect().top < 0) {
        var y = d.getBoundingClientRect().top + scrollY - 90;
        if (lenis) lenis.scrollTo(y, { immediate: true }); else scrollTo(0, y);
      }
      if (instant || reduced || !b.animate) { d.open = false; settle(); return; }
      d.__anim = b.animate([{ height: Math.min(h, innerHeight) + 'px' }, { height: '0px' }], { duration: 480, easing: 'cubic-bezier(.76,0,.24,1)' });
      d.__anim.onfinish = function () { d.__anim = null; d.open = false; settle(); };
    }

    rows.forEach(function (d) {
      var s = $('summary', d);
      if (d.open) { d.classList.add('is-open'); reveal(d); }
      s.addEventListener('click', function (e) {
        e.preventDefault();
        d.classList.contains('is-open') ? close(d) : open(d);
      });
      /* find-in-page and printing open rows without a click */
      d.addEventListener('toggle', function () {
        if (d.open && !d.classList.contains('is-open') && !d.__anim) open(d, true);
      });
      var x = document.createElement('button');
      x.type = 'button'; x.className = 'more-x'; x.textContent = 'Close this part';
      x.addEventListener('click', function () { close(d); s.focus({ preventScroll: true }); });
      $('.more-in', d).appendChild(x);
    });

    var all = $('[data-deep-all]');
    function sync() {
      if (!all) return;
      var every = rows.every(function (d) { return d.classList.contains('is-open'); });
      all.setAttribute('aria-expanded', every ? 'true' : 'false');
      $('span', all).textContent = every ? 'Close everything' : 'Open everything';
    }
    if (all) {
      all.hidden = false;
      all.addEventListener('click', function () {
        var every = all.getAttribute('aria-expanded') === 'true';
        rows.forEach(function (d, i) { every ? close(d, true) : setTimeout(function () { open(d); }, reduced ? 0 : i * 90); });
      });
    }
    rows.forEach(label);

    openRowsFor = function (el) {
      for (var p = el; p; p = p.parentElement) if (p.matches && p.matches('details.more')) open(p, true);
    };
    addEventListener('hashchange', restoreHashTarget);
    addEventListener('beforeprint', function () { rows.forEach(function (d) { open(d, true); }); });
  })();

  /* ─────────────────────────────────────────────
     MAGNETIC BUTTONS
     ───────────────────────────────────────────── */
  (function magnetic() {
    if (coarse || reduced) return;
    $$('[data-mag]').forEach(function (el) {
      var r = null;
      el.addEventListener('pointerenter', function () { r = el.getBoundingClientRect(); });
      el.addEventListener('pointermove', function (e) {
        if (!r) r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.28;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.42;
        el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        r = null;
        el.style.transition = 'transform 620ms cubic-bezier(.16,1,.3,1)';
        el.style.transform = '';
        setTimeout(function () { el.style.transition = ''; }, 640);
      });
    });
  })();

  /* ─────────────────────────────────────────────
     DISCIPLINE LIST + CURSOR-TRACKED PREVIEW
     ───────────────────────────────────────────── */
  (function discipline() {
    var list = $('#discList');
    if (!list) return;
    var rows = $$('.disc', list);
    var prev = $('#discPrev');
    var imgs = prev ? $$('img', prev) : [];
    var px = 0, py = 0, tx = 0, ty = 0, running = false;

    function show(i) {
      rows.forEach(function (r, k) { r.classList.toggle('on', k === i); });
      list.classList.add('active');
      if (prev) {
        prev.classList.add('on');
        imgs.forEach(function (im, k) { im.classList.toggle('on', k === i); });
        if (!running) { running = true; requestAnimationFrame(follow); }
      }
    }
    function hide() {
      rows.forEach(function (r) { r.classList.remove('on'); });
      list.classList.remove('active');
      if (prev) prev.classList.remove('on');
    }
    function follow() {
      px += (tx - px) * 0.13; py += (ty - py) * 0.13;
      prev.style.transform = 'translate(' + px + 'px,' + py + 'px) translate(-50%,-50%)' +
                             (prev.classList.contains('on') ? ' scale(1)' : ' scale(.9)');
      if (prev.classList.contains('on')) requestAnimationFrame(follow);
      else running = false;
    }

    rows.forEach(function (row, i) {
      row.addEventListener('pointerenter', function () { if (!coarse) show(i); });
      row.addEventListener('focusin', function () { show(i); });
      // touch / keyboard: tap to expand the description
      row.addEventListener('click', function () {
        if (row.classList.contains('on') && coarse) hide(); else show(i);
      });
      row.setAttribute('tabindex', '0');
      row.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); }
      });
    });
    list.addEventListener('pointerleave', function () { if (!coarse) hide(); });

    if (prev) {
      addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
    }
  })();

  /* ─────────────────────────────────────────────
     NETWORK — a conceptual picture of community architecture.
     Not data: a diagram of how the parts hold together.
     ───────────────────────────────────────────── */
  (function network() {
    var cv = $('#net');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var readT = $('#netTitle'), readC = $('#netCopy');

    var HUBS = [
      { k: 'acquisition', l: 'Acquisition',  t: 'Acquisition & outreach',
        c: 'Bring in the right people through targeted communities, partnerships, creators and direct relationship-building — not empty vanity traffic.' },
      { k: 'onboarding',  l: 'Onboarding',   t: 'Onboarding & first contact',
        c: 'Move a new sign-up toward a real human interaction quickly, then give them a clear path into the culture, systems and people of the community.' },
      { k: 'engagement',  l: 'Engagement',   t: 'Engagement & events',
        c: 'Recurring events, campaigns, world activity and feedback loops create reasons to return tomorrow instead of letting launch energy evaporate.' },
      { k: 'governance',  l: 'Governance',   t: 'Governance & safety',
        c: 'Rules, enforcement tiers, appeals, moderation logs, verification and server security keep expectations clear when pressure arrives.' },
      { k: 'staff',       l: 'Staff',        t: 'Staff & ownership',
        c: 'Defined roles, department heads, recruitment, training and handoff turn a founder-dependent server into a team-owned operation.' },
      { k: 'retention',   l: 'Retention',    t: 'Retention & growth',
        c: 'Track what keeps people active, listen to member behaviour, adjust structure and turn partnerships into compounding long-term growth.' }
    ];

    var css = getComputedStyle(document.documentElement);
    var AC = (css.getPropertyValue('--bc-rgb') || '').trim() || '34,200,255';   // brand cyan
    var PU = (css.getPropertyValue('--pu-rgb') || '').trim() || '180,77,255';   // brand violet
    var W = 0, H = 0, dpr = 1, hubs = [], motes = [], core = null;
    var mx = -9999, my = -9999, hover = -1, locked = -1, t = 0, raf = 0, visible = true;

    function build() {
      var r = cv.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      core = { x: W / 2, y: H / 2 };
      var rad = Math.min(W, H) * (W < 640 ? 0.36 : 0.33);
      var wide = W / Math.min(W, H);
      hubs = HUBS.map(function (h, i) {
        var a = (i / HUBS.length) * Math.PI * 2 - Math.PI / 2;
        return {
          d: h, a: a,
          hx: core.x + Math.cos(a) * rad * wide * 0.95,
          hy: core.y + Math.sin(a) * rad,
          x: 0, y: 0, ph: Math.random() * 6.28, glow: 0
        };
      });

      var count = W < 640 ? 34 : W < 1000 ? 52 : 74;
      motes = [];
      for (var i = 0; i < count; i++) {
        var hub = i % hubs.length;
        var ang = Math.random() * Math.PI * 2;
        var dist = 26 + Math.random() * (Math.min(W, H) * 0.17);
        motes.push({
          hub: hub, ang: ang, dist: dist,
          sp: (0.08 + Math.random() * 0.22) * (Math.random() < 0.5 ? -1 : 1),
          r: 0.9 + Math.random() * 1.7,
          ox: 0, oy: 0, x: 0, y: 0
        });
      }
    }

    function pick() {
      if (locked >= 0) return locked;
      var best = -1, bd = 62 * 62;
      for (var i = 0; i < hubs.length; i++) {
        var dx = mx - hubs[i].x, dy = my - hubs[i].y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }

    function draw() {
      raf = 0;
      t += reduced ? 0 : 0.006;
      ctx.clearRect(0, 0, W, H);

      // hub drift
      hubs.forEach(function (h) {
        h.x = h.hx + Math.sin(t * 0.9 + h.ph) * 7;
        h.y = h.hy + Math.cos(t * 0.75 + h.ph) * 7;
      });

      var hi = pick();
      if (hi !== hover) {
        hover = hi;
        if (hi >= 0 && readT) {
          readT.textContent = hubs[hi].d.t;
          readC.textContent = hubs[hi].d.c;
        }
      }
      cv.style.cursor = hi >= 0 ? 'pointer' : 'crosshair';

      // motes orbit their hub, and shy away from the pointer
      motes.forEach(function (m) {
        var h = hubs[m.hub];
        m.ang += m.sp * 0.006;
        var bx = h.x + Math.cos(m.ang) * m.dist;
        var by = h.y + Math.sin(m.ang) * m.dist * 0.82;
        var dx = bx - mx, dy = by - my, d2 = dx * dx + dy * dy;
        if (d2 < 15000) {
          var f = (1 - d2 / 15000) * 26, d = Math.sqrt(d2) || 1;
          m.ox += ((dx / d) * f - m.ox) * 0.12;
          m.oy += ((dy / d) * f - m.oy) * 0.12;
        } else { m.ox *= 0.9; m.oy *= 0.9; }
        m.x = bx + m.ox; m.y = by + m.oy;
      });

      // hub → core spokes
      hubs.forEach(function (h, i) {
        var act = (i === hover);
        h.glow += ((act ? 1 : 0) - h.glow) * 0.14;
        var g = h.glow;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        var mxp = (h.x + core.x) / 2 + Math.sin(t + i) * 10;
        var myp = (h.y + core.y) / 2 + Math.cos(t + i) * 10;
        ctx.quadraticCurveTo(mxp, myp, core.x, core.y);
        ctx.strokeStyle = 'rgba(' + (i % 2 ? PU : AC) + ',' + (0.16 + g * 0.55) + ')';
        ctx.lineWidth = 1 + g * 1.3;
        ctx.stroke();
      });

      // mote → hub filaments
      ctx.lineWidth = 1;
      motes.forEach(function (m) {
        var h = hubs[m.hub];
        var g = h.glow;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(h.x, h.y);
        ctx.strokeStyle = 'rgba(' + PU + ',' + (0.07 + g * 0.22) + ')';
        ctx.stroke();
      });

      // motes
      motes.forEach(function (m) {
        var g = hubs[m.hub].glow;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r + g * 0.7, 0, 6.2832);
        ctx.fillStyle = 'rgba(' + (m.hub % 2 ? PU : AC) + ',' + (0.42 + g * 0.5) + ')';
        ctx.fill();
      });

      // core
      var pulse = 1 + Math.sin(t * 2.1) * 0.06;
      var cg = ctx.createRadialGradient(core.x, core.y, 0, core.x, core.y, 62 * pulse);
      cg.addColorStop(0, 'rgba(' + PU + ',.34)');
      cg.addColorStop(0.55, 'rgba(' + AC + ',.12)');
      cg.addColorStop(1, 'rgba(' + AC + ',0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(core.x, core.y, 62 * pulse, 0, 6.2832); ctx.fill();

      ctx.beginPath(); ctx.arc(core.x, core.y, 7.5, 0, 6.2832);
      ctx.fillStyle = 'rgb(' + AC + ')'; ctx.fill();
      ctx.font = '600 14px Geist, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(238,242,248,.86)';
      ctx.fillText('Community', core.x, core.y + 28);

      // hubs + labels
      hubs.forEach(function (h, i) {
        var g = h.glow;
        ctx.beginPath(); ctx.arc(h.x, h.y, 4.5 + g * 2.6, 0, 6.2832);
        ctx.fillStyle = g > 0.05 ? 'rgb(' + AC + ')' : 'rgba(' + (i % 2 ? PU : AC) + ',.78)';
        ctx.fill();
        if (g > 0.02) {
          ctx.beginPath(); ctx.arc(h.x, h.y, 15 + g * 12, 0, 6.2832);
          ctx.strokeStyle = 'rgba(' + AC + ',' + g * 0.45 + ')';
          ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.font = '500 ' + (W < 640 ? 13 : 15) + 'px Geist, sans-serif';
        ctx.fillStyle = g > 0.05 ? 'rgba(238,242,248,1)' : 'rgba(168,182,200,.95)';
        var dxc = h.x - core.x, dyc = h.y - core.y;
        if (Math.abs(dxc) < 40) {
          // hubs sitting on the vertical axis get the label above or below,
          // otherwise it prints straight through the node
          ctx.textAlign = 'center';
          ctx.fillText(h.d.l, h.x, h.y + (dyc < 0 ? -17 : 19));
        } else {
          ctx.textAlign = dxc < 0 ? 'right' : 'left';
          ctx.fillText(h.d.l, h.x + (dxc < 0 ? -14 : 14), h.y);
        }
      });

      if (visible && !(reduced && t > 0)) raf = requestAnimationFrame(draw);
    }

    cv.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
    }, { passive: true });
    cv.addEventListener('pointerleave', function () { mx = my = -9999; });
    cv.addEventListener('click', function () {
      var i = pick();
      locked = (locked === i) ? -1 : i;
    });

    build();
    /* it may start inside a closed "Read more" row, with no size yet */
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      if (Math.abs(cv.clientWidth - W) > 1 || Math.abs(cv.clientHeight - H) > 1) { build(); if (!raf) raf = requestAnimationFrame(draw); }
    }).observe(cv);
    else addEventListener('resize', function () { build(); }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(draw);
      }, { threshold: 0 }).observe(cv);
    }
    raf = requestAnimationFrame(draw);
    if (readT) { readT.textContent = HUBS[0].t; readC.textContent = HUBS[0].c; }
  })();

  /* ─────────────────────────────────────────────
     PAGE TRANSITIONS
     ───────────────────────────────────────────── */
  (function transitions() {
    var veil = $('#veil'), vt = $('#veilT');
    if (!veil || reduced || !hasGSAP) return;

    /* opening the curtain is plain CSS (html.from-in in core.css): it must not wait for a script */
    /* "/guildstew", "/guildstew.html", "/" and "/index.html" are the same page either way */
    function pageOf(path) { return path.replace(/\.html$/, '').replace(/\/index$/, '/'); }
    var samePage = pageOf(location.pathname), ahead = {};
    $$('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || a.target === '_blank') return;
      if (/^(mailto:|tel:|https?:)/i.test(href) || /\.(webp|png|jpe?g|mp4|pdf)$/i.test(href)) return;   // files are not pages
      var to = new URL(href, location.href); if (pageOf(to.pathname) === samePage) return;

      /* the next page starts coming while the pointer is still on its way to the click */
      function fetchAhead() { if (ahead[to.pathname]) return; ahead[to.pathname] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = to.pathname; document.head.appendChild(l); }
      a.addEventListener('pointerenter', fetchAhead, { once: true, passive: true }); a.addEventListener('focus', fetchAhead, { once: true });

      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        var label = a.getAttribute('data-to') || 'Loading';
        vt.textContent = label;
        gsap.set(veil, { visibility: 'visible', opacity: 1, clipPath: 'inset(100% 0 0 0)' });
        gsap.to(veil, { duration: 0.38, ease: 'power3.inOut', clipPath: 'inset(0 0 0 0)' });
        gsap.fromTo(vt, { opacity: 0 }, { opacity: 1, duration: 0.2, delay: 0.16 });
        setTimeout(function () { location.href = href; }, 380);
      });
    });

    addEventListener('pageshow', function (e) {
      if (e.persisted) gsap.set(veil, { visibility: 'hidden', opacity: 0 });
    });
  })();

  /* ─────────────────────────────────────────────
     ROTATING ROLE LABEL
     ───────────────────────────────────────────── */
  (function roles() {
    var box = $('#roles');
    if (!box || reduced) return;
    var items = $$('span', box);
    if (items.length < 2) return;
    var i = 0;
    setInterval(function () {
      i = (i + 1) % items.length;
      items.forEach(function (s) { s.style.transform = 'translateY(' + (-i * 100) + '%)'; });
    }, 2800);
  })();

  /* ─────────────────────────────────────────────
     SHOWCASE (case-study pages)
     ───────────────────────────────────────────── */
  $$('[data-showcase]').forEach(function (sc) {
    var slides = $$('.sc-slide', sc), thumbs = $$('.sc-thumb', sc);
    var count = $('.sc-count', sc), prev = $('[data-prev]', sc), next = $('[data-next]', sc);
    if (!slides.length) return;
    var i = 0;
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      thumbs.forEach(function (b, k) {
        b.classList.toggle('on', k === i);
        b.setAttribute('aria-current', k === i ? 'true' : 'false');
      });
      if (count) count.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    }
    if (prev) prev.addEventListener('click', function () { go(i - 1); });
    if (next) next.addEventListener('click', function () { go(i + 1); });
    thumbs.forEach(function (b, k) { b.addEventListener('click', function () { go(k); }); });
    sc.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') go(i - 1);
      if (e.key === 'ArrowRight') go(i + 1);
    });
    go(0);
  });

  /* ─────────────────────────────────────────────
     LIGHTBOX
     ───────────────────────────────────────────── */
  (function lightbox() {
    var lb = $('#lb'); if (!lb) return;
    var img = $('#lbImg'), cap = $('#lbCap'), x = $('#lbX'), last = null;
    function open(src, alt, c) {
      last = document.activeElement;
      img.src = src; img.alt = alt || ''; cap.textContent = c || '';
      lb.classList.add('open'); document.body.classList.add('lock');
      if (lenis) lenis.stop();
      x.focus();
    }
    function close() {
      lb.classList.remove('open'); img.src = '';
      document.body.classList.remove('lock');
      if (lenis) lenis.start();
      if (last) last.focus();
    }
    x.addEventListener('click', close);
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });
    $$('.sc-slide img, img[data-zoom]').forEach(function (im) {
      function show() {
        var fig = im.closest('figure'), f = fig && fig.querySelector('figcaption');
        var c = f ? (f.querySelector('span') || f).textContent : im.alt;
        open(im.currentSrc || im.src, im.alt, c);
      }
      im.addEventListener('click', show);
      if (im.hasAttribute('data-zoom')) {
        im.setAttribute('tabindex', '0');
        im.setAttribute('role', 'button');
        im.setAttribute('aria-label', 'Enlarge: ' + im.alt);
        im.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); }
        });
      }
    });
  })();

  /* ─────────────────────────────────────────────
     INTERACTIVE PLOT — real series, hover to inspect
     ───────────────────────────────────────────── */
  (function plot() {
    var wrap = $('#plot');
    if (!wrap) return;
    var line = $('.pg-line', wrap);
    if (line) {
      var len = 1400;
      try { len = Math.ceil(line.getTotalLength()) || 1400; } catch (e) {}
      line.style.setProperty('--len', len);   // property only: an inline
    }                                          // dashoffset would outrank .drawn
    var dots = $$('.pg-dot', wrap);
    dots.forEach(function (d, i) { d.style.transitionDelay = (0.85 + i * 0.055) + 's'; });

    function run() {
      wrap.classList.add('drawn');
      var num = $('#plotNum', wrap);
      if (!num || reduced || !hasGSAP) { if (num) num.textContent = num.getAttribute('data-to'); return; }
      var o = { v: 0 }, to = parseFloat(num.getAttribute('data-to').replace(/,/g, ''));
      num.textContent = '0';
      gsap.to(o, { v: to, duration: 2.1, ease: 'power3.out', delay: 0.3,
        onUpdate: function () { num.textContent = Math.round(o.v).toLocaleString('en-US'); } });
    }
    if (reduced || !('IntersectionObserver' in window)) run();
    else {
      var io = new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { run(); io.disconnect(); }
      }, { threshold: 0.25 });
      io.observe(wrap);
    }

    /* hover inspection */
    var tip = $('#plotTip', wrap), scan = $('#plotScan', wrap), svg = $('svg', wrap);
    $$('.pg-hit', wrap).forEach(function (hit, i) {
      function enter() {
        var day = hit.getAttribute('data-day'), val = hit.getAttribute('data-val');
        var cx = parseFloat(hit.getAttribute('data-cx')), cy = parseFloat(hit.getAttribute('data-cy'));
        dots.forEach(function (d, k) { d.classList.toggle('hot', k === i); });
        if (scan) { scan.setAttribute('x1', cx); scan.setAttribute('x2', cx); scan.classList.add('on'); }
        if (tip && svg) {
          var box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
          var value = document.createElement('b');
          value.textContent = val;
          tip.replaceChildren(value, document.createTextNode('Day ' + day));
          tip.style.left = (cx / vb.width * box.width) + 'px';
          tip.style.top  = (cy / vb.height * box.height) + 'px';
          tip.classList.add('on');
        }
      }
      hit.addEventListener('pointerenter', enter);
      hit.addEventListener('focus', enter);
      hit.setAttribute('tabindex', '0');
    });
    var graph = $('.plot-graph', wrap);
    if (graph) graph.addEventListener('pointerleave', function () {
      dots.forEach(function (d) { d.classList.remove('hot'); });
      if (tip) tip.classList.remove('on');
      if (scan) scan.classList.remove('on');
    });
  })();

  /* ─────────────────────────────────────────────
     CASE TIMELINE
     ───────────────────────────────────────────── */
  (function timeline() {
    var rows = $$('.tl-row');
    if (!rows.length) return;
    function open(i) { rows.forEach(function (r, k) { r.classList.toggle('on', k === i); }); }
    rows.forEach(function (r, i) {
      r.setAttribute('tabindex', '0');
      r.addEventListener('pointerenter', function () { if (!coarse) open(i); });
      r.addEventListener('click', function () { open(i); });
      r.addEventListener('focus', function () { open(i); });
      r.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
      });
    });
    open(0);
  })();

  /* ─────────────────────────────────────────────
     CASE HERO PARALLAX
     ───────────────────────────────────────────── */
  (function caseHero() {
    if (reduced || !hasGSAP) return;
    var bg = $('.chero-bg img');
    if (bg) gsap.to(bg, { yPercent: 14, scale: 1.16, ease: 'none',
      scrollTrigger: { trigger: '.chero', start: 'top top', end: 'bottom top', scrub: 0.7 } });
    var inr = $('.chero-in');
    if (inr) gsap.to(inr, { y: -60, opacity: 0, ease: 'none',
      scrollTrigger: { trigger: '.chero', start: 'top top', end: 'bottom top', scrub: 0.7 } });
    $$('.cnext-bg img').forEach(function (im) {
      gsap.to(im, { yPercent: 10, ease: 'none',
        scrollTrigger: { trigger: im.closest('.cnext'), start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
    });
  })();


  /* ─────────────────────────────────────────────
     OWNERSHIP DIAGRAM (Crimson)
     ───────────────────────────────────────────── */
  (function ownership() {
    var wrap = $('#own');
    if (!wrap) return;
    var groups = $$('[data-own-g]', wrap);
    var btns   = $$('[data-own]', wrap);
    var cap    = $('#ownCap');
    var COPY = [
      ['Founder-dependent.', ' The owner manages every area and every decision; every escalation and question ends up with one person. It looks like control and works until that person is unavailable — then activity, moderation and momentum stop together.'],
      ['Distributed.', ' Department heads own their area, with defined escalation and accountability so responsibility does not flow back upward. This is the structure that kept running after I moved on.']
    ];

    /* exact path lengths so each link draws cleanly */
    $$('.own-link', wrap).forEach(function (l) {
      var len = 300;
      try { len = Math.ceil(l.getTotalLength()) || 300; } catch (e) {}
      l.style.setProperty('--l', len);
    });

    function show(n) {
      groups.forEach(function (g, k) { g.classList.toggle('on', k === n); });
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === n ? 'true' : 'false'); });
      if (cap) {
        var lead = document.createElement('b');
        lead.textContent = COPY[n][0];
        cap.replaceChildren(lead, document.createTextNode(COPY[n][1]));
      }
      // restart the draw on the group coming in
      var g = groups[n];
      if (g) $$('.own-link', g).forEach(function (l, i) { l.style.transitionDelay = (i * 0.045) + 's'; });
    }
    btns.forEach(function (b, k) { b.addEventListener('click', function () { show(k); }); });

    /* auto-advance to the distributed model once, on first view — that is the point */
    if (!reduced && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { io.disconnect(); setTimeout(function () { show(1); }, 2200); }
      }, { threshold: 0.4 });
      io.observe(wrap);
    }
    show(0);
  })();


  /* ─────────────────────────────────────────────
     ARCHIVE — filter, sort, expand
     ───────────────────────────────────────────── */
  (function archive() {
    var rec = $('#rec');
    if (!rec) return;
    var rows  = $$('.rec-row', rec);
    var empty = $('#recEmpty');
    var count = $('#recCount');
    var fBtns = $$('[data-filter]');
    var sBtns = $$('[data-sort]');
    var filter = 'all', sort = 'year';

    function apply() {
      var shown = 0;
      rows.forEach(function (r) {
        var ok = filter === 'all' || r.getAttribute('data-cat') === filter;
        r.hidden = !ok;
        if (ok) shown++;
      });
      if (count) count.textContent = shown;
      if (empty) empty.hidden = shown > 0;

      var order = rows.slice().sort(function (a, b) {
        var av = +a.getAttribute('data-order'), bv = +b.getAttribute('data-order');
        return sort === 'year' ? bv - av : av - bv;
      });
      order.forEach(function (r) { rec.insertBefore(r, empty); });
    }

    fBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-filter');
        fBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        apply();
      });
    });
    sBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        sort = b.getAttribute('data-sort');
        sBtns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        apply();
      });
    });

    rows.forEach(function (r) {
      r.setAttribute('tabindex', '0');
      r.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;      // let the case-study link through
        r.classList.toggle('on');
      });
      r.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.classList.toggle('on'); }
      });
    });
    apply();
  })();


  /* an article that is not out yet: say when, and do not send anybody to an empty page */
  $$('[data-from]').forEach(function (a) {
    if (Date.now() >= Date.parse(a.getAttribute('data-from'))) return;
    a.removeAttribute('href'); $('.go', a).textContent = a.getAttribute('data-soon');
  });

  (function inviewVideo() {
    var vids = $$('video[data-inview]');
    if (!vids.length) return;
    if (reduced || !('IntersectionObserver' in window)) return;   // poster only

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !v.hasAttribute('data-hold')) {   // data-hold: it is there, but behind another slide
          if (v.preload === 'none') v.preload = 'auto';
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});   // autoplay refusal is fine
        } else if (!v.paused) {
          v.pause();
        }
      });
    }, { threshold: 0.25 });

    /* the page comes first: clips start once everything you can read is there */
    var go = function () { setTimeout(function () { vids.forEach(function (v) { io.observe(v); }); }, 600); };
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  })();

  /* ─────────────────────────────────────────────
     SEARCH · Ctrl/⌘+K or "/" opens a palette over a static index
     (assets/search-index.js, rebuilt by tools/build-search-index.cjs).
     The index loads on first open, so pages pay nothing until then.
     ───────────────────────────────────────────── */
  (function search() {
    var triggers = $$('[data-search]');
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
    $$('.nav-search kbd').forEach(function (k) { k.textContent = mac ? '⌘K' : 'Ctrl K'; });

    var SUGGEST = [
      { t: 'For game studios', u: '/for/game-studios', p: 'Path', x: 'Onboarding, feedback routes and a staff team for your game’s Discord.' },
      { t: 'For Kickstarter creators', u: '/for/kickstarter', p: 'Path', x: 'Kickstarter opens the door. What backers find behind it.' },
      { t: 'For agencies', u: '/for/agencies', p: 'Path', x: 'Scoped, approved, built and handed over to your team.' },
      { t: 'Is your server dying?', u: '/server-check', p: 'Free check', x: 'Eight questions, two minutes, and the one thing to fix first.' },
      { t: 'How often do studios post on Steam?', u: '/research/steam-announcements', p: 'Research', x: '75 games, 658 posts. See every game and compare yours.' },
      { t: 'Guildstew — client project', u: '/guildstew', p: 'Case D', x: 'A Discord built for a Kickstarter community.' },
      { t: 'Project Aurora — 9 → 2,508 messages/day', u: '/aurora', p: 'Case A', x: 'Cold launch to a living 18+ world.' },
      { t: 'Crimson Network — peak ~1,400 members', u: '/crimson', p: 'Case B', x: 'A staff team that kept running after the handoff.' },
      { t: 'Site-202 — 4,000+ messages on day one', u: '/site202', p: 'Case C', x: 'Fifty people were waiting before the doors opened.' },
      { t: 'Sync Games', u: '/games/', p: 'Games', x: 'Small browser games. No accounts, no cookies, no tracking.' },
      { t: 'Book a call', u: 'https://calendly.com/joeyinsync', p: 'Contact', x: 'calendly.com/joeyinsync' },
      { t: 'Email Joey', u: 'mailto:joey@joeyinsync.com', p: 'Contact', x: 'joey@joeyinsync.com' }
    ];

    var root = null, input, list, rows = [], sel = 0, index = null, lastFocus = null, loading = false;

    function fold(v) {
      return (v || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    }

    function load(done) {
      if (index) return done();
      if (window.SEARCH_INDEX) { prep(window.SEARCH_INDEX); return done(); }
      if (loading) return;
      loading = true;
      var sc = document.createElement('script');
      sc.src = '/assets/search-index.js?v=20270102-v21';
      sc.onload = function () { prep(window.SEARCH_INDEX || []); done(); };
      sc.onerror = function () { prep([]); done(); };
      document.head.appendChild(sc);
    }
    function prep(data) {
      index = data.map(function (d) { return { t: d.t, p: d.p, u: d.u, x: d.x, ft: fold(d.t), fx: fold(d.x), fp: fold(d.p) }; });
    }

    function build() {
      root = document.createElement('div');
      root.className = 'sp';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', 'Search the site');
      root.innerHTML =
        '<div class="sp-bg"></div>' +
        '<div class="sp-box">' +
          '<div class="sp-in"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
          '<input type="search" id="spQ" placeholder="Search work, services, results, answers…" autocomplete="off" spellcheck="false" ' +
          'role="combobox" aria-expanded="true" aria-controls="spList" aria-autocomplete="list" aria-label="Search">' +
          '<button class="sp-x" type="button">Esc</button></div>' +
          '<div class="sp-list" id="spList" role="listbox" aria-label="Results"></div>' +
          '<div class="sp-ft"><span><kbd>↑</kbd><kbd>↓</kbd>move</span><span><kbd>↵</kbd>open</span><span><kbd>esc</kbd>close</span></div>' +
        '</div>';
      document.body.appendChild(root);
      input = $('#spQ', root);
      list = $('#spList', root);
      $('.sp-bg', root).addEventListener('click', close);
      $('.sp-x', root).addEventListener('click', close);
      input.addEventListener('input', render);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
        else if (e.key === 'Enter') { e.preventDefault(); if (rows[sel]) go(rows[sel].d); }
        else if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'Tab') { e.preventDefault(); move(e.shiftKey ? -1 : 1); }
      });
    }

    function snippet(text, terms) {
      var f = fold(text), at = -1;
      for (var i = 0; i < terms.length && at < 0; i++) at = f.indexOf(terms[i]);
      if (at < 0) return text.slice(0, 150);
      var a = Math.max(0, at - 60), b = Math.min(text.length, at + 120);
      return (a ? '…' : '') + text.slice(a, b) + (b < text.length ? '…' : '');
    }
    function mark(el, text, terms) {
      var f = fold(text), pos = 0, hits = [];
      terms.forEach(function (t) {
        if (!t) return;
        var i = f.indexOf(t);
        while (i >= 0) { hits.push([i, i + t.length]); i = f.indexOf(t, i + t.length); }
      });
      hits.sort(function (a, b) { return a[0] - b[0]; });
      hits.forEach(function (h) {
        if (h[0] < pos) return;
        el.appendChild(document.createTextNode(text.slice(pos, h[0])));
        var m = document.createElement('mark'); m.textContent = text.slice(h[0], h[1]); el.appendChild(m);
        pos = h[1];
      });
      el.appendChild(document.createTextNode(text.slice(pos)));
    }

    function render() {
      var q = fold(input.value.trim());
      var terms = q.split(/\s+/).filter(Boolean);
      var out = [];
      if (!terms.length) out = SUGGEST.map(function (d) { return { d: d, s: 0 }; });
      else if (index) {
        index.forEach(function (d) {
          var s = 0;
          for (var i = 0; i < terms.length; i++) {
            var t = terms[i], inT = d.ft.indexOf(t), inX = d.fx.indexOf(t), inP = d.fp.indexOf(t);
            if (inT < 0 && inX < 0 && inP < 0) return;
            s += (inT >= 0 ? 6 + (inT === 0 ? 3 : 0) : 0) + (inX >= 0 ? 1 + Math.min(3, d.fx.split(t).length - 1) * 0.3 : 0) + (inP >= 0 ? 2 : 0);
          }
          out.push({ d: d, s: s });
        });
        out.sort(function (a, b) { return b.s - a.s; });
        out = out.slice(0, 24);
      }
      list.replaceChildren();
      rows = [];
      if (terms.length && !out.length) {
        var none = document.createElement('div');
        none.className = 'sp-none';
        none.innerHTML = 'Nothing matches that yet. <a href="mailto:joey@joeyinsync.com">Ask me directly</a>, I answer.';
        list.appendChild(none);
        return;
      }
      if (!terms.length) {
        var g = document.createElement('div'); g.className = 'sp-grp'; g.textContent = 'Start here'; list.appendChild(g);
      }
      out.forEach(function (r, i) {
        var a = document.createElement('a');
        a.className = 'sp-it';
        a.href = r.d.u;
        a.id = 'sp-' + i;
        a.setAttribute('role', 'option');
        if (/^https?:/.test(r.d.u)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        var b = document.createElement('b'); mark(b, r.d.t, terms);
        var sm = document.createElement('small'); sm.textContent = r.d.p;
        var p = document.createElement('p'); mark(p, snippet(r.d.x, terms), terms);
        a.appendChild(b); a.appendChild(sm); a.appendChild(p);
        a.addEventListener('mousemove', function () { if (sel !== i) select(i); });
        a.addEventListener('click', function (e) { e.preventDefault(); go(r.d); });
        list.appendChild(a);
        rows.push({ el: a, d: r.d });
      });
      select(0);
    }
    function select(i) {
      if (!rows.length) return;
      sel = (i + rows.length) % rows.length;
      rows.forEach(function (r, k) { r.el.setAttribute('aria-selected', k === sel ? 'true' : 'false'); });
      input.setAttribute('aria-activedescendant', rows[sel].el.id);
      rows[sel].el.scrollIntoView({ block: 'nearest' });
    }
    function move(n) { select(sel + n); }

    function go(d) {
      var u = d.u;
      if (/^(https?:|mailto:)/.test(u)) {
        close();
        if (/^mailto:/.test(u)) location.href = u; else window.open(u, '_blank', 'noopener');
        return;
      }
      var url = new URL(u, location.href);
      var here = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
      var there = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
      close();
      if (here === there && url.hash) {
        var t = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if (t) { scrollToEl(t); history.replaceState(null, '', url.hash); return; }
      }
      location.href = url.href;
    }

    function open() {
      if (!root) build();
      if (root.classList.contains('on')) return;
      lastFocus = document.activeElement;
      root.classList.add('on');
      document.body.classList.add('lock');
      if (lenis) lenis.stop();
      input.value = '';
      render();
      setTimeout(function () { input.focus(); }, 20);
      load(function () { if (input.value) render(); });
    }
    function close() {
      if (!root || !root.classList.contains('on')) return;
      root.classList.remove('on');
      if (!document.body.classList.contains('menu-open')) document.body.classList.remove('lock');
      if (lenis && !document.body.classList.contains('menu-open')) lenis.start();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    triggers.forEach(function (b) {
      b.addEventListener('click', function () {
        var burger = $('#burger');
        if (document.body.classList.contains('menu-open') && burger) burger.click();
        open();
      });
    });
    addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); root && root.classList.contains('on') ? close() : open(); }
      else if (e.key === '/' && !typing) { e.preventDefault(); open(); }
    });
  })();

})();
