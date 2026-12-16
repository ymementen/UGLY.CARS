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
    var all = Array.prototype.slice.call(sec.querySelectorAll(".t"));
    var small = all.filter(function (t) { return t.classList.contains("small"); });
    var rows = all.filter(function (t) { return !t.classList.contains("small"); });
    // small lines: only stretched sideways, a fixed modest height
    var smallH = 0;
    small.forEach(function (t) {
      var inn = t.firstChild; t.style.height = "auto"; inn.style.transform = "none"; inn.style.fontSize = "100px";
      var r = inn.getBoundingClientRect(), fs = Math.min(100 * availW / r.width, 26);
      inn.style.fontSize = fs + "px"; t.style.height = "auto"; smallH += inn.getBoundingClientRect().height;
    });
    if (!rows.length) return;
    var room = availH - smallH - (small.length ? 18 : 0);
    sec.style.minHeight = availH + "px";
    var natural = [], sum = 0;
    rows.forEach(function (t) {
      var inn = t.firstChild; t.style.height = "auto"; inn.style.transform = "none"; inn.style.fontSize = "100px";
      var r = inn.getBoundingClientRect(), fs = 100 * availW / r.width;
      natural.push({ fs: fs, h: r.height * fs / 100 }); sum += r.height * fs / 100;
    });
    var fixed = sec.querySelectorAll("li").length * 3;
    var sy = (room - fixed) / sum;
    rows.forEach(function (t, i) {
      var inn = t.firstChild, n = natural[i];
      inn.style.fontSize = n.fs + "px"; inn.style.transform = "scale(1," + sy + ")"; t.style.height = n.h * sy + "px";
      live.push({ t: t, inn: inn, h: n.h, sy: sy, hero: !!sec.querySelector("h1"), sec: sec });
    });
  }
  // scrolling stretches the letters: the title a lot, the list a little. Row heights grow with the
  // letters, so rows push each other down and nothing ever overlaps.
  var live = [], busy = false, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function react() {
    busy = false;
    var vh = innerHeight, y = scrollY, menu = main.querySelector(".menu");
    var q = Math.min(1, Math.max(0, (y + vh - menu.offsetTop) / vh));
    live.forEach(function (o) {
      var f = 1;
      if (!still) f = o.hero ? 1 + 2.6 * Math.min(1, Math.max(0, y / vh)) : 1 + 0.3 * q;
      o.inn.style.transform = "scale(1," + (o.sy * f) + ")";
      o.t.style.height = o.h * o.sy * f + "px";
    });
  }
  addEventListener("scroll", function () { if (!busy) { busy = true; requestAnimationFrame(react); } }, { passive: true });
  function fit() {
    live = [];
    Array.prototype.forEach.call(main.querySelectorAll("section"), fitSection);
    main.classList.add("ready"); react();
  }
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
