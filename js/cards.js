/* PokerLab - cards, deck, hand evaluator, hand classes, range notation.
   Works in the browser (window.PL) and in Node (globalThis.PL). */
(function (root) {
  'use strict';
  var PL = root.PL = root.PL || {};

  var RANKS = '23456789TJQKA';
  var SUITS = 'cdhs';
  var SUIT_SYM = { c: '♣', d: '♦', h: '♥', s: '♠' };
  var RANK_NAME = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King', 'Ace'];
  var RANK_PLURAL = ['Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens', 'Jacks', 'Queens', 'Kings', 'Aces'];
  var CAT_NAME = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];

  // ---- random numbers (seedable for tests) ----
  var _rand = Math.random;
  PL.random = function () { return _rand(); };
  PL.setSeed = function (seed) {
    if (seed == null) { _rand = Math.random; return; }
    var a = seed >>> 0;
    _rand = function () { // mulberry32
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  PL.randInt = function (n) { return Math.floor(_rand() * n); };
  PL.pick = function (arr) { return arr[Math.floor(_rand() * arr.length)]; };

  // ---- cards: integer 0..51, rank = c>>2 (0 = Two .. 12 = Ace), suit = c&3 ----
  function card(s) {
    var r = RANKS.indexOf(s[0].toUpperCase()), u = SUITS.indexOf(s[1].toLowerCase());
    if (r < 0 || u < 0) throw new Error('Bad card: ' + s);
    return r * 4 + u;
  }
  function cardStr(c) { return RANKS[c >> 2] + SUITS[c & 3]; }
  function cards(s) {
    if (Array.isArray(s)) return s.slice();
    s = s.replace(/[\s,]+/g, '');
    var out = [];
    for (var i = 0; i + 1 < s.length; i += 2) out.push(card(s.substr(i, 2)));
    return out;
  }
  function cardsStr(cs) { return cs.map(cardStr).join(' '); }
  function pretty(cs) {
    if (!Array.isArray(cs)) cs = [cs];
    return cs.map(function (c) { return RANKS[c >> 2] + SUIT_SYM[SUITS[c & 3]]; }).join(' ');
  }

  function newDeck() { var d = []; for (var i = 0; i < 52; i++) d.push(i); return d; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(_rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // ---- evaluator: best 5-card hand out of 5..7 cards -> comparable integer ----
  // value = category << 20 | r1 << 16 | r2 << 12 | r3 << 8 | r4 << 4 | r5
  function straightHigh(mask) {
    for (var h = 12; h >= 4; h--) if (((mask >> (h - 4)) & 31) === 31) return h;
    if ((mask & 0x100F) === 0x100F) return 3; // A-2-3-4-5, five high
    return -1;
  }
  function topRanks(mask, n) { // pack the n highest set ranks, first one at bits 16..19
    var v = 0, shift = 16;
    for (var r = 12; r >= 0 && n > 0; r--) if (mask & (1 << r)) { v |= r << shift; shift -= 4; n--; }
    return v;
  }
  var _rc = new Uint8Array(13);
  function evaluate(cs) {
    var n = cs.length, mask = 0, i, r;
    var m0 = 0, m1 = 0, m2 = 0, m3 = 0, c0 = 0, c1 = 0, c2 = 0, c3 = 0;
    for (r = 0; r < 13; r++) _rc[r] = 0;
    for (i = 0; i < n; i++) {
      var c = cs[i], b = 1 << (c >> 2), s = c & 3;
      _rc[c >> 2]++; mask |= b;
      if (s === 0) { m0 |= b; c0++; } else if (s === 1) { m1 |= b; c1++; } else if (s === 2) { m2 |= b; c2++; } else { m3 |= b; c3++; }
    }
    var fm = c0 >= 5 ? m0 : c1 >= 5 ? m1 : c2 >= 5 ? m2 : c3 >= 5 ? m3 : 0;
    if (fm) { var sf = straightHigh(fm); if (sf >= 0) return (8 << 20) | (sf << 16); }
    var quad = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
    for (r = 12; r >= 0; r--) {
      var k = _rc[r];
      if (k === 4) quad = r;
      else if (k === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; }
      else if (k === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; }
    }
    if (quad >= 0) return (7 << 20) | (quad << 16) | (topRanks(mask & ~(1 << quad), 1) >> 4);
    if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return (6 << 20) | (t1 << 16) | ((t2 > p1 ? t2 : p1) << 12);
    if (fm) return (5 << 20) | topRanks(fm, 5);
    var st = straightHigh(mask);
    if (st >= 0) return (4 << 20) | (st << 16);
    if (t1 >= 0) return (3 << 20) | (t1 << 16) | (topRanks(mask & ~(1 << t1), 2) >> 4);
    if (p2 >= 0) return (2 << 20) | (p1 << 16) | (p2 << 12) | (topRanks(mask & ~(1 << p1) & ~(1 << p2), 1) >> 8);
    if (p1 >= 0) return (1 << 20) | (p1 << 16) | (topRanks(mask & ~(1 << p1), 3) >> 4);
    return topRanks(mask, 5);
  }
  function category(v) { return v >> 20; }
  function describe(v) {
    var cat = v >> 20, a = (v >> 16) & 15, b = (v >> 12) & 15;
    switch (cat) {
      case 8: return a === 12 ? 'Royal flush' : 'Straight flush, ' + RANK_NAME[a] + ' high';
      case 7: return 'Four of a kind, ' + RANK_PLURAL[a];
      case 6: return 'Full house, ' + RANK_PLURAL[a] + ' full of ' + RANK_PLURAL[b];
      case 5: return 'Flush, ' + RANK_NAME[a] + ' high';
      case 4: return 'Straight, ' + RANK_NAME[a] + ' high';
      case 3: return 'Three of a kind, ' + RANK_PLURAL[a];
      case 2: return 'Two pair, ' + RANK_PLURAL[a] + ' and ' + RANK_PLURAL[b];
      case 1: return 'Pair of ' + RANK_PLURAL[a];
      default: return RANK_NAME[a] + ' high';
    }
  }

  // ---- the 1326 two-card combos ----
  var CA = new Uint8Array(1326), CB = new Uint8Array(1326), CIDX = new Int16Array(52 * 52), CCLASS = new Uint8Array(1326);
  // ---- the 169 hand classes on a 13x13 grid: row/col 0 = Ace. Suited above the diagonal, offsuit below. ----
  function classId(a, b) {
    var ra = a >> 2, rb = b >> 2, hi = ra > rb ? ra : rb, lo = ra > rb ? rb : ra;
    if (hi === lo) return (12 - hi) * 13 + (12 - hi);
    return (a & 3) === (b & 3) ? (12 - hi) * 13 + (12 - lo) : (12 - lo) * 13 + (12 - hi);
  }
  function className(id) {
    var row = Math.floor(id / 13), col = id % 13;
    if (row === col) return RANKS[12 - row] + RANKS[12 - row];
    return row < col ? RANKS[12 - row] + RANKS[12 - col] + 's' : RANKS[12 - col] + RANKS[12 - row] + 'o';
  }
  var CLASS_NAMES = [], CLASS_ID = {}, CLASS_COMBOS = [];
  (function () {
    var k = 0, a, b, id;
    for (id = 0; id < 169; id++) { CLASS_NAMES.push(className(id)); CLASS_ID[className(id)] = id; CLASS_COMBOS.push([]); }
    for (a = 0; a < 52; a++) for (b = a + 1; b < 52; b++) {
      CA[k] = a; CB[k] = b; CIDX[a * 52 + b] = k; CIDX[b * 52 + a] = k;
      CCLASS[k] = classId(a, b); CLASS_COMBOS[CCLASS[k]].push(k); k++;
    }
  })();
  function comboIndex(a, b) { return CIDX[a * 52 + b]; }
  function handClass(hole) { return CLASS_NAMES[classId(hole[0], hole[1])]; }

  // ---- range notation: "77+, ATs+, A5s-A2s, KQo, JJ-88, T9" -> array of 169 flags ----
  function parseRange(str) {
    var flags = new Uint8Array(169);
    if (!str) return flags;
    str.split(',').forEach(function (tok) {
      tok = tok.trim(); if (!tok) return;
      var m, hi, lo, lo2, r, t;
      function set(h, l, type) { // type: 's', 'o', '' (both), 'p'
        if (h === l) { flags[CLASS_ID[RANKS[h] + RANKS[h]]] = 1; return; }
        if (h < l) { t = h; h = l; l = t; }
        if (type !== 'o') flags[CLASS_ID[RANKS[h] + RANKS[l] + 's']] = 1;
        if (type !== 's') flags[CLASS_ID[RANKS[h] + RANKS[l] + 'o']] = 1;
      }
      if ((m = /^([2-9TJQKA])\1(\+)?$/i.exec(tok))) { // 77 or 77+
        hi = RANKS.indexOf(m[1].toUpperCase());
        for (r = hi; r <= (m[2] ? 12 : hi); r++) set(r, r);
      } else if ((m = /^([2-9TJQKA])\1-([2-9TJQKA])\2$/i.exec(tok))) { // JJ-88
        hi = RANKS.indexOf(m[1].toUpperCase()); lo = RANKS.indexOf(m[2].toUpperCase());
        for (r = Math.min(hi, lo); r <= Math.max(hi, lo); r++) set(r, r);
      } else if ((m = /^([2-9TJQKA])([2-9TJQKA])([so])?(\+)?$/i.exec(tok))) { // AKs, ATs+, KQ
        hi = RANKS.indexOf(m[1].toUpperCase()); lo = RANKS.indexOf(m[2].toUpperCase());
        if (hi < lo) { t = hi; hi = lo; lo = t; }
        for (r = lo; r <= (m[4] ? hi - 1 : lo); r++) set(hi, r, (m[3] || '').toLowerCase());
      } else if ((m = /^([2-9TJQKA])([2-9TJQKA])([so])?-([2-9TJQKA])([2-9TJQKA])([so])?$/i.exec(tok))) { // A5s-A2s
        hi = RANKS.indexOf(m[1].toUpperCase()); lo = RANKS.indexOf(m[2].toUpperCase()); lo2 = RANKS.indexOf(m[5].toUpperCase());
        for (r = Math.min(lo, lo2); r <= Math.max(lo, lo2); r++) set(hi, r, (m[3] || '').toLowerCase());
      } else throw new Error('Bad range token: ' + tok);
    });
    return flags;
  }
  function rangeCombos(flags) { var n = 0; for (var i = 0; i < 169; i++) if (flags[i]) n += CLASS_COMBOS[i].length; return n; }
  function rangePercent(flags) { return rangeCombos(flags) / 1326 * 100; }

  PL.RANKS = RANKS; PL.SUITS = SUITS; PL.SUIT_SYM = SUIT_SYM; PL.RANK_NAME = RANK_NAME; PL.RANK_PLURAL = RANK_PLURAL; PL.CAT_NAME = CAT_NAME;
  PL.card = card; PL.cardStr = cardStr; PL.cards = cards; PL.cardsStr = cardsStr; PL.pretty = pretty;
  PL.newDeck = newDeck; PL.shuffle = shuffle;
  PL.evaluate = evaluate; PL.category = category; PL.describe = describe; PL.straightHigh = straightHigh;
  PL.CA = CA; PL.CB = CB; PL.CCLASS = CCLASS; PL.comboIndex = comboIndex;
  PL.classId = classId; PL.className = className; PL.CLASS_NAMES = CLASS_NAMES; PL.CLASS_ID = CLASS_ID; PL.CLASS_COMBOS = CLASS_COMBOS;
  PL.handClass = handClass; PL.parseRange = parseRange; PL.rangeCombos = rangeCombos; PL.rangePercent = rangePercent;
})(typeof window !== 'undefined' ? window : globalThis);
