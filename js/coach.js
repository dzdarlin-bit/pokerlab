/* PokerLab - the coach: advice for the hero's decision, a verdict on what the hero did, and reads on opponents.
   Equity against "likely hands" is an estimate built from the betting so far, not a solver answer. */
(function (root) {
  'use strict';
  var PL = root.PL;
  function pct(x) { return Math.round(x * 100) + '%'; }
  function bbs(game, chips) { var v = chips / game.bb; return (Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + ' bb'; }
  function roundTo(game, x) { var u = game.bb / 2; return Math.round(x / u) * u; }
  function clampTo(L, to) { return Math.max(L.minTo, Math.min(L.maxTo, to)); }

  var LEAKS = {
    loose: 'Playing too many hands before the flop', tight: 'Folding hands that should be played', passive: 'Calling or limping where a raise is better',
    badcall: 'Calling without the right price', badfold: 'Folding when the price was right', value: 'Missing value with strong hands',
    bluff: 'Bluffing in bad spots', sizing: 'Bet sizes that are too small or too big'
  };

  function readPlayer(st) {
    if (!st || st.hands < 15) return null;
    var v = 100 * st.vpip / st.hands, r = 100 * st.pfr / st.hands, conf = st.hands >= 40 ? '' : ' (small sample)';
    var o = { vpip: v, pfr: r };
    if (v >= 38 && r >= 24) { o.type = 'Maniac'; o.tip = 'Raises with almost anything. Call down with good pairs; do not try to bluff.'; }
    else if (v >= 36 && r < 14) { o.type = 'Calling station'; o.tip = 'Calls too much. Never bluff; bet good hands bigger.'; }
    else if (v < 14) { o.type = 'Very tight'; o.tip = 'Only plays premium hands. Steal the blinds; fold to their raises.'; }
    else if (v >= 24 && r >= 17) { o.type = 'Loose-aggressive'; o.tip = 'Bets a lot with weak hands too. Do not fold decent hands easily.'; }
    else if (r >= 11 && v - r <= 9) { o.type = 'Tight-aggressive'; o.tip = 'Solid. Respect big bets; steal blinds when they are in them.'; }
    else { o.type = 'Casual / passive'; o.tip = 'Limps and calls, gives up when missing. Bet when they check; fold when they bet big.'; }
    o.type += conf;
    return o;
  }
  function isSticky(st) { return st && st.hands >= 25 && st.vpip / st.hands >= 0.36 && st.pfr / st.hands < 0.14; }

  function opponents(game, seat) {
    var h = game.h, out = [];
    for (var i = 0; i < game.n; i++) if (i !== seat && !h.folded[i]) out.push(i);
    return out;
  }
  function rangeText(sum) {
    if (!sum) return '';
    var strong = sum.S + sum.G, med = sum.M + sum.W, dr = sum.D + sum.d, air = sum.A;
    return pct(strong) + ' strong hands, ' + pct(med) + ' medium or weak pairs, ' + pct(dr) + ' draws, ' + pct(air) + ' nothing';
  }

  // ---------- preflop ----------
  function advisePreflop(game, seat) {
    var h = game.h, L = game.legal(seat), bb = game.bb, hole = h.hole[seat], p = game.players[seat];
    var ca = PL.chartAdvice(game, seat), s = ca.sit, pos = ca.pos, cls = PL.handClass(hole), top = PL.pctOf(hole);
    var adv = { street: 0, pre: true, chart: ca.chart, chartName: ca.name, hand: cls, top: top, numbers: {}, reasons: [], alt: [], leak: null };
    var potOdds = L.toCall / (L.pot + L.toCall || 1);
    adv.numbers = { pot: L.pot, toCall: L.toCall, potOdds: potOdds };
    adv.handDesc = cls + ' (top ' + (top < 10 ? top.toFixed(1) : Math.round(top)) + '% of starting hands)';
    var opps = opponents(game, seat);

    // facing a bet that commits a big part of the stack: use equity against the raiser's likely range
    if (s.raises >= 1 && L.toCall > 0 && (L.toCall >= 0.35 * p.stack || !L.canRaise && s.raises >= 2)) {
      var eq = PL.equityVsRanges(hole, [], opps.map(function (o) { return game.tracker.w[o]; }), 2500).eq;
      adv.numbers.eq = eq; adv.numbers.need = potOdds; adv.numbers.evCall = eq * (L.pot + L.toCall) - L.toCall;
      adv.action = eq >= potOdds + 0.02 ? 'call' : 'fold';
      if (Math.abs(eq - potOdds) < 0.04) adv.alt = ['call', 'fold'];
      adv.headline = adv.action === 'call' ? 'Call: you have the odds' : 'Fold: not enough equity for the price';
      adv.reasons.push('This is effectively an all-in decision, so it is pure maths: you need ' + pct(potOdds) + ' equity (call ' + L.toCall + ' to win ' + L.pot + ').');
      adv.reasons.push('Against the hands this opponent is likely to have, ' + cls + ' wins about ' + pct(eq) + ' of the time (estimate).');
      return adv;
    }

    adv.action = ca.action; adv.reasons.push(ca.note);
    if (ca.action === 'raise') {
      var to;
      if (s.raises === 0) to = (pos === 'SB' ? 3 : 2.5) * bb + s.limpers * bb + (pos === 'BB' ? 1.5 * bb : 0);
      else if (s.raises === 1) to = h.currentBet * ((pos === 'SB' || pos === 'BB') ? 4 : 3) + s.callers * h.currentBet * 0.8;
      else to = h.currentBet * 2.3;
      to = roundTo(game, to);
      if (to >= 0.45 * L.maxTo) to = L.maxTo;
      adv.to = clampTo(L, to);
      if (!L.canRaise) { adv.action = 'call'; }
      adv.headline = s.raises === 0 ? 'Raise to ' + bbs(game, adv.to) : s.raises === 1 ? 'Re-raise (3-bet) to ' + bbs(game, adv.to) : adv.to >= L.maxTo ? 'Go all-in' : 'Re-raise to ' + bbs(game, adv.to);
      if (s.raises === 0) adv.reasons.push(cls + ' is inside the recommended opening range for ' + pos + '. Raising can win the blinds now and gives you the lead after the flop.');
      else adv.reasons.push(cls + ' is strong enough to re-raise here: you get more money in while ahead and often win the pot right away.');
      if (s.raises >= 1) adv.alt = ['call'];
    } else if (ca.action === 'call') {
      adv.headline = ca.okLimp ? 'Call (limp behind) is fine' : 'Call';
      adv.reasons.push(ca.okLimp ? 'With limpers already in, a speculative hand can see a cheap flop in position. Raising is also fine.' : cls + ' plays well after the flop but is not strong enough to re-raise for value.');
      if (ca.okLimp) adv.alt = ['raise', 'fold'];
    } else if (ca.action === 'check') {
      adv.headline = 'Check and see a free flop';
    } else {
      adv.headline = 'Fold';
      adv.reasons.push(cls + ' is outside the range for this spot. Hands like this lose money over time here, mostly by making second-best pairs.');
      if (s.raises >= 1 && potOdds < 0.2 && pos === 'BB') { adv.alt = ['call']; adv.reasons.push('The price is very good (' + pct(potOdds) + ' needed), so a call is acceptable.'); }
    }
    return adv;
  }

  // ---------- postflop ----------
  function advisePostflop(game, seat) {
    var h = game.h, L = game.legal(seat), p = game.players[seat], hole = h.hole[seat], board = h.board, street = h.street;
    var opps = opponents(game, seat), nOpp = opps.length;
    var info = PL.handInfo(hole, board), ranges = opps.map(function (o) { return game.tracker.w[o]; });
    var eq = PL.equityVsRanges(hole, board, ranges, 2000).eq;
    var pot = L.pot, toCall = L.toCall, potOdds = toCall / (pot + toCall || 1);
    var unseen = 52 - 2 - board.length, toCome = 5 - board.length, outs = street < 3 ? info.draws.outs : 0;
    var behind = p.stack - toCall, spr = Math.min(p.stack, Math.max.apply(null, opps.map(function (o) { return game.players[o].stack + h.bet[o]; }))) / Math.max(1, pot);
    var adv = {
      street: street, pre: false, reasons: [], alt: [], leak: null, info: info,
      handDesc: PL.describeMade(hole, board),
      numbers: { eq: eq, pot: pot, toCall: toCall, potOdds: potOdds, need: potOdds, outs: outs, spr: spr, nOpp: nOpp,
        hit1: outs ? PL.hitChance(outs, 1, unseen) : 0, hit2: outs && toCome === 2 ? PL.hitChance(outs, 2, unseen) : 0 }
    };
    var main = opps[0], sum = game.tracker.summary(main, board);
    adv.rangeText = nOpp === 1 && sum ? game.players[main].name + '\'s likely hands now: ' + rangeText(sum) + '.' : '';
    var sticky = opps.some(function (o) { return isSticky(game.players[o].stats); });
    var strongDraw = street < 3 && (info.draws.fd || info.draws.oesd), valueT = 0.62 + 0.06 * (nOpp - 1);
    var N = adv.numbers;
    adv.reasons.push('You have ' + adv.handDesc + '. Against ' + (nOpp === 1 ? 'this opponent\'s likely hands' : 'these ' + nOpp + ' opponents') + ' you win about ' + pct(eq) + ' of the time (estimate).');

    if (toCall === 0) {
      var wasAgg = h.prevAggressor === seat || h.actions.some(function (a) { return a.street === street - 1 && a.seat === seat && (a.type === 'bet' || a.type === 'raise'); });
      if (!L.canRaise) { adv.action = 'check'; adv.headline = 'Check'; return adv; }
      if (eq >= valueT) {
        var f = eq >= 0.8 ? 0.75 : 0.55; if (sticky) f += 0.2; if (street === 1 && eq < 0.8 && nOpp === 1) f = 0.4;
        adv.action = 'raise'; adv.to = clampTo(L, roundTo(game, f * pot)); adv.kind = 'value';
        adv.headline = 'Bet ' + adv.to + ' for value (about ' + pct(adv.to / pot) + ' of the pot)';
        adv.reasons.push('You are ahead of most hands that will call, so betting makes money. Checking lets worse hands see free cards.');
        if (sticky) adv.reasons.push('This opponent calls too much, so bet bigger than usual.');
        if (eq >= 0.9 && street < 3 && nOpp === 1) { adv.alt = ['check']; adv.reasons.push('With a hand this strong a check to trap is acceptable, but betting usually wins more.'); }
        return adv;
      }
      if (strongDraw && nOpp <= 2 && !sticky) {
        adv.action = 'raise'; adv.to = clampTo(L, roundTo(game, 0.5 * pot)); adv.kind = 'semi'; adv.alt = ['check'];
        adv.headline = 'Bet ' + adv.to + ' as a semi-bluff (or check)';
        adv.reasons.push('You have ' + outs + ' outs: about ' + pct(N.hit1) + ' to hit on the next card' + (N.hit2 ? ', ' + pct(N.hit2) + ' by the river' : '') + '. A bet can win the pot now, and you can still improve if called. That is two ways to win.');
        return adv;
      }
      if (street === 1 && wasAgg && nOpp === 1 && !sticky && eq >= 0.3) {
        adv.action = 'raise'; adv.to = clampTo(L, roundTo(game, 0.33 * pot)); adv.kind = 'cbet'; adv.alt = ['check'];
        adv.headline = 'Small continuation bet of ' + adv.to + ' (or check)';
        adv.reasons.push('You raised before the flop, so your range looks strong. A small bet (one third of the pot) only needs to work 25% of the time to break even, and most hands miss the flop.');
        return adv;
      }
      adv.action = 'check'; adv.headline = 'Check';
      if (eq >= 0.4) adv.reasons.push('Your hand has showdown value but is not strong enough to bet: better hands call and worse hands fold. Check and try to reach showdown cheaply.');
      else adv.reasons.push('You have little, and a bluff here is unlikely to work' + (sticky ? ' against a player who calls too much.' : nOpp > 1 ? ' against several opponents.' : '.') + ' Check and give up unless you improve.');
      if (eq < 0.4 && nOpp === 1 && !sticky && street < 3) adv.alt = ['raise'];
      return adv;
    }

    // facing a bet
    var evCall = eq * (pot + toCall) - toCall;
    N.evCall = evCall;
    var implied = 0;
    if (street < 3 && outs >= 4 && behind > 2 * toCall) implied = (info.draws.nutFd || info.draws.oesd) ? 0.07 : outs >= 8 ? 0.05 : 0.03;
    N.implied = implied; N.need = potOdds;
    var raiseT = 0.8 + 0.04 * (nOpp - 1);
    adv.reasons.push('Pot odds: you must call ' + toCall + ' to win ' + pot + ', so you need at least ' + pct(potOdds) + ' equity. ' + (eq >= potOdds ? 'You have more than that.' : 'You have less than that.'));
    if (outs) adv.reasons.push('Outs: ' + outs + '. Chance to hit on the next card ' + pct(N.hit1) + ' (rule of 2: ' + outs * 2 + '%)' + (N.hit2 ? ', by the river ' + pct(N.hit2) + ' (rule of 4: ' + outs * 4 + '%)' : '') + '.');
    if (eq >= raiseT && L.canRaise) {
      var to = h.currentBet + 0.75 * (pot + toCall);
      to = roundTo(game, to); if (to >= 0.6 * L.maxTo) to = L.maxTo;
      adv.action = 'raise'; adv.to = clampTo(L, to); adv.kind = 'value'; adv.alt = ['call'];
      adv.headline = (adv.to >= L.maxTo ? 'Raise all-in' : 'Raise to ' + adv.to) + ' for value';
      adv.reasons.push('Your hand beats almost everything they can have. Raise to build the pot while you are ahead. Calling is acceptable but usually wins less.');
      return adv;
    }
    if (eq >= potOdds + 0.03) {
      adv.action = 'call'; adv.headline = 'Call (worth about +' + bbs(game, evCall) + ' on average)';
      adv.reasons.push('Calling has positive expected value: ' + pct(eq) + ' x ' + (pot + toCall) + ' - ' + toCall + ' = ' + (evCall >= 0 ? '+' : '') + Math.round(evCall) + ' chips on average. Your hand is not strong enough to raise.');
      if (eq < potOdds + 0.07) adv.alt = ['fold'];
      return adv;
    }
    if (eq + implied >= potOdds) {
      adv.action = 'call'; adv.alt = ['fold']; adv.headline = 'Call (implied odds)';
      adv.reasons.push('The direct price is slightly short, but when you hit you can win more on later streets (implied odds), because there are still ' + bbs(game, behind) + ' behind. Close decision.');
      return adv;
    }
    adv.action = 'fold'; adv.headline = 'Fold (calling loses about ' + bbs(game, -evCall) + ' on average)';
    adv.reasons.push('You need ' + pct(potOdds) + ' but have about ' + pct(eq) + '. Calling loses chips in the long run, even though it wins sometimes.');
    if (eq >= potOdds - 0.04) adv.alt = ['call'];
    if (adv.rangeText) adv.reasons.push(adv.rangeText);
    return adv;
  }

  function advise(game, seat) { return game.h.street === 0 ? advisePreflop(game, seat) : advisePostflop(game, seat); }

  // ---------- verdict on what the hero chose ----------
  // action: {type:'fold'|'check'|'call'|'raise', to}. Returns {level:'ok'|'inaccuracy'|'mistake', msg, leak, cost}
  function judge(game, seat, action, adv) {
    var L = game.legal(seat), type = action.type === 'bet' ? 'raise' : action.type, N = adv.numbers, v = { level: 'ok', msg: '', leak: null, cost: 0 };
    if (type === 'fold' && L.canCheck) { v.level = 'mistake'; v.msg = 'Never fold when you can check for free.'; v.leak = 'badfold'; return v; }
    function set(level, leak, msg, cost) { v.level = level; v.leak = leak; v.msg = msg; v.cost = cost || 0; return v; }
    var sameAsAdvice = type === adv.action || adv.alt.indexOf(type) >= 0;

    if (adv.pre) {
      if (N.eq != null) { // all-in maths spot
        var d = N.eq - N.need;
        if (type === 'fold' && d > 0.04) return set(d > 0.1 ? 'mistake' : 'inaccuracy', 'badfold', 'You had ' + pct(N.eq) + ' equity and only needed ' + pct(N.need) + '. Folding gives up about ' + bbs(game, N.evCall) + '.', N.evCall);
        if (type !== 'fold' && d < -0.04) return set(d < -0.1 ? 'mistake' : 'inaccuracy', 'badcall', 'You needed ' + pct(N.need) + ' equity but have about ' + pct(N.eq) + '. This call loses about ' + bbs(game, -N.evCall) + ' on average.', -N.evCall);
        return v;
      }
      if (sameAsAdvice) return v;
      var ch = adv.chart, id = PL.CLASS_ID[adv.hand], sit = PL.preflopSituation(game, seat);
      var inChart = ch && ((ch.raise && ch.raise[id]) || (ch.call && ch.call[id]));
      var width = ch ? PL.rangePercent(ch.raise) + (ch.call ? PL.rangePercent(ch.call) : 0) : 0;
      if (adv.action === 'fold') {
        var near = adv.top <= width * 1.3 + 3;
        if (type === 'call' && sit.raises === 0 && sit.limpers === 0) return set('mistake', 'passive', 'Open-limping (just calling the big blind first in) is a leak, and ' + adv.hand + ' is not in the opening range for this seat anyway. Raise or fold.');
        return set(near ? 'inaccuracy' : 'mistake', 'loose', adv.hand + ' is outside the recommended range for "' + adv.chartName + '" (about the top ' + Math.round(width) + '% of hands). ' + (near ? 'It is close, but slightly losing.' : 'Playing it costs money over time.'));
      }
      if (type === 'fold') {
        var premium = PL.tierOf(game.h.hole[seat]) <= 4 || adv.top <= width * 0.5;
        return set(premium ? 'mistake' : 'inaccuracy', 'tight', adv.hand + ' is a profitable hand in this spot ("' + adv.chartName + '"). ' + (premium ? 'Folding it gives up real money.' : 'Folding is too tight.'));
      }
      if (adv.action === 'raise' && (type === 'call' || type === 'check')) {
        if (sit.raises === 0) return set(type === 'check' ? 'inaccuracy' : 'mistake', 'passive', type === 'check' ? 'With ' + adv.hand + ' you should raise here to build the pot and thin the field.' : 'Do not limp with ' + adv.hand + '. Raise: you can win the blinds now and you take the lead in the hand.');
        return set('inaccuracy', 'passive', adv.hand + ' is strong enough to re-raise here. Just calling lets opponents see the flop cheaply and hides nothing.');
      }
      if (adv.action === 'call' && type === 'raise') return set(inChart ? 'inaccuracy' : 'mistake', 'loose', 'Re-raising with ' + adv.hand + ' turns a good calling hand into a bluff: worse hands fold and better hands continue.');
      if (adv.action === 'check' && type === 'raise') return set('inaccuracy', 'loose', adv.hand + ' is too weak to raise from the big blind. Take the free flop.');
      return v;
    }

    // postflop
    var eq = N.eq, valueT = 0.62 + 0.06 * (N.nOpp - 1);
    if (N.toCall > 0) {
      var need = N.need, margin = eq - need, imp = N.implied || 0;
      if (type === 'fold') {
        if (margin > 0.1) return set('mistake', 'badfold', 'You had about ' + pct(eq) + ' equity and needed only ' + pct(need) + '. Folding gives up about ' + bbs(game, N.evCall) + ' on average.', N.evCall);
        if (margin > 0.04) return set('inaccuracy', 'badfold', 'Slightly too tight: about ' + pct(eq) + ' equity against ' + pct(need) + ' needed.', N.evCall);
        return v;
      }
      if (type === 'call') {
        if (margin + imp < -0.1) return set('mistake', 'badcall', 'You needed ' + pct(need) + ' equity but have about ' + pct(eq) + '. This call loses about ' + bbs(game, -N.evCall) + ' on average.', -N.evCall);
        if (margin + imp < -0.04) return set('inaccuracy', 'badcall', 'The price is a little too high: ' + pct(eq) + ' equity against ' + pct(need) + ' needed.', -N.evCall);
        if (adv.action === 'raise' && eq >= 0.9 && game.h.street === 3) return set('inaccuracy', 'value', 'On the river with a hand this strong, raise. There are no more streets to get paid on.');
        return v;
      }
      if (type === 'raise') {
        if (adv.action === 'raise') return v;
        var draw = adv.info.draws.fd || adv.info.draws.oesd;
        if (draw && game.h.street < 3) return v; // semi-bluff raise is a fine play
        if (eq < 0.45) return set(eq < 0.3 ? 'mistake' : 'inaccuracy', 'bluff', 'A bluff-raise here is risky: you have about ' + pct(eq) + ' equity and they have shown strength by betting.');
        return set('inaccuracy', 'value', 'Your hand is good but not good enough to raise: mostly better hands will continue. Calling keeps their bluffs in.');
      }
      return v;
    }
    if (type === 'check') {
      if (adv.action === 'raise' && adv.kind === 'value' && adv.alt.indexOf('check') < 0) return set(eq >= 0.8 ? 'mistake' : 'inaccuracy', 'value', 'You are ahead (about ' + pct(eq) + ' equity). Checking gives a free card and wins nothing from worse hands. Bet for value.');
      return v;
    }
    if (type === 'raise') {
      var frac = (action.to - game.h.currentBet) / Math.max(1, N.pot);
      if (adv.action === 'check' && adv.alt.indexOf('raise') < 0) {
        if (eq < 0.4) return set('inaccuracy', 'bluff', 'This bluff is unlikely to work here' + (N.nOpp > 1 ? ' against ' + N.nOpp + ' opponents' : ' against a player who calls a lot') + '.');
        if (eq < valueT) return set('inaccuracy', 'value', 'Betting a medium hand: better hands call and worse hands fold. Checking usually does better.');
      }
      if (frac < 0.2 && N.pot >= 6 * game.bb && action.to < L.maxTo) return set('inaccuracy', 'sizing', 'That bet is tiny (' + pct(frac) + ' of the pot). It gives opponents a great price to call. Use a third of the pot or more.');
      if (frac > 1.6 && !(action.to >= L.maxTo && N.spr < 1.6)) return set('inaccuracy', 'sizing', 'That is a very large bet (' + pct(frac) + ' of the pot). Only hands that beat you will call.');
      return v;
    }
    return v;
  }

  PL.coach = { advise: advise, judge: judge, readPlayer: readPlayer, LEAKS: LEAKS, pct: pct, bbs: bbs };
})(typeof window !== 'undefined' ? window : globalThis);
