/* Nobody Reads #rules: a paper city at night. You ride down the towers while the week passes and the sky gets lighter.
   Everything is drawn here. No storage, no network. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, V = '#a855f7', C = '#35c3f3', W0 = '#f1effc', K = '#07061c', RED = '#ff3b4e';
  var cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.className = 'rv7'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild);
  var W, H, D, PH, lay = [], dotV, dotC, ping = 0, bub = [], sparks = [], nextFw = 0, week = $('#week');
  var SAY = ['my goblin has two heads. is that a feature', 'Why is everyone called Greg?', 'the goblin replied before i spoke. he KNOWS', 'Too quiet. I\u2019m going to have a look.', 'there IS a free gift card. rule 2 is lying to you', '?', '\u2026', '!', '\u2026', '?', '\u2026'];
  function h(a, b, c) { var n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - Math.floor(n); }
  function mix(a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  function dots(col) { var g = 14, c = document.createElement('canvas'), y = c.getContext('2d'); c.width = Math.ceil(W / g) * g + g; c.height = H + 60; y.fillStyle = col; for (var j = 0; j * g < c.height; j++) for (var i = 0; i * g < c.width; i++) { var u = i * g / W, v = j * g / H, r = (Math.sin(u * 7 + v * 3) * .5 + .5) * .55 + v * .65; r = Math.max(0, r - .25) * g * .62; if (r > .6) { y.beginPath(); y.arc(i * g + (j % 2) * g / 2, j * g, r, 0, 7); y.fill(); } } return c; }
  function build() {
    D = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; PH = document.documentElement.scrollHeight; cv.width = W * D; cv.height = H * D; cv.style.width = W + 'px'; cv.style.height = H + 'px'; dotV = dots('rgba(140,70,255,.5)'); dotC = dots('rgba(40,170,240,.34)');
    lay = [[.10, 92, .50, '#17124a', null, .5], [.24, 128, .60, '#110d38', null, .75], [.46, 190, .72, '#0a0824', W0, 1]].map(function (l, k) { var o = { s: l[0], top: l[2], col: l[3], line: l[4], a: l[5], k: k, b: [] }, px = -40, i = 0; while (px < W + 40) { var w = l[1] * (.7 + h(i, k, 1) * .8) * (W < 700 ? .72 : 1); o.b.push({ x: px, w: w, r: h(i, k, 2), t: h(i, k, 3), i: i }); px += w + (k === 2 ? 90 + h(i, k, 4) * (W < 700 ? 90 : 330) : k ? 30 + h(i, k, 4) * 190 : 8 + h(i, k, 4) * 90); i++; } return o; });
    /* messages only fall beside the page, never behind a card: where there is no margin there is no message */
    var col = $('.nr-media'), cs = col && getComputedStyle(col), side = col ? col.getBoundingClientRect().left + parseFloat(cs.paddingLeft) : 0;
    bub = SAY.map(function (t, i) { var small = t.length < 2, right = i % 2, need = small ? 96 : 236, c = side / 2 + (h(i, 5, 5) - .5) * Math.max(0, side - need); return { t: t, s: small, no: side < need, x: (right ? W - c : c) / W, y: (i + h(i, 2, 9) * .5) / SAY.length * 1.5, v: .026, r: (h(i, 4, 9) - .5) * .2, f: .24 }; });
  }
  function person(px, py, s, i, t) { var c = i % 3 === 0 ? V : i % 3 === 1 ? C : K, up = Math.sin(t * 5 + i) > .2; x.fillStyle = c; x.beginPath(); x.moveTo(px - s * .5, py); x.lineTo(px - s * .3, py - s * .9); x.lineTo(px + s * .3, py - s * .9); x.lineTo(px + s * .5, py); x.fill(); x.lineWidth = Math.max(1.5, s * .13); x.strokeStyle = c; x.beginPath(); x.moveTo(px + s * .3, py - s * .75); x.lineTo(px + s * .75, py - s * (up ? 1.3 : 1)); x.stroke(); x.fillStyle = W0; x.beginPath(); x.arc(px, py - s * 1.25, s * .42, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(px, py - s * 1.38, s * .43, Math.PI, 0); x.fill(); x.fillStyle = K; x.fillRect(px - s * .18, py - s * 1.25, s * .09, s * .13); x.fillRect(px + s * .1, py - s * 1.25, s * .09, s * .13); }
  function rr(a, b, c, d, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + c, b, a + c, b + d, r); x.arcTo(a + c, b + d, a, b + d, r); x.arcTo(a, b + d, a, b, r); x.arcTo(a, b, a + c, b, r); x.closePath(); }
  function burst(px, py) { var n = 40, col = [V, C, W0, RED][Math.random() * 4 | 0]; for (var i = 0; i < n; i++) { var a = i / n * 6.283, v = 90 + (i % 3) * 70; sparks.push({ x: px, y: py, a: Math.cos(a) * v, b: Math.sin(a) * v, l: 1, c: i % 4 ? col : W0 }); } }
  var last = 0;
  function draw(now, sy) {
    var dt = Math.min(.05, (now - last) / 1000), t = calm ? 1 : now / 1000, p = Math.max(0, Math.min(1, sy / Math.max(1, PH - H))); last = now; x.setTransform(D, 0, 0, D, 0, 0); ping = Math.max(0, ping - dt * .7);
    var q = Math.max(0, (p - .45) / .55), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix([8, 7, 32], [38, 24, 120], q)); g.addColorStop(.6, mix([28, 16, 84], [92, 44, 190], q)); g.addColorStop(1, mix([64, 28, 140], [26, 128, 200], q)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    /* the moon leaves, the sun comes */
    var mr = W < 700 ? 44 : 74, mx = W * (.84 - p * .5), my = H * (W < 700 ? .3 : .24) + p * H * 1.1; x.fillStyle = V; x.beginPath(); x.arc(mx - 7, my + 3, mr, 0, 7); x.fill(); x.fillStyle = C; x.beginPath(); x.arc(mx + 7, my - 3, mr, 0, 7); x.fill(); x.fillStyle = W0; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill(); x.fillStyle = 'rgba(140,130,200,.5)'; [[-.35, -.2, .2], [.3, .25, .26], [-.1, .5, .13]].forEach(function (m) { x.beginPath(); x.arc(mx + m[0] * mr, my + m[1] * mr, m[2] * mr, 0, 7); x.fill(); });
    if (p > .7) { var sx = W * .8, sY = H * (1.5 - (p - .7) * 3.4); x.fillStyle = '#fff6d8'; x.beginPath(); x.arc(sx, sY, mr * 1.2, 0, 7); x.fill(); }
    x.globalAlpha = .75; x.drawImage(dotV, -((sy * .03) % 14), -((sy * .05) % 28)); x.drawImage(dotC, -((sy * .03 + 6) % 14) - (ping * 10), -((sy * .05 + 5) % 28)); x.globalAlpha = 1;
    lay.forEach(function (l) {
      l.b.forEach(function (b) {
        var roof = H * l.top + (b.r - .5) * H * .34 - sy * l.s, ww = l.k === 2 ? 34 : l.k === 1 ? 22 : 14, wh = ww * 1.3, gap = ww * .62, cols = Math.max(1, Math.floor((b.w - gap) / (ww + gap))), ox = (b.w - cols * (ww + gap) + gap) / 2, y0 = Math.max(-20, roof);
        if (roof > H + 40) return;
        if (l.line) { x.fillStyle = l.line; x.fillRect(b.x - 4, roof - 4, b.w + 8, H - roof + 8); }
        x.fillStyle = l.col; x.fillRect(b.x, y0, b.w, H - y0 + 4);
        if (roof > -120) { /* roofs */ var kind = b.t * 4 | 0; if (l.line) { x.fillStyle = l.line; if (kind === 0) x.fillRect(b.x + b.w * .3 - 4, roof - 44, b.w * .24 + 8, 44); } x.fillStyle = l.col; if (kind === 0) x.fillRect(b.x + b.w * .3, roof - 40, b.w * .24, 44); if (kind === 1) { x.fillStyle = l.line || l.col; x.fillRect(b.x + b.w * .5, roof - 62, 3, 62); x.fillStyle = Math.sin(t * 3 + b.i) > 0 ? RED : '#5a1430'; x.beginPath(); x.arc(b.x + b.w * .5 + 1.5, roof - 64, 5, 0, 7); x.fill(); } if (kind === 2 && l.k) person(b.x + b.w * .5, roof - (l.line ? 3 : 0), l.k === 2 ? 26 : 16, b.i, t); }
        var first = Math.max(0, Math.floor((-roof - gap - wh) / (wh + gap))), rows = Math.ceil(H / (wh + gap)) + 2;
        for (var r = first; r < first + rows; r++) { var wy = roof + gap * 1.2 + r * (wh + gap); if (wy > H) break; for (var c = 0; c < cols; c++) {
          var k = h(b.i * 7 + l.k, r, c), on = k > .56 && Math.sin(t * .22 * (calm ? 0 : 1) + k * 90) > -.72, wx = b.x + ox + c * (ww + gap), all = ping > .02 && k < ping * 1.6;
          x.fillStyle = all ? (k > .5 ? W0 : RED) : on ? (k > .95 ? W0 : k > .75 ? V : C) : l.k === 2 ? '#1a1548' : l.k === 1 ? '#1d1753' : '#221b60'; x.globalAlpha = on || all ? l.a : .9; x.fillRect(wx, wy, ww, wh); x.globalAlpha = 1;
          if (l.k === 2 && (on || all) && h(b.i, r, c + 40) > .45) { x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip(); x.globalAlpha = 1; person(wx + ww / 2, wy + wh + 3, 17, b.i + r + c, all ? t * 3 : t); x.restore(); }
          if (l.k === 2) { x.fillStyle = l.col; x.fillRect(wx + ww / 2 - 1.5, wy, 3, on || all ? 0 : wh); }
        } }
      });
      if (l.k < 2) { x.fillStyle = l.k ? 'rgba(30,16,90,.12)' : 'rgba(70,36,170,.14)'; x.fillRect(0, 0, W, H); }
    });
    /* messages fall past the windows */
    bub.forEach(function (b, i) {
      if (b.no) return; var y = ((b.y + t * b.v * (calm ? 0 : 1) - sy * b.f / H) % 1.5 + 1.5) % 1.5 * H - H * .22, px = b.x * W; x.save(); x.translate(px, y); x.rotate(b.r + Math.sin(t * .8 + i) * .05 + (ping ? Math.sin(t * 50 + i) * .1 * ping : 0)); x.font = (b.s ? '800 30px' : '600 17px') + ' "Shantell Sans",sans-serif'; var lines = [], ln = ''; if (b.s) lines = [b.t]; else b.t.split(' ').forEach(function (w) { if ((ln + w).length > 18) { lines.push(ln.trim()); ln = ''; } ln += w + ' '; }); if (ln) lines.push(ln.trim());
      var bw = b.s ? 62 : Math.max.apply(0, lines.map(function (q2) { return x.measureText(q2).width; })) + 34, bh = b.s ? 50 : lines.length * 22 + 24; [[V, -5, 4], [C, 5, -3], [W0, 0, 0]].forEach(function (z) { x.fillStyle = z[0]; rr(z[1] - bw / 2, z[2] - bh / 2, bw, bh, 15); x.fill(); x.beginPath(); x.moveTo(z[1] - bw / 4, z[2] + bh / 2 - 2); x.lineTo(z[1] - bw / 4 - 5, z[2] + bh / 2 + 17); x.lineTo(z[1] - bw / 4 + 18, z[2] + bh / 2 - 2); x.fill(); }); x.fillStyle = K; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach(function (q2, n) { x.fillText(q2, 0, (n - (lines.length - 1) / 2) * 22 + 1); }); x.restore();
    });
    /* launch night */
    if (!calm && week) { var wr = week.getBoundingClientRect(), live = wr.top < H * .3 && wr.bottom > 0 || p > .97; if (live && now > nextFw && sparks.length < 260) { nextFw = now + 520 + Math.random() * 700; burst(W * (Math.random() < .5 ? .02 + Math.random() * .16 : .82 + Math.random() * .16), H * (.14 + Math.random() * .4)); } }
    sparks = sparks.filter(function (s) { s.l -= dt * .75; s.x += s.a * dt; s.y += s.b * dt; s.a *= .975; s.b = s.b * .975 + 60 * dt; if (s.l <= 0) return false; x.fillStyle = s.c; x.beginPath(); x.arc(s.x, s.y, 6 * s.l, 0, 7); x.fill(); return true; });
  }
  var lastY = -1; function loop(t) { requestAnimationFrame(loop); if (document.hidden) return; var sy = scrollY; if (Math.abs(sy - lastY) < .3 && t - last < 32) return; lastY = sy; draw(t, sy); }
  build(); if (calm) { draw(1000, scrollY); addEventListener('scroll', function () { draw(1000, scrollY); }, { passive: true }); } else requestAnimationFrame(loop);
  var to = 0; new ResizeObserver(function () { clearTimeout(to); to = setTimeout(function () { if (innerWidth !== W || Math.abs(innerHeight - H) > 120) { build(); if (calm) draw(1000, scrollY); } else PH = document.documentElement.scrollHeight; }, 200); }).observe(document.body);

  /* one ping wakes the whole city */
  $$('[data-press]').forEach(function (b) { b.addEventListener('click', function () { ping = 1; document.body.classList.remove('pinged'); void document.body.offsetWidth; if (!calm) document.body.classList.add('pinged'); if (calm) draw(1000, scrollY); }); });

  /* the cat looks at you, slowly */
  var cats = $$('.kat .e'); if (cats.length && !calm) addEventListener('pointermove', function (e) { cats.forEach(function (g) { var r = g.ownerSVGElement.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, d = Math.max(1, Math.hypot(dx, dy)); g.style.transform = 'translate(' + (dx / d * 6).toFixed(1) + 'px,' + (dy / d * 3).toFixed(1) + 'px)'; }); }, { passive: true });

  /* the week: days are crossed off while you read them */
  var days = $$('.wk7 li'); function cross() { if (!days.length) return; var vh = innerHeight; days.forEach(function (d, i) { var r = d.getBoundingClientRect(), p = (vh * .86 - r.top) / (vh * .62) * 7 - (innerWidth > 1000 ? i : 0); d.classList.toggle('x', p > 1 && i < 6); }); }
  addEventListener('scroll', cross, { passive: true }); cross();
})();
