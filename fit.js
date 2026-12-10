// Edition 01: text only, exactly one screen.
// - the [data-solo] line (the car) always gets its own row, so it is always the biggest
// - the [data-fixed] line (the link) stays small at the bottom
// - all other lines are grouped into rows in whatever way fills this screen best
// Every row is stretched to the full screen width. No scrolling, ever.
(function () {
  var main = document.getElementById("poster");
  var title = main.querySelector("[data-solo]");
  var foot = main.querySelector("[data-fixed]");
  var flow = Array.prototype.slice.call(main.querySelectorAll(".seg"))
    .filter(function (el) { return el !== title && el !== foot; });
  var n = flow.length;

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
  var all = partitions(n);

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
    var cs = getComputedStyle(main);
    var availW = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var availH = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);

    var footSize = Math.min(15, Math.max(11, Math.min(innerWidth, innerHeight) * 0.014)); // tiny
    var best = null;
    all.forEach(function (sizes) {
      var b = build(sizes);
      b.foot.style.fontSize = footSize + "px";
      var footH = b.foot.getBoundingClientRect().height;
      var total = 0, scaled = [];
      b.rows.forEach(function (r, i) {
        r.style.fontSize = "100px";
        var rect = r.getBoundingClientRect();
        var s = 100 * availW / rect.width;       // font size that makes the row full width
        if (i > 0) s = Math.min(s, scaled[0] * 0.8);   // nothing may outshout the car
        scaled.push(s);
        total += rect.height * s / 100;
      });
      var room = availH - footH;
      var score = Math.min(total / room, room / total); // 1 = perfect fill
      if (!best || score > best.score) best = { sizes: sizes, score: score, scaled: scaled, total: total, room: room };
    });

    var b = build(best.sizes);
    var k = best.total > best.room ? best.room / best.total : 1;
    b.rows.forEach(function (r, i) { r.style.fontSize = best.scaled[i] * k + "px"; });
    b.foot.style.fontSize = footSize + "px";
    main.classList.add("ready");
  }

  fit();
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
