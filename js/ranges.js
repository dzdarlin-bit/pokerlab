/* PokerLab - starting-hand percentiles, recommended preflop charts, and the range tracker
   (an estimate of what each player can hold, updated from their public actions only). */
(function (root) {
  'use strict';
  var PL = root.PL;

  // ---- percentile of each starting hand: "top x%" (AA = 0.45) ----
  var CLASS_PCT = new Float32Array(169);
  (function () {
    var acc = 0;
    PL.HAND_ORDER.forEach(function (name) {
      var id = PL.CLASS_ID[name];
      acc += PL.CLASS_COMBOS[id].length;
      CLASS_PCT[id] = acc / 1326 * 100;
    });
  })();
  function pctOf(hole) { return CLASS_PCT[PL.classId(hole[0], hole[1])]; }
  function topPercentFlags(pct) {
    var f = new Uint8Array(169);
    for (var i = 0; i < 169; i++) if (CLASS_PCT[i] <= pct + 1e-6) f[i] = 1;
    return f;
  }
  // premium tiers used for 3-bet / 4-bet pots
  var TIER = {};
  ['AA', 'KK'].forEach(function (c) { TIER[c] = 1; });
  ['QQ', 'AKs'].forEach(function (c) { TIER[c] = 2; });
  ['JJ', 'AKo'].forEach(function (c) { TIER[c] = 3; });
  ['TT', 'AQs'].forEach(function (c) { TIER[c] = 4; });
  function tierOf(hole) { return TIER[PL.handClass(hole)] || 9; }

  // ---- recommended charts for the hero (6-max, 100 big blinds, simplified from standard solver-based charts) ----
  var CHART_STR = {
    rfi: {
      UTG: '55+,A2s+,K9s+,Q9s+,JTs,T9s,98s,ATo+,KQo',
      HJ: '33+,A2s+,K8s+,Q9s+,J9s+,T8s+,98s,87s,76s,ATo+,KJo+,QJo',
      CO: '22+,A2s+,K7s+,Q8s+,J8s+,T8s+,97s+,86s+,76s,65s,54s,A9o+,KTo+,QTo+,JTo',
      BTN: '22+,A2s+,K2s+,Q4s+,J6s+,T6s+,96s+,85s+,75s+,64s+,53s+,43s,A2o+,K8o+,Q9o+,J9o+,T8o+,98o,87o',
      SB: '22+,A2s+,K2s+,Q6s+,J7s+,T7s+,97s+,86s+,75s+,65s,54s,A2o+,K7o+,Q9o+,J9o+,T9o'
    },
    // facing one raise. Key: hero group _ opener group (E = UTG/HJ opener, L = CO/BTN/SB opener)
    vsOpen: {
      IP_E: { raise: 'JJ+,AQs+,AQo+,A5s', call: 'TT-77,AJs,KQs,QJs,JTs' },
      IP_L: { raise: 'TT+,AJs+,KQs,AQo+,A5s-A3s', call: '99-44,ATs,KTs-KJs,QTs+,JTs,T9s,98s,87s,AJo,KQo' },
      SB_E: { raise: 'TT+,AJs+,KQs,AQo+,A5s', call: '' },
      SB_L: { raise: '66+,ATs+,KTs+,QJs,AJo+,KQo,A5s-A4s', call: '' },
      BB_E: { raise: 'JJ+,AQs+,AKo,A5s', call: 'TT-22,A2s+,K9s+,Q9s+,J9s+,T8s+,97s+,86s+,75s+,65s,54s,AJo+,KQo' },
      BB_L: { raise: 'TT+,AJs+,KJs+,AQo+,A5s-A3s,76s,65s', call: '99-22,A2s+,K2s+,Q5s+,J7s+,T7s+,96s+,85s+,75s+,64s+,54s,A5o+,K8o+,Q9o+,J9o+,T9o,98o' }
    },
    vs3bet: { raise: 'QQ+,AKs,AKo', call: 'JJ-88,AQs-AJs,KQs' },
    vs4bet: { raise: 'KK+', call: 'QQ,AKs' },
    bbIso: 'TT+,AJs+,KQs,AQo+'
  };
  function compile(o) {
    if (typeof o === 'string') return PL.parseRange(o);
    var out = {}; Object.keys(o).forEach(function (k) { out[k] = compile(o[k]); }); return out;
  }
  var CHARTS = compile(CHART_STR);
  var EARLIER = { BTN: 'CO', CO: 'HJ', HJ: 'UTG', UTG: 'UTG', SB: 'HJ' };

  // What is the preflop situation for `seat` right now?
  function preflopSituation(game, seat) {
    var h = game.h, s = { raises: 0, limpers: 0, callers: 0, openerPos: null, opener: -1, lastRaiser: -1, iRaised: false, iLimped: false };
    h.actions.forEach(function (a) {
      if (a.street !== 0) return;
      if (a.type === 'raise' || a.type === 'bet') {
        s.raises++; s.callers = 0; s.lastRaiser = a.seat;
        if (s.raises === 1) { s.opener = a.seat; s.openerPos = a.pos; }
        if (a.seat === seat) s.iRaised = true;
      } else if (a.type === 'call') {
        if (s.raises === 0) { s.limpers++; if (a.seat === seat) s.iLimped = true; } else s.callers++;
      }
    });
    return s;
  }

  // Chart advice for the hero. Returns {action:'raise'|'call'|'check'|'fold', chart:flags or {raise,call}, name, note}
  function chartAdvice(game, seat) {
    var h = game.h, pos = game.posName(seat), s = preflopSituation(game, seat), id = PL.classId(h.hole[seat][0], h.hole[seat][1]);
    var L = game.legal(seat), res = { sit: s, pos: pos };
    if (s.raises === 0) {
      if (pos === 'BB') {
        res.name = 'Big blind, nobody raised'; res.chart = { raise: CHARTS.bbIso, call: new Uint8Array(169) };
        res.action = CHARTS.bbIso[id] ? 'raise' : 'check';
        res.note = 'You already have a big blind in and can see the flop for free. Raise only your strong hands; check everything else.';
        return res;
      }
      var p = s.limpers ? EARLIER[pos] : pos;
      res.chart = { raise: CHARTS.rfi[p], call: new Uint8Array(169) };
      res.name = s.limpers ? pos + ' facing ' + s.limpers + ' limper' + (s.limpers > 1 ? 's' : '') : pos + ' open (first to raise)';
      res.action = CHARTS.rfi[p][id] ? 'raise' : 'fold';
      res.note = s.limpers ? 'Against limpers, raise a slightly tighter range to about 4 big blinds plus 1 per limper. Limping behind is only fine in late position with small pairs and suited connectors.'
        : 'When nobody has entered the pot, either raise or fold. Open-limping lets the blinds see a cheap flop and gives up the chance to win the pot right now.';
      if (res.action === 'fold' && s.limpers && (pos === 'BTN' || pos === 'CO' || pos === 'SB') && CHARTS.rfi[pos][id]) { res.action = 'call'; res.okLimp = true; }
      return res;
    }
    if (s.raises === 1 && !s.iRaised) {
      var grp = (pos === 'SB' || pos === 'BB') ? pos : 'IP';
      var og = (s.openerPos === 'UTG' || s.openerPos === 'HJ') ? 'E' : 'L';
      var c = CHARTS.vsOpen[grp + '_' + og];
      res.chart = c; res.name = pos + ' facing a raise from ' + s.openerPos;
      res.action = c.raise[id] ? 'raise' : c.call[id] ? 'call' : 'fold';
      res.note = grp === 'SB' ? 'From the small blind you act first on every later street, and the big blind can still raise behind you. Re-raise your good hands and fold the rest; calling here is a common leak.'
        : grp === 'BB' ? 'In the big blind you already paid part of the price and you close the action, so you can call with a wide range. You will be out of position, so play carefully after the flop.'
          : 'In position against a raise: re-raise (3-bet) your best hands, call with hands that play well after the flop, fold hands that are easily dominated (like weak aces and KJo against an early raiser).';
      return res;
    }
    if (s.raises === 2 || (s.raises === 1 && s.iRaised)) {
      res.chart = CHARTS.vs3bet; res.name = pos + ' facing a re-raise (3-bet)';
      res.action = CHARTS.vs3bet.raise[id] ? 'raise' : CHARTS.vs3bet.call[id] ? 'call' : 'fold';
      res.note = 'A 3-bet range is strong. Continue only with premium hands. Folding good-looking hands like AJo or KQo here is correct.';
      if (!s.iRaised && res.action === 'call') res.action = 'fold';
      return res;
    }
    res.chart = CHARTS.vs4bet; res.name = pos + ' facing a 4-bet or more';
    res.action = CHARTS.vs4bet.raise[id] ? 'raise' : CHARTS.vs4bet.call[id] ? 'call' : 'fold';
    res.note = 'At low stakes a 4-bet is almost always aces, kings or ace-king. Only kings and aces are happy to put all the chips in.';
    if (res.action === 'raise' && !L.canRaise) res.action = 'call';
    return res;
  }

  // ---- range tracker ----
  var OPEN_W = { UTG: 16, HJ: 20, CO: 26, BTN: 45, SB: 41, BB: 30 };
  // chance that a typical player takes this action with each strength bucket (see equity.js bucketOf)
  var LIK = {
    bet: { S: 0.85, G: 0.75, M: 0.35, W: 0.15, A: 0.22, D: 0.6, d: 0.35 },
    cbet: { S: 0.85, G: 0.8, M: 0.5, W: 0.3, A: 0.45, D: 0.65, d: 0.5 },
    raise: { S: 0.9, G: 0.22, M: 0.05, W: 0.03, A: 0.05, D: 0.3, d: 0.08 },
    call: { S: 0.6, G: 0.9, M: 0.65, W: 0.35, A: 0.06, D: 0.85, d: 0.45 },
    callRiver: { S: 0.6, G: 0.9, M: 0.55, W: 0.2, A: 0.03, D: 0.03, d: 0.03 },
    check: { S: 0.3, G: 0.35, M: 0.75, W: 0.9, A: 0.85, D: 0.5, d: 0.7 }
  };
  var BUCKET_CODE = { S: 0, G: 1, M: 2, W: 3, A: 4, D: 5, d: 6 }, BUCKET_KEYS = ['S', 'G', 'M', 'W', 'A', 'D', 'd'];

  function bucketsForBoard(board) {
    var t = PL.boardTable(board);
    if (t.buckets) return t.buckets;
    var b = new Int8Array(1326), i, hole = [0, 0];
    for (i = 0; i < 1326; i++) {
      if (t.vals[i] < 0) { b[i] = -1; continue; }
      hole[0] = PL.CA[i]; hole[1] = PL.CB[i];
      var p = PL.pctlFromTable(t, t.vals[i]);
      var dr = (p < 0.78 && board.length < 5) ? PL.drawsOf(hole, board) : { fd: false, oesd: false, gut: false };
      b[i] = BUCKET_CODE[PL.bucketOf(p, dr)];
    }
    t.buckets = b;
    return b;
  }

  function RangeTracker(n) { this.n = n; this.w = []; this.reset(); }
  RangeTracker.prototype.reset = function () {
    this.w = [];
    for (var s = 0; s < this.n; s++) { var a = new Float32Array(1326); a.fill(1); this.w.push(a); }
  };
  function scaleOf(game, seat) { // how loose / aggressive this player has looked so far (1 = typical)
    var st = game.players[seat].stats;
    if (!st || st.hands < 25) return { loose: 1, agg: 1 };
    return {
      loose: Math.max(0.5, Math.min(2.4, (st.vpip / st.hands) / 0.26)),
      agg: Math.max(0.4, Math.min(2.4, (st.pfr / st.hands) / 0.18))
    };
  }
  RangeTracker.prototype.applyClass = function (seat, fn) {
    var f = new Float32Array(169), w = this.w[seat], i;
    for (i = 0; i < 169; i++) f[i] = Math.max(0.02, fn(CLASS_PCT[i], PL.CLASS_NAMES[i]));
    for (i = 0; i < 1326; i++) w[i] *= f[PL.CCLASS[i]];
  };
  RangeTracker.prototype.onAction = function (game, a) {
    var seat = a.seat, sc = scaleOf(game, seat), w = this.w[seat], i;
    if (a.type === 'fold') return;
    if (a.street === 0) {
      var isRaise = a.type === 'raise' || a.type === 'bet';
      if (a.type === 'check') return;
      if (isRaise && a.raisesBefore === 0) {
        var W = Math.min(85, OPEN_W[a.pos] * sc.agg * (a.limpersBefore ? 0.7 : 1));
        this.applyClass(seat, function (p) { return p <= W ? 1 : p <= W * 1.4 ? 0.3 : 0.03; });
      } else if (isRaise && a.raisesBefore === 1) {
        var v = 4.5 * Math.sqrt(sc.agg);
        this.applyClass(seat, function (p, name) {
          if (p <= v) return 1; if (p <= v * 2) return 0.35;
          return (name[2] === 's' && (name[0] === 'A' || p <= 30)) ? 0.15 * sc.agg : 0.03;
        });
      } else if (isRaise) {
        this.applyClass(seat, function (p) { return p <= 2.8 ? 1 : p <= 5 ? 0.25 : 0.03; });
      } else if (a.raisesBefore === 0) { // limp
        var up = Math.min(95, 60 * sc.loose);
        this.applyClass(seat, function (p) { return p <= 4 ? 0.15 : p <= 12 ? 0.4 : p <= up ? 1 : p <= up * 1.3 ? 0.3 : 0.05; });
      } else if (a.raisesBefore === 1) { // call a raise
        var hi = Math.min(90, (a.pos === 'BB' ? 50 : 24) * sc.loose);
        this.applyClass(seat, function (p) { return p <= 2.5 ? 0.25 : p <= 6 ? 0.6 : p <= hi ? 1 : p <= hi * 1.45 ? 0.3 : 0.04; });
      } else if (a.raisesBefore === 2) { // call a 3-bet
        var c3 = 10 * sc.loose;
        this.applyClass(seat, function (p) { return p <= 1.5 ? 0.4 : p <= c3 ? 1 : p <= c3 * 1.6 ? 0.3 : 0.03; });
      } else {
        this.applyClass(seat, function (p) { return p <= 4 ? 1 : 0.1; });
      }
      return;
    }
    var board = game.h.board.slice(0, a.street + 2), bk = bucketsForBoard(board), tab;
    if (a.type === 'check') tab = LIK.check;
    else if (a.type === 'call') tab = a.street === 3 ? LIK.callRiver : LIK.call;
    else if (a.type === 'raise') tab = LIK.raise;
    else tab = (a.wasAgg && a.street === 1) ? LIK.cbet : LIK.bet;
    var f = BUCKET_KEYS.map(function (k) { return tab[k]; });
    if ((a.type === 'bet' || a.type === 'raise') && a.betFrac >= 0.8) { f[2] *= 0.6; f[3] *= 0.5; } // big bets are polarised
    if (a.type === 'bet' && a.street === 3) { f[5] = 0.2; f[6] = 0.2; } // missed draws on the river
    for (i = 0; i < 1326; i++) {
      if (bk[i] < 0) { w[i] = 0; continue; }
      w[i] *= f[bk[i]];
    }
  };
  // Share of the range in each bucket right now (for explanations).
  RangeTracker.prototype.summary = function (seat, board) {
    var w = this.w[seat], out = { S: 0, G: 0, M: 0, W: 0, A: 0, D: 0, d: 0 }, tot = 0, i;
    if (board.length < 3) return null;
    var bk = bucketsForBoard(board);
    for (i = 0; i < 1326; i++) if (bk[i] >= 0 && w[i] > 0) { out[BUCKET_KEYS[bk[i]]] += w[i]; tot += w[i]; }
    if (tot > 0) BUCKET_KEYS.forEach(function (k) { out[k] /= tot; });
    return out;
  };
  // Weight of each of the 169 classes (0..1) for drawing a range grid.
  RangeTracker.prototype.classWeights = function (seat, dead) {
    var w = this.w[seat], sum = new Float32Array(169), cnt = new Float32Array(169), u = new Uint8Array(52), i;
    (dead || []).forEach(function (c) { u[c] = 1; });
    for (i = 0; i < 1326; i++) { if (u[PL.CA[i]] || u[PL.CB[i]]) continue; sum[PL.CCLASS[i]] += w[i]; cnt[PL.CCLASS[i]]++; }
    var mx = 0;
    for (i = 0; i < 169; i++) { sum[i] = cnt[i] ? sum[i] / cnt[i] : 0; if (sum[i] > mx) mx = sum[i]; }
    if (mx > 0) for (i = 0; i < 169; i++) sum[i] /= mx;
    return sum;
  };

  PL.CLASS_PCT = CLASS_PCT; PL.pctOf = pctOf; PL.topPercentFlags = topPercentFlags; PL.tierOf = tierOf;
  PL.CHART_STR = CHART_STR; PL.CHARTS = CHARTS; PL.chartAdvice = chartAdvice; PL.preflopSituation = preflopSituation;
  PL.RangeTracker = RangeTracker; PL.bucketsForBoard = bucketsForBoard; PL.OPEN_W = OPEN_W;
})(typeof window !== 'undefined' ? window : globalThis);
