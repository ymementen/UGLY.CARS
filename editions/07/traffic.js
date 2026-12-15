(function () {
  // ---------- the six ugly cars (side view, facing right) ----------
  var NAMES = ['Nissan Juke', 'Mercedes S63 Brabus', 'Tesla Model 3', 'Citroën Berlingo', 'Peugeot 206', 'Toyota Yaris'];
  var SHORT = ['Juke', 'Mercedes', 'Tesla', 'Berlingo', 'Peugeot', 'Toyota'];
  var uid = 0;
  var BODY = {
    hatch: 'M8 58 L8 46 Q9 40 20 38 L52 35 Q64 14 92 13 L128 13 Q150 14 160 33 L184 38 Q194 41 194 52 L194 58 Z',
    sedan: 'M8 58 L8 46 Q9 40 22 38 L60 34 Q76 18 98 17 L130 17 Q148 18 156 32 L186 36 Q194 40 194 52 L194 58 Z',
    box:   'M8 58 L8 42 Q9 36 18 35 L44 34 Q50 12 66 11 L150 11 Q160 12 164 30 L188 36 Q194 40 194 52 L194 58 Z'
  };
  function carSVG(k, brake) {
    var id = 'c' + (++uid), shape = (k === 1 || k === 2) ? 'sedan' : (k === 3 ? 'box' : 'hatch');
    var col = ['#b9bec7', '#2a1840', '#ff8c1a', '#b8bcc4', '#9cc3f0', '#aeb3bb'][k];
    var win = shape === 'box' ? 'M52 33 Q55 15 68 14 L100 14 L100 33 Z M106 14 L148 14 Q156 15 160 33 L106 33 Z'
            : shape === 'sedan' ? 'M64 33 Q78 21 98 20 L112 20 L112 33 Z M118 20 L130 20 Q144 21 151 33 L118 33 Z'
            : 'M58 34 Q68 18 92 17 L108 17 L108 34 Z M114 17 L128 17 Q144 18 153 34 L114 34 Z';
    var x = '';
    if (k === 1) x += '<path d="M10 37 L36 32 L38 36 L10 41Z" fill="#000"/><rect x="62" y="48" width="112" height="3" fill="#e8ff00" clip-path="url(#' + id + ')"/>';
    if (k === 2) for (var i = 0; i < 9; i++) x += '<path d="M' + (20 + i * 19) + ' 60 L' + (34 + i * 19) + ' 8" stroke="#ffd23a" stroke-width="5" clip-path="url(#' + id + ')"/>';
    if (k === 3) x += '<path d="M150 38 Q172 34 190 37 L194 52 L194 58 L150 58 Z" fill="#7a3fb0" clip-path="url(#' + id + ')"/><path d="M150 55 L194 55" stroke="#d4ff00" stroke-width="3.5" clip-path="url(#' + id + ')"/><rect x="82" y="5" width="14" height="6" fill="#222"/><rect x="112" y="5" width="14" height="6" fill="#222"/>';
    if (k === 4) x += '<path d="M60 52 Q80 44 96 50 Q110 40 128 48 Q140 42 152 46 Q134 52 120 54 Q100 50 84 56 Q70 54 60 52Z" fill="#111"/>';
    if (k === 5) x += '<path d="M183 41 L189 33 M186 41 L194 35 M189 41 L197 38" stroke="#000" stroke-width="1.8" fill="none"/>';
    return '<svg viewBox="0 0 200 80" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="' + id + '"><path d="' + BODY[shape] + '"/></clipPath></defs>' +
      '<path d="' + BODY[shape] + '" fill="' + col + '"/>' + x +
      '<path d="' + win + '" fill="#1b2430"/>' +
      '<circle cx="46" cy="58" r="17" fill="#000"/><circle cx="152" cy="58" r="17" fill="#000"/>' +
      '<circle cx="46" cy="58" r="14" fill="#222"/><circle cx="152" cy="58" r="14" fill="#222"/>' +
      '<circle cx="46" cy="58" r="6" fill="#999"/><circle cx="152" cy="58" r="6" fill="#999"/>' +
      '<rect x="186" y="43" width="8" height="6" fill="#fff6a8"/>' +
      '<rect class="' + (brake ? 'brake' : '') + '" x="6" y="44" width="5" height="7" fill="#ff2a2a"/></svg>';
  }

  // ---------- the rules ----------
  var RULES = [
    ['live',    'LIVE, ANY TIME', 'LIVE JAM', 'If the Flemish Traffic Centre reports 1 km or more of queue on the Antwerp or Brussels ring right now, it is a traffic jam, whatever the clock says. The longer the queue, the more ugly cars.'],
    ['jam',     'MON–FRI 07:00–09:00 and 16:00–18:30', 'RUSH HOUR', 'Bumper to bumper. (If the live feed says the ring is free, it is CALM instead.)'],
    ['calm',    'MON–FRI 05:00–07:00 and 09:00–16:00', 'CALM', 'Three cars cruise by.'],
    ['evening', 'MON–FRI 18:30–23:00', 'EVENING', 'Two cars, headlights on.'],
    ['meet',    'SATURDAY 05:00–23:00', 'CAR MEET', 'Everybody parks and shows off.'],
    ['sunday',  'SUNDAY, ALL DAY', 'NOBODY', 'The road is empty.'],
    ['night',   'MON–SAT 23:00–05:00', 'NIGHT', 'One car, three times as big. Monday Juke, Tuesday Mercedes, Wednesday Tesla, Thursday Berlingo, Friday Peugeot, Saturday Toyota.']
  ];
  var HEAD = { live: 'LIVE JAM', jam: 'TRAFFIC JAM', calm: 'ALL QUIET', evening: 'LIGHTS ON', meet: 'CAR MEET', sunday: 'NOBODY', night: 'ONE CAR' };
  var LABEL = { live: 'live jam', jam: 'rush hour', calm: 'calm', evening: 'evening', meet: 'car meet', sunday: 'nobody', night: 'night' };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var NIGHTCAR = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 };

  function stateFor(day, m) {
    if (LIVE && ringKm() >= 1) return 'live';
    var s = timeState(day, m);
    if (LIVE && s === 'jam') return 'calm'; // live data says the ring is free
    return s;
  }
  function timeState(day, m) {
    if (day === 0) return 'sunday';
    if (m >= 23 * 60 || m < 5 * 60) return 'night';
    if (day === 6) return 'meet';
    if ((m >= 7 * 60 && m < 9 * 60) || (m >= 16 * 60 && m < 18.5 * 60)) return 'jam';
    if (m >= 18.5 * 60) return 'evening';
    return 'calm';
  }

  // ---------- live feed: Flemish Traffic Centre (DATEX II), Bron: AWV ----------
  var FEED = 'https://www.verkeerscentrum.be/uitwisseling/datex2v3';
  var LIVE = null; // { ant, bru, at } km of queue, or null when not reachable
  // rough boxes (Belgian Lambert 72, EPSG:31370) around the two rings
  var BOX = { ant: [140000, 198000, 168000, 224000], bru: [128000, 152000, 172000, 190000] };
  function parseFeed(xml) {
    var doc = new DOMParser().parseFromString(xml, 'text/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('xml');
    var recs = doc.getElementsByTagNameNS('*', 'situationRecord'), out = { ant: 0, bru: 0, all: 0 };
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i], type = r.getAttribute('xsi:type') || r.getAttribute('type') || '';
      if (type.indexOf('AbnormalTraffic') < 0) continue;
      var q = r.getElementsByTagNameNS('*', 'queueLength')[0]; if (!q) continue;
      var km = parseFloat(q.textContent) / 1000; if (!(km > 0)) continue;
      out.all += km;
      var txt = r.textContent, re = /(\d{5,6}(?:\.\d+)?)[\s,]+(\d{5,6}(?:\.\d+)?)/g, mm, hit = {};
      while ((mm = re.exec(txt))) {
        var x = +mm[1], y = +mm[2];
        ['ant', 'bru'].forEach(function (k) { var b = BOX[k]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) hit[k] = 1; });
      }
      if (hit.ant) out.ant += km; if (hit.bru) out.bru += km;
    }
    return out;
  }
  function loadLive() {
    var q = new URLSearchParams(location.search), url = q.get('feed') || FEED, ctl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctl) ctl.abort(); }, 10000);
    fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) { var o = parseFeed(t); LIVE = { ant: o.ant, bru: o.bru, at: new Date() }; })
      .catch(function (e) { LIVE = null; if (window.console) console.log("live feed:", e && e.message); })
      .then(function () { clearTimeout(to); tick(); });
  }
  function ringKm() { return LIVE ? LIVE.ant + LIVE.bru : 0; }

  // ---------- the clock of the visitor (or ?day=tue&time=23:40 for testing) ----------
  function now() {
    var q = new URLSearchParams(location.search), d = new Date();
    var day = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    var qd = (q.get('day') || '').toLowerCase().slice(0, 3), i = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(qd);
    if (i >= 0) day = i;
    var qt = (q.get('time') || '').match(/^(\d{1,2}):(\d{2})$/);
    if (qt) m = (+qt[1]) * 60 + (+qt[2]);
    return { day: day, m: m };
  }

  // ---------- scenes ----------
  var scene = document.getElementById('scene');
  function road(top) { var r = document.createElement('div'); r.className = 'road'; r.style.top = top; scene.appendChild(r); return r; }
  function wrap(cls, k, brake, withBeam) {
    var c = document.createElement('div'); c.className = 'car ' + (cls || ''); c.innerHTML = carSVG(k, brake) + (withBeam ? '<div class="beam"></div>' : ''); return c;
  }
  var LANE_A = 'calc(50% - var(--w) * .68)', LANE_B = 'calc(50% + var(--w) * .06)';
  function inLane(top) { return 'calc(' + top + ' + var(--w) * .1)'; }

  function build(state, day, m) {
    scene.innerHTML = ''; document.body.className = 'trafficpage ' + state;
    if (state === 'jam' || state === 'live') {
      road(LANE_A); road(LANE_B);
      var per = state === 'live' ? Math.max(3, Math.min(8, 3 + Math.round(ringKm() * 1.2))) : 8;
      [[LANE_A, [0, 1, 2, 3, 4, 5, 3, 1], ''], [LANE_B, [4, 3, 5, 0, 2, 1, 5, 0], 'b']].forEach(function (L) {
        L[1] = L[1].slice(0, per);
        var lane = document.createElement('div'); lane.className = 'lane ' + L[2]; lane.style.top = inLane(L[0]); lane.style.left = '-2%';
        L[1].forEach(function (k) { lane.appendChild(wrap('', k, true)); }); scene.appendChild(lane);
      });
      ['HONK!', 'BEEP!', 'HONK HONK!'].forEach(function (t, i) {
        var h = document.createElement('span'); h.className = 'honk'; h.textContent = t;
        h.style.left = (14 + i * 31) + '%'; h.style.top = (i % 2 ? 'calc(' + LANE_A + ' - 10px)' : 'calc(' + LANE_B + ' - 10px)'); h.style.animationDelay = (-i * 1.3) + 's'; scene.appendChild(h);
      });
    } else if (state === 'calm' || state === 'evening') {
      road(LANE_A); road(LANE_B);
      var n = state === 'calm' ? 3 : 2, dur = state === 'calm' ? [13, 16, 11] : [9, 12], del = state === 'calm' ? [-3, -10, -7] : [-2, -8];
      var h0 = Math.floor(m / 60);
      for (var i = 0; i < n; i++) {
        var c = wrap('cruise', (h0 + i * 2) % 6, false, state === 'evening');
        c.style.top = inLane(i % 2 ? LANE_B : LANE_A); c.style.animationDuration = dur[i] + 's'; c.style.animationDelay = del[i] + 's'; scene.appendChild(c);
      }
    } else if (state === 'night') {
      var k = NIGHTCAR[day], nc = document.createElement('div'); nc.className = 'nightcar';
      nc.innerHTML = carSVG(k, false) + '<div class="beam"></div><div class="glow"></div>'; scene.appendChild(nc);
    } else if (state === 'meet') {
      var mt = document.createElement('div'); mt.className = 'meetgrid';
      for (var j = 0; j < 6; j++) {
        var s = document.createElement('div'); s.className = 'slot';
        s.innerHTML = '<i>No. ' + (j + 1) + '</i><div class="car">' + carSVG(j, false) + '</div><b>' + NAMES[j] + '</b>'; mt.appendChild(s);
      }
      scene.appendChild(mt);
    } else {
      road('calc(50% - var(--w) * .3)');
      var w = document.createElement('div'); w.className = 'weed'; scene.appendChild(w);
    }
  }

  // ---------- text ----------
  function pick(a, seed) { return a[seed % a.length]; }
  function texts(state, day, m) {
    var seed = Math.floor(m / 10) + day * 7, l1, l2;
    if (state === 'live') {
      var a = LIVE.ant.toFixed(1), b = LIVE.bru.toFixed(1), nn = Math.max(3, Math.min(8, 3 + Math.round(ringKm() * 1.2))) * 2;
      l1 = 'Right now: Antwerp ring ' + a + ' km of queue, Brussels ring ' + b + ' km. ' + nn + ' ugly cars are stuck.';
      l2 = pick(['The Berlingo is honking at the Tesla.', 'The Mercedes wants to overtake. It cannot.', 'The Juke has been in this jam since lunch.', 'The Peugeot flames are glowing from boredom.', 'Somebody is eating fries in the Tesla.'], seed);
    } else if (state === 'jam') {
      var q = (3 + ((Math.floor(m / 5) * 7) % 38) / 10).toFixed(1);
      l1 = 'The ring is stuck. 16 ugly cars, bumper to bumper. Queue: ' + q + ' km.';
      l2 = pick(['The Berlingo is honking at the Tesla.', 'The Mercedes wants to overtake. It cannot.', 'The Juke has been in this jam since lunch.', 'The Peugeot flames are glowing from boredom.', 'Somebody is eating fries in the Tesla.'], seed);
    } else if (state === 'calm') {
      l1 = 'All quiet. Three ugly cars cruising.';
      l2 = pick(['The Peugeot is looking for parking.', 'The Toyota flutters its eyelashes at a bus.', 'The Mercedes drives 30 in a 30 zone.', 'The Juke is lost, as usual.'], seed);
    } else if (state === 'evening') {
      l1 = 'Lights on. Two ugly cars heading home.';
      l2 = pick(['The flames are not glowing yet.', 'The Berlingo tape reflects the streetlights.', 'Dinner is waiting. The Tesla is not.'], seed);
    } else if (state === 'night') {
      l1 = 'Only the ' + NAMES[NIGHTCAR[day]] + ' is awake.';
      l2 = 'Everyone else is parked. This one is three times as big, because nobody is watching.';
    } else if (state === 'meet') {
      l1 = 'Saturday car meet. Six ugly cars, one parking lot.';
      l2 = pick(['The judges are not coming.', 'Nobody voted. Everybody won.', 'The Berlingo brought extra tape.'], seed);
    } else {
      l1 = 'Nobody is driving. It is Sunday.';
      l2 = 'The ugly cars stay home and rest.';
    }
    return [l1, l2];
  }

  var cur = '';
  function srcLine() {
    if (!LIVE) return 'No live data reachable. These cars follow the clock rules instead.';
    var d = LIVE.at, hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return 'Live data: Flemish Traffic Centre (Source: AWV), loaded at ' + hh + '. Antwerp ring ' + LIVE.ant.toFixed(1) + ' km, Brussels ring ' + LIVE.bru.toFixed(1) + ' km of queue.';
  }
  function tick() {
    var n = now(), st = stateFor(n.day, n.m), key = st + '|' + (st === 'night' ? n.day : '') + '|' + (st === 'live' ? Math.round(ringKm()) : '') + '|' + (LIVE ? 'L' : 'x') + '|' + (st === 'calm' || st === 'evening' ? Math.floor(n.m / 60) : '');
    if (key !== cur) { cur = key; build(st, n.day, n.m); }
    var t = texts(st, n.day, n.m);
    document.getElementById('state').textContent = HEAD[st];
    document.getElementById('who').textContent = 'Ugly Cars 07 · ' + DAYS[n.day] + ' · ' + LABEL[st];
    document.getElementById('src').textContent = srcLine();
    document.getElementById('l1').textContent = t[0]; document.getElementById('l2').textContent = t[1];
    document.querySelectorAll('#rulelist li').forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-s') === st); });
  }

  var ol = document.getElementById('rulelist');
  RULES.forEach(function (r) {
    var li = document.createElement('li'); li.setAttribute('data-s', r[0]);
    li.innerHTML = '<span><b>' + r[1] + '</b> — ' + r[2] + '. ' + r[3] + '</span>'; ol.appendChild(li);
  });
  tick(); loadLive(); setInterval(tick, 15000); setInterval(loadLive, 120000);
})();
