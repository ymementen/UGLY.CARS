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
  var live = []; // rows that react to scrolling: [element, base scaleY, section]
  function fitSection(sec) {
    var cs = getComputedStyle(document.body), pad = parseFloat(cs.paddingTop);
    var availW = innerWidth - 2 * pad, availH = innerHeight - 2 * pad;
    var all = Array.prototype.slice.call(sec.querySelectorAll(".t"));
    var bars = all.filter(function (t) { return t.classList.contains("bar"); });
    var rows = all.filter(function (t) { return !t.classList.contains("bar"); });
    function nat(t) {
      var inn = t.firstChild; t.style.height = "auto"; inn.style.transform = "none"; inn.style.fontSize = "100px";
      var r = inn.getBoundingClientRect(), fs = 100 * availW / r.width;
      return { fs: fs, h: r.height * fs / 100 };
    }
    // bars (tagline, footer): loud inverted blocks, tall and stretched too
    var barH = availH * 0.11;
    bars.forEach(function (t) {
      var n = nat(t), inn = t.firstChild, sy = barH / n.h;
      inn.style.fontSize = n.fs + "px"; inn.style.transform = "scale(1," + sy + ")"; t.style.height = barH + "px";
    });
    if (!rows.length) return;
    sec.style.minHeight = availH + "px";
    var natural = rows.map(nat), sum = 0;
    natural.forEach(function (n) { sum += n.h; });
    var fixed = sec.querySelectorAll("li").length * 3 + (bars.length ? barH + 14 : 0);
    var sy = (availH - fixed) / sum;
    rows.forEach(function (t, i) {
      var inn = t.firstChild, n = natural[i];
      inn.style.fontSize = n.fs + "px"; t.style.height = n.h * sy + "px";
      inn.style.transform = "scale(1," + sy + ")";
      live.push({ el: t, inn: inn, sy: sy, hero: !!sec.querySelector("h1") });
    });
  }
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches, tick = false;
  // while you scroll, the letters stretch: the title more and more, the list rows most when they are mid-screen
  function react() {
    tick = false;
    var vh = innerHeight, y = scrollY;
    live.forEach(function (o) {
      var f = 1;
      if (!still) {
        if (o.hero) f = 1.14 + 2.2 * Math.min(1, Math.max(0, y / vh));
        else { var r = o.el.getBoundingClientRect(), d = Math.abs((r.top + r.height / 2) - vh / 2) / (vh / 2); f = 0.85 + 0.8 * Math.max(0, 1 - d); }
      }
      o.inn.style.transformOrigin = "50% 50%";
      o.inn.style.transform = "scale(1," + (o.sy * f) + ")";
    });
  }
  function fit() {
    live = [];
    Array.prototype.forEach.call(main.querySelectorAll("section"), fitSection);
    main.classList.add("ready"); react();
  }
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(react); } }, { passive: true });
  fit();
  addEventListener("resize", fit); addEventListener("orientationchange", fit);
  addEventListener("load", fit);
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(fit);
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fit);
    if (document.fonts.load) document.fonts.load("100px Anton", "UGLY CARS").then(fit, function () {});
  }
  setTimeout(fit, 600); setTimeout(fit, 2000);
})();
