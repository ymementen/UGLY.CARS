(function () {
  // every 5 minutes another car, and the world around it follows the hour
  var API = 'https://commons.wikimedia.org/w/api.php';
  var PHASES = [ // [from hour, class, label, Commons search term]
    [5, 'sunrise', 'SUNRISE', 'car sunrise'],
    [8, 'day', 'DAYTIME', 'car street'],
    [17, 'dusk', 'DUSK', 'car dusk'],
    [20, 'night', 'NIGHT', 'car night']
  ];
  function pad(n) { return ('0' + n).slice(-2); }
  function now() {
    var q = new URLSearchParams(location.search), t = (q.get('time') || '').match(/^(\d{1,2}):(\d{2})$/), d = new Date();
    if (t) { d.setHours(+t[1], +t[2], 0, 0); d = new Date(d.getTime()); }
    return d;
  }
  function phaseFor(h) { var p = PHASES[PHASES.length - 1]; for (var i = 0; i < PHASES.length; i++) if (h >= PHASES[i][0]) p = PHASES[i]; if (h < 5) p = PHASES[3]; return p; }

  // photos where the CAR is the subject (curated Commons categories), not random parking lots
  var CATS = ['Category:Featured pictures of automobiles', 'Category:Colorful photographs of automobiles', 'Category:Side views of automobiles'];
  var cache = null, cur = '', img = document.getElementById('photo');

  function loadCat(cat) {
    var u = API + '?action=query&format=json&origin=*&generator=categorymembers&gcmtype=file&gcmlimit=200&gcmtitle=' + encodeURIComponent(cat) +
      '&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=1200';
    return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var pages = j.query && j.query.pages ? Object.keys(j.query.pages).map(function (k) { return j.query.pages[k]; }) : [];
      return pages.map(function (p) {
        var ii = p.imageinfo && p.imageinfo[0]; if (!ii || !ii.thumburl || ii.mime.indexOf('image/') !== 0 || ii.width < ii.height * 1.1) return null;
        var m = ii.extmetadata || {};
        function val(k) { return m[k] && m[k].value ? m[k].value.replace(/<[^>]*>/g, '') : ''; }
        return { id: p.pageid, src: ii.thumburl, page: ii.descriptionurl, artist: val('Artist') || 'unknown', lic: val('LicenseShortName') || 'free licence', title: p.title.replace(/^File:/, '').replace(/\.[a-z]+$/i, '') };
      }).filter(Boolean);
    }).catch(function () { return []; });
  }
  function load() {
    if (cache) return cache;
    cache = Promise.all(CATS.map(loadCat)).then(function (lists) {
      var seen = {}, all = [];
      lists.forEach(function (l) { l.forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; all.push(x); } }); });
      if (!all.length) throw 0;
      all.sort(function (a, b) { return ((a.id * 2654435761) % 1000003) - ((b.id * 2654435761) % 1000003); });  // fixed pseudo-random order
      return all;
    }).catch(function () { setTimeout(function () { cache = null; }, 60000); return null; });
    return cache;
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
    load().then(function (list) {
      var key = ph[1] + '|' + slot;
      if (list) show(list[(slot + day * 97) % list.length], key);
      else { img.classList.remove('in'); document.getElementById('credit').textContent = 'No car photo reachable right now. Trying again in a minute.'; cur = ''; }
    });
  }
  tick(); setInterval(tick, 1000);
})();
