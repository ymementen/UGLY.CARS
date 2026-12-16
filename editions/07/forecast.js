(function () {
  // THE RULES. Every minute of every day has a chance of seeing an ugly car on the road.
  // [name, when, chance in %]
  var RULES = [
    ['Rush hour',     'Mon to Fri, 07:00 to 09:00 and 16:00 to 18:30', 90],
    ['Working day',   'Mon to Fri, 09:00 to 16:00', 60],
    ['Early bird',    'every day, 05:00 to 07:00', 25],
    ['Evening',       'every day, 18:30 to 22:00', 45],
    ['Car meet',      'Saturday, 10:00 to 18:00', 80],
    ['Night',         'every day, 22:00 to 05:00', 5],
    ['Sunday',        'everything above is halved', 50]
  ];
  var DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function pad(n) { return ('0' + n).slice(-2); }
  function clock() {
    var q = new URLSearchParams(location.search), d = new Date(), day = d.getDay(), m = d.getHours() * 60 + d.getMinutes();
    var t = (q.get('time') || '').match(/^(\d{1,2}):(\d{2})$/); if (t) m = +t[1] * 60 + +t[2];
    var dd = DAYS.indexOf((q.get('day') || '').toLowerCase()); if (dd >= 0) day = dd;
    return { day: day, m: m };
  }
  // the chance for a given weekday and minute of the day
  function chance(day, m) {
    var h = m / 60, week = day >= 1 && day <= 5, p, why;
    if (h >= 22 || h < 5) { p = 5; why = 'Night: nobody is out'; }
    else if (h < 7) { p = 25; why = 'Early bird: a few early cars'; }
    else if (week && h < 9) { p = 90; why = 'Rush hour: bumper to bumper'; }
    else if (week && h < 16) { p = 60; why = 'Working day'; }
    else if (week && h < 18.5) { p = 90; why = 'Rush hour: bumper to bumper'; }
    else if (h < 22 && h >= 18.5) { p = 45; why = 'Evening'; }
    else if (day === 6 && h >= 10 && h < 18) { p = 80; why = 'Saturday car meet'; }
    else { p = 45; why = 'Weekend afternoon'; }
    if (day === 6 && h >= 10 && h < 18) { p = 80; why = 'Saturday car meet'; }
    if (day === 0) { p = Math.round(p / 2); why = 'Sunday: ' + why.toLowerCase() + ', halved'; }
    return { p: p, why: why };
  }

  // chart of the whole day
  var chart = document.getElementById('chart'), bars = [];
  for (var i = 0; i < 48; i++) { var b = document.createElement('i'); chart.appendChild(b); bars.push(b); }
  var ol = document.getElementById('rulelist');
  RULES.forEach(function (r) { var li = document.createElement('li'); li.innerHTML = '<b>' + r[2] + '%</b><span>' + r[0] + ': ' + r[1] + '</span>'; ol.appendChild(li); });

  // sightings, made up from word lists, only when the dice say yes
  var COLOR = ['beige', 'mustard', 'salmon pink', 'faded green', 'primer grey', 'two-tone brown', 'purple'];
  var CAR = ['Fiat Multipla', 'Nissan Juke', 'Pontiac Aztek', 'Ford Scorpio', 'Berlingo', 'Peugeot 206', 'Yaris'];
  var DETAIL = ['one pink door', 'a roof box full of tape', 'a spoiler from a different car', 'flames on the bonnet', 'hubcaps from 1993', 'a cracked bumper held with cable ties', 'fur on the dashboard'];
  function pick(a, s) { return a[Math.abs(s) % a.length]; }
  var lastRoll = -1, sightingText = '';

  function tick() {
    var c = clock(), r = chance(c.day, c.m), now = new Date();
    document.getElementById('pct').textContent = r.p;
    document.getElementById('why').textContent = r.why + '.';
    // the whole page gets louder with the chance: black at 5%, hot pink at 90%
    var k = Math.min(1, r.p / 90), root = document.body.style;
    root.setProperty('--k', k.toFixed(3));
    document.body.classList.toggle('loud', k > 0.45);
    document.getElementById('verdict').textContent = r.p >= 80 ? 'Take your phone out.' : r.p >= 55 ? 'Keep your eyes on the road.' : r.p >= 30 ? 'Maybe one. Maybe.' : r.p >= 15 ? 'Not likely.' : 'Go to bed.';
    // chart: today's chances per half hour, the current half hour is marked
    for (var i = 0; i < 48; i++) { var cc = chance(c.day, i * 30 + 15).p; bars[i].style.height = Math.max(3, cc) + '%'; bars[i].className = (Math.floor(c.m / 30) === i) ? 'now' : ''; }
    // dice: every 12 seconds one roll
    var roll = Math.floor(now.getTime() / 12000);
    if (roll !== lastRoll) {
      lastRoll = roll;
      var x = Math.abs(Math.sin(roll * 12.9898) * 43758.5453) % 1;
      sightingText = x * 100 < r.p ? 'Just spotted: a ' + pick(COLOR, roll) + ' ' + pick(CAR, roll >> 2) + ' with ' + pick(DETAIL, roll >> 3) + '.' : 'Nothing yet. The dice said ' + Math.round(x * 100) + ', you needed ' + r.p + ' or less.';
      document.getElementById('spot').textContent = sightingText;
    }
  }
  tick(); setInterval(tick, 1000);
})();
