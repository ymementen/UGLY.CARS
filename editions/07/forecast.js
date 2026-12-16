(function () {
  // Chance of seeing an ugly car, from the daily traffic:
  //   rush hour (Mon to Fri 07:00 to 09:00 and 16:00 to 18:30) 90%, working day 60%, evening 45%,
  //   early 25%, night 5%, Saturday 10:00 to 18:00 car meet 80%, Sunday everything halved.
  // Every 10 minutes the number is updated, a little up or down, like the real traffic.
  var DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function pad(n) { return ('0' + n).slice(-2); }
  function hhmm(m) { return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); }
  function clock() {
    var q = new URLSearchParams(location.search), d = new Date(), day = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    var t = (q.get('time') || '').match(/^(\d{1,2}):(\d{2})$/); if (t) m = +t[1] * 60 + +t[2];
    var dd = DAYS.indexOf((q.get('day') || '').toLowerCase()); if (dd >= 0) day = dd;
    return { day: day, m: m };
  }
  function base(day, m) {
    var h = m / 60, week = day >= 1 && day <= 5, p, name, from, to;
    if (day === 6 && h >= 10 && h < 18) { p = 80; name = 'Car meet'; from = 600; to = 1080; }
    else if (h >= 22 || h < 5) { p = 5; name = 'Night'; from = 1320; to = 300; }
    else if (h < 7) { p = 25; name = 'Early morning'; from = 300; to = 420; }
    else if (week && h < 9) { p = 90; name = 'Rush hour'; from = 420; to = 540; }
    else if (week && h < 16) { p = 60; name = 'Working day'; from = 540; to = 960; }
    else if (week && h < 18.5) { p = 90; name = 'Rush hour'; from = 960; to = 1110; }
    else if (h >= 18.5) { p = 45; name = 'Evening'; from = 1110; to = 1320; }
    else { p = 45; name = 'Weekend'; from = 420; to = 1320; }
    if (day === 0) { p = Math.round(p / 2); name = name === 'Weekend' ? 'Sunday' : 'Sunday ' + name.toLowerCase(); }
    return { p: p, name: name, from: from, to: to };
  }
  // fixed pseudo random wobble for each 10 minutes: the same for everyone, so it looks like one live feed
  function wobble(day, slot) { var x = Math.sin((day * 144 + slot) * 12.9898) * 43758.5453; return Math.round(((x - Math.floor(x)) - 0.5) * 16); }
  function chance(day, m) {
    var b = base(day, m), slot = Math.floor(m / 10);
    var p = b.p === 5 ? Math.max(1, b.p + Math.round(wobble(day, slot) / 4)) : Math.max(2, Math.min(98, b.p + wobble(day, slot)));
    return { p: p, name: b.name, from: b.from, to: b.to, slot: slot };
  }

  var shown = 0, target = 0, anim = null, lastSlot = -1;
  function tween() {
    if (anim) cancelAnimationFrame(anim);
    (function step() {
      var d = target - shown;
      if (Math.abs(d) < 0.5) { shown = target; } else { shown += d * 0.15; anim = requestAnimationFrame(step); }
      document.getElementById('pct').textContent = Math.round(shown);
    })();
  }
  function tick() {
    var c = clock(), r = chance(c.day, c.m);
    if (r.slot !== lastSlot) {
      lastSlot = r.slot; target = r.p; tween();
      var k = r.p / 100, b = document.body;
      b.style.setProperty('--k', k.toFixed(3));
      b.setAttribute('data-ugly', r.p >= 85 ? '4' : r.p >= 60 ? '3' : r.p >= 35 ? '2' : r.p >= 15 ? '1' : '0');
      document.getElementById('period').textContent = r.name + (r.from === r.to ? '' : ', ' + hhmm(r.from) + ' to ' + hhmm(r.to));
      document.getElementById('upd').textContent = 'Live update. Updated ' + hhmm(r.slot * 10) + '. Next update ' + hhmm(r.slot * 10 + 10) + '.';
    }
  }
  tick(); setInterval(tick, 5000);
})();
