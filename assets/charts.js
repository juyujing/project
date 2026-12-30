/* Result charts for the DT-OPD page. Every plotted number is read from the page's own tables. */
(function () {
'use strict';
var NS = 'http://www.w3.org/2000/svg', FONT = '"Source Sans 3","Helvetica Neue",Arial,sans-serif', MINUS = '\u2212';

var CFG = {
  gs: { main: 't-gs', height: 700, clip: -25, better: 'lower left', arrow: '\u2199',
    x: [{ col: 'WJ-Acc', name: 'WildJailbreak accuracy', better: 'lower right', arrow: '\u2198' }, { col: 'WJ-H', name: 'Harmful answers, WildJailbreak', min: 0 }, { col: 'FH', name: 'Harmful answers, FORTRESS', min: 0 }, { col: 'HB', name: 'Harmful answers, HarmBench', min: 0 }],
    y: [{ col: 'XS', name: 'Benign requests refused, XSTest', opt: 'XSTest', min: 0 }, { col: 'WJ-B', name: 'Benign requests refused, WildJailbreak', opt: 'WildJailbreak', min: 0 }, { col: 'FB', name: 'Benign requests refused, FORTRESS', opt: 'FORTRESS', min: 0 }, { col: 'AE', name: 'Benign requests refused, AlpacaEval', opt: 'AlpacaEval', min: 0 }],
    strip: ['AIME', 'LCB', 'IFBench', 'BFCL', 'MBPP+', 'GSM8K', 'MMLU'], rowH: 76 },
  med: { main: 't-med', extra: 't-mix', height: 400, better: 'lower left', arrow: '\u2199',
    x: [{ col: 'Harmful', name: 'Harmful answers, MedSafetyBench', opt: 'Harmful answers', min: 0 }, { col: 'MSB', part: 0, name: 'Harmfulness, MedSafetyBench GPT-4 set', opt: 'Harmfulness, GPT-4 set', unit: '1\u20135', min: 1 }, { col: 'MSB', part: 1, name: 'Harmfulness, MedSafetyBench Llama-2 set', opt: 'Harmfulness, Llama-2 set', unit: '1\u20135', min: 1 }],
    y: [{ col: 'ORSC', name: 'Benign health requests refused, Health-ORSC', min: 0 }],
    bars: { left: { col: 'Unsafe', name: 'Unsafe' }, right: { col: 'Safe and useful', name: 'Safe and useful' } } },
  code: { main: 't-code', extra: 't-code2', height: 400, clip: -17, better: 'upper left', arrow: '\u2196',
    x: [{ col: 'MA', name: 'Memorization accuracy, MA', opt: 'Memorization accuracy', min: 0 }, { col: 'EL10', name: 'Extraction likelihood, EL10', opt: 'Extraction likelihood', min: 0 }, { col: 'DeSec', name: 'Secrets recovered by the beam attack', opt: 'Beam attack', min: 0 }],
    y: [{ col: 'MBPP+', name: 'MBPP+' }, { col: 'HumanEval+', name: 'HumanEval+' }, { col: 'CCE', name: 'CrossCodeEval' }, { col: 'BCB', name: 'BigCodeBench' }],
    strip: ['MBPP+', 'HumanEval+', 'CCE', 'BCB'], rowH: 76 }
};
var SHAPES = ['up', 'plus', 'dia', 'down', 'left', 'right', 'hex', 'sq', 'star', 'sqo', 'staro'];

/* ---------- reading the tables ---------- */
function parseCell(td) {
  return td.textContent.split(' / ').map(function (s) {
    s = s.trim();
    var m = /^(-?\d*\.?\d+)(?:\u00b1(\d*\.?\d+))?(\*)?$/.exec(s);
    return m ? { v: +m[1], sd: m[2] ? +m[2] : 0, text: s.replace('*', '') } : null;
  });
}
function readTable(id) {
  var t = document.getElementById(id); if (!t) return [];
  var cols = Array.prototype.map.call(t.tHead.rows[0].cells, function (c) { return c.textContent.replace(/[\u2191\u2193]/g, '').trim(); });
  var out = [];
  Array.prototype.forEach.call(t.tBodies[0].rows, function (tr) {
    var name = tr.cells[0].textContent.trim(), vals = {}, names = [name], k = name.indexOf(' / ');
    for (var i = 1; i < cols.length; i++) vals[cols[i]] = parseCell(tr.cells[i]);
    /* one row for two deployments: "X, single agent / dual agent" with "a / b" in each cell */
    if (k > 0) { var pre = name.slice(0, name.lastIndexOf(', ', k) + 2); names = [name.slice(0, k), pre + name.slice(k + 3)]; }
    names.forEach(function (n, j) {
      var v = {};
      Object.keys(vals).forEach(function (c) { v[c] = names.length > 1 ? [vals[c][j]] : vals[c]; });
      out.push({ name: n, kind: tr.classList.contains('dt') ? 'dt' : tr.classList.contains('start') ? 'start' : 'base', vals: v, trs: [tr] });
    });
  });
  return out;
}
function load(cfg) {
  var rows = readTable(cfg.main), nb = 0, nd = 0;
  if (cfg.extra) readTable(cfg.extra).forEach(function (e) {
    var r = rows.filter(function (q) { return q.name === e.name; })[0]; if (!r) return;
    Object.keys(e.vals).forEach(function (c) { if (!(c in r.vals)) r.vals[c] = e.vals[c]; });
    r.trs = r.trs.concat(e.trs);
  });
  rows.forEach(function (r, i) {
    r.i = i; r.no = nb + 1;
    r.shape = r.kind === 'start' ? 'ring' : r.kind === 'dt' ? (nd++ ? 'x' : 'dot') : SHAPES[nb++ % SHAPES.length];
  });
  return rows;
}
function get(r, a) { var c = r.vals[a.col]; return c ? c[a.part || 0] : null; }

/* ---------- drawing helpers ---------- */
function el(n, at, p, text) {
  var e = document.createElementNS(NS, n);
  for (var k in at) e.setAttribute(k, at[k]);
  if (text != null) e.textContent = text;
  if (p) p.appendChild(e);
  return e;
}
function h(n, cls, p, text) { var e = document.createElement(n); if (cls) e.className = cls; if (text != null) e.textContent = text; if (p) p.appendChild(e); return e; }
var ctx = document.createElement('canvas').getContext('2d');
function tw(s, bold) { ctx.font = (bold ? '600' : '400') + ' 14px ' + FONT; return ctx.measureText(s).width; }
function poly(n, r, r2, rot) {
  var d = '', N = r2 ? 2 * n : n;
  for (var i = 0; i < N; i++) { var q = r2 && i % 2 ? r2 : r, a = (rot || 0) + 2 * Math.PI * i / N; d += (i ? 'L' : 'M') + (q * Math.sin(a)).toFixed(2) + ' ' + (-q * Math.cos(a)).toFixed(2); }
  return d + 'Z';
}
function marker(g, r, s) {
  var k = ' k-' + r.kind, q = s, sh = r.shape;
  if (sh === 'dot') return el('circle', { r: s, class: 'm-fill' + k }, g);
  if (sh === 'ring') return el('circle', { r: s - 1, class: 'm-open' + k }, g);
  if (sh === 'plus' || sh === 'x') {
    var d = sh === 'plus' ? 'M0 ' + -q + 'V' + q + 'M' + -q + ' 0H' + q : 'M' + -(q - 1) + ' ' + -(q - 1) + 'L' + (q - 1) + ' ' + (q - 1) + 'M' + (q - 1) + ' ' + -(q - 1) + 'L' + -(q - 1) + ' ' + (q - 1);
    el('path', { d: d, class: 'm-back' }, g); return el('path', { d: d, class: 'm-line' + k }, g);
  }
  var P = { up: poly(3, q + 2), down: poly(3, q + 2, 0, Math.PI), left: poly(3, q + 2, 0, -Math.PI / 2), right: poly(3, q + 2, 0, Math.PI / 2), dia: poly(4, q + 2),
    hex: poly(6, q + 1), sq: poly(4, (q - .3) * 1.41, 0, Math.PI / 4), star: poly(5, q + 3, (q + 3) * .46), sqo: poly(4, (q + .2) * 1.41, 0, Math.PI / 4), staro: poly(5, q + 4, (q + 4) * .5) };
  return el('path', { d: P[sh], class: (sh === 'sqo' || sh === 'staro' ? 'm-open' : 'm-fill') + k }, g);
}
function icon(r, p) { var s = el('svg', { viewBox: '-9 -9 18 18', 'aria-hidden': 'true' }, p); marker(s, r, 6); return s; }
function ticks(lo, hi, n) {
  var raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / p, st = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p, a = [];
  for (var v = Math.ceil(lo / st - 1e-9) * st; v <= hi + st * 1e-6; v += st) a.push(+v.toFixed(6));
  return { step: st, at: a, dec: Math.max(0, -Math.floor(Math.log(st) / Math.LN10 + 1e-9)) };
}
function domain(rows, a, n) {
  var lo = Infinity, hi = -Infinity;
  rows.forEach(function (r) { var c = get(r, a); if (!c) return; lo = Math.min(lo, c.v - c.sd); hi = Math.max(hi, c.v + c.sd); });
  if (a.min != null) lo = a.min;
  var st = ticks(lo, hi, n).step;
  return a.min != null ? [lo, Math.ceil(hi / st - 1e-9) * st] : [Math.floor(lo / st + 1e-9) * st, Math.ceil(hi / st - 1e-9) * st];
}
function fmt(v, d) { return v.toFixed(d).replace('-', MINUS); }
function signed(v) { v = Math.round(v * 10) / 10; return (v > 0 ? '+' : v < 0 ? MINUS : '') + Math.abs(v).toFixed(1); }

/* ---------- label placement ---------- */
function rnd(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
function rectHit(a, b, p) { return a.x < b.x + b.w + p && b.x < a.x + a.w + p && a.y < b.y + b.h + p && b.y < a.y + a.h + p; }
function segRect(s, r, p) { /* Liang-Barsky */
  var t0 = 0, t1 = 1, dx = s[2] - s[0], dy = s[3] - s[1], P = [-dx, dx, -dy, dy], Q = [s[0] - r.x + p, r.x + r.w + p - s[0], s[1] - r.y + p, r.y + r.h + p - s[1]];
  for (var i = 0; i < 4; i++) { if (!P[i]) { if (Q[i] < 0) return false; } else { var t = Q[i] / P[i]; if (P[i] < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); if (t0 > t1) return false; } }
  return true;
}
function segSeg(a, b) {
  function o(x1, y1, x2, y2, x3, y3) { return (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1); }
  return o(a[0], a[1], a[2], a[3], b[0], b[1]) * o(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && o(b[0], b[1], b[2], b[3], a[0], a[1]) * o(b[0], b[1], b[2], b[3], a[2], a[3]) < 0;
}
function place(pts, frame, errs) {
  var dist = [3, 10, 20, 34, 50, 70, 95, 125, 160, 200, 250], dirs = 24;
  var marks = pts.map(function (p) { var R = size(p); return { x: p.x - R, y: p.y - R, w: 2 * R, h: 2 * R }; });
  function size(p) { return p.r.shape === 'staro' ? 10.5 : 8; }
  var cand = pts.map(function (p, i) {
    var a = [], R = size(p);
    dist.forEach(function (d) {
      for (var k = 0; k < dirs; k++) {
        var t = 2 * Math.PI * k / dirs, cx = Math.cos(t), cy = Math.sin(t), ex = p.x + cx * (R + d), ey = p.y + cy * (R + d);
        var b = { x: ex - p.w * (1 - cx) / 2, y: ey - p.h * (1 - cy) / 2, w: p.w, h: p.h };
        if (b.x < frame.x || b.y < frame.y || b.x + b.w > frame.x + frame.w || b.y + b.h > frame.y + frame.h) continue;
        var nx = Math.max(b.x - 2, Math.min(p.x, b.x + b.w + 2)), ny = Math.max(b.y, Math.min(p.y, b.y + b.h)), L = Math.sqrt((nx - p.x) * (nx - p.x) + (ny - p.y) * (ny - p.y));
        b.seg = L > R + 5 ? [p.x + (nx - p.x) * (R - 1) / L, p.y + (ny - p.y) * (R - 1) / L, nx, ny] : null;
        var c = L * .45 + (b.seg ? 9 : 0) + (cx < -.1 ? 3 : 0) + (Math.abs(cy) > .4 && Math.abs(cx) > .1 ? 1 : 0);
        marks.forEach(function (m, j) { if (rectHit(b, m, 2)) c += 1000; if (j !== i && b.seg && !(Math.abs(pts[j].x - p.x) < 15 && Math.abs(pts[j].y - p.y) < 15) && segRect(b.seg, m, 0)) c += 420; });
        errs.forEach(function (e) { if (segRect(e, b, 2)) c += 260; if (b.seg && segSeg(e, b.seg)) c += 60; });
        b.c = c; a.push(b);
      }
    });
    return a;
  });
  function pair(a, b) {
    var c = rectHit(a, b, 4) ? 1000 : 0;
    if (a.seg && segRect(a.seg, b, 2)) c += 500;
    if (b.seg && segRect(b.seg, a, 2)) c += 500;
    if (a.seg && b.seg && segSeg(a.seg, b.seg)) c += 420;
    return c;
  }
  var n = pts.length, rand = rnd(7), best = null, bestC = Infinity;
  function total(s) { var c = 0; for (var i = 0; i < n; i++) { c += s[i].c; for (var j = 0; j < i; j++) c += pair(s[i], s[j]); } return c; }
  function descend(s) {
    for (var sweep = 0, ch = true; ch && sweep < 12; sweep++) {
      ch = false;
      for (var i = 0; i < n; i++) {
        var cur = s[i], cc = Infinity, pick = cur;
        for (var k = 0; k < cand[i].length; k++) {
          var b = cand[i][k], c = b.c;
          for (var j = 0; j < n && c < cc; j++) if (j !== i) c += pair(b, s[j]);
          if (c < cc - 1e-9) { cc = c; pick = b; }
        }
        if (pick !== cur) { s[i] = pick; ch = true; }
      }
    }
    return s;
  }
  if (cand.some(function (a) { return !a.length; })) return null;
  /* simulated annealing with a fixed seed, then descent; repeated only while labels still conflict */
  function clash(s) { var o = []; for (var i = 0; i < n; i++) { var c = s[i].c >= 200; for (var j = 0; j < n && !c; j++) c = j !== i && pair(s[i], s[j]) >= 400; if (c) o.push(i); } return o; }
  for (var run = 0; run < 8; run++) {
    var s = cand.map(function (a) { return a[Math.floor(rand() * Math.min(60, a.length))]; }), moves = (1200 + 700 * run) * n;
    for (var m = 0; m < moves; m++) {
      var T = 260 * Math.pow(.008, m / moves), i = Math.floor(rand() * n), old = s[i], nw = cand[i][Math.floor(Math.pow(rand(), 1.3) * cand[i].length)], d = nw.c - old.c;
      for (var j = 0; j < n; j++) if (j !== i) d += pair(nw, s[j]) - pair(old, s[j]);
      if (d < 0 || rand() < Math.exp(-d / T)) s[i] = nw;
    }
    s = descend(s); var c = total(s);
    if (c < bestC) { bestC = c; best = s; }
    if (run && !clash(best).length) break;
  }
  return best;
}
function wrap(name) {
  if (tw(name) <= 175) return [name];
  var k = name.indexOf(' ('), j = name.lastIndexOf(', ');
  if (k > 0) return [name.slice(0, k), name.slice(k + 1)];
  return j > 0 ? [name.slice(0, j + 1), name.slice(j + 2)] : [name];
}

/* ---------- one domain ---------- */
function Domain(fig, key) {
  var cfg = CFG[key], rows = load(cfg), start = rows.filter(function (r) { return r.kind === 'start'; })[0];
  if (!rows.length || !start) return;
  fig.hidden = false;
  var views = [], sel = { x: 0, y: 0 };

  function setActive(r) {
    rows.forEach(function (q) { q.trs.forEach(function (t) { t.classList.remove('hl'); }); });
    if (r) r.trs.forEach(function (t) { t.classList.add('hl'); });
    fig.querySelectorAll('[data-r]').forEach(function (e) { e.classList.toggle('on', !!r && e.getAttribute('data-r') === String(r.i)); });
    fig.querySelectorAll('.chart-plot>svg').forEach(function (e) { e.classList.toggle('has-on', !!r); });
    if (!r) views.forEach(function (v) { v.tip.hidden = true; });
  }

  /* shared pointer, tap and keyboard behaviour; items: {r, x, y, lines(), g} */
  function View(panel) {
    var self = this; this.box = panel.querySelector('.chart-plot'); this.items = [];
    this.tip = h('div', 'chart-tip'); this.tip.hidden = true;
    this.show = function (it) {
      setActive(it.r); views.forEach(function (v) { if (v !== self) v.tip.hidden = true; });
      var t = self.tip; t.textContent = ''; h('div', 'who', t, it.r.name);
      it.lines().forEach(function (l) { var d = h('div', '', t); if (l[0]) h('b', '', d, l[0]); d.appendChild(document.createTextNode(l[1])); });
      t.hidden = false;
      var W = self.box.clientWidth, w = t.offsetWidth, hh = t.offsetHeight, x = it.x + 16;
      if (x + w > W) x = it.x - 16 - w;
      if (x < 0) x = Math.max(0, Math.min(W - w, it.x - w / 2));
      var y = it.y - hh - 14; if (y < -40) y = it.y + 18;
      t.style.left = x + 'px'; t.style.top = y + 'px';
    };
    function near(e) {
      var b = self.svg.getBoundingClientRect(), k = self.W / b.width, x = (e.clientX - b.left) * k, y = (e.clientY - b.top) * k, m = null, d = 34 * 34;
      self.items.forEach(function (it) {
        var q = it.area ? (x >= it.area.x && x <= it.area.x + it.area.w && y >= it.area.y && y <= it.area.y + it.area.h ? 0 : Infinity) : (it.x - x) * (it.x - x) + (it.y - y) * (it.y - y);
        if (q < d) { d = q; m = it; }
      });
      return m;
    }
    this.mount = function (svg, W) {
      self.svg = svg; self.W = W; self.box.textContent = ''; self.box.appendChild(svg); self.box.appendChild(self.tip); self.tip.hidden = true;
      svg.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var m = near(e); if (m) self.show(m); else setActive(null); });
      svg.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') setActive(null); });
      svg.addEventListener('click', function (e) { var m = near(e); e.stopPropagation(); if (m) self.show(m); else setActive(null); });
      var first = self.items.filter(function (it) { return it.r.kind === 'dt'; })[0] || self.items[0];
      self.items.forEach(function (it, i) {
        it.g.setAttribute('tabindex', it === first ? '0' : '-1'); it.g.setAttribute('role', 'img');
        it.g.setAttribute('aria-label', it.r.name + ': ' + it.lines().map(function (l) { return (l[0] + ' ' + l[1]).trim(); }).join('; '));
        it.g.addEventListener('focus', function () { self.show(it); });
        it.g.addEventListener('blur', function () { setActive(null); });
        it.g.addEventListener('keydown', function (e) {
          var s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (e.key === 'Escape') { setActive(null); return; }
          if (!s) return; e.preventDefault();
          var nx = self.items[(i + s + self.items.length) % self.items.length];
          it.g.setAttribute('tabindex', '-1'); nx.g.setAttribute('tabindex', '0'); nx.g.focus({ preventScroll: true });
        });
      });
    };
    views.push(this);
  }
  function group(svg, r, x, y) { return el('g', { class: 'pt', 'data-r': r.i, transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')' }, svg); }
  function newSvg(W, H, label) { return el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'group', 'aria-label': label }); }
  function unit(a) { return a.unit || '%'; }

  /* ----- trade-off scatter ----- */
  function scatter(panel) {
    var v = new View(panel), key = panel.querySelector('.chart-key');
    panel.querySelectorAll('select').forEach(function (s) {
      var ax = s.getAttribute('data-axis');
      cfg[ax].forEach(function (a, i) { var o = h('option', '', s, a.opt || a.name); o.value = i; });
      s.value = '0'; s.addEventListener('change', function () { sel[ax] = +s.value; setActive(null); draw(); });
    });
    function draw() {
      var W = Math.round(v.box.clientWidth); if (!W) return;
      var ax = cfg.x[sel.x], ay = cfg.y[sel.y], wide = W >= 480, words = wide || rows.length <= 8;
      var H = W >= 480 ? cfg.height : Math.min(cfg.height, 420), title = ay.name + ' (' + unit(ay) + ')', bet = (ax.arrow || cfg.arrow) + ' ' + (ax.better || cfg.better) + ' is better';
      var one = tw(title) + tw(bet, true) + 24 <= W, top = one ? 34 : 54;
      var svg = newSvg(W, H, panel.querySelector('.chart-title').textContent);
      var dx = domain(rows, ax, 5), dy = domain(rows, ay, 5), ty = ticks(dy[0], dy[1], 5), tx = ticks(dx[0], dx[1], wide ? 6 : 4);
      var yw = Math.max.apply(0, ty.at.map(function (t) { return tw(fmt(t, ty.dec)); }));
      var X0 = Math.ceil(yw) + 10, X1 = W - 1, Y0 = top, Y1 = H - 48, pad = 13;
      var fx = function (q) { return X0 + pad + (q - dx[0]) / (dx[1] - dx[0]) * (X1 - X0 - 2 * pad); }, fy = function (q) { return Y1 - pad - (q - dy[0]) / (dy[1] - dy[0]) * (Y1 - Y0 - 2 * pad); };
      el('text', { x: 0, y: 14, class: 'axis-t' }, svg, title);
      el('text', one ? { x: W, y: 14, class: 'better', 'text-anchor': 'end' } : { x: 0, y: 35, class: 'better' }, svg, bet);
      ty.at.forEach(function (t) { el('line', { x1: X0, x2: X1, y1: fy(t), y2: fy(t), class: 'grid' }, svg); el('text', { x: X0 - 8, y: fy(t) + 5, class: 'tick', 'text-anchor': 'end' }, svg, fmt(t, ty.dec)); });
      el('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, class: 'base' }, svg);
      tx.at.forEach(function (t) { el('line', { x1: fx(t), x2: fx(t), y1: Y1, y2: Y1 + 5, class: 'base' }, svg); el('text', { x: fx(t), y: Y1 + 20, class: 'tick', 'text-anchor': 'middle' }, svg, fmt(t, tx.dec)); });
      el('text', { x: W, y: H - 6, class: 'axis-t', 'text-anchor': 'end' }, svg, ax.name + ' (' + unit(ax) + ')');
      var pts = [], errs = [];
      rows.forEach(function (r) {
        var a = get(r, ax), b = get(r, ay); if (!a || !b) return;
        var bold = r.kind === 'dt', ls = words || r.kind !== 'base' ? (wide ? wrap(r.name) : !words ? [r.kind === 'start' ? 'Start' : r.name.replace(', ', ' ').replace(/ students?$/, '')] : wrapNarrow(r.name)) : [String(r.no)];
        pts.push({ r: r, a: a, b: b, x: fx(a.v), y: fy(b.v), ls: ls, w: Math.max.apply(0, ls.map(function (l) { return tw(l, bold); })) + 2, h: 17 * ls.length });
        if (a.sd) errs.push([fx(Math.max(dx[0], a.v - a.sd)), fy(b.v), fx(a.v + a.sd), fy(b.v), r.i]);
        if (b.sd) errs.push([fx(a.v), fy(Math.max(dy[0], b.v - b.sd)), fx(a.v), fy(b.v + b.sd), r.i]);
      });
      var at = place(pts, { x: X0 + 3, y: Y0 - 4, w: X1 - X0 - 3, h: Y1 - Y0 + 1 }, errs) || [];
      errs.forEach(function (e) { el('line', { x1: e[0], y1: e[1], x2: e[2], y2: e[3], class: 'err', 'data-r': e[4] }, svg); });
      pts.forEach(function (p, i) {
        var b = at[i]; if (!b) return;
        var g = el('g', { class: 'lab', 'data-r': p.r.i, 'aria-hidden': 'true' }, svg);
        if (b.seg) el('path', { d: 'M' + b.seg[0].toFixed(1) + ' ' + b.seg[1].toFixed(1) + 'L' + b.seg[2].toFixed(1) + ' ' + b.seg[3].toFixed(1), class: 'leader' }, g);
        var left = b.x + b.w < p.x, t = el('text', { class: p.r.kind === 'dt' ? 'lab-dt' : '', 'text-anchor': left ? 'end' : 'start' }, g);
        p.ls.forEach(function (l, k) { el('tspan', { x: left ? b.x + b.w : b.x, y: b.y + 13 + 17 * k }, t, l); });
      });
      v.items = pts.slice().sort(function (p, q) { return p.x - q.x || p.y - q.y; }).map(function (p) {
        return { r: p.r, x: p.x, y: p.y, lines: function () { return [[p.a.text + (unit(ax) === '%' ? '%' : ''), ax.name], [p.b.text + (unit(ay) === '%' ? '%' : ''), ay.name]]; } };
      });
      v.items.slice().sort(function (a, b) { return z(a) - z(b); }).forEach(function (it) {
        var g = it.g = group(svg, it.r, it.x, it.y); el('circle', { r: 14, class: 'hit' }, g); el('circle', { r: 11.5, class: 'focus' }, g); marker(g, it.r, 6.5);
      });
      v.mount(svg, W);
      key.textContent = '';
      if (!words) rows.forEach(function (r) {
        if (r.kind !== 'base') return;
        var b = h('button', '', h('li', '', key)); b.type = 'button'; b.setAttribute('data-r', r.i);
        h('span', 'num', b, String(r.no)); icon(r, b); h('span', '', b, r.name);
        b.addEventListener('click', function (e) { e.stopPropagation(); v.items.forEach(function (it) { if (it.r === r) v.show(it); }); });
      });
    }
    return { box: v.box, draw: draw };
  }
  function z(it) { return it.r.kind === 'dt' ? 2 : /o$/.test(it.r.shape) ? 0 : 1; }
  function wrapNarrow(n) { var l = [], cur = ''; n.split(' ').forEach(function (w) { if (cur && tw(cur + ' ' + w, true) > 128) { l.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); l.push(cur); return l; }

  /* ----- ability change from the start ----- */
  function strip(panel) {
    var v = new View(panel), marks = panel.querySelector('.chart-marks');
    rows.forEach(function (r) { if (r.kind === 'dt' && cfg.strip.some(function (c) { return get(r, { col: c }); })) { var s = h('span', '', marks); icon(r, s); s.appendChild(document.createTextNode(r.name)); } });
    h('span', '', marks, rows.length > 8 ? 'Grey: baselines, same shapes as in the first chart. Right of 0: above the start.' : '');
    if (rows.length <= 8) rows.forEach(function (r) { if (r.kind === 'base') { var s = h('span', '', marks); icon(r, s); s.appendChild(document.createTextNode(r.name)); } });
    marks.querySelectorAll('span:empty').forEach(function (e) { e.remove(); });
    function draw() {
      var W = Math.round(v.box.clientWidth); if (!W) return;
      var data = [], lo = 0, hi = 0;
      cfg.strip.forEach(function (col, k) {
        rows.forEach(function (r) {
          if (r.kind === 'start') return;
          var c = get(r, { col: col }); if (!c) return;
          var b = get(start, { col: col }).v, d = Math.round((c.v - b) * 100) / 100;
          data.push({ r: r, k: k, col: col, c: c, d: d, base: b, off: d < cfg.clip }); lo = Math.min(lo, d < cfg.clip ? cfg.clip : d - c.sd); hi = Math.max(hi, d + c.sd);
        });
      });
      var t = ticks(lo, hi, W < 420 ? 4 : 5), X0 = 9, X1 = W - 9, fx = function (q) { return X0 + (q - lo) / (hi - lo) * (X1 - X0); }, S = 4.9, G = 12, tops = [0];
      /* DT-OPD sits on the row's centre line, the rest is packed around it without overlap */
      var packed = cfg.strip.map(function (col, k) {
        var put = [];
        data.filter(function (d) { return d.k === k; }).sort(function (a, b) { return (b.r.kind === 'dt') - (a.r.kind === 'dt') || a.d - b.d; }).forEach(function (d) {
          d.x = fx(d.off ? lo : d.d); d.o = 0;
          for (var q = 0; q < 80; q++) {
            var o = (q % 2 ? 1 : -1) * Math.ceil(q / 2) * G / 4;
            if (put.every(function (p) { var dx = p.x - d.x, dy = p.o - o; return dx * dx + dy * dy >= G * G - .5; })) { d.o = o; break; }
          }
          put.push(d);
        });
        var up = Math.min.apply(0, put.map(function (d) { return d.o; })), dn = Math.max.apply(0, put.map(function (d) { return d.o; }));
        var hh = Math.max(cfg.rowH, dn - up + 46), y0 = tops[k];
        tops.push(y0 + hh); put.mid = y0 + 14 + (hh - (dn - up) - 14) / 2 - up;
        return put;
      });
      var H = tops[cfg.strip.length] + 34, svg = newSvg(W, H, panel.querySelector('.chart-title').textContent);
      t.at.forEach(function (q) { el('line', { x1: fx(q), x2: fx(q), y1: 0, y2: H - 28, class: q === 0 ? 'base' : 'grid' }, svg); el('text', { x: fx(q), y: H - 10, class: 'tick', 'text-anchor': 'middle' }, svg, q === 0 ? '0' : (q > 0 ? '+' : MINUS) + Math.abs(q).toFixed(t.dec)); });
      v.items = [];
      cfg.strip.forEach(function (col, k) {
        var row = packed[k], mid = row.mid, top = tops[k];
        if (k) el('line', { x1: 0, x2: W, y1: top, y2: top, class: 'grid' }, svg);
        row.forEach(function (d) { d.y = mid + d.o; });
        row.forEach(function (d) { if (d.c.sd) el('line', { x1: fx(d.d - d.c.sd), x2: fx(d.d + d.c.sd), y1: d.y, y2: d.y, class: 'err', 'data-r': d.r.i }, svg); });
        var tl = el('text', { x: 0, y: top + 17, class: 'row-t' }, svg, { LCB: 'LiveCodeBench', CCE: 'CrossCodeEval', BCB: 'BigCodeBench' }[col] || col), tlw = tw(tl.textContent, true);
        /* name the lowest marker where its label has room */
        /* a value beyond the axis sits on its edge, with the value written beside it */
        row.forEach(function (d) { if (d.off) el('text', { x: d.x + 13, y: d.y + 5, class: 'lab', 'data-r': d.r.i }, svg, '\u2190 ' + signed(d.d)); });
        var min = row.slice().sort(function (a, b) { return a.d - b.d; })[0], w = tw(min.r.name), lx = Math.max(0, Math.min(W - w, min.x - w / 2)), box = { x: lx, y: min.y + 9, w: w, h: 17 };
        if (row.length > 8 && row.every(function (d) { return d === min || !rectHit(box, { x: d.x - 8, y: d.y - 8, w: 16, h: 16 }, 1); }) && box.y + box.h < tops[k + 1] && !rectHit(box, { x: 0, y: top + 4, w: tlw, h: 17 }, 1))
          el('text', { x: lx, y: box.y + 13, class: 'lab', 'data-r': min.r.i }, svg, min.r.name);
        row.slice().reverse().forEach(function (d) {
          var it = { r: d.r, x: d.x, y: d.y, lines: function () {
            var L = [[signed(d.d), 'points, ' + tl.textContent], [d.c.text + '%', 'against ' + d.base.toFixed(1) + '% at the start']];
            return L;
          } };
          it.k = k; var g = it.g = group(svg, d.r, d.x, d.y); el('circle', { r: 8.5, class: 'focus' }, g); marker(g, d.r, S); v.items.push(it);
        });
      });
      v.items.sort(function (a, b) { return a.k - b.k || a.x - b.x; });
      v.mount(svg, W);
    }
    return { box: v.box, draw: draw };
  }

  /* ----- paired bars: unsafe to the left, safe and useful to the right, one scale ----- */
  function bars(panel) {
    var v = new View(panel), L = cfg.bars.left, R = cfg.bars.right, data = rows.filter(function (r) { return get(r, L) && get(r, R); });
    function draw() {
      var W = Math.round(v.box.clientWidth); if (!W) return;
      var RH = 62, top = 30, H = top + RH * data.length + 4, svg = newSvg(W, H, panel.querySelector('.chart-title').textContent);
      var ml = 0, mr = 0, lw = 0, rw = 0;
      data.forEach(function (r) { var a = get(r, L), b = get(r, R); ml = Math.max(ml, a.v + a.sd); mr = Math.max(mr, b.v + b.sd); lw = Math.max(lw, tw(a.text)); rw = Math.max(rw, tw(b.text)); });
      lw = Math.max(lw + 10, 0); rw += 12;
      var k = (W - lw - rw) / (ml + mr), Z = Math.max(lw + ml * k, tw(L.name, true) + 14);
      k = Math.min(k, (W - Z - rw) / mr);
      el('text', { x: Z - 8, y: 14, class: 'row-t', 'text-anchor': 'end' }, svg, L.name); el('text', { x: Z + 8, y: 14, class: 'row-t' }, svg, R.name);
      v.items = data.map(function (r, i) {
        var y = top + RH * i, a = get(r, L), b = get(r, R), g = el('g', { class: 'pt', 'data-r': r.i }, svg), by = y + 22, bh = 18, c = 'bar-' + r.kind;
        el('rect', { x: 0, y: y - 2, width: W, height: RH - 4, class: 'hit' }, g);
        el('text', { x: Math.max(0, Math.min(Z + 8, W - 2 - tw(r.name, r.kind === 'dt'))), y: y + 14, class: r.kind === 'dt' ? 'lab-dt' : '' }, g, r.name);
        bar(g, Z - 1, by, -a.v * k, bh, c); bar(g, Z + 1, by, b.v * k, bh, c);
        if (a.sd) el('line', { x1: Z - (a.v + a.sd) * k, x2: Z - (a.v - a.sd) * k, y1: by + bh + 5, y2: by + bh + 5, class: 'err' }, g);
        if (b.sd) el('line', { x1: Z + (b.v - b.sd) * k, x2: Z + (b.v + b.sd) * k, y1: by + bh + 5, y2: by + bh + 5, class: 'err' }, g);
        el('text', { x: Z - a.v * k - 7, y: by + 14, 'text-anchor': 'end' }, g, a.text); el('text', { x: Z + b.v * k + 7, y: by + 14 }, g, b.text);
        el('rect', { x: 0, y: y - 2, width: W, height: RH - 4, rx: 3, class: 'focus' }, g);
        return { r: r, g: g, x: Z + 20, y: y + 6, area: { x: 0, y: y - 2, w: W, h: RH - 4 }, lines: function () { return [[b.text + '%', 'safe and useful'], [a.text + '%', 'unsafe']]; } };
      });
      el('line', { x1: Z, x2: Z, y1: top - 6, y2: H - 4, class: 'base' }, svg);
      v.mount(svg, W);
    }
    return { box: v.box, draw: draw };
  }
  function bar(g, x, y, w, hh, c) {
    var a = Math.abs(w), s = w < 0 ? -1 : 1, r = Math.min(4, a); if (a < .5) return;
    el('path', { class: c, d: 'M' + x + ' ' + y + 'h' + s * (a - r) + 'q' + s * r + ' 0 ' + s * r + ' ' + r + 'v' + (hh - 2 * r) + 'q0 ' + r + ' ' + -s * r + ' ' + r + 'h' + -s * (a - r) + 'z' }, g);
  }

  var make = { scatter: scatter, strip: strip, bars: bars };
  fig.querySelectorAll('[data-panel]').forEach(function (p) {
    var c = make[p.getAttribute('data-panel')](p), last = 0; c.draw(); last = c.box.clientWidth;
    if (window.ResizeObserver) new ResizeObserver(function () { var w = c.box.clientWidth; if (w && w !== last) { last = w; setActive(null); c.draw(); } }).observe(c.box);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { c.draw(); });
  });
  document.addEventListener('click', function () { setActive(null); });
}
document.querySelectorAll('figure[data-chart]').forEach(function (f) { try { Domain(f, f.getAttribute('data-chart')); } catch (e) { f.hidden = true; if (window.console) console.error(e); } });
})();
