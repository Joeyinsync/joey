/* The Internet Graveyard: the page is a hill you walk down. Moon, gate, terraces of graves, soil, cellar.
   Drawn here pixel by pixel. No storage, no network, no pictures loaded. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
  function rng(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

  var DARK = { gt: '#2b3a6e', g: '#18224a', e: '#10163a', e2: '#0c1130', st: '#2f3869', hi: '#4a569a', lo: '#1c2248', ink: '#141939', wood: '#1a1a3c', tree: '#0a0d26', far: '#151c44', iron: '#0a0d28', wax: '#5d5f93', s1: '#1b1326', s2: '#221830', s3: '#150e1f', bone: '#5a5071', junk: '#3f3a63', junk2: '#2a2647', b1: '#0f2523', b2: '#0a1918', b3: '#163430' };
  var LIT = { gt: '#b0b04a', g: '#6b7a38', e: '#4a3a26', e2: '#3b2c1e', st: '#a48f7c', hi: '#f2d8a4', lo: '#6c574a', ink: '#3b2a24', wood: '#7a4d2b', tree: '#3a261c', far: '#4b4150', iron: '#3c2c2a', wax: '#fff0c8', s1: '#7a4c2d', s2: '#8b5934', s3: '#613a22', bone: '#f0dfbb', junk: '#c7a878', junk2: '#7d6148', b1: '#3a8a68', b2: '#1c4d3d', b3: '#66c493' };

  function R(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function shape(c, x, y, rows, map) { for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var f = map[rows[j][i]]; if (f) { c.fillStyle = f; c.fillRect(x + i, y + j, 1, 1); } } }

  /* ── tombstones: some are stones, some are the things people used ── */
  function plinth(c, P, x, g, w) { R(c, x - w / 2, g - 4, w, 4, P.st); R(c, x - w / 2, g - 4, w, 1, P.hi); R(c, x + w / 2 - 2, g - 3, 2, 3, P.lo); }
  var STONES = [
    function (c, P, x, g) { R(c, x - 11, g - 28, 22, 28, P.st); R(c, x - 9, g - 31, 18, 3, P.st); R(c, x - 6, g - 33, 12, 2, P.st); R(c, x - 6, g - 34, 12, 1, P.hi); R(c, x - 11, g - 28, 1, 28, P.hi); R(c, x + 9, g - 28, 2, 28, P.lo); R(c, x - 6, g - 24, 12, 2, P.ink); R(c, x - 6, g - 19, 9, 1, P.ink); R(c, x - 6, g - 16, 11, 1, P.ink); },
    function (c, P, x, g) { plinth(c, P, x, g, 18); R(c, x - 3, g - 36, 6, 32, P.st); R(c, x - 10, g - 28, 20, 6, P.st); R(c, x - 10, g - 28, 20, 1, P.hi); R(c, x - 3, g - 36, 6, 1, P.hi); R(c, x + 2, g - 22, 1, 18, P.lo); R(c, x + 9, g - 27, 1, 5, P.lo); },
    function (c, P, x, g) { plinth(c, P, x, g, 30); R(c, x - 17, g - 31, 34, 27, P.st); R(c, x - 17, g - 31, 34, 6, P.hi); R(c, x + 11, g - 29, 3, 3, P.ink); R(c, x + 6, g - 29, 3, 3, P.ink); R(c, x - 14, g - 22, 28, 15, P.lo); R(c, x - 11, g - 19, 14, 1, P.ink); R(c, x - 11, g - 16, 20, 1, P.ink); R(c, x - 11, g - 13, 9, 1, P.ink); R(c, x + 15, g - 25, 2, 21, P.lo); },
    function (c, P, x, g) { plinth(c, P, x, g, 24); R(c, x - 4, g - 8, 8, 4, P.lo); R(c, x - 14, g - 31, 28, 23, P.st); R(c, x - 14, g - 31, 28, 1, P.hi); R(c, x - 11, g - 28, 22, 16, P.ink); R(c, x - 6, g - 24, 2, 3, P.st); R(c, x + 3, g - 24, 2, 3, P.st); R(c, x - 5, g - 17, 9, 1, P.st); R(c, x - 6, g - 16, 1, 1, P.st); R(c, x + 4, g - 16, 1, 1, P.st); R(c, x + 12, g - 30, 2, 22, P.lo); },
    function (c, P, x, g) { R(c, x - 14, g - 27, 11, 4, P.st); R(c, x - 14, g - 24, 28, 24, P.st); R(c, x - 14, g - 24, 28, 1, P.hi); R(c, x - 14, g - 27, 11, 1, P.hi); R(c, x + 12, g - 23, 2, 23, P.lo); R(c, x - 8, g - 16, 14, 1, P.ink); R(c, x - 8, g - 13, 10, 1, P.ink); },
    function (c, P, x, g) { R(c, x - 13, g - 28, 26, 28, P.st); R(c, x - 13, g - 28, 26, 1, P.hi); R(c, x - 13, g - 28, 1, 28, P.hi); R(c, x - 6, g - 28, 13, 9, P.lo); R(c, x + 2, g - 26, 3, 6, P.ink); R(c, x - 9, g - 15, 18, 15, P.hi); R(c, x - 6, g - 11, 12, 1, P.ink); R(c, x - 6, g - 8, 9, 1, P.ink); R(c, x + 11, g - 27, 2, 27, P.lo); },
    function (c, P, x, g) { plinth(c, P, x, g, 20); for (var i = 0; i < 36; i++) { var w = 6 + i * .17; R(c, x - w, g - 40 + i, w * 2, 1, P.st); R(c, x + w - 2, g - 40 + i, 2, 1, P.lo); R(c, x - w, g - 40 + i, 1, 1, P.hi); } R(c, x - 3, g - 44, 6, 4, P.hi); R(c, x - 3, g - 26, 6, 1, P.ink); R(c, x - 3, g - 22, 6, 1, P.ink); },
    function (c, P, x, g) { plinth(c, P, x, g, 18); R(c, x - 8, g - 36, 16, 32, P.st); R(c, x - 8, g - 36, 16, 1, P.hi); R(c, x - 6, g - 32, 12, 13, P.ink); for (var i = 0; i < 9; i++) R(c, x - 5 + (i % 3) * 4, g - 16 + (i / 3 | 0) * 3, 2, 2, P.lo); R(c, x + 6, g - 35, 2, 31, P.lo); },
    function (c, P, x, g) { plinth(c, P, x, g, 22); R(c, x - 9, g - 34, 18, 3, P.hi); R(c, x - 9, g - 7, 18, 3, P.st); for (var i = 0; i < 12; i++) { var w = Math.max(1, 7 - i * .55); R(c, x - w, g - 31 + i, w * 2, 1, i > 6 ? P.hi : P.lo); R(c, x - w, g - 8 - i, w * 2, 1, i < 5 ? P.hi : P.lo); } },
    function (c, P, x, g) { plinth(c, P, x, g, 24); for (var i = 0; i < 19; i++) { R(c, x - 7, g - 33 + i, Math.min(i + 1, 14), 1, P.st); R(c, x - 7, g - 33 + i, 1, 1, P.hi); R(c, x - 7 + Math.min(i, 13), g - 33 + i, 1, 1, P.lo); } R(c, x - 2, g - 15, 4, 6, P.st); R(c, x, g - 10, 4, 6, P.st); R(c, x + 2, g - 15, 1, 11, P.lo); }
  ];
  function tree(c, P, x, g, s, r) {
    function br(px, py, a, l, w) {
      for (var i = 0; i < l; i++) { px += Math.cos(a); py += Math.sin(a); a += (r() - .5) * .16; R(c, px - w / 2, py, Math.max(1, w), Math.max(1, w * .8), P.tree); }
      if (l > 5) { br(px, py, a - .35 - r() * .4, l * .7, w * .62); br(px, py, a + .3 + r() * .45, l * .66, w * .6); if (r() < .4) br(px, py, a, l * .6, w * .5); }
    }
    br(x, g + 1, -Math.PI / 2, 17 * s, 5 * s);
  }
  function fence(c, P, x0, x1, g) { for (var x = x0; x < x1; x += 7) { R(c, x, g - 19, 2, 19, P.iron); R(c, x - 1, g - 17, 4, 1, P.iron); R(c, x, g - 21, 1, 2, P.iron); } R(c, x0, g - 14, x1 - x0, 1, P.iron); R(c, x0, g - 4, x1 - x0, 1, P.iron); }
  var JUNK = [
    function (c, P, x, y) { R(c, x, y, 16, 16, P.junk); R(c, x + 4, y, 8, 6, P.junk2); R(c, x + 9, y + 1, 2, 4, P.junk); R(c, x + 3, y + 9, 10, 7, P.bone); },
    function (c, P, x, y) { R(c, x + 3, y, 10, 1, P.junk); R(c, x + 1, y + 1, 14, 2, P.junk); R(c, x, y + 3, 16, 9, P.junk); R(c, x + 1, y + 12, 14, 2, P.junk); R(c, x + 3, y + 14, 10, 1, P.junk); R(c, x + 6, y + 6, 4, 3, P.s3); R(c, x + 3, y + 3, 3, 1, P.bone); },
    function (c, P, x, y) { R(c, x, y, 20, 15, P.junk); R(c, x + 2, y + 2, 16, 10, P.s3); R(c, x + 5, y + 15, 10, 3, P.junk2); R(c, x + 6, y + 5, 2, 2, P.bone); R(c, x + 12, y + 5, 2, 2, P.bone); R(c, x + 6, y + 9, 8, 1, P.bone); },
    function (c, P, x, y) { for (var i = 0; i < 12; i++) R(c, x, y + i, Math.min(i + 1, 9), 1, P.bone); R(c, x + 3, y + 11, 3, 5, P.bone); },
    function (c, P, x, y) { R(c, x + 2, y, 9, 8, P.bone); R(c, x + 3, y + 8, 7, 3, P.bone); R(c, x + 4, y + 3, 2, 3, P.s3); R(c, x + 8, y + 3, 2, 3, P.s3); R(c, x + 5, y + 9, 1, 2, P.s3); R(c, x + 7, y + 9, 1, 2, P.s3); },
    function (c, P, x, y) { R(c, x, y, 26, 9, P.junk); R(c, x + 1, y + 1, 24, 7, P.junk2); for (var i = 0; i < 8; i++) { R(c, x + 2 + i * 3, y + 2, 2, 2, P.junk); R(c, x + 2 + i * 3, y + 5, 2, 2, P.junk); } },
    function (c, P, x, y) { R(c, x, y + 1, 26, 2, P.bone); R(c, x - 2, y, 3, 2, P.bone); R(c, x - 2, y + 2, 3, 2, P.bone); R(c, x + 25, y, 3, 2, P.bone); R(c, x + 25, y + 2, 3, 2, P.bone); },
    function (c, P, x, y) { R(c, x, y, 13, 9, P.junk); R(c, x, y, 13, 1, P.bone); R(c, x + 3, y + 3, 7, 4, P.s3); R(c, x + 13, y + 3, 9, 1, P.junk2); R(c, x + 21, y + 3, 1, 7, P.junk2); }
  ];

  var cv = document.createElement('canvas'), X = cv.getContext('2d'); cv.className = 'gv'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild);
  var W, H, px, aw, ah, wh, dk, lt, tmp, TX, sky, flames, lamps, ledges, eyes, yg, ys, yc, mar, lamp, glowW, glowG, PH = 0, yf = 0;

  function lightSprite() { var s = 96, c = mk(s, s), x = c.getContext('2d'), im = x.createImageData(s, s), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (var j = 0; j < s; j++) for (var i = 0; i < s; i++) { var d = Math.hypot(i - s / 2 + .5, j - s / 2 + .5) / (s / 2), v = Math.max(0, 1 - d); v = Math.min(1, v * 1.7); v = Math.floor(v * 5 + B[(j & 3) * 4 + (i & 3)] / 16) / 5; im.data[(j * s + i) * 4 + 3] = Math.min(255, v * 255); im.data[(j * s + i) * 4] = im.data[(j * s + i) * 4 + 1] = im.data[(j * s + i) * 4 + 2] = 255; } x.putImageData(im, 0, 0); return c; }
  function glow(rgb) { var c = mk(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + rgb + ',.75)'); g.addColorStop(.35, 'rgba(' + rgb + ',.24)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }

  function scene(P, first) {
    var c = mk(aw, wh), x = c.getContext('2d'), r = rng(77), step = 118, k = 0, g, i;
    /* terraces */
    for (g = yg; g < ys + 10; g += step, k++) {
      var end = Math.min(wh, g + step + 4);
      R(x, 0, g, aw, end - g, P.e);
      for (i = 0; i < aw; i++) { var t = 2 + ((i * 7 + k * 13) % 5 === 0 ? 2 : 0) + (r() < .3 ? 1 : 0); R(x, i, g - (r() < .16 ? 2 : 0), 1, t + 2, P.gt); R(x, i, g + t, 1, 4 + r() * 5, P.g); }
      for (i = 0; i < aw * .5; i++) R(x, r() * aw, g + 12 + r() * (step - 16), 1 + r() * 4, 1, r() < .5 ? P.e2 : P.g);
      /* the next row far behind, standing on this hill */
      var gn = g + step; if (gn < ys + 10) { for (i = 4; i < aw; i += 13 + r() * 16) { var hh = 9 + r() * 9; if (r() < .7) { R(x, i, gn - hh - 8, 8, hh + 8, P.far); R(x, i + 1, gn - hh - 10, 6, 2, P.far); } else { R(x, i + 3, gn - hh - 14, 2, hh + 14, P.far); R(x, i, gn - hh - 8, 8, 2, P.far); } } }
    }
    k = 0;
    for (g = yg; g < ys - 30; g += step, k++) {
      if (k === 0 || r() < .5) { var fx = r() < .5 ? 0 : aw * .55; fence(x, P, k ? fx : 0, k ? fx + aw * .45 : aw, g); }
      if (k === 0) { /* the gate */ var gx = Math.round(mar > 40 ? aw * .5 : aw * .5); R(x, gx - 34, g - 52, 9, 52, P.st); R(x, gx + 25, g - 52, 9, 52, P.st); R(x, gx - 36, g - 55, 13, 4, P.hi); R(x, gx + 23, g - 55, 13, 4, P.hi); R(x, gx - 34, g - 52, 1, 52, P.hi); for (i = -24; i < 25; i += 6) { var top = 44 + Math.cos(i / 25 * 1.5) * 15; if (Math.abs(i) > 9) R(x, gx + i, g - top, 2, top, P.iron); } for (i = -25; i < 26; i++) R(x, gx + i, g - 44 - Math.cos(i / 25 * 1.5) * 15, 1, 3, P.iron); }
      var spots = [], n = Math.max(1, Math.floor(mar / 40));
      if (mar > 20) for (i = 0; i < n; i++) { spots.push((i + .5) * mar / n + (r() - .5) * 6, aw - (i + .5) * mar / n + (r() - .5) * 6); }
      for (i = mar + 20; i < aw - mar - 14; i += 34 + r() * 26) if (r() < .75 && !(k === 0 && Math.abs(i - aw / 2) < 54)) spots.push(i);
      if (r() < .8) tree(x, P, r() < .5 ? r() * Math.max(18, mar) : aw - r() * Math.max(18, mar), g, .8 + r() * .5, r);
      spots.forEach(function (sx) {
        var ty = Math.floor(r() * STONES.length); STONES[ty](x, P, sx, g + 1);
        var m = 1 + Math.floor(r() * 3), o = r() < .5 ? -1 : 1;
        for (var q = 0; q < m; q++) { var cx = Math.round(sx + o * (11 + q * 5)), chh = 3 + (q * 5 + 2) % 4; R(x, cx, g + 2 - chh, 2, chh, P.wax); if (first) flames.push({ x: cx + 1, y: g + 1 - chh, p: r() * 9, on: 0 }); }
      });
      if (first) ledges.push(g);
    }
    /* the soil, with everything people threw away */
    if (yc > ys) {
      R(x, 0, ys, aw, yc - ys, P.s1);
      for (i = 0; i < aw; i++) { R(x, i, ys - (r() < .2 ? 3 : 1), 1, 4 + r() * 3, P.gt); R(x, i, ys + 3, 1, 5 + r() * 7, P.g); }
      for (var y = ys + 20; y < yc; y += 26 + r() * 22) { var hh2 = 5 + r() * 9, ph = r() * 9; for (i = 0; i < aw; i++) R(x, i, y + Math.sin(i * .035 + ph) * 4, 1, hh2, r() < .97 ? P.s2 : P.s1); }
      for (i = 0; i < aw * (yc - ys) / 190; i++) R(x, r() * aw, ys + 14 + r() * (yc - ys - 16), 1 + r() * 3, 1 + r() * 2, r() < .5 ? P.s3 : P.s2);
      for (i = 0; i < aw / 9; i++) { var rx = r() * aw, ry = ys + 8, rl = 10 + r() * 34; for (var q2 = 0; q2 < rl; q2++) { rx += (r() - .5) * 1.8; R(x, rx, ry + q2, q2 < rl / 2 ? 2 : 1, 1, P.s3); } }
      for (y = ys + 26; y < yc - 26; y += 32) { for (var side = 0; side < 2; side++) { var w0 = Math.max(24, mar), jx = side ? aw - w0 + r() * (w0 - 22) : r() * (w0 - 22); JUNK[Math.floor(r() * JUNK.length)](x, P, Math.round(jx), Math.round(y + r() * 10)); } if (r() < .6) JUNK[Math.floor(r() * JUNK.length)](x, P, Math.round(mar + r() * (aw - mar * 2)), Math.round(y + r() * 12)); }
      if (first) for (y = ys + 70; y < yc - 20; y += 96) ledges.push(y);
      ledges.forEach(function (ly) { if (ly > ys) { var lx = lamp.x; R(x, lx - 17, ly - 34, 34, 36, P.s3); R(x, lx - 14, ly - 37, 28, 3, P.s3); R(x, lx - 17, ly, 34, 3, P.wood); } });
    }
    /* the cellar */
    if (wh > yc) {
      R(x, 0, yc, aw, wh - yc, P.b2);
      for (y = yc + 5, k = 0; y < wh; y += 8, k++) for (i = -((k % 2) * 8); i < aw; i += 16) R(x, i, y, 15, 7, r() < .12 ? P.b3 : r() < .1 ? P.b2 : P.b1);
      R(x, 0, yc, aw, 5, P.wood); for (i = 6; i < aw; i += 58) R(x, i, yc, 7, 12, P.wood);
      var nl = Math.max(2, Math.round(aw / 120)); for (i = 0; i < nl; i++) { var lx2 = Math.round((i + .5) * aw / nl), ly2 = yc + 26 + (i % 2) * 8; R(x, lx2, yc + 5, 1, ly2 - yc - 5, P.iron); R(x, lx2 - 6, ly2, 13, 2, P.b3); R(x, lx2 - 4, ly2 - 2, 9, 2, P.b3); if (first) lamps.push({ x: lx2, y: ly2 + 5, p: r() * 9 }); }
      if (first) { for (y = yc + 60; y < wh - 20; y += 74) { eyes.push({ x: 8 + r() * Math.max(6, mar - 22), y: y, p: r() * 9 }, { x: aw - Math.max(16, mar) + r() * Math.max(2, mar - 20), y: y + 30, p: r() * 9 }); } ledges.push(yf - 9); }
      /* a stone floor to stand on, with the last candles */
      R(x, 0, yf - 10, aw, wh - yf + 10, P.b2); R(x, 0, yf - 10, aw, 1, P.hi); for (i = -6; i < aw; i += 26) { R(x, i, yf - 9, 25, 5, P.b3); R(x, i - 12, yf - 3, 25, 9, P.b1); }
      for (i = 0; i < Math.max(4, aw / 46); i++) { var fcx = Math.round(10 + r() * (aw - 20)), fch = 3 + Math.floor(r() * 5); if (Math.abs(fcx - lamp.x) < 20) continue; R(x, fcx, yf - 10 - fch, 2, fch, P.wax); if (first) flames.push({ x: fcx + 1, y: yf - 11 - fch, p: r() * 9, on: 0 }); }
    }
    return c;
  }

  function skyStrip() {
    var c = mk(aw, ah + 40), x = c.getContext('2d'), cols = ['#060818', '#0a0d26', '#0f1436', '#161c4a', '#1f2560', '#2c2d72', '#40347f'], n = cols.length, r = rng(5), hh = c.height / (n - 1);
    for (var j = 0; j < c.height; j++) { var f = j / hh, a = Math.floor(f), t = f - a; R(x, 0, j, aw, 1, cols[a]); if (cols[a + 1]) for (var i = (j % 2); i < aw; i += (t > .75 ? 1 : t > .5 ? 2 : t > .25 ? 3 : 6)) R(x, i, j, 1, 1, cols[a + 1]); }
    for (i = 0; i < aw * ah / 420; i++) { var px0 = r() * aw, py0 = r() * ah * .8; if (px0 > (aw > 200 ? aw * .5 : aw * .05) || py0 < ah * .1) R(x, px0, py0, 1, 1, r() < .25 ? '#dfe6ff' : '#6a76b8'); }
    var mr = Math.round(Math.min(34, aw * .13)), mx = Math.round(aw * (aw > 200 ? .925 : .84)), tv = aw > 200 ? null : document.querySelector('.crt7'), my = tv ? Math.round((tv.getBoundingClientRect().top + scrollY) / px) + mr - 5 : Math.round(ah * .25);
    for (j = -mr; j <= mr; j++) { var w = Math.floor(Math.sqrt(mr * mr - j * j)); R(x, mx - w, my + j, w * 2, 1, '#e9e3cf'); R(x, mx + w - Math.max(2, w * .3), my + j, Math.max(2, w * .3), 1, '#c9bfae'); }
    [[-.4, -.3, .2], [.15, .25, .26], [-.25, .45, .13], [.3, -.45, .12]].forEach(function (m) { var q = mr * m[2]; for (j = -q; j <= q; j++) { var w = Math.sqrt(q * q - j * j); R(x, mx + m[0] * mr - w, my + m[1] * mr + j, w * 2, 1, '#cfc5b0'); } });
    sky = c; sky.mx = mx; sky.my = my;
    /* two far hills */
    sky.h = [.22, .45].map(function (d, k) { var h = mk(aw, 90), y = h.getContext('2d'), rr = rng(9 + k), col = k ? '#0d1233' : '#151b47'; for (var i = 0; i < aw; i++) { var t = 34 + Math.sin(i * .021 + k * 2) * 10 + Math.sin(i * .057 + k) * 4; R(y, i, t, 1, 90 - t, col); if (rr() < .05) { R(y, i, t - 7, 1, 8, col); R(y, i - 2, t - 5, 5, 1, col); } else if (rr() < .035) { R(y, i - 3, t - 6, 6, 8, col); R(y, i - 2, t - 7, 4, 1, col); } } return h; });
  }

  var CAT = ['..K.......K....', '.KPK.....KPK...', '.KPPKKKKKPPK...', '.KKKKKKKKKKK...', 'KKKKKKKKKKKKK..', 'KKCCKKKKKCCKK..', 'KKCCKKKKKCCKK..', 'KKKKKKPKKKKKK..', '.KKKKKKKKKKK...', '..KKKKKKKKK....', '...SWWPWWS.....', '..SSWWPWWSSSSS.', '..SSSWWWSSS..Y.', '..SSSSWSSSS.YYY', '..SSSSSSSSS.YFY', '..SSSSSSSSS.YFY', '...SSSSSSS..YYY', '...SS...SS.....', '...KK...KK.....'];
  var CMAP = { K: '#12101f', P: '#d96f95', C: '#7ff0ff', S: '#3b3a63', W: '#f1ecdf', Y: '#a9761f', F: '#fff1b8' }, catC;
  (function () { catC = mk(17, 21); var x = catC.getContext('2d'); CAT.forEach(function (row, j) { for (var i = 0; i < row.length; i++) if (row[i] !== '.') { x.fillStyle = '#6b6aa6'; x.fillRect(i, j + 1, 3, 1); x.fillRect(i + 1, j, 1, 3); } }); shape(x, 1, 1, CAT, CMAP); })();

  function build() {
    W = innerWidth; H = innerHeight; px = W < 700 ? 3 : W > 2200 ? 6 : 4; aw = Math.ceil(W / px); ah = Math.ceil(H / px) + 1;
    var y0 = scrollY, top = function (s, b) { var e = $(s); if (!e) return 1e9; var q = e.getBoundingClientRect(); return (b ? q.bottom : q.top) + y0; };
    PH = document.documentElement.scrollHeight; yf = Math.round(top('footer') / px); wh = Math.ceil(Math.min(PH, top('footer') + 40) / px);
    yg = Math.round(top('[data-gate]', 1) / px) - 14; ys = Math.min(wh, Math.round(top('[data-soil]') / px) + 8); yc = Math.min(wh, Math.round(top('[data-cellar]') / px) + 4);
    var inner = $('[data-col]').getBoundingClientRect(); mar = Math.max(0, Math.round(inner.left / px) - 3);
    flames = []; lamps = []; ledges = []; eyes = []; lamp = { x: mar > 30 ? aw - Math.round(mar / 2) : aw - 16, y: 0 };
    dk = scene(DARK, true); lt = scene(LIT, false); skyStrip();
    cv.width = aw; cv.height = ah; cv.style.width = aw * px + 'px'; cv.style.height = ah * px + 'px'; tmp = mk(aw, ah); TX = tmp.getContext('2d'); X.imageSmoothingEnabled = false; lamp.y = ledges[0]; lamp.fy = lamp.y;
  }
  var LS = lightSprite(), mouse = { x: -999, y: -999, tx: -999, ty: -999 }, last = 0, lastY = -1, flies = [];
  glowW = glow('255,176,84'); glowG = glow('110,255,180');
  for (var i = 0; i < 16; i++) flies.push([Math.random(), Math.random(), Math.random() * 9, .5 + Math.random()]);

  function frame(t) {
    requestAnimationFrame(frame); if (document.hidden) return; var sy = scrollY, moving = Math.abs(sy - lastY) > .3; if (!moving && t - last < 40) return; draw(t, sy);
  }
  function draw(t, sy) {
    var dt = Math.min(.1, (t - last) / 1000); last = t; lastY = sy; t /= 1000; var oy = Math.max(0, sy) / px, yi = Math.floor(oy); cv.style.transform = 'translate3d(0,' + (-(oy - yi) * px).toFixed(2) + 'px,0)';
    X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1;
    if (yi < yg + 10) {
      X.drawImage(sky, 0, -Math.round(yi * .18)); X.globalCompositeOperation = 'lighter'; X.globalAlpha = .4; X.drawImage(glowG, sky.mx - 80, sky.my - 80 - Math.round(yi * .18), 160, 160); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
      sky.h.forEach(function (h, k) { X.drawImage(h, 0, Math.round(yg - 74 + k * 16 - yi * (.55 + k * .22) - yg * 0)); });
    } else { X.fillStyle = '#0b0f2a'; X.fillRect(0, 0, aw, ah); }
    X.drawImage(dk, 0, yi, aw, ah, 0, 0, aw, ah);
    /* the caretaker follows the reader down the hill */
    var want = ledges[0], aim = yi + ah * .74; ledges.forEach(function (l) { if (l < aim) want = l; }); if (want !== lamp.y) { lamp.from = lamp.fy; lamp.y = want; lamp.t = 0; } if (lamp.t !== undefined && lamp.t < 1) { lamp.t = calm ? 1 : Math.min(1, lamp.t + dt * 1.7); var e = lamp.t; lamp.fy = lamp.from + (lamp.y - lamp.from) * e * e - Math.sin(e * Math.PI) * 14; }
    mouse.x += (mouse.tx - mouse.x) * .16; mouse.y += (mouse.ty - mouse.y) * .16;
    /* light */
    TX.globalCompositeOperation = 'source-over'; TX.clearRect(0, 0, aw, ah); var fl = calm ? 0 : 1;
    function L(x, y, r) { if (y > -r && y < ah + r) TX.drawImage(LS, Math.round(x - r), Math.round(y - r), r * 2, r * 2); }
    if (mouse.tx > -900) L(mouse.x, mouse.y, 44); L(lamp.x + 6, lamp.fy - yi - 5, 40 + Math.sin(t * 5) * fl);
    var seen = [];
    flames.forEach(function (f) { var y = f.y - yi; if (y < -60 || y > ah + 60) return; if (y < ah * .86 || f.y < yg + 9) f.on = Math.min(1, f.on + (calm ? 1 : dt * 1.4)); if (f.on > .02) { seen.push(f); TX.globalAlpha = f.on * .8; L(f.x, y - 3, 15 + Math.sin(t * 7 + f.p) * fl); TX.globalAlpha = 1; } });
    lamps.forEach(function (l) { L(l.x, l.y - yi + 14, 58); });
    if (yi + ah > yc) eyes.forEach(function (o) { L(o.x + 5, o.y - yi, 14); });
    TX.globalCompositeOperation = 'source-in'; TX.drawImage(lt, 0, yi, aw, ah, 0, 0, aw, ah); X.drawImage(tmp, 0, 0);
    X.globalCompositeOperation = 'lighter';
    seen.forEach(function (f) { var y = f.y - yi, s = 26 + Math.sin(t * 9 + f.p) * 2 * fl; X.globalAlpha = f.on * .55; X.drawImage(glowW, f.x - s / 2, y - 3 - s / 2, s, s); });
    X.globalAlpha = .6; X.drawImage(glowW, lamp.x + 6 - 34, lamp.fy - yi - 5 - 34, 68, 68);
    lamps.forEach(function (l) { X.globalAlpha = .5 + (Math.sin(t * 2 + l.p) > .97 ? -.3 : 0) * fl; X.drawImage(glowG, l.x - 60, l.y - yi - 46, 120, 120); });
    X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    seen.forEach(function (f) { var y = f.y - yi, w = Math.sin(t * 11 + f.p) * fl; R(X, f.x - 1, y - 3, 2, 3, '#ffb648'); R(X, f.x - (w > .3 ? 0 : 1), y - 5, 1, 2, '#ffe9a8'); R(X, f.x - 1, y - 2, 1, 1, '#fff6d8'); });
    lamps.forEach(function (l) { R(X, l.x - 3, l.y - yi - 3, 7, 3, '#d6ffe6'); });
    eyes.forEach(function (o) { var y = o.y - yi; if (y < -8 || y > ah + 8 || (Math.sin(t * .9 + o.p) > .93 && !calm)) return; R(X, o.x, y, 4, 4, '#eafff2'); R(X, o.x + 8, y, 4, 4, '#eafff2'); var lk = mouse.x > o.x ? 2 : 0; R(X, o.x + lk, y + 1, 2, 2, '#06110d'); R(X, o.x + 8 + lk, y + 1, 2, 2, '#06110d'); });
    /* fog and fireflies above the ground only */
    if (yi < ys) { X.fillStyle = 'rgba(150,170,255,.05)'; for (var k = 0; k < ledges.length; k++) { var ly = ledges[k] - yi; if (ledges[k] > ys || ly < -20 || ly > ah + 20) continue; for (var q = 0; q < 4; q++) { var fw = aw * (.3 + q * .1), fx = ((t * (3 + q) * fl + q * 137 + k * 61) % (aw + fw)) - fw; X.fillRect(Math.round(fx), Math.round(ly - 5 - q * 3), Math.round(fw), 3); } }
      flies.forEach(function (f) { var y = ((f[1] * ah * 1.4 - yi * .3 * f[3]) % ah + ah) % ah, x = f[0] * aw + Math.sin(t * .5 * f[3] * fl + f[2]) * 16; if (y + yi < yg || y + yi > ys) return; if (Math.sin(t * 2 * fl + f[2] * 3) > 0) R(X, x, y + Math.sin(t * f[3] * fl + f[2]) * 6, 1, 1, '#d8ff8a'); }); }
    var bob = calm ? 0 : Math.sin(t * 2.4) > 0 ? 0 : 1, wink = !calm && (t % 4.3) < .13; cat(X, Math.round(lamp.x - 9), Math.round(lamp.fy - yi - 20 + bob), wink);
    onMap(sy, bob, wink);
  }
  function cat(c, x, y, wink) { c.drawImage(catC, x, y); if (wink) { R(c, x + 2, y + 6, 3, 3, '#12101f'); R(c, x + 10, y + 6, 3, 3, '#12101f'); } }
  /* the big map covers the hill, so there the cat walks on the map itself and its lantern lights it */
  var lan = $('[data-lantern]'), mc, MX, mk0 = '';
  function onMap(sy, bob, wink) {
    if (!lan) return; var r = lan.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40) return;
    if (!mc) { mc = mk(17, 22); mc.className = 'lan-c'; mc.setAttribute('aria-hidden', 'true'); MX = mc.getContext('2d'); lan.insertBefore(mc, $('.lan-t', lan)); }
    mc.style.width = 17 * px + 'px'; var x = Math.round(lamp.x - 9) * px, y = lamp.fy * px - sy - 20 * px - r.top;
    var k = bob + '|' + wink; if (k !== mk0) { mk0 = k; MX.clearRect(0, 0, 17, 22); cat(MX, 0, bob, wink); }
    mc.style.transform = 'translate3d(' + x + 'px,' + Math.round(y) + 'px,0)';
    lan.style.setProperty('--cx', Math.round(x + 15 * px) + 'px'); lan.style.setProperty('--cy', Math.round(y + 15 * px) + 'px');
  }
  if (fine) addEventListener('pointermove', function (e) { if (mouse.tx < -900) { mouse.x = e.clientX / px; mouse.y = e.clientY / px; } mouse.tx = e.clientX / px; mouse.ty = e.clientY / px; }, { passive: true });
  function start() { build(); if (calm) { draw(1000, scrollY); addEventListener('scroll', function () { draw(1000, scrollY); }, { passive: true }); } else requestAnimationFrame(frame);
    var to = 0; new ResizeObserver(function () { clearTimeout(to); to = setTimeout(function () { if (Math.abs(document.documentElement.scrollHeight - PH) > 6 || innerWidth !== W || Math.abs(innerHeight - H) > 120) { build(); draw(performance.now(), scrollY); } }, 220); }).observe(document.body); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();

  /* ── eight graves you can turn: each stone is a stack of thin slices ── */
  var ICON = {
    clock: ['..#####..', '.#.....#.', '#...#...#', '#...#...#', '#...###.#', '#.......#', '#.......#', '.#.....#.', '..#####..'],
    rings: ['.........', '.###.###.', '#...#...#', '#..#.#..#', '#..#.#..#', '#...#...#', '.###.###.', '.........', '.........'],
    ask: ['..#####..', '.##...##.', '......##.', '.....##..', '....##...', '....##...', '.........', '....##...', '....##...'],
    call: ['.##......', '###......', '###......', '.##......', '..##.....', '...##.##.', '....#####', '.....####', '......##.'],
    mark: ['.#######.', '.#.....#.', '.#.....#.', '.#.....#.', '.#.....#.', '.#..#..#.', '.#.#.#.#.', '.##...##.', '.#.....#.'],
    talk: ['.#######.', '#.......#', '#.#.#.#.#', '#.......#', '.#######.', '..##.....', '..#......', '.........', '.........'],
    modem: ['#...#...#', '.#..#..#.', '..#.#.#..', '.........', '#########', '#.#.#.#.#', '#.......#', '#########', '.#.....#.'],
    heart: ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........']
  };
  function voxel(kind, icon) {
    var w = 24, d = 9, h = 30, out = [], ic = ICON[icon], S1 = '#8d94c8', S2 = '#646ba6', HI = '#c3c9f2', INK = '#2a2f5e';
    for (var z = 0; z < h; z++) {
      var c = mk(w, d), x = c.getContext('2d'), half = 11; if (kind === 'round') half = z > 21 ? Math.sqrt(Math.max(0, 121 - (z - 20) * (z - 20) * 1.35)) : 11; if (kind === 'tab') half = 11; if (kind === 'cut') half = z > 24 ? 11 - (z - 24) : 11;
      half = Math.max(1, Math.floor(half)); var x0 = 12 - half, ww = half * 2; if (kind === 'tab' && z > 25) ww = 12; if (z < 3) { x0 = 0; ww = 24; }
      R(x, x0, z < 3 ? 0 : 1, ww, z < 3 ? d : d - 2, z > h - 3 || (kind === 'round' && z > 21) ? HI : S2); R(x, x0, z < 3 ? d - 1 : d - 2, ww, 1, S1); R(x, x0, z < 3 ? 0 : 1, ww, 1, S1); R(x, x0, 1, 1, d - 2, S2); R(x, x0 + ww - 1, 1, 1, d - 2, '#4b518a');
      var ir = 22 - z; if (ic && ir >= 0 && ir < 9) for (var i = 0; i < 9; i++) if (ic[ir][i] === '#') { R(x, 8 + i, d - 2, 1, 1, INK); R(x, 15 - i, 1, 1, 1, INK); }
      if (z === 9 || z === 7) { R(x, 6, d - 2, 12, 1, INK); R(x, 6, 1, 12, 1, INK); } out.push(c);
    } return out;
  }
  var stones = $$('[data-vx]').map(function (b, n) {
    var c = $('canvas', b), a = b.getAttribute('data-vx').split(' '), o = { b: b, c: c, x: c.getContext('2d'), v: voxel(a[0], a[1]), a: 0, spin: 0, on: 0, lit: false, n: n, see: false };
    b.addEventListener('click', function () { o.lit = !o.lit; b.setAttribute('aria-pressed', o.lit); if (o.lit) o.spin = Math.PI * 2; count(); if (calm) vox(o, 1); }); return o;
  });
  function count() { var n = stones.filter(function (s) { return s.lit; }).length, p = $('[data-vx-n]'); if (p) p.textContent = n ? (n === stones.length ? 'All eight. You have been online for a while. ' : n + ' of these 8. ') + 'There are 136 more graves inside.' : 'Light a candle for the ones you used.'; }
  function vox(o, t) {
    var S = 4, x = o.x, cx = 100, by = 176; x.imageSmoothingEnabled = false; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 200, 210); var ang = Math.sin(t * .6 + o.n * .8) * .55 + o.spin;
    x.save(); x.translate(cx, by + 4); x.scale(1, .5); x.fillStyle = '#24331f'; x.beginPath(); x.arc(0, 0, 76, 0, 7); x.fill(); x.fillStyle = o.on > .1 ? '#5d7a37' : '#334a35'; x.beginPath(); x.arc(0, -5, 74, 0, 7); x.fill(); x.restore();
    if (o.on > .02) { x.globalAlpha = o.on * .8; x.globalCompositeOperation = 'lighter'; x.drawImage(glowW, cx - 100, by - 130, 200, 200); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
    var ca = Math.cos(ang), sa = Math.sin(ang) * .5, front = Math.cos(ang) > 0;
    function candles() { [-10, 9, 13].forEach(function (k, i) { var fx = cx + (k * ca - 9 * Math.sin(ang)) * S, fy = by + (k * Math.sin(ang) + 9 * ca) * S * .5, h = 12 + i * 4; x.fillStyle = '#f2e7cd'; x.fillRect(fx - 3, fy - h, 7, h); x.fillStyle = '#c9b48d'; x.fillRect(fx + 1, fy - h, 3, h); if (o.on > .3) { var w = Math.sin(t * 12 + i * 2) > 0 ? 0 : 1; x.fillStyle = '#ffb648'; x.fillRect(fx - 2, fy - h - 9, 5, 8); x.fillStyle = '#fff3c9'; x.fillRect(fx - 1 + w, fy - h - 12, 2, 8); } }); }
    if (!front) candles();
    for (var z = 0; z < o.v.length; z++) { x.setTransform(ca, sa, -Math.sin(ang), ca * .5, cx, by - z * S); x.drawImage(o.v[z], -12 * S, -4.5 * S, 24 * S, 9 * S); if (z % 1 === 0) { x.setTransform(ca, sa, -Math.sin(ang), ca * .5, cx, by - z * S - 2); x.drawImage(o.v[z], -12 * S, -4.5 * S, 24 * S, 9 * S); } }
    x.setTransform(1, 0, 0, 1, 0, 0); if (o.on > .02) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = o.on * .32; x.fillStyle = '#ffb35c'; x.fillRect(0, 0, 200, 210); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; } if (front) candles();
  }
  if (stones.length) {
    count(); if (calm) stones.forEach(function (o) { vox(o, 1); }); else {
      stones.forEach(function (o) { new IntersectionObserver(function (en) { o.see = en[0].isIntersecting; }).observe(o.b); o.b.addEventListener('pointerenter', function () { if (o.spin < .1) o.spin = Math.PI * 2; }); });
      var lv = 0; (function loop(t) { requestAnimationFrame(loop); if (t - lv < 33) return; var d = Math.min(.1, (t - lv) / 1000); lv = t; stones.forEach(function (o) { o.spin += (0 - o.spin) * Math.min(1, d * 2.6); o.on += ((o.lit ? 1 : 0) - o.on) * Math.min(1, d * 5); if (o.see) vox(o, t / 1000); }); })(0);
    }
  }
})();
