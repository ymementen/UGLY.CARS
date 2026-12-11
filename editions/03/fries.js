/* Edition 03: Tesla Model 3 wrapped in fries. One car, two readings. */
(function () {
  var body = document.body;
  var mq = window.matchMedia("(max-width: 760px)");
  var img = new Image();
  var stop = null, lastW = 0;
  var hint = document.getElementById("hint");
  var tiltBtn = document.getElementById("tiltbtn");
  var againBtn = document.getElementById("again");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  img.onload = function () {
    boot();
    window.addEventListener("resize", function () {
      if (window.innerWidth !== lastW) boot();
    });
  };
  img.src = "../../assets/cars/tesla.jpg";

  function boot() {
    if (stop) stop();
    lastW = window.innerWidth;
    var phone = mq.matches;
    body.className = "friespage " + (phone ? "mode-ph" : "mode-lap");
    hint.classList.remove("gone");
    stop = phone ? phoneMode() : laptopMode();
  }

  function size(cv, dpr) {
    var w = window.innerWidth, h = window.innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c: c, w: w, h: h };
  }

  // draw the photo like object-fit: cover, vertical focus fy (0..1 of the photo height)
  function cover(c, x, y, w, h, fy) {
    var s = Math.max(w / img.width, h / img.height);
    var dw = img.width * s, dh = img.height * s;
    var dx = x + (w - dw) / 2;
    var dy = Math.min(0, Math.max(h - dh, h / 2 - fy * dh)) + y;
    c.drawImage(img, dx, dy, dw, dh);
  }

  // black to neon green, so the car without its fries looks like the rest of the site
  function duotone(c, dpr, w, h) {
    var d = c.getImageData(0, 0, w * dpr, h * dpr), a = d.data;
    for (var i = 0; i < a.length; i += 4) {
      var l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255;
      l = Math.min(1, Math.max(0, (l - 0.15) * 1.5));
      a[i] = 0; a[i + 1] = Math.round(255 * l); a[i + 2] = Math.round(26 * l);
    }
    c.putImageData(d, 0, 0);
  }

  /* ---------------- laptop: eat the fries ---------------- */
  function laptopMode() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var U = size(document.getElementById("under"), dpr);
    var O = size(document.getElementById("over"), dpr);
    var FY = 0.405;
    U.c.fillStyle = "#000"; U.c.fillRect(0, 0, U.w, U.h);
    cover(U.c, 0, 0, U.w, U.h, FY);
    try { duotone(U.c, dpr, U.w, U.h); } catch (e) {}
    var M = document.createElement("canvas"); M.width = O.w; M.height = O.h;
    var mc = M.getContext("2d");
    hint.textContent = "Eat the fries";

    var R = Math.min(O.w, O.h) * 0.09;
    var cv = document.getElementById("over");
    var last = null, lastInput = performance.now(), touched = false, raf = 0, alive = true;

    function bite(x, y) {
      mc.strokeStyle = "#fff"; mc.lineCap = "round"; mc.lineWidth = R * 2;
      mc.beginPath();
      mc.moveTo(last ? last.x : x, last ? last.y : y);
      mc.lineTo(x + 0.01, y);
      mc.stroke();
      last = { x: x, y: y };
    }
    function pos(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
    function move(e) {
      var p = pos(e); bite(p.x, p.y);
      lastInput = performance.now();
      if (!touched) { touched = true; hint.classList.add("gone"); }
    }
    function leave() { last = null; }
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerdown", move);
    cv.addEventListener("pointerleave", leave);

    function frame(now) {
      if (!alive) return;
      // the fryer keeps frying: the wrap slowly grows back
      mc.globalCompositeOperation = "destination-out";
      mc.fillStyle = "rgba(0,0,0,0.018)"; mc.fillRect(0, 0, O.w, O.h);
      mc.globalCompositeOperation = "source-over";
      O.c.clearRect(0, 0, O.w, O.h);
      cover(O.c, 0, 0, O.w, O.h, FY);
      O.c.globalCompositeOperation = "destination-out";
      O.c.drawImage(M, 0, 0, O.w, O.h);
      O.c.globalCompositeOperation = "source-over";
      // nobody around: something eats the fries by itself
      if (!reduce && now - lastInput > 3500) {
        var t = now / 1000;
        bite(O.w * (0.5 + 0.36 * Math.sin(t * 0.8)), O.h * (0.5 + 0.26 * Math.sin(t * 1.3 + 1)));
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return function () {
      alive = false; cancelAnimationFrame(raf);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerdown", move);
      cv.removeEventListener("pointerleave", leave);
    };
  }

  /* ---------------- phone: tilt the cone ---------------- */
  function phoneMode() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cv = document.getElementById("pour");
    var P = size(cv, dpr), c = P.c, W = P.w, H = P.h;
    var u = Math.min(W / 390, H / 844);
    var PH = Math.round(H * 0.52);                       // the photo lives in the top half
    var N = 72;
    hint.textContent = "Tilt it";

    // photo strip: green version underneath, full colour fades in as fries leave the cone
    var tone = document.createElement("canvas"); tone.width = Math.round(W * dpr); tone.height = Math.round(PH * dpr);
    var tc = tone.getContext("2d"); tc.setTransform(dpr, 0, 0, dpr, 0, 0);
    tc.fillStyle = "#000"; tc.fillRect(0, 0, W, PH); cover(tc, 0, 0, W, PH, 0.405);
    var col = document.createElement("canvas"); col.width = tone.width; col.height = tone.height;
    var cc = col.getContext("2d"); cc.setTransform(dpr, 0, 0, dpr, 0, 0);
    cc.fillStyle = "#000"; cc.fillRect(0, 0, W, PH); cover(cc, 0, 0, W, PH, 0.405);
    try { duotone(tc, dpr, W, PH); } catch (e) {}

    // fries are cut out of the real wrap
    var tex = document.createElement("canvas"); tex.width = 160; tex.height = 160;
    tex.getContext("2d").drawImage(img, 600, 570, 160, 160, 0, 0, 160, 160);
    var pat = c.createPattern(tex, "repeat");

    var PX = W / 2, PY = H - 22 * u, CH = 170 * u, CW = 54 * u;
    var fries = [], i;
    function build() {
      fries = [];
      for (i = 0; i < N; i++) {
        var by = -(100 + Math.random() * 55) * u, hw = CW * (-by / CH) * 0.78;
        var bx = (Math.random() - 0.5) * 2 * hw, a = (Math.random() - 0.5) * 0.85, L = (48 + Math.random() * 40) * u;
        fries.push({ bx: bx, by: by, tx: bx + Math.sin(a) * L, ty: by - Math.cos(a) * L,
          th: 22 + (i / N) * 62 + Math.random() * 4, out: false, x: 0, y: 0, vx: 0, vy: 0, ang: 0, vr: 0, len: L, rest: false });
      }
    }
    build();

    var tilt = 0, target = 0, sensor = null, drag = null, poured = 0, raf = 0, alive = true, prev = 0, firstPour = false, doneAt = 0;
    var floor = H - 6 * u, bins = [], BW = 12 * u;

    function onOrient(e) { if (e.gamma !== null && e.gamma !== undefined) sensor = Math.max(-100, Math.min(100, e.gamma * 1.5)); }
    function enableSensor() { window.addEventListener("deviceorientation", onOrient); }
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      tiltBtn.hidden = false;
      tiltBtn.onclick = function () {
        DeviceOrientationEvent.requestPermission().then(function (r) { if (r === "granted") enableSensor(); }).catch(function () {});
        tiltBtn.hidden = true;
      };
    } else { enableSensor(); }

    function pd(e) { drag = e.clientX; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); }
    function pm(e) { if (drag !== null) drag = e.clientX; }
    function pu() { drag = null; }
    cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pm);
    cv.addEventListener("pointerup", pu); cv.addEventListener("pointercancel", pu);
    againBtn.onclick = function () { build(); bins = []; poured = 0; againBtn.hidden = true; doneAt = 0; };

    function release(f, th) {
      var cs = Math.cos(th), sn = Math.sin(th);
      var mx = (f.bx + f.tx) / 2, my = (f.by + f.ty) / 2;
      f.x = PX + mx * cs - my * sn; f.y = PY + mx * sn + my * cs;
      f.ang = Math.atan2(f.ty - f.by, f.tx - f.bx) + th;
      var dir = th > 0 ? 1 : -1;
      f.vx = dir * (20 + Math.random() * 90) * u; f.vy = (Math.random() * 60 - 20) * u; f.vr = (Math.random() - 0.5) * 4;
      f.out = true; poured++;
      if (!firstPour) { firstPour = true; hint.classList.add("gone"); }
    }
    function line(x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

    function frame(now) {
      if (!alive) return;
      var dt = Math.min(0.04, (now - (prev || now)) / 1000); prev = now;
      target = drag !== null ? ((drag - W / 2) / (W / 2)) * 95 : (sensor !== null ? sensor : 0);
      tilt += (target - tilt) * 0.18;
      var th = tilt * Math.PI / 180;

      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
      c.drawImage(tone, 0, 0, W, PH);
      c.globalAlpha = poured / N; c.drawImage(col, 0, 0, W, PH); c.globalAlpha = 1;
      var g = c.createLinearGradient(0, PH - 60 * u, 0, PH); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "#000");
      c.fillStyle = g; c.fillRect(0, PH - 60 * u, W, 60 * u);

      // fallen fries
      c.lineCap = "round"; c.lineWidth = 9 * u; c.strokeStyle = pat;
      for (i = 0; i < N; i++) {
        var f = fries[i]; if (!f.out) continue;
        if (!f.rest) {
          f.vy += 1500 * u * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.ang += f.vr * dt;
          var b = Math.max(0, Math.min(Math.floor(W / BW), Math.floor(f.x / BW))), top = floor - 4 * u - (bins[b] || 0);
          if (f.y > top) {
            f.y = top; f.vy *= -0.25; f.vx *= 0.7; f.vr *= 0.6;
            if (Math.abs(f.vy) < 40 * u) {
              f.rest = true; f.vy = 0; f.ang = (Math.random() - 0.5) * 0.9;
              for (var k = b - 1; k <= b + 1; k++) if (k >= 0) bins[k] = (bins[k] || 0) + 4 * u;
            }
          }
          if (f.x < 0 || f.x > W) { f.vx *= -0.4; f.x = Math.max(0, Math.min(W, f.x)); }
        }
        var dx = Math.cos(f.ang) * f.len / 2, dy = Math.sin(f.ang) * f.len / 2;
        line(f.x - dx, f.y - dy, f.x + dx, f.y + dy);
      }

      // the cone, with the fries still inside
      c.save(); c.translate(PX, PY); c.rotate(th);
      c.lineCap = "round"; c.lineWidth = 9 * u; c.strokeStyle = pat;
      for (i = 0; i < N; i++) {
        var q = fries[i];
        if (!q.out && Math.abs(tilt) > q.th) { release(q, th); continue; }
        if (!q.out) line(q.bx, q.by, q.tx, q.ty);
      }
      c.fillStyle = "#ff2bd6"; c.beginPath(); c.moveTo(0, 0); c.lineTo(-CW, -CH); c.lineTo(CW, -CH); c.closePath(); c.fill();
      c.fillStyle = "#000"; c.font = (22 * u) + "px Anton, Impact, sans-serif"; c.textAlign = "center";
      c.fillText("FRIET", 0, -CH * 0.42);
      c.restore();

      if (poured >= N && !doneAt) doneAt = now;
      if (doneAt && now - doneAt > 1200 && againBtn.hidden) againBtn.hidden = false;
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return function () {
      alive = false; cancelAnimationFrame(raf);
      window.removeEventListener("deviceorientation", onOrient);
      cv.removeEventListener("pointerdown", pd); cv.removeEventListener("pointermove", pm);
      cv.removeEventListener("pointerup", pu); cv.removeEventListener("pointercancel", pu);
      tiltBtn.hidden = true; againBtn.hidden = true;
    };
  }
})();
