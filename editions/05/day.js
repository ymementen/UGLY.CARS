(function () {
  var PX_PER_HOUR = 150;
  var names = ['night', 'fog', 'dusk', 'sunrise', 'sunny', 'cart', 'day', 'storm', 'rain', 'rainbow', 'sunset'];
  var imgs = {}; names.forEach(function (n) { imgs[n] = 'peu-' + n; });
  // hour -> image (each frame is held a bit, then fades into the next)
  var keys = [
    [0, 'night'], [1.4, 'night'], [2.6, 'fog'], [3.8, 'fog'], [5.2, 'dusk'], [6.7, 'sunrise'], [7.3, 'sunrise'],
    [9.0, 'sunny'], [9.6, 'sunny'], [11.0, 'cart'], [11.7, 'cart'], [12.7, 'day'], [13.0, 'day'],
    [13.7, 'storm'], [14.0, 'storm'], [14.6, 'rain'], [15.2, 'rain'], [16.2, 'rainbow'], [16.8, 'rainbow'],
    [18.4, 'sunset'], [18.8, 'sunset'], [20.4, 'dusk'], [22.2, 'night'], [24, 'night']
  ];
  var sky = [[0, '#0a0e1c'], [1.4, '#0a0e1c'], [2.6, '#1c1c1e'], [3.8, '#1c1c1e'], [5.2, '#34457a'], [6.7, '#e8a98a'],
             [7.3, '#e8a98a'], [9.0, '#4f8fd8'], [11.7, '#4f8fd8'], [12.7, '#cfd2dc'], [13.7, '#575760'],
             [14.6, '#7a8088'], [16.2, '#5a6270'], [18.4, '#e0703c'], [20.4, '#34457a'], [22.2, '#0a0e1c'], [24, '#0a0e1c']];
  var events = [
    [0, 'The 206 has been here all night. Scroll to start the day.'],
    [1.4, 'Nobody watching. The flames shine brighter than the streetlight.'],
    [2.6, 'Fog. You only see the headlights, the flames and the pink glow.'],
    [4.4, 'The supermarket sleeps. The underglow does not.'],
    [5.2, 'Headlights still on. The battery is not thrilled.'],
    [6.5, 'Sunrise. Somebody finally turns off the lights.'],
    [7.6, 'Dew on the hood. The flames go back to black.'],
    [9.0, 'Blue sky. The 206 pretends to be a normal car.'],
    [10.3, 'Morning shoppers. Nobody looks at the flames.'],
    [11.0, 'A pigeon lands on the roof. A shopping cart parks itself next to the car.'],
    [12.7, 'Noon. The clouds roll in. Parked perfectly, in the wrong style.'],
    [13.6, 'Storm clouds. The car does not care.'],
    [14.5, 'Heavy rain. The flames get a free wash.'],
    [16.0, 'It stops. A rainbow over a Peugeot. Nobody sees it.'],
    [17.4, 'School kids walk by. One points at the flames.'],
    [18.4, 'Golden hour. The flames pretend to be cool.'],
    [19.4, 'Last carts. The car waits for dark.'],
    [20.4, 'Headlights on. The flames start to glow green.'],
    [22.0, 'The underglow switches on. Pink on wet asphalt.'],
    [23.5, 'Back to midnight. Same spot, same car, same pink.']
  ];

  var bgl = document.getElementById('bgl'), fgl = document.getElementById('fgl');
  var clock = document.getElementById('clock'), ev = document.getElementById('event');
  var hint = document.getElementById('hint'), marker = document.getElementById('marker');
  var strip = document.getElementById('strip'), ticks = document.getElementById('ticks');
  var ruler = document.getElementById('ruler');

  var layers = {};
  Object.keys(imgs).forEach(function (k) {
    [fgl].forEach(function (parent) {
      var i = new Image(); i.src = '../../assets/cars/' + imgs[k] + '.webp'; i.alt = ''; parent.appendChild(i);
      (layers[k] = layers[k] || []).push(i);
    });
  });

  // ruler: sky colours over the 24 hours + labels
  strip.style.background = 'linear-gradient(to bottom,' + sky.map(function (s) {
    return s[1] + ' ' + (s[0] / 24 * 100).toFixed(2) + '%';
  }).join(',') + ')';
  [0, 3, 6, 9, 12, 15, 18, 21, 24].forEach(function (h) {
    var s = document.createElement('span');
    s.textContent = (h < 10 ? '0' : '') + (h === 24 ? '00' : h);
    s.style.top = (h / 24 * 100) + '%';
    if (h === 0) s.style.transform = 'translateY(14px)';
    if (h === 24) s.style.transform = 'translateY(calc(-100% - 14px))';
    ticks.appendChild(s);
  });

  function maxScroll() { return document.documentElement.scrollHeight - window.innerHeight; }
  function hourNow() {
    var h = window.scrollY / PX_PER_HOUR;
    return Math.max(0, Math.min(24, h));
  }
  function ease(t) { return t * t * (3 - 2 * t); }
  var lastEv = -1;

  function render() {
    var h = hourNow(), a, b, t = 0;
    for (var i = 0; i < keys.length - 1; i++) {
      if (h >= keys[i][0] && h <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
    }
    if (!a) { a = b = keys[keys.length - 1]; }
    if (a !== b && a[1] !== b[1]) t = ease((h - a[0]) / (b[0] - a[0]));
    Object.keys(layers).forEach(function (k) {
      var o = 0, z = 0;
      if (k === a[1]) { o = 1; z = 1; }
      if (k === b[1] && a[1] !== b[1]) { o = t; z = 2; }
      layers[k].forEach(function (im) { im.style.opacity = o; im.style.zIndex = z; });
    });

    var total = Math.floor(h * 60 + 0.0001);
    var hh = Math.min(23, Math.floor(total / 60)), mm = total % 60;
    if (h >= 24) { hh = 0; mm = 0; }
    clock.textContent = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
    marker.style.top = (h / 24 * 100) + '%';

    var idx = 0;
    for (var e = 0; e < events.length; e++) if (h >= events[e][0]) idx = e;
    if (idx !== lastEv) {
      lastEv = idx;
      ev.classList.add('out');
      setTimeout(function () { ev.textContent = events[idx][1]; ev.classList.remove('out'); }, 140);
    }
    if (window.scrollY > 40) hint.classList.add('gone'); else hint.classList.remove('gone');
  }

  ruler.addEventListener('click', function (e) {
    var r = ruler.getBoundingClientRect();
    window.scrollTo({ top: (e.clientY - r.top) / r.height * 24 * PX_PER_HOUR, behavior: 'smooth' });
  });
  window.addEventListener('scroll', render, { passive: true });
  window.addEventListener('resize', render);
  ev.textContent = events[0][1]; lastEv = 0;
  render();
})();
