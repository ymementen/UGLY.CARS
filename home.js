// Overview: every line is stretched to the full width, and all lines together
// are stretched (same factor everywhere) until they fill the whole height. Raw on purpose.
(function () {
  var main = document.getElementById("home");
  var ts = Array.prototype.slice.call(main.querySelectorAll(".t"));
  ts.forEach(function (t) {
    var inner = document.createElement("span"); inner.className = "in";
    while (t.firstChild) inner.appendChild(t.firstChild);
    t.appendChild(inner);
  });
  function fit() {
    var cs = getComputedStyle(document.body), pad = parseFloat(cs.paddingTop);
    var availW = innerWidth - 2 * pad, availH = innerHeight - 2 * pad;
    main.style.height = availH + "px";
    var natural = [], sum = 0;
    ts.forEach(function (t) {
      var inn = t.firstChild; t.style.height = "auto"; inn.style.transform = "none"; inn.style.fontSize = "100px";
      var w = inn.getBoundingClientRect().width, h = inn.getBoundingClientRect().height;
      var fs = 100 * availW / w; natural.push({ fs: fs, h: h * fs / 100 }); sum += h * fs / 100;
    });
    // borders and gaps between rows take room too
    var fixed = main.querySelectorAll("li").length * 3 + 12;
    var sy = (availH - fixed) / sum;
    ts.forEach(function (t, i) {
      var inn = t.firstChild, n = natural[i];
      inn.style.fontSize = n.fs + "px";
      inn.style.transform = "scale(1," + sy + ")";
      t.style.height = n.h * sy + "px";
    });
    main.classList.add("ready");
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
