(function () {
  var PX_PER_HOUR = 150;
  var imgs = { night: 'peu-night', dusk: 'peu-dusk', sunset: 'peu-sunset', day: 'peu-day' };
  // hour -> image. Sunset photo doubles as sunrise, dusk photo as the blue hour before dawn.
  var keys = [
    [0, 'night'], [3.5, 'night'], [5.2, 'dusk'], [6.6, 'sunset'], [8.4, 'day'],
    [16.2, 'day'], [18.4, 'sunset'], [20.4, 'dusk'], [22.2, 'night'], [24, 'night']
  ];
  var sky = [[0, '#0a0e1c'], [3.5, '#0a0e1c'], [5.2, '#34457a'], [6.6, '#e0805a'], [8.4, '#cfd2dc'],
             [16.2, '#cfd2dc'], [18.4, '#e0703c'], [20.4, '#34457a'], [22.2, '#0a0e1c'], [24, '#0a0e1c']];
  var events = [
    [0, 'The 206 has been here all night. Scroll to start the day.'],
    [1.5, 'Nobody watching. The flames shine brighter than the streetlight.'],
    [3.3, 'The supermarket sleeps. The underglow does not.'],
    [5.0, 'Headlights still on. The battery is not thrilled.'],
    [6.5, 'Sunrise. Somebody finally turns off the lights.'],
    [8.0, 'First shopping cart of the day rolls past.'],
    [10.0, 'Morning shoppers. Nobody looks at the flames.'],
    [12.0, 'Noon. Parked perfectly. In the wrong style.'],
    [14.0, 'Still parked. Still very much a Peugeot.'],
    [16.0, 'School kids walk by. One points at the flames.'],
    [17.8, 'Golden hour. The flames pretend to be cool.'],
    [19.0, 'Last carts. The car waits for dark.'],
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
    [bgl, fgl].forEach(function (parent, p) {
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
