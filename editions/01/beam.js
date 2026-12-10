// Edition 01: the page is a dark road, the pointer is a car.
// Two headlights follow your mouse or finger. Leave it alone and the car drives itself.
(function () {
  var dark = document.querySelector(".dark");
  var glow = document.querySelector(".glow");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var cx = innerWidth / 2, cy = innerHeight / 2;   // where the car is now
  var tx = cx, ty = cy;                            // where the car wants to go
  var lastInput = -1e9;                            // time of last pointer input

  function aim(e) { tx = e.clientX; ty = e.clientY; lastInput = performance.now(); }
  addEventListener("pointermove", aim);
  addEventListener("pointerdown", aim);

  function frame(now) {
    if (!reduce && now - lastInput > 3000) {       // idle: drive around on autopilot
      var t = now / 1000;
      tx = innerWidth  * (0.5 + 0.36 * Math.sin(t * 0.45));
      ty = innerHeight * (0.5 + 0.30 * Math.sin(t * 0.31 + 1.3));
    }
    cx += (tx - cx) * 0.07;                         // a bit of inertia, like a heavy car
    cy += (ty - cy) * 0.07;

    var gap = Math.min(innerWidth, innerHeight) * 0.16;   // distance between the lamps
    var vars = {
      "--ax": cx - gap + "px", "--ay": cy + "px",
      "--bx": cx + gap + "px", "--by": cy + "px"
    };
    for (var k in vars) { dark.style.setProperty(k, vars[k]); glow.style.setProperty(k, vars[k]); }

    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (reduce) { addEventListener("pointermove", function () { requestAnimationFrame(frame); }); }
})();
