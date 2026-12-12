/* PokerLab - bot players modelled on the player types you meet in real low-stakes games.
   Bots see only their own cards and the public action. They never look at other players' cards. */
(function (root) {
  'use strict';
  var PL = root.PL;

  // open: % of hands raised first-in by position. limp: extra % that just call the big blind.
  var PROFILES = {
    TAG: {
      key: 'TAG', label: 'Tight-aggressive regular', short: 'Solid regular',
      desc: 'Plays few hands, raises them, and keeps betting when it makes sense. The style to copy.',
      exploit: 'Hard to exploit. Avoid big pots without a strong hand, and steal their blinds a little more: they fold when they miss.',
      open: { UTG: 14, HJ: 18, CO: 26, BTN: 42, SB: 36 }, limp: 0, limpBehind: 6, iso: 9,
      coldCall: 9, bbDefend: 32, threeBet: 4.2, threeBetBluff: 0.22, fourBetTier: 2, stackOffTier: 2, callVs3bet: 7,
      cbet: 0.62, barrel: 0.45, bluff: 0.22, agg: 0.8, slowplay: 0.12, semi: 0.6, thin: 0.35,
      callMargin: 0.03, raiseValue: 0.8, semiRaise: 0.2, bluffRaise: 0.04, openSize: 2.5, sizing: 'std', tilt: 0.1
    },
    LAG: {
      key: 'LAG', label: 'Loose-aggressive', short: 'Aggressive',
      desc: 'Plays many hands and bets and raises a lot. Puts you under pressure with bluffs and semi-bluffs.',
      exploit: 'Do not fold decent hands too easily. Let them bluff into you, and re-raise them only with strong hands.',
      open: { UTG: 19, HJ: 24, CO: 34, BTN: 52, SB: 45 }, limp: 0, limpBehind: 8, iso: 14,
      coldCall: 13, bbDefend: 42, threeBet: 6, threeBetBluff: 0.4, fourBetTier: 3, stackOffTier: 3, callVs3bet: 11,
      cbet: 0.75, barrel: 0.6, bluff: 0.38, agg: 0.9, slowplay: 0.08, semi: 0.8, thin: 0.5,
      callMargin: 0.0, raiseValue: 0.76, semiRaise: 0.35, bluffRaise: 0.1, openSize: 2.5, sizing: 'std', tilt: 0.2
    },
    NIT: {
      key: 'NIT', label: 'Very tight ("nit")', short: 'Very tight',
      desc: 'Waits for premium hands and folds almost everything else. When this player raises, believe it.',
      exploit: 'Steal their blinds constantly. When they bet big or raise, fold everything except very strong hands.',
      open: { UTG: 8, HJ: 10, CO: 14, BTN: 22, SB: 16 }, limp: 0, limpBehind: 5, iso: 5,
      coldCall: 5, bbDefend: 17, threeBet: 2.4, threeBetBluff: 0.02, fourBetTier: 1, stackOffTier: 1, callVs3bet: 4,
      cbet: 0.5, barrel: 0.22, bluff: 0.06, agg: 0.6, slowplay: 0.15, semi: 0.25, thin: 0.12,
      callMargin: 0.09, raiseValue: 0.88, semiRaise: 0.04, bluffRaise: 0.0, openSize: 3, sizing: 'std', tilt: 0.05
    },
    STATION: {
      key: 'STATION', label: 'Calling station', short: 'Calls a lot',
      desc: 'Plays far too many hands and hates folding. Calls with any pair or draw, rarely raises without a big hand.',
      exploit: 'Never bluff. Bet your good hands bigger and more often ("value bet"). When they raise, they have it.',
      open: { UTG: 5, HJ: 6, CO: 8, BTN: 10, SB: 8 }, limp: 42, limpBehind: 50, iso: 4,
      coldCall: 34, bbDefend: 62, threeBet: 2, threeBetBluff: 0.0, fourBetTier: 1, stackOffTier: 2, callVs3bet: 14,
      cbet: 0.35, barrel: 0.2, bluff: 0.06, agg: 0.4, slowplay: 0.3, semi: 0.15, thin: 0.2,
      callMargin: -0.13, raiseValue: 0.9, semiRaise: 0.03, bluffRaise: 0.0, openSize: 3, sizing: 'tell', sticky: true, tilt: 0.1
    },
    MANIAC: {
      key: 'MANIAC', label: 'Maniac', short: 'Wild',
      desc: 'Raises and bluffs constantly with almost anything. Swings wildly between huge wins and going broke.',
      exploit: 'Tighten up a little, then call down with good pairs and let them hang themselves. Expect big swings.',
      open: { UTG: 30, HJ: 35, CO: 45, BTN: 65, SB: 60 }, limp: 6, limpBehind: 15, iso: 30,
      coldCall: 22, bbDefend: 60, threeBet: 11, threeBetBluff: 0.5, fourBetTier: 4, stackOffTier: 4, callVs3bet: 20,
      cbet: 0.88, barrel: 0.75, bluff: 0.6, agg: 1.0, slowplay: 0.04, semi: 0.9, thin: 0.75,
      callMargin: -0.05, raiseValue: 0.68, semiRaise: 0.5, bluffRaise: 0.2, openSize: 3.5, sizing: 'big', tilt: 0.3
    },
    REC: {
      key: 'REC', label: 'Casual player', short: 'Casual',
      desc: 'Plays for fun: limps in, calls to "see a flop", gives up when it misses and bets big only with strong hands.',
      exploit: 'Raise their limps, bet when they check (they fold a lot), and fold when they suddenly bet big.',
      open: { UTG: 11, HJ: 13, CO: 18, BTN: 28, SB: 20 }, limp: 16, limpBehind: 26, iso: 6,
      coldCall: 17, bbDefend: 38, threeBet: 3, threeBetBluff: 0.03, fourBetTier: 1, stackOffTier: 2, callVs3bet: 8,
      cbet: 0.45, barrel: 0.2, bluff: 0.1, agg: 0.55, slowplay: 0.25, semi: 0.25, thin: 0.15,
      callMargin: 0.05, raiseValue: 0.86, semiRaise: 0.06, bluffRaise: 0.01, openSize: 3, sizing: 'tell', tilt: 0.3
    }
  };
  var NAMES = ['Mike', 'Dana', 'Luis', 'Priya', 'Sam', 'Tony', 'Hana', 'Greg', 'Nina', 'Omar', 'Kate', 'Vic', 'Rosa', 'Ben', 'Joy', 'Dmitri', 'Ana', 'Cole', 'Mei', 'Frank'];
  var TABLES = {
    mixed: { label: 'Typical low-stakes table', desc: 'A realistic mix: two regulars, a calling station, a casual player and one wild card.', types: ['TAG', 'STATION', 'REC', 'LAG', 'NIT'] },
    soft: { label: 'Soft table (beginner friendly)', desc: 'Mostly casual players and calling stations. Good for learning to value bet.', types: ['STATION', 'REC', 'REC', 'NIT', 'STATION'] },
    tough: { label: 'Tough table', desc: 'Mostly aggressive regulars. Harder, closer to a serious online game.', types: ['TAG', 'LAG', 'TAG', 'LAG', 'NIT'] },
    wild: { label: 'Wild table', desc: 'Maniacs and loose players. Huge pots and big swings: a lesson in variance.', types: ['MANIAC', 'LAG', 'STATION', 'MANIAC', 'REC'] },
    random: { label: 'Random (you work out who is who)', desc: 'Player types are hidden and random. Read them from how they play.', types: null }
  };
  function makeTable(kind) {
    var t = TABLES[kind] || TABLES.mixed, keys = Object.keys(PROFILES), types = t.types ? PL.shuffle(t.types.slice()) : [];
    while (types.length < 5) types.push(PL.pick(keys));
    var names = PL.shuffle(NAMES.slice());
    return types.map(function (k, i) { return { name: names[i], profile: PROFILES[k] }; });
  }

  function rnd() { return PL.random(); }
  function chance(p) { return rnd() < p; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  function raiseTo(game, seat, to) {
    var L = game.legal(seat), bb = game.bb;
    to = Math.round(to / (bb / 2)) * (bb / 2);
    if (to >= L.maxTo * 0.7) to = L.maxTo; // a raise that commits most of the stack is just a shove
    to = clamp(to, L.minTo, L.maxTo);
    return { type: 'raise', to: to };
  }
  function oppRanges(game, seat) {
    var h = game.h, out = [];
    for (var i = 0; i < game.n; i++) if (i !== seat && !h.folded[i]) out.push(game.tracker.w[i]);
    return out;
  }

  // ---------- preflop ----------
  function preflop(game, seat) {
    var h = game.h, p = game.players[seat], pr = p.profile, tilt = p.tilt || 0, L = game.legal(seat), bb = game.bb;
    var hole = h.hole[seat], pct = PL.pctOf(hole), tier = PL.tierOf(hole), pos = game.posName(seat), s = PL.preflopSituation(game, seat);
    var name = PL.handClass(hole), suited = name[2] === 's', pair = name[0] === name[1];
    var loose = 1 + 0.6 * tilt, noise = 0.9 + 0.2 * rnd();
    var stackBB = (p.stack + h.bet[seat]) / bb, potOdds = L.toCall / (L.pot + L.toCall || 1);
    var res;

    if (s.raises === 0) {
      if (pos === 'BB' && L.canCheck) {
        if (pct <= pr.iso * loose * noise && L.canRaise) return raiseTo(game, seat, (3 + s.limpers) * bb + bb);
        return { type: 'check' };
      }
      var T = (pr.open[pos] || 20) * loose * noise * (s.limpers ? 0.7 : 1);
      if (pct <= T && L.canRaise) {
        if (pr.sticky && pct > 3 && chance(0.35)) return { type: 'call' }; // stations limp even good hands
        return raiseTo(game, seat, (pr.openSize + s.limpers) * bb + (pos === 'SB' ? bb / 2 : 0));
      }
      var limpT = s.limpers ? Math.max(pr.limpBehind, pr.limp) : pr.limp;
      if (pos === 'SB') limpT = Math.max(limpT * 1.3, pr.limpBehind * 1.5);
      if (limpT > 0 && pct <= (T + limpT) * loose) return { type: 'call' };
      if (s.limpers && (pair || (suited && pct <= 55)) && pct <= T + 22 && (pos === 'BTN' || pos === 'CO' || pos === 'SB')) return { type: 'call' };
      return { type: 'fold' };
    }

    var raiserTo = h.currentBet, big = L.toCall >= 0.35 * p.stack || stackBB < 25;
    if (big) { // facing a bet that commits us: decide on equity against the raiser's likely range
      var eq = PL.equityVsRanges(hole, [], oppRanges(game, seat), 250).eq;
      var need = potOdds + pr.callMargin - 0.25 * tilt + 0.02;
      if (tier <= pr.stackOffTier || eq >= Math.max(need, 0.36) + 0.03) {
        if (L.canRaise && (tier <= pr.stackOffTier) && L.toCall < p.stack) return { type: 'raise', to: L.maxTo };
        return { type: 'call' };
      }
      return { type: 'fold' };
    }

    if (s.raises === 1 && !s.iRaised) {
      var sizeBB = raiserTo / bb, tight = sizeBB > 4.5 ? 0.7 : sizeBB > 3.5 ? 0.85 : 1;
      var late = s.openerPos === 'CO' || s.openerPos === 'BTN' || s.openerPos === 'SB';
      var v3 = pr.threeBet * loose * noise * (late ? 1.35 : 1);
      var ip = !(pos === 'SB' || pos === 'BB');
      var to3 = raiserTo * (ip ? 3 : 3.8) + s.callers * raiserTo * 0.8;
      if (L.canRaise) {
        if (pct <= v3) return (pr.sticky || (tier === 1 && chance(pr.slowplay))) && chance(0.5) ? { type: 'call' } : raiseTo(game, seat, to3);
        if (((suited && name[0] === 'A') || (suited && pct <= 32)) && pct > v3 && chance(pr.threeBetBluff * (late ? 1 : 0.5) * (1 + tilt))) return raiseTo(game, seat, to3);
      }
      var cc = (pos === 'BB' ? pr.bbDefend : pos === 'SB' ? pr.coldCall * 0.8 : pr.coldCall) * loose * noise * tight * (late ? 1.15 : 0.85);
      if (pos === 'BB' && s.callers) cc *= 1.15;
      if (pct <= cc) return { type: 'call' };
      if ((pair || (suited && pct <= 45)) && potOdds < 0.2 && stackBB > 60 && pr.coldCall >= 9) return { type: 'call' }; // set-mining and suited hands at a good price
      return { type: 'fold' };
    }

    if (s.raises === 1 && s.iRaised) { // someone made a short all-in over our raise
      return potOdds < 0.33 || pct <= 20 ? { type: 'call' } : { type: 'fold' };
    }

    if (s.raises === 2) {
      if (s.iRaised) {
        if (tier <= pr.fourBetTier && L.canRaise) return (tier === 1 && chance(pr.slowplay)) ? { type: 'call' } : raiseTo(game, seat, raiserTo * 2.3);
        if (pct <= pr.callVs3bet * loose * noise || (pair && potOdds < 0.3 && stackBB > 70)) return { type: 'call' };
        if (pr.key === 'MANIAC' && L.canRaise && chance(0.08 + 0.2 * tilt)) return raiseTo(game, seat, raiserTo * 2.3);
        return { type: 'fold' };
      }
      if (tier <= Math.max(1, pr.fourBetTier - 1) && L.canRaise) return raiseTo(game, seat, raiserTo * 2.4);
      if (tier <= pr.fourBetTier || pct <= pr.callVs3bet * 0.5 * loose) return { type: 'call' };
      return { type: 'fold' };
    }

    // 4-bet or more
    if (tier <= pr.stackOffTier) return L.canRaise ? { type: 'raise', to: L.maxTo } : { type: 'call' };
    if (tier <= pr.stackOffTier + 1 && potOdds < 0.3) return { type: 'call' };
    res = { type: 'fold' };
    return res;
  }

  // ---------- postflop ----------
  function betSize(pr, street, eq, bluffing, pot, nOpp) {
    var f;
    if (pr.sizing === 'big') f = 0.7 + 0.5 * rnd();
    else if (pr.sizing === 'tell') f = bluffing ? 0.3 + 0.2 * rnd() : eq >= 0.82 ? 0.8 + 0.25 * rnd() : 0.4 + 0.25 * rnd(); // strong = big, weak = small
    else f = street === 1 ? (chance(0.55) ? 0.33 : 0.6) + 0.1 * rnd() : street === 2 ? 0.6 + 0.15 * rnd() : 0.55 + 0.3 * rnd();
    if (nOpp > 1 && pr.sizing !== 'tell') f += 0.08;
    return Math.max(1, Math.round(f * pot));
  }

  function postflop(game, seat) {
    var h = game.h, p = game.players[seat], pr = p.profile, tilt = p.tilt || 0, L = game.legal(seat), bb = game.bb;
    var hole = h.hole[seat], board = h.board, street = h.street;
    var info = PL.handInfo(hole, board), ranges = oppRanges(game, seat), nOpp = ranges.length;
    var eq = PL.equityVsRanges(hole, board, ranges, 220).eq;
    var draw = street < 3 && (info.draws.fd || info.draws.oesd), gut = street < 3 && info.draws.gut;
    var pot = L.pot, valueT = 0.6 + 0.07 * (nOpp - 1);
    var bluffMul = (1 + 1.2 * tilt) * Math.pow(0.55, nOpp - 1);
    var iBetLast = false, anyBetThisStreet = false, lastAct = null, i, a;
    for (i = 0; i < h.actions.length; i++) {
      a = h.actions[i];
      if (a.street === street - 1 && a.seat === seat && (a.type === 'bet' || a.type === 'raise')) iBetLast = true;
      if (a.street === street && (a.type === 'bet' || a.type === 'raise')) { anyBetThisStreet = true; lastAct = a; }
    }
    // in position = nobody still to act behind us this street
    var lastToAct = true;
    for (i = 1; i < game.n; i++) { var sx = (seat + i) % game.n; if (sx === (h.button + 1) % game.n) break; if (!h.folded[sx] && !h.allin[sx]) { lastToAct = false; break; } }
    if (seat === h.button) lastToAct = true;

    if (L.toCall === 0) {
      if (!L.canRaise) return { type: 'check' };
      if (eq >= valueT) {
        var strong = eq >= 0.85;
        if (strong && street < 3 && chance(pr.slowplay)) return { type: 'check' };
        if (!strong && !chance(0.55 + 0.45 * pr.thin + (pr.agg - 0.6) * 0.3)) return { type: 'check' };
        return raiseTo(game, seat, betSize(pr, street, eq, false, pot, nOpp));
      }
      if (draw && chance(pr.semi * (iBetLast || street === 1 ? 1 : 0.7))) return raiseTo(game, seat, betSize(pr, street, eq, pr.sizing === 'tell', pot, nOpp));
      var pB;
      if (street === 1 && h.prevAggressor === seat) pB = pr.cbet * (eq > 0.4 ? 1 : 0.8);
      else if (street > 1 && iBetLast) pB = pr.barrel * (street === 3 ? 0.75 : 1) * (gut ? 1.3 : 1);
      else if (lastToAct) pB = pr.bluff * 0.9; // checked to us: stab
      else pB = pr.bluff * 0.3;
      if (eq >= valueT - 0.15 && eq < valueT) pB = Math.min(pB, pr.thin * 0.6); // medium hands mostly check to get to showdown
      if (chance(clamp(pB * bluffMul, 0, 0.95))) return raiseTo(game, seat, betSize(pr, street, eq, eq < 0.45, pot, nOpp));
      return { type: 'check' };
    }

    // facing a bet
    var potOdds = L.toCall / (pot + L.toCall), frac = lastAct ? lastAct.betFrac : L.toCall / Math.max(1, pot - L.toCall);
    var commit = L.toCall >= 0.5 * p.stack, madePair = info.cat >= 1 && info.pctl >= 0.45;
    var raiseT = pr.raiseValue + 0.04 * (nOpp - 1) + (commit ? 0.03 : 0);
    var sizeUp = h.currentBet + (0.55 + 0.35 * rnd()) * (pot + L.toCall);
    if (pr.sizing === 'big') sizeUp *= 1.2;
    if (L.canRaise) {
      if (eq >= raiseT && !(street < 3 && chance(pr.slowplay)) && chance(0.35 + 0.65 * pr.agg)) return raiseTo(game, seat, sizeUp);
      if (draw && !commit && chance(pr.semiRaise * (1 + tilt))) return raiseTo(game, seat, sizeUp);
      if (street < 3 && !commit && eq < 0.35 && frac <= 0.7 && chance(pr.bluffRaise * bluffMul)) return raiseTo(game, seat, sizeUp);
    }
    var implied = street < 3 && (draw || gut) && p.stack > 3 * L.toCall ? (draw ? 0.07 : 0.04) : 0;
    var need = potOdds + pr.callMargin - implied - 0.2 * tilt + (commit ? 0.03 : 0) + 0.03 * (nOpp - 1);
    if (street === 3 && frac >= 0.9) need += pr.callMargin > 0 ? 0.05 : 0; // tight players over-fold to big river bets
    if (eq >= need) return { type: 'call' };
    if (pr.sticky && (madePair || draw || (gut && frac <= 0.6)) && !(commit && eq < 0.2) && chance(frac <= 0.8 ? 0.85 : 0.55)) return { type: 'call' }; // "I have a pair, I call"
    if (pr.key === 'REC' && street === 1 && frac <= 0.5 && (madePair || draw || gut) && chance(0.6)) return { type: 'call' };
    if (L.toCall <= bb && potOdds < 0.12) return { type: 'call' };
    return { type: 'fold' };
  }

  function decide(game, seat) {
    var L = game.legal(seat), d = game.h.street === 0 ? preflop(game, seat) : postflop(game, seat);
    if (d.type === 'fold' && L.canCheck) d = { type: 'check' };
    return d;
  }
  // How long a person would take over this decision (milliseconds).
  function thinkMs(game, seat, d) {
    var L = game.legal(seat), base = d.type === 'fold' ? 450 : d.type === 'check' ? 600 : 900;
    if (L.toCall > game.h.pot * 0.4 || (d.type === 'raise' && game.h.street > 0)) base += 500;
    return base + Math.floor(rnd() * 700);
  }

  PL.PROFILES = PROFILES; PL.TABLES = TABLES; PL.makeTable = makeTable; PL.botDecide = decide; PL.botThinkMs = thinkMs;
})(typeof window !== 'undefined' ? window : globalThis);
