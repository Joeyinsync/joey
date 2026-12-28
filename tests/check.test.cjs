// The server check must give a sensible answer to every one of the 6,561 possible walks through the house.
// Run: node --test tests/check.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'assets/check.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'server-check.html'), 'utf8');
const cut = (a, b) => js.slice(js.indexOf(a), js.indexOf(b, js.indexOf(a)));
const { judge, KEYS, ASK } = new Function(cut('  var KEYS =', '  /* ── the walk') + '\nreturn { judge: judge, KEYS: KEYS, ASK: ASK };')();

test('every answer sheet gets a verdict, a count of eight lights and the darkest room first', () => {
  for (let n = 0; n < 6561; n++) {
    const a = n.toString(3).padStart(8, '0').split('').map(Number), r = judge(a), max = Math.max(...a);
    assert(r.title && r.text);
    assert.equal(r.count.match(/\d+/g).reduce((x, y) => x + Number(y), 0), 8, r.count);
    assert.equal(r.order.length, a.filter(Boolean).length);
    assert.equal(new Set(r.order).size, r.order.length);
    if (max) assert.equal(a[r.order[0]], max);
  }
});
test('the worst and the best server', () => {
  assert.match(judge([2, 2, 2, 2, 2, 2, 2, 2]).title, /^Yes/); assert.equal(judge([2, 2, 2, 2, 2, 2, 2, 2]).count, '8 lights out.');
  assert.match(judge([0, 0, 0, 0, 0, 0, 0, 0]).title, /^No/); assert.equal(judge([0, 0, 0, 0, 0, 0, 0, 1]).count, '7 lights on, 1 dim.');
  assert.equal(judge([0, 0, 0, 0, 0, 0, 0, 2]).order[0], 7);
});
test('eight questions with three answers, and a room on the page for each', () => {
  assert.equal(ASK.length, 8);
  KEYS.forEach((k, i) => { assert.equal(ASK[i][1].length, 3); assert(html.includes(`id="room-${k}"`), k); });
});
