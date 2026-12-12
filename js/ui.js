/* PokerLab - small UI helpers, saved progress, cards and range grids. */
(function (root) {
  'use strict';
  var PL = root.PL;

  function h(tag, attrs) {
    var e = document.createElement(tag), k, v;
    if (attrs) for (k in attrs) {
      v = attrs[k];
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; }
    e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }

  // ---- saved data ----
  var KEY = 'pokerlab.v1';
  var DEF = {
    settings: { mistake: 'warn', fourColor: false, table: 'mixed', fast: false, autoHint: false },
    lessons: {}, drills: {}, spots: {},
    stats: { hands: 0, net: 0, ev: 0, hist: [], leaks: {}, leakCost: {}, decisions: 0, mistakes: 0, inaccs: 0, vpip: 0, pfr: 0, sessions: 0 }
  };
  var store;
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(d, s) { for (var k in d) { if (s && s[k] !== undefined) { if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) merge(d[k], s[k]); else d[k] = s[k]; } } return d; }
  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
    store = merge(copy(DEF), raw || {});
    // keep any extra keys inside maps (lessons, drills, spots, leaks)
    if (raw) ['lessons', 'drills', 'spots'].forEach(function (k) { if (raw[k]) store[k] = raw[k]; });
    if (raw && raw.stats) { store.stats.leaks = raw.stats.leaks || {}; store.stats.leakCost = raw.stats.leakCost || {}; store.stats.hist = raw.stats.hist || []; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* private mode: progress just will not persist */ } }
  function reset() { store = copy(DEF); save(); }
  load();

  // ---- cards ----
  function cardEl(c, o) {
    o = o || {};
    if (c == null || c < 0) return h('div', { class: 'card back' + (o.small ? ' sm' : '') });
    var r = c >> 2, s = c & 3, sc = PL.SUITS[s];
    return h('div', { class: 'card s' + sc + (store.settings.fourColor ? ' four' : '') + (o.small ? ' sm' : '') + (o.dim ? ' dim' : '') },
      h('span', { class: 'r' }, PL.RANKS[r]), h('span', { class: 'u' }, PL.SUIT_SYM[sc]));
  }
  function cardsEl(cs, o) { return h('span', { class: 'cards' }, (cs || []).map(function (c) { return cardEl(c, o); })); }

  // ---- 13x13 range grid. cells: function(classId) -> {cls, alpha, title} ----
  function grid(cellFn, o) {
    o = o || {};
    var t = h('div', { class: 'rgrid' + (o.small ? ' small' : '') }), r, c, id, name, info, cell;
    for (r = 0; r < 13; r++) for (c = 0; c < 13; c++) {
      var hi = 12 - r, lo = 12 - c, nm;
      if (r === c) nm = PL.RANKS[hi] + PL.RANKS[lo];
      else if (c > r) nm = PL.RANKS[hi] + PL.RANKS[lo] + 's';
      else nm = PL.RANKS[lo] + PL.RANKS[hi] + 'o';
      // top row/left col is Ace; suited above the diagonal
      var a = Math.min(r, c), b = Math.max(r, c);
      nm = (r === c) ? PL.RANKS[12 - r] + PL.RANKS[12 - r] : (c > r ? PL.RANKS[12 - a] + PL.RANKS[12 - b] + 's' : PL.RANKS[12 - a] + PL.RANKS[12 - b] + 'o');
      id = PL.CLASS_ID[nm];
      info = cellFn(id, nm) || {};
      cell = h('div', { class: 'gc ' + (info.cls || '') + (info.mark ? ' mark' : ''), title: info.title || nm }, h('span', null, nm));
      if (info.alpha != null) cell.style.setProperty('--a', info.alpha);
      t.appendChild(cell);
    }
    return t;
  }

  // weights as Float32Array(1326) from class flags
  function weightsFromFlags(flags) {
    var w = new Float32Array(1326);
    for (var i = 0; i < 1326; i++) w[i] = flags[PL.CCLASS[i]] ? 1 : 0;
    return w;
  }
  function pct(x, d) { return (x * 100).toFixed(d == null ? 0 : d) + '%'; }

  function modal(content, onClose) {
    var m = $('#modal');
    clear(m); m.classList.remove('hide');
    var box = h('div', { class: 'mbox' }, content);
    m.appendChild(box);
    function close() { m.classList.add('hide'); clear(m); if (onClose) onClose(); }
    m.onclick = function (e) { if (e.target === m) close(); };
    return close;
  }

  PL.ui = { h: h, $: $, clear: clear, cardEl: cardEl, cardsEl: cardsEl, grid: grid, weightsFromFlags: weightsFromFlags, pct: pct, modal: modal, save: save, reset: reset,
    get store() { return store; } };
})(window);
