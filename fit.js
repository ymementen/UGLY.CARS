// Edition 01: text only, exactly one screen.
// - the [data-solo] line (the car) always gets its own row, so it is always the biggest
// - the [data-fixed] line (the link) stays small at the bottom
// - all other lines are grouped into rows in whatever way fills this screen best
// Every row is stretched to the full screen width. No scrolling, ever.
(function () {
  var main = document.getElementById("poster");
  var title = main.querySelector("[data-solo]");
  var foot = main.querySelector("[data-fixed]");
  var orig = Array.prototype.slice.call(main.querySelectorAll(".seg"))
    .filter(function (el) { return el !== title && el !== foot; });
  var flow = orig, n = flow.length, all = [];

  // tall phone screen: cut every line into short lines (small words stick to the next word)
  // so the text becomes big enough to fill the whole screen
  function lines() {
    var out = [];
    orig.forEach(function (el) {
      var words = el.textContent.trim().split(/\s+/), cur = [];
      words.forEach(function (w, i) {
        cur.push(w);
        var last = i === words.length - 1;
        if (last || (w.replace(/\W/g, "").length > 3 && cur.join(" ").length > 5)) {
          var c = document.createElement("span"); c.className = el.className; c.textContent = cur.join(" "); out.push(c); cur = [];
        }
      });
    });
    return out;
  }
  function setup() {
    var portrait = innerHeight / innerWidth > 1.3;
    flow = portrait ? lines() : orig; n = flow.length;
    if (portrait) { var ones = []; for (var i = 0; i < n; i++) ones.push(1); all = [ones]; }
    else all = partitions(n);
  }

  // every way to cut n segments into consecutive groups -> arrays of group sizes
  function partitions(count) {
    var out = [];
    for (var mask = 0; mask < (1 << (count - 1)); mask++) {
      var sizes = [], run = 1;
      for (var i = 0; i < count - 1; i++) {
        if (mask & (1 << i)) { sizes.push(run); run = 1; } else { run++; }
      }
      sizes.push(run);
      out.push(sizes);
    }
    return out;
  }

  function row(children) {
    var r = document.createElement("div");
    r.className = "row";
    children.forEach(function (c, i) {
      if (i > 0) r.appendChild(document.createTextNode(" "));
      r.appendChild(c);
    });
    main.appendChild(r);
    return r;
  }

  // returns the rows that get stretched to full width (title first, then the flow)
  function build(sizes) {
    main.innerHTML = "";
    var rows = [row([title])], idx = 0;
    sizes.forEach(function (size) {
      rows.push(row(flow.slice(idx, idx + size)));
      idx += size;
    });
    var f = row([foot]);
    f.classList.add("foot");
    return { rows: rows, foot: f };
  }

  function fit() {
    setup();
    var cs = getComputedStyle(main);
    var availW = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var availH = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var footSize = Math.min(15, Math.max(11, Math.min(innerWidth, innerHeight) * 0.014)); // tiny

    function evaluate(sizes) {
      var b = build(sizes);
      b.foot.style.fontSize = footSize + "px";
      var footH = b.foot.getBoundingClientRect().height;
      var total = 0, scaled = [];
      b.rows.forEach(function (r, i) {
        r.style.fontSize = "100px";
        var rect = r.getBoundingClientRect();
        var sz = 100 * availW / rect.width;       // font size that makes the row full width
        if (i > 0 && !tall) sz = Math.min(sz, scaled[0] * 0.8);   // nothing may outshout the car
        scaled.push(sz);
        total += rect.height * sz / 100;
      });
      var room = availH - footH;
      return { sizes: sizes, score: Math.min(total / room, room / total), scaled: scaled, total: total, room: room };
    }

    var tall = innerHeight / innerWidth > 1.3, best = null;
    if (tall) {
      // start with one short line per row, then glue neighbours together until text fills width AND height
      best = evaluate(all[0]);
      for (var guard = 0; guard < 40 && best.sizes.length > 1; guard++) {
        var cand = null;
        for (var i = 0; i < best.sizes.length - 1; i++) {
          var ns = best.sizes.slice(); ns.splice(i, 2, ns[i] + ns[i + 1]);
          var e = evaluate(ns);
          if (!cand || e.score > cand.score) cand = e;
        }
        if (best.total <= best.room && cand.score <= best.score) break;
        if (best.total > best.room || cand.score > best.score) best = cand; else break;
      }
    } else {
      all.forEach(function (sizes) { var e = evaluate(sizes); if (!best || e.score > best.score) best = e; });
    }

    var b = build(best.sizes);
    var k = best.total > best.room ? best.room / best.total : 1;
    b.rows.forEach(function (r, i) { r.style.fontSize = best.scaled[i] * k + "px"; });
    b.foot.style.fontSize = footSize + "px";
    main.classList.add("ready");
  }

  fit();
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", fit);
  // the web font can arrive late (phones): measure again whenever it does, otherwise rows stay too narrow
  if (document.fonts) {
    if (document.fonts.ready) document.fonts.ready.then(fit);
    if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fit);
    if (document.fonts.load) document.fonts.load("100px Anton", "NISSAN JUKE").then(fit, function () {});
  }
  window.addEventListener("load", fit);
  setTimeout(fit, 600); setTimeout(fit, 2000); setTimeout(fit, 5000);
})();
