// Builds the real short links: /internet-graveyard, /call, /project-aurora and so on.
// GitHub Pages has no server redirects, so each one is a tiny page that sends the visitor on at once and
// carries the title and picture of the page it leads to, so a pasted link still gets the right preview.
// Where each one leads is decided in assets/lost.js. Run after changing that file or a page's title:
//   node tools/build-short-links.cjs          writes the pages
//   node tools/build-short-links.cjs --check  only says if one is out of date (used by the tests)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { resolve } = require('../assets/lost.js');

const root = path.resolve(__dirname, '..');
const LINKS = [
  'internet-graveyard', 'the-internet-graveyard', 'graveyard', 'nobody-reads-rules', 'nobody-reads-the-rules', 'sync-games',
  'project-aurora', 'crimson-network', 'site-202', 'gta-6', 'gta-vi', 'work', 'case-studies',
  'for', 'game-studios', 'kickstarter', 'agencies', 'contact', 'call', 'portfolio', 'check', 'research',
];

function fileOf(url) {
  const p = url.split('#')[0].replace(/^\//, '');
  if (!p) return 'index.html';
  return p.endsWith('/') ? p + 'index.html' : p + '.html';
}
function page(link) {
  const { place } = resolve('/' + link);
  if (!place) throw new Error('No place for /' + link + ' in assets/lost.js');
  const own = place.to[0] === '/';
  const html = fs.readFileSync(path.join(root, own ? fileOf(place.to) : 'index.html'), 'utf8');
  const metas = (html.match(/<meta (?:property="og:|name="twitter:|name="theme-color|name="description)[^>]*>/g) || []).join('\n');
  const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)[1];
  const title = own && !place.to.includes('#') ? html.match(/<title>([\s\S]*?)<\/title>/)[1] : place.name + ' — Joey';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<!-- short link: made by tools/build-short-links.cjs, do not edit by hand -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'">
<meta http-equiv="refresh" content="0;url=${place.to}">
<meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="canonical" href="${canonical}">
${metas}
<style>html{color-scheme:dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#05040f;color:#eef2f8;font:18px/1.5 system-ui,sans-serif}a{color:#7ad9ff}</style>
</head>
<body><p>This page is at <a href="${place.to}">${place.name}</a>.</p></body>
</html>
`;
}

const check = process.argv.includes('--check');
let old = 0;
for (const link of LINKS) {
  const f = path.join(root, link, 'index.html'), want = page(link);
  if (fs.existsSync(path.join(root, link + '.html'))) throw new Error(link + '.html is a real page');
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === want) continue;
  old++;
  if (check) { console.log('out of date: /' + link); continue; }
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, want);
}
if (check) process.exitCode = old ? 1 : 0;
console.log(check ? (old ? old + ' out of date' : LINKS.length + ' short links up to date') : LINKS.length + ' short links, ' + old + ' written');
module.exports = { LINKS };
