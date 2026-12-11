/* Edition 03: the Tesla touchscreen (laptop) and the Tesla app (phone). */
(function () {
  var $ = function (id) { return document.getElementById(id); };

  /* ----- scale the 1264x800 touchscreen to whatever size the photo screen has ----- */
  var glass = $("glass"), ui = $("ui");
  function fit() { ui.style.transform = "scale(" + (glass.clientWidth / 1264) + ")"; }
  fit(); window.addEventListener("resize", fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(glass);

  /* ----- toasts: in-car toast on the laptop, app banner on the phone ----- */
  var tt = 0, pt = 0;
  function toast(msg) {
    var t = $("ttoast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 2600);
    var p = $("toast"); p.textContent = msg; p.classList.add("on");
    clearTimeout(pt); pt = setTimeout(function () { p.classList.remove("on"); }, 2600);
  }

  /* ----- sounds (WebAudio, no files) ----- */
  var ac;
  function ctx() { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; }
  function tone(type, f1, f2, dur, vol) {
    var a = ctx(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, a.currentTime);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  }
  function honk() { tone("square", 420, 0, 0.5, 0.1); tone("square", 520, 0, 0.5, 0.08); }
  function fart() { tone("sawtooth", 130, 38, 0.9, 0.22); tone("square", 90, 30, 0.9, 0.1); }
  function tick() { tone("sine", 900, 600, 0.05, 0.05); }

  /* ----- shared state ----- */
  var temp = 21, vol = 6, locked = true, climateOn = false, frunkOpen = false, trunkOpen = false;

  function setTemp(d) {
    temp = Math.max(15, Math.min(28, temp + d * 0.5));
    var s = temp.toFixed(1);
    $("temp").textContent = s; $("atemp").textContent = s;
  }
  document.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { tick(); setTemp(+b.dataset.t); }; });
  document.querySelectorAll("[data-v]").forEach(function (b) {
    b.onclick = function () { tick(); vol = Math.max(0, Math.min(11, vol + +b.dataset.v)); toast("Volume " + vol); };
  });
  function setFrunk(v) {
    frunkOpen = v;
    $("frunkT").textContent = v ? "OPEN" : "CLOSED";
    $("frunkA").classList.toggle("on", v);
  }
  function setTrunk(v) {
    trunkOpen = v;
    $("trunkT").textContent = v ? "OPEN" : "CLOSED";
    $("trunkA").classList.toggle("on", v);
  }
  function setLock(v) {
    locked = v;
    $("lockL").querySelector("use").setAttribute("href", v ? "#i-lock" : "#i-unlock");
    $("lock").querySelector("use").setAttribute("href", v ? "#i-lock" : "#i-unlock");
    $("lock").classList.toggle("on", !v);
    $("astxt").textContent = v ? "Locked" : "Unlocked";
    $("astate").querySelector("use").setAttribute("href", v ? "#i-lock" : "#i-unlock");
  }
  function frunkMsg() { toast(frunkOpen ? "Frunk open. Contents: 2 kg fries" : "Frunk closed"); }
  function trunkMsg() { toast(trunkOpen ? "Trunk open. Contents: mayo and samurai" : "Trunk closed"); }

  /* ----- laptop: the touchscreen ----- */
  var speed = 0, gear = "P", my = 0, navOn = false;
  var speedBox = $("speedbox"), speedEl = $("speed"), map = $("map");
  document.querySelectorAll("#gears button").forEach(function (b) {
    b.onclick = function () {
      tick();
      document.querySelectorAll("#gears button").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on"); gear = b.dataset.g;
      if (gear === "D") toast("Speed limited to 7 km/h. The fryer is open");
      if (gear === "R") toast("Reversing. Check for sauce");
    };
  });
  (function loop() {
    var target = gear === "D" ? 7 : gear === "R" ? -3 : 0;
    speed += (target - speed) * 0.03;
    if (Math.abs(speed) < 0.05) speed = 0;
    speedEl.textContent = Math.round(Math.abs(speed));
    speedBox.classList.toggle("on", gear === "D" || gear === "R");
    my += speed * 1.6; map.style.setProperty("--my", my + "px");
    requestAnimationFrame(loop);
  })();

  $("frunkL").onclick = function () { tick(); setFrunk(!frunkOpen); frunkMsg(); };
  $("trunkL").onclick = function () { tick(); setTrunk(!trunkOpen); trunkMsg(); };
  $("lockL").onclick = function () { tick(); setLock(!locked); toast(locked ? "Doors locked" : "Doors unlocked. Anyone can take a fry"); };
  $("navbox").onclick = function () {
    tick(); navOn = !navOn;
    $("navtxt").textContent = navOn ? "Frietkot · 0.3 km · 1 min" : "Navigate";
    toast(navOn ? "Route set. Put the car in D" : "Navigation cancelled");
  };
  var playing = true, prog = 0.06, songs = ["Samurai Saus", "Mayo Mayo", "Fryer on the Roof", "Large Fries, Small Heart"], si = 0;
  $("pp").onclick = function () {
    playing = !playing;
    $("pp").querySelector("use").setAttribute("href", playing ? "#i-pause" : "#i-play");
  };
  document.querySelectorAll("[data-p]").forEach(function (b) {
    b.onclick = function () { tick(); si = (si + (b.dataset.p === "next" ? 1 : songs.length - 1)) % songs.length; $("song").textContent = songs[si]; prog = 0; };
  });
  setInterval(function () {
    if (!playing) return;
    prog = Math.min(1, prog + 0.004);
    $("prog").style.width = (prog * 100) + "%";
    var left = Math.round((1 - prog) * 223), m = Math.floor(left / 60), s = ("0" + (left % 60)).slice(-2);
    $("left").textContent = "-" + m + ":" + s;
    if (prog >= 1) { si = (si + 1) % songs.length; $("song").textContent = songs[si]; prog = 0; }
  }, 1000);
  document.querySelectorAll("[data-z]").forEach(function (b) { b.onclick = function () { tick(); toast("Zoomed. The map is mostly fryers anyway"); }; });

  var cam = $("camview"), apps = $("apps");
  function openCam(v) { cam.hidden = !v; }
  $("camx").onclick = function () { openCam(false); };
  $("b-cam").onclick = function () { tick(); openCam(cam.hidden); };
  $("b-app").onclick = function () { tick(); apps.hidden = !apps.hidden; };
  $("b-car").onclick = function () { tick(); toast("Controls: frunk, trunk and lock are on the left"); };
  $("b-mus").onclick = function () { tick(); openCam(false); };
  $("b-wip").onclick = function () { tick(); toast("Wipers on. Light drizzle, heavy mayo"); };
  ["b-sh", "b-fan", "b-seat", "b-rd", "b-fd"].forEach(function (id) {
    $(id).onclick = function () { tick(); this.classList.toggle("on"); };
  });
  apps.querySelectorAll("button").forEach(function (b) {
    b.onclick = function () {
      apps.hidden = true;
      var a = b.dataset.a;
      if (a === "toy") { fart(); toast("Emissions Testing Mode"); }
      else if (a === "cam") { tick(); openCam(true); }
      else if (a === "nav") { tick(); $("navbox").click(); }
      else if (a === "man") { tick(); toast("Owner's Manual: page 1 says fries"); }
      else if (a === "web") { tick(); toast("Browser unavailable while driving a fryer"); }
      else { tick(); toast("Calendar: Friday, fries"); }
    };
  });
  document.addEventListener("click", function (e) {
    if (!apps.hidden && !apps.contains(e.target) && e.target.closest("#b-app") === null) apps.hidden = true;
  });

  /* ----- phone: the app ----- */
  $("lock").onclick = function () { tick(); setLock(!locked); toast(locked ? "Doors locked" : "Doors unlocked. Anyone can take a fry"); };
  $("frunkA").onclick = function () { tick(); setFrunk(!frunkOpen); frunkMsg(); };
  $("trunkA").onclick = function () { tick(); setTrunk(!trunkOpen); trunkMsg(); };
  $("vent").onclick = function () { tick(); this.classList.toggle("on"); toast(this.classList.contains("on") ? "Windows vented. Smell of fries: confirmed" : "Windows closed"); };
  $("flash").onclick = function () { tick(); toast("Lights flashed. Nobody noticed, the car is already loud"); };
  $("honk").onclick = function () { honk(); toast("Horn honked"); };
  $("ctog").onclick = function () {
    tick(); climateOn = !climateOn; this.classList.toggle("on", climateOn);
    this.textContent = climateOn ? "Turn off" : "Turn on";
    $("cstate").textContent = climateOn ? "On" : "Off";
    $("cnote").textContent = climateOn ? "Cabin 2° · Fryer heating to 180°C" : "Cabin 2° · Fryer cold";
    toast(climateOn ? "Climate on. Preheating the fryer" : "Climate off");
  };
  $("sentry").onchange = function () {
    $("snote").textContent = this.checked ? "Watching for hungry people." : "Off. Anyone can take a fry.";
    toast(this.checked ? "Sentry Mode on" : "Sentry Mode off");
  };
  document.querySelectorAll(".tabs span").forEach(function (s) {
    s.onclick = function () { tick(); toast(s.textContent + " is the same page, only longer"); };
  });
})();
