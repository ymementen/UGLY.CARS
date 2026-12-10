// Edition 01: text only, exactly one screen.
// The script tries every way of grouping the lines into rows, stretches each
// row to the full screen width, and keeps the grouping that fills the screen best.
// Portrait phone = many short rows. Wide beamer = few long rows. No scrolling, ever.
(function () {
  var main = document.getElementById("poster");
  var segs = Array.prototype.slice.call(main.querySelectorAll(".seg"));
  var n = segs.length;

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

  function build(sizes) {
    main.innerHTML = "";
    var rows = [], idx = 0;
    sizes.forEach(function (size) {
      var row = document.createElement("div");
      row.className = "row";
      for (var j = 0; j < size; j++) {
        if (j > 0) row.appendChild(document.createTextNode(" "));
        row.appendChild(segs[idx++]);
      }
      main.appendChild(row);
      rows.push(row);
    });
    return rows;
  }

  function fit() {
    var cs = getComputedStyle(main);
    var availW = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var availH = main.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);

    var best = null;
    all.forEach(function (sizes) {
      var rows = build(sizes);
      var total = 0, scaled = [];
      rows.forEach(function (row) {
        row.style.fontSize = "100px";
        var r = row.getBoundingClientRect();
        var s = 100 * availW / r.width;          // font size that makes the row full width
        scaled.push(s);
        total += r.height * s / 100;
      });
      var score = Math.min(total / availH, availH / total); // 1 = perfect fill
      if (!best || score > best.score) best = { sizes: sizes, score: score, scaled: scaled, total: total };
    });

    var rows = build(best.sizes);
    var k = best.total > availH ? availH / best.total : 1;
    rows.forEach(function (row, i) { row.style.fontSize = best.scaled[i] * k + "px"; });
    main.classList.add("ready");
  }

  fit();
  window.addEventListener("resize", fit);
  window.addEventListener("orientationchange", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
