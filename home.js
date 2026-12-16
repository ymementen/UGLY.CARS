// Overview: screen 1 = UGLY CARS stretched over the whole screen. Scroll down for screen 2:
// the list of editions, also stretched to fill exactly one screen. Raw on purpose.
(function () {
  var main = document.getElementById("home");
  var ts = Array.prototype.slice.call(main.querySelectorAll(".t"));
  ts.forEach(function (t) {
    var inner = document.createElement("span"); inner.className = "in";
    while (t.firstChild) inner.appendChild(t.firstChild);
    t.appendChild(inner);
  });
  function fitSection(sec) {
    var cs = getComputedStyle(document.body), pad = parseFloat(cs.paddingTop);
    var availW = innerWidth - 2 * pad, availH = innerHeight - 2 * pad;
    var rows = Array.prototype.slice.call(sec.querySelectorAll(".t"));
    var smallH = 0;
    if (!rows.length) return;
    var room = availH - smallH;
    sec.style.minHeight = availH + "px";
    var natural = [], sum = 0;
    rows.forEach(function (t) {
      var inn = t.firstChild; t.style.height = "auto"; inn.style.transform = "none"; inn.style.fontSize = "100px";
      var r = inn.getBoundingClientRect(), fs = 100 * availW / r.width;
      natural.push({ fs: fs, h: r.height * fs / 100 }); sum += r.height * fs / 100;
    });
    var fixed = sec.querySelectorAll("li, .rowline").length * 3;
    var sy = (room - fixed) / sum;
    rows.forEach(function (t, i) {
      var inn = t.firstChild, n = natural[i];
      inn.style.fontSize = n.fs + "px"; inn.style.transform = "scale(1," + sy + ")"; t.style.height = n.h * sy + "px";
      live.push({ t: t, inn: inn, h: n.h, sy: sy, hero: !!sec.querySelector("h1") || t.parentNode.classList.contains("tagrow"), sec: sec });
    });
  }
  // scrolling stretches the letters: the title a lot, the list a little. Row heights grow with the
  // letters, so rows push each other down and nothing ever overlaps.
  var live = [], busy = false, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = { hero: 1, list: 1 }, tgt = { hero: 1, list: 1 }, running = false;
  // targets follow the scroll position; the letters ease towards them so it feels smooth
  function targets(yy) {
    var vh = innerHeight, y = yy == null ? scrollY : yy, menu = main.querySelector(".menu");
    var span = Math.max(vh, menu.offsetHeight);
    var q = Math.min(1, Math.max(0, (y + vh - menu.offsetTop) / span));
    tgt.hero = still ? 1 : 1 + (innerWidth < 700 ? 0.45 : 0.6) * Math.min(3, Math.max(0, y / vh));
    tgt.list = still ? 1 : 1 + (innerWidth < 700 ? 0.12 : 0.7) * q;
  }
  function paint() {
    live.forEach(function (o) {
      var f = o.hero ? cur.hero : cur.list;
      o.inn.style.transform = "scale(1," + (o.sy * f) + ")";
      o.t.style.height = o.h * o.sy * f + "px";
    });
  }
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
  addEventListener("scroll", react, { passive: true });
  var lastScroll = 0, KEY = "ugly-home-y";
  function save() { try { sessionStorage.setItem(KEY, String(scrollY)); } catch (e) {} }
  addEventListener("scroll", function () { lastScroll = Date.now(); save(); }, { passive: true });
  addEventListener("pagehide", save);
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  // fit() resets row heights to measure them, which makes the page shorter for a moment and the browser then
  // throws the scroll position to the top. So: freeze the height, measure, put the scroll position back.
  function fit(force) {
    var y = scrollY, keep = main.offsetHeight;
    if (force !== true && Date.now() - lastScroll < 300) { setTimeout(fit, 320); return; }
    main.style.minHeight = keep + "px";
    live = [];
    Array.prototype.forEach.call(main.querySelectorAll("section"), fitSection);
    main.classList.add("ready"); targets(y); cur.hero = tgt.hero; cur.list = tgt.list; paint();
    main.style.minHeight = "";
    if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
  }
  function restore() {
    var y = 0; try { y = parseFloat(sessionStorage.getItem(KEY)) || 0; } catch (e) {}
    if (y > 0) { targets(y); cur.hero = tgt.hero; cur.list = tgt.list; paint(); scrollTo(0, y); }
  }
  fit(true); restore();
  var lastW = innerWidth; addEventListener("resize", function () { if (innerWidth !== lastW) { lastW = innerWidth; fit(); } }); addEventListener("orientationchange", fit);
  addEventListener("load", fit);
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(fit);
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fit);
    if (document.fonts.load) document.fonts.load("100px Anton", "UGLY CARS").then(fit, function () {});
  }
  setTimeout(fit, 600); setTimeout(fit, 2000);
})();
