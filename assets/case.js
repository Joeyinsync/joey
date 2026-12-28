/* ═══════════════════════════════════════════════════════════════
   JOEY — what the scrollbar plays on the case pages
   aurora: 14 days of light · crimson: the network without its owner
   site202: the doors · guildstew: the hand and the rail
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, play = window.__play;
  var $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, ease = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }, soft = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  if (!play) return;
  if (calm) document.documentElement.classList.add('calm');

  /* a canvas that only draws while you can see it */
  function stage(cv, draw) {
    var c = cv.getContext('2d'), W = 0, H = 0, d = 1, on = false, raf = 0;
    function size() { d = Math.min(devicePixelRatio || 1, 1.75); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; }
    function loop(t) { raf = 0; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); draw(c, W, H, calm ? 3 : t / 1000); if (on && !calm) raf = requestAnimationFrame(loop); }
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: '80px' }).observe(cv);
    addEventListener('resize', function () { size(); if (calm) loop(0); }, { passive: true }); size(); if (calm) loop(0);
    return { redraw: function () { if (calm) loop(0); } };
  }

  /* ── Aurora ── */
  (function days() {
    var box = $('[data-days]'); if (!box) return;
    var V = [9, 42, 1289, 281, 774, 1021, 683, 1201, 1210, 1910, 935, 1544, 1888, 2508], n = V.length, p = calm ? 1 : 0, now = $('[data-days-now]', box), lab = $('[data-days-lab]', box), li = $$('.days li', box), g = new Array(n).fill(calm ? 1 : 0);
    var rnd = []; for (var i = 0; i < n * 16; i++) rnd.push((Math.sin(i * 91.7) * 43758.5453) % 1);
    stage($('canvas', box), function (c, W, H, t) {
      var small = W < 900, L = small ? 18 : W * .05, base = H * (small ? .77 : .76), max = H * (small ? .40 : .47), cw = (W - L * 2) / n;
      /* ice horizon */
      var hz = c.createLinearGradient(0, base - 2, 0, H); hz.addColorStop(0, 'rgba(10,60,66,.55)'); hz.addColorStop(.25, 'rgba(3,24,30,.78)'); hz.addColorStop(.62, 'rgba(2,14,19,.5)'); hz.addColorStop(1, 'rgba(2,12,17,0)'); c.fillStyle = hz; c.fillRect(0, base, W, H - base);
      c.globalCompositeOperation = 'lighter';
      for (var w = 0; w < n; w++) { var wh = Math.max(7, V[w] / 2508 * max), wx = L + cw * (w + .5), ww = cw * .8, wg = c.createLinearGradient(0, base - wh, 0, base); wg.addColorStop(0, 'rgba(120,200,255,0)'); wg.addColorStop(1, 'rgba(90,230,225,.26)'); c.fillStyle = wg; c.fillRect(wx - ww / 2, base - wh, ww, wh); c.fillStyle = 'rgba(150,225,255,.2)'; c.fillRect(wx - ww / 2, base - wh, ww, 1.5); }
      for (var i = 0; i < n; i++) {
        var want = ease(p * (n + 1.4) - i); g[i] += (want - g[i]) * .12; if (g[i] < .004) continue;
        var h = Math.max(7, V[i] / 2508 * max) * g[i], x = L + cw * (i + .5), rays = small ? 5 : 13, sp = cw * (small ? .74 : .80) / rays, f = i / (n - 1), col = [Math.round(22 + f * 60), Math.round(236 - f * 40), Math.round(192 + f * 58)];
        li[i].style.setProperty('--h', h);
        for (var r = 0; r < rays; r++) {
          var q = rnd[i * 16 + r], wob = .80 + .20 * Math.sin(t * (.7 + Math.abs(q)) + r * 1.3 + i * 2) , hh = h * (.72 + .28 * Math.abs(q)) * wob + 5, rx = x + (r - (rays - 1) / 2) * sp + Math.sin(t * .5 + r * .5 + i) * sp * .5;
          var a = .5 + .4 * Math.abs(Math.sin(t * .9 + r * 2.1 + i)), gr = c.createLinearGradient(0, base - hh, 0, base);
          gr.addColorStop(0, 'rgba(110,90,255,0)'); gr.addColorStop(.28, 'rgba(' + [col[0] + 40, col[1] - 50, 255] + ',' + a * .34 + ')'); gr.addColorStop(.75, 'rgba(' + col + ',' + a * .72 + ')'); gr.addColorStop(1, 'rgba(210,255,246,' + a + ')');
          c.fillStyle = gr; c.fillRect(rx - sp * .62, base - hh, sp * 1.24, hh);
          var rf = c.createLinearGradient(0, base, 0, base + hh * .55); rf.addColorStop(0, 'rgba(' + col + ',' + a * .34 + ')'); rf.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = rf; c.fillRect(rx - sp * .62 + Math.sin(t * 2 + r) * 2, base, sp * 1.24, hh * .55);
        }
        var gl = c.createRadialGradient(x, base, 0, x, base, cw * 1.3); gl.addColorStop(0, 'rgba(120,255,232,' + .42 * g[i] + ')'); gl.addColorStop(1, 'rgba(22,224,192,0)'); c.fillStyle = gl; c.fillRect(x - cw * 1.3, base - cw * 1.3, cw * 2.6, cw * 2.6);
      }
      c.globalCompositeOperation = 'source-over'; var ln = c.createLinearGradient(0, 0, W, 0); ln.addColorStop(0, 'rgba(200,255,246,0)'); ln.addColorStop(.08, 'rgba(200,255,246,.7)'); ln.addColorStop(.92, 'rgba(200,255,246,.7)'); ln.addColorStop(1, 'rgba(200,255,246,0)'); c.fillStyle = ln; c.fillRect(0, base - .5, W, 1);
      c.globalCompositeOperation = 'destination-out'; var end = c.createLinearGradient(0, H * .86, 0, H); end.addColorStop(0, 'rgba(0,0,0,0)'); end.addColorStop(1, '#000'); c.fillStyle = end; c.fillRect(0, H * .86, W, H * .14); c.globalCompositeOperation = 'source-over';
    });
    function upd(v) { p = v; var k = clamp(Math.floor(v * (n + .9)), 0, n - 1); li.forEach(function (e, i) { e.classList.toggle('on', v * (n + 1.4) - i > .35); }); now.textContent = V[k].toLocaleString('en-US'); lab.textContent = 'messages on day ' + (k + 1); }
    if (calm) upd(1); else play(box, function (v) { upd(clamp(.10 + v * 1.04, 0, 1)); });
  })();

  /* ── Crimson ── */
  (function net() {
    var box = $('[data-net7]'); if (!box) return;
    var p = calm ? 1 : 0, steps = $$('.term-s>div', box), N = 132, M = [], heads = [{ n: 'Moderation', a: -2.4 }, { n: 'Events', a: -.25 }, { n: 'Recruiting', a: 1.55 }], i;
    function r(k) { var x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); }
    for (i = 0; i < N; i++) { var h = i % 3, a = r(i) * 6.283, R = .13 + Math.sqrt(r(i + 200)) * .30; M.push({ h: h, ax: Math.cos(a) * R, ay: Math.sin(a) * R, bx: Math.cos(i / N * 6.283 * 3.02) * (.50 + r(i + 400) * .50), by: Math.sin(i / N * 6.283 * 3.02) * (.50 + r(i + 400) * .50), s: r(i + 600) }); }
    function poly(c, x, y, s, k) { c.beginPath(); for (var j = 0; j < k; j++) c[j ? 'lineTo' : 'moveTo'](x + Math.cos(j / k * 6.283 - 1.571) * s, y + Math.sin(j / k * 6.283 - 1.571) * s); c.closePath(); }
    stage($('canvas', box), function (c, W, H, t) {
      var small = W < 900, cx = small ? W * .5 : W * .665, cy = small ? H * .358 : H * .54, U = small ? Math.min(W * .46, H * .205) : Math.min(W * .30, H * .40);
      var k = soft((p - .30) / .24), gone = soft((p - .64) / .12), dead = 0;
      var hx = heads.map(function (h) { return [cx + Math.cos(h.a) * U * .66 * k, cy + Math.sin(h.a) * U * .66 * k]; });
      c.lineWidth = 1;
      M.forEach(function (m, i) {
        var x0 = cx + m.bx * U * 1.06, y0 = cy + m.by * U * 1.0, x1 = hx[m.h][0] + m.ax * U * 1.05, y1 = hx[m.h][1] + m.ay * U * 1.05, x = x0 + (x1 - x0) * k + Math.sin(t * .8 + i) * 3, y = y0 + (y1 - y0) * k + Math.cos(t * .7 + i * 2) * 3; m.x = x; m.y = y;
        var ox = cx + (hx[m.h][0] - cx) * k, oy = cy + (hx[m.h][1] - cy) * k; c.strokeStyle = 'rgba(255,47,69,' + (.16 + .10 * k) + ')'; c.beginPath(); c.moveTo(ox, oy); c.lineTo(x, y); c.stroke();
        var q = (t * (.34 + m.s * .3) + m.s * 7) % 1, dir = m.s > .5 ? q : 1 - q; c.fillStyle = 'rgba(255,190,196,' + (.9 * Math.sin(q * 3.14)) + ')'; c.fillRect(ox + (x - ox) * dir - 1.2, oy + (y - oy) * dir - 1.2, 2.6, 2.6);
      });
      if (k > .02) {
        c.lineWidth = 2; hx.forEach(function (h, i) { var g = hx[(i + 1) % 3]; c.strokeStyle = 'rgba(255,120,132,' + (.75 * k) + ')'; c.beginPath(); c.moveTo(h[0], h[1]); c.lineTo(g[0], g[1]); c.stroke(); for (var j = 0; j < 3; j++) { var q = (t * .26 + j / 3) % 1; c.fillStyle = 'rgba(255,240,240,' + k + ')'; c.beginPath(); c.arc(h[0] + (g[0] - h[0]) * q, h[1] + (g[1] - h[1]) * q, 3, 0, 7); c.fill(); }
          if (gone < 1) { c.setLineDash([5, 7]); c.strokeStyle = 'rgba(255,255,255,' + (.4 * k * (1 - gone)) + ')'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(h[0], h[1]); c.stroke(); c.setLineDash([]); } });
      }
      M.forEach(function (m) { c.fillStyle = m.s > .8 ? '#ffd9dc' : '#ff4a5d'; c.beginPath(); c.arc(m.x, m.y, 2.4 + m.s * 1.8, 0, 7); c.fill(); });
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (k > .02) heads.forEach(function (h, i) { var s = (small ? 25 : 40) * k * (1 + .05 * Math.sin(t * 2 + i)); c.shadowColor = '#ff1f3a'; c.shadowBlur = 26; c.fillStyle = '#c5102a'; poly(c, hx[i][0], hx[i][1], s, 6); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#ffd5d9'; c.lineWidth = 2; c.stroke(); c.font = '800 ' + (small ? 17 : 25) + 'px "Big Shoulders Stencil"'; c.lineWidth = 6; c.strokeStyle = 'rgba(12,0,3,.9)'; var ly = hx[i][1] + s + (small ? 13 : 20); c.globalAlpha = k; c.strokeText(h.n.toUpperCase(), hx[i][0], ly); c.fillStyle = '#fff'; c.fillText(h.n.toUpperCase(), hx[i][0], ly); c.globalAlpha = 1; });
      /* the owner */
      var os = (small ? 32 : 52) * (1 - gone), heat = (1 - k) * (.5 + .5 * Math.sin(t * 6));
      if (os > 1) { c.save(); c.translate(cx + gone * U * .5, cy - gone * U * 1.4); c.globalAlpha = 1 - gone; c.shadowColor = '#ff1f3a'; c.shadowBlur = 40 + heat * 60; c.fillStyle = '#fff'; poly(c, 0, 0, os, 4); c.fill(); c.shadowBlur = 0; c.fillStyle = '#b00d24'; c.font = '900 ' + (small ? 17 : 27) + 'px "Big Shoulders Stencil"'; c.fillText(k > .5 ? 'ME' : 'OWNER', 0, 1); c.restore(); }
      if (gone > .3) { c.globalAlpha = (gone - .3) / .7 * .9; c.setLineDash([4, 6]); c.strokeStyle = '#ff7d89'; c.lineWidth = 1.5; poly(c, cx, cy, small ? 30 : 50, 4); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    });
    function upd(v) { p = v; var k = v < .30 ? 0 : v < .64 ? 1 : 2; steps.forEach(function (e, i) { e.classList.toggle('on', i === k); }); }
    if (calm) upd(1); else play(box, upd);
  })();

  /* ── Site-202 ── */
  (function gate() {
    var box = $('[data-gate]'); if (!box) return;
    var P = calm ? 1 : 0, crowd = [], msg = [], i;
    function r(k) { var x = Math.sin(k * 91.3) * 43758.5453; return x - Math.floor(x); }
    for (i = 0; i < 100; i++) { var row = Math.floor(i / 10), col = i % 10; crowd.push({ z: .60 + row * .155 * (1 + row * .11) + r(i) * .06, x: ((col + .5 + (row % 2) * .5) / 10.5 - .5) * 1.72 + (r(i + 300) - .5) * .05, s: .9 + r(i + 60) * .2, w: r(i + 200) }); }
    crowd.sort(function (a, b) { return b.z - a.z; });
    for (i = 0; i < 260; i++) msg.push({ a: r(i) * 6.283, d: .5 + r(i + 400) * .7, o: r(i + 800), v: .16 + r(i + 900) * .3, w: r(i + 50) > .72 });
    stage($('canvas', box), function (c, W, H, t) {
      if (P < .33 && !calm) return;
      var cx = W / 2, cy = H * .49, U = H * .62, fl = soft((P - .44) / .08) * (1 - soft((P - .80) / .08)), k = calm ? 1 : soft((P - .50) / .38);
      if (fl > .01) { c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        msg.forEach(function (m) { var q = (m.o + t * m.v) % 1, z = 3.6 - q * 3.3, z2 = z + .16, x = Math.cos(m.a) * m.d, y = Math.sin(m.a) * m.d * .62, al = fl * Math.sin(q * 3.14) * .75; c.strokeStyle = (m.w ? 'rgba(255,196,64,' : 'rgba(140,238,250,') + al + ')'; c.lineWidth = Math.min(5, 2.1 / z); c.beginPath(); c.moveTo(cx + x * U / z, cy + y * U / z); c.lineTo(cx + x * U / z2, cy + y * U / z2); c.stroke(); });
        c.globalCompositeOperation = 'source-over'; }
      crowd.forEach(function (m, i) {
        var n = (crowd.length - 1 - i) / crowd.length, a = clamp((k - (1 - n) * .8) / .2, 0, 1); if (a <= 0) return;
var x = cx + m.x * H * .30 / m.z + 0, y = cy + H * .176 / m.z, h = H * .150 / m.z * m.s, b = h * .135, far = clamp((m.z - .6) / 2.2, 0, 1), sway = Math.sin(t * .9 + m.w * 20) * h * .006;
        c.globalAlpha = a; c.save(); c.translate(x + sway, y);
        var g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, 'rgb(' + [14 + far * 40, 36 + far * 76, 44 + far * 86].map(Math.round) + ')'); g.addColorStop(.55, 'rgb(' + [5 + far * 20, 15 + far * 40, 19 + far * 46].map(Math.round) + ')'); g.addColorStop(1, 'rgb(3,10,13)'); c.fillStyle = g;
        c.beginPath(); c.moveTo(-b * .62, 0); c.lineTo(-b * .78, -h * .42); c.lineTo(-b * 1.12, -h * .46); c.lineTo(-b * 1.06, -h * .74); c.quadraticCurveTo(-b * .95, -h * .82, -b * .3, -h * .845); c.lineTo(b * .3, -h * .845); c.quadraticCurveTo(b * .95, -h * .82, b * 1.06, -h * .74); c.lineTo(b * 1.12, -h * .46); c.lineTo(b * .78, -h * .42); c.lineTo(b * .62, 0); c.closePath(); c.fill();
        c.beginPath(); c.ellipse(0, -h * .925, h * .056, h * .073, 0, 0, 7); c.fill();
        c.lineWidth = Math.max(.7, h * .008); c.strokeStyle = m.w > .82 ? 'rgba(255,200,90,.95)' : 'rgba(170,244,255,.8)';
        c.beginPath(); c.arc(0, -h * .925, h * .066, 3.5, 5.9); c.stroke(); c.beginPath(); c.moveTo(-b * 1.02, -h * .75); c.quadraticCurveTo(-b * .93, -h * .82, -b * .34, -h * .845); c.moveTo(b * .34, -h * .845); c.quadraticCurveTo(b * .93, -h * .82, b * 1.02, -h * .75); c.stroke(); c.restore(); c.globalAlpha = 1;
      });
      if (k > 0) { var gr = c.createLinearGradient(0, H * .7, 0, H); gr.addColorStop(0, 'rgba(4,14,18,0)'); gr.addColorStop(1, 'rgba(4,14,18,.9)'); c.fillStyle = gr; c.fillRect(0, H * .7, W, H * .3); }
    });
    var g = $('.gate', box), t = $$('.gate-t>div', box), li = $$('.camp7 li', box), num = $('[data-gate-n]', box), at = [[.0, .16], [.16, .34], [.34, .46], [.46, .82], [.82, 2]], lit = [.02, .08, .16, .36, .48, .82];
    function upd(v) {
      P = v; var o = soft((v - .34) / .16); g.style.setProperty('--o', o.toFixed(4)); g.style.setProperty('--p', v.toFixed(3));
      t.forEach(function (e, i) { e.classList.toggle('on', v >= at[i][0] && v < at[i][1]); }); li.forEach(function (e, i) { e.classList.toggle('on', v >= lit[i]); });
      var k = ease((v - .47) / .24); num.textContent = k >= 1 ? '4,000+' : Math.round(k * 4000).toLocaleString('en-US');
    }
    if (calm) { upd(1); return; } upd(0); play(box, upd);
  })();

  /* ── Guildstew ── */
  (function hand() {
    var box = $('[data-hand]'); if (!box) return;
    var c = $$('.tc', box), n = c.length;
    function upd(v) {
      var small = innerWidth < 900, area = $('.hand-c', box), W = area.clientWidth, H = area.clientHeight;
      c.forEach(function (e, i) {
        var k = soft(v * (n + 1.2) / 1.0 - i * .95), m = i - (n - 1) / 2, x, y, r;
        if (small) { var row = i < 2 ? 0 : i < 4 ? 1 : 2; x = i === 4 ? 0 : (i % 2 ? .245 : -.245) * W; y = (row - 1) * H * .335; r = i === 4 ? 0 : i % 2 ? 4 : -4; } else { x = m * Math.min(W * .202, 292); y = m * m * 13 - 14; r = m * 4; }
        var sx = i * 3 - 6, sy = H * .5 + e.offsetHeight * .22;
        e.style.zIndex = k > .5 ? 10 + i : 9 - i;
        e.style.transform = 'translate3d(' + (sx + (x - sx) * k) + 'px,' + (sy + (y - sy) * k - Math.sin(k * 3.14) * H * .16) + 'px,' + Math.sin(k * 3.14) * 240 + 'px) rotateZ(' + (r * k) + 'deg) rotateY(' + (180 * (1 - k)) + 'deg)';
      });
    }
    addEventListener('resize', function () { if (calm) upd(1); }, { passive: true });
    if (calm) upd(1); else { upd(0); play(box, function (v) { upd(clamp(v * 1.18, 0, 1)); }); }
  })();
  (function rail() {
    $$('[data-rail]').forEach(function (b) {
      var rl = $$('.rl', b); if (calm) return;
      play(b, function (p) { rl.forEach(function (r, i) { var over = r.scrollWidth - innerWidth * 1.0; r.style.transform = 'translate3d(' + (i % 2 ? -(1 - p) * over : -p * over) + 'px,0,0)'; }); }, 'pass');
    });
  })();
})();
