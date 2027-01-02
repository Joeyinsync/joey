// Every number on the research page must come out of the published tables. Counted again here, without the build tool.
// Run: node --test tests/research.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function csv(f) {
  const rows = []; let row = [], cell = '', quoted = false; const s = read(f);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  const head = rows.shift(); return rows.map(r => { assert.equal(r.length, head.length, r.join()); return Object.fromEntries(head.map((h, i) => [h, r[i]])); });
}
const median = a => { a = [...a].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
const games = csv('assets/data/steam-announcements-2026-games.csv'), posts = csv('assets/data/steam-announcements-2026-posts.csv');
const html = read('research/steam-announcements.html');
const text = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
const count = g => posts.filter(p => p.steam_app_id === g.steam_app_id).length;
const says = s => assert(text.includes(s), 'the page does not say: ' + s);

test('the two tables agree', () => {
  assert.equal(games.length, 75); assert.equal(posts.length, 658);
  for (const g of games) assert.equal(count(g), +g.posts_90_days, g.game);
  assert.equal(new Set(posts.map(p => p.link)).size, posts.length);
  for (const p of posts) assert(p.posted_utc >= '2026-08-30T16:31:00' && p.posted_utc < '2026-11-28T16:31:01', p.link);
});
test('medians on the page', () => {
  says(`In my sample, the median game posted ${median(games.map(count))} times in 90 days`);
  for (const [key, group] of [['soon', 'Not out yet'], ['early', 'Early Access'], ['new', 'Full release in 2026'], ['live', 'Live service'], ['older', 'Other older games']]) {
    const g = games.filter(x => x.group === group), m = median(g.map(count));
    assert(html.includes(`<li data-g="${key}"><b>${group}</b><strong>${m}</strong>`), group + ' ' + m);
    assert(html.includes(`<small>${g.length} games</small>`));
    const block = html.match(new RegExp(`<div class="blk" data-g="${key}" style="--m:${m}">(.*?)</div>`))[1];
    assert.deepEqual([...block.matchAll(/data-n="(\d+)"/g)].map(x => +x[1]), g.map(count).sort((a, b) => b - a), group);
  }
  const awards = posts.filter(p => p.steam_awards_request === 'yes');
  says(`${awards.length} posts were requests for a Steam Awards nomination. Without them the median is ${median(games.map(g => count(g) - awards.filter(p => p.steam_app_id === g.steam_app_id).length))}`);
});
test('the comparison of older games and its weak spot', () => {
  const live = games.filter(g => g.group === 'Live service').map(count), old = games.filter(g => g.group === 'Other older games'), ks = old.filter(g => g.kickstarter_pick === 'yes');
  says(`${live.filter(x => x >= 11).length} of the ${live.length} live-service games posted at least 11 times. Only ${old.filter(g => count(g) >= 11).length} of the ${old.length} other older games did.`);
  says(`${ks.length} of these ${old.length} are here because of their Kickstarter history, and ${ks.filter(g => !count(g)).length} of those ${ks.length} posted nothing. Without them the median of this group is ${median(old.filter(g => !ks.includes(g)).map(count))}, not ${median(old.map(count))}.`);
  assert.equal(old.filter(g => count(g) <= 1).length * 2, old.length); says('half posted once or not at all');
});
test('Discord and reviews on the page', () => {
  const n = v => games.filter(g => g.discord_invite_on_store_page === v).length, yes = n('yes'), no = n('no');
  assert.equal(yes + no, games.length);
  says(`${yes} of ${games.length} store pages have a direct invite`); says(`${yes} with an invite${no} without`);
  const r = games.map(g => g.english_reviews_positive_pct).filter(Boolean).map(Number).sort((a, b) => a - b), q = p => { const i = (r.length - 1) * p, a = Math.floor(i); return r[a] + (i - a) * ((r[a + 1] ?? r[a]) - r[a]); };
  says(`${q(.5)}% positive is the middle game`); says(`between ${q(.25)}% and ${q(.75)}%`); says(`English reviews, ${r.length} games`);
});
test('the table on the page is the published table', () => {
  const rows = [...html.matchAll(/<tr><th scope="row">(.*?)<\/th><td>(.*?)<\/td><td><a href="[^"]*\/app\/(\d+)"[^>]*>(\d+)<\/a><\/td><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)];
  assert.equal(rows.length, games.length);
  for (const [, , group, id, n, discord, pct] of rows) {
    const g = games.find(x => x.steam_app_id === id);
    assert.deepEqual([group, n, discord, pct], [g.group, g.posts_90_days, { yes: 'Yes', no: 'No' }[g.discord_invite_on_store_page], g.english_reviews_positive_pct ? g.english_reviews_positive_pct + '%' : '–'], g.game);
  }
});
