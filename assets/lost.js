/* Wrong addresses. One list of what people type and where it belongs, used by the 404 page (in the browser),
   by tools/build-short-links.cjs (real short links) and by tests/links.test.cjs.
   It only ever sends anyone to an address written in this file. No storage, no network. */
(function (root) {
  'use strict';

  /* [where it goes, its name, one line about it, what people type instead] */
  var PLACES = [
    ['/', 'Homepage', 'Who I am and what I do', 'home homepage index main start welcome portfolio joey joeyinsync joey-in-sync about about-me me'],
    ['/#work', 'The work', 'Four communities, with the numbers', 'work my-work projects cases case-study case-studies clients'],
    ['/#references', 'What the owners say', 'References from the people I worked for', 'references reference testimonials reviews'],
    ['/#engagement', 'What I do', 'Launch, fix, or build the team', 'services service offer pricing prices what-i-do'],
    ['/#faq', 'Questions', 'Short answers before you write', 'faq questions'],
    ['/#contact', 'Contact', 'Write to me or book a call', 'contact contact-me contacts kontakt email e-mail mail hire hire-me discord'],
    ['https://calendly.com/joeyinsync', 'Book a call', 'Pick a time that suits you', 'call book-a-call book booking bookings calendly calendar meeting schedule'],
    ['/guildstew', 'Guildstew', 'A Discord built for a Kickstarter community', 'guildstew guild-stew'],
    ['/aurora', 'Project Aurora', 'From 9 to 2,508 messages a day', 'aurora project-aurora'],
    ['/crimson', 'Crimson Network', 'About 1,400 members at its peak', 'crimson crimson-network crimson-shield crimson-shield-international'],
    ['/site202', 'Site-202', '4,000+ messages on the first day', 'site202 site-202 site-202-new-world'],
    ['/archive', 'The archive', 'The full track record', 'archive the-archive archives track-record history experience cv resume'],
    ['/archive#writing', 'Writing', 'Samples from my writing', 'writing writer novel novels books blog'],
    ['/games/', 'Sync Games', 'Small, strange games in your browser', 'games game sync-games sync-game-studio store shop play arcade'],
    ['/games/internet-graveyard/', 'The Internet Graveyard', '144 dead websites. One lantern.', 'internet-graveyard the-internet-graveyard graveyard internet-cemetery cemetery'],
    ['/games/nobody-reads-rules/', 'Nobody Reads #rules', 'Run a Discord server through launch week', 'nobody-reads-rules nobody-reads-the-rules nobody-reads rules nrr'],
    ['/games/#workshop', 'In the workshop', 'The games I am still making', 'workshop nobody-is-typing the-big-mute big-mute humanarium'],
    ['/#for', 'Who it is for', 'Studios, Kickstarter creators and agencies', 'for who-its-for'],
    ['/for/game-studios', 'For game studios', 'Discord for your game', 'game-studios game-studio for-game-studios studios studio'],
    ['/for/kickstarter', 'For Kickstarter creators', 'A place for your backers', 'kickstarter for-kickstarter kickstarter-creators crowdfunding backers'],
    ['/for/agencies', 'For agencies', 'The Discord side of a client launch', 'agencies agency for-agencies'],
    ['/gta6', 'GTA VI creators', 'A community for the launch', 'gta6 gta-6 gta-vi gta gta-vi-creators'],
    ['/server-check', 'Is your server dying?', 'Eight questions and what to fix first', 'server-check check servercheck test quiz audit server-test check-my-server is-your-server-dying dying free-check'],
    ['/research/steam-announcements', 'Steam research', '75 games, 658 posts, and where yours would stand', 'research steam steam-research steam-announcements steam-posts data statistics stats benchmark'],
    ['/imprint', 'Imprint', 'Who runs this site, licences and credits', 'imprint impressum legal licence licences license licensing credits'],
    ['/privacy', 'Privacy policy', 'What happens to your data', 'privacy privacy-policy gdpr cookies cookie-policy'],
    ['/integration-terms', 'Integration terms', 'Terms for connected apps', 'integration-terms terms tos terms-of-service'],
    ['/integration-privacy', 'Integration privacy', 'Privacy for connected apps', 'integration-privacy'],
    ['https://www.instagram.com/joeyinsync/', 'Instagram', '@joeyinsync', 'instagram insta'],
    ['https://www.tiktok.com/@joeyinsync', 'TikTok', '@joeyinsync', 'tiktok tik-tok'],
    ['https://www.youtube.com/@joeyinsync', 'YouTube', '@joeyinsync', 'youtube yt'],
    ['https://www.linkedin.com/in/joeyinsync/', 'LinkedIn', 'joeyinsync', 'linkedin']
  ].map(function (p) { return { to: p[0], name: p[1], line: p[2], words: p[3].split(' ').map(squeeze) }; });

  function decode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  /* "/Site_202.HTML)" and "site-202" are the same thing to a person */
  function squeeze(s) {
    s = s.toLowerCase();
    if (s.normalize) s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
    return s.replace(/\.(html?|php|aspx?)$/, '').replace(/[^a-z0-9]+/g, '');
  }

  /* how many slips of the finger lie between two words; two swapped letters count as one */
  function slips(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; for (j = 1; j <= n; j++) d[i][j] = i ? 0 : j; }
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      var c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[m][n];
  }
  function allowed(n) { return n < 4 ? 0 : n < 7 ? 1 : n < 10 ? 2 : 3; }

  /* one different letter in a short word is often simply another word: teams, terms */
  function other(a, b) { return a.length === b.length && a.split('').sort().join('') !== b.split('').sort().join(''); }

  function exact(w) { for (var i = 0; i < PLACES.length; i++) if (PLACES[i].words.indexOf(w) >= 0) return PLACES[i]; return null; }

  /* the best places for one word: [{place, off}], off = 0 is a perfect hit */
  function near(w) {
    return PLACES.map(function (p) {
      var off = 99;
      p.words.forEach(function (k) {
        var s = slips(w, k), n = Math.min(w.length, k.length);
        if (s <= allowed(n)) off = Math.min(off, n < 6 && other(w, k) ? 3.5 : s);
        if (w.length >= 5 && k.indexOf(w) === 0) off = Math.min(off, 1.5);                 /* "internet"        */
        if (k.length >= 6 && w.indexOf(k) >= 0) off = Math.min(off, 1.6 - k.length / 100); /* "auroradiscord"   */
      });
      return { place: p, off: off };
    }).filter(function (x) { return x.off < 99; }).sort(function (a, b) { return a.off - b.off; });
  }
  /* a loose likeness for suggestions only: shared pairs of letters */
  function alike(a, b) {
    if (a.length < 3 || b.length < 3) return 0;
    var seen = {}, hit = 0, i;
    for (i = 0; i < a.length - 1; i++) seen[a.substr(i, 2)] = (seen[a.substr(i, 2)] || 0) + 1;
    for (i = 0; i < b.length - 1; i++) if (seen[b.substr(i, 2)] > 0) { seen[b.substr(i, 2)]--; hit++; }
    return 2 * hit / (a.length + b.length - 2);
  }

  /* path → { place: where to send them (or null when it is a guess), options: up to three suggestions } */
  function resolve(path) {
    var raw = decode(String(path)).split(/[?#]/)[0].slice(0, 200).split('/').filter(Boolean), none = { place: null, options: [] };
    var last = raw[raw.length - 1] || '';
    if (/^\./.test(raw[0] || '')) return none;
    if (/\.[a-z][a-z0-9]{1,4}$/i.test(last) && !/\.(html?|php|aspx?)$/i.test(last)) return none; /* a missing file is not a page */
    var parts = raw.map(squeeze).filter(function (w) { return w && w !== 'index'; });
    if (!parts.length) return raw.length ? { place: PLACES[0], options: [] } : none;

    var end = parts[parts.length - 1], tries = [parts.join(''), end], i, hit, n, options = [];
    for (i = 0; i < tries.length; i++) if ((hit = exact(tries[i]))) return { place: hit, options: [] };
    n = near(end); if (parts.length > 1) n = near(tries[0]).concat(n).sort(function (a, b) { return a.off - b.off; });
    if (n.length && n[0].off < 3.5 && !n.some(function (x) { return x.place !== n[0].place && x.off - n[0].off < .5; })) return { place: n[0].place, options: [] };
    n.forEach(function (x) { if (options.indexOf(x.place) < 0) options.push(x.place); });
    /* the end means nothing, but the folder does: /aurora/whatever */
    if (!options.length) for (i = parts.length - 2; i >= 0; i--) if ((hit = exact(parts[i]))) return { place: hit, options: [] };
    if (options.length < 3) PLACES.map(function (p) { return { p: p, s: Math.max.apply(null, p.words.map(function (k) { return alike(end, k); })) }; })
      .filter(function (x) { return x.s >= .42 && options.indexOf(x.p) < 0; }).sort(function (a, b) { return b.s - a.s; })
      .forEach(function (x) { options.push(x.p); });
    return { place: null, options: options.slice(0, 3) };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { PLACES: PLACES, resolve: resolve }; return; }

  var html = document.documentElement;
  if (!html.hasAttribute('data-lost')) return;
  var found = resolve(location.pathname), to = found.place && found.place.to;
  if (to && to.split('#')[0] !== location.pathname) {
    html.classList.add('going');
    if (to[0] === '/' && to.indexOf('#') < 0 && /^#[\w-]+$/.test(location.hash)) to += location.hash;
    location.replace(to);
    return;
  }
  root.__lost = found;
})(this);
