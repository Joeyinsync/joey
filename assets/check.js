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
  function put(i, s) { var r = R0[i]; if (s == null) { r.to = 1; if (r.s !== null) { r.t = now(); } r.s = null; } else { r.to = 0; if (r.s !== s) { r.from = r.s; r.s = s; r.t = now(); } } kick(); }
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
    camTo = camera(); if (calm || Math.abs(cam - camTo) > 90 || whole) cam = camTo; paint(now());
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
    ground(X, y0); X.drawImage(shell, hx, hy);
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
  size(); kick(); fromLink();
})();
