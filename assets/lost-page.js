/* The 404 page: writes the address on the stone, fills in the suggestions and draws the hill.
   Everything typed by the visitor goes in as text, never as markup. No storage, no network. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var box = $('#lost'), stone = $('#stone'); if (!box || !stone) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── words ── */
  var at = location.pathname; try { at = decodeURIComponent(at); } catch (e) {}
  at = at.replace(/[^\p{L}\p{N}\-_.~/@+ #]/gu, '').replace(/\s+/g, ' ');
  function cut(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  var real = at.length > 1 && !/^\/404(\.html)?$/.test(at);
  if (real) {
    $('#lostAt').textContent = cut(at, 48);
    $('#stoneU').textContent = cut(at, 26);
  }
  var opts = (window.__lost && window.__lost.options) || [], list = $('#lostL');
  if (opts.length) {
    var rows = [].slice.call(list.children);
    $('#lostH').textContent = opts.length > 1 ? 'Did you mean one of these?' : 'Did you mean this?';
    opts.forEach(function (o) {
      var li = rows[0].cloneNode(true), a = li.querySelector('a');
      a.href = o.to; if (o.to[0] !== '/') a.rel = 'noopener noreferrer';
      li.querySelector('b').textContent = o.name; li.querySelector('span').textContent = o.line;
      list.insertBefore(li, rows[0]);
    });
    rows.forEach(function (li) { li.remove(); });
  }

  /* ── picture ── */
  var cv = document.createElement('canvas'), X = cv.getContext('2d'); if (!X) return;
  cv.setAttribute('aria-hidden', 'true'); box.insertBefore(cv, box.firstChild);
  var P, W, H, sky, land, G, st, mo, stars, tufts, lit = 0, wake = 0, look = 0, looky = 0, raf = 0, last = 0, seen = true, catX;
  var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }
  function R(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function rng(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }

  /* a gradient made of a few flat colours, mixed dot by dot */
  function dither(c, w, h, cols, f) {
    var im = c.createImageData(w, h), d = im.data, C = cols.map(hex), n = C.length - 1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var v = Math.max(0, Math.min(.999, f(x, y))) * n, k = v | 0, p = C[(v - k) * 16 > B[(y & 3) * 4 + (x & 3)] + .5 ? k + 1 : k], i = (y * w + x) * 4;
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  }
  /* a drawn shape with hard pixel edges */
  function hard(w, h, paint) {
    var c = mk(w, h), x = c.getContext('2d'); paint(x);
    var im = x.getImageData(0, 0, c.width, c.height); for (var i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 120 ? 255 : 0;
    x.putImageData(im, 0, 0); return c;
  }
  var HEAD = 'M9 5 L24.5 16.5 Q32 14.2 39.5 16.5 L55 5 Q58.6 16.5 56.2 26.5 Q61.5 35 57.6 43.6 Q55 52.6 45.4 56.2 Q33.5 59.6 22.5 56.6 Q7.5 51.6 5.6 38.4 Q4.8 30.5 8.4 26 Q6 15.8 9 5 Z';

  function moon(s) {
    var shade = mk(s, s), x = shade.getContext('2d');
    dither(x, s, s, ['#7f6be8', '#a99bff', '#cfd6ff', '#f1f4ff'], function (a, b) { return .16 + (a / s) * .5 + (1 - b / s) * .5; });
    [[.3, .74, .07], [.68, .77, .05], [.5, .3, .045], [.8, .42, .04], [.2, .5, .035]].forEach(function (q) { x.fillStyle = '#9b8df4'; x.beginPath(); x.arc(q[0] * s, q[1] * s, q[2] * s, 0, 7); x.fill(); });
    var m = hard(s, s, function (c) { c.save(); c.scale(s / 64, s / 64); c.fill(new Path2D(HEAD)); c.restore(); });
    var y = m.getContext('2d'); y.globalCompositeOperation = 'source-in'; y.drawImage(shade, 0, 0); return m;
  }

  function tomb(c, x, g, w, h, big) {
    var r = w / 2, rows = Math.round(r * .86), j, inset, face = big ? '#2b2f6b' : '#1e2152', hi = big ? '#93a4ff' : '#4a56a8', lo = big ? '#171a45' : '#14163c';
    for (j = 0; j < h; j++) {
      inset = j < rows ? Math.round(r - Math.sqrt(Math.max(0, 1 - Math.pow((rows - j) / rows, 2))) * r) : 0;
      R(c, x - r + inset, g - h + j, w - inset * 2, 1, face);
      var e = j < rows ? Math.max(big ? 2 : 1, Math.round((r - inset) * .02) + (j < 3 ? 4 : big ? 2 : 1)) : big ? 2 : 1;
      R(c, x + r - inset - e, g - h + j, e, 1, hi); R(c, x - r + inset, g - h + j, e, 1, lo);
      if (big && j < 2) R(c, x - r + inset, g - h + j, w - inset * 2, 1, j ? '#6a7be6' : hi);
    }
    if (!big) return;
    /* wear, a crack and the plinth */
    var q = rng(41), i; for (i = 0; i < w * h / 34; i++) { var a = x - r + 4 + q() * (w - 8), b = g - h + rows * .7 + q() * (h - rows * .7 - 6); R(c, a, b, 1 + (q() < .3), 1, q() < .5 ? '#343a80' : '#23265a'); }
    var cx = x - r + 3, cy = g - 29; for (i = 0; i < 16; i++) { R(c, cx, cy + i, 1, 1, '#11133a'); R(c, cx + 1, cy + i, 1, 1, '#5b69cf'); cx += [1, 0, 1, 1, 0, -1, 1, 0][i % 8]; }
    R(c, x - r - 5, g - 6, w + 10, 7, face); R(c, x - r - 5, g - 6, w + 10, 1, hi); R(c, x + r + 3, g - 5, 2, 6, hi); R(c, x - r - 5, g - 5, 2, 6, lo); R(c, x - r - 3, g, w + 6, 1, lo);
  }
  function fence(c, x0, x1, g, col) { for (var x = x0; x < x1; x += 8) { R(c, x, g - 17, 2, 17, col); R(c, x - 1, g - 15, 4, 1, col); R(c, x, g - 19, 1, 2, col); } R(c, x0, g - 12, x1 - x0, 1, col); R(c, x0, g - 4, x1 - x0, 1, col); }
  function tree(c, x, g, s, r, col) {
    (function br(px, py, a, l, w) {
      for (var i = 0; i < l; i++) { px += Math.cos(a); py += Math.sin(a); a += (r() - .5) * .17; R(c, px - w / 2, py, Math.max(1, w), Math.max(1, w * .8), col); }
      if (l > 5) { br(px, py, a - .35 - r() * .4, l * .7, w * .6); br(px, py, a + .3 + r() * .45, l * .66, w * .58); }
    })(x, g + 1, -Math.PI / 2, 17 * s, 5 * s);
  }

  /* the keeper: r = violet rim, c = cyan rim, K = fur, S = suit, T = shirt */
  var CAT = [
    '..rr..............cc..', '..rKr............cKc..', '..rKKr..........cKKc..', '..rKKKrrrrrrccccKKKc..', '..rKKKKKKKKKKKKKKKKc..', '.rKKKKKKKKKKKKKKKKKKc.', '.rKKKKKKKKKKKKKKKKKKc.',
    '.rKKKKKKKKKKKKKKKKKKc.', '.rKKKKKKKKKKKKKKKKKKc.', '.rKKKKKKKKKKKKKKKKKKc.', '.rKKKKKKKKnnKKKKKKKKc.', '..rKKKKKKKKKKKKKKKKc..', '...rrKKKKKKKKKKKKcc...', '.....rKKKKKKKKKKc.....',
    '....rSSSSTTTTSSSSc....', '...rSSSSSSTTSSSSSSc...', '...rSSSSSSTTSSSSSSc...', '..rSSSSSSSSSSSSSSSSc..', '..rSSSSSSSuuSSSSSSSc..', '..rSSrSSSSSSSSSScSSc..', '..rSSrSSSSuuSSSScSSc..', '..rSSrSSSSSSSSSScSSc..',
    '..rKKrSSSSSSSSSScKKc..', '...rrrKKKKKKKKKKccc...', '.....rKKKrrccKKKc.....', '.....rKKKr..cKKKc.....', '.....rKKKr..cKKKc.....', '.....rrrrr..ccccc.....'
  ], COL = { K: '#090817', r: '#a066ff', c: '#35c3f3', S: '#1b1a45', T: '#d9e2ff', u: '#7ad9ff', n: '#c58bff' };
  var cat = null;
  function catSprite() { var c = mk(22, 28), x = c.getContext('2d'); CAT.forEach(function (l, j) { for (var i = 0; i < l.length; i++) if (COL[l[i]]) R(x, i, j, 1, 1, COL[l[i]]); }); return c; }

  function size() {
    var b = box.getBoundingClientRect(), s = stone.getBoundingClientRect(); if (!b.width) return;
    P = b.width < 1040 ? 3 : 4; W = Math.ceil(b.width / P); H = Math.ceil(b.height / P); cv.width = W; cv.height = H; cv.style.width = W * P + 'px'; cv.style.height = H * P + 'px';
    st = { x: Math.round((s.left - b.left + s.width / 2) / P), w: Math.round(s.width / P / 2) * 2, h: Math.round(s.height / P) };
    G = Math.round((s.bottom - b.top) / P);
    var wide = b.width >= 1040, beside = st.x > W * .6, r = rng(9), i, sk = mk(W, G + 14), c = sk.getContext('2d');
    dither(c, W, G + 14, ['#05040f', '#08071c', '#0f0b30', '#1a1250', '#33208a', '#5a35c9'], function (x, y) { var d = Math.abs(x - st.x) / W; return Math.pow(y / G, 2.1) * (.92 - d * .75); });
    sky = mk(W, H); c = sky.getContext('2d'); R(c, 0, 0, W, H, '#07061a'); c.drawImage(sk, 0, 0);
    var top = G - st.h, ms = wide ? Math.round(Math.min(92, st.w * 1.2, (top - 16) / .5)) : 42;
    mo = { s: ms, x: Math.round(Math.min(W - ms - 4, st.x + st.w * (wide ? .16 : .02))), y: Math.round(Math.max(wide ? 16 : 21, top - ms * .66)) };
    /* light around the moon, in rings of dots */
    var hx = mo.x + ms / 2, hy = mo.y + ms / 2; for (var y = 0; y < G; y++) for (var x = Math.max(0, hx - ms * 1.5 | 0); x < Math.min(W, hx + ms * 1.5); x++) { var q = 1 - Math.hypot(x - hx, y - hy) / (ms * 1.4); if (q > 0 && q * 9 > B[(y & 3) * 4 + (x & 3)] + 1) R(c, x, y, 1, 1, q > .5 ? 'rgba(140,120,255,.34)' : 'rgba(110,90,240,.2)'); }
    c.drawImage(moon(ms), mo.x, mo.y);
    /* hills, trees, fence, small stones */
    land = mk(W, H); c = land.getContext('2d');
    for (x = 0; x < W; x++) { var h1 = 17 + Math.sin(x * .021 + 1) * 8 + Math.sin(x * .053) * 4; R(c, x, G - h1, 1, h1 + 6, '#120e3c'); }
    if (wide) { tree(c, W - 12, G - 6, 1.5, r, '#0c0a2b'); tree(c, Math.round(W * .52), G - 4, 1.1, r, '#0c0a2b'); } else tree(c, 14, G - 4, 1.25, r, '#0c0a2b');
    fence(c, 0, W, G - 1, '#0b0927');
    [[-1.62, 17, 22], [-1.2, 13, 16], [1.24, 15, 19], [1.72, 18, 25], [-2.3, 15, 20], [-3.1, 18, 24], [-3.9, 13, 17], [-4.8, 16, 22]].forEach(function (t) { var tx = Math.round(st.x + t[0] * st.w); if (tx > 6 && tx < W - 6) tomb(c, tx, G + 1, t[1], t[2]); });
    /* ground */
    for (x = 0; x < W; x++) { var hh = Math.round(Math.sin(x * .05) * 1.4 + Math.sin(x * .013) * 1.6); R(c, x, G + hh - 1, 1, H - G + 4, '#0c0a26'); R(c, x, G + hh - 1, 1, 1, '#4b47b8'); R(c, x, G + hh, 1, 1, '#2a2673'); if (r() < .33) R(c, x, G + hh - 2 - (r() < .4 ? 1 : 0), 1, 2, r() < .3 ? '#5f6be0' : '#38339a'); }
    for (i = 0; i < W * (H - G) / 90; i++) { var gy = G + 6 + r() * (H - G - 6); R(c, r() * W, gy, 1 + r() * 3, 1, r() < .5 ? '#151140' : '#07061a'); }
    for (y = Math.max(G + 6, H - 20); y < H; y++) for (x = 0; x < W; x++) if ((y - H + 21) / 20 * 16 > B[(y & 3) * 4 + (x & 3)] + .5) R(c, x, y, 1, 1, '#080914');
    tomb(c, st.x, G + 1, st.w, st.h + 1, true);
    for (i = -st.w / 2 - 6; i < st.w / 2 + 6; i++) if (r() < .5) R(c, st.x + i, G - 1 - r() * 3, 1, 3, r() < .4 ? '#6f7bf0' : '#3a35a0');
    stars = []; for (i = 0; i < W / 3; i++) { var sx = r() * W | 0, sy = r() * (G - 40) | 0; if (sy * P < 76 || (beside && sx < W * .56 && sy > 24)) continue; /* never behind words */ if (Math.hypot(sx - hx, sy - hy) < ms * .8) continue; stars.push([sx, sy, r() * 7, r() < .2]); }
    cat = cat || catSprite(); catX = st.x - st.w / 2 - 27; if (catX < 3) catX = 3;
    paint(performance.now());
  }

  function glow(x, y, r, a, tint) { X.fillStyle = tint; for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { var q = 1 - Math.sqrt(i * i + j * j) / r; if (q > 0 && q * a * 16 > B[((y + j) & 3) * 4 + ((x + i) & 3)] + .5) X.fillRect(x + i, y + j, 1, 1); } }
  function eye(x, y, w, h, shut, col, pc) {
    if (shut) { R(X, x, y + h - 1, w, 1, col); return; }
    R(X, x + 1, y, w - 2, h, col); R(X, x, y + 1, w, h - 2, col);
    R(X, x + Math.floor(w / 2) + Math.max(-1, Math.min(1, Math.round(look * 1.4))), y + (looky > .5 ? 1 : 0), Math.max(1, w / 4 | 0), h - (looky > .5 ? 1 : 0), pc);
  }
  function paint(t) {
    var k = calm ? 0 : t / 1000, i;
    X.clearRect(0, 0, W, H); X.drawImage(sky, 0, 0);
    stars.forEach(function (s) { var on = calm || Math.sin(k * 1.3 + s[2] * 5) > -.55; if (on) { R(X, s[0], s[1], 1, 1, s[3] ? '#9fe6ff' : '#8f86e8'); if (s[3] && Math.sin(k * 1.3 + s[2] * 5) > .8) { R(X, s[0] - 1, s[1], 3, 1, '#5b7fd8'); R(X, s[0], s[1] - 1, 1, 3, '#5b7fd8'); R(X, s[0], s[1], 1, 1, '#fff'); } } });
    /* the moon sleeps until somebody lights a candle */
    var m = mo.s / 64, open = wake > t || (calm && lit), ink = '#1b1450';
    [12.6, 34.6].forEach(function (e) { var ex = Math.round(mo.x + e * m), ew = Math.round(17 * m), ey = Math.round(mo.y + 37 * m); if (open) { R(X, ex + 2, ey - 3, ew - 4, 6, ink); R(X, ex, ey - 1, ew, 3, ink); R(X, ex + ew / 2 - 1 + Math.round(look * 2), ey - 3, 2, 6, '#7ae9ff'); } else { for (var q = 0; q < ew; q++) R(X, ex + q, ey + Math.round(Math.sin(q / (ew - 1) * Math.PI) * 3 * m), 1, Math.max(1, Math.round(1.6 * m)), ink); } });
    X.drawImage(land, 0, 0);
    /* lantern and cat */
    var by = G - 28, bob = calm ? 0 : Math.round(Math.sin(k * 1.7) * .5 + .5), lx = catX + 24, ly = G - 14 + Math.round(calm ? 0 : Math.sin(k * 1.1) * .6);
    glow(lx + 2, ly + 3, 25 + (calm ? 0 : Math.round(Math.sin(k * 7) * .8)), .52, 'rgba(70,200,255,.2)'); glow(lx + 2, ly + 3, 13, .8, 'rgba(120,225,255,.24)');
    for (i = 0; i < 13; i++) { var tx = catX + 5 - (i < 6 ? i * 1.3 : 7.8 + Math.sin(k * 1.4 + i * .35) * (i - 5) / 5), ty = G - 4 - (i < 4 ? 0 : i - 3); R(X, tx - 1, ty, 2, 2, '#a066ff'); if (i < 11) R(X, tx, ty, 2, 2, '#090817'); }
    X.drawImage(cat, catX, by + (bob ? 1 : 0), 22, 28 - (bob ? 1 : 0));
    var blink = !calm && (k % 4.6) > 4.45, cy = by + 6 + (bob ? 1 : 0);
    eye(catX + 4, cy, 5, 4, blink, '#7ae9ff', '#090817'); eye(catX + 13, cy, 5, 4, blink, '#7ae9ff', '#090817');
    R(X, catX + 19, G - 16, 6, 1, '#1b1a45'); R(X, lx, ly - 3, 5, 1, '#7ad9ff'); R(X, lx + 2, ly - 5, 1, 2, '#7ad9ff'); R(X, lx - 1, ly - 2, 7, 1, '#35c3f3'); R(X, lx, ly - 1, 5, 7, '#0d3a5e'); R(X, lx + 1, ly, 3, 5, '#d8f7ff'); R(X, lx + 2, ly + 1, 1, 3, '#fff'); R(X, lx - 1, ly + 6, 7, 1, '#35c3f3');
    /* candles, one for every click, up to seven */
    for (i = 0; i < lit; i++) { var px = Math.round(st.x + [0, -13, 13, -24, 24, -32, 32][i] * Math.min(1, st.w / 76)), f = calm ? 0 : Math.round(Math.sin(k * 9 + i * 2) * .5 + .5); glow(px, G - 5, 14, .6, 'rgba(197,139,255,.26)'); R(X, px - 1, G - 3, 3, 6, '#e6e0ff'); R(X, px + 1, G - 3, 1, 6, '#a99bff'); R(X, px, G - 7 - f, 1, 3 + f, '#fff'); R(X, px - 1, G - 5, 3, 2, '#d9a8ff'); }
  }
  function tick(t) { raf = 0; if (!seen || document.hidden) return; if (t - last > 48) { last = t; paint(t); } raf = requestAnimationFrame(tick); }
  function run() { if (!calm && !raf) raf = requestAnimationFrame(tick); }

  stone.addEventListener('click', function () {
    lit = Math.min(7, lit + 1); wake = performance.now() + 2600;
    $('#lostC').textContent = lit === 1 ? 'You lit a candle for it. The moon noticed.' : lit < 7 ? lit + ' candles. It was only a link.' : 'Seven candles. That is a proper funeral.';
    if (calm) paint(0);
  });
  addEventListener('pointermove', function (e) { var s = stone.getBoundingClientRect(); look = Math.max(-1, Math.min(1, (e.clientX - s.left) / innerWidth * 2.4)); looky = e.clientY / innerHeight; }, { passive: true });
  document.addEventListener('visibilitychange', run);
  new IntersectionObserver(function (en) { seen = en[0].isIntersecting; run(); }).observe(box);
  var rz = 0; new ResizeObserver(function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(size); }).observe(box);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
  size(); run();
})();
