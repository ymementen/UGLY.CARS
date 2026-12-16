// Edition 02: the number plate of the Brabus, filled with its own photos, and it runs.
//
// LAYOUT comes from the photos:
//   - 2 photos = the plate text is cut into 2 words
//   - a PORTRAIT photo stacks its letters, a LANDSCAPE photo lays them in a row
//   - each word is stretched until its box has the exact ratio of its photo
//   - the outlines use the colours of the site: neon green, and pink at full throttle
// MOVEMENT:
//   - the photos drive past behind the letters (every letter is a window)
//   - the gas pedal (bottom right, or the space bar) is the throttle: hold it to rev. Letters shake, light up, and fire in V12 order
//   - a synthesized V12 follows the revs. leave the pedal alone and the engine idles
(function () {
  var PHOTOS = ["../../assets/cars/merc-1.jpg", "../../assets/cars/merc-2.jpg"];
  var PLATE = "FACK OFF";
  var REDLINE;   // at full throttle the green outline turns pink
  var NS = "http://www.w3.org/2000/svg";
  var FONT = "Anton, 'Arial Narrow', Impact, sans-serif";

  var stage = document.getElementById("stage");
  var readout = document.getElementById("readout");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cv = document.createElement("canvas").getContext("2d");

  // ---------- colours: the same as the rest of the site ----------
  var GREEN = "#00ff1a", PINK = "#ff2bd6";
  REDLINE = PINK;   // at full throttle the green outline turns pink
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

  var isTall = false;
  function phoneMode() { return isTall; }

  // ---------- state ----------
  var imgs = [], pal = null, letters = [], svg = null, glow = null;
  var driveAcc = 0, lastNow = 0;
  var throttle = 0.2, target = 0.2, pedal = 0, pedalDown = false, pedalEl = document.getElementById("pedal");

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
    // tall phone screen: every word becomes one wide row of letters, rows stacked, so the letters fill the screen
    var tall = H > W * 1.15; isTall = tall;
    if (tall) {
      var bw = W * 0.985, bh = (H * 0.975 - gap * (ratios.length - 1)) / ratios.length;
      pick = { row: false, boxes: ratios.map(function () { return { w: bw, h: bh }; }), usedW: bw, usedH: bh * ratios.length + gap * (ratios.length - 1) };
    }

    var x = (W - pick.usedW) / 2, y = (H - pick.usedH) / 2;
    var idx = 0;
    words.forEach(function (word, wi) {
      var box = pick.boxes[wi], bx = pick.row ? x : (W - box.w) / 2, by = pick.row ? (H - box.h) / 2 : y;
      var stack = !tall && imgs[wi].naturalWidth < imgs[wi].naturalHeight;
      var n = word.length, g = Math.min(box.w, box.h) * (tall ? 0.006 : 0.025);
      // the photo is drawn bigger than the word so it can drive past behind the letters
      var nw = imgs[wi].naturalWidth, nh = imgs[wi].naturalHeight;
      var scale = Math.max(box.w / nw, box.h / nh) * (tall ? 1.2 : 1.35);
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
          phase: tall ? wi * 2 + idx * 0.3 : idx * 0.9 + wi * 2, phone: tall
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
    var dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016; lastNow = now;
    // you are the throttle: hold the pedal and it goes down slowly like a real one, let go and it comes back up
    if (pedalDown) pedal = Math.min(1, pedal + dt * 1.8); else pedal = Math.max(0, pedal - dt * 3);
    target = reduce ? 0.09 : 0.09 + 0.012 * Math.sin(t * 1.3) + pedal * 0.91;
    throttle += (target - throttle) * (target > throttle ? 0.2 : 0.12);
    updateAudio(throttle, pedal);
    if (pedalEl) {
      pedalEl.style.transform = "perspective(420px) rotateX(" + (pedal * 30).toFixed(1) + "deg)";
      pedalEl.style.borderColor = mix(GREEN, PINK, pedal);
      pedalEl.style.boxShadow = "0 0 " + (pedal * 28).toFixed(0) + "px " + mix(GREEN, PINK, pedal);
    }
    var rev = reduce ? 0 : throttle;
    var speed = 0.1 + rev * 3.4;
    driveAcc += dt * speed;                                     // the road only moves as fast as you rev, no jumps                                // how fast the road goes by
    var freq = 5 + rev * 32;                                    // engine vibration
    var n = letters.length;

    letters.forEach(function (L) {
      var drive = driveAcc;
      var amp = 0.15 + 0.85 * Math.min(1, rev * 1.6);              // the photos hardly move at idle
      L.image.setAttribute("x", L.baseX + Math.sin(drive + L.phase) * L.ampX * amp);
      L.image.setAttribute("y", L.baseY + Math.cos(drive * 0.7 + L.phase) * L.ampY * amp);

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

  // ---------- sound: a V12 made of oscillators, driven by the same throttle as the letters ----------
  var audio = null, soundOn = true, lastPedal = 0, sndEl = document.getElementById("snd");
  function startAudio() {
    if (audio) { if (audio.ctx.state === "suspended") audio.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var ctx = new AC(), A = { ctx: ctx };
    A.master = ctx.createGain(); A.master.gain.value = soundOn ? 0.9 : 0;
    var comp = ctx.createDynamicsCompressor(); A.master.connect(comp); comp.connect(ctx.destination);
    function osc(type) { var o = ctx.createOscillator(); o.type = type; o.start(); return o; }
    A.o1 = osc("sawtooth"); A.o2 = osc("square"); A.o3 = osc("sawtooth");
    var mixer = ctx.createGain(); mixer.gain.value = 0.35;
    var g2 = ctx.createGain(); g2.gain.value = 0.6;
    A.o1.connect(mixer); A.o2.connect(g2); g2.connect(mixer); A.o3.connect(mixer);
    var shaper = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (var i = 0; i < 1024; i++) { var x = i / 512 - 1; curve[i] = Math.tanh(x * 6); }
    shaper.curve = curve;
    A.lp = ctx.createBiquadFilter(); A.lp.type = "lowpass"; A.lp.Q.value = 3;
    A.eng = ctx.createGain(); A.eng.gain.value = 0.2;
    mixer.connect(shaper); shaper.connect(A.lp); A.lp.connect(A.eng); A.eng.connect(A.master);
    // the idle is lumpy: a slow tremolo that smooths out when you rev
    A.lfo = osc("sine"); A.lfoDepth = ctx.createGain(); A.lfo.connect(A.lfoDepth); A.lfoDepth.connect(A.eng.gain);
    // turbo whistle
    A.turbo = osc("sine"); A.turboGain = ctx.createGain(); A.turboGain.gain.value = 0; A.turbo.connect(A.turboGain); A.turboGain.connect(A.master);
    // noise for the blow-off valve
    var len = ctx.sampleRate, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
    A.noise = buf;
    audio = A;
    if (ctx.state === "suspended") ctx.resume();
  }
  function blowoff() {
    if (!audio || !soundOn) return;
    var c = audio.ctx, n = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), now = c.currentTime;
    n.buffer = audio.noise; bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 0.9;
    g.gain.setValueAtTime(0.45, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    n.connect(bp); bp.connect(g); g.connect(audio.master); n.start(now); n.stop(now + 0.5);
  }
  function updateAudio(rev, p) {
    if (p < lastPedal - 0.02 && lastPedal > 0.7 && p < 0.7) blowoff();   // lift off after a hard rev: pssh
    lastPedal = p;
    if (!audio) return;
    var c = audio.ctx, now = c.currentTime, f = 34 + rev * 125;
    audio.o1.frequency.setTargetAtTime(f, now, 0.05);
    audio.o2.frequency.setTargetAtTime(f * 0.5, now, 0.05);
    audio.o3.frequency.setTargetAtTime(f * 1.007, now, 0.05);
    audio.lp.frequency.setTargetAtTime(260 + rev * rev * 3200 + rev * 500, now, 0.05);
    audio.eng.gain.setTargetAtTime(0.16 + rev * 0.4, now, 0.06);
    audio.lfo.frequency.setTargetAtTime(7 + rev * 14, now, 0.1);
    audio.lfoDepth.gain.setTargetAtTime(0.07 * (1 - rev), now, 0.1);
    audio.turbo.frequency.setTargetAtTime(1300 + rev * 3600, now, 0.08);
    audio.turboGain.gain.setTargetAtTime(Math.max(0, rev - 0.45) * 0.07, now, 0.08);
  }
  function setSound(on) {
    soundOn = on;
    if (sndEl) sndEl.textContent = on ? "Sound on" : "Sound off";
    if (on) startAudio();
    if (audio) audio.master.gain.setTargetAtTime(on ? 0.9 : 0, audio.ctx.currentTime, 0.05);
  }
  if (sndEl) sndEl.addEventListener("click", function () { setSound(!soundOn); });

  // ---------- the pedal: hold it (finger, mouse, or the space bar / arrow up) ----------
  function press() { pedalDown = true; startAudio(); }
  function release() { pedalDown = false; }
  if (pedalEl) {
    pedalEl.addEventListener("pointerdown", function (e) { e.preventDefault(); try { pedalEl.setPointerCapture(e.pointerId); } catch (x) {} press(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { pedalEl.addEventListener(n, release); });
    pedalEl.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  addEventListener("keydown", function (e) { if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); if (!e.repeat) press(); } });
  addEventListener("keyup", function (e) { if (e.code === "Space" || e.code === "ArrowUp") release(); });
  addEventListener("blur", release);
  document.addEventListener("visibilitychange", function () {
    if (!audio) return;
    if (document.hidden) { release(); audio.ctx.suspend(); } else if (soundOn) audio.ctx.resume();
  });

  Promise.all(PHOTOS.map(load)).then(function (loaded) {
    imgs = loaded;
    pal = { accentHex: GREEN };

    build();
    requestAnimationFrame(loop);
    addEventListener("resize", function () { build(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); });
  });
})();
