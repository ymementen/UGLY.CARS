(function () {
  // THE RULES (they are also written on the page):
  //   07:00 to 19:00  LIGHT: bright sky, 7 cars out at the same time, small
  //   19:00 to 07:00  DARK:  stars, only ONE car, three times bigger
  // every 5 minutes the car(s) change
  var API = 'https://commons.wikimedia.org/w/api.php';
  var CATS = ['Category:Featured pictures of automobiles', 'Category:Colorful photographs of automobiles', 'Category:Side views of automobiles'];
  function pad(n) { return ('0' + n).slice(-2); }
  function now() {
    var q = new URLSearchParams(location.search), t = (q.get('time') || '').match(/^(\d{1,2}):(\d{2})$/), d = new Date();
    if (t) d.setHours(+t[1], +t[2], 0, 0);
    return d;
  }
  var cache = null, cur = '', box = document.getElementById('cars');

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
      all.sort(function (a, b) { return ((a.id * 2654435761) % 1000003) - ((b.id * 2654435761) % 1000003); });
      return all;
    }).catch(function () { setTimeout(function () { cache = null; }, 60000); return null; });
    return cache;
  }

  function fig(item, big) {
    var f = document.createElement('figure');
    var a = document.createElement('a'); a.href = item.page; a.target = '_blank'; a.rel = 'noopener';
    var im = new Image(); im.alt = item.title; im.onload = function () { im.className = 'in'; }; im.src = item.src;
    a.appendChild(im); f.appendChild(a);
    var c = document.createElement('figcaption'); c.textContent = item.artist + ' · ' + item.lic + ' · Wikimedia Commons'; f.appendChild(c);
    return f;
  }

  function tick() {
    var d = now(), h = d.getHours(), light = h >= 7 && h < 19, slot = Math.floor((h * 60 + d.getMinutes()) / 5);
    document.body.className = 'momentpage ' + (light ? 'day' : 'night');
    document.getElementById('phase').textContent = light ? 'LIGHT' : 'DARK';
    document.getElementById('clock').textContent = pad(h) + ':' + pad(d.getMinutes());
    document.getElementById('title').textContent = light ? 'ALL THE CARS ARE OUT' : 'ONE CAR. THREE TIMES BIGGER.';
    var left = 300 - ((d.getMinutes() % 5) * 60 + d.getSeconds());
    document.getElementById('count').textContent = Math.floor(left / 60) + ':' + pad(left % 60);
    var key = (light ? 'L' : 'D') + slot + '|' + Math.floor(d.getTime() / 86400000);
    if (key === cur) return;
    load().then(function (list) {
      if (key === cur) return;
      if (!list) { cur = ''; box.className = ''; box.innerHTML = '<p class="msg">No car photos reachable right now. Trying again in a minute.</p>'; return; }
      cur = key;
      var day = Math.floor(d.getTime() / 86400000), n = list.length;
      box.innerHTML = '';
      if (light) { box.className = 'grid'; for (var i = 0; i < 7; i++) box.appendChild(fig(list[(slot * 7 + i + day * 31) % n])); }
      else { box.className = 'one'; box.appendChild(fig(list[(slot + day * 97) % n], true)); }
    });
  }
  tick(); setInterval(tick, 1000);
})();
