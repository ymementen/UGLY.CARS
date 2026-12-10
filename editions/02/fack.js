// Edition 02: the number plate of the Brabus, filled with its own photos, and it runs.
//
// LAYOUT comes from the photos:
//   - 2 photos = the plate text is cut into 2 words
//   - a PORTRAIT photo stacks its letters, a LANDSCAPE photo lays them in a row
//   - each word is stretched until its box has the exact ratio of its photo
//   - the COLOUR of the photos gives the page and the outline colour
// MOVEMENT:
//   - the photos drive past behind the letters (every letter is a window)
//   - the pointer is the throttle: move up to rev. Letters shake, light up, and fire in V12 order
//   - leave it alone and the engine idles, with a rev now and then
(function () {
  var PHOTOS = ["../../assets/cars/merc-1.jpg", "../../assets/cars/merc-2.jpg"];
  var PLATE = "FACK OFF";
  var REDLINE = "#ffe600";   // the Brabus stripes
  var NS = "http://www.w3.org/2000/svg";
  var FONT = "Anton, 'Arial Narrow', Impact, sans-serif";

  var stage = document.getElementById("stage");
  var readout = document.getElementById("readout");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cv = document.createElement("canvas").getContext("2d");

  // ---------- colour from the photos ----------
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
  function css(h, s, l) {
    var c = document.createElement("canvas").getContext("2d");
    c.fillStyle = "hsl(" + h + "," + s * 100 + "%," + l * 100 + "%)";
    return c.fillStyle;
  }
  function palette(imgs) {
    var sum = [0, 0, 0], count = 0, bins = new Array(36).fill(0), ok = true;
    imgs.forEach(function (img) {
      var c = document.createElement("canvas");
      c.width = c.height = 24;
      var ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, 24, 24);
      var d;
      try { d = ctx.getImageData(0, 0, 24, 24).data; } catch (e) { ok = false; return; }
      for (var i = 0; i < d.length; i += 4) {
        sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; count++;
        var hsl = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        if (hsl[1] > 0.4 && hsl[2] > 0.25 && hsl[2] < 0.8) bins[Math.floor(hsl[0] / 10) % 36] += hsl[1];
      }
    });
    var hue = 345, bg = "#1f1416";
    if (ok && count) {
      var best = 0;
      for (var k = 1; k < 36; k++) if (bins[k] > bins[best]) best = k;
      hue = best * 10 + 5;
      var a = rgbToHsl(sum[0] / count, sum[1] / count, sum[2] / count);
      bg = css(a[0], Math.min(0.55, Math.max(0.2, a[1])), 0.1);
    }
    return { bg: bg, accent: css(hue, 0.95, 0.58) };
  }
  function mix(a, b, t) {   // hex a -> hex b
    function p(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
    var x = p(a), y = p(b);
    return "rgb(" + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(",") + ")";
  }

  // ---------- helpers ----------
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function ink(ch) {
    cv.font = "100px " + FONT;
    var m = cv.measureText(ch);
    return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent };
  }

  // cut the plate text into one chunk per photo
  function splitText(text, n) {
    var words = text.split(" ");
    if (words.length === n) return words;
    var letters = text.replace(/ /g, "").split(""), out = [], per = Math.ceil(letters.length / n);
    for (var i = 0; i < n; i++) out.push(letters.slice(i * per, (i + 1) * per).join(""));
    return out.filter(Boolean);
  }

  // ---------- state ----------
  var imgs = [], pal = null, letters = [], svg = null, glow = null;
  var throttle = 0.2, target = 0.2, lastInput = -1e9;

  function build() {
    var footH = readout.offsetHeight;
    var W = innerWidth, H = Math.max(200, innerHeight - footH);
    stage.style.height = H + "px";
    stage.innerHTML = "";
    svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H });
    stage.appendChild(svg);
    var defs = el("defs", {}, svg);
    glow = el("g", {}, svg);
    letters = [];

    var words = splitText(PLATE, imgs.length);
    var ratios = imgs.map(function (i) { return i.naturalWidth / i.naturalHeight; });
    var gap = Math.min(W, H) * 0.05;

    // two ways to arrange the words: side by side, or stacked. keep the one that fills the screen better.
    function arrange(row) {
      var sizes = ratios.map(function (r) { return row ? { w: r, h: 1 } : { w: r, h: 1 }; });
      var totalW, totalH;
      if (row) { totalW = ratios.reduce(function (a, b) { return a + b; }, 0); totalH = 1; }
      else { totalW = Math.max.apply(null, ratios); totalH = ratios.length; }
      var k = row ? Math.min((W * 0.94 - gap * (ratios.length - 1)) / totalW, (H * 0.9) / totalH)
                  : Math.min((W * 0.94) / totalW, (H * 0.9 - gap * (ratios.length - 1)) / totalH);
      // k = height of one box in px (row) or height of each box (stack)
      var boxes = ratios.map(function (r) { return { w: r * k, h: k }; });
      var usedW = row ? boxes.reduce(function (a, b) { return a + b.w; }, 0) + gap * (boxes.length - 1) : Math.max.apply(null, boxes.map(function (b) { return b.w; }));
      var usedH = row ? k : boxes.length * k + gap * (boxes.length - 1);
      return { boxes: boxes, row: row, score: usedW * usedH, usedW: usedW, usedH: usedH };
    }
    var a = arrange(true), b = arrange(false), pick = a.score >= b.score ? a : b;

    var x = (W - pick.usedW) / 2, y = (H - pick.usedH) / 2;
    var idx = 0;
    words.forEach(function (word, wi) {
      var box = pick.boxes[wi], bx = pick.row ? x : (W - box.w) / 2, by = pick.row ? (H - box.h) / 2 : y;
      var stack = imgs[wi].naturalWidth < imgs[wi].naturalHeight;
      var n = word.length, g = Math.min(box.w, box.h) * 0.025;

      // the photo is drawn bigger than the word so it can drive past behind the letters
      var nw = imgs[wi].naturalWidth, nh = imgs[wi].naturalHeight;
      var scale = Math.max(box.w / nw, box.h / nh) * 1.35;
      var iw = nw * scale, ih = nh * scale;
      var baseX = bx + (box.w - iw) / 2, baseY = by + (box.h - ih) / 2;

      for (var i = 0; i < n; i++) {
        var cell = stack ? { x: bx, y: by + i * box.h / n, w: box.w, h: box.h / n }
                         : { x: bx + i * box.w / n, y: by, w: box.w / n, h: box.h };
        var m = ink(word[i]);
        var cw = cell.w - 2 * g, ch = cell.h - 2 * g;
        var sx = cw / (m.l + m.r), sy = ch / (m.a + m.d);
        var id = "c" + idx;
        var clip = el("clipPath", { id: id }, defs);
        var tClip = el("text", { "font-size": 100, "font-family": FONT }, clip);
        tClip.textContent = word[i];
        var image = el("image", { href: PHOTOS[wi], width: iw, height: ih, preserveAspectRatio: "none", "clip-path": "url(#" + id + ")" }, svg);
        var tLine = el("text", { "font-size": 100, "font-family": FONT, fill: "none", "stroke-width": 5, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round" }, glow);
        tLine.textContent = word[i];
        letters.push({
          ch: word[i], idx: idx, cell: cell, m: m, sx: sx, sy: sy, g: g,
          cxi: (m.r - m.l) / 2, cyi: (m.d - m.a) / 2,
          image: image, tClip: tClip, tLine: tLine,
          baseX: baseX, baseY: baseY, ampX: Math.abs(iw - box.w) / 2 * 0.9, ampY: Math.abs(ih - box.h) / 2 * 0.9,
          phase: idx * 0.9 + wi * 2
        });
        idx++;
      }
      if (pick.row) x += box.w + gap; else y += box.h + gap;   // next word goes next to / below this one
    });
    draw(performance.now());
  }

  // ---------- one frame ----------
  var V12 = [1, 12, 5, 8, 3, 10, 6, 7, 2, 11, 4, 9];
  function draw(now) {
    var t = now / 1000;
    if (!reduce && now - lastInput > 3000) {                    // idle: tick over, rev now and then
      var burst = Math.pow(Math.max(0, Math.sin(t * 0.4)), 10) * 0.65;
      target = 0.2 + 0.08 * Math.sin(t * 1.3) + burst;
    }
    throttle += (target - throttle) * 0.06;
    var rev = reduce ? 0 : throttle;
    var speed = 0.4 + rev * 3.2;                                // how fast the road goes by
    var freq = 5 + rev * 32;                                    // engine vibration
    var n = letters.length;

    letters.forEach(function (L) {
      var drive = t * speed;
      L.image.setAttribute("x", L.baseX + Math.sin(drive + L.phase) * L.ampX);
      L.image.setAttribute("y", L.baseY + Math.cos(drive * 0.7 + L.phase) * L.ampY);

      var shake = rev * rev * Math.min(innerWidth, innerHeight) * 0.012;
      var dx = Math.sin(t * freq + L.idx * 1.7) * shake + (Math.random() - 0.5) * shake * 0.6;
      var dy = Math.cos(t * freq * 1.3 + L.idx) * shake;
      var pulse = 1 + 0.045 * rev * Math.sin(t * freq * 0.6 + L.phase);
      var cx = L.cell.x + L.cell.w / 2 + dx, cy = L.cell.y + L.cell.h / 2 + dy;
      var tf = "translate(" + cx + "," + cy + ") scale(" + L.sx * (2 - pulse) + "," + L.sy * pulse + ") translate(" + (-L.cxi) + "," + (-L.cyi) + ")";
      L.tClip.setAttribute("transform", tf);
      L.tLine.setAttribute("transform", tf);

      // cylinders fire in V12 order: a light runs through the outlines
      var fire = Math.max(0, Math.sin(t * (3 + rev * 24) - (V12[L.idx % 12] - 1) / 12 * Math.PI * 2));
      var hot = Math.min(1, rev * 1.1) * (0.35 + 0.65 * fire);
      L.tLine.setAttribute("stroke", mix(pal.accentHex, REDLINE, hot));
      L.tLine.setAttribute("stroke-opacity", 0.6 + 0.4 * (0.3 + 0.7 * fire));
    });
    glow.style.filter = "drop-shadow(0 0 " + (4 + rev * 22) + "px " + mix(pal.accentHex, REDLINE, Math.min(1, rev * 1.2)) + ")";
  }
  function loop(now) { draw(now); requestAnimationFrame(loop); }   // one single animation loop

  // ---------- go ----------
  function load(src) {
    return new Promise(function (resolve, reject) {
      var i = new Image();
      i.onload = function () { resolve(i); };
      i.onerror = reject;
      i.src = src;
    });
  }

  function aim(e) {
    var h = innerHeight;
    target = Math.max(0.05, Math.min(1, 1 - e.clientY / h));
    lastInput = performance.now();
  }
  addEventListener("pointermove", aim);
  addEventListener("pointerdown", aim);

  Promise.all(PHOTOS.map(load)).then(function (loaded) {
    imgs = loaded;
    var p = palette(imgs);
    // the page + links take the photo colours; keep a hex copy for mixing
    var c = document.createElement("canvas").getContext("2d");
    c.fillStyle = p.accent;
    p.accentHex = c.fillStyle;
    pal = p;
    document.documentElement.style.setProperty("--page-bg", p.bg);
    document.documentElement.style.setProperty("--accent", p.accent);

    build();
    requestAnimationFrame(loop);
    addEventListener("resize", function () { build(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); });
  });
})();
