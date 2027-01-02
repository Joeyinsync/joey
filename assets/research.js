/* /research: names on hover, and a building for the visitor's own game. Nothing is stored or sent. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var city = $('#city'), sky = $('#sky'), tip = $('#rsTip');
  if (!sky) return;

  function hide() { tip.hidden = true; }
  function show(ev) {
    var b = ev.target.closest && ev.target.closest('.blk i'); if (!b) return hide();
    var n = +b.getAttribute('data-n'), r = b.getBoundingClientRect(), s = sky.getBoundingClientRect(), f = parseFloat(getComputedStyle(city).getPropertyValue('--f')) || 6;
    tip.textContent = ''; tip.appendChild(document.createElement('b')).textContent = b.getAttribute('data-t');
    tip.appendChild(document.createTextNode(n === 1 ? '1 post' : n ? n + ' posts' : 'no posts')); tip.hidden = false;
    var x = r.left - s.left + r.width / 2 - tip.offsetWidth / 2;
    tip.style.left = Math.max(0, Math.min(x, s.width - tip.offsetWidth)) + 'px';
    tip.style.bottom = Math.min(Math.min(n, 51) * f + 10, s.height - tip.offsetHeight) + 'px';
  }
  sky.addEventListener('pointermove', show); sky.addEventListener('pointerdown', show); sky.addEventListener('pointerleave', hide);

  /* your game */
  var you = $('#you'), sel = $('#rsG'), inp = $('#rsN'), out = $('#rsOut'), me = document.createElement('i');
  me.className = 'me'; me.setAttribute('data-t', 'Your game'); you.hidden = false;
  function games(k) { return $$('.blk[data-g="' + k + '"] i:not(.me)'); }
  function part(t, bold) { out.appendChild(bold ? document.createElement('b') : document.createTextNode('')).textContent = t; }
  function draw() {
    var k = sel.value, all = games(k), n = Math.max(0, Math.min(500, Math.round(+inp.value) || 0)), more = 0, same = 0;
    all.forEach(function (i) { var v = +i.getAttribute('data-n'); if (v > n) more++; else if (v === n) same++; });
    var less = all.length - more - same, name = sel.options[sel.selectedIndex].getAttribute('data-in');
    me.style.setProperty('--n', Math.min(n, 51)); me.setAttribute('data-n', n);
    all[0].parentNode.insertBefore(me, all[more] || null);
    city.classList.add('on');
    $$('.blk,#caps li').forEach(function (e) { e.classList.toggle('sel', e.getAttribute('data-g') === k); });
    var rest = [];
    if (less) rest.push(less + ' posted less'); if (same) rest.push(same + ' posted the same');
    out.textContent = '';
    part((more || 'None') + ' of the ' + all.length + ' ' + name, true);
    part(' posted more than you' + (rest.length ? ', ' + rest.join(' and ') : '') + '. ');
    part(!n ? 'If you are busy elsewhere, say so on Steam once. It costs one post.' : more > all.length * .75 ? 'If players keep asking the same things, this is the first place to answer them.' : !more ? 'Plenty. Now check whether people read them.' : 'You are in normal company.');
  }
  sel.addEventListener('change', draw); inp.addEventListener('input', draw);
  inp.addEventListener('blur', function () { if (inp.value === '') inp.value = 0; draw(); });
  $$('[data-d]', you).forEach(function (b) { b.addEventListener('click', function () { inp.value = Math.max(0, Math.min(500, (+inp.value || 0) + +b.getAttribute('data-d'))); draw(); }); });
  out.textContent = 'Pick your stage and your number, and your game lights up in the city.';
})();
