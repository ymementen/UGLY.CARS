// Edition 02: your photos decide the layout.
// The script reads three things from the photos and builds the page from them:
//   1. how MANY photos there are
//   2. their RATIO (portrait, landscape, panorama)
//   3. their COLOUR (average colour = page colour, most vivid colour = accent, saturation = gap size)
// There is no fixed template. Other photos give another page.
(function () {
  var IMG_DIR = "../../assets/cars/";
  var keys = Object.keys(window.CARS);
  var asked = new URLSearchParams(location.search).get("car");
  var key = window.CARS[asked] ? asked : "merc";
  var car = window.CARS[key];

  var titleEl = document.getElementById("title");
  var lineEl = document.getElementById("line");
  var stage = document.getElementById("stage");
  var readout = document.getElementById("readout");

  document.title = car.name + " - Ugly Cars 02";
  lineEl.textContent = car.line;

  // ---------- colour helpers ----------
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, h = 0, s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }
  function hex(h, s, l) {
    var c = document.createElement("canvas").getContext("2d");
    c.fillStyle = "hsl(" + h + "," + s * 100 + "%," + l * 100 + "%)";
    return c.fillStyle;
  }

  // read pixels of every photo (24x24 is plenty to know the colours)
  function analyse(imgs) {
    var sum = [0, 0, 0], count = 0, satSum = 0, hueBins = new Array(36).fill(0), ok = true;
    imgs.forEach(function (img) {
      var c = document.createElement("canvas");
      c.width = c.height = 24;
      var ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, 24, 24);
      var data;
      try { data = ctx.getImageData(0, 0, 24, 24).data; } catch (e) { ok = false; return; }
      for (var i = 0; i < data.length; i += 4) {
        var r = data[i], g = data[i + 1], b = data[i + 2];
        sum[0] += r; sum[1] += g; sum[2] += b; count++;
        var hsl = rgbToHsl(r, g, b);
        satSum += hsl[1];
        if (hsl[1] > 0.4 && hsl[2] > 0.25 && hsl[2] < 0.8) hueBins[Math.floor(hsl[0] / 10) % 36] += hsl[1];
      }
    });
    if (!ok || !count) return { avg: [0, 0, 0], sat: 0.3, hue: 125, vivid: false };
    var best = 0;
    for (var k = 1; k < 36; k++) if (hueBins[k] > hueBins[best]) best = k;
    var total = hueBins.reduce(function (a, b) { return a + b; }, 0);
    return {
      avg: [sum[0] / count, sum[1] / count, sum[2] / count],
      sat: satSum / count,
      hue: total > 3 ? best * 10 + 5 : 125,   // no vivid colour in the photos? fall back to neon green
      vivid: total > 3
    };
  }

  var ratios = [], pal = null, gutter = 8;

  function applyPalette(a) {
    var hsl = rgbToHsl(a.avg[0], a.avg[1], a.avg[2]);
    var bg = hex(hsl[0], Math.min(0.55, Math.max(0.2, hsl[1])), 0.1);   // dark version of the average colour
    var accent = hex(a.hue, 0.95, 0.58);                                // the loudest colour in the photos
    var root = document.documentElement.style;
    root.setProperty("--page-bg", bg);
    root.setProperty("--accent", accent);
    return { bg: bg, accent: accent, sat: a.sat };
  }

  // ---------- fit the title like a poster ----------
  function fitTitle() {
    var words = car.name.split(" ");
    var portrait = innerWidth < innerHeight || innerWidth < 700;
    var lines = [car.name];
    if (portrait && words.length > 1) {
      var best = 1, diff = 1e9, joined = car.name.length;
      for (var i = 1; i < words.length; i++) {
        var left = words.slice(0, i).join(" ").length;
        var d = Math.abs(left - (joined - left));
        if (d < diff) { diff = d; best = i; }
      }
      lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
    }
    titleEl.innerHTML = "";
    var availW = titleEl.clientWidth;
    lines.forEach(function (t) {
      var s = document.createElement("span");
      s.className = "tline";
      s.textContent = t;
      titleEl.appendChild(s);
      s.style.fontSize = "100px";
      var w = s.getBoundingClientRect().width;
      s.style.fontSize = Math.min(100 * availW / w, innerHeight * 0.16) + "px";
    });
  }

  // ---------- the layout engine ----------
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

  function place(imgs) {
    var W = stage.clientWidth, H = stage.clientHeight, g = gutter, n = imgs.length;
    stage.innerHTML = "";
    var info = "";

    function put(img, x, y, w, h, i, cover) {
      var el = img.cloneNode();
      el.alt = car.name + " photo " + (i + 1);
      el.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + w + "px;height:" + h + "px;" +
        "animation-delay:" + (i * 120) + "ms;object-fit:" + (cover ? "cover" : "fill");
      stage.appendChild(el);
    }

    if (n === 1) {                                   // one photo: it takes the whole screen
      put(imgs[0], 0, 0, W, H, 0, true);
      return "1 photo, fills the screen";
    }

    var best = null;
    partitions(n).forEach(function (sizes) {
      var idx = 0, sumH = 0, rows = [];
      sizes.forEach(function (m) {
        var sr = 0;
        for (var j = 0; j < m; j++) sr += ratios[idx + j];
        var h = (W - g * (m - 1)) / sr;              // row height that makes the row exactly screen-wide
        rows.push({ from: idx, m: m, sr: sr, h: h });
        sumH += h;
        idx += m;
      });
      var k = sizes.length;
      var s = Math.min(1, (H - g * (k - 1)) / sumH); // too tall? shrink the photos, not the gaps
      var usedH = s * sumH + g * (k - 1);
      var usedW = Math.max.apply(null, rows.map(function (r) { return s * r.h * r.sr + g * (r.m - 1); }));
      var score = (usedW * usedH) / (W * H);
      if (!best || score > best.score) best = { sizes: sizes, rows: rows, s: s, usedH: usedH, score: score };
    });

    var y = (H - best.usedH) / 2;
    best.rows.forEach(function (r) {
      var rowH = r.h * best.s;
      var rowW = rowH * r.sr + g * (r.m - 1);
      var x = (W - rowW) / 2;
      for (var j = 0; j < r.m; j++) {
        var w = rowH * ratios[r.from + j];
        put(imgs[r.from + j], x, y, w, rowH, r.from + j, false);
        x += w + g;
      }
      y += rowH + g;
    });
    return n + " photos in " + best.sizes.length + (best.sizes.length === 1 ? " row" : " rows") + " (" + best.sizes.join("+") + ")";
  }

  // ---------- go ----------
  function load(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = IMG_DIR + file;
    });
  }

  Promise.all(car.photos.map(load)).then(function (imgs) {
    ratios = imgs.map(function (i) { return i.naturalWidth / i.naturalHeight; });
    pal = applyPalette(analyse(imgs));
    gutter = Math.round(Math.min(innerWidth, innerHeight) * (0.004 + 0.02 * pal.sat));   // more colourful photos = fatter gaps

    function render() {
      fitTitle();
      var layout = place(imgs);
      var others = keys.filter(function (k) { return k !== key; }).map(function (k) {
        return '<a href="?car=' + k + '">' + window.CARS[k].short + "</a>";
      }).join(" / ");
      readout.innerHTML =
        "<span>Rule: your photos decide the layout. Here: " + layout +
        ", ratios " + ratios.map(function (r) { return r.toFixed(2); }).join(" + ") +
        ", page colour " + pal.bg + ", accent " + pal.accent + ", gap " + gutter + "px.</span>" +
        "<span>Swap the photos, get another page: " + others + "</span>";
    }
    render();
    document.body.classList.add("ready");
    addEventListener("resize", render);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  });
})();
