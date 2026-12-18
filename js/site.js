// The moving waveform, the wave lines, the segment display, reveals and the screen switches.
(function () {
  'use strict';

  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var paused = false;
  function moving() { return !still.matches && !paused; }
  var DPR = function () { return Math.min(window.devicePixelRatio || 1, 2); };

  // ---------- one animation loop, running only while something visible needs it ----------

  var anims = [];
  var raf = 0;
  var last = 0;

  var settles = [];

  function tick(now) {
    var dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    var any = false;
    for (var i = 0; i < anims.length; i++) {
      if (anims[i].visible) {
        anims[i].frame(dt);
        any = true;
      }
    }
    // a frame may have called wake(); only this loop asks for the next one
    raf = any && !document.hidden && moving() ? requestAnimationFrame(tick) : 0;
    if (!raf) { last = 0; }
  }

  function wake() {
    if (!raf && !document.hidden && moving()) {
      raf = requestAnimationFrame(tick);
    }
  }

  // draw everything once at rest: on reduced motion, on pause
  function settle() {
    settles.forEach(function (f) { f(); });
    anims.forEach(function (a) { a.frame(0); });
  }

  function animate(el, anim) {
    anim.visible = false;
    anims.push(anim);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        anim.visible = entries[entries.length - 1].isIntersecting;
        wake();
      }).observe(el);
    } else {
      anim.visible = true;
    }
  }

  document.addEventListener('visibilitychange', wake);
  if (still.addEventListener) {
    still.addEventListener('change', function () {
      if (still.matches) { settle(); }
      wake();
    });
  }

  // ---------- a track of our own: kick, bass, pads, hats over sixteen bars ----------

  var PER_BEAT = 16;
  var BEATS = 64;
  var N = PER_BEAT * BEATS;
  var COL = 3;                 // css pixels per column: two lit, one dark

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // per bar: kick, bass, pads, hats, snare, roll
  function section(bar) {
    if (bar < 4) { return [1, 0.35, 0.25, 0.6, 0, 0]; }
    if (bar < 7) { return [1, 0.5, 0.45 + (bar - 4) * 0.12, 0.75, 0.5, 0]; }
    if (bar < 8) { return [0.6, 0.3, 0.8, 0.5, 0, 1]; }
    if (bar < 12) { return [1, 1, 0.85, 1, 0.8, 0]; }
    if (bar < 14) { return [0, 0.25, 1, 0.25, 0, 0]; }
    if (bar < 15) { return [0.9, 0.5, 0.7, 0.7, 0.4, 0]; }
    return [0.5, 0.3, 0.75, 0.5, 0, 1];
  }

  var track = (function () {
    var r = rng(1144), low = [], mid = [], high = [];
    for (var i = 0; i < N; i++) {
      var beat = i / PER_BEAT, b = Math.floor(beat), f = beat - b, bar = Math.floor(b / 4);
      var s = section(bar), inBar = (b % 4 + f) / 4;
      var kick = s[0] * Math.exp(-f * 6.5);
      var bass = s[1] * (f >= 0.5 ? Math.exp(-(f - 0.5) * 4) : 0.12);
      var e = (f * 2) % 1, hat = s[3] * Math.exp(-e * 12) * (f >= 0.5 ? 1 : 0.55);
      var snare = s[4] * (b % 2 === 1 ? Math.exp(-f * 8) : 0);
      var g = (f * 4) % 1, roll = s[5] * Math.exp(-g * 9) * (0.3 + 0.7 * inBar);
      var pad = s[2] * (0.62 + 0.38 * Math.sin(i * 0.031 + bar)) * (0.82 + 0.18 * r());
      low.push(Math.min(1, kick * 0.95 + bass * 0.65 + r() * 0.04));
      mid.push(Math.min(1, pad * 0.6 + snare * 0.55 + roll * 0.5 + kick * 0.12));
      high.push(Math.min(1, hat * 0.95 + snare * 0.45 + roll * 0.6 + pad * 0.18 + r() * 0.05));
    }
    return { low: low, mid: mid, high: high };
  })();

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function rgb(c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; }

  // Each colour mode is drawn once into a strip of its own; a frame only copies a slice of it.
  function strip(mode, h, cw) {
    var c = document.createElement('canvas');
    var gap = Math.max(1, Math.round(cw / COL));
    c.width = N * cw;
    c.height = h;
    var x = c.getContext('2d'), mid = h / 2, top = h / 2 * 0.9;
    function bar(i, a, colour) {
      var y = Math.max(1, Math.round(a * top));
      x.fillStyle = colour;
      x.fillRect(i * cw, mid - y, cw - gap, y * 2);
    }
    for (var i = 0; i < N; i++) {
      var lo = track.low[i], md = track.mid[i], hi = track.high[i];
      var amp = Math.min(1, lo * 0.62 + md * 0.45 + hi * 0.3);
      if (mode === 0) {
        bar(i, amp, rgb(mix([20, 92, 150], [44, 150, 200], hi)));
        bar(i, amp * 0.55, rgb(mix([60, 170, 220], [225, 245, 255], hi * 0.8)));
      } else if (mode === 1) {
        var m = Math.max(lo, md * 0.8, hi, 0.01), c3 = [255 * lo / m, 200 * md / m, 255 * hi / m];
        bar(i, amp, rgb(c3));
        bar(i, amp * 0.5, rgb(mix(c3, [255, 255, 255], 0.25)));
      } else {
        bar(i, lo * 0.95, 'rgb(36,84,236)');
        bar(i, md * 0.7, 'rgb(255,142,24)');
        bar(i, hi * 0.42, 'rgb(246,246,246)');
      }
    }
    return c;
  }

  // ---------- the hero waveform: scrolls past a playhead a quarter in, beat numbers above ----------

  function wave(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) { return; }
    var strips = [], key = '', w = 0, h = 0, dpr = 1, cw = COL;
    var pos = 7.5 * PER_BEAT;                 // columns into the track
    var speed = PER_BEAT * 124 / 60;          // columns a second, at 124 BPM
    var mode = 1, from = 1, fade = 1, hold = 0, auto = true;
    var keys = canvas.parentNode.querySelectorAll('[data-mode]');

    function size() {
      dpr = DPR();
      var nw = Math.round(canvas.clientWidth * dpr), nh = Math.round(canvas.clientHeight * dpr);
      if (nw === w && nh === h) { return; }
      w = canvas.width = nw;
      h = canvas.height = nh;
      cw = Math.max(2, Math.round(COL * dpr));
      var sh = Math.round(h * 0.72);
      if (key !== sh + ':' + cw) {
        key = sh + ':' + cw;
        strips = [strip(0, sh, cw), strip(1, sh, cw), strip(2, sh, cw)];
      }
    }

    function slice(img, alpha) {
      if (alpha <= 0) { return; }
      ctx.globalAlpha = alpha;
      var L = img.width, head = Math.round(w * 0.25);
      var dx = head - Math.round(pos * cw) % L, y = Math.round(h * 0.2);
      while (dx > 0) { dx -= L; }
      for (; dx < w; dx += L) { ctx.drawImage(img, dx, y); }
      ctx.globalAlpha = 1;
    }

    function draw() {
      size();
      ctx.clearRect(0, 0, w, h);
      var head = Math.round(w * 0.25), beatPx = PER_BEAT * cw, mid = Math.round(h * 0.2 + h * 0.36);

      ctx.fillStyle = 'rgba(63,182,227,.18)';
      ctx.fillRect(0, mid, w, Math.max(1, dpr));

      slice(strips[from], 1 - fade);
      slice(strips[mode], fade);

      // grid ticks and the beat count, as the beat numbers mod draws them
      var beatNow = pos / PER_BEAT, first = Math.ceil(beatNow - head / beatPx);
      ctx.font = '600 ' + Math.round(10 * dpr) + 'px ui-monospace, Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      for (var b = first; ; b++) {
        var x = Math.round(head + (b - beatNow) * beatPx);
        if (x > w) { break; }
        var down = ((b % 4) + 4) % 4 === 0;
        ctx.fillStyle = down ? 'rgba(255,74,61,.9)' : 'rgba(244,244,244,.38)';
        ctx.fillRect(x, Math.round(h * 0.16), dpr, Math.round(h * (down ? 0.05 : 0.03)));
        ctx.fillRect(x, Math.round(h * 0.92), dpr, Math.round(h * (down ? 0.05 : 0.03)));
        var ahead = b - Math.ceil(beatNow) + 1;
        if (x > head && (ahead === 4 || ahead === 8 || ahead === 16 || ahead === 32)) {
          ctx.fillStyle = 'rgba(244,244,244,.75)';
          ctx.fillText(String(ahead), x, Math.round(h * 0.12));
        }
      }

      // the playhead
      ctx.fillStyle = 'rgba(255,255,255,.14)';
      ctx.fillRect(head - 3 * dpr, Math.round(h * 0.15), 7 * dpr, Math.round(h * 0.82));
      ctx.fillStyle = '#fff';
      ctx.fillRect(head, Math.round(h * 0.15), Math.max(1, Math.round(1.5 * dpr)), Math.round(h * 0.82));
    }

    function pick(m, byHand) {
      if (byHand) { auto = false; }
      if (m === mode) { return; }
      from = mode; mode = m; fade = moving() ? 0 : 1;
      for (var i = 0; i < keys.length; i++) {
        keys[i].setAttribute('aria-pressed', String(+keys[i].dataset.mode === m));
      }
      if (!moving()) { draw(); }
    }

    for (var i = 0; i < keys.length; i++) {
      keys[i].addEventListener('click', function () { pick(+this.dataset.mode, true); });
    }

    animate(canvas, {
      frame: function (dt) {
        if (!moving()) {
          fade = 1;
        } else {
          pos += speed * dt;
          fade = Math.min(1, fade + dt * 1.4);
          hold += dt;
          if (auto && hold > 6.5) { hold = 0; pick((mode + 1) % 3); }
        }
        draw();
      }
    });
    window.addEventListener('resize', function () { if (!raf) { draw(); } });
    draw();
  }

  // ---------- flowing lines behind the hero, a little livelier near the cursor ----------

  function lines(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) { return; }
    var w = 0, h = 0, dpr = 1, t = 0, mouse = -1, bump = 0;
    var LINES = [
      { a: 22, k: 1.6, s: 0.17, y: 0.42, o: 0.30, c: '63,182,227' },
      { a: 34, k: 1.1, s: -0.11, y: 0.54, o: 0.18, c: '32,144,184' },
      { a: 16, k: 2.4, s: 0.23, y: 0.66, o: 0.22, c: '120,210,240' },
      { a: 44, k: 0.8, s: 0.07, y: 0.76, o: 0.12, c: '32,144,184' },
      { a: 26, k: 1.9, s: -0.19, y: 0.88, o: 0.16, c: '63,182,227' }
    ];

    function size() {
      dpr = DPR();
      var nw = Math.round(canvas.clientWidth * dpr), nh = Math.round(canvas.clientHeight * dpr);
      if (nw !== w || nh !== h) { w = canvas.width = nw; h = canvas.height = nh; }
    }

    function y(l, x, phase) {
      var u = x / w, edge = Math.sin(Math.PI * u);
      var near = mouse < 0 ? 0 : Math.exp(-Math.pow((x - mouse * dpr) / (160 * dpr), 2)) * bump;
      var v = Math.sin(u * Math.PI * 2 * l.k + phase) * 0.7 + Math.sin(u * Math.PI * 5.3 * l.k - phase * 1.7) * 0.3;
      return l.y * h + v * l.a * dpr * edge * (1 + near * 1.6);
    }

    function draw() {
      size();
      ctx.clearRect(0, 0, w, h);
      var scroll = window.scrollY * 0.004, step = 6 * dpr;
      ctx.lineCap = 'round';
      for (var i = 0; i < LINES.length; i++) {
        var l = LINES[i], phase = t * l.s * Math.PI * 2 + scroll * (i + 1) * 0.6;
        ctx.beginPath();
        for (var x = 0; x <= w + step; x += step) {
          var yy = y(l, x, phase);
          if (x === 0) { ctx.moveTo(x, yy); } else { ctx.lineTo(x, yy); }
        }
        // a wide faint stroke under a thin bright one reads as glow, without shadowBlur's cost
        ctx.strokeStyle = 'rgba(' + l.c + ',' + (l.o * 0.25) + ')';
        ctx.lineWidth = 7 * dpr;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(' + l.c + ',' + l.o + ')';
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();
      }
    }

    canvas.closest('.hero').addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse = e.clientX - r.left;
      wake();
    });
    canvas.closest('.hero').addEventListener('pointerleave', function () { mouse = -1; });

    animate(canvas, {
      frame: function (dt) {
        if (moving()) {
          t += dt;
          bump += ((mouse < 0 ? 0 : 1) - bump) * Math.min(1, dt * 3);
        }
        draw();
      }
    });
    window.addEventListener('resize', function () { if (!raf) { draw(); } });
    draw();
  }

  // ---------- a fourteen segment display, ghost segments and all ----------

  var GLYPHS = {
    C: 'afed', O: 'abcdef', M: 'fbcehj', I: 'adil', N: 'fbcehm', G: 'afedcq', S: 'afpqcd',
    A: 'abcefpq', B: 'abcdilq', D: 'abcdil', E: 'afedpq', F: 'afep', L: 'fed', P: 'abfepq',
    T: 'ail', U: 'bcdef', V: 'fekj', W: 'febckm', Y: 'hjl', R: 'abfepqm', X: 'hjkm', '-': 'pq',
    '0': 'abcdef', '1': 'bc', '2': 'abpqed', '3': 'abqcd', '4': 'fpqbc', '5': 'afpqcd', '6': 'afedcpq', '8': 'abcdefpq', ' ': ''
  };
  function hseg(x1, x2, y) {
    return [x1, y, x1 + 1.3, y - 1.3, x2 - 1.3, y - 1.3, x2, y, x2 - 1.3, y + 1.3, x1 + 1.3, y + 1.3].join(' ');
  }
  function vseg(x, y1, y2) {
    return [x, y1, x + 1.3, y1 + 1.3, x + 1.3, y2 - 1.3, x, y2, x - 1.3, y2 - 1.3, x - 1.3, y1 + 1.3].join(' ');
  }
  function dseg(x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy), ox = -dy / l * 1.1, oy = dx / l * 1.1;
    return [x1 + ox, y1 + oy, x2 + ox, y2 + oy, x2 - ox, y2 - oy, x1 - ox, y1 - oy].join(' ');
  }
  var SEGS = {
    a: hseg(2, 18, 1.5), d: hseg(2, 18, 30.5), p: hseg(2, 10, 16), q: hseg(10, 18, 16),
    f: vseg(1.5, 2, 16), e: vseg(1.5, 16, 30), b: vseg(18.5, 2, 16), c: vseg(18.5, 16, 30),
    i: vseg(10, 3.2, 14.6), l: vseg(10, 17.4, 28.8),
    h: dseg(4.4, 4.4, 8.2, 13.4), j: dseg(15.6, 4.4, 11.8, 13.4),
    k: dseg(8.2, 18.6, 4.4, 27.6), m: dseg(11.8, 18.6, 15.6, 27.6)
  };
  var NS = 'http://www.w3.org/2000/svg';

  // "44.1" becomes cells [{g:'4'}, {g:'4', dot:true}, {g:'1'}]
  function cells(text) {
    var out = [];
    for (var i = 0; i < text.length; i++) {
      if (text[i] === '.' && out.length) { out[out.length - 1].dot = true; } else { out.push({ g: text[i] }); }
    }
    return out;
  }

  function display(word) {
    var cs = cells(word), CW = 24;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-1 -1 ' + (cs.length * CW - 1) + ' 34');
    svg.setAttribute('class', 'seg');
    svg.setAttribute('aria-hidden', 'true');
    var parts = cs.map(function (cell, i) {
      var g = document.createElementNS(NS, 'g'), p = {};
      g.setAttribute('transform', 'translate(' + (i * CW + 2) + ' 0) skewX(-6)');
      Object.keys(SEGS).forEach(function (k) {
        var poly = document.createElementNS(NS, 'polygon');
        poly.setAttribute('points', SEGS[k]);
        g.appendChild(poly);
        p[k] = poly;
      });
      var dot = document.createElementNS(NS, 'rect');
      dot.setAttribute('x', 20.4); dot.setAttribute('y', 28.4); dot.setAttribute('width', 2.8); dot.setAttribute('height', 2.8);
      g.appendChild(dot);
      p.dot = dot;
      svg.appendChild(g);
      return { p: p, cell: cell };
    });
    // lit: 'all', 'none', or how many cells of the word show their glyph
    function show(lit) {
      parts.forEach(function (part, i) {
        var on = lit === 'all' ? 'abcdefhijklmpq' : (lit !== 'none' && i < lit ? GLYPHS[part.cell.g] || '' : '');
        Object.keys(SEGS).forEach(function (k) { part.p[k].setAttribute('class', on.indexOf(k) >= 0 ? 'on' : 'off'); });
        part.p.dot.setAttribute('class', (lit === 'all' || (lit !== 'none' && i < lit)) && part.cell.dot ? 'on' : 'off');
      });
    }
    return { svg: svg, show: show, length: cs.length };
  }

  function segment(el) {
    var text = el.dataset.seg;
    var words = text.split(' ').map(display);
    var label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = el.textContent;
    el.textContent = '';
    el.classList.add('seg-wrap');
    words.forEach(function (w) { el.appendChild(w.svg); });
    el.appendChild(label);

    function final() { words.forEach(function (w) { w.show(w.length); }); }
    if (!el.classList.contains('soon') || still.matches) {
      final();
      return;
    }
    // power on: every segment lit, dark, then the letters one by one
    words.forEach(function (w) { w.show('all'); });
    var steps = [], n = 0;
    steps.push(function () { words.forEach(function (w) { w.show('none'); }); });
    words.forEach(function (w) {
      for (var i = 1; i <= w.length; i++) {
        steps.push((function (w, i) { return function () { w.show(i); }; })(w, i));
      }
    });
    var timer = setTimeout(function next() {
      steps[n++]();
      if (n < steps.length) { timer = setTimeout(next, n === 1 ? 260 : 75); } else { el.classList.add('lit'); }
    }, 550);
    settles.push(function () { clearTimeout(timer); final(); el.classList.add('lit'); });
  }

  // ---------- a small waveform that plays in beside each section's label ----------

  function kickerWave(k) {
    var seed = 7;
    for (var c = 0; c < k.textContent.length; c++) { seed = seed * 31 + k.textContent.charCodeAt(c) | 0; }
    var r = rng(seed), bars = 72, svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + bars * 4 + ' 20');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('class', 'kwave');
    svg.setAttribute('aria-hidden', 'true');
    var d = '';
    for (var i = 0; i < bars; i++) {
      var env = Math.sin(Math.PI * (i + 0.5) / bars), beat = i % 8 === 0 ? 1 : 0.55;
      var a = Math.max(0.6, (0.25 + r() * 0.75) * env * beat * 9);
      d += 'M' + (i * 4 + 1) + ' ' + (10 - a).toFixed(1) + 'V' + (10 + a).toFixed(1);
    }
    var path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    k.appendChild(svg);
    k.classList.add('has-wave');
  }

  // ---------- reveals ----------

  function reveals() {
    var els = document.querySelectorAll('.kicker, .spot');
    if (still.matches || !('IntersectionObserver' in window)) { return; }
    document.documentElement.classList.add('reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
    settles.push(function () {
      io.disconnect();
      els.forEach(function (el) { el.classList.add('in'); });
    });
  }

  // ---------- a switch that stops all motion ----------

  function pauser() {
    var btn = document.getElementById('pause'), hero = document.querySelector('.hero');
    if (!btn) { return; }
    if (still.matches) { btn.hidden = true; }
    btn.addEventListener('click', function () {
      paused = !paused;
      btn.setAttribute('aria-pressed', String(paused));
      btn.textContent = paused ? 'Play' : 'Pause';
      hero.classList.toggle('paused', paused);
      document.documentElement.classList.toggle('paused', paused);
      if (paused) { settle(); } else { wake(); }
    });
    // the spinning ring rests while the hero is out of sight
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        hero.classList.toggle('away', !entries[entries.length - 1].isIntersecting);
      }).observe(hero);
    }
  }

  // ---------- the product in view is the one lit in the header ----------

  function wayfinder() {
    var links = document.querySelectorAll('.top nav a[href^="#"]');
    if (!('IntersectionObserver' in window)) { return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) { return; }
        links.forEach(function (a) { a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + e.target.id)); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(function (a) {
      var target = document.querySelector(a.getAttribute('href'));
      if (target) { io.observe(target); }
    });
    var top = document.getElementById('top');      // back at the hero: neither
    if (top) { io.observe(top); }
  }

  // ---------- screens with a row of keys under them ----------

  function switches() {
    document.querySelectorAll('[data-switch]').forEach(function (fig) {
      var img = fig.querySelector('img'), note = fig.querySelector('.note'), keys = fig.querySelectorAll('button[data-src]');
      keys.forEach(function (key) {
        key.addEventListener('click', function () {
          keys.forEach(function (k) { k.setAttribute('aria-pressed', String(k === key)); });
          img.src = key.dataset.src;
          img.alt = key.dataset.alt;
          if (note && key.dataset.note) { note.textContent = key.dataset.note; }
        });
        new Image().src = key.dataset.src;    // tiny files: fetch them now so a switch never blinks
      });
    });
  }

  var waveCanvas = document.getElementById('wave');
  if (waveCanvas) { wave(waveCanvas); }
  var linesCanvas = document.getElementById('lines');
  if (linesCanvas) { lines(linesCanvas); }
  document.querySelectorAll('[data-seg]').forEach(segment);
  document.querySelectorAll('.kicker').forEach(kickerWave);
  reveals();
  switches();
  wayfinder();
  pauser();
  wake();
})();

// ---------- settings: a key per choice, the line below says what it does ----------
(function () {
  var list = document.querySelector('.setlist');
  if (!list) {
    return;
  }
  list.classList.add('live');
  list.querySelectorAll('.keys').forEach(function (keys) {
    var row = keys.closest('tr');
    keys.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) {
        return;
      }
      keys.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      row.querySelectorAll('.what p').forEach(function (p) { p.classList.toggle('on', p.dataset.v === btn.dataset.v); });
    });
  });
})();

// ---------- compare: on a narrow screen one newer player at a time ----------
(function () {
  var list = document.querySelector('.complist');
  if (!list) {
    return;
  }
  var table = list.querySelector('table');
  list.querySelectorAll('.keys button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      list.querySelectorAll('.keys button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      table.dataset.show = btn.dataset.v;
    });
  });
})();
