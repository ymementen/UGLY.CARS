// Edition 02: the page is a car park. Your photos park themselves.
//   - a PORTRAIT photo gets a bay (parked head-on, facing the road)
//   - a LANDSCAPE photo gets a parallel bay along the kerb
//   - the NUMBER of photos is the number of occupied bays; the rest of the car park stays empty
//   - the COLOUR of the photos paints the car park: asphalt = their average colour,
//     lines and kerb = their loudest colour, line thickness = how colourful they are
// Other photos = another car park.
(function () {
  var IMG_DIR = "../../assets/cars/";
  var keys = Object.keys(window.CARS);
  var asked = new URLSearchParams(location.search).get("car");
  var key = window.CARS[asked] ? asked : "merc";
  var car = window.CARS[key];

  var lot = document.getElementById("lot");
  var top = document.getElementById("top");
  var bottom = document.getElementById("bottom");
  var road = document.getElementById("road");
  var titleEl = document.getElementById("title");
  var lineEl = document.getElementById("line");
  var readout = document.getElementById("readout");

  document.title = car.name + " - Ugly Cars 02";
  lineEl.textContent = car.line;

  // ---------- colour ----------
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

  function analyse(imgs) {
    var sum = [0, 0, 0], count = 0, satSum = 0, bins = new Array(36).fill(0), ok = true;
    imgs.forEach(function (img) {
      var c = document.createElement("canvas");
      c.width = c.height = 24;
      var ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, 24, 24);
      var data;
      try { data = ctx.getImageData(0, 0, 24, 24).data; } catch (e) { ok = false; return; }
      for (var i = 0; i < data.length; i += 4) {
        sum[0] += data[i]; sum[1] += data[i + 1]; sum[2] += data[i + 2]; count++;
        var hsl = rgbToHsl(data[i], data[i + 1], data[i + 2]);
        satSum += hsl[1];
        if (hsl[1] > 0.4 && hsl[2] > 0.25 && hsl[2] < 0.8) bins[Math.floor(hsl[0] / 10) % 36] += hsl[1];
      }
    });
    if (!ok || !count) return { avg: [60, 60, 60], sat: 0.3, hue: 125 };
    var best = 0;
    for (var k = 1; k < 36; k++) if (bins[k] > bins[best]) best = k;
    var total = bins.reduce(function (a, b) { return a + b; }, 0);
    return {
      avg: [sum[0] / count, sum[1] / count, sum[2] / count],
      sat: satSum / count,
      hue: total > 3 ? best * 10 + 5 : 125          // no loud colour in the photos? neon green
    };
  }

  // ---------- state ----------
  var ratios = [], pal = null;

  function palette(a) {
    var hsl = rgbToHsl(a.avg[0], a.avg[1], a.avg[2]);
    var asphalt = hex(hsl[0], Math.min(0.25, Math.max(0.05, hsl[1] * 0.6)), 0.15);
    var paint = hex(a.hue, 0.95, 0.6);
    var root = document.documentElement.style;
    root.setProperty("--page-bg", asphalt);
    root.setProperty("--accent", paint);
    return { asphalt: asphalt, paint: paint, sat: a.sat };
  }

  // ---------- the title, painted on the road ----------
  function fitTitle(maxH) {
    var words = car.name.split(" ");
    var narrow = innerWidth < innerHeight || innerWidth < 700;
    var lines = [car.name];
    if (narrow && words.length > 1) {
      var best = 1, diff = 1e9;
      for (var i = 1; i < words.length; i++) {
        var left = words.slice(0, i).join(" ").length;
        var d = Math.abs(left - (car.name.length - left));
        if (d < diff) { diff = d; best = i; }
      }
      lines = [words.slice(0, best).join(" "), words.slice(best).join(" ")];
    }
    titleEl.innerHTML = "";
    var availW = road.clientWidth - 2 * parseFloat(getComputedStyle(road).paddingLeft);
    lines.forEach(function (t) {
      var s = document.createElement("span");
      s.className = "tline";
      s.textContent = t;
      titleEl.appendChild(s);
      s.style.fontSize = "100px";
      var w = s.getBoundingClientRect().width;
      s.style.fontSize = Math.min(100 * availW / w, maxH / lines.length / 0.95) + "px";
    });
  }

  // ---------- the car park ----------
  // one row of bays. kind: "perp" (portrait) or "par" (landscape)
  function fillRow(zone, kind, list, zoneH, W, lw) {
    zone.innerHTML = "";
    var pad = Math.max(3, Math.round(lw * 0.8));
    var emptyRatio = kind === "perp" ? 0.62 : 1.7;
    var kerb = Math.max(6, Math.round(Math.min(innerWidth, innerHeight) * 0.014));
    zone.style.setProperty("--kerb", kerb + "px");

    var n = list.length;
    var sumR = list.reduce(function (a, l) { return a + l.r; }, 0) || emptyRatio;
    var perBay = 2 * pad + lw;
    var hMax = zoneH - kerb - 2 * pad - lw - Math.round(zoneH * 0.06);
    var hWidth = (W - Math.max(n, 1) * perBay - lw) / sumR;
    var h = Math.max(20, Math.min(hMax, hWidth));

    var row = document.createElement("div");
    row.className = "row " + kind;
    row.style.setProperty("--lw", lw + "px");
    row.style.setProperty("--pad", pad + "px");

    var used = lw, items = list.slice();
    used += list.reduce(function (a, l) { return a + l.r * h + perBay; }, 0);
    var bayW = emptyRatio * h + perBay;
    while (used + bayW <= W && items.length < 8) { items.push({ empty: true, r: emptyRatio }); used += bayW; }

    items.forEach(function (it, i) {
      var bay = document.createElement("div");
      bay.className = "bay " + kind + (it.empty ? " empty" : "");
      var carBox = document.createElement("div");
      carBox.className = "car";
      carBox.style.width = it.r * h + "px";
      carBox.style.height = h + "px";
      if (!it.empty) {
        var img = it.img.cloneNode();
        img.alt = car.name + " photo " + (it.index + 1);
        carBox.appendChild(img);
        carBox.style.animationDelay = it.index * 180 + 150 + "ms";
      }
      var tag = document.createElement("span");
      tag.className = "no";
      tag.textContent = "P" + (i + 1);
      bay.appendChild(carBox);
      bay.appendChild(tag);
      row.appendChild(bay);
    });
    zone.appendChild(row);
    return { bays: items.length, h: h };
  }

  function build(imgs) {
    var H = lot.clientHeight, W = lot.clientWidth;
    var lw = Math.max(3, Math.round(Math.min(innerWidth, innerHeight) * (0.006 + 0.012 * pal.sat)));
    var perp = [], par = [];
    imgs.forEach(function (img, i) {
      var item = { img: img, r: ratios[i], index: i };
      (ratios[i] < 1 ? perp : par).push(item);
    });

    var roadH = Math.round(H * 0.2), topH, botH;
    if (perp.length && par.length) { topH = H * 0.44; botH = H - roadH - topH; }
    else if (perp.length)          { topH = H * 0.56; botH = H - roadH - topH; }
    else                           { botH = H * 0.46; topH = H - roadH - botH; }
    top.style.height = Math.round(topH) + "px";
    road.style.height = roadH + "px";
    bottom.style.height = Math.round(botH) + "px";

    fitTitle(roadH * 0.62);
    var a = fillRow(top, "perp", perp, topH, W, lw);
    var b = fillRow(bottom, "par", par, botH, W, lw);

    var occupied = perp.length + par.length;
    var parts = [];
    if (perp.length) parts.push(perp.length + (perp.length === 1 ? " portrait photo = 1 bay" : " portrait photos = " + perp.length + " bays"));
    if (par.length) parts.push(par.length + (par.length === 1 ? " landscape photo = 1 parallel bay" : " landscape photos = " + par.length + " parallel bays"));
    var empty = a.bays + b.bays - occupied;
    return parts.join(", ") + ", " + empty + (empty === 1 ? " bay" : " bays") + " left empty";
  }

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
    pal = palette(analyse(imgs));

    function render() {
      var info = build(imgs);
      var others = keys.filter(function (k) { return k !== key; }).map(function (k) {
        return '<a href="?car=' + k + '">' + window.CARS[k].short + "</a>";
      }).join(" / ");
      readout.innerHTML =
        "<span>Rule: your photos park themselves. " + info +
        ". Asphalt " + pal.asphalt + ", paint " + pal.paint + ".</span>" +
        "<span>Other photos, other car park: " + others + "</span>";
    }
    render();
    // after the cars have driven in, a resize must not replay the animation
    setTimeout(function () { document.body.classList.add("settled"); }, 2500);
    addEventListener("resize", render);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  });
})();
