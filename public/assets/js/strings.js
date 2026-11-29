/* Three strings: a protein backbone, its coordinates along the chain, and their cosine harmonics.
   To show your own structure, put a PDB file next to index.html and name it on the canvas:
   <canvas id="strings" data-structure="structure.pdb" ...> */
(function () {
  'use strict';
  var cv = document.getElementById('strings');
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d');
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var TEAL = [58, 169, 184], BLUE = [36, 96, 167], NAVY = [12, 44, 132];
  var GHOST = '#dcdfe4', SOFT = '#5a5f66', INK = '#000';
  var FONT = '"Fira Sans","Helvetica Neue",Arial,sans-serif';
  var GAP = 0.12;                       /* seconds between the three strings */
  /* three soft mallet notes, G3 B3 D4 */
  var T = { notes: [196.00, 246.94, 293.66], roll: 1.4, lp: [2200, 600, 0.5], att: 0.004, dec: 0.26, wet: 0.16 };

  /* ---------- backbones ---------- */
  function helixBundle() {
    var P = [], n = 19, h, i, k, prev = null;
    for (h = 0; h < 4; h++) {
      var dir = h % 2 ? -1 : 1, a0 = (45 + 90 * h) * Math.PI / 180, pts = [];
      for (i = 0; i < n; i++) {
        var y = (i - (n - 1) / 2) * 1.5 * dir, a = a0 - 0.014 * y, ph = 100 * Math.PI / 180 * (y / 1.5) + h * 1.1;
        pts.push([6.9 * Math.cos(a) + 2.3 * Math.sin(ph), y, 6.9 * Math.sin(a) + 2.3 * Math.cos(ph)]);
      }
      if (prev) {
        var p1 = pts[0], mid = [(prev[0] + p1[0]) * 0.66, prev[1] + 6.5 * (prev[1] > 0 ? 1 : -1), (prev[2] + p1[2]) * 0.66];
        for (k = 1; k <= 4; k++) {
          var u = k / 5, q = 1 - u;
          P.push([q * q * prev[0] + 2 * q * u * mid[0] + u * u * p1[0], q * q * prev[1] + 2 * q * u * mid[1] + u * u * p1[1], q * q * prev[2] + 2 * q * u * mid[2] + u * u * p1[2]]);
        }
      }
      for (i = 0; i < n; i++) P.push(pts[i]);
      prev = pts[n - 1];
    }
    return P;
  }
  function center(P) {
    var m = [0, 0, 0];
    P.forEach(function (p) { m[0] += p[0]; m[1] += p[1]; m[2] += p[2]; });
    return P.map(function (p) { return [p[0] - m[0] / P.length, p[1] - m[1] / P.length, p[2] - m[2] / P.length]; });
  }
  function parsePDB(text) {
    var P = [], chain = null, lines = text.split(/\r?\n/), i, l;
    for (i = 0; i < lines.length; i++) {
      l = lines[i];
      if (l.indexOf('ENDMDL') === 0 && P.length) break;
      if (l.indexOf('ATOM') !== 0 || l.substr(12, 4) !== ' CA ') continue;
      if (l.charAt(16) !== ' ' && l.charAt(16) !== 'A') continue;
      if (chain === null) chain = l.charAt(21);
      if (l.charAt(21) !== chain) break;
      var x = parseFloat(l.substr(30, 8)), y = parseFloat(l.substr(38, 8)), z = parseFloat(l.substr(46, 8));
      if (isFinite(x) && isFinite(y) && isFinite(z)) P.push([x, y, z]);
      if (P.length >= 400) break;
    }
    return P.length >= 24 ? P : null;
  }

  var folds = { helix: { P: center(helixBundle()), label: 'α-helix' } };

  /* ---------- state ---------- */
  var S = null, W = 0, H = 0, dpr = 1, L = null;
  var yaw = 0.62, pitch = 0.3, autoRotate = !reduce, inView = true;
  var t0 = null, sound = true, actx = null, bus = null, trail = [], raf = null, last = 0, drag = null, hover = null, mark = null;

  function setFold(key) {
    var P = folds[key].P, N = P.length, B = [], C = [], M = [], k, i, a, mx = 0, pk = 7, pv = 0, amp = 0, ext = 0;
    for (k = 0; k < N; k++) {
      var row = new Float32Array(N), c = [0, 0, 0];
      for (i = 0; i < N; i++) { row[i] = Math.cos(Math.PI * k * (i + 0.5) / N); for (a = 0; a < 3; a++) c[a] += P[i][a] * row[i]; }
      B.push(row); C.push(c);
      var m = Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]);
      M.push(m);
      if (k > 0 && m > mx) mx = m;
      if (k > 6 && m * k > pv) { pv = m * k; pk = k; }
    }
    for (i = 0; i < N; i++) {
      for (a = 0; a < 3; a++) amp = Math.max(amp, Math.abs(P[i][a]));
      ext = Math.max(ext, Math.sqrt(P[i][0] * P[i][0] + P[i][1] * P[i][1] + P[i][2] * P[i][2]));
    }
    var OS = 6, NF = (N - 1) * OS + 1, F = [];
    for (k = 0; k < N; k++) { var fr = new Float32Array(NF); for (i = 0; i < NF; i++) fr[i] = Math.cos(Math.PI * k * (i / OS + 0.5) / N); F.push(fr); }
    S = { key: key, P: P, N: N, NF: NF, OS: OS, F: F, C: C, M: M, mx: mx, pk: pk, amp: amp, ext: ext, K: N - 1, label: folds[key].label || ((2 * N / pk).toFixed(1) + ' residues') };
    S.full = recon(-1, N - 1);
    t0 = null; trail = [];
  }

  function ring(k, tau) { return tau < 0 ? 0 : 0.3 * Math.exp(-(0.8 + 0.05 * k) * tau) * Math.sin(2 * Math.PI * (0.5 + 0.1 * k) * tau); }

  function recon(tau, K) {
    var N = S.N, n = S.NF, q = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], i, k;
    for (k = 1; k <= K; k++) {
      var s = 2 / N, c = S.C[k], b = S.F[k];
      var c0 = s * c[0] * (1 + ring(k, tau)), c1 = s * c[1] * (1 + ring(k, tau - GAP)), c2 = s * c[2] * (1 + ring(k, tau - 2 * GAP));
      for (i = 0; i < n; i++) { q[0][i] += c0 * b[i]; q[1][i] += c1 * b[i]; q[2][i] += c2 * b[i]; }
    }
    return q;
  }

  /* ---------- layout ---------- */
  function layout() {
    var box = cv.getBoundingClientRect();
    W = Math.max(280, Math.round(box.width));
    var wide = W >= 720;
    if (wide) {
      H = Math.round(Math.max(270, Math.min(370, W * 0.32)));
      L = { wide: true, cx: W * 0.16, cy: H * 0.49, r: Math.min(W * 0.15, H * 0.41), x0: W * 0.39, x1: W - 8,
            rows: [H * 0.12, H * 0.30, H * 0.48], amp: H * 0.07, base: H - 12, maxH: H * 0.27 };
    } else {
      var hs = W * 0.8;
      H = Math.round(hs + W * 0.62 + 24);
      L = { wide: false, cx: W * 0.5, cy: hs * 0.5, r: W * 0.33, x0: 26, x1: W - 6,
            rows: [hs + W * 0.05, hs + W * 0.17, hs + W * 0.29], amp: W * 0.048, base: H - 12, maxH: W * 0.17 };
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function kx(k) { return L.x0 + (k - 1) / (S.N - 2) * (L.x1 - L.x0); }
  function kFromX(x) { return Math.max(2, Math.min(S.N - 1, Math.round(1 + (x - L.x0) / (L.x1 - L.x0) * (S.N - 2)))); }

  /* ---------- drawing ---------- */
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgb(c, al) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (al === undefined ? 1 : al) + ')'; }
  function chainColor(u) { return u < 0.5 ? mix(TEAL, BLUE, u * 2) : mix(BLUE, NAVY, u * 2 - 1); }

  function project(q) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), sc = L.r / S.ext, out = [], i;
    for (i = 0; i < S.NF; i++) {
      var x = q[0][i], y = q[1][i], z = q[2][i], x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      out.push([L.cx + sc * x1, L.cy - sc * (y * cp - z1 * sp), y * sp + z1 * cp]);
    }
    return out;
  }
  function drawStructure(q, cut) {
    var i, sc = L.r / S.ext, k = sc / 6.2;
    if (cut) {
      var gp = project(S.full);
      ctx.beginPath(); ctx.moveTo(gp[0][0], gp[0][1]);
      for (i = 1; i < gp.length; i++) ctx.lineTo(gp[i][0], gp[i][1]);
      ctx.strokeStyle = GHOST; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
    var p = project(q), n = p.length, segs = [];
    for (i = 0; i < n - 1; i++) segs.push([i, (p[i][2] + p[i + 1][2]) / 2]);
    segs.sort(function (a, b) { return a[1] - b[1]; });
    for (i = 0; i < segs.length; i++) {
      var j = segs[i][0], zn = Math.max(0, Math.min(1, 0.5 + segs[i][1] / (2.1 * S.ext)));
      var w = (1.5 + 3.0 * zn) * k, col = mix(chainColor(j / (n - 1)), [255, 255, 255], 0.6 * (1 - zn) * (1 - zn));
      ctx.beginPath(); ctx.moveTo(p[j][0], p[j][1]); ctx.lineTo(p[j + 1][0], p[j + 1][1]);
      ctx.lineCap = 'butt'; ctx.strokeStyle = '#fff'; ctx.lineWidth = w + 3.4 * k; ctx.stroke();
      ctx.lineCap = 'round'; ctx.strokeStyle = rgb(col); ctx.lineWidth = w; ctx.stroke();
    }
    if (mark !== null) {
      var mi = Math.round(mark * (n - 1)), mc = chainColor(mark);
      ctx.beginPath(); ctx.arc(p[mi][0], p[mi][1], 6.5 * k, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.beginPath(); ctx.arc(p[mi][0], p[mi][1], 4.2 * k, 0, 2 * Math.PI); ctx.fillStyle = rgb(mc); ctx.fill();
    }
  }
  function stringPath(arr, row, g) {
    var n = S.NF, i;
    ctx.beginPath();
    for (i = 0; i < n; i++) {
      var x = L.x0 + i / (n - 1) * (L.x1 - L.x0), y = row - g * arr[i];
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
  }
  function drawStrings(q, cut) {
    var g = L.amp / S.amp, a, t, grad = ctx.createLinearGradient(L.x0, 0, L.x1, 0);
    grad.addColorStop(0, rgb(TEAL)); grad.addColorStop(0.5, rgb(BLUE)); grad.addColorStop(1, rgb(NAVY));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (a = 0; a < 3; a++) {
      if (cut) { stringPath(S.full[a], L.rows[a], g); ctx.strokeStyle = GHOST; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.strokeStyle = grad;
      for (t = 0; t < trail.length; t++) {
        stringPath(trail[t][a], L.rows[a], g);
        ctx.globalAlpha = 0.05 + 0.13 * t / trail.length; ctx.lineWidth = 1.6; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      stringPath(q[a], L.rows[a], g);
      ctx.lineWidth = 2; ctx.stroke();
    }
    if (mark !== null) {
      var mx = L.x0 + mark * (L.x1 - L.x0), mi = Math.round(mark * (S.NF - 1));
      ctx.beginPath(); ctx.moveTo(mx, L.rows[0] - L.amp * 1.5); ctx.lineTo(mx, L.rows[2] + L.amp * 1.5);
      ctx.strokeStyle = GHOST; ctx.lineWidth = 1; ctx.stroke();
      for (a = 0; a < 3; a++) {
        var my = L.rows[a] - g * q[a][mi];
        ctx.beginPath(); ctx.arc(mx, my, 5.5, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.beginPath(); ctx.arc(mx, my, 3.5, 0, 2 * Math.PI); ctx.fillStyle = rgb(chainColor(mark)); ctx.fill();
      }
    }
    ctx.font = 'italic 16px ' + FONT; ctx.fillStyle = SOFT; ctx.textBaseline = 'middle';
    ctx.textAlign = L.wide ? 'right' : 'left';
    ['x', 'y', 'z'].forEach(function (s, a) { ctx.fillText(s, L.wide ? L.x0 - 16 : 4, L.rows[a]); });
  }
  function barH(k, tau) { return (3 + L.maxH * Math.sqrt(S.M[k] / S.mx)) * (1 + 0.8 * ring(k, tau)); }
  function drawSpectrum(tau) {
    var N = S.N, sp = (L.x1 - L.x0) / (N - 2), bw = Math.max(1.5, Math.min(4, sp * 0.42)), k;
    ctx.lineCap = 'round'; ctx.lineWidth = bw;
    for (k = 1; k < N; k++) {
      ctx.beginPath(); ctx.moveTo(kx(k), L.base); ctx.lineTo(kx(k), L.base - barH(k, k <= S.K ? tau : -1));
      ctx.strokeStyle = k <= S.K ? rgb(NAVY) : GHOST; ctx.stroke();
    }
    ctx.font = '13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = S.pk <= S.K ? INK : '#9aa0a8';
    var lx = Math.max(L.x0 + 30, Math.min(L.x1 - 34, kx(S.pk)));
    ctx.fillText(S.label, lx, L.base - barH(S.pk, -1) - 9);
    var hx = Math.min(L.x1 + 3, kx(S.K) + sp / 2), top = L.base - L.maxH - 12, on = hover === 'cut' || (drag && drag.kind === 'cut');
    ctx.beginPath(); ctx.moveTo(hx, L.base + 5); ctx.lineTo(hx, top);
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.lineCap = 'butt'; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx, top, on ? 6 : 4.5, 0, 2 * Math.PI); ctx.fillStyle = INK; ctx.fill();
  }
  function draw(now) {
    var tau = t0 === null ? -1 : (now - t0) / 1000, cut = S.K < S.N - 1, q = recon(tau, S.K);
    if (tau >= 0 && !reduce) { trail.push(q); if (trail.length > 6) trail.shift(); } else trail = [];
    ctx.clearRect(0, 0, W, H);
    drawSpectrum(tau);
    drawStrings(q, cut);
    drawStructure(q, cut);
  }

  /* ---------- loop ---------- */
  function frame(now) {
    raf = null;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (t0 !== null && now - t0 > 4100) { t0 = null; trail = []; }
    var spinning = autoRotate && inView && !drag && !document.hidden;
    if (spinning) yaw += dt * 2 * Math.PI / 110;
    draw(now);
    if (t0 !== null || spinning || trail.length) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  /* ---------- sound ---------- */
  function room(ctx) {
    var len = Math.floor(ctx.sampleRate * 1.7), buf = ctx.createBuffer(2, len, ctx.sampleRate), ch, i;
    for (ch = 0; ch < 2; ch++) { var d = buf.getChannelData(ch); for (i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    return buf;
  }
  function wave(ctx, a, K) {
    var PART = 24, re = new Float32Array(PART + 1), im = new Float32Array(PART + 1), k, p, mx = 0;
    for (k = 1; k <= K; k++) { p = Math.min(PART, 1 + Math.floor((k - 1) / (S.N - 1) * PART)); im[p] += S.C[k][a] * S.C[k][a]; }
    for (p = 1; p <= PART; p++) { im[p] = Math.sqrt(im[p]); if (im[p] > mx) mx = im[p]; }
    for (p = 1; p <= PART; p++) im[p] = Math.pow(im[p] / (mx || 1), 0.5) / Math.pow(p, T.roll);
    return ctx.createPeriodicWave(re, im);
  }
  function voice(ctx, out, a, K, when) {
    var osc = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    osc.setPeriodicWave(wave(ctx, a, K)); osc.frequency.value = T.notes[a];
    lp.type = 'lowpass'; lp.Q.value = 0.6;
    var dark = 0.3 + 0.7 * K / (S.N - 1); /* fewer harmonics kept, darker tone */
    lp.frequency.setValueAtTime(T.lp[0] * dark, when); lp.frequency.exponentialRampToValueAtTime(T.lp[1] * dark, when + T.lp[2]);
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.26, when + T.att); g.gain.setTargetAtTime(0, when + T.att, T.dec);
    osc.connect(lp); lp.connect(g); g.connect(out);
    osc.start(when); osc.stop(when + 3.2);
  }
  function mixer(ctx) {
    var input = ctx.createGain(), comp = ctx.createDynamicsCompressor(), conv = ctx.createConvolver(), wet = ctx.createGain();
    conv.buffer = room(ctx); wet.gain.value = T.wet; input.wet = wet;
    input.connect(comp); input.connect(conv); conv.connect(wet); wet.connect(comp); comp.connect(ctx.destination);
    return input;
  }
  function play() {
    if (!sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext, a;
      if (!AC) return;
      if (!actx) { actx = new AC(); bus = mixer(actx); }
      if (actx.state === 'suspended') actx.resume();
      bus.wet.gain.value = T.wet;
      for (a = 0; a < 3; a++) voice(actx, bus, a, S.K, actx.currentTime + 0.02 + a * GAP);
    } catch (e) { /* no audio here; the picture still rings */ }
  }
  function pluck(silent) {
    t0 = performance.now(); last = t0; if (!silent) play(); kick();
    var b = document.getElementById('pluck');
    if (b && !reduce) { b.classList.remove('ringing'); void b.offsetWidth; b.classList.add('ringing'); }
  }

  /* ---------- input ---------- */
  function pos(e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
  function zone(p) {
    if (p[1] > L.base - L.maxH - 22 && p[0] > L.x0 - 12) return 'cut';
    if (L.wide ? p[0] < L.x0 - 34 : p[1] < L.cy + L.r) return 'rot';
    return 'pluck';
  }
  cv.addEventListener('pointerdown', function (e) {
    var p = pos(e), z = zone(p);
    drag = { kind: z, x: p[0], y: p[1], moved: false };
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    if (z === 'cut') { S.K = kFromX(p[0]); kick(); }
  });
  cv.addEventListener('pointermove', function (e) {
    var p = pos(e);
    if (!drag) {
      var z = zone(p), m = z === 'pluck' && e.pointerType !== 'touch' ? Math.max(0, Math.min(1, (p[0] - L.x0) / (L.x1 - L.x0))) : null;
      if (z !== hover || m !== mark) { hover = z; mark = m; cv.style.cursor = z === 'cut' ? 'ew-resize' : z === 'rot' ? 'grab' : 'pointer'; kick(); }
      return;
    }
    if (Math.abs(p[0] - drag.x) + Math.abs(p[1] - drag.y) > 4) drag.moved = true;
    if (drag.kind === 'cut') { S.K = kFromX(p[0]); kick(); }
    else if (drag.kind === 'rot' && drag.moved) {
      yaw += (p[0] - drag.x) * 0.011; pitch = Math.max(-1.3, Math.min(1.3, pitch + (p[1] - drag.y) * 0.011));
      drag.x = p[0]; drag.y = p[1]; autoRotate = false; kick();
    }
  });
  function release() {
    if (!drag) return;
    var d = drag; drag = null;
    if (d.kind !== 'cut' && !d.moved) pluck(); else kick();
  }
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', function () { drag = null; });
  cv.addEventListener('pointerleave', function () { if (!drag) { hover = null; mark = null; kick(); } });
  cv.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pluck(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      S.K = Math.max(2, Math.min(S.N - 1, S.K + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 8 : 1))); kick();
    }
  });

  var bPluck = document.getElementById('pluck'), bMute = document.getElementById('mute');
  if (bPluck) bPluck.addEventListener('click', function () { pluck(); });
  if (bMute) bMute.addEventListener('click', function () {
    sound = !sound;
    bMute.setAttribute('aria-pressed', sound ? 'true' : 'false');
    bMute.title = sound ? 'Sound is on' : 'Sound is off';
  });

  /* ---------- start ---------- */
  setFold('helix');
  layout(); draw(performance.now());
  if (window.ResizeObserver) new ResizeObserver(function () { var w = Math.round(cv.getBoundingClientRect().width); if (w !== W) { layout(); kick(); } }).observe(cv);
  else window.addEventListener('resize', function () { layout(); kick(); });
  if (window.IntersectionObserver) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) { last = performance.now(); kick(); } }).observe(cv);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(kick);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { last = performance.now(); kick(); } });
  if (!reduce) setTimeout(function () { pluck(true); }, 900);
  last = performance.now(); kick();

  var src = cv.getAttribute('data-structure');
  if (src) fetch(src).then(function (r) { return r.ok ? r.text() : null; }).then(function (text) {
    var P = text && parsePDB(text);
    if (!P) return;
    folds.helix = { P: center(P), label: null };
    if (S.key === 'helix') { setFold('helix'); kick(); }
  }).catch(function () {});
})();
