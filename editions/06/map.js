(function () {
  var G = window.GEO, NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('map'), world = document.getElementById('world'), over = document.getElementById('over');
  function px(lon, lat) { return [(lon - G.LON0) * G.CX * G.K, (G.LAT0 - lat) * G.K]; }
  function unpx(x, y) { return [x / (G.CX * G.K) + G.LON0, G.LAT0 - y / G.K]; }
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e); return e;
  }

  // ---- the places where the photos were taken (in the order of the route) ----
  var stops = [
    { car: 'Nissan Juke',           place: 'Ostend',    ll: [2.9286, 51.2154], imgs: ['juke.jpg'], th: 0 },
    { car: 'Mercedes S63 Brabus',   place: 'Antwerp',   ll: [4.4025, 51.2194], imgs: ['merc-1.jpg', 'merc-2.jpg'], th: 1 },
    { car: 'Tesla Model 3',         place: 'Brussels',  ll: [4.3517, 50.8503], imgs: ['tesla.jpg'], th: 3 },
    { car: 'Citroën Berlingo',      place: 'Kortrijk',  ll: [3.2649, 50.8279], imgs: ['citroen-1.jpg', 'citroen-2.jpg'], th: 4 },
    { car: 'Peugeot 206',           place: 'Aalst',     ll: [4.0355, 50.9364], imgs: ['peugeot-1.jpg', 'peugeot-2.jpg'], th: 6 },
    { car: 'Toyota Yaris',          place: 'Leuven',    ll: [4.7005, 50.8798], imgs: ['yaris.jpg'], th: 8 },
    { car: 'Toyota with eyelashes', place: 'Tongeren',  ll: [5.4646, 50.7804], imgs: ['lashes.jpg'], th: 9 }
  ];
  stops.forEach(function (s, i) { s.p = px(s.ll[0], s.ll[1]); s.i = i; });

  // ---- world layer (scales with the map) ----
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (lon) {
    var x = px(lon, 0)[0]; el('path', { class: 'grat', d: 'M' + x + ' ' + px(0, 54)[1] + 'L' + x + ' ' + px(0, 48)[1] }, world);
    var x2 = px(lon + .5, 0)[0]; el('path', { class: 'grat', d: 'M' + x2 + ' ' + px(0, 54)[1] + 'L' + x2 + ' ' + px(0, 48)[1] }, world);
  });
  for (var la = 48; la <= 54; la += .5) {
    var y = px(0, la)[1]; el('path', { class: 'grat', d: 'M' + px(0, 0)[0] + ' ' + y + 'L' + px(10, 0)[0] + ' ' + y }, world);
  }
  ['United Kingdom', 'France', 'Germany', 'Netherlands', 'Luxembourg'].forEach(function (n) {
    el('path', { class: 'land-x', d: G.countries[n] }, world);
  });
  el('path', { class: 'land-be', d: G.countries['Belgium'] }, world);
  [['NORTH SEA', 2.3, 52.0], ['FRANCE', 2.6, 49.35], ['GERMANY', 8.0, 50.6], ['NETHERLANDS', 5.4, 52.0]].forEach(function (c) {
    var p = px(c[1], c[2]); var t = el('text', { class: 'cname', x: p[0], y: p[1] }, world); t.textContent = c[0];
  });
  el('path', { class: 'route', d: 'M' + stops.map(function (s) { return s.p[0].toFixed(1) + ' ' + s.p[1].toFixed(1); }).join('L') }, world);

  // ---- overlay layer (constant screen size) ----
  var cityEls = [];
  var taken = stops.map(function (s) { return s.place; });
  Object.keys(G.cities).forEach(function (n) {
    if (taken.indexOf(n) >= 0) return;
    var g = el('g', { class: 'city' }, over); el('circle', { r: 3 }, g);
    var t = el('text', { x: 7, y: 4 }, g); t.textContent = n; cityEls.push({ g: g, p: G.cities[n] });
  });
  var pinEls = stops.map(function (s, i) {
    var g = el('g', { class: 'pin' }, over);
    el('circle', { class: 'ring', r: 22 }, g);
    el('image', { href: '../../assets/thumbs/t' + s.th + '.webp', x: -20, y: -20, width: 40, height: 40, 'clip-path': 'url(#pinclip)', preserveAspectRatio: 'xMidYMid slice' }, g);
    var nm = el('g', { class: 'num', transform: 'translate(16 -16)' }, g); el('circle', { r: 10 }, nm);
    var nt = el('text', { y: 4.5 }, nm); nt.textContent = i + 1;
    var lb = el('text', { class: 'lab', y: 40 }, g); lb.textContent = s.place;
    g.addEventListener('click', function () { if (!moved) openStop(i); });
    return { g: g, lab: lb };
  });

  // ---- view state ----
  var W = 0, H = 0, z = 1, cx = 1900, cy = 1700, Z0 = 1, ZMAX = 8;
  function fit() {
    W = window.innerWidth; H = window.innerHeight;
    Z0 = Math.min(W / 2750, H / 2350);
    ZMAX = Math.max(Z0 * 28, 3);
  }
  function clampView() {
    z = Math.max(Z0 * 0.55, Math.min(ZMAX, z));
    cx = Math.max(300, Math.min(3300, cx)); cy = Math.max(200, Math.min(3000, cy));
  }
  var CARD_OPEN = false;
  function render() {
    clampView();
    world.setAttribute('transform', 'translate(' + (W / 2 - cx * z) + ' ' + (H / 2 - cy * z) + ') scale(' + z + ')');
    var f = Math.min(3.2, Math.max(1, Math.pow(z / Z0, 0.45))) * (W < 760 ? .8 : 1);
    stops.forEach(function (s, i) {
      var sx = W / 2 + (s.p[0] - cx) * z, sy = H / 2 + (s.p[1] - cy) * z;
      pinEls[i].g.setAttribute('transform', 'translate(' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ') scale(' + f.toFixed(3) + ')');
      pinEls[i].lab.style.display = (z / Z0 > 1.6 || i === cur) ? '' : 'none';
    });
    var showCity = z / Z0 > (W < 760 ? 1.8 : 1);
    cityEls.forEach(function (c) {
      c.g.style.display = showCity ? '' : 'none';
      c.g.setAttribute('transform', 'translate(' + (W / 2 + (c.p[0] - cx) * z).toFixed(1) + ' ' + (H / 2 + (c.p[1] - cy) * z).toFixed(1) + ')');
    });
    updateRead(lastPtr);
    // scale bar
    var kmPerPx = 0.1112 / z, opts = [1, 2, 5, 10, 20, 50, 100, 200], k = opts[0];
    for (var i = 0; i < opts.length; i++) { k = opts[i]; if (k / kmPerPx >= 60) break; }
    document.getElementById('bar').style.width = (k / kmPerPx) + 'px';
    document.getElementById('bartxt').textContent = k + ' km';
  }
  var lastPtr = null;
  function updateRead(p) {
    var sx = p ? p[0] : W / 2, sy = p ? p[1] : H / 2;
    var ll = unpx(cx + (sx - W / 2) / z, cy + (sy - H / 2) / z);
    document.getElementById('coord').innerHTML = Math.abs(ll[1]).toFixed(3) + '&deg;' + (ll[1] >= 0 ? 'N' : 'S') + ' ' + Math.abs(ll[0]).toFixed(3) + '&deg;' + (ll[0] >= 0 ? 'E' : 'W');
  }

  // ---- interaction: drag, wheel, pinch ----
  var ptrs = {}, moved = false, startPos = null, pinch0 = null;
  svg.addEventListener('pointerdown', function (e) {
    ptrs[e.pointerId] = [e.clientX, e.clientY]; startPos = [e.clientX, e.clientY]; moved = false;
    if (Object.keys(ptrs).length === 2) { var a = pts(); pinch0 = { d: dist(a), z: z }; }
    stopFly(); svg.classList.add('drag');
  });
  window.addEventListener('pointermove', function (e) {
    lastPtr = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null;
    if (!ptrs[e.pointerId]) { updateRead(lastPtr); return; }
    var prev = ptrs[e.pointerId]; ptrs[e.pointerId] = [e.clientX, e.clientY];
    if (Math.hypot(e.clientX - startPos[0], e.clientY - startPos[1]) > 6) moved = true;
    var n = Object.keys(ptrs).length;
    if (n === 1) { cx -= (e.clientX - prev[0]) / z; cy -= (e.clientY - prev[1]) / z; }
    else if (n === 2 && pinch0) {
      var a = pts(), mid = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2];
      zoomAt(mid[0], mid[1], pinch0.z * dist(a) / pinch0.d);
    }
    render();
  });
  function end(e) { delete ptrs[e.pointerId]; pinch0 = null; if (!Object.keys(ptrs).length) svg.classList.remove('drag'); }
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  function pts() { return Object.keys(ptrs).map(function (k) { return ptrs[k]; }); }
  function dist(a) { return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) || 1; }
  function zoomAt(sx, sy, nz) {
    nz = Math.max(Z0 * 0.55, Math.min(ZMAX, nz));
    var wx = cx + (sx - W / 2) / z, wy = cy + (sy - H / 2) / z;
    z = nz; cx = wx - (sx - W / 2) / z; cy = wy - (sy - H / 2) / z;
  }
  svg.addEventListener('wheel', function (e) {
    e.preventDefault(); stopFly(); hideHint();
    zoomAt(e.clientX, e.clientY, z * Math.exp(-e.deltaY * 0.0017)); render();
  }, { passive: false });
  document.getElementById('zin').addEventListener('click', function () { stopFly(); hideHint(); zoomAt(W / 2, H / 2, z * 1.6); render(); });
  document.getElementById('zout').addEventListener('click', function () { stopFly(); hideHint(); zoomAt(W / 2, H / 2, z / 1.6); render(); });
  window.addEventListener('resize', function () { var r = z / Z0; fit(); z = Z0 * r; render(); });

  // ---- fly-to animation ----
  var flyRaf = 0;
  function stopFly() { if (flyRaf) cancelAnimationFrame(flyRaf); flyRaf = 0; }
  function fly(tx, ty, tz, ms) {
    stopFly();
    var x0 = cx, y0 = cy, l0 = Math.log(z), l1 = Math.log(tz), t0 = performance.now();
    (function step(t) {
      var u = Math.min(1, (t - t0) / ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      cx = x0 + (tx - x0) * e; cy = y0 + (ty - y0) * e; z = Math.exp(l0 + (l1 - l0) * e); render();
      flyRaf = u < 1 ? requestAnimationFrame(step) : 0;
    })(t0);
  }

  // ---- the photo card ----
  var card = document.getElementById('card'), cur = -1;
  var routeBtn = document.getElementById('route');
  function hideHint() { routeBtn.classList.add('gone'); }
  function openStop(i) {
    cur = i; var s = stops[i]; hideHint();
    var box = document.getElementById('cimgs'); box.innerHTML = '';
    box.className = s.imgs.length > 1 ? 'two' : '';
    s.imgs.forEach(function (f) { var im = new Image(); im.src = '../../assets/cars/' + f; im.alt = s.car; box.appendChild(im); });
    document.getElementById('cstop').textContent = 'Stop ' + (i + 1) + ' of ' + stops.length;
    document.getElementById('ccar').textContent = s.car;
    document.getElementById('cplace').innerHTML = (s.imgs.length > 1 ? 'Photographed in ' : 'Photographed in ') + s.place + '<br>' + Math.abs(s.ll[1]).toFixed(3) + '&deg;N ' + Math.abs(s.ll[0]).toFixed(3) + '&deg;E';
    document.getElementById('prev').disabled = i === 0;
    document.getElementById('next').disabled = i === stops.length - 1;
    card.hidden = false; CARD_OPEN = true;
    pinEls.forEach(function (p, k) { p.g.classList.toggle('sel', k === i); });
    var tz = Math.max(z, Z0 * 5), tx = s.p[0], ty = s.p[1];
    if (W >= 760) tx += (Math.min(380, W * .38) / 2) / tz; else ty += (300 / 2) / tz;
    fly(tx, ty, tz, 900);
  }
  function closeCard() {
    card.hidden = true; CARD_OPEN = false; cur = -1;
    pinEls.forEach(function (p) { p.g.classList.remove('sel'); }); render();
  }
  document.getElementById('close').addEventListener('click', closeCard);
  document.getElementById('prev').addEventListener('click', function () { if (cur > 0) openStop(cur - 1); });
  document.getElementById('next').addEventListener('click', function () { if (cur < stops.length - 1) openStop(cur + 1); });
  routeBtn.addEventListener('click', function () { openStop(0); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeCard();
    if (e.key === 'ArrowRight' && cur >= 0 && cur < stops.length - 1) openStop(cur + 1);
    if (e.key === 'ArrowLeft' && cur > 0) openStop(cur - 1);
  });

  fit(); z = Z0; cx = 1950; cy = 1720; render();
  window.__map = { openStop: openStop, get z() { return z; }, get Z0() { return Z0; }, fly: fly };
})();
