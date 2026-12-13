/*
 * The studio around a sim: device switcher, numbered steps, caption. A sim calls
 *   SIM({ steps: [{a, h, p, t, url, ...}], render(step, ctx), after(step, ctx) })
 * render() returns the page's HTML for that step; after() runs once it's on screen.
 * ?dev=iphone&step=3 jumps straight to a view.
 */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  window.SIM = function (o) {
    var app = $('app'), desk = $('desk'), pg = $('pg');
    var STEPS = [null].concat(o.steps), STEP = 1, dev = 'desktop';
    var DEV = { desktop: { w: 1440, h: 900, cls: 'mac', bezel: 0, chrome: 40 }, ipad: { w: 744, h: 1133, cls: 'tab', bezel: 18, chrome: 0 }, iphone: { w: 402, h: 874, cls: 'phone', bezel: 14, chrome: 0 } };
    var ctx = {
      $: $, app: app, desk: desk, pg: pg,
      narrow: function () { return app.dataset.dev !== 'desktop'; },
      phone: function () { return app.dataset.dev === 'iphone'; },
      scale: function () { return $('screen').getBoundingClientRect().width / $('screen').offsetWidth; },
      rel: function (el, box) { var b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), s = ctx.scale(); return { x: (r.left - b.left) / s, y: (r.top - b.top) / s, w: r.width / s, h: r.height / s }; },
      go: function (n) { setStep(n); },
      step: function () { return STEP; },
      /* pencil threads from each [data-to] note to the element it names, drawn in svg#id */
      threads: function (svgId, sel, opt) {
        opt = opt || {};
        var T = $(svgId); if (!T) return;
        if (ctx.narrow() && !opt.narrow) { T.innerHTML = ''; return; }
        var box = T.parentNode, out = '';
        [].forEach.call(document.querySelectorAll(sel), function (n) {
          var t = $(n.dataset.to); if (!t) return;
          var a = ctx.rel(n.querySelector('b') || n, box), b = ctx.rel(t, box);
          var left = a.x < b.x;
          var x1 = left ? a.x + a.w + 10 : a.x - 10, y1 = a.y + Math.min(a.h, 20) / 2;
          var x2 = left ? b.x - 8 : b.x + b.w + 8, y2 = b.y + Math.min(b.h, 22) / 2, c = (x2 - x1) * .5;
          out += '<g class="' + (n.dataset.cls || '') + '"><path d="M' + x1 + ' ' + y1 + ' C' + (x1 + c) + ' ' + y1 + ', ' + (x2 - c) + ' ' + y2 + ', ' + x2 + ' ' + y2 + '"/><circle cx="' + x2 + '" cy="' + y2 + '" r="2.2"/></g>';
        });
        T.innerHTML = out;
      }
    };
    function setStep(n) {
      STEP = n; var st = STEPS[n];
      if (st.url) $('url').textContent = st.url;
      pg.innerHTML = o.render(st, ctx);
      if (o.pill) { var pl = o.pill(st, ctx); $('pill').style.display = pl ? '' : 'none'; if (pl) $('pane').innerHTML = pl; }
      $('cn').textContent = n; $('ca').textContent = st.a; $('ch').textContent = st.h; $('cp').innerHTML = st.p; $('ct').textContent = st.t || '';
      $('prev').disabled = n === 1; $('next').disabled = n === STEPS.length - 1;
      [].forEach.call($('dots').children, function (d, i) { d.classList.toggle('on', i === n - 1); });
      desk.scrollTop = 0;
      setTimeout(function () { if (o.after) o.after(st, ctx); }, 40);
    }
    ctx.rerender = function () { setStep(STEP); };
    for (var i = 1; i < STEPS.length; i++) { var d = document.createElement('i'); d.dataset.n = i; d.onclick = function () { setStep(+this.dataset.n); }; $('dots').appendChild(d); }
    $('prev').onclick = function () { if (STEP > 1) setStep(STEP - 1); };
    $('next').onclick = function () { if (STEP < STEPS.length - 1) setStep(STEP + 1); };
    var q = new URLSearchParams(location.search); if (DEV[q.get('dev')]) dev = q.get('dev');
    var stage = $('stage'), inner = $('stageInner'), device = $('device'), screen = $('screen');
    function press(v) { document.querySelectorAll('.studio button[data-dev]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.dev == v)); }); }
    function fit() {
      var dd = DEV[dev], tw = dd.w + dd.bezel * 2, th = dd.h + dd.bezel * 2 + dd.chrome;
      var sc = Math.min(1, stage.clientWidth / tw, Math.max(420, window.innerHeight * .82) / th);
      device.className = 'device ' + dd.cls; app.dataset.dev = dev; screen.style.width = dd.w + 'px'; screen.style.height = dd.h + 'px';
      device.style.transform = 'scale(' + sc + ')'; inner.style.width = (tw * sc) + 'px'; inner.style.height = (th * sc) + 'px'; press(dev);
    }
    document.querySelectorAll('.studio button[data-dev]').forEach(function (b) { b.onclick = function () { dev = b.dataset.dev; fit(); setStep(STEP); }; });
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
    desk.addEventListener('scroll', function () { var e = $('edge'); if (e) e.classList.toggle('on', desk.scrollTop > 8); if (o.scroll) o.scroll(ctx); });
    fit(); setStep(Math.min(STEPS.length - 1, Math.max(1, parseInt(q.get('step'), 10) || 1)));
    return ctx;
  };
})();
