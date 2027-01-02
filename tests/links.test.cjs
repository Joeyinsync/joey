// Wrong and short addresses must end where people meant to go.
// Run: node --test tests/links.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { PLACES, resolve } = require('../assets/lost.js');
const root = path.resolve(__dirname, '..');
const to = u => { const r = resolve(u); return r.place && r.place.to; };

const IG = '/games/internet-graveyard/', NRR = '/games/nobody-reads-rules/';
const GOES = {
  [IG]: ['/internet-graveyard', '/Internet_Graveyard/', '/internet-gravyard', '/interent-graveyard', '/internet', '/graveyard', '/the-internet-graveyard.html',
    '/games/graveyard', '/games/internetgraveyard', '/game/internet-graveyard', '/games/internet-graveyard.html', '/play/internet%20graveyard'],
  [NRR]: ['/nobody-reads-rules', '/nobody-reads-the-rules', '/nobody-reads-%23rules', '/games/nobodyreadsrules/', '/nobody-read-rules'],
  '/aurora': ['/aurora/', '/Aurora', '/AURORA/', '/aurorra', '/project_aurora', '/aurora).', '/aurora/whatever', '/work/aurora'],
  '/site202': ['/site202/', '/site-202', '/Site%20202', '/site_202'],
  '/crimson': ['/crimson/', '/crimsom', '/crimson-network'], '/guildstew': ['/Guildstew', '/guild', '/guildstw'],
  '/archive': ['/archive/', '/archives', '/achive'], '/games/': ['/sync-games', '/Games', '/game', '/gmaes'],
  '/games/#workshop': ['/humanarium', '/games/the-big-mute', '/nobody-is-typing'],
  '/for/kickstarter': ['/kickstarter', '/for/kickstater', '/for/kickstarter/'], '/for/game-studios': ['/studios', '/for/game-studios/', '/for/studios'],
  '/for/agencies': ['/agency', '/for/agencies/'], '/gta6': ['/gta-6', '/GTA6', '/gta-vi', '/gta6/'], '/#for': ['/for', '/for/'],
  '/#contact': ['/contact', '/Contact/', '/contct', '/hire-me'], '/#work': ['/work', '/case-studies', '/case-studies.html', '/projects'],
  '/server-check': ['/check', '/server-check/', '/test', '/Server-Check', '/servercheck', '/is-your-server-dying'],
  '/research/steam-announcements': ['/research', '/research/', '/steam-research', '/research/steam', '/stats'],
  '/privacy': ['/privacy/', '/privacy-policy', '/Privacy'], '/imprint': ['/imprint/', '/impressum'],
  '/': ['/index', '/home', '/index.html/', '/portfolio'], 'https://calendly.com/joeyinsync': ['/call', '/book-a-call', '/book']
};
for (const [want, urls] of Object.entries(GOES)) test('goes to ' + want, () => { for (const u of urls) assert.equal(to(u), want, u); });

test('a guess is never a redirect', () => {
  for (const u of ['/xyz', '/admin', '/wp-login.php', '/teams', '/foo.png', '/signature.gif', '/.well-known/x', '/%E0%A4%A', '/nobody', '/hello', '/', '']) assert.equal(to(u), null, u);
  assert.deepEqual(resolve('/nobody').options.map(o => o.to), [NRR, '/games/#workshop']);
});
test('no word leads to two places', () => {
  const seen = new Map();
  for (const p of PLACES) for (const w of p.words) { assert(!seen.has(w) || seen.get(w) === p.to, w); seen.set(w, p.to); }
});
test('every place exists', () => {
  for (const { to: u } of PLACES) {
    if (u[0] !== '/') { assert.match(u, /^https:\/\/(calendly\.com|www\.(instagram|tiktok|youtube|linkedin)\.com)\//); continue; }
    const [p, id] = u.slice(1).split('#'), f = path.join(root, !p ? 'index.html' : p.endsWith('/') ? p + 'index.html' : p + '.html');
    assert(fs.existsSync(f), u);
    if (id) assert(fs.readFileSync(f, 'utf8').includes(`id="${id}"`), u);
  }
});
test('the address of a real page never sends anyone away from it', () => {
  for (const { to: u } of PLACES) if (u[0] === '/' && u !== '/' && !u.includes('#')) assert.equal(to(u), u);
});
test('short links are up to date', () => { execFileSync(process.execPath, [path.join(root, 'tools/build-short-links.cjs'), '--check']); });
