(function () {
  var F = 6, R = [0, 1, 2, 3, 3, 4];           // rear image per step
  var rear = document.getElementById('rear'), front = document.getElementById('front');
  var pair = document.getElementById('pair'), line = document.getElementById('line');
  var go = document.getElementById('go'), count = document.getElementById('count');
  var rimgs = [], fimgs = [];
  function mk(parent, src, list) {
    var i = new Image(); i.src = src; i.alt = ''; parent.appendChild(i); list.push(i);
  }
  for (var i = 0; i < F; i++) mk(front, '../../assets/cars/ber-f' + i + '.webp', fimgs);
  for (var j = 0; j < 5; j++) mk(rear, '../../assets/cars/ber-r' + j + '.webp', rimgs);

  var texts = [
    'A normal Citroën Berlingo. Nothing to see here.',
    'Dirt. Years of it.',
    'Steel wheels. The hubcaps left.',
    'Purple fender. Stickers. Nobody asked.',
    'Scoops. Horns. A spoiler on a Berlingo.',
    'Neon tape. It holds everything together.'
  ];
  var btn = ['Tap the car', 'Get dirty', 'Remove hubcaps', 'Paint it', 'Upgrade it', 'Tape it', 'Start over'];

  var ctx = null;
  function ac() {
    if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noise(a, dur, type, f, q, vol, when) {
    var n = a.sampleRate * dur, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(); s.buffer = b;
    var fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    var g = a.createGain(); g.gain.value = vol;
    s.connect(fl); fl.connect(g); g.connect(a.destination); s.start(a.currentTime + (when || 0));
  }
  function tone(a, type, f0, f1, dur, vol, when) {
    var t = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  // each returns duration in seconds
  var sounds = [
    function (a) { return 0.6; },
    function (a) { noise(a, .5, 'lowpass', 500, 1, .9); noise(a, .3, 'lowpass', 900, 1, .6, .25); return .8; },
    function (a) { for (var k = 0; k < 3; k++) { tone(a, 'square', 1200 - k * 150, 180, .18, .12, k * .22); noise(a, .1, 'highpass', 2500, 4, .3, k * .22); } return .9; },
    function (a) { noise(a, .9, 'highpass', 4000, 1, .45); for (var k = 0; k < 4; k++) noise(a, .06, 'bandpass', 1800, 6, .7, 1 + k * .15); return 1.7; },
    function (a) { tone(a, 'sawtooth', 311, 305, .45, .22); tone(a, 'sawtooth', 392, 385, .45, .22); tone(a, 'sawtooth', 311, 305, .6, .22, .6); tone(a, 'sawtooth', 392, 385, .6, .22, .6); return 1.3; },
    function (a) { noise(a, 1, 'bandpass', 3000, 1.2, .8); noise(a, .25, 'highpass', 2000, 1, .5, 1.05); return 1.3; }
  ];

  var step = 0, timer = null;
  function type(text, dur) {
    clearInterval(timer);
    var words = text.split(' '), i = 0, ms = Math.max(60, dur * 1000 / words.length);
    line.textContent = '';
    timer = setInterval(function () {
      i++; line.textContent = words.slice(0, i).join(' ');
      if (i >= words.length) clearInterval(timer);
    }, ms);
  }
  function show(s) {
    fimgs.forEach(function (im, k) { im.classList.toggle('on', k === s); });
    rimgs.forEach(function (im, k) { im.classList.toggle('on', k === R[s]); });
    count.textContent = s + ' / 5';
    go.textContent = btn[s + 1 > 5 ? 6 : s + 1];
  }
  function click() {
    var a = ac();
    if (step >= 5) {
      step = 0; show(0);
      if (a) { tone(a, 'sine', 900, 150, .3, .15); }
      type(texts[0], .6); go.textContent = btn[0]; return;
    }
    step++;
    show(step);
    var d = a ? sounds[step](a) : 1;
    type(texts[step], d);
    pair.classList.remove('shake'); void pair.offsetWidth; pair.classList.add('shake');
    if (step >= 5) go.textContent = btn[6];
  }
  pair.addEventListener('click', click);
  go.addEventListener('click', click);
  show(0);
})();
