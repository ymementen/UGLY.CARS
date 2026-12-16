// Overview: screen 1 = UGLY CARS stretched over the whole screen. Scroll down for screen 2:
// the list of editions, also stretched to fill exactly one screen. Raw on purpose.
//
// Every row (title lines, tagline, the seven editions, the last line) is positioned by script and only ever moved and
// stretched with transforms while you scroll. Nothing is re-laid-out, and the page has one fixed height worked out in
// advance for the most stretched state, so a phone has nothing to jump or stutter over.
(function () {
  var main = document.getElementById("home");
  Array.prototype.slice.call(main.querySelectorAll(".t")).forEach(function (t) {
    var inner = document.createElement("span"); inner.className = "in";
    while (t.firstChild) inner.appendChild(t.firstChild);
    t.appendChild(inner);
  });
  var units = [], hero = [], menu = [], tagUnit = null;
  var lastScroll = 0, lastY = 0, pending = 0, KEY = "ugly-home-y";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = { hero: 1, list: 1 }, tgt = { hero: 1, list: 1 }, running = false;
  // on phones the stretching is handed to the browser as a scroll-linked animation: it runs on the graphics side,
  // in step with the finger, with no script involved while you scroll. Older browsers fall back to script.
  var useCSS = false;
  function cssCapable() { return innerWidth < 700 && !still && !/nocss/.test(location.search) && window.CSS && CSS.supports && CSS.supports("animation-timeline", "scroll()"); }
  function pad() { return parseFloat(getComputedStyle(document.body).paddingTop) || 0; }

  // ---------- where the spot is kept (three places, in case one is blocked on a phone) ----------
  function saveSpot(y, hard) {
    try { sessionStorage.setItem(KEY, String(Math.round(y))); } catch (e) {}
    try { window.name = (window.name || "").replace(/;?ugly-y=\d+/, "") + ";ugly-y=" + Math.round(y); } catch (e) {}
    if (hard) { try { history.replaceState({ y: Math.round(y) }, ""); } catch (e) {} }
  }
  function readSpot() {
    var y = 0;
    try { if (history.state && typeof history.state.y === "number") y = history.state.y; } catch (e) {}
    if (!y) { try { y = parseFloat(sessionStorage.getItem(KEY)) || 0; } catch (e) {} }
    if (!y) { try { var m = /ugly-y=(\d+)/.exec(window.name || ""); if (m) y = +m[1]; } catch (e) {} }
    return y;
  }

  // ---------- measuring ----------
  function fit(force) {
    if (force !== true && Date.now() - lastScroll < 300) { setTimeout(fit, 320); return; }
    var y = pending || scrollY, availW = innerWidth - 2 * pad(), availH = innerHeight - 2 * pad();
    hero.concat(menu).forEach(function (u) { u.el.style.animation = "none"; });   // measure without the scroll animation
    units = []; hero = []; menu = [];
    Array.prototype.forEach.call(main.querySelectorAll("section"), function (sec, si) {
      var us = Array.prototype.slice.call(sec.querySelectorAll("h1 .t, .menu > .rowline, .menu li"));
      var rows = us.map(function (u) { return u.classList.contains("t") ? u : u.querySelector(".t"); });
      var natural = [], sum = 0;
      us.forEach(function (u) { u.classList.add("u"); u.style.transform = "none"; u.style.height = "auto"; });
      rows.forEach(function (t) {
        var inn = t.firstChild; t.style.height = "auto"; inn.style.transform = "none"; inn.style.fontSize = "100px";
        var r = inn.getBoundingClientRect(), fs = 100 * availW / r.width;
        natural.push({ fs: fs, h: r.height * fs / 100 }); sum += r.height * fs / 100;
      });
      var sy = (availH - us.filter(function (u) { return !u.classList.contains("t") && !u.classList.contains("tagrow"); }).length * 3) / sum;
      rows.forEach(function (t, i) {
        var inn = t.firstChild, n = natural[i];
        inn.style.fontSize = n.fs + "px"; inn.style.transform = "scale(1," + sy + ")"; t.style.height = n.h * sy + "px";
      });
      us.forEach(function (u) {
        var rec = { el: u, h: u.getBoundingClientRect().height, hero: si === 0 || u.classList.contains("tagrow"), tag: u.classList.contains("tagrow") };
        u.style.height = rec.h + "px"; units.push(rec); (si === 0 ? hero : menu).push(rec);
        if (rec.tag) tagUnit = rec;
      });
    });
    main.classList.add("ready");
    setDoc(); targets(y); cur.hero = tgt.hero; cur.list = tgt.list; paint();
    useCSS = cssCapable(); if (useCSS) buildTimeline(); else dropTimeline();
    if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
    applyPending();
  }

  // keyframes for every row, sampled along the whole scroll range (the stretch is piecewise linear, so 80 samples are exact enough)
  var tag = null;
  function buildTimeline() {
    if (tag && tag.parentNode) tag.parentNode.removeChild(tag);
    var all = hero.concat(menu), ymax = Math.max(1, parseFloat(main.style.height) + 2 * pad() - innerHeight), N = 80, css = "", i, k;
    var frames = all.map(function () { return ""; });
    for (k = 0; k <= N; k++) {
      var f = factors(ymax * k / N), L = layout(f.hero, f.list), pc = (k / N * 100).toFixed(3) + "%";
      for (i = 0; i < all.length; i++) frames[i] += pc + "{transform:translate3d(0," + L.pos[i].toFixed(2) + "px,0) scale(1," + (all[i].hero ? f.hero : f.list).toFixed(4) + ")}";
    }
    for (i = 0; i < all.length; i++) css += "@keyframes ugly-u" + i + "{" + frames[i] + "}";
    tag = document.createElement("style"); tag.textContent = css; document.head.appendChild(tag);
    all.forEach(function (u, j) {
      u.el.style.animation = "ugly-u" + j + " 1s linear both";
      u.el.style.setProperty("animation-timeline", "scroll(root block)");
    });
  }
  function dropTimeline() {
    if (tag && tag.parentNode) tag.parentNode.removeChild(tag); tag = null;
    hero.concat(menu).forEach(function (u) { u.el.style.animation = "none"; });
  }

  // ---------- layout: pure arithmetic, no reading from the page ----------
  function gap() { return pad() * 2; }
  function layout(fh, fl) {
    var y = 0, pos = [], heroEnd, vmin = Math.min(innerWidth, innerHeight) / 100;
    hero.forEach(function (u) { pos.push(y); y += u.h * fh; });
    heroEnd = y; y += gap() + pad() * 1.2;
    menu.forEach(function (u) {
      pos.push(y); y += u.h * (u.hero ? fh : fl);
      if (u.tag) y += 7 * vmin;
    });
    return { pos: pos, heroEnd: heroEnd, total: y };
  }
  function factors(y) {
    var vh = innerHeight, phone = innerWidth < 700;
    var fh = still ? 1 : 1 + (phone ? 0.45 : 0.6) * Math.min(3, Math.max(0, y / vh));
    var L = layout(fh, 1), top = pad() + L.heroEnd + gap(), span = Math.max(vh, L.total - L.heroEnd - gap());
    var q = Math.min(1, Math.max(0, (y + vh - top) / span));
    return { hero: fh, list: still ? 1 : 1 + (phone ? 0.12 : 0.7) * q };
  }
  // the page is exactly as tall as it ends up when you have scrolled to the very bottom
  function setDoc() {
    if (!units.length) return;
    var y = 0, i, f;
    for (i = 0; i < 400; i++) {
      f = factors(y);
      var ny = Math.max(0, layout(f.hero, f.list).total + 2 * pad() - innerHeight);
      if (Math.abs(ny - y) < 0.5) { y = ny; break; }
      y = ny;
    }
    f = factors(y); main.style.height = Math.ceil(layout(f.hero, f.list).total + 1) + "px";
  }
  function paint() {
    var L = layout(cur.hero, cur.list), all = hero.concat(menu);
    all.forEach(function (u, i) {
      u.el.style.transform = "translate3d(0," + L.pos[i].toFixed(2) + "px,0) scale(1," + (u.hero ? cur.hero : cur.list).toFixed(4) + ")";
    });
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
  function react() { if (useCSS) return; targets(); if (!running) { running = true; requestAnimationFrame(loop); } }

  // ---------- coming back: the saved spot is put back (and again if the browser throws us up) until you touch the screen ----------
  ["touchstart", "wheel", "keydown", "mousedown"].forEach(function (n) { addEventListener(n, function () { pending = 0; }, { passive: true }); });
  function applyPending() { if (pending && Math.abs(scrollY - pending) > 2) scrollTo(0, pending); }
  addEventListener("scroll", function () {
    lastScroll = Date.now(); react();
    if (pending) return;                       // not the user: do not overwrite the saved spot
    lastY = scrollY; saveSpot(lastY, false);
  }, { passive: true });
  function leave() { saveSpot(pending || lastY, true); }
  addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", function () { if (document.hidden) leave(); });
  addEventListener("click", function (e) {      // remember the spot at the moment you tap a link
    leave();
    if (e.target.closest && e.target.closest("a[href]")) {
      try { sessionStorage.setItem("ugly-from-home", "1"); } catch (x) {}
      try { if (!/ugly-home/.test(window.name || "")) window.name = (window.name || "") + ";ugly-home"; } catch (x) {}
    }
  }, true);
  function restore() {
    var y = readSpot();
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
      var nav = (performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {}, st = "?", hs = "?";
      try { st = sessionStorage.getItem(KEY); } catch (x) { st = "ERR"; }
      try { hs = history.state && history.state.y; } catch (x) { hs = "ERR"; }
      box.textContent = "home.js v25 "+(useCSS?"css":"js")+"\ny=" + Math.round(scrollY) + " pending=" + Math.round(pending) + "\nstorage=" + st + " state=" + hs + "\nname=" + (window.name || "").slice(0, 40) + "\nnav=" + nav.type + " hist=" + history.length + "\n" + seen;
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
