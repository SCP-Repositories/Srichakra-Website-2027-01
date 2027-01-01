/* Srichakra Polyplast website. Shared behaviour: menu, page state, forms, loading ahead. No libraries needed. */
(function () {
  'use strict';
  var PRELOAD = {
      "index.html": [
          "home-12.webp",
          "home-08.webp",
          "home-11.webp",
          "home-10.webp",
          "home-09.webp"
      ],
      "about.html": [
          "about-01.webp",
          "about-02.webp"
      ],
      "products.html": [
          "products-02.webp",
          "products-01.webp",
          "products-03.webp"
      ],
      "solutions.html": [
          "solutions-01.webp",
          "solutions-02.webp",
          "solutions-03.webp",
          "solutions-04.webp",
          "solutions-05.webp",
          "solutions-06.webp"
      ],
      "sustainability.html": [
          "sustainability-01.webp"
      ],
      "careers.html": [
          "careers-01.webp"
      ],
      "reclamations.html": [
          "reclamations-01.webp",
          "about-18.svg"
      ],
      "women-at-work.html": [
          "women-at-work-01.webp"
      ],
      "media.html": [
          "media-01.webp"
      ],
      "videos.html": [
          "videos-01.webp",
          "videos-02.webp"
      ]
  };
  var seen = {};
  function load(name, done) {
    if (seen[name]) { if (done) done(); return; }
    seen[name] = 1; var i = new Image(); i.decoding = 'async'; if (done) i.onload = i.onerror = done; i.src = 'assets/img/' + name;
  }
  class SitePage {
    constructor() { this.state = {}; }
    setState(p) { Object.assign(this.state, p); this.render(); }
    componentDidMount() { this.warm(); }
    render() {
      var v = this.renderVals(); this.vals = v;
      document.querySelectorAll('[data-if]').forEach(function (e) { e.hidden = !v[e.getAttribute('data-if')]; });
      document.querySelectorAll('[data-text]').forEach(function (e) { var t = String(v[e.getAttribute('data-text')]); if (e.textContent !== t) e.textContent = t; });
      document.querySelectorAll('[data-bind]').forEach(function (e) {
        var b = JSON.parse(e.getAttribute('data-bind'));
        for (var k in b) { var t = b[k].replace(/\{\{(\w+)\}\}/g, function (_, n) { return v[n] === undefined ? '' : v[n]; }).trim(); if (e.getAttribute(k) !== t) e.setAttribute(k, t); }
      });
    }
    listen() {
      var self = this;
      ['click', 'change', 'keydown'].forEach(function (type) {
        document.querySelectorAll('[data-on-' + type + ']').forEach(function (e) {
          e.addEventListener(type, function (ev) { var f = self.vals[e.getAttribute('data-on-' + type)]; if (f) f(ev); });
        });
      });
      document.querySelectorAll('form[data-form]').forEach(function (f) { f.addEventListener('submit', function (ev) { self.submit(ev, f); }); });
      var out = function (e) { if (self.state.more && !(e.target && e.target.closest && e.target.closest('.mo'))) self.setState({ more: false }); };
      document.addEventListener('pointerdown', out); document.addEventListener('focusin', out);
    }
    /* Forms: the address is set in config.js */
    submit(ev, form) {
      ev.preventDefault();
      var url = (window.SRICHAKRA || {}).formEndpoint, self = this, btn = form.querySelector('[type=submit]');
      if (!url) { this.setState({ sent: true }); return; }
      var data = new FormData(form); data.append('form', form.getAttribute('data-form'));
      btn.disabled = true;
      fetch(url, { method: 'POST', body: data }).then(function (r) { if (!r.ok) throw new Error(r.status); return 'Thank you. Your message has been sent.'; })
        .catch(function () { return null; }).then(function (msg) {
          btn.disabled = false; var p = form.querySelector('[role=status]');
          if (p) { p.textContent = msg || 'Sorry, this could not be sent. Please email info@srichakra.in.'; }
          if (msg) { form.reset(); self.state.ccv = '+91'; }
          self.setState({ sent: true });
        });
    }
    /* Loads the top pictures of the other pages quietly, and a page's own pictures as soon as its link is touched */
    warm() {
      try {
        var c = navigator.connection || {}, slow = c.saveData || /2g/.test(c.effectiveType || '');
        var near = function (e) {
          var a = e.target && e.target.closest && e.target.closest('a[href]'); if (!a) return;
          var h = a.getAttribute('href').split('#')[0]; if (!PRELOAD[h] && !/^[a-z-]+\.html$/.test(h)) return;
          (PRELOAD[h] || []).forEach(function (n) { load(n); });
          if (!seen[h]) { seen[h] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = h; document.head.appendChild(l); }
        };
        ['pointerover', 'touchstart', 'focusin'].forEach(function (t) { document.addEventListener(t, near, { passive: true }); });
        var go = function () {
          if (slow) return;
          var q = [].concat.apply([], Object.keys(PRELOAD).map(function (k) { return PRELOAD[k]; })), run = 3;
          var next = function () { var n = q.shift(); if (n) load(n, next); else if (--run === 0) document.querySelectorAll('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; }); };
          next(); next(); next();
        };
        var start = function () { setTimeout(go, 120); };
        if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
      } catch (e) { /* loading ahead is optional */ }
    }
    static start(C) { var p = new C({}); p.render(); p.listen(); p.componentDidMount(); window.sitePage = p; }
  }
  window.SitePage = SitePage;
})();
