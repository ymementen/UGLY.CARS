/* Edition 03: the Tesla touchscreen (laptop) and the Tesla app (phone). */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var toastEl = $("toast"), tt = 0;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove("on"); }, 2400);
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
  function honk() { tone("square", 420, 0, 0.5, 0.12); tone("square", 520, 0, 0.5, 0.1); }
  function fart() { tone("sawtooth", 130, 38, 0.9, 0.25); tone("square", 90, 30, 0.9, 0.12); }
  function click() { tone("sine", 900, 600, 0.06, 0.08); }

  /* ----- shared state ----- */
  var temp = 21, vol = 6, locked = true, climateOn = false;

  /* ----- laptop ----- */
  var speed = 0, gear = "P", raf = 0, my = 0;
  var speedEl = $("speed"), map = $("map");
  var clock = $("clock");
  function tick() { var d = new Date(); clock.textContent = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  tick(); setInterval(tick, 20000);

  document.querySelectorAll("#gears button").forEach(function (b) {
    b.onclick = function () {
      click();
      document.querySelectorAll("#gears button").forEach(function (x) { x.classList.remove("on"); });
      b.classList.add("on"); gear = b.dataset.g;
      if (gear === "D") toast("Drive. Speed limited to 7 km/h: the fryer is open");
      if (gear === "R") toast("Reversing. Please check for sauce");
    };
  });
  function loop() {
    var target = gear === "D" ? 7 : gear === "R" ? -3 : 0;
    speed += (target - speed) * 0.03;
    if (Math.abs(speed) < 0.05) speed = 0;
    speedEl.textContent = Math.round(Math.abs(speed));
    my += speed * 1.4; map.style.setProperty("--my", my + "px");
    raf = requestAnimationFrame(loop);
  }
  loop();

  var ap = $("ap");
  ap.onclick = function () { click(); toast("Autopilot unavailable. Car is currently in the fryer"); };
  var frunkOpen = false;
  function setFrunk(v) {
    frunkOpen = v;
    $("frunk").style.opacity = v ? 1 : 0;
    $("frunkL").classList.toggle("on", v);
    var a = $("frunkA"); a.classList.toggle("hot", v); a.querySelector("span").textContent = v ? "Open" : "Closed";
  }
  $("frunkL").onclick = function () { click(); setFrunk(!frunkOpen); toast(frunkOpen ? "Frunk open. Contents: 2 kg fries" : "Frunk closed"); };
  $("hornL").onclick = function () { honk(); toast("Honk"); };
  $("toy").onclick = function () { fart(); toast("Emissions testing mode"); };
  document.querySelectorAll("[data-app]").forEach(function (b) {
    b.onclick = function () {
      click();
      var m = { Camera: "Camera: front view only. Rear camera is covered in mayo", Music: "Music: only sizzling is available", Climate: "Climate: 180°C, as requested", Manual: "Manual: page 1 says fries" };
      toast(m[b.dataset.app]);
    };
  });
  function setTemp(d) {
    temp = Math.max(15, Math.min(28, temp + d * 0.5));
    var s = temp.toFixed(1) + "°";
    $("temp").textContent = s; $("atemp").textContent = s;
  }
  document.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { click(); setTemp(+b.dataset.t); }; });
  document.querySelectorAll("[data-v]").forEach(function (b) {
    b.onclick = function () { click(); vol = Math.max(0, Math.min(11, vol + +b.dataset.v)); $("vol").textContent = vol; };
  });

  /* ----- phone ----- */
  var state = $("state");
  function refreshState() { state.textContent = "Parked · " + (locked ? "Locked" : "Unlocked") + (climateOn ? " · Heating" : ""); }
  $("lock").onclick = function () {
    click(); locked = !locked; this.classList.toggle("on", locked);
    this.querySelector("b").textContent = locked ? "Lock" : "Unlock";
    this.querySelector("span").textContent = locked ? "Locked" : "Unlocked";
    refreshState(); toast(locked ? "Doors locked" : "Doors unlocked. Anyone can take a fry");
  };
  $("clim").onclick = function () {
    click(); climateOn = !climateOn; this.classList.toggle("hot", climateOn);
    this.querySelector("span").textContent = climateOn ? "On · " + temp.toFixed(1) + "°" : "Off";
    $("cnote").textContent = climateOn ? "Cabin 2° · Fryer heating to 180°C" : "Cabin 2° · Fryer cold";
    refreshState(); toast(climateOn ? "Climate on. Preheating the fryer" : "Climate off");
  };
  $("frunkA").onclick = function () { click(); setFrunk(!frunkOpen); toast(frunkOpen ? "Frunk open. Contents: 2 kg fries" : "Frunk closed"); };
  var trunkOpen = false;
  $("trunk").onclick = function () {
    click(); trunkOpen = !trunkOpen; this.classList.toggle("hot", trunkOpen);
    this.querySelector("span").textContent = trunkOpen ? "Open" : "Closed";
    toast(trunkOpen ? "Trunk open. Contents: mayo, samurai" : "Trunk closed");
  };
  $("flash").onclick = function () { click(); toast("Lights flashed. Nobody noticed, the car is already loud"); };
  $("honk").onclick = function () { honk(); toast("Honk"); };
  $("vent").onclick = function () { click(); toast("Windows vented. Smell of fries: confirmed"); };
  $("summon").onclick = function () { click(); toast("Summon unavailable. The car is stuck in a fryer"); };
})();
