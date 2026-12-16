(function () {
  // every 5 minutes another car, and the world around it follows the hour
  var API = 'https://commons.wikimedia.org/w/api.php';
  var PHASES = [ // [from hour, class, label, Commons search term]
    [5, 'sunrise', 'SUNRISE', 'car sunrise'],
    [8, 'day', 'DAYTIME', 'car street'],
    [17, 'dusk', 'DUSK', 'car dusk'],
    [20, 'night', 'NIGHT', 'car night']
  ];
  var FALLBACK = ['juke.jpg', 'merc-1.jpg', 'tesla.jpg', 'citroen-1.jpg', 'peugeot-1.jpg', 'yaris.jpg'];
  function pad(n) { return ('0' + n).slice(-2); }
  function now() {
    var q = new URLSearchParams(location.search), t = (q.get('time') || '').match(/^(\d{1,2}):(\d{2})$/), d = new Date();
    if (t) { d.setHours(+t[1], +t[2], 0, 0); d = new Date(d.getTime()); }
    return d;
  }
  function phaseFor(h) { var p = PHASES[PHASES.length - 1]; for (var i = 0; i < PHASES.length; i++) if (h >= PHASES[i][0]) p = PHASES[i]; if (h < 5) p = PHASES[3]; return p; }

  var cache = {}, cur = '', img = document.getElementById('photo');

  function load(term) {
    if (cache[term]) return cache[term];
    var u = API + '?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch=' + encodeURIComponent(term + ' filetype:bitmap') +
      '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1200';
    cache[term] = fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var pages = j.query && j.query.pages ? Object.keys(j.query.pages).map(function (k) { return j.query.pages[k]; }) : [];
      pages.sort(function (a, b) { return a.index - b.index; });
      var list = pages.map(function (p) {
        var ii = p.imageinfo && p.imageinfo[0]; if (!ii || !ii.thumburl || ii.width < ii.height * 0.9) return null;
        var m = ii.extmetadata || {};
        function val(k) { return m[k] && m[k].value ? m[k].value.replace(/<[^>]*>/g, '') : ''; }
        return { src: ii.thumburl, page: ii.descriptionurl, artist: val('Artist') || 'unknown', lic: val('LicenseShortName') || 'free licence', title: p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, '') };
      }).filter(Boolean);
      if (!list.length) throw 0;
      return list;
    }).catch(function () { setTimeout(function () { delete cache[term]; }, 60000); return null; });
    return cache[term];
  }

  function show(item, key) {
    if (key === cur) return; cur = key;
    var n = new Image();
    n.onload = function () {
      if (key !== cur) return;
      img.classList.remove('in');
      setTimeout(function () {
        img.src = n.src; img.alt = item.title; img.classList.add('in');
        var c = document.getElementById('credit');
        if (item.page) { c.innerHTML = ''; var a = document.createElement('a'); a.href = item.page; a.target = '_blank'; a.rel = 'noopener'; a.textContent = item.title; c.appendChild(a); c.appendChild(document.createTextNode(' · ' + item.artist + ' · ' + item.lic + ' · Wikimedia Commons')); }
        else c.textContent = item.title;
      }, 400);
    };
    n.onerror = function () { cur = ''; };
    n.src = item.src;
  }

  function tick() {
    var d = now(), ph = phaseFor(d.getHours()), slot = Math.floor((d.getHours() * 60 + d.getMinutes()) / 5);
    document.body.className = 'momentpage ' + ph[1];
    document.getElementById('phase').textContent = ph[2];
    document.getElementById('clock').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    document.getElementById('slot').textContent = pad(Math.floor(slot * 5 / 60)) + ':' + pad(slot * 5 % 60);
    var left = 300 - ((d.getMinutes() % 5) * 60 + d.getSeconds());
    document.getElementById('count').textContent = Math.floor(left / 60) + ':' + pad(left % 60);
    var day = Math.floor(d.getTime() / 86400000);
    load(ph[3]).then(function (list) {
      var key = ph[1] + '|' + slot;
      if (list) show(list[(slot + day * 7) % list.length], key);
      else show({ src: '../../assets/cars/' + FALLBACK[slot % 6], title: 'One of our own ugly cars (live photos not reachable)', artist: '', lic: '' }, key);
    });
  }
  tick(); setInterval(tick, 1000);
})();
