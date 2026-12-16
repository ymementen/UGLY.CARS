// Overview: screen 1 = UGLY CARS stretched over the whole screen. Scroll down for screen 2:
// the list of editions, also stretched to fill exactly one screen. Raw on purpose.
//
// The two blocks (title, list) are positioned by script and the page has one FIXED height, worked out in advance for
// the most stretched state. Scrolling only changes the heights of the rows and moves the list down, it never changes
// how tall the page is, so the browser has nothing to clamp or jump (that was the glitch to the top).
(function () {
  var main = document.getElementById("home");
  var ts = Array.prototype.slice.call(main.querySelectorAll(".t"));
  ts.forEach(function (t) {
    var inner = document.createElement("span"); inner.className = "in";
    while (t.firstChild) inner.appendChild(t.firstChild);
    t.appendChild(inner);
  });
  var secs = [], lastScroll = 0, lastY = 0, KEY = "ugly-home-y";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = { hero: 1, list: 1 }, tgt = { hero: 1, list: 1 }, running = false;
  function pad() { return parseFloat(getComputedStyle(document.body).paddingTop) || 0; }

  function fitSection(sec) {
    var availW = innerWidth - 2 * pad(), availH = innerHeight - 2 * pad();
    var rows = Array.prototype.slice.call(sec.querySelectorAll(".t"));
    var rec = { el: sec, rows: [], extra: 0 };
    secs.push(rec);
    if (!rows.length) return;
    var natural = [], sum = 0;
    rows.forEach(function (t) {
      var inn = t.firstChild; t.style.height = "auto"; inn.style.transform = "none"; inn.style.fontSize = "100px";
      var r = inn.getBoundingClientRect(), fs = 100 * availW / r.width;
      natural.push({ fs: fs, h: r.height * fs / 100 }); sum += r.height * fs / 100;
    });
    var fixed = sec.querySelectorAll("li, .rowline").length * 3;
    var sy = (availH - fixed) / sum, base = 0;
    rows.forEach(function (t, i) {
      var inn = t.firstChild, n = natural[i];
      inn.style.fontSize = n.fs + "px"; inn.style.transform = "scale(1," + sy + ")"; t.style.height = n.h * sy + "px";
      base += n.h * sy;
      rec.rows.push({ t: t, inn: inn, h: n.h * sy, sy: sy, hero: !!sec.querySelector("h1") || t.parentNode.classList.contains("tagrow") });
    });
    rec.extra = sec.offsetHeight - base;      // borders and margins that never change
  }

  // heights of the two blocks for a given stretch of the title (fh) and of the list (fl)
  function sizes(fh, fl) {
    return secs.map(function (r) {
      var s = r.extra; r.rows.forEach(function (o) { s += o.h * (o.hero ? fh : fl); }); return s;
    });
  }
  function gap() { return pad() * 2; }
  // how stretched everything is when you have scrolled y pixels
  function factors(y) {
    var vh = innerHeight, phone = innerWidth < 700;
    var fh = still ? 1 : 1 + (phone ? 0.45 : 0.6) * Math.min(3, Math.max(0, y / vh));
    var s = sizes(fh, 1), top = pad() + s[0] + gap(), span = Math.max(vh, s[1]);
    var q = Math.min(1, Math.max(0, (y + vh - top) / span));
    return { hero: fh, list: still ? 1 : 1 + (phone ? 0.12 : 0.7) * q };
  }
  function total(f) { var s = sizes(f.hero, f.list); return s[0] + gap() + s[1]; }
  // the page is exactly as tall as it ends up when you have scrolled to the very bottom
  function setDoc() {
    if (secs.length < 2) return;
    var y = 0, i, f;
    for (i = 0; i < 400; i++) {
      f = factors(y);
      var ny = Math.max(0, total(f) + 2 * pad() - innerHeight);
      if (Math.abs(ny - y) < 0.5) { y = ny; break; }
      y = ny;
    }
    main.style.height = Math.ceil(total(factors(y)) + 1) + "px";
  }
  function paint() {
    secs.forEach(function (r) {
      r.rows.forEach(function (o) {
        var f = o.hero ? cur.hero : cur.list;
        o.inn.style.transform = "scale(1," + (o.sy * f) + ")";
        o.t.style.height = o.h * f + "px";
      });
    });
    if (secs[1]) secs[1].el.style.transform = "translate3d(0," + (sizes(cur.hero, cur.list)[0] + gap()) + "px,0)";
  }
  function targets(y) { var f = factors(y == null ? scrollY : y); tgt.hero = f.hero; tgt.list = f.list; }
  function loop() {
    var moving = false;
    ["hero", "list"].forEach(function (k) {
      var d = tgt[k] - cur[k];
      if (innerWidth < 700) { cur[k] = tgt[k]; } else if (Math.abs(d) > 0.002) { cur[k] += d * 0.18; moving = true; } else cur[k] = tgt[k];
    });
    paint();
    if (moving) requestAnimationFrame(loop); else running = false;
  }
  function react() { targets(); if (!running) { running = true; requestAnimationFrame(loop); } }
  function save() { try { sessionStorage.setItem(KEY, String(lastY)); } catch (e) {} }
  // coming back to the overview: the saved spot is put back, and put back again if the browser throws us to the top
  // while the page is still loading. It stops as soon as you touch the screen yourself.
  var pending = 0;
  ["touchstart", "wheel", "keydown", "mousedown"].forEach(function (n) { addEventListener(n, function () { pending = 0; }, { passive: true }); });
  function applyPending() { if (pending && Math.abs(scrollY - pending) > 2) scrollTo(0, pending); }
  addEventListener("scroll", function () {
    lastScroll = Date.now(); react();
    if (pending) return;                       // not the user: do not overwrite the saved spot
    lastY = scrollY; save();
  }, { passive: true });
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", function () { if (document.hidden) save(); });
  addEventListener("click", function (e) {      // remember the spot at the moment you tap a link
    if (!pending) save();
    var a = e.target.closest && e.target.closest("a[href]");
    if (a) { try { sessionStorage.setItem("ugly-from-home", "1"); } catch (x) {} }
  }, true);
  // (the browser's own restoring is left on: the page is already full height when it runs, and ours only adds to it)

  function fit(force) {
    if (force !== true && Date.now() - lastScroll < 300) { setTimeout(fit, 320); return; }
    var y = pending || scrollY;
    secs = [];
    Array.prototype.forEach.call(main.querySelectorAll("section"), fitSection);
    main.classList.add("ready");
    setDoc(); targets(y); cur.hero = tgt.hero; cur.list = tgt.list; paint();
    if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
    applyPending();
  }
  function restore() {
    var y = 0; try { y = parseFloat(sessionStorage.getItem(KEY)) || 0; } catch (e) {}
    if (y > 0) {
      pending = y; lastY = y; scrollTo(0, y); targets(y); cur.hero = tgt.hero; cur.list = tgt.list; paint();
      setTimeout(function () { pending = 0; }, 4000);
    }
  }
  fit(true); restore();
  // ?debug shows what the page knows, for finding problems on a phone
  if (/debug/.test(location.search)) {
    var box = document.createElement("pre"), seen = "";
    box.style.cssText = "position:fixed;right:0;bottom:0;z-index:99;margin:0;padding:6px;background:#000;color:#0f0;font:11px/1.3 monospace;text-transform:none;max-width:70vw;white-space:pre-wrap";
    document.body.appendChild(box);
    addEventListener("pageshow", function (e) { seen += "pageshow persisted=" + e.persisted + "\n"; });
    setInterval(function () {
      var nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {}, st = "?";
      try { st = sessionStorage.getItem(KEY); } catch (x) { st = "ERR"; }
      box.textContent = "home.js v23\ny=" + Math.round(scrollY) + " stored=" + st + " pending=" + Math.round(pending) + "\nnav=" + nav.type + " hist=" + history.length + "\nflag=" + (function () { try { return sessionStorage.getItem("ugly-from-home"); } catch (x) { return "ERR"; } })() + "\n" + seen;
    }, 300);
  }
  var lastW = innerWidth;
  addEventListener("resize", function () { if (innerWidth !== lastW) { lastW = innerWidth; fit(); } else { setDoc(); } });
  addEventListener("orientationchange", function () { fit(); });
  addEventListener("pageshow", function (e) { applyPending(); if (e.persisted) { targets(); cur.hero = tgt.hero; cur.list = tgt.list; paint(); } });
  addEventListener("load", function () { fit(); applyPending(); });
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(function () { fit(); });
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { fit(); });
    if (document.fonts.load) document.fonts.load("100px Anton", "UGLY CARS").then(function () { fit(); }, function () {});
  }
  setTimeout(fit, 600); setTimeout(fit, 2000);
})();
