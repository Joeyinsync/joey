/* ═══════════════════════════════════════════════════════════════
   DOTS — a number drawn with exactly that many dots.
   One dot is one message or one member, so the picture is the data.
   The real number stays in the HTML as text; this only draws over it.
   Canvas 2D, no library. Sleeps when nothing moves or it is off screen.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var roots = [].slice.call(document.querySelectorAll('[data-dots]'));
  if (!roots.length) return;

  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = matchMedia('(pointer: coarse)').matches;
  var root = getComputedStyle(document.documentElement);
  function rgb(name, fb) {
    var v = root.getPropertyValue(name).trim() || fb;
    return v.split(',').map(Number);
  }
  var PU = rgb('--pu-rgb', '180,77,255'), BC = rgb('--bc-rgb', '34,200,255');

  /* small seeded generator: the same page always draws the same picture */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function sprite(c) {
    var s = document.createElement('canvas'), n = 24;
    s.width = s.height = n;
    var x = s.getContext('2d');
    x.fillStyle = 'rgb(' + c.map(Math.round).join(',') + ')';
    x.beginPath(); x.arc(n / 2, n / 2, n / 2 - 1, 0, 6.2832); x.fill();
    return s;
  }
  function mix(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }

  /* exactly n points, evenly spread inside whatever is opaque in a picture */
  function fill(d, W, H, n, hi) {
    function grid(s) {
      var out = [], row = 0;
      for (var gy = s * 0.5; gy < H; gy += s * 0.866, row++) {
        for (var gx = (row % 2 ? s * 0.5 : 0); gx < W; gx += s) {
          if (d[((gy | 0) * W + (gx | 0)) * 4 + 3] > 120) out.push(gx, gy);
        }
      }
      return out;
    }
    var lo = 1, best = null, bs = 1;
    for (var i = 0; i < 18; i++) {
      var mid = (lo + hi) / 2, g = grid(mid);
      if (g.length / 2 >= n) { best = g; bs = mid; lo = mid; } else hi = mid;
    }
    if (!best) best = grid(1);
    /* a few too many: thin them out evenly, never at random clumps */
    var have = best.length / 2, pts = new Float32Array(n * 2);
    for (var j = 0; j < n; j++) {
      var q = Math.floor(j * have / n) * 2;
      pts[j * 2] = best[q]; pts[j * 2 + 1] = best[q + 1];
    }
    return { pts: pts, gap: bs };
  }

  /* the cat from the logo (assets/favicon.svg), eyes left open */
  var CAT = 'M9 5L24.5 16.5Q32 14.2 39.5 16.5L55 5Q58.6 16.5 56.2 26.5Q61.5 35 57.6 43.6Q55 48.6 50.4 51.2L56.5 60.5L43.4 54.6Q33.5 57.6 23.5 55.6Q7.5 51.6 5.6 38.4Q4.8 30.5 8.4 26Q6 15.8 9 5Z';
  var EYES = 'M12.6 33.6Q21.6 30.2 29.4 36.6Q23.8 43.2 17.6 41.3Q13.6 39.6 12.6 33.6ZM51.4 33.6Q42.4 30.2 34.6 36.6Q40.2 43.2 46.4 41.3Q50.4 39.6 51.4 33.6Z';
  function sampleCat(size, n) {
    var c = document.createElement('canvas'), H = Math.ceil(size * 2), W = H;
    c.width = W; c.height = H;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.scale(H / 64, H / 64);
    x.fillStyle = '#fff'; x.fill(new Path2D(CAT));
    x.globalCompositeOperation = 'destination-out'; x.fill(new Path2D(EYES));
    x.globalCompositeOperation = 'source-over';
    x.beginPath(); x.ellipse(22.2, 37, 1.7, 3.9, 0, 0, 6.2832); x.ellipse(41.8, 37, 1.7, 3.9, 0, 0, 6.2832); x.fill();
    var f = fill(x.getImageData(0, 0, W, H).data, W, H, n, H * 0.1);
    for (var i = 0; i < f.pts.length; i++) f.pts[i] /= 2;
    return { pts: f.pts, gap: f.gap / 2, w: W / 2, h: H / 2 };
  }

  /* exactly n points, evenly spread inside the glyphs of a text */
  function sample(text, size, weight, family, n) {
    var k = size < 180 ? 2 : 1, px = size * k, ls = -0.045 * px;
    var c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    var font = weight + ' ' + px + 'px ' + family;
    x.font = font;
    var w = 0, xs = [];
    text.split('').forEach(function (ch) { xs.push(w); w += x.measureText(ch).width + ls; });
    w -= ls;
    var pad = Math.ceil(px * 0.06), H = Math.ceil(px * 1.05);
    c.width = Math.ceil(w) + pad * 2; c.height = H;
    x = c.getContext('2d', { willReadFrequently: true });
    x.font = font; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    var base = px * 0.86;
    text.split('').forEach(function (ch, i) { x.fillText(ch, xs[i] + pad, base); });
    var f = fill(x.getImageData(0, 0, c.width, H).data, c.width, H, n, px * 0.2), pts = f.pts;
    for (var j = 0; j < pts.length; j += 2) { pts[j] = (pts[j] - pad) / k; pts[j + 1] /= k; }
    return { pts: pts, gap: f.gap / k, w: w / k, h: H / k };
  }

  function mount(el) {
    var textEl = el.querySelector('[data-dots-text]') || el;
    var stage = el.closest('[data-dots-stage]') || el;
    var mode = el.getAttribute('data-dots');
    var note = stage.querySelector('[data-dots-note]');
    var scenes;
    try { scenes = JSON.parse(el.getAttribute('data-scenes')); } catch (e) { scenes = null; }
    if (!scenes) return;

    var cv = document.createElement('canvas');
    cv.className = 'dots-cv'; cv.setAttribute('aria-hidden', 'true');
    stage.insertBefore(cv, stage.firstChild);
    var ctx = cv.getContext('2d');
    if (!ctx) { cv.remove(); return; }

    var MAX = scenes.reduce(function (m, s) { return Math.max(m, s.n); }, 0);
    var X = new Float32Array(MAX), Y = new Float32Array(MAX), VX = new Float32Array(MAX), VY = new Float32Array(MAX),
        TX = new Float32Array(MAX), TY = new Float32Array(MAX), A = new Float32Array(MAX), TA = new Float32Array(MAX),
        T0 = new Float32Array(MAX), K = new Float32Array(MAX), S = new Float32Array(MAX), HUE = new Uint8Array(MAX);
    var W = 0, H = 0, dpr = 1, rad = 1.6, cur = 0, raf = 0, visible = true, now = 0, prev = 0, started = false;
    var mx = -9999, my = -9999, pointer = false, sweep = -1, timers = [];
    var box = null, sprites = [], sPU = sprite(PU), sBC = sprite(BC), sW = sprite([238, 242, 248]);
    var me = null;                       // the one dot that leaves (Crimson)
    var rnd = rng(202 + MAX);
    for (var i = 0; i < MAX; i++) { HUE[i] = rnd() < 0.5 ? 0 : 1; K[i] = 0.045 + rnd() * 0.04; S[i] = 1; }

    function colour(sc) {
      var a = sc.c ? sc.c.split(',').map(Number) : PU, b = sc.c2 ? sc.c2.split(',').map(Number) : (sc.c ? mix(a, [255, 255, 255], 0.55) : BC);
      sprites = [];
      for (var i = 0; i < 12; i++) sprites.push(sprite(mix(a, b, i / 11)));
    }
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clear() { timers.forEach(clearTimeout); timers = []; }

    function size() {
      var r = stage.getBoundingClientRect(), t = textEl.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      box = { x: t.left - r.left, y: t.top - r.top, w: t.width, h: t.height };
    }
    var cache = {};
    function shape(sc) {
      var cs = getComputedStyle(textEl), fs = parseFloat(cs.fontSize);
      var key = sc.t + '|' + fs;
      if (!cache[key]) cache[key] = sc.cat ? sampleCat(Math.min(fs * 1.3, H * 0.5), sc.n) : sample(sc.t, fs, cs.fontWeight, cs.fontFamily, sc.n);
      return cache[key];
    }
    function aim(sc, spread) {
      var g = shape(sc), right = el.hasAttribute('data-dots-right');
      var ox = box.x + (right ? box.w - g.w : 0), oy = box.y + (box.h - g.h) / 2;
      /* never wider than the stage */
      var fit = Math.min(1, (W - ox - 8) / g.w);
      rad = Math.max(0.66, g.gap * 0.41) * fit;
      for (var i = 0; i < MAX; i++) {
        if (i < sc.n) {
          TX[i] = ox + g.pts[i * 2] * fit; TY[i] = oy + g.pts[i * 2 + 1] * fit + (1 - fit) * g.h / 2; TA[i] = 1;
          if (spread) T0[i] = now + (TX[i] - ox) / (g.w * fit) * spread + (i * 7919 % 100) / 100 * spread * 0.5;
        } else TA[i] = 0;
      }
      el.__w = g.w * fit;
    }
    function snap() { for (var i = 0; i < MAX; i++) { X[i] = TX[i]; Y[i] = TY[i]; VX[i] = VY[i] = 0; A[i] = TA[i]; } }
    function say(html) { if (note && html) note.innerHTML = ''; if (note && html) note.appendChild(document.createTextNode(html)); }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var x0 = box.x, w = el.__w || box.w || 1, last = -1;
      for (var i = 0; i < MAX; i++) {
        var a = A[i]; if (a < 0.02) continue;
        var dx = TX[i] - X[i], dy = TY[i] - Y[i], far = dx * dx + dy * dy;
        var sp;
        if (me && i === me.i) sp = sW;
        else if (far > 9) sp = HUE[i] ? sBC : sPU;
        else { var c = (X[i] - x0) / w * 12 | 0; sp = sprites[c < 0 ? 0 : c > 11 ? 11 : c]; }
        var r = rad * S[i];
        if (sweep >= 0) { var q = Math.abs((X[i] - x0) / w - sweep); if (q < 0.07) r *= 1 + (0.07 - q) * 9; }
        if (me && i === me.i) r = me.r;
        if (a !== last) { ctx.globalAlpha = a; last = a; }
        ctx.drawImage(sp, X[i] - r, Y[i] - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      if (me && me.label) {
        ctx.font = '500 13px Geist, system-ui, sans-serif';
        ctx.fillStyle = 'rgba(238,242,248,' + me.la + ')';
        ctx.textBaseline = 'middle';
        ctx.textAlign = me.flip ? 'right' : 'left';
        ctx.fillText(me.label, X[me.i] + (me.flip ? -14 : 14), Y[me.i]);
        ctx.strokeStyle = 'rgba(238,242,248,' + me.la * 0.45 + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(X[me.i], Y[me.i], me.r + 5, 0, 6.2832); ctx.stroke();
      }
    }

    function step() {
      raf = 0;
      if (!visible) return;
      now = performance.now();
      var beats = Math.max(1, Math.min(6, Math.round((now - prev) / 16.7))), busy = false;
      prev = now;
      while (beats--) busy = move();
      draw();
      if (busy || pointer) raf = requestAnimationFrame(step);
    }
    function move() {
      var busy = false, R = coarse ? 60 : 92;
      for (var i = 0; i < MAX; i++) {
        A[i] += (TA[i] - A[i]) * 0.12;
        if (Math.abs(TA[i] - A[i]) < 0.02) A[i] = TA[i]; else busy = true;
        if (A[i] === 0 && TA[i] === 0) continue;
        if (now < T0[i]) {                                   // still drifting, waiting for its turn
          X[i] += VX[i]; Y[i] += VY[i]; VX[i] *= 0.985; VY[i] *= 0.985;
          busy = true; continue;
        }
        var k = (me && i === me.i) ? 0.012 : K[i];
        VX[i] += (TX[i] - X[i]) * k; VY[i] += (TY[i] - Y[i]) * k;
        if (pointer) {
          var dx = X[i] - mx, dy = Y[i] - my, d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            var d = Math.sqrt(d2) || 1, f = (1 - d / R) * 3.1;
            VX[i] += dx / d * f; VY[i] += dy / d * f;
          }
        }
        VX[i] *= 0.8; VY[i] *= 0.8;
        X[i] += VX[i]; Y[i] += VY[i];
        if (Math.abs(VX[i]) + Math.abs(VY[i]) > 0.03) busy = true;
      }
      if (sweep >= 0) { sweep += 0.017; busy = true; if (sweep > 1.1) sweep = -1; }
      if (me && me.la < 1 && me.label) { me.la = Math.min(1, me.la + 0.04); busy = true; }
      return busy;
    }
    function wake() { if (!raf && visible) { prev = performance.now(); raf = requestAnimationFrame(step); } }

    /* ── openings: each one tells what happened, then the number locks in ── */
    var OPEN = {
      /* Aurora: fourteen real days, one after another. The crowd really is that day's count. */
      grow: function (sc) {
        var days = sc.days, cx = box.x + box.w * 0.42, cy = box.y + box.h * 0.5;
        aim(sc, 0);
        for (var i = 0; i < MAX; i++) {
          var a = i * 2.39996, q = Math.sqrt(i / MAX);
          X[i] = cx + Math.cos(a) * q * box.w * 0.5; Y[i] = cy + Math.sin(a) * q * box.h * 0.62;
          VX[i] = Math.cos(a) * 0.35; VY[i] = Math.sin(a) * 0.35; A[i] = 0; TA[i] = 0; T0[i] = Infinity;
        }
        days.forEach(function (n, d) {
          later(function () {
            var lastDay = d === days.length - 1;
            for (var i = 0; i < MAX; i++) TA[i] = i < n ? (lastDay ? 1 : 0.92) : 0;
            say('Day ' + (d + 1) + ': ' + n.toLocaleString('en-US') + (n === 1 ? ' message' : ' messages'));
            if (lastDay) { now = performance.now(); aim(sc, 420); }
            wake();
          }, d === 0 ? 0 : 620 + (d - 1) * 165);
        });
        later(done, 620 + days.length * 165 + 1500);
      },
      /* Crimson: everyone is in place, then one person walks out and nothing falls over. */
      leave: function (sc) {
        scatter(sc, 700);
        say(sc.note1);
        later(function () { exit(sc); }, 2900);
      },
      /* Site-202: fifty people in a row at a closed door, then launch day. */
      launch: function (sc) {
        aim(sc, 0);
        var y = box.y + box.h * 0.8, w = Math.min(box.w, el.__w || box.w), n0 = sc.from;
        for (var i = 0; i < MAX; i++) {
          var j = i % n0;
          X[i] = box.x + 6 + (w - 12) * (j / (n0 - 1)); Y[i] = y;
          VX[i] = VY[i] = 0; T0[i] = Infinity; A[i] = 0; TA[i] = i < n0 ? 1 : 0; S[i] = i < n0 ? 1.7 : 1;
        }
        say(sc.note0);
        later(function () {
          now = performance.now(); say(sc.note1);
          for (var i = 0; i < MAX; i++) {
            S[i] = 1; TA[i] = 1; T0[i] = now + (i < n0 ? 0 : 60 + (i * 7919 % 1000) * 0.9);
            VX[i] = (rnd() - 0.5) * 3; VY[i] = i < n0 ? 0 : 0;
          }
          /* thrown up from the row, then pulled into the number */
          for (var p = n0; p < MAX; p++) { Y[p] = y; }
          wake();
        }, 1500);
        later(done, 4300);
      },
      /* Homepage: the crowd is the cat first, then the same dots are the number. */
      cat: function (sc) {
        var c = { cat: 1, t: 'cat', n: sc.n };
        scatter(c, 420); say(sc.note0);
        later(function () {
          say(sc.note1);
          now = performance.now(); aim(sc, 420);
          for (var i = 0; i < sc.n; i++) { var a = rnd() * 6.2832, p = 3 + rnd() * 9; VX[i] += Math.cos(a) * p; VY[i] += Math.sin(a) * p; }
          wake();
        }, 2500);
        later(done, 4600);
      },
      sync: function (sc) { scatter(sc, 520); later(done, 2200); }
    };
    function scatter(sc, spread) {
      now = performance.now();
      aim(sc, spread);
      for (var i = 0; i < MAX; i++) {
        X[i] = rnd() * W; Y[i] = rnd() * H; VX[i] = (HUE[i] ? 1 : -1) * (0.4 + rnd() * 0.9); VY[i] = (rnd() - 0.5) * 0.5; A[i] = 0;
        T0[i] += 260;
      }
    }
    function exit(sc) {
      if (me) return;
      /* pick a dot on the right edge of the number, so the walk out is short and clear */
      var best = 0;
      for (var i = 1; i < sc.n; i++) if (TX[i] > TX[best] || (TX[i] === TX[best] && TY[i] < TY[best])) best = i;
      var narrow = W < 760;
      me = { i: best, r: Math.max(rad * 1.5, 3.6), la: 0, label: sc.me, flip: true };
      TX[best] = narrow ? W - 26 : Math.min(W - 40, box.x + (el.__w || box.w) + 150);
      TY[best] = narrow ? box.y - 14 : box.y + box.h * 0.2;
      if (!narrow) me.flip = false, TX[best] = Math.min(TX[best], W - 40 - ctx.measureText(sc.me).width * 1.3);
      say(sc.note2);
      wake();
      later(done, 2600);
    }
    function done() {
      stage.classList.add('dots-done');
      if (reduced) return;
      (function wave() { later(function () { if (visible && !pointer && sweep < 0) { sweep = -0.08; wake(); } wave(); }, 6400); })();
    }

    function play(i) {
      clear(); me = null; sweep = -1; cur = i;
      stage.classList.remove('dots-done');
      var sc = scenes[i];
      colour(sc);
      if (reduced) {
        size(); aim(sc, 0); snap();
        if (mode === 'leave') { exit(sc); X[me.i] = TX[me.i]; Y[me.i] = TY[me.i]; me.la = 1; }
        else say(sc.note1);
        clear(); draw(); stage.classList.add('dots-done'); return;
      }
      (OPEN[mode] || OPEN.sync)(sc);
      wake();
    }
    /* move from one number to the next (homepage) */
    function to(i) {
      cur = i; colour(scenes[i]);
      now = performance.now();
      if (reduced) { aim(scenes[i], 0); snap(); draw(); return; }
      var before = TA.slice();
      aim(scenes[i], 260);
      for (var j = 0; j < MAX; j++) {
        if (!before[j] && TA[j]) { var q = j % 900; X[j] = X[q]; Y[j] = Y[q]; }
        var a = rnd() * 6.2832, p = 2 + rnd() * 7;
        VX[j] += Math.cos(a) * p; VY[j] += Math.sin(a) * p;
      }
      wake();
    }

    function start() {
      if (started) return; started = true;
      el.classList.add('dots-on');
      size(); play(0);
      el.dispatchEvent(new CustomEvent('dots:ready'));
      var lw = innerWidth;
      if ('ResizeObserver' in window) new ResizeObserver(function () {
        var r = stage.getBoundingClientRect();
        if (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
        lw = innerWidth; size();
        clear(); me = null; aim(scenes[cur], 0); snap();
        if (mode === 'leave') { exit(scenes[cur]); X[me.i] = TX[me.i]; Y[me.i] = TY[me.i]; }
        draw(); done();
      }).observe(stage);
    }

    if (!coarse && !reduced) {
      stage.addEventListener('pointermove', function (e) {
        var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
        pointer = mx > box.x - 100 && mx < box.x + (el.__w || box.w) + 100 && my > box.y - 100 && my < box.y + box.h + 100;
        if (pointer) wake();
      }, { passive: true });
      stage.addEventListener('pointerleave', function () { pointer = false; mx = my = -9999; wake(); });
    }
    var again = stage.querySelector('[data-dots-again]');
    if (again) again.addEventListener('click', function () { size(); play(cur); });

    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) wake();
    }).observe(stage);

    el.__dots = { to: to, count: scenes.length };
    var fam = '600 120px Geist';
    var ready = document.fonts && document.fonts.load ? document.fonts.load(fam, '0123456789') : Promise.resolve();
    var fired = false, go = function () { if (!fired) { fired = true; start(); } };
    ready.then(go, go); setTimeout(go, 1500);
  }

  roots.forEach(mount);

  /* homepage: tabs that swap the number */
  [].slice.call(document.querySelectorAll('[data-dots-tabs]')).forEach(function (tabs) {
    var el = document.getElementById(tabs.getAttribute('data-dots-tabs'));
    var btns = [].slice.call(tabs.querySelectorAll('button')), panels = btns.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
    if (!el || !btns.length) return;
    var i = 0, auto = 0, hero = tabs.closest('[data-dots-stage]') || tabs;
    function show(n, byHand) {
      i = n;
      btns.forEach(function (b, k) { b.setAttribute('aria-selected', k === n ? 'true' : 'false'); b.tabIndex = k === n ? 0 : -1; });
      panels.forEach(function (p, k) { if (p) p.hidden = k !== n; });
      hero.setAttribute('data-scene', n);
      var t = el.querySelector('[data-dots-text]'); if (t) t.textContent = btns[n].getAttribute('data-t');
      if (el.__dots) el.__dots.to(n);
      if (byHand) { clearInterval(auto); hero.classList.add('dots-held'); }
    }
    btns.forEach(function (b, k) {
      b.addEventListener('click', function () { show(k, true); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return; e.preventDefault();
        var n = (i + d + btns.length) % btns.length; show(n, true); btns[n].focus();
      });
    });
    if (!reduced) el.addEventListener('dots:ready', function () {
      auto = setInterval(function () { if (!document.hidden && hero.getBoundingClientRect().bottom > 200) show((i + 1) % btns.length); }, 6500);
    }, { once: true });
  });
})();
