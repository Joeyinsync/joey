/* The server check: eight questions, a house with eight rooms, one thing to fix first.
   The answers live in this page only. Nothing is stored and nothing is sent; the link to a result carries the eight
   answers after the # sign, which browsers never send to a server. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var box = $('#check'), art = $('#ckArt'), cell = $('#ckHouse'); if (!box || !art) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

  /* ── the questions, from the front door up to the owner's room. Answers go from healthy to dying. ── */
  var KEYS = ['door', 'hello', 'chat', 'channels', 'events', 'ideas', 'team', 'owner'];
  var ASK = [
    ['Somebody joins right now. What do they see first?', ['A short welcome and one obvious place to start', 'The rules, then the whole list of channels', 'I haven’t looked as a newcomer in a long time']],
    ['Somebody new writes “hi”. What happens?', ['A member answers within minutes', 'I or a moderator answer, once we notice', 'A bot greets them, or nobody does']],
    ['Look at the last 50 messages in your main chat. How many people wrote them?', ['Ten or more', 'Four to nine', 'Three or fewer, or the messages are weeks old']],
    ['Scroll through your channels. How many had no message this week?', ['One or two at most', 'About a third', 'Most of them']],
    ['When did people last turn up for something at a set time?', ['This week, something regular is on', 'Some time in the last month', 'I can’t remember']],
    ['A member has an idea or reports a problem. What happens to it?', ['It has its own place, and they see what was decided', 'Somebody reads it in the chat and maybe passes it on', 'It usually gets lost']],
    ['Who looks after the server day to day?', ['A team, and everyone knows which part is theirs', 'A few helpers who ask me about everything', 'Just me']],
    ['You switch your phone off for three days. What do you come back to?', ['Everything went on without me', 'It was slower, and things waited for me', 'Silence, or a mess']]
  ];
  /* which dark room to light first: a newcomer who gets an answer is worth more than anything further up the house */
  var FIRST = [1, 3, 2, 0, 4, 7, 6, 5];

  function judge(a) {
    var sum = a.reduce(function (x, y) { return x + y; }, 0), on = 0, dim = 0, out = 0;
    a.forEach(function (s) { if (s === 0) on++; else if (s === 1) dim++; else out++; });
    var order = FIRST.filter(function (i) { return a[i] === 2; }).concat(FIRST.filter(function (i) { return a[i] === 1; }));
    var hangs = a[7] === 2 && sum <= 7; if (hangs) order = [7].concat(order.filter(function (i) { return i !== 7; }));
    var v = !sum ? ['No. It’s alive.', 'All eight lights are on. You don’t need me. Keep doing what you do.']
      : hangs ? ['Not yet. But it hangs on you.', 'People are home, but you are the one holding the switch. The day you stop, the lights stop with you.']
      : sum <= 3 ? ['No. It’s alive.', 'People are home. Look after the room below before it gets darker.']
      : sum <= 8 ? ['Not yet. But it’s slowing down.', 'Nothing has collapsed, but some rooms are emptying, and people rarely tell you when they leave.']
      : sum <= 12 ? ['Nearly. It’s going quiet.', 'Most of the house is dim or dark. You can turn that around if you fix things in the right order.']
      : ['Yes. It’s dying.', 'The lights are out almost everywhere. Don’t invite anyone new yet. Light one room, then the next.'];
    function n(x, w) { return x ? x + (x === 1 ? ' light ' : ' lights ') + w : ''; }
    return { title: v[0], text: v[1], order: order, count: [n(on, 'on'), dim ? dim + ' dim' : '', out ? out + ' out' : ''].filter(Boolean).join(', ').replace(/^(\d+) (dim|out)/, function (m, a, b) { return a + (a === '1' ? ' light ' : ' lights ') + b; }) + '.' };
  }

  /* ── the walk ── */
  var intro = $('#ckIntro'), ask = $('#ckAsk'), end = $('#ckEnd'), where = $('#ckWhere'), bar = $('#ckBar'), q = $('#ckQ'), list = $('#ckA'), back = $('#ckBack');
  var ans = [], at = -1, busy = 0, S = [0, 0, 0, 0, 0, 0, 0, 0];   /* S: what each room shows. null = shutters closed */
  function name(i) { return $('#room-' + KEYS[i]).getAttribute('data-room'); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function top() { if (scrollY > 4) scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); }
  function mode(m) { box.setAttribute('data-at', m); intro.hidden = m !== 'intro'; ask.hidden = m !== 'ask'; end.hidden = m !== 'end'; size(); }

  function show(i, quiet) {
    at = i; busy = 0; where.textContent = 'Room ' + (i + 1) + ' of 8: ' + name(i); bar.style.transform = 'scaleX(' + (i + 1) / 8 + ')';
    q.textContent = ASK[i][0]; list.replaceChildren();
    ASK[i][1].forEach(function (t, k) {
      var b = el('button', 'ck-o', t); b.type = 'button'; if (ans[i] === k) b.classList.add('was');
      b.addEventListener('click', function () { answer(k, b); }); list.appendChild(b);
    });
    back.textContent = i ? 'Back one room' : 'Back to the start';
    KEYS.forEach(function (_, j) { put(j, j < i ? ans[j] : null); }); hero = i; heroT = now(); open(i);
    ask.classList.remove('go'); void ask.offsetWidth; ask.classList.add('go');
    if (!quiet) q.focus({ preventScroll: true });
  }
  function answer(k, b) {
    if (busy) return; ans[at] = k; b.classList.add('on'); list.classList.add('done'); put(at, k);
    busy = setTimeout(function () { list.classList.remove('done'); if (at < 7) show(at + 1); else result(); }, calm ? 350 : 1150);
  }
  function result() {
    busy = 0; at = 8; var r = judge(ans), f = r.order[0], h, c, link = location.origin + location.pathname + '#r=' + ans.join('');
    KEYS.forEach(function (_, j) { put(j, ans[j]); }); hero = f == null ? -1 : f; heroT = now(); end.replaceChildren();
    h = el('h2', 'ck-v', r.title); h.tabIndex = -1; end.appendChild(h); end.appendChild(el('p', 'ck-p', r.text)); end.appendChild(el('p', 'ck-count', r.count));
    if (f != null) {
      var src = $('#room-' + KEYS[f]); c = el('div', 'ck-fix'); c.appendChild(el('p', 'ck-k', 'Fix this first')); c.appendChild(el('h3', '', src.querySelector('em').textContent));
      [].forEach.call(src.querySelector('.ck-rx').children, function (n) { c.appendChild(n.cloneNode(true)); }); end.appendChild(c);
    }
    if (r.order.length > 1) {
      c = el('div', 'ck-then'); c.appendChild(el('p', 'ck-k', r.order.length > 2 ? 'Then these' : 'Then this'));
      r.order.slice(1, 4).forEach(function (i) {
        var b = el('button', ''), s = $('#room-' + KEYS[i]); b.type = 'button'; b.appendChild(el('b', '', s.querySelector('em').textContent)); b.appendChild(el('span', '', name(i) + (ans[i] === 2 ? ', light out' : ', dim')));
        b.addEventListener('click', function () { s.open = true; s.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); s.querySelector('summary').focus({ preventScroll: true }); }); c.appendChild(b);
      }); end.appendChild(c);
    }
    c = el('div', 'ck-b');
    if (f != null) { h = el('a', 'btn pri'); h.href = 'https://calendly.com/joeyinsync'; h.target = '_blank'; h.rel = 'noopener noreferrer'; h.appendChild(el('span', '', 'Talk it through with me')); c.appendChild(h); }
    h = el('a', 'btn'); h.appendChild(el('span', '', 'Send it to Joey')); c.appendChild(h);
    h.href = 'mailto:joey@joeyinsync.com?subject=' + encodeURIComponent('Server check') + '&body=' + encodeURIComponent('Hi Joey,\n\nI did the server check. It says: ' + r.title + '\n\n' + KEYS.map(function (_, i) { return name(i) + ': ' + ASK[i][1][ans[i]]; }).join('\n') + '\n\nMy server: \n\n' + link + '\n');
    h = el('button', 'btn'); h.type = 'button'; var lab = el('span', '', 'Copy the link'); h.appendChild(lab); c.appendChild(h);
    h.addEventListener('click', function () {
      function ok() { lab.textContent = 'Copied'; setTimeout(function () { lab.textContent = 'Copy the link'; }, 1800); }
      function hand() { location.hash = 'r=' + ans.join(''); lab.textContent = 'It’s in the address bar'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(ok, hand); else hand();
    });
    end.appendChild(c); end.appendChild(el('p', 'ck-n', 'Nothing was saved or sent. The link carries your eight answers, so share it only with people who may see them.'));
    h = el('button', 'ck-back', 'Start again'); h.type = 'button'; h.addEventListener('click', function () { ans = []; if (location.hash) history.replaceState(null, '', location.pathname); mode('ask'); top(); show(0); }); end.appendChild(h);
    mode('end'); top(); end.querySelector('.ck-v').focus({ preventScroll: true });
  }
  $('#ckStart').addEventListener('click', function () { ans = []; mode('ask'); top(); show(0); });
  back.addEventListener('click', function () { clearTimeout(busy); list.classList.remove('done'); if (at > 0) show(at - 1); else { KEYS.forEach(function (_, j) { put(j, 0); }); hero = -1; at = -1; mode('intro'); $('#ckStart').focus({ preventScroll: true }); } });
  addEventListener('keydown', function (e) {
    if (ask.hidden || e.metaKey || e.ctrlKey || e.altKey || document.body.classList.contains('lock') || !/^[123]$/.test(e.key)) return;
    var b = list.children[e.key - 1]; if (b) b.click();
  });
  function fromLink() { var m = /^#r=([0-2]{8})$/.exec(location.hash); if (!m) return false; ans = m[1].split('').map(Number); result(); return true; }
  addEventListener('hashchange', fromLink);

  /* ── picture: a house at night, cut open ── */
  var cv = document.createElement('canvas'), X = cv.getContext('2d');
  var B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var RW = 60, RH = 34, HW = 129, ROOF = 31, HH = ROOF + 4 * 37 + 3, OX = 8;
  var P = 4, W = 0, H = 0, hx = 0, gy = 0, wide = true, sky, halo, shell, rooms = [], cam = 0, camTo = 0, hero = -1, heroT = 0, raf = 0, last = 0, seen = true, stars = [];
  var R0 = KEYS.map(function () { return { s: 0, from: 0, t: -9e9, shut: 0, to: 0 }; });
  function now() { return performance.now(); }
  function put(i, s) { var r = R0[i]; if (s == null) { r.to = 1; if (r.s !== null) { r.t = now(); } r.s = null; } else { r.to = 0; if (r.s !== s) { r.from = r.s; r.s = s; r.t = now(); } } kick(); if (calm && g) upaint(now()); }
  function open(i) { R0[i].to = 0; if (calm) R0[i].shut = 0; kick(); }

  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function R(c, x, y, w, h, f) { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function rng(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function dither(c, x0, y0, w, h, cols, f) {
    var im = c.createImageData(w, h), d = im.data, C = cols.map(hex), n = C.length - 1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var v = Math.max(0, Math.min(.999, f(x, y))) * n, k = v | 0, p = C[(v - k) * 16 > B[(y & 3) * 4 + (x & 3)] + .5 ? k + 1 : k], i = (y * w + x) * 4;
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
    }
    c.putImageData(im, x0, y0);
  }
  function dots(r, tint, pow) { var c = mk(r * 2 + 1, r * 2 + 1), x = c.getContext('2d'); x.fillStyle = tint; for (var j = 0; j <= r * 2; j++) for (var i = 0; i <= r * 2; i++) { var q = 1 - Math.hypot(i - r, j - r) / r; if (q > 0 && Math.pow(q, pow || 1) * 16 > B[(j & 3) * 4 + (i & 3)] + .5) x.fillRect(i, j, 1, 1); } return c; }

  /* small cats: fur, shirt, eyes */
  var MINI = ['k.....k', 'kk...kk', 'kkkkkkk', 'kekkkek', 'kkkkkkk', '.kkkkk.', '.bbbbb.', '.bbbbb.', '.bbbbb.', '.k...k.'];
  var KEEP = ['.r..........c.', '.rr........cc.', '.rKr......cKc.', '.rKKrrrcccKKc.', 'rKKKKKKKKKKKKc', 'rKKKKKKKKKKKKc', 'rKKeeKKKKeeKKc', 'rKKeeKKKKeeKKc', 'rKKKKKnnKKKKKc', '.rKKKKKKKKKKc.',
    '..rrKKKKKKcc..', '...rSSTTSSc...', '..rSSSTTSSSc..', '..rSSSSSSSSc..', '..rSSSSuSSSc..', '..rSSSSSSSSc..', '..rKKKrcKKKc..', '..rKKr..cKKc..', '..rrr....ccc..'];
  var FUR = [['#f1f4ff', '#7f6be8'], ['#c58bff', '#f1f4ff'], ['#7ad9ff', '#2a3fb8'], ['#8f7bff', '#35c3f3'], ['#ffc2f2', '#7a3fd0'], ['#9fb4ff', '#c58bff'], ['#35c3f3', '#eaf0ff'], ['#d9e2ff', '#4c7cfb']];
  function spr(rows, col) { var c = mk(rows[0].length, rows.length), x = c.getContext('2d'); rows.forEach(function (l, j) { for (var i = 0; i < l.length; i++) if (col[l[i]]) R(x, i, j, 1, 1, col[l[i]]); }); return c; }
  function shade(h, k) { var a = hex(h), b = [18, 15, 58]; return 'rgb(' + a.map(function (v, i) { return Math.round(b[i] + (v - b[i]) * k); }).join(',') + ')'; }
  var people = [1, .5, .22].map(function (k) { return FUR.map(function (f) { return [0, 1].map(function (blink) { return spr(MINI, { k: shade(f[0], k), b: shade(f[1], k), e: blink ? shade(f[0], k * .7) : '#130f3a' }); }); }); });
  var BOSS = [1, .5, .22].map(function (k) { return spr(MINI, { k: shade('#ffffff', k), b: shade('#2a2668', k), e: '#130f3a' }); });
  var keeper = spr(KEEP, { r: '#a066ff', c: '#35c3f3', K: '#090817', S: '#1b1a45', T: '#d9e2ff', e: '#7ae9ff', n: '#c58bff', u: '#7ad9ff' });
  var lampGlow = dots(20, 'rgba(110,220,255,.34)', .85), soft = dots(13, 'rgba(230,240,255,.2)', 1);

  /* one room, still: i = which, s = 0 lit, 1 dim, 2 dark, 3 not known yet (somebody opened the door, the light is off) */
  function still(i, s) {
    var c = mk(RW, RH), x = c.getContext('2d'), blue = (i + (i >> 1)) & 1, r = rng(i * 77 + 5), n, y;
    var ramp = s === 0 ? (blue ? ['#1b2f9e', '#2a55d6', '#3f8cf5', '#7cc6ff'] : ['#3a1f9c', '#5a35d0', '#8458f5', '#bd9bff']) : s === 1 ? ['#17124a', '#221b66', '#30288a', '#463cb0'] : s === 2 ? ['#07061a', '#0a0922', '#0f0d30', '#15123f'] : ['#0b0a28', '#110f38', '#1a164c', '#221d60'];
    dither(x, 0, 0, RW, RH, ramp, function (a, b) { var d = Math.hypot((a - 30) / 34, (b - 4) / 30); return 1 - d * .92; });
    var ob = ['#1d1566', '#120e3e', '#13113a', '#0e0c30'][s], md = ['#3b2fb0', '#211b62', '#1b184c', '#1a1748'][s], hi = ['#dfe6ff', '#7d78d8', '#37337a', '#3a3580'][s], ac = ['#7ae9ff', '#4b7fc0', '#2c3a78', '#2f4a90'][s];
    function box(a, b, w, h, f) { R(x, a, b, w, h, f || ob); }
    box(0, RH - 3, RW, 3, ob); box(0, RH - 3, RW, 1, md);
    /* the lamp everybody notices */
    box(29, 0, 1, 3, ob); box(26, 3, 7, 2, s === 0 ? '#fff' : s === 1 ? '#a9a2ff' : '#2a2668');
    if (s === 2) { [[0, 0, 7], [0, 1, 4], [0, 2, 3], [0, 3, 1], [0, 4, 1], [0, 5, 1]].forEach(function (w) { box(w[0], w[1], w[2], 1, '#2f2b6c'); }); box(RW - 6, 0, 6, 1, '#2f2b6c'); box(RW - 3, 1, 3, 1, '#2f2b6c'); box(RW - 1, 2, 1, 4, '#2f2b6c'); }
    if (i === 0) {
      box(5, 8, 15, 23, hi); box(6, 9, 13, 22, s === 0 ? '#eaf6ff' : s === 1 ? '#5b54b4' : ob); if (s === 0) { box(3, 9, 3, 22, md); box(3, 19, 1, 2, '#fff'); } else { box(6, 9, 13, 22, md); box(16, 20, 1, 2, hi); }
      if (s === 2) { for (n = 0; n < 15; n++) { box(5 + n, 11 + n * .9, 2, 2, '#3a3580'); box(19 - n, 11 + n * .9, 2, 2, '#3a3580'); } }
      if (s === 0 || s === 3) { box(35, 9, 17, 8, hi); box(36, 10, 15, 6, ob); box(38, 12, 8, 2, ac); box(45, 11, 2, 4, ac); box(47, 12, 1, 2, ac); }
      if (s === 1) { box(32, 1, 18, 30, '#bdb6ff'); for (n = 0; n < 13; n++) box(34, 3 + n * 2, 8 + r() * 6, 1, '#3a318f'); }
      if (s === 2) { box(33, 9, 17, 6, md); box(35, 11, 9, 1, hi); box(30, 29, 5, 2, md); box(44, 30, 3, 1, hi); }
    } else if (i === 1) {
      if (s === 2) { box(37, 14, 12, 9, '#4a45a0'); box(39, 17, 8, 3, '#0a0922'); box(40, 18, 2, 1, '#7ae9ff'); box(44, 18, 2, 1, '#7ae9ff'); box(42, 11, 1, 3, '#4a45a0'); box(41, 10, 3, 1, '#7ae9ff'); box(39, 24, 8, 6, '#3a3580'); box(38, 30, 3, 1, '#4a45a0'); box(45, 30, 3, 1, '#4a45a0'); }
      else { box(31, 20, 26, 8, md); box(29, 22, 4, 9, ob); box(55, 22, 4, 9, ob); box(33, 26, 22, 4, ob); box(33, 26, 22, 1, hi); }
      box(6, 7, 9, 8, hi); box(7, 8, 7, 6, ob); if (s === 1) { box(38, 6, 9, 9, hi); box(39, 7, 7, 7, ob); } else if (s !== 2) { box(9, 10, 3, 3, ac); box(38, 7, 12, 8, hi); box(39, 8, 10, 6, ob); box(41, 11, 6, 2, ac); }
    } else if (i === 2) {
      box(13, 23, 34, 2, s === 2 ? '#2b2765' : hi); box(13, 25, 34, 1, ob); box(16, 26, 2, 5, ob); box(42, 26, 2, 5, ob);
      if (s === 2) [16, 26, 36].forEach(function (a) { box(a, 20, 8, 2, '#322e74'); box(a, 14, 1, 6, '#322e74'); box(a + 7, 14, 1, 6, '#322e74'); });
      else if (s === 0) { box(20, 21, 3, 2, ac); box(30, 21, 3, 2, '#fff'); box(38, 21, 3, 2, ac); box(4, 8, 7, 9, hi); box(5, 9, 5, 7, ob); box(49, 8, 7, 9, hi); box(50, 9, 5, 7, ob); }
      else { box(29, 21, 3, 2, hi); }
    } else if (i === 3) {
      for (n = 0; n < 6; n++) { var on = s === 0 || (s === 1 && n % 3 !== 1) || (s === 2 && n === 3), a = 3 + n * 9; box(a, 12, 8, 19, md); box(a + 1, 13, 6, 18, ob); box(a + 2, 15, 4, 6, on ? (s === 0 ? (n & 1 ? '#9fe6ff' : '#fff') : s === 1 ? '#8f86e8' : '#4a5fc0') : '#0a0820'); if (on && s < 2) box(a + 1, 30, 6, 1, ac); box(a + 2, 9, 4, 1, on ? hi : ob); if (!on && s === 2) { box(a, 18, 8, 2, '#2f2b6c'); } }
    } else if (i === 4) {
      box(9, 24, 42, 7, ob); box(9, 24, 42, 1, hi);
      if (s === 0) { x.fillStyle = 'rgba(255,255,255,.3)'; for (y = 5; y < 24; y++) x.fillRect(Math.round(28 - (y - 5) * .55), y, Math.round(4 + (y - 5) * 1.1), 1); }
      var open = s === 2 ? 0 : s === 1 ? 9 : 14; box(8, 5, 22 - open, 19, s === 0 ? '#c03df0' : s === 1 ? '#4a2f98' : '#221c5a'); box(30 + open, 5, 22 - open, 19, s === 0 ? '#c03df0' : s === 1 ? '#4a2f98' : '#221c5a');
      for (n = 0; n < 22 - open; n += 3) { box(8 + n, 5, 1, 19, s === 0 ? '#8a1fc4' : s === 1 ? '#33206f' : '#17133f'); box(51 - n, 5, 1, 19, s === 0 ? '#8a1fc4' : s === 1 ? '#33206f' : '#17133f'); } box(7, 4, 46, 2, hi);
    } else if (i === 5) {
      box(9, 5, 34, 17, hi); box(10, 6, 32, 15, ob);
      var notes = s === 0 ? 8 : s === 2 ? 1 : 4; for (n = 0; n < notes; n++) { var nx = 12 + (n % 4) * 7.6, ny = 7.6 + (n > 3 ? 7 : 0) + (s ? r() * 2 : 0); box(nx, ny, 5, 5, s === 0 ? ['#fff', '#c58bff', '#7ad9ff'][n % 3] : md); if (s === 0) { box(nx + 1, ny + 2, 1, 1, '#2a1f86'); box(nx + 2, ny + 3, 1, 1, '#2a1f86'); box(nx + 3, ny + 1, 1, 2, '#2a1f86'); } }
      box(47, 22, 9, 9, md); box(47, 22, 9, 1, hi); box(49, 23, 5, 1, '#07061a');
      if (s === 1) { box(48, 20, 5, 2, '#a9a2ff'); box(50, 18, 5, 2, '#8a83e0'); } if (s === 2) for (n = 0; n < 11; n++) box(12 + r() * 42, 28 + r() * 3, 4, 1, n % 2 ? '#4a45a0' : '#37337a');
    } else if (i === 6) {
      [5, 23, 41].forEach(function (a, k) { var on = s === 0 || (s === 1 && k === 1); box(a, 23, 15, 2, hi); box(a + 1, 25, 1, 6, ob); box(a + 13, 25, 1, 6, ob); box(a + 8, 16, 7, 6, ob); box(a + 9, 17, 5, 4, on ? ['#7ae9ff', '#fff', '#e0a8ff'][k] : '#0a0820'); box(a + 11, 22, 1, 1, ob); });
      if (s === 0) { box(8, 5, 12, 6, hi); box(9, 6, 3, 4, '#c58bff'); box(12, 6, 3, 4, '#4c7cfb'); box(15, 6, 4, 4, '#7ae9ff'); }
    } else {
      box(6, 6, 14, 13, hi); box(7, 7, 12, 11, '#0b0a2c'); box(13, 9, 4, 4, s === 2 ? '#5a55a8' : '#eaf0ff'); box(12, 9, 2, 3, '#0b0a2c'); box(12, 7, 1, 11, hi);
      if (s === 0 || s === 3) { box(28, 24, 28, 5, md); box(28, 22, 28, 3, hi); box(26, 17, 2, 14, ob); box(56, 20, 2, 11, ob); box(50, 20, 6, 3, '#fff'); }
      else { box(28, 23, 26, 2, hi); box(30, 25, 2, 6, ob); box(50, 25, 2, 6, ob); box(40, 15, 9, 7, ob); box(41, 16, 7, 5, s === 2 ? '#bfe9ff' : '#7f8df0'); box(44, 22, 1, 1, ob); }
      if (s === 1) { box(30, 21, 5, 2, '#a9a2ff'); } if (s === 2) { [[29, 9], [34, 5], [50, 11]].forEach(function (p) { for (n = 0; n < p[1]; n++) box(p[0] + (n * 7 % 3) - 1, 22 - n, 5, 1, n % 2 ? '#8a83e0' : '#4a45a0'); }); for (n = 0; n < 5; n++) box(6 + r() * 20, 29 + r() * 2, 4, 1, '#4a45a0'); }
    }
    return c;
  }

  function house() {
    var c = mk(HW + OX * 2, HH + 4), x = c.getContext('2d'), i, j, r = rng(3);
    /* roof: two ears */
    function ear(flip) {
      for (j = 0; j < 30; j++) {
        var a = 13 - j * .43, b = 13 + j * 1.02;
        (function (put) { put(a, b - a + 1, '#1c1758'); put(a, 2, flip ? '#35c3f3' : '#a066ff'); put(b - 1, 2, '#5a48d8'); if (j > 10 && j < 27) { var u = (j - 10) * .72; put((a + b) / 2 - u / 2, u, '#4a2fae'); } })
          (function (u, w, f) { u = Math.round(u); w = Math.round(w); R(x, flip ? HW + OX * 2 - u - w : u, 1 + j, w, 1, f); });
      }
    }
    for (j = 0; j < 15; j++) R(x, OX + 24 - j * 1.3, ROOF - 15 + j, HW - 48 + j * 2.6, 1, j ? '#1c1758' : '#6a5cf0');
    ear(false); ear(true);
    R(x, OX, ROOF, HW, HH - ROOF, '#1a1550'); for (i = 0; i < 90; i++) R(x, OX + r() * HW, ROOF + r() * (HH - ROOF), 3, 1, '#241d68');
    R(x, OX - 4, ROOF - 1, HW + 8, 3, '#2a2280'); R(x, OX - 4, ROOF - 1, HW + 8, 1, '#8b7bff');
    for (j = 1; j < 4; j++) R(x, OX, ROOF + j * 37, HW, 1, '#4b3fc0');
    R(x, OX, ROOF + 2, 1, HH - ROOF - 2, '#a066ff'); R(x, OX + HW - 1, ROOF + 2, 1, HH - ROOF - 2, '#35c3f3'); R(x, OX - 3, HH - 1, HW + 6, 3, '#2a2280'); R(x, OX - 3, HH - 1, HW + 6, 1, '#6a5cf0');
    return c;
  }
  function pos(i) { return [OX + 3 + (i & 1) * 63, ROOF + 3 + (3 - (i >> 1)) * 37]; }

  function size() {
    var b = art.getBoundingClientRect(), whole = box.getAttribute('data-at') !== 'ask'; if (!b.width) return;
    wide = innerWidth >= 1000; var nav = 62, u;
    if (wide) { var k = cell.getBoundingClientRect(); u = Math.min(k.width / (HW + 9), (b.height - nav - 20 - 58) / HH); P = Math.max(1.5, Math.floor(u * 2) / 2); }
    else { u = whole ? Math.min(b.width / (HW + 12), (b.height - nav - 26) / HH) : Math.min(3, b.width / (HW + 10)); P = Math.max(1, Math.floor(u * 4) / 4); }
    W = Math.ceil(b.width / P); H = Math.ceil(b.height / P); cv.width = W; cv.height = H; cv.style.width = W * P + 'px'; cv.style.height = H * P + 'px';
    hx = Math.round(wide ? (cell.getBoundingClientRect().left - b.left + cell.offsetWidth / 2) / P - HW / 2 - OX : W / 2 - HW / 2 - OX);
    gy = wide ? H - Math.round(58 / P) : H - Math.round((whole ? 20 : 16) / P);
    var c, x, y, i, r = rng(12), mid = hx + OX + HW / 2; sky = mk(W, H + 260); c = sky.getContext('2d');
    dither(c, 0, 0, W, H, ['#05040f', '#08071c', '#0d0a2a', '#150f42', '#23186a'], function (a, d) { return Math.pow(d / H, 1.7) * (1 - Math.min(1, Math.abs(a - mid) / W) * .85); });
    stars = []; for (i = 0; i < W * H / 420; i++) { var sx = r() * W | 0, sy = r() * H * .7 | 0; if (sy * P < 76 || (wide && sx * P < innerWidth * .56) || (sx > hx + 2 && sx < hx + HW + OX * 2)) continue; stars.push([sx, sy, r() * 7, r() < .22]); }
    halo = dots(Math.round(Math.min(150, HW * 1.05)), 'rgba(120,100,255,.2)', 1.3);
    shell = shell || house(); if (!rooms.length) for (i = 0; i < 8; i++) rooms.push([0, 1, 2, 3].map(still.bind(null, i)));
    camTo = camera(); if (calm || Math.abs(cam - camTo) > 90 || whole) cam = camTo; paint(now()); if (g) dig();
  }
  /* on a phone the picture follows the cat from floor to floor */
  function camera() { if (wide || box.getAttribute('data-at') !== 'ask' || hero < 0) return 0; var y = pos(hero)[1] + RH / 2 - HH + gy; return Math.max(0, (H + 62 / P) / 2 - y); }
  function ground(c, y0) {
    var r = rng(8), x, i; if (y0 > H + 4) return;
    for (i = 0; i < W; i += 1) { var h = 9 + Math.sin(i * .031 + 1) * 5 + Math.sin(i * .07) * 2.5; R(c, i, y0 - h, 1, h + 2, '#0c0930'); }
    if (wide) for (i = Math.round(W * .57); i < W + 10;) { var bw = 11 + r() * 12 | 0, bh = 14 + r() * 17 | 0; if (i > hx + HW + OX + 4 || i + bw < hx + 2) { R(c, i, y0 - bh, bw, bh, '#0f0b38'); for (x = 0; x < bw / 2; x++) R(c, i + x, y0 - bh - x / 1.4, bw - x * 2, 1, '#0f0b38'); if (r() < .6) R(c, i + 3, y0 - bh + 5, 3, 4, r() < .5 ? '#4a45b8' : '#2a3f98'); if (r() < .4) R(c, i + bw - 6, y0 - bh + 5, 3, 4, '#33309a'); } i += bw + 3 + r() * 9 | 0; }
    for (x = 0; x < W; x++) { var g = Math.round(Math.sin(x * .05) * 1.2); R(c, x, y0 + g, 1, H - y0 + 6, '#0a0820'); R(c, x, y0 + g, 1, 1, '#4b47b8'); if (r() < .3) R(c, x, y0 + g - 2, 1, 2, r() < .3 ? '#5f6be0' : '#38339a'); }
    if (wide) for (i = 0; i < W * 9 / 60; i++) R(c, r() * W, y0 + 4 + r() * 9, 1 + r() * 3, 1, '#151140');
  }

  function bubble(x, y, w, kind) { R(X, x + 1, y, w - 2, 7, '#fff'); R(X, x, y + 1, w, 5, '#fff'); R(X, x + 2, y + 7, 2, 1, '#fff'); if (kind === 1) { R(X, x + 2, y + 3, 1, 1, '#2a1f86'); R(X, x + 4, y + 3, 1, 1, '#2a1f86'); R(X, x + 6, y + 3, 1, 1, '#2a1f86'); } else if (kind === 2) { R(X, x + 3, y + 1, 3, 1, '#2a1f86'); R(X, x + 5, y + 2, 1, 1, '#2a1f86'); R(X, x + 4, y + 3, 1, 1, '#2a1f86'); R(X, x + 4, y + 5, 1, 1, '#2a1f86'); } else { R(X, x + 2, y + 2, w - 4, 1, '#5a35d0'); R(X, x + 2, y + 4, Math.max(2, w - 6), 1, '#5a35d0'); } }
  /* who is home. k = seconds, s = state, age = seconds since the light changed */
  function home(i, s, k, age, gone) {
    var L = s === 0 ? 0 : s === 1 ? 1 : 2;
    function cat(x, y, f, hop, talk) { var up = calm ? 0 : Math.round(Math.max(0, Math.sin(k * (hop || 1.6) + f * 1.7)) * (hop > 4 ? 2 : .8)); X.drawImage(people[L][f % 8][!calm && (k + f * 1.3) % 4.3 > 4.15 ? 1 : 0], Math.round(x), y - 10 - up); if (talk) bubble(Math.round(x) - 1, y - 20 - up, 9, talk - 1); }
    function turn(n, len) { return calm ? 0 : Math.floor(k / len) % n; }
    if (s === 2) { /* the ones who were here walk out */
      if (!calm && age < 2.2 && gone > 0) for (var g = 0; g < gone; g++) { var wx = 12 + g * 13 + age * 26; if (wx < RW - 6) cat(wx, 31, g + i, 7); }
      if (i === 1 && (calm || age > 1) && turn(3, 1.6) < 2) bubble(45, 3, 9, 0);
      if (i === 3) { var lost = calm ? .4 : Math.sin(k * .45) * .5 + .5; cat(4 + lost * 44, 31, 5, 3); }
      if (i === 7) { X.drawImage(BOSS[0], 22, 21 - (calm ? 0 : Math.round(Math.abs(Math.sin(k * 6)) * .7))); }
      return;
    }
    if (i === 0) { if (s === 0) { var w = calm ? .5 : (k * .16) % 1; cat(9 + w * 42, 31, 2, 6); var w2 = calm ? .1 : (k * .16 + .5) % 1; cat(9 + w2 * 42, 31, 4, 6); cat(50, 31, 0, 1.6, turn(2, 1.5) ? 1 : 0); } else cat(22, 31, 2, 1, 3); }
    if (i === 1) { if (s === 0) { var t1 = turn(3, 1.3); cat(15, 31, 2, 1.8, t1 === 0 ? 1 : 0); cat(35, 27, 1, 1.4, t1 === 1 || calm ? 1 : 0); cat(46, 27, 6, 1.4, t1 === 2 ? 1 : 0); } else { cat(15, 31, 2, 1, 2); var h = calm ? 2 : k * 2; R(X, 42, 10, 1, 1, '#fff'); R(X, 42 + Math.cos(h) * 2, 10 + Math.sin(h) * 2, 1, 1, '#fff'); R(X, 42 + Math.cos(h) * 1.2, 10 + Math.sin(h) * 1.2, 1, 1, '#fff'); if (turn(4, 1.6) === 3) cat(46, 27, 3, 1, 1); } }
    if (i === 2) { var who = turn(6, .9); (s === 0 ? [0, 1, 2, 3, 4, 5] : [1, 4, 6]).forEach(function (f, n) { cat(s === 0 ? 5 + n * 8.6 : 11 + n * 15, n % 2 ? 23 : 31, f + (n % 2 ? 1 : 0), 1.7, s === 0 ? (n === who || n === (who + 3) % 6 ? 1 : 0) : (turn(3, 2) === n ? 1 : 0)); }); }
    if (i === 3) (s === 0 ? [0, 2, 3, 5] : [3, 4]).forEach(function (n) { cat(4 + n * 9 + (calm ? 0 : Math.sin(k * .7 + n) * 2), 31, n + 1, 1.8); });
    if (i === 4) { cat(27, 24, 1, s === 0 ? 5 : 1.5, s === 0 ? 1 : 0); (s === 0 ? [0, 1, 2, 3, 4, 5, 6] : [3]).forEach(function (n) { cat(2 + n * 8.2, 34, n + 2, 5 + n % 3); }); }
    if (i === 5) { cat(13, 31, 3, 1.8); if (s === 0) { cat(31, 31, 7, 1.6); } else bubble(12, 11, 9, 2); }
    if (i === 6) (s === 0 ? [0, 1, 2] : [0, 2]).forEach(function (n) { cat(6 + n * 18, 31, [6, 0, 1][n], 1.6, s === 0 ? 0 : (turn(2, 1.8) === (n ? 1 : 0) ? 3 : 0)); });
    if (i === 7) { if (s === 0) { X.drawImage(BOSS[0], 0, 0, 7, 6, 48, 16, 7, 6); R(X, 49, 19, 1, 1, '#fff'); R(X, 53, 19, 1, 1, '#fff'); R(X, 49, 20, 2, 1, '#130f3a'); R(X, 52, 20, 2, 1, '#130f3a'); var z = calm ? .5 : (k * .4) % 1, zx = 45 - z * 5, zy = 15 - z * 9; R(X, zx, zy, 4, 1, '#fff'); R(X, zx + 2, zy + 1, 1, 1, '#fff'); R(X, zx + 1, zy + 2, 1, 1, '#fff'); R(X, zx, zy + 3, 4, 1, '#fff'); } else X.drawImage(BOSS[1], 22, 21); }
  }

  function paint(t) {
    if (!sky) return; var k = calm ? 3 : t / 1000, i, lit = 0;
    X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, W, H); X.drawImage(sky, 0, 0);
    stars.forEach(function (s) { var f = Math.sin(k * 1.3 + s[2] * 5); if (f > -.6) R(X, s[0], s[1], 1, 1, s[3] ? '#9fe6ff' : '#7d74d8'); });
    var y0 = gy + Math.round(cam), hy = y0 - HH;
    R0.forEach(function (r) { lit += r.s === 0 ? 1 : r.s === 1 ? .4 : 0; }); X.globalAlpha = .25 + lit / 8 * .75; X.drawImage(halo, Math.round(hx + OX + HW / 2 - halo.width / 2), Math.round(hy + HH / 2 - halo.height / 2)); X.globalAlpha = 1;
    ground(X, y0); if (wide) for (i = 0; i < 8; i++) { var cq = i & 3, cx0 = hx + OX + (HW >> 1) + (i < 4 ? -2 - cq * 3 : 1 + cq * 3); R(X, cx0 - 1, y0 + 2, 3, H - y0, '#07061a'); R(X, cx0, y0 + 2, 1, H - y0, tone(i)); } X.drawImage(shell, hx, hy);
    for (i = 0; i < 8; i++) {
      var r = R0[i], p = pos(i), age = (t - r.t) / 1000, a = calm ? 1 : Math.min(1, age / .5), x = hx + p[0], y = hy + p[1];
      r.shut += (r.to - r.shut) * (calm ? 1 : .22); if (Math.abs(r.to - r.shut) < .02) r.shut = r.to;
      if (y > H || y + RH < 0) continue;
      X.save(); X.beginPath(); X.rect(x, y, RW, RH); X.clip(); X.translate(x, y);
      if (r.s === null) X.drawImage(rooms[i][3], 0, 0);
      else {
        var fresh = age < .8 && !calm && r.from === null;
        X.drawImage(rooms[i][r.from === null ? 3 : r.from], 0, 0);
        if (fresh && r.s === 2) { var fl = [1, .1, .8, 0, .5, 0][Math.floor(age / .11)] || 0; X.globalAlpha = 1; X.drawImage(rooms[i][2], 0, 0); X.globalAlpha = fl * .7; X.drawImage(rooms[i][1], 0, 0); }
        else { if (fresh) a = [.8, .15, 1, .5][Math.floor(age / .09)] || 1; X.globalAlpha = a; X.drawImage(rooms[i][r.s], 0, 0); }
        X.globalAlpha = 1; home(i, r.s, k, calm ? 9 : age, r.from === null ? 2 : 0);
        if (r.s === 0) X.drawImage(soft, 29 - 13, 4 - 13);
      }
      if (i === hero && r.shut < .5) keeperIn(i, r, t, k);
      if (r.shut > 0) { var h = Math.round(RH * r.shut); R(X, 0, 0, RW, h, '#17124a'); for (var j = h - 3; j > -3; j -= 3) { R(X, 0, j, RW, 1, '#2a2278'); } R(X, 0, h - 1, RW, 1, '#5a4be0'); }
      X.restore();
      if (i === hero && (at >= 0)) { var on = calm || Math.sin(k * 4) > -.4, c = on ? '#7ae9ff' : '#3f7fd0'; R(X, x - 1, y - 1, RW + 2, 1, c); R(X, x - 1, y + RH, RW + 2, 1, c); R(X, x - 1, y, 1, RH, c); R(X, x + RW, y, 1, RH, c); }
    }
    if (hero < 0) { var cx = hx + OX + HW / 2 - 9, cy = hy + ROOF - 15 - 18; X.drawImage(lampGlow, Math.round(cx - 3), Math.round(cy - 7)); lantern(cx + 15, cy + 12); X.drawImage(keeper, Math.round(cx), Math.round(cy)); }
  }
  function lantern(x, y) { x = Math.round(x); y = Math.round(y); R(X, x, y - 1, 3, 1, '#35c3f3'); R(X, x, y, 3, 4, '#d8f7ff'); R(X, x + 1, y + 1, 1, 2, '#fff'); R(X, x, y + 4, 3, 1, '#35c3f3'); R(X, x - 3, y - 2, 4, 1, '#3a3680'); }
  function keeperIn(i, r, t, k) {
    var spot = [44, 20, 40, 40, 40, 26, 40, 4][i], e = calm ? 1 : Math.min(1, (t - heroT) / 650), x = Math.round(-15 + (spot - 2 + 15) * (1 - Math.pow(1 - e, 3))), y = 12 - (e < 1 && !calm ? Math.round(Math.abs(Math.sin(t / 70))) : 0);
    var ly = y + 12 + (calm ? 0 : Math.round(Math.sin(k * 1.3) * .6));
    if (r.s !== 0) X.drawImage(lampGlow, x + 16 - 20, ly - 20 + 2); X.drawImage(keeper, x, y); lantern(x + 15, ly);
  }
  function tick(t) { raf = 0; if (!seen || document.hidden) return; if (t - last > 45) { last = t; camTo = camera(); cam += (camTo - cam) * .16; if (Math.abs(cam - camTo) < .4) cam = camTo; paint(t); } raf = requestAnimationFrame(tick); }
  function kick() { if (!sky) return; if (calm) { cam = camera(); paint(now()); } else if (!raf) raf = requestAnimationFrame(tick); }
  if (X) {
    cv.setAttribute('aria-hidden', 'true'); art.appendChild(cv);
    document.addEventListener('visibilitychange', kick);
    new IntersectionObserver(function (en) { seen = en[0].isIntersecting; kick(); }).observe(art);
    var rz = 0; new ResizeObserver(function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(size); }).observe(art);
  }
  /* ── under the house: eight cables, a tunnel, and the den where the small Joey minds the fuse box ── */
  var land = $('#ckUnder'), pit = $('#ckSoil'), doors = KEYS.map(function (k) { return $('#room-' + k); }), glass = [], uv, U, g = null, keyA = '', keyB = '', soilA, soilB, gems = [], uraf = 0, ulast = 0, useen = false, hot = -1, mood = '', moodT = 0, look = 0, lookTo = 0, small, torch = null, beam = 0, ray = dots(46, 'rgba(92,84,220,.26)', 1.15);
  var T0 = X;
  /* things people left in the ground: a dead channel, a hello nobody answered, a ping, a fish */
  var FOSSIL = [
    ['..#...#..', '..#...#..', '#########', '..#...#..', '..#...#..', '#########', '..#...#..', '..#...#..'],
    ['.###########.', '#...........#', '#..#.....#..#', '#..#........#', '#..###...#..#', '#..#.#...#..#', '#..#.#...#..#', '#...........#', '.###########.', '...##........', '...#.........'],
    ['..######..', '.#......#.', '#..###...#', '#.#..#...#', '#.#..#...#', '#..######.', '.#........', '..######..'],
    ['#.....#..#..#..###..', '##....#..#..#.#####.', '.##..##.##.##.##.###', '..##################', '.##..##.##.##.######', '##....#..#..#.#####.', '#.....#..#..#..###..']
  ];
  var JOEY = ['....rr...........', '...rKKr..........', '...rKKKr.........', '...rKiKKr........', '...rKiiKKr.......', '...rKiiiKKrrrrrrr', '...rKiiiiKKKKKKKK', '...rKKiiiKKKKKKKK', '..rKKKKKKKKKKKKKK', '..rKKKKKKKKKKKKKK',
    '.rKKKKKKKKKKKKKKK', '.rKKKKKKKKKKKKKKK', '.rKKKKKKKKKKKKKKK', '.rKKKKKKKKKKKKKKK', '.rKKKKKKKKKKKKKKK', '.rKKKKKKKKKKKKKKK', '.rKKKKKKKKKKKKKKK', '..rKKKKKKKKKKKKKK', '..rKKKKKKKKKKKKKK', '...rKKKKKKKKKKKKK', '....rrKKKKKKKKKKK', '......rrKKKKKKKKK',
    '........rNNNNNNNN', '........rNnNnNnNn', '......rrJNnNnNnNn', '....rrJJJLNNNNNNN', '..rrJJJJJLLNNNNNN', '.rJJJJJJJLLNNNNNN', '.rJJJJJJJJLLNNNNN', 'rJJJJJJJJJLLLNNNN', 'rJJJJJJJJJJLLLNNN', 'rJJJrJJJJJJJLLLNN', 'rJJJrJJJJJJJJLLLN', 'rJJJrJJJJJJJJJLLL', 'rJJJrJJJJJJJJJJLL', 'rJJJrJJJJJJJJJJLL'];

  function soil(w, h, seed, quiet) {
    var c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(c.width, c.height), d = im.data, C = ['#0a0820', '#0d0a2a', '#110d35', '#0c0928', '#100c32', '#0b0924'].map(hex), L = hex('#241d66'), i, a, b;
    for (b = 0; b < c.height; b++) for (a = 0; a < c.width; a++) {
      var q = b + (seed ? 60 : 0) + 6 * Math.sin(a * .021 + 2) + 3 * Math.sin(a * .057), n = Math.max(0, Math.floor(q / 52)), f = q - n * 52, k = n % 6, p = C[k];
      if (n && f < 9 && f * 1.8 < B[(b & 3) * 4 + (a & 3)]) p = C[(n - 1) % 6];
      if (n && f < 1 && !inside(quiet, a, b)) p = L;
      i = (b * c.width + a) * 4; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
    }
    x.putImageData(im, 0, 0); return c;
  }
  function inside(list, x, y) { return list.some(function (q) { return x >= q.x && x < q.r && y >= q.y && y < q.b; }); }
  function bury(c, w, y0, y1, seed, keep, off) {
    var x = c.getContext('2d'), r = rng(seed), used = keep.slice(), n;
    function put(iw, ih, tries, draw) {
      for (var t = 0; t < tries; t++) { var a = 2 + r() * (w - iw - 4) | 0, b = y0 + r() * (y1 - y0 - ih) | 0, q = { x: a - 4, y: b - 4, r: a + iw + 4, b: b + ih + 4 };
        if (b < y0 || used.some(function (u) { return q.x < u.r && q.r > u.x && q.y < u.b && q.b > u.y; })) continue; used.push(q); draw(a, b); return; }
    }
    var area = w * (y1 - y0), many = Math.min(1.6, area / 26000);
    for (n = 0; n < Math.round(4 * many); n++) (function (s) { put(s[0].length + 6, s.length + 6, 40, function (a, b) { var W1 = s[0].length + 6, H1 = s.length + 6; for (var j = 0; j < H1; j++) { var k = j < 2 || j > H1 - 3 ? 3 - Math.min(j, H1 - 1 - j) : 0; R(x, a + k, b + j, W1 - k * 2, 1, j ? '#1a1552' : '#3b32a0'); } s.forEach(function (l, j) { for (var i = 0; i < l.length; i++) if (l[i] === '#') { R(x, a + 3 + i, b + 4 + j, 1, 1, '#0c0a2c'); R(x, a + 3 + i, b + 3 + j, 1, 1, '#7d72e0'); } }); }); })(FOSSIL[(n + (seed & 3)) % 4]);
    for (n = 0; n < Math.round(5 * many); n++) (function (cy) { put(12, 13, 30, function (a, b) { [[1, 7, 4], [4, 0, 11], [8, 4, 7]].forEach(function (s, j) { for (var i = 0; i < s[2]; i++) { var ww = i < 2 ? i + 1 : 3; R(x, a + s[0], b + s[1] + i, ww, 1, cy ? '#2a78d8' : '#6a35d0'); R(x, a + s[0], b + s[1] + i, 1, 1, cy ? '#8fe6ff' : '#cfa6ff'); } gems.push([a + s[0], b + s[1] + off, j + a]); }); R(x, a - 1, b + 10, 14, 2, '#1f195e'); R(x, a - 1, b + 10, 14, 1, '#352c92'); R(x, a + 1, b + 12, 10, 1, '#15103f'); }); })(n & 1);
    for (n = 0; n < Math.round(34 * many); n++) { var sw = 5 + r() * 11 | 0, sh = 3 + r() * 5 | 0; (function (sw, sh) { put(sw, sh, 12, function (a, b) { for (var j = 0; j < sh; j++) { var k = j === 0 || j === sh - 1 ? 2 : sh > 4 && (j === 1 || j === sh - 2) ? 1 : 0; R(x, a + k, b + j, sw - k * 2, 1, j ? j === sh - 1 ? '#100c36' : '#1a1550' : '#352c92'); } }); })(sw, sh); }
    for (n = 0; n < area / 260; n++) { var sx = r() * w | 0, sy = y0 + r() * (y1 - y0) | 0; if (!inside(keep, sx, sy)) R(x, sx, sy, 1 + r() * 3, 1, r() < .5 ? '#1d1758' : '#15103f'); }
  }
  function lit(w, h, cols, f) { var c = mk(w, h); dither(c.getContext('2d'), 0, 0, c.width, c.height, cols, f); return c; }

  /* the tunnel: th high, a lamp at every second post */
  function posts() { var step = g.w > 200 ? 54 : 44, a = [], x; for (x = step / 2; x < g.w + step; x += step) a.push(Math.round(x)); return a; }
  function tunnel(x, th) {
    var P0 = posts(), a, fill = lit(g.w, th, ['#0b0926', '#171250', '#271e84', '#3c30b4'], function (i, j) { var v = 0; P0.forEach(function (p, n) { if (n & 1) return; v = Math.max(v, 1 - Math.hypot((i - p) / 46, (j - 9) / 26)); }); return v; });
    for (a = 0; a < g.w; a++) { var up = 4 + Math.round(Math.sin(a * .13) * 1.2 + Math.sin(a * .41)), lo = th - 5; x.drawImage(fill, a, up, 1, lo - up, a, up, 1, lo - up); R(x, a, up, 1, 1, '#3b32a0'); }
    R(x, 0, th - 5, g.w, 1, '#8b7bff'); R(x, 0, th - 4, g.w, 3, '#1a1550'); for (a = 2; a < g.w; a += 7) R(x, a, th - 3, 4, 1, '#3b32a0');
    P0.forEach(function (p, n) { R(x, p - 13, 5, 28, 3, '#3a2f96'); R(x, p - 13, 5, 28, 1, '#6a5cf0'); [p - 11, p + 10].forEach(function (q) { R(x, q, 8, 3, th - 13, '#2d2478'); R(x, q, 8, 1, th - 13, '#6a5cf0'); }); if (!(n & 1)) { R(x, p, 8, 1, 3, '#8b7bff'); R(x, p - 1, 11, 3, 3, '#eafaff'); } });
  }
  /* the den. Everything hangs on: fuse box left, Joey behind the desk, screen right */
  function denSpots(w, h) { return { fuse: 15, jx: Math.round(w > 130 ? w * .55 : w * .5), desk: h - 26, floor: h - 9 }; }
  function den(c, w, h) {
    var x = c, s = denSpots(w, h), j, i, r = rng(21), fill = lit(w, h, ['#0e0b34', '#1b1566', '#2b2aa6', '#3f55e0', '#5b8cf8'], function (a, b) { return 1.02 - Math.hypot((a - s.jx) / 74, (b - 34) / 56); });
    for (j = 0; j < h; j++) { var q = Math.min(j, h - 1 - j), k = (q < 12 ? 12 - Math.sqrt(144 - (12 - q) * (12 - q)) : 0) + (j < h - 9 ? 1.5 + Math.sin(j * .4) * 1.1 + Math.sin(j * .9) * .7 : 0); k = Math.round(k); x.drawImage(fill, k, j, w - k * 2, 1, k, j, w - k * 2, 1); R(x, k, j, 1, 1, '#4b3fc0'); R(x, w - k - 1, j, 1, 1, '#2f63d8'); if (!j) R(x, k, 0, w - k * 2, 1, '#4b3fc0'); }
    /* floor, beams */
    R(x, 6, s.floor, w - 12, 9, '#17124a'); R(x, 4, s.floor, w - 8, 1, '#8b7bff'); for (i = 10; i < w - 10; i += 17) R(x, i, s.floor + 1, 1, 7, '#0e0b34'); R(x, 6, s.floor + 4, w - 12, 1, '#0e0b34');
    [6, w - 10].forEach(function (a) { R(x, a, 6, 4, s.floor - 6, '#2d2478'); R(x, a, 6, 1, s.floor - 6, '#6a5cf0'); }); R(x, 3, 6, w - 6, 4, '#3a2f96'); R(x, 3, 6, w - 6, 1, '#8b7bff');
    /* fuse box */
    R(x, s.fuse, 21, 26, 31, '#8b7bff'); R(x, s.fuse + 1, 22, 24, 29, '#120e3e'); R(x, s.fuse + 1, 22, 24, 4, '#2a2280'); R(x, s.fuse + 4, 23, 12, 1, '#dfe6ff'); R(x, s.fuse + 19, 23, 3, 2, '#7ae9ff'); R(x, s.fuse + 2, 52, 22, 1, '#0e0b34');
    /* shelf with books */
    if (w > 128) { var bx = w - 44; R(x, bx, 29, 30, 2, '#8b7bff'); R(x, bx, 31, 30, 1, '#1b1566'); for (i = 0; i < 9; i++) { var bh = 6 + r() * 4 | 0; R(x, bx + 2 + i * 3, 29 - bh, 2, bh, ['#c58bff', '#7ad9ff', '#f1f4ff', '#4c7cfb', '#a066ff'][i % 5]); } }
    /* plant */
    if (w > 128) { var px = s.fuse + 31; R(x, px, s.floor - 9, 10, 9, '#0c0a2c'); R(x, px, s.floor - 9, 10, 1, '#8b7bff'); [[0, 13, -3], [3, 20, -1], [5, 26, 0], [7, 17, 1], [9, 11, 3]].forEach(function (l) { for (j = 0; j < l[1]; j++) { var bend = Math.round(l[2] * Math.pow(j / l[1], 2)), ww = j > l[1] - 3 ? 1 : 2; R(x, px + l[0] + bend, s.floor - 10 - j, ww, 1, j % 5 === 2 ? '#1a6fa8' : '#1f97c4'); R(x, px + l[0] + bend, s.floor - 10 - j, 1, 1, '#6fe3ff'); } }); }
    /* lamp over the desk */
    R(x, s.jx, 10, 1, 6, '#0c0a2c'); R(x, s.jx - 4, 16, 9, 2, '#0c0a2c'); R(x, s.jx - 6, 18, 13, 1, '#0c0a2c'); R(x, s.jx - 4, 19, 9, 1, '#f4fbff');
  }
  function deskOf(s, w) { /* in front of him */
    var a = s.jx - 31, b = Math.min(w - 11, s.jx + 46), y = s.desk, mx = Math.min(w - 40, s.jx + 17);
    R(X, a, y, b - a, 2, '#cfd6ff'); R(X, a, y + 2, b - a, 2, '#4b3fc0'); R(X, a + 2, y + 4, b - a - 4, s.floor - y - 4, '#1b1560'); R(X, a + 2, y + 4, b - a - 4, 1, '#0e0b34'); for (var i = a + 14; i < b - 6; i += 18) R(X, i, y + 5, 1, s.floor - y - 5, '#120e3e');
    return { mug: a + 1, mon: mx };
  }
  function drawJoey(x, y, k, s, t) {
    X.drawImage(small, x, y); var blink = !calm && k % 5.2 > 5.04, dx = Math.round(look * 1.3), e = '#5fdcff';
    [6, 21].forEach(function (a, n) {
      if (blink) { R(X, x + a, y + 13, 7, 1, '#2f86c8'); return; }
      R(X, x + a + (n ? 2 : 0), y + 10, 5, 1, '#2a7fd0'); R(X, x + a, y + 11, 7, 3, e); R(X, x + a + 1, y + 14, 5, 1, '#2a7fd0'); R(X, x + a, y + 13, 1, 1, '#2a7fd0'); R(X, x + a + 6, y + 13, 1, 1, '#2a7fd0');
      R(X, x + a + 3 + dx, y + 11, 2, 3, '#05040f'); R(X, x + a + 2 + dx, y + 11, 1, 1, '#fff');
    });
    R(X, x + 25, y + 7, 1, 3, '#e07a68'); R(X, x + 26, y + 5, 1, 2, '#e07a68'); R(X, x + 25, y + 15, 1, 2, '#e07a68');
    if (!calm && k % 7 > 6.7) { R(X, x + 4, y, 3, 1, '#2b2aa6'); }
    var wave = mood === 'call'; if (!wave) R(X, x + 6, y + 34, 7, 3, '#090817'), R(X, x + 6, y + 34, 7, 1, '#6a4bd0');
    R(X, x + 21, y + 34, 7, 3, '#090817'); R(X, x + 21, y + 34, 7, 1, '#2f86c8');
    if (wave) { var w = calm ? 0 : Math.round(Math.sin((t - moodT) / 110) * 1.6); R(X, x - 6, y + 21, 6, 13, '#a066ff'); R(X, x - 5, y + 22, 6, 13, '#161433'); R(X, x - 6 + w, y + 13, 7, 8, '#a066ff'); R(X, x - 5 + w, y + 14, 6, 8, '#090817'); [0, 2, 4].forEach(function (q) { R(X, x - 5 + w + q, y + 14, 1, 2, '#c58bff'); }); R(X, x - 4 + w, y + 18, 3, 2, '#c58bff'); }
  }
  function talk(x, y) { R(X, x + 1, y, 17, 13, '#fff'); R(X, x, y + 1, 19, 11, '#fff'); R(X, x + 3, y + 13, 3, 1, '#fff'); R(X, x + 2, y + 14, 2, 1, '#fff'); [[4, 3, 1, 7], [5, 6, 2, 1], [7, 6, 1, 4], [10, 3, 1, 1], [10, 5, 1, 5], [14, 3, 1, 4], [14, 9, 1, 1]].forEach(function (q) { R(X, x + q[0], y + q[1], q[2], q[3], '#2a1f86'); }); }

  /* measure the page, then dig only what changed: opening a card moves the lower ground, it does not redraw it */
  function dig() {
    if (!U) return; var b = land.getBoundingClientRect(), p = wide ? P : 3; if (!b.width) return;
    if (land.style.getPropertyValue('--u') !== p + 'px') { land.style.setProperty('--u', p + 'px'); b = land.getBoundingClientRect(); }
    function at0(e, m) { var r = e.getBoundingClientRect(); return { x: Math.round((r.left - b.left) / p) - m, y: Math.round((r.top - b.top) / p) - m, r: Math.round((r.right - b.left) / p) + m, b: Math.round((r.bottom - b.top) / p) + m }; }
    g = { p: p, w: Math.ceil(b.width / p), h: Math.ceil(b.height / p), one: innerWidth <= 860, tx: wide ? hx + OX + (HW >> 1) : 0, tun: at0($('#ckTun'), 0), den: at0($('#ckDen'), 0), head: at0($('#ckHead'), 5), text: at0($('#ckMe'), 5) };
    g.cards = doors.map(function (d) { var q = at0(d, 0), s = at0(d.querySelector('summary'), 0); q.cy = (s.y + s.b) >> 1; return q; });
    if (uv.width !== g.w || uv.height !== g.h) { uv.width = g.w; uv.height = g.h; uv.style.width = g.w * p + 'px'; uv.style.height = g.h * p + 'px'; }
    var top0 = g.cards[0].y, ka = [g.w, p, top0, g.head.r].join(), th = g.tun.b - g.tun.y, dy = g.den.y - g.tun.y, dw = g.den.r - g.den.x, dh = g.den.b - g.den.y, kb = [g.w, p, th, dy, g.den.x, dw, dh, g.text.y - g.tun.y, g.text.b - g.text.y, g.h - g.tun.y].join();
    if (ka !== keyA || soilA.height < g.tun.y) {
      gems = gems.filter(function (q) { return q[3]; }); var old = gems; gems = []; keyA = ka; soilA = soil(g.w, g.tun.y + 160, 0, [g.head]);
      bury(soilA, g.w, 6, top0 - 18, 41, [g.head].concat(g.one ? [] : [{ x: g.tx - 18, y: 0, r: g.tx + 18, b: top0 }]), 0); gems = gems.concat(old);
    }
    if (kb !== keyB) {
      keyB = kb; var up = gems.filter(function (q) { return !q[3]; }); gems = []; soilB = soil(g.w, g.h - g.tun.y + 2, 5, [{ x: g.text.x, y: g.text.y - g.tun.y, r: g.text.r, b: g.text.b - g.tun.y }]);
      bury(soilB, g.w, th + 3, g.h - g.tun.y - 22, 58, [{ x: g.text.x, y: g.text.y - g.tun.y, r: g.text.r, b: g.text.b - g.tun.y }, { x: g.den.x - 3, y: 0, r: g.den.r + 3, b: dy + dh + 3 }], 0);
      gems.forEach(function (q) { q[3] = 1; }); gems = up.concat(gems);
      var x = soilB.getContext('2d'), lx = g.den.r - 27, n; tunnel(x, th);
      x.save(); x.translate(g.den.x, dy); den(x, dw, dh); x.restore();
      R(x, lx - 1, th - 5, 13, dy - th + 12, '#17124a'); R(x, lx - 1, th - 5, 1, dy - th + 11, '#4b3fc0'); R(x, lx + 11, th - 5, 1, dy - th + 11, '#2f63d8'); R(x, lx + 2, th - 9, 1, dy - th + 26, '#b9b0ff'); R(x, lx + 8, th - 9, 1, dy - th + 26, '#b9b0ff'); for (n = th - 7; n < dy + 16; n += 3) R(x, lx + 3, n, 5, 1, '#8b7bff');
    }
    wires(); upaint(now());
  }
  function wires() {
    var c = g.cards, t0 = Math.min(c[0].y, c[4].y), b0 = Math.max(c[3].b, c[7].b), fx = g.den.x + 15 + 13, fy = g.den.y + 21, m = c[0].x, gap = Math.max(1, Math.min(3, Math.floor((m - 5) / 4)));
    g.run = c.map(function (q, i) {
      var k = i & 3, d = i < 4 ? -1 : 1, bx = d < 0 ? fx - 2 - k * 3 : fx + 1 + k * 3, ux = d < 0 ? g.tx - 2 - k * 3 : g.tx + 1 + k * 3, lane, pts, len = 0;
      if (g.one) { lane = Math.max(1, m - 5); pts = [[fx, fy], [fx, b0 + 9], [lane, b0 + 9], [lane, 0]]; }
      else { lane = d < 0 ? m - 4 - k * gap : c[4].r + 3 + k * gap; pts = [[bx, fy], [bx, b0 + 6 + k * 2], [lane, b0 + 6 + k * 2], [lane, t0 - 6 - k * 2], [ux, t0 - 6 - k * 2], [ux, 0]]; }
      for (var n = 1; n < pts.length; n++) len += Math.abs(pts[n][0] - pts[n - 1][0]) + Math.abs(pts[n][1] - pts[n - 1][1]);
      return { pts: pts, len: len, lane: lane, d: g.one ? -1 : d, edge: d < 0 || g.one ? q.x : q.r, cy: q.cy };
    });
  }
  function seg(a, b, f, fat) { R(X, Math.min(a[0], b[0]) - fat, Math.min(a[1], b[1]) - fat, Math.abs(a[0] - b[0]) + 1 + fat * 2, Math.abs(a[1] - b[1]) + 1 + fat * 2, f); }
  function spot(r, d) { for (var n = 1; n < r.pts.length; n++) { var a = r.pts[n - 1], b = r.pts[n], l = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (d <= l) return [a[0] + Math.sign(b[0] - a[0]) * d, a[1] + Math.sign(b[1] - a[1]) * d]; d -= l; } return r.pts[r.pts.length - 1]; }
  function tone(i) { var s = R0[i].s; return i === hot ? '#8fecff' : s === 0 ? '#2f8fe0' : s === 1 ? '#5a49c8' : s === 2 ? '#37327a' : '#3b3590'; }

  function cables(k) {
    var i, n, r, s;
    for (i = 0; i < 8; i++) { r = g.run[i]; if (g.one && i) break; for (n = 1; n < r.pts.length; n++) seg(r.pts[n - 1], r.pts[n], '#07061a', 1); }
    for (i = 0; i < 8; i++) { r = g.run[i]; if (g.one && i) break; for (n = 1; n < r.pts.length; n++) seg(r.pts[n - 1], r.pts[n], g.one ? '#5a49c8' : tone(i), 0); }
    for (i = 0; i < 8; i++) {
      r = g.run[i]; s = R0[i].s; var out = s === 2 && i !== hot, x = r.d < 0 ? r.lane : r.edge, w = Math.abs(r.edge - r.lane);
      R(X, x + (r.d < 0 ? 1 : 0), r.cy - 1, w, 3, '#07061a'); R(X, x, r.cy, w + (r.d < 0 ? 0 : 1), 1, tone(i));
      R(X, r.d < 0 ? r.edge - 2 : r.edge, r.cy - 2, 2, 5, out ? '#37327a' : '#dfe6ff'); R(X, r.lane - 1, r.cy - 1, 3, 3, out ? '#37327a' : tone(i)); if (!out) R(X, r.lane, r.cy, 1, 1, '#fff');
      if (out && !calm) { var z = (k * 1.1 + i * .37) % 1.9; if (z < .22) { R(X, r.lane - 1, r.cy - 3, 1, 1, '#fff'); R(X, r.lane + 2, r.cy - 2, 1, 1, '#7ae9ff'); R(X, r.lane, r.cy + 3, 1, 1, '#c58bff'); if (z < .1) R(X, r.lane - 1, r.cy - 1, 3, 3, '#fff'); } }
    }
    if (calm) return;
    for (i = 0; i < 8; i++) {
      r = g.run[i]; s = R0[i].s; if (s === null || (s === 2 && i !== hot)) continue; var fast = i === hot ? 90 : s === 0 ? 42 : 16, gapp = i === hot ? 46 : g.one ? 260 : s === 0 ? 96 : 150, d0 = (k * fast + i * 37) % gapp;
      for (var d = d0; d < r.len; d += gapp) { for (n = 3; n >= 0; n--) { if (d - n < 0) continue; var o = spot(r, d - n); R(X, o[0], o[1], 1, 1, n === 0 ? '#fff' : s === 1 && i !== hot ? '#a99bff' : '#8fecff'); } }
    }
  }
  function below(k, t) { /* the tunnel and the den, the parts that move */
    var ty = g.tun.y, th = g.tun.b - ty, i, f = ty + th - 5, x;
    X.save(); X.beginPath(); X.rect(0, ty + 5, g.w, th - 10); X.clip(); posts().forEach(function (p, n) { if (!(n & 1)) X.drawImage(lampGlow, p - 20, ty + 12 - 20); }); X.restore();
    function cat(x, n, up, bulb, still) { var h = calm || still ? 0 : Math.round(Math.max(0, Math.sin(k * 7 + n)) * 1.4); X.drawImage(people[0][n % 8][!calm && (k + n * 1.3) % 4.3 > 4.15 ? 1 : 0], Math.round(x), f - 10 - h - (up || 0)); if (bulb) { R(X, Math.round(x) + 2, f - 14 - h, 3, 3, '#eafaff'); R(X, Math.round(x) + 3, f - 11 - h, 1, 1, '#8b7bff'); } }
    var span = g.w + 80; x = calm ? g.w * .3 : (k * 9) % span - 50;
    cat(x, 1); cat(x - 9, 5); R(X, x + 9, f - 9, 17, 6, '#8b7bff'); R(X, x + 10, f - 8, 15, 5, '#1b1566'); for (i = 0; i < 5; i++) R(X, x + 10 + i * 3, f - 11 - (i & 1), 2, 3, i & 1 ? '#eafaff' : '#8fecff'); [11, 20].forEach(function (q) { R(X, x + q, f - 3, 3, 3, '#dfe6ff'); });
    for (i = 0; i < Math.max(1, Math.round(g.w / 120)); i++) { x = calm ? g.w * (.55 + i * .16) : span - 40 - (k * 13 + i * 118) % span; cat(x, i + 2, 0, true); }
    var w = g.den.r - g.den.x, h = g.den.b - g.den.y, s = denSpots(w, h); X.save(); X.translate(g.den.x, g.den.y);
    for (i = 0; i < 8; i++) { var q = R0[i].s, lx = s.fuse + 3 + (i & 3) * 5.4, ly = 28 + (i >> 2) * 12, on = q === 0 || i === hot || (q === 1 && (calm || Math.sin(k * 5 + i * 2) > -.5)); R(X, lx, ly, 4, 4, i === hot ? '#fff' : on ? q === 1 ? '#8a7cf0' : '#7ae9ff' : '#2a2570'); R(X, lx + 1, ly + 5, 2, 5, '#07061a'); R(X, lx + 1, ly + (q === 2 && i !== hot ? 8 : 5), 2, 2, '#dfe6ff'); }
    drawJoey(s.jx - 17, s.desk - 35, k, s, t); var o = deskOf(s, w), my = s.desk;
    R(X, s.jx - 11, my - 1, 7, 2, mood === 'call' ? '#cfd6ff' : '#090817'); if (mood === 'call') R(X, s.jx - 11, my - 1, 7, 1, '#090817'); R(X, s.jx + 4, my - 1, 7, 2, '#090817');
    /* mug */
    R(X, o.mug - 2, my - 6, 3, 4, '#8b7bff'); R(X, o.mug - 1, my - 5, 1, 2, '#1b1566'); R(X, o.mug, my - 7, 7, 7, '#0c0a2c'); R(X, o.mug, my - 7, 7, 1, '#cfd6ff'); R(X, o.mug, my - 7, 1, 7, '#8b7bff'); R(X, o.mug + 2, my - 5, 1, 1, '#c58bff'); R(X, o.mug + 4, my - 5, 1, 1, '#7ad9ff'); R(X, o.mug + 2, my - 4, 3, 2, '#7ad9ff');
    for (i = 0; i < 3; i++) { var st = calm ? i * 3 : (k * 3 + i * 3) % 9; R(X, o.mug + 3 + Math.round(Math.sin(st * .9 + i) * 1.2), my - 9 - st, 1, 1, st > 6 ? '#4a55c8' : '#c9dcff'); }
    /* screen: the server he is looking after. On "See the work" the line goes up */
    var a = o.mon, top1 = my - 23; R(X, a, top1, 29, 20, '#0a0820'); R(X, a, top1, 29, 1, '#8b7bff'); R(X, a, top1, 1, 20, '#8b7bff'); R(X, a + 28, top1, 1, 20, '#7ad9ff'); R(X, a, top1 + 19, 29, 1, '#7ad9ff'); R(X, a + 12, my - 3, 5, 3, '#8b7bff');
    if (mood === 'work') { var g1 = calm ? 24 : Math.min(24, (t - moodT) / 28); for (i = 0; i < g1; i++) { var v = Math.pow(i / 24, 1.8) * 13 + Math.sin(i * 1.3) * .8 + 1.5; R(X, a + 2 + i, top1 + 17 - v, 1, v, '#2a2f9a'); R(X, a + 2 + i, top1 + 17 - v, 1, 2, i > g1 - 3 ? '#fff' : '#7ae9ff'); } }
    else { [[4, 4, 1, 2], [5, 5, 1, 1], [11, 4, 1, 2], [10, 5, 1, 1], [4, 6, 8, 5], [5, 11, 6, 1], [6, 12, 3, 1]].forEach(function (q, n) { R(X, a + q[0], top1 + q[1], q[2], q[3], '#5a35d0'); }); R(X, a + 5, top1 + 8, 2, 1, '#7ae9ff'); R(X, a + 9, top1 + 8, 2, 1, '#7ae9ff'); for (i = 0; i < 5; i++) { var nw = !calm && Math.floor(k * .8) % 5 === i; R(X, a + 16, top1 + 3 + i * 3, 1, 1, nw ? '#fff' : '#c58bff'); R(X, a + 18, top1 + 3 + i * 3, 4 + (i * 5 + 3) % 5, 1, nw ? '#fff' : '#4c55b8'); } }
    if (mood === 'call') talk(s.jx - 40, s.desk - 38);
    X.restore();
  }
  function windows(t) { /* the picture on each card is its own room, in the state you gave it */
    var k = calm ? 3 : t / 1000, i, s; if (!rooms.length) return;
    for (i = 0; i < 8; i++) { X = glass[i]; s = R0[i].s; X.globalAlpha = 1; if (i === hot && s === 2) { X.drawImage(rooms[i][2], 0, 0); X.globalAlpha = calm ? .5 : Math.sin(k * 9) > -.3 ? .55 : .1; X.drawImage(rooms[i][1], 0, 0); X.globalAlpha = 1; } else X.drawImage(rooms[i][s === null ? 3 : s], 0, 0); if (s !== null) { home(i, s, k, 9, 0); if (s === 0) X.drawImage(soft, 29 - 13, 4 - 13); } }
    X = T0;
  }
  function upaint(t) {
    if (!g || !soilA || !soilB) return; var k = calm ? 3 : t / 1000, v = land.getBoundingClientRect(), y0 = Math.max(0, Math.floor(-v.top / g.p) - 2), y1 = Math.min(g.h, Math.ceil((innerHeight - v.top) / g.p) + 2); if (calm) { y0 = 0; y1 = g.h; } if (y1 <= y0) return;
    look += (lookTo - look) * .3; X = U; X.save(); X.beginPath(); X.rect(0, y0, g.w, y1 - y0); X.clip(); X.drawImage(soilA, 0, 0); X.drawImage(soilB, 0, g.tun.y);
    if (torch && !calm) { /* the pointer is a torch: it lights the ground, never the words */
      var mx = (torch[0] - v.left) / g.p, my = (torch[1] - v.top) / g.p, dark = [g.head, g.text]; beam += ((inside(dark, mx, my) ? 0 : 1) - beam) * .25; torch[2] += (mx - torch[2]) * .45; torch[3] += (my - torch[3]) * .45;
      if (beam > .03) { X.save(); X.beginPath(); X.rect(0, 0, g.w, g.h); dark.forEach(function (q) { X.rect(q.x, q.y, q.r - q.x, q.b - q.y); }); X.clip('evenodd'); X.globalCompositeOperation = 'lighter'; X.globalAlpha = beam; X.drawImage(ray, Math.round(torch[2]) - 46, Math.round(torch[3]) - 46); X.restore(); }
    }
    gems.forEach(function (q) { if (Math.sin(k * 1.7 + q[2] * 2.1) > .72) R(X, q[0], q[1] + (q[3] ? g.tun.y : 0), 1, 1, '#fff'); });
    below(k, t); cables(k); X.restore(); X = T0; windows(t);
  }
  function utick(t) { uraf = 0; if (!useen || document.hidden) return; if (t - ulast > 60) { ulast = t; upaint(t); } uraf = requestAnimationFrame(utick); }
  function ukick() { if (!U) return; if (calm) upaint(now()); else if (!uraf) uraf = requestAnimationFrame(utick); }
  /* headlines switch on word by word when they come into view */
  document.querySelectorAll('.ck-under .sec-title').forEach(function (h) {
    var w = h.textContent.split(' '); h.replaceChildren(); w.forEach(function (t, n) { var e = el('span', '', t); e.style.setProperty('--n', n); if (n) h.appendChild(document.createTextNode(' ')); h.appendChild(e); }); h.classList.add('ck-sign');
    new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { h.classList.add('in'); o.disconnect(); } }, { threshold: .4 }).observe(h);
  });
  if (X && land) {
    uv = document.createElement('canvas'); U = uv.getContext('2d'); pit.appendChild(uv);
    small = (function () { var c = spr(JOEY.map(function (l) { return l + l.split('').reverse().join('').replace(/r/g, 'c'); }), { r: '#a066ff', c: '#35c3f3', K: '#0a0918', i: '#6a3a72', N: '#0e0d24', n: '#201d48', J: '#171536', L: '#2c2860' }), x = c.getContext('2d');
      R(x, 1, 5, 3, 6, '#3a3f78'); R(x, 2, 6, 1, 4, '#7ae9ff'); R(x, 15, 16, 4, 1, '#5a3a78'); R(x, 16, 17, 2, 1, '#5a3a78'); R(x, 13, 19, 3, 1, '#26224e'); R(x, 18, 19, 3, 1, '#26224e'); R(x, 16, 18, 2, 1, '#26224e');
      [[3, 16], [2, 18]].forEach(function (q) { R(x, q[0], q[1], 7, 1, '#5b56a0'); R(x, 34 - q[0] - 7, q[1], 7, 1, '#5b7fc0'); }); return c; })();
    doors.forEach(function (d, i) {
      var c = mk(RW, RH); glass.push(c.getContext('2d')); d.querySelector('.ck-w').appendChild(c); var s = d.querySelector('summary');
      function on() { hot = i; ukick(); } function off() { if (hot === i) hot = doors.findIndex(function (q) { return q.open; }); ukick(); }
      d.addEventListener('pointerenter', on); d.addEventListener('pointerleave', off); s.addEventListener('focus', on); s.addEventListener('blur', off); d.addEventListener('toggle', function () { if (d.open) on(); else off(); });
    });
    [['#ckCall', 'call'], ['#ckWork', 'work']].forEach(function (q) { var e = $(q[0]); function on() { mood = q[1]; moodT = now(); ukick(); } function off() { if (mood === q[1]) mood = ''; ukick(); } ['pointerenter', 'focus', 'pointerdown'].forEach(function (n) { e.addEventListener(n, on); }); ['pointerleave', 'blur'].forEach(function (n) { e.addEventListener(n, off); }); });
    if (!calm) addEventListener('pointermove', function (e) { if (!useen || !g) return; if (e.pointerType === 'mouse') { if (!torch) torch = [0, 0, e.clientX / g.p, 0]; torch[0] = e.clientX; torch[1] = e.clientY; } var s = denSpots(g.den.r - g.den.x, 0); lookTo = Math.max(-1, Math.min(1, (e.clientX - (g.den.x + s.jx) * g.p) / 260)); }, { passive: true });
    new IntersectionObserver(function (en) { useen = en[0].isIntersecting; if (useen) ukick(); }).observe(land); document.addEventListener('visibilitychange', ukick);
    var dz = 0, ro = new ResizeObserver(function () { cancelAnimationFrame(dz); dz = requestAnimationFrame(dig); }); [land].concat([].slice.call(document.querySelectorAll('.ck-col'))).forEach(function (e) { ro.observe(e); });
  }
  /* Safari shows a button as pressed only when the page listens for touches */
  document.addEventListener('touchstart', function () {}, { passive: true });
  size(); kick(); fromLink();
})();
