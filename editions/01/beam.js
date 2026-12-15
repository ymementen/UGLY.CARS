// Edition 01: the page is a dark road, the pointer is a car.
// Two headlights follow your mouse or finger. Leave it alone and the car drives itself.
// Drive faster and the lights stretch (high beams). The right lamp is dodgy and flickers.
(function () {
  var dark = document.querySelector(".dark");
  var glow = document.querySelector(".glow");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var cx = innerWidth / 2, cy = innerHeight / 2;   // where the car is now
  var tx = cx, ty = cy;                            // where the car wants to go
  var lastInput = -1e9;                            // time of last pointer input
  var boost = 0;                                   // 0 = parked, 1 = flat out
  var flickerUntil = 0;                            // right lamp misbehaves until this time

  function aim(e) { tx = e.clientX; ty = e.clientY; lastInput = performance.now(); }
  addEventListener("pointermove", aim);
  addEventListener("pointerdown", aim);

  function set(name, value) {
    dark.style.setProperty(name, value);
    glow.style.setProperty(name, value);
  }

  function frame(now) {
    if (!reduce && now - lastInput > 3000) {       // idle: drive around on autopilot
      var t = now / 1000;
      tx = innerWidth  * (0.5 + 0.36 * Math.sin(t * 0.45));
      ty = innerHeight * (0.5 + 0.30 * Math.sin(t * 0.31 + 1.3));
    }
    var px = cx, py = cy;
    cx += (tx - cx) * 0.07;                         // a bit of inertia, like a heavy car
    cy += (ty - cy) * 0.07;

    // speed -> high beams (smoothed so the lights swell and shrink gently)
    var vmin = Math.min(innerWidth, innerHeight) * (innerHeight / innerWidth > 1.3 ? 0.6 : 1);
    var speed = Math.hypot(cx - px, cy - py);
    boost += (Math.min(speed / (vmin * 0.03), 1) - boost) * 0.1;

    // the right lamp now and then stutters
    if (!reduce && now > flickerUntil && Math.random() < 0.004) flickerUntil = now + 250 + Math.random() * 500;
    var flick = now < flickerUntil ? (Math.random() < 0.5 ? 0.12 : 0.9) : 1;

    var gap = vmin * (0.20 + 0.05 * boost);         // lamps drift apart at speed
    set("--ax", cx - gap + "px"); set("--ay", cy + "px");
    set("--bx", cx + gap + "px"); set("--by", cy + "px");
    set("--ra", vmin * (0.42 + 0.16 * boost) + "px");
    set("--rb", vmin * (0.31 + 0.12 * boost) * flick + "px");

    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (reduce) { addEventListener("pointermove", function () { requestAnimationFrame(frame); }); }
})();
