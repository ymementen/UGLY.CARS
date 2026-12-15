(function () {
  var DJ = [['Juke', 'Nissan Juke', 't0'], ['Mercedes', 'Mercedes S63', 't1'], ['Tesla', 'Tesla Model 3', 't3'], ['Berlingo', 'Citroën Berlingo', 't4'], ['Peugeot', 'Peugeot 206', 't6'], ['Toyota', 'Toyota Yaris', 't8']];
  // [start hour, end hour, show, dj index, bg, text, accent, "now playing" lines]
  var SHOWS = [
    [5, 9, 'MORNING HONK', 4, '#ffd400', '#111', '#e0002a', ['Traffic, coffee and a lot of honking.', 'Wake up. The Peugeot is already late.']],
    [9, 13, 'BUMPER TO BUMPER', 1, '#00c8ff', '#001b33', '#ff2bd6', ['Non-stop hits, non-stop jam.', 'Request line: honk twice.']],
    [13, 18, 'AFTERNOON AUX', 3, '#ff2bd6', '#1a0020', '#ffe600', ['The Berlingo plays what it wants.', 'Taped-together tunes all afternoon.']],
    [18, 23, 'DRIVE HOME HITS', 2, '#ff7a00', '#1a0a00', '#00ff1a', ['Everybody wants to go home. The Tesla too.', 'Lights on. Volume up.']],
    [23, 29, 'NIGHT HAZARDS', 0, '#000', '#00ff1a', '#ff2bd6', ['Only the Juke is awake. Hazards on.', 'Quiet hour. Whisper your requests.']]
  ];
  function pad(n) { return ('0' + n).slice(-2); }
  function clock() {
    var q = new URLSearchParams(location.search), t = (q.get('time') || '').match(/^(\d{1,2}):(\d{2})$/), d = new Date();
    return t ? { h: +t[1], m: +t[2] } : { h: d.getHours(), m: d.getMinutes() };
  }
  function showFor(h) { var hh = h < 5 ? h + 24 : h; for (var i = 0; i < SHOWS.length; i++) if (hh >= SHOWS[i][0] && hh < SHOWS[i][1]) return i; return 4; }
  var ol = document.getElementById('list');
  SHOWS.forEach(function (s, i) {
    var li = document.createElement('li'); li.innerHTML = '<b>' + pad(s[0] % 24) + ':00–' + pad(s[1] % 24) + ':00</b><span>' + s[2] + '</span>'; ol.appendChild(li);
  });
  var lis = ol.children;
  function tick() {
    var c = clock(), i = showFor(c.h), s = SHOWS[i], dj = DJ[s[3]], ad = DJ[(s[3] + 3) % 6], b = document.body.style;
    b.setProperty('--b', s[4]); b.setProperty('--f', s[5]); b.setProperty('--a', s[6]);
    document.getElementById('clock').textContent = pad(c.h) + ':' + pad(c.m);
    document.getElementById('show').textContent = s[2];
    var im = document.getElementById('djimg'); im.src = '../../assets/thumbs/' + dj[2] + '.webp'; im.alt = dj[1];
    document.getElementById('djname').textContent = 'DJ ' + dj[0];
    document.getElementById('now').textContent = s[7][c.h % 2];
    document.getElementById('ad').textContent = 'Ad break: the ' + ad[1] + '. Now with even more ugly.';
    for (var k = 0; k < lis.length; k++) lis[k].className = k === i ? 'on' : '';
  }
  tick(); setInterval(tick, 15000);
})();
