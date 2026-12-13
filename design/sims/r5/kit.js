/*
 * Rejectly public pages, round 5: the shared behaviour.
 *   Kit.chrome(page)        the bar and the foot, with this page marked
 *   Kit.scene(el, len, fn)  a pinned moment `len` screens long; fn(p) with p in 0..1, smoothed
 *   Kit.mark(el, kind, o)   a pen or pencil mark drawn around text as it scrolls into view
 *   Kit.rough               hand-drawn paths: ellipse, line, arrow, strike, under, tick
 *   Kit.pill(key, html)     the pill's content, swapped only when the moment changes
 *   [data-k=".2"]           drifts against the scroll; bigger k, more drift
 *   .rise                   rises in once, when it comes into view
 *   .ink                    a black band: the bar turns light over it
 */
(function () {
  var clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  var K = function (t, a, b) { return clamp((t - a) / (b - a), 0, 1); };
  var io = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var out = function (x) { return 1 - Math.pow(1 - x, 3); };
  var mix = function (a, b, x) { return a + (b - a) * x; };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hand-drawn paths ---------- */
  function rnd(seed) { var a = seed * 9301 + 49297; return function () { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }; }
  function smooth(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ' ' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ',' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ' ' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ',' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d;
  }
  var rough = {
    /* a ring, the way a pen circles a word: not closed, it overshoots its start */
    ellipse: function (cx, cy, rx, ry, seed) {
      var r = rnd(seed || 3), a0 = -2.2 + r() * .6, turn = Math.PI * 2 * (1.1 + r() * .08), n = 28, ph = r() * 6, pts = [];
      for (var i = 0; i <= n; i++) {
        var f = i / n, a = a0 + turn * f, w = 1 + .045 * Math.sin(a * 2 + ph) + f * .07;
        pts.push([cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w * (1 - f * .04)]);
      }
      return smooth(pts);
    },
    line: function (x1, y1, x2, y2, seed, bow) {
      var r = rnd(seed || 5), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, b = (bow == null ? .03 : bow) * L * (r() > .5 ? 1 : -1);
      return smooth([[x1, y1], [x1 + dx * .33 + nx * b, y1 + dy * .33 + ny * b], [x1 + dx * .7 + nx * b * .7, y1 + dy * .7 + ny * b * .7], [x2, y2]]);
    },
    under: function (x1, x2, y, seed) { var r = rnd(seed || 7); return rough.line(x1 - 4, y + 1 + r() * 2, x2 + 6, y - 1 - r() * 2, seed, .02); },
    strike: function (x1, x2, y, seed) { var r = rnd(seed || 11); return rough.line(x1 - 6, y + 3 + r() * 2, x2 + 6, y - 3 - r() * 2, seed, .015); },
    arrow: function (x1, y1, x2, y2, seed, bend) {
      var dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, b = (bend == null ? .18 : bend) * L;
      var cx = (x1 + x2) / 2 + nx * b, cy = (y1 + y2) / 2 + ny * b;
      var d = 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1);
      var tx = x2 - cx, ty = y2 - cy, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl, h = 11;
      var a1 = .5, a2 = -.42;
      var h1 = [x2 - h * (ux * Math.cos(a1) - uy * Math.sin(a1)), y2 - h * (uy * Math.cos(a1) + ux * Math.sin(a1))];
      var h2 = [x2 - h * (ux * Math.cos(a2) - uy * Math.sin(a2)), y2 - h * (uy * Math.cos(a2) + ux * Math.sin(a2))];
      return d + ' M' + h1[0].toFixed(1) + ' ' + h1[1].toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' L' + h2[0].toFixed(1) + ' ' + h2[1].toFixed(1);
    },
    tick: function (x, y, s) { return 'M' + x + ' ' + (y + s * .5) + ' Q' + (x + s * .25) + ' ' + (y + s * .72) + ' ' + (x + s * .38) + ' ' + (y + s) + ' Q' + (x + s * .6) + ' ' + (y + s * .3) + ' ' + (x + s * 1.1) + ' ' + (y - s * .15); }
  };

  /* ---------- chrome ---------- */
  var PAGES = [['how', 'How it works', 'how.html'], ['pricing', 'Pricing', 'pricing.html'], ['guides', 'Guides', 'guides.html'], ['about', 'About', 'about.html']];
  function chrome(page) {
    var bar = document.createElement('header');
    bar.className = 'bar'; bar.id = 'bar';
    bar.innerHTML = '<a class="mark" href="home.html">Rejectly<i></i></a><nav class="index glass">' +
      PAGES.map(function (p) { return '<a href="' + p[2] + '"' + (p[0] === page ? ' aria-current="page"' : '') + '>' + p[1] + '</a>'; }).join('') +
      '</nav><span class="rt"><a class="login" href="login.html">Log in</a><a class="menu" href="index.html">Menu</a><a class="cta" href="ats.html">Scan free</a></span>';
    document.body.prepend(bar);
    var f = document.querySelector('footer.foot');
    if (f && !f.children.length) f.innerHTML = '<b>Rejectly</b><a href="ats.html">ATS scan</a><a href="home.html">Job match</a><a href="role.html">Resume examples</a><a href="pricing.html">Pricing</a><a href="guides.html">Guides</a><a href="faq.html">Questions</a><a href="about.html">About</a><a href="contact.html">Contact</a><a href="legal.html">Privacy</a><a href="legal.html#terms">Terms</a><span>© 2026 Bulbul Labs LLC</span>';
  }

  var pillKey = '';
  function pill(key, html) {
    if (key === pillKey) return;
    pillKey = key;
    var p = document.getElementById('pill');
    if (!p) { p = document.createElement('div'); p.id = 'pill'; p.className = 'pill glass'; document.body.appendChild(p); }
    p.innerHTML = html;
    var tx = p.querySelector('.tx'); if (tx) tx.classList.add('swap');
  }

  /* ---------- scenes ---------- */
  var scenes = [], hooks = [], marks = [], drift = [], rises = [], fits = [], vh = innerHeight;
  function scene(el, len, fn) { scenes.push({ el: el, len: len, fn: fn, p: 0, t: 0, last: -1 }); }
  function each(fn) { hooks.push(fn); }

  /* ---------- marks: drawn inside the element they mark, so they move with it ---------- */
  function mark(el, kind, o) { o = o || {}; marks.push({ el: el, kind: kind, o: o, seed: o.seed || (marks.length * 7 + 3) }); }
  function layoutMarks() {
    marks.forEach(function (m) {
      var el = m.el, o = m.o;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      if (!m.svg) { m.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); m.svg.setAttribute('class', 'mk'); m.svg.setAttribute('aria-hidden', 'true'); el.appendChild(m.svg); }
      var w = el.offsetWidth, h = el.offsetHeight, d;
      if (m.kind === 'circle') d = rough.ellipse(w / 2, h / 2, w / 2 + (o.pad || 12), h / 2 + (o.padY || 8), m.seed);
      else if (m.kind === 'under') d = rough.under(0, w, h + (o.off || 2), m.seed);
      else if (m.kind === 'strike') d = rough.strike(0, w, h / 2 + (o.off || 0), m.seed);
      else if (m.kind === 'tick') d = rough.tick(w + 10, 2, h * .8);
      else if (m.kind === 'arrow') {
        var r = el.getBoundingClientRect(), t = o.to.getBoundingClientRect();
        d = rough.arrow(o.fx != null ? o.fx : w + 6, o.fy != null ? o.fy : h / 2, t.left - r.left + (o.tx != null ? o.tx : -8), t.top - r.top + (o.ty != null ? o.ty : t.height / 2), m.seed, o.bend);
      }
      m.svg.innerHTML = '<path class="' + (o.cls || 'pen') + '" stroke-width="' + (o.w || 2.4) + '" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="' + d + '"/>';
      m.path = m.svg.firstChild;
    });
  }

  /* ---------- layout ---------- */
  function layout() {
    vh = innerHeight;
    fits.forEach(function (f) { f(); });
    scenes.forEach(function (s) { s.el.style.height = ((s.len + 1) * vh) + 'px'; });
    drift = [].slice.call(document.querySelectorAll('[data-k]')).map(function (el) { el.style.transform = 'none'; var r = el.getBoundingClientRect(); return { el: el, k: +el.dataset.k, mid: r.top + scrollY + r.height / 2 }; });
    rises = [].slice.call(document.querySelectorAll('.rise'));
    if (marks.length) layoutMarks();
    scenes.forEach(function (s) { s.last = -1; });
  }

  function frame() {
    var y = scrollY;
    scenes.forEach(function (s) {
      var r = s.el.getBoundingClientRect();
      s.t = clamp(-r.top / (s.len * vh), 0, 1);
      s.p += (s.t - s.p) * (reduce ? 1 : .16);
      if (Math.abs(s.t - s.p) < .0003) s.p = s.t;
      if (s.p !== s.last && r.bottom > -vh && r.top < vh * 2) { s.fn(s.p, s); s.last = s.p; }
    });
    drift.forEach(function (d) { var c = (d.mid - y - vh / 2) / vh; d.el.style.transform = 'translate3d(0,' + (c * d.k * vh * .5).toFixed(1) + 'px,0)'; });
    rises.forEach(function (el) { if (!el.classList.contains('in') && el.getBoundingClientRect().top < vh * .9) el.classList.add('in'); });
    marks.forEach(function (m) {
      if (!m.path) return;
      var r = m.el.getBoundingClientRect(), a = m.o.at || .78, q = out(clamp((vh * a - r.top) / (vh * .22) - (m.o.delay || 0), 0, 1));
      if (m.o.when) q = m.o.when();
      m.path.style.strokeDashoffset = 1 - q;
    });
    var bar = document.getElementById('bar');
    if (bar) { var dark = false; document.querySelectorAll('.ink').forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < 32 && r.bottom > 32) dark = true; }); bar.classList.toggle('dark', dark); bar.classList.toggle('scrolled', y > 40); }
    hooks.forEach(function (h) { h(y, vh); });
    requestAnimationFrame(frame);
  }

  var started = false;
  function start() {
    if (started) return; started = true;
    layout();
    addEventListener('resize', layout);
    if (document.fonts) document.fonts.ready.then(layout);
    setTimeout(layout, 600);
    requestAnimationFrame(frame);
  }

  window.Kit = { fit: function (f) { fits.push(f); }, chrome: chrome, scene: scene, each: each, mark: mark, rough: rough, pill: pill, start: start, layout: layout, K: K, io: io, out: out, mix: mix, clamp: clamp };
})();
