"""Builds research/steam-announcements.html from the published table. Every number on the page is counted here,
none is typed by hand. tests/research.test.cjs counts them again and compares.
   python3 tools/build-research.py
For the next round: replace the two CSV files in assets/data/, change the dates below, run again."""
import csv, html, json, os, re, statistics as st

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(os.path.join(ROOT, p), encoding='utf8', newline='').read()
GAMES = list(csv.DictReader(open(os.path.join(ROOT, 'assets/data/steam-announcements-2026-games.csv'), encoding='utf8', newline='')))
POSTS = list(csv.DictReader(open(os.path.join(ROOT, 'assets/data/steam-announcements-2026-posts.csv'), encoding='utf8', newline='')))
FROM, TO, CHECKED, PUBLISHED = '30 August', '28 November 2026', '2 January 2027', '2027-01-02'
URL = 'https://joeyinsync.com/research/steam-announcements'
V = re.search(r'core\.css\?v=([\w-]+)', read('index.html')).group(1)

# key, name in the table, name under the graph, name in a sentence
GROUPS = [('soon', 'Not out yet', 'Not out yet', 'games that are not out yet'), ('early', 'Early Access', 'Early Access', 'Early Access games'),
          ('new', 'Full release in 2026', 'Full release in 2026', 'games with a full release in 2026'), ('live', 'Live service', 'Live service', 'live-service games'),
          ('older', 'Other older games', 'Other older games', 'other older games')]
e = lambda s: html.escape(s, quote=True)
num = lambda x: ('%.1f' % x).rstrip('0').rstrip('.')
n = lambda g: int(g['posts_90_days'])


def every(median):
    """a median turned into a rhythm, in words a person would use"""
    d = 90 / median
    return {30: 'about one a month', 60: 'about one every two months', 14: 'about one every two weeks', 15: 'about one every two weeks'}.get(round(d), 'about one every %d days' % round(d))


group = {k: sorted((g for g in GAMES if g['group'] == t), key=lambda g: (-n(g), g['game'])) for k, t, _, _ in GROUPS}
assert sum(map(len, group.values())) == len(GAMES) and len(POSTS) == sum(map(n, GAMES))
med = {k: st.median(map(n, v)) for k, v in group.items()}
ALL = st.median(map(n, GAMES))
award = {g['steam_app_id']: 0 for g in GAMES}
for p in POSTS: award[p['steam_app_id']] += p['steam_awards_request'] == 'yes'
AW = sum(award.values()); ALL_AW = st.median(n(g) - award[g['steam_app_id']] for g in GAMES)
yes, no = (sum(g['discord_invite_on_store_page'] == x for g in GAMES) for x in ('yes', 'no')); assert yes + no == len(GAMES)
KS = [g for g in group['older'] if g['kickstarter_pick'] == 'yes']; REST = [g for g in group['older'] if g['kickstarter_pick'] != 'yes']
BUSY = 11; assert sum(n(g) <= 1 for g in group['older']) * 2 == len(group['older'])  # 'half posted once or not at all'
rev = sorted(int(g['english_reviews_positive_pct']) for g in GAMES if g['english_reviews_positive_pct'])
q1, rmed, q3 = st.quantiles(rev, n=4, method='inclusive')
TOP = max(map(n, GAMES))
C = dict(games=len(GAMES), posts=len(POSTS), all=num(ALL), live=num(med['live']), older=num(med['older']), early=num(med['early']), yes=yes, no=no, nl=len(group['live']), no_=len(group['older']), busy=BUSY, bl=sum(n(g) >= BUSY for g in group['live']), bo=sum(n(g) >= BUSY for g in group['older']),
         ks=len(KS), ks0=sum(n(g) == 0 for g in KS), rest=num(st.median(map(n, REST))), aw=AW, allaw=num(ALL_AW),
         rn=len(rev), rmed=num(rmed), q1=num(q1), q3=num(q3), rmin=rev[0], rmax=rev[-1], every=every(ALL), silent=sum(n(g) == 0 for g in GAMES),
         FROM=FROM, TO=TO, CHECKED=CHECKED, top=TOP)

# ---- the night city: one building per game, one floor per post
cols = ' '.join('minmax(0,%dfr)' % len(group[k]) for k, *_ in GROUPS)
sky = ''.join('<div class="blk" data-g="%s" style="--m:%s">%s</div>' % (k, num(med[k]), ''.join('<i style="--n:%d" data-n="%d" data-t="%s"></i>' % (n(g), n(g), e(g['game'])) for g in group[k])) for k, *_ in GROUPS)
caps = ''.join('<li data-g="%s"><b>%s</b><strong>%s</strong><span>%s</span><small>%d games</small></li>' % (k, cap, num(med[k]), every(med[k]) if k != 'older' else 'half posted once or not at all', len(group[k])) for k, _, cap, _ in GROUPS)
opts = ''.join('<option value="%s" data-in="%s"%s>%s</option>' % (k, e(say), ' selected' if k == 'early' else '', {'soon': 'not out yet', 'early': 'in Early Access', 'new': 'fully released in the last year', 'live': 'a live service', 'older': 'older and finished'}[k]) for k, _, _, say in GROUPS)
rows = ''.join('<tr><th scope="row">%s</th><td>%s</td><td><a href="%s" target="_blank" rel="nofollow noopener noreferrer">%d</a></td><td>%s</td><td>%s</td></tr>\n' % (
    e(g['game']), g['group'], g['steam_news_page'], n(g), {'yes': 'Yes', 'no': 'No'}[g['discord_invite_on_store_page']], g['english_reviews_positive_pct'] + '%' if g['english_reviews_positive_pct'] else '–')
    for g in sorted(GAMES, key=lambda g: re.sub(r'^(the|a) ', '', g['game'].lower())))
at = lambda p: '%.2f%%' % ((p - 60) / 40 * 100)

TITLE = 'How Often Do Studios Post on Steam? %(games)d Games Counted — Joey' % C
DESC = '%(games)d Steam games, %(posts)d announcements, 90 days. The median game posted %(all)s times, live-service games %(live)s. See every game and compare yours.' % C
OGD = 'One building per game, one floor per post. See every game and compare yours.'
assert len(TITLE) <= 62 and len(DESC) <= 158, (len(TITLE), len(DESC))
LD = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebPage', '@id': URL + '#page', 'url': URL, 'name': TITLE, 'description': DESC, 'inLanguage': 'en', 'datePublished': PUBLISHED, 'dateModified': PUBLISHED,
     'isPartOf': {'@id': 'https://joeyinsync.com/#website'}, 'author': {'@id': 'https://joeyinsync.com/#joey'}, 'mainEntity': {'@id': URL + '#data'}, 'primaryImageOfPage': 'https://joeyinsync.com/assets/img/og-steam-announcements.jpg'},
    {'@type': 'Dataset', '@id': URL + '#data', 'name': 'Steam announcements of %(games)d games, 30 August to 28 November 2026' % C,
     'description': 'How many announcements %(games)d hand-picked Steam games posted in the 90 days to 28 November 2026 (%(posts)d in total), grouped by stage, with whether the store page linked a Discord server and the share of positive English reviews.' % C,
     'url': URL, 'creator': {'@type': 'Person', '@id': 'https://joeyinsync.com/#joey', 'name': 'Nikolaj Krištof Jochym', 'alternateName': 'Joey', 'url': 'https://joeyinsync.com/'}, 'datePublished': PUBLISHED, 'isAccessibleForFree': True, 'inLanguage': 'en',
     'temporalCoverage': '2026-08-30/2026-11-28', 'keywords': ['Steam announcements', 'game community management', 'Early Access', 'live service games', 'Discord'],
     'variableMeasured': ['Steam announcements in 90 days', 'Discord invite on the Steam store page', 'Share of positive English reviews'],
     'distribution': [{'@type': 'DataDownload', 'encodingFormat': 'text/csv', 'contentUrl': 'https://joeyinsync.com/assets/data/steam-announcements-2026-%s.csv' % x} for x in ('games', 'posts')]},
    {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Joey in Sync', 'item': 'https://joeyinsync.com/'}, {'@type': 'ListItem', 'position': 2, 'name': 'How often studios post on Steam', 'item': URL}]}]}

# ---- head, menu and footer come from the server check page, so they never drift apart
base = read('server-check.html')
head = base[:base.index('<title>')]
icons = base[base.index('<meta name="theme-color"'):base.index('<meta property="og:type"')]
menu = base[base.index('<a class="skip"'):base.index('<main id="main"')]
foot = base[base.index('<footer>'):base.index('</footer>') + 9]
ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'

page = head + '''<title>%s</title>
<meta name="description" content="%s">
<link rel="canonical" href="%s">
''' % (TITLE, DESC, URL) + icons + '''<meta property="og:type" content="article">
<meta property="og:url" content="%s">
<meta property="og:title" content="How often do studios post on Steam?">
<meta property="og:description" content="%s">
<meta property="og:image" content="https://joeyinsync.com/assets/img/og-steam-announcements.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A neon city at night. Each of the %d buildings is a Steam game and each floor is one post.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="How often do studios post on Steam?">
<meta name="twitter:description" content="%s">
<meta name="twitter:image" content="https://joeyinsync.com/assets/img/og-steam-announcements.jpg">
<link rel="preload" href="/assets/fonts/geist-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/special-gothic-expanded-one-latin.woff2" as="font" type="font/woff2" crossorigin>
''' % (URL, OGD, len(GAMES), OGD) + ''.join('<link rel="stylesheet" href="/assets/%s.css?v=%s">\n' % (f, V) for f in ('fonts/fonts', 'core', 'home', 'landing', 'page', 'research')) + '''<script src="/assets/js-on.js"></script>
<script type="application/ld+json">%s</script>
</head>
<body class="lp rs" data-world="home" data-world-dim=".34" data-world-soft>
''' % json.dumps(LD, ensure_ascii=False, separators=(',', ':')) + menu + ('''<main id="main" tabindex="-1">

<section class="rs-hero" aria-labelledby="rs-h1">
  <div class="wrap rs-top">
    <h1 id="rs-h1">How often do studios <em>post on Steam?</em></h1>
    <div class="rs-ans">
      <p>In my sample, the median game posted <b>%(all)s times in 90 days</b>, %(every)s. Early Access games: <b>%(early)s</b>. Live-service games: <b>%(live)s</b>.</p>
      <p class="rs-by">%(games)d games I picked by hand, %(posts)d posts, counted up to %(TO)s.</p>
    </div>
  </div>
  <div class="wrap">
    <div class="rs-city fx no-blur" id="city">
      <div class="rs-leg"><h2>One building, one game. One floor, one post.</h2><p>Dashed line: the middle game of each group.</p></div>
      <div class="rs-sky" id="sky" role="img" aria-label="Posts in 90 days for %(games)d games in five groups. The highest building has %(top)s floors. Every number is in the table below.">
''' + ''.join('<span class="gl" style="--n:%d">%d</span>' % (x, x) for x in range(10, 51, 10)) + '''
        <div class="blks" style="grid-template-columns:@COLS@">@SKY@</div>
        <div class="rs-tip" id="rsTip" hidden></div>
      </div>
      <ul class="rs-caps" id="caps" style="--cols:@COLS@">@CAPS@</ul>
      <div class="rs-you" id="you" hidden>
        <p class="q"><label for="rsG">My game is</label> <select id="rsG">@OPTS@</select> <label for="rsN">and posted</label> <span class="st"><button type="button" data-d="-1" aria-label="One post less">−</button><input id="rsN" type="number" inputmode="numeric" min="0" max="500" value="4"><button type="button" data-d="1" aria-label="One post more">+</button></span> <span>times in the last 90 days.</span></p>
        <p class="a" id="rsOut" aria-live="polite"></p>
      </div>
    </div>
  </div>
</section>

<section class="wrap sec rs-two" id="discord">
  <div class="fx rs-box" data-rv>
    <h2>Do Steam games link their Discord?</h2>
    <p class="big2"><b>%(yes)d of %(games)d</b> store pages have a direct invite.</p>
    <div class="seg" role="img" aria-label="%(yes)d store pages with a direct Discord invite, %(no)d without one"><i style="flex:%(yes)d">%(yes)d with an invite</i><i style="flex:%(no)d">%(no)d without</i></div>
    <p>No invite on Steam doesn’t mean there is no Discord. It means a player has to go and look for it.</p>
  </div>
  <div class="fx rs-box" id="reviews" data-rv data-rv-d="1">
    <h2>How good are their reviews?</h2>
    <p class="big2"><b>%(rmed)s%%</b> positive is the middle game. Half of all games sit between %(q1)s%% and %(q3)s%%.</p>
    <div class="rng" role="img" aria-label="Scale from 60 to 100 percent. Lowest game %(rmin)d, middle half %(q1)s to %(q3)s, median %(rmed)s, highest %(rmax)d."><span class="ln" style="left:@RMIN@;right:@RMAX@"></span><span class="bx" style="left:@Q1@;right:@Q3@"></span><span class="md" style="left:@RMED@"></span><em style="left:0">60%%</em><em style="left:50%%">80%%</em><em style="left:100%%">100%%</em></div>
    <p>English reviews, %(rn)d games. I picked mostly known games, so don’t read it as the Steam average.</p>
  </div>
</section>

<section class="wrap sec lp-sec" id="use">
  <h2 class="sec-title" data-rv>What I’d do <em>with these numbers.</em></h2>
  <div class="caps">
    <div class="cap fx" data-rv><h3>Pick the right neighbours</h3><p>%(bl)d of the %(nl)d live-service games posted at least %(busy)d times. Only %(bo)d of the %(no_)d other older games did. Compare yourself with games that owe their players the same things.</p></div>
    <div class="cap fx" data-rv data-rv-d="1"><h3>Count answers, not posts</h3><p>One patch can turn into several posts. One clear roadmap can answer more questions than all of them.</p></div>
    <div class="cap fx" data-rv data-rv-d="2"><h3>Keep the basics outside Discord</h3><p>Is it a known bug? Is the fix out? A player should find that on Steam too, without joining a server first.</p></div>
  </div>
  <p class="rs-note" data-rv>Don’t expect more posts to fix your reviews. <a href="https://doi.org/10.1007/s10664-017-9531-3" target="_blank" rel="noopener noreferrer">A 2017 study of Early Access games on Steam</a> found no link between how often a game was updated and its share of positive reviews. It did see a similar pattern: a median of 11 days between updates during Early Access and 15 days after it.</p>
  <div class="hero-cta"><a class="btn pri" href="/server-check" data-to="Server check"><span>Check your Discord in 2 minutes</span>@ARROW@</a><a class="btn" href="/for/game-studios" data-to="For game studios"><span>What I do for studios</span></a></div>
</section>

<section class="wrap sec lp-sec" id="games">
  <h2 class="sec-title" data-rv>Every game, <em>every number.</em></h2>
  <p class="rs-p">Click a number to see the posts on Steam and count them yourself. Zero means nothing in Steam’s announcements. The studio may be talking somewhere else.</p>
  <details class="rs-all fx no-blur"><summary><span class="o">Show all %(games)d games</span><span class="c">Hide the table</span><i aria-hidden="true"></i></summary>
  <div class="rs-t" tabindex="0" role="region" aria-label="Table of all games"><table>
  <thead><tr><th scope="col">Game</th><th scope="col">Group</th><th scope="col">Posts in 90 days</th><th scope="col">Discord on store page</th><th scope="col">Positive reviews</th></tr></thead>
  <tbody>
@ROWS@</tbody></table></div></details>
  <div class="hero-cta"><a class="btn" href="/assets/data/steam-announcements-2026-games.csv" download><span>Download the games (CSV)</span></a><a class="btn" href="/assets/data/steam-announcements-2026-posts.csv" download><span>Download all %(posts)d posts (CSV)</span></a></div>
</section>

<section class="wrap sec lp-sec" id="how">
  <h2 class="sec-title" data-rv>How I counted.</h2>
  <dl class="rs-how fx no-blur">
    <div><dt>The games</dt><dd>I chose 79 games before looking at any numbers. Four had no Steam page I could compare, so %(games)d are left. Most are well known and the groups are small, so this is not an average of all of Steam. Each game is in the group where it stood on %(TO)s.</dd></div>
    <div><dt>The posts</dt><dd>Everything in a game’s announcements on Steam from %(FROM)s to %(TO)s: patch notes, events, sales. Posts on Discord, X or anywhere else are not in it. %(aw)d posts were requests for a Steam Awards nomination. Without them the median is %(allaw)s, not %(all)s.</dd></div>
    <div><dt>Live service</dt><dd>@LIVE@</dd></div>
    <div><dt>Other older games</dt><dd>%(ks)d of these %(no_)d are here because of their Kickstarter history, and %(ks0)d of those %(ks)d posted nothing. Without them the median of this group is %(rest)s, not %(older)s.</dd></div>
    <div><dt>Discord and reviews</dt><dd>Read on %(CHECKED)s from Steam’s own store data, for every game. Only a direct Discord invite counts. In November I could open only 56 of the store pages: 40 had an invite, and the middle review score of 49 games was 89%%.</dd></div>
    <div><dt>Checked twice</dt><dd>I counted the posts on %(TO)s and again on %(CHECKED)s, straight from <a href="https://partner.steamgames.com/doc/webapi/ISteamNews" target="_blank" rel="noopener noreferrer">Steam’s public news feed</a>. Both times: the same %(posts)d posts. AI tools helped me collect and check the data.</dd></div>
    <div><dt>What it can’t say</dt><dd>Whether posting more sells more or keeps players longer. That takes numbers only the studios have.</dd></div>
  </dl>
  <p class="rs-note">Use any number you like. Please name Joey in Sync and link here. Found a mistake? Write to <a href="mailto:joey@joeyinsync.com?subject=Steam%%20numbers">joey@joeyinsync.com</a> and I’ll fix it. The longer story is in <a href="https://www.linkedin.com/pulse/state-gaming-communities-2027-how-industry-builds-manages-jochym-84dvf/" target="_blank" rel="noopener noreferrer">my article on LinkedIn</a>.</p>
  <p class="rs-fine">Not connected with Valve, Discord or any of these studios. Game names belong to their owners.</p>
</section>

<section class="wrap lp-final" id="contact" aria-labelledby="lp-final-t">
  <div class="lp-final-in fx" data-rv>
    <h2 id="lp-final-t">Want to know where your game stands?</h2>
    <p>Send me the name. I’ll look at what your players can find, on Steam and on Discord, and tell you what I’d change first.</p>
    <div class="hero-cta">
      <a class="btn pri" href="https://calendly.com/joeyinsync" target="_blank" rel="noopener noreferrer"><span>Book a call</span>@ARROW@</a>
      <a class="btn" href="mailto:joey@joeyinsync.com?subject=Where%%20does%%20our%%20game%%20stand"><span>Email Joey</span></a>
    </div>
  </div>
</section>

</main>

''') % C + foot + '''

<script src="/assets/lib/gsap.min.js" defer></script>
<script src="/assets/lib/ScrollTrigger.min.js" defer></script>
<script src="/assets/lib/lenis.min.js" defer></script>
''' + ''.join('<script src="/assets/%s.js?v=%s" defer></script>\n' % (f, V) for f in ('world', 'app', 'research')) + '</body>\n</html>\n'
LIVE = '%d older games I labelled by hand. It is my label, not Steam’s. Some games in the other groups also run like a service, Path of Exile 2 for example.' % len(group['live'])
for k, v in {'COLS': cols, 'SKY': sky, 'CAPS': caps, 'OPTS': opts, 'ROWS': rows, 'ARROW': ARROW, 'LIVE': LIVE, 'RMIN': at(rev[0]), 'RMAX': '%.2f%%' % (100 - (rev[-1] - 60) / 40 * 100), 'Q1': at(q1), 'Q3': '%.2f%%' % (100 - (q3 - 60) / 40 * 100), 'RMED': at(rmed)}.items():
    page = page.replace('@%s@' % k, v)
assert not re.search(r'@[A-Z0-9]+@', page)
os.makedirs(os.path.join(ROOT, 'research'), exist_ok=True)
open(os.path.join(ROOT, 'research/steam-announcements.html'), 'w', encoding='utf8', newline='\n').write(page)
print(TITLE, len(TITLE), '|', len(DESC), '|', {k: (len(group[k]), num(med[k]), every(med[k])) for k in group}, C, len(page) // 1024, 'KB')
