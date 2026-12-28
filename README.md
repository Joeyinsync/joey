# joeyinsync.com

The portfolio of Joey, a Discord community architect who builds, grows and manages online communities for game studios, Kickstarter campaigns and agencies. It is also the home of Sync Games, small browser games by the same person.

Live site: https://joeyinsync.com

## What is on it

| Page | What it shows |
| --- | --- |
| `/` | What I do, what owners say, four communities with real numbers |
| `/guildstew` | A Discord built for a Kickstarter community and handed over |
| `/aurora` | A cold launch from 9 to 2,508 messages a day in two weeks |
| `/crimson` | A network of ~1,400 members that kept running after I left |
| `/site202` | A launch campaign: 4,000+ messages on day one |
| `/for/…` | One page each for game studios, Kickstarter creators and agencies |
| `/server-check` | Is your server dying? Eight questions and what to fix first |
| `/archive` | The full track record |
| `/games` | Sync Games |

## How it is made

Static HTML, CSS and JavaScript. No framework, no build step, no cookies, no tracking and no requests to other servers. Every background is drawn live in WebGL or canvas, and the site respects the "reduce motion" setting.

```
*.html, for/, games/    pages
assets/                 styles, scripts, fonts, pictures, video
tools/                  builds the search index: node tools/build-search-index.cjs
                        and the short links: node tools/build-short-links.cjs
call/, graveyard/ …     short links, made by that tool. Where they lead: assets/lost.js
tests/                  menu tests: node tests/mobile-menu.test.cjs, addresses: node tests/links.test.cjs,
                        server check: node tests/check.test.cjs
```

## Rights

The code, texts and pictures are here so the site can run, not as a template to copy. Credits and licences, including the CC BY-SA 3.0 notice for SCP material, are on the [imprint page](https://joeyinsync.com/imprint). Client brands belong to their owners.

Contact: joey@joeyinsync.com
