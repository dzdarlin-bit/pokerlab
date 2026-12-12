/* PokerLab - No-Limit Texas Hold'em cash game engine (3 to 6 players). No UI code here. */
(function (root) {
  'use strict';
  var PL = root.PL;
  var POS_NAMES = {
    3: ['BTN', 'SB', 'BB'], 4: ['BTN', 'SB', 'BB', 'CO'], 5: ['BTN', 'SB', 'BB', 'UTG', 'CO'], 6: ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO']
  };
  var STREET_NAMES = ['preflop', 'flop', 'turn', 'river'];

  function newStats() { return { hands: 0, vpip: 0, pfr: 0, bets: 0, calls: 0, sawFlop: 0, wtsd: 0, wonSd: 0, net: 0 }; }

  function Game(opts) {
    this.sb = opts.sb || 5; this.bb = opts.bb || 10; this.buyin = opts.buyin || 1000;
    this.players = opts.players.map(function (p, i) {
      return { seat: i, name: p.name, isHero: !!p.isHero, profile: p.profile || null, stack: p.stack || (opts.buyin || 1000), stats: p.stats || newStats(), tilt: 0, rebuys: 0 };
    });
    this.n = this.players.length;
    this.button = opts.button != null ? opts.button : PL.randInt(this.n);
    this.handNo = 0; this.h = null;
    this.tracker = new PL.RangeTracker(this.n);
  }
  Game.prototype.posName = function (seat) { return POS_NAMES[this.n][(seat - this.h.button + this.n) % this.n]; };

  Game.prototype.startHand = function (preset) {
    preset = preset || {};
    var g = this, n = this.n, i;
    this.handNo++;
    this.button = preset.button != null ? preset.button : (this.button + 1) % n;
    this.players.forEach(function (p) { // rebuy rules: bots top up below 30 big blinds, the hero when broke
      if (p.isHero ? p.stack < g.bb : p.stack < 30 * g.bb) { p.stack = g.buyin; p.rebuys++; p.justRebought = true; } else p.justRebought = false;
    });
    var h = this.h = {
      no: this.handNo, button: this.button, board: [], street: 0, pot: 0,
      hole: [], bet: [], total: [], folded: [], allin: [], acted: [], locked: [],
      toAct: -1, currentBet: 0, minRaise: this.bb, aggressor: -1, prevAggressor: -1, pfAggressor: -1,
      actions: [], log: [], over: false, result: null, allInEV: null,
      startStacks: this.players.map(function (p) { return p.stack; }), vpipDone: [], pfrDone: []
    };
    var deck = preset.deck ? preset.deck.slice() : PL.shuffle(PL.newDeck());
    if (preset.holes || preset.board) { // remove preset cards from the deck
      var used = {};
      (preset.holes || []).forEach(function (hc) { if (hc) { used[hc[0]] = 1; used[hc[1]] = 1; } });
      (preset.board || []).forEach(function (c) { used[c] = 1; });
      deck = deck.filter(function (c) { return !used[c]; });
    }
    for (i = 0; i < n; i++) {
      h.hole.push(preset.holes && preset.holes[i] ? preset.holes[i].slice() : [deck.pop(), deck.pop()]);
      h.bet.push(0); h.total.push(0); h.folded.push(false); h.allin.push(false); h.acted.push(false); h.locked.push(false);
      h.vpipDone.push(false); h.pfrDone.push(false);
      this.players[i].stats.hands++;
    }
    h.deck = deck; h.presetBoard = preset.board ? preset.board.slice() : null;
    this.tracker.reset();
    var sbSeat = (this.button + 1) % n, bbSeat = (this.button + 2) % n;
    this._post(sbSeat, this.sb); this._post(bbSeat, this.bb);
    h.log.push({ t: 'blinds', sb: sbSeat, bb: bbSeat });
    h.currentBet = this.bb; h.minRaise = this.bb;
    h.toAct = this._nextToAct(bbSeat);
    if (h.toAct < 0) this._closeStreet();
    return h;
  };
  Game.prototype._post = function (seat, amt) {
    var h = this.h, p = this.players[seat];
    amt = Math.min(amt, p.stack);
    p.stack -= amt; h.bet[seat] += amt; h.total[seat] += amt; h.pot += amt;
    if (p.stack === 0) h.allin[seat] = true;
  };
  Game.prototype._alive = function () { var h = this.h, out = []; for (var i = 0; i < this.n; i++) if (!h.folded[i]) out.push(i); return out; };
  Game.prototype._canAct = function () { var h = this.h, out = []; for (var i = 0; i < this.n; i++) if (!h.folded[i] && !h.allin[i]) out.push(i); return out; };
  Game.prototype._nextToAct = function (from) {
    var h = this.h, n = this.n, can = this._canAct();
    if (can.length === 1 && h.bet[can[0]] >= h.currentBet) return -1;
    for (var i = 1; i <= n; i++) {
      var s = (from + i) % n;
      if (!h.folded[s] && !h.allin[s] && (!h.acted[s] || h.bet[s] < h.currentBet)) return s;
    }
    return -1;
  };

  Game.prototype.legal = function (seat) {
    var h = this.h, p = this.players[seat], toCall = Math.max(0, h.currentBet - h.bet[seat]);
    var maxTo = h.bet[seat] + p.stack, others = 0;
    for (var i = 0; i < this.n; i++) if (i !== seat && !h.folded[i] && !h.allin[i]) others++;
    return {
      toCall: Math.min(toCall, p.stack), canCheck: toCall === 0, pot: h.pot,
      canRaise: p.stack > toCall && !h.locked[seat] && others > 0,
      minTo: Math.min(maxTo, h.currentBet + h.minRaise), maxTo: maxTo
    };
  };

  // action: {type:'fold'|'check'|'call'|'raise', to: total chips in front of the player this street}
  Game.prototype.act = function (seat, action) {
    var h = this.h, p = this.players[seat], L = this.legal(seat), n = this.n, i;
    if (h.over || seat !== h.toAct) throw new Error('Not this seat\'s turn: ' + seat);
    var type = action.type === 'bet' ? 'raise' : action.type;
    if (type === 'check' && !L.canCheck) type = 'fold';
    if (type === 'fold' && L.canCheck) type = 'check';
    if (type === 'raise' && !L.canRaise) type = L.toCall > 0 ? 'call' : 'check';
    if (type === 'call' && L.toCall === 0) type = 'check';
    var rec = {
      seat: seat, street: h.street, type: type, amount: 0, to: h.bet[seat], potBefore: h.pot, toCall: L.toCall,
      pos: this.posName(seat), raisesBefore: 0, limpersBefore: 0, wasAgg: h.prevAggressor === seat, betFrac: 0, allin: false,
      nAlive: this._alive().length
    };
    h.actions.forEach(function (a) {
      if (a.street !== h.street) return;
      if (a.type === 'raise' || a.type === 'bet') rec.raisesBefore++;
      else if (a.type === 'call' && rec.raisesBefore === 0) rec.limpersBefore++;
    });
    var st = p.stats;
    if (type === 'fold') {
      h.folded[seat] = true;
    } else if (type === 'call') {
      rec.amount = L.toCall; this._post(seat, L.toCall); rec.to = h.bet[seat];
    } else if (type === 'raise') {
      var to = Math.round(action.to);
      if (!(to >= L.minTo)) to = L.minTo;
      if (to > L.maxTo) to = L.maxTo;
      var raiseBy = to - h.currentBet, add = to - h.bet[seat];
      rec.betFrac = raiseBy / Math.max(1, h.pot + L.toCall);
      rec.type = h.currentBet === 0 ? 'bet' : 'raise';
      rec.amount = add; this._post(seat, add); rec.to = to;
      if (raiseBy >= h.minRaise) {
        h.minRaise = raiseBy;
        for (i = 0; i < n; i++) if (i !== seat) { h.acted[i] = false; h.locked[i] = false; }
      } else { // short all-in: players who already acted may call but not re-raise
        for (i = 0; i < n; i++) if (i !== seat && h.acted[i]) h.locked[i] = true;
      }
      h.currentBet = to; h.aggressor = seat;
      if (h.street === 0) h.pfAggressor = seat;
    }
    h.acted[seat] = true;
    rec.allin = h.allin[seat];
    if (h.street === 0) {
      if ((rec.type === 'call' || rec.type === 'raise' || rec.type === 'bet') && !h.vpipDone[seat]) { h.vpipDone[seat] = true; st.vpip++; }
      if ((rec.type === 'raise' || rec.type === 'bet') && !h.pfrDone[seat]) { h.pfrDone[seat] = true; st.pfr++; }
    } else {
      if (rec.type === 'raise' || rec.type === 'bet') st.bets++; else if (rec.type === 'call') st.calls++;
    }
    h.actions.push(rec); h.log.push({ t: 'action', a: rec });
    this.tracker.onAction(this, rec);
    this._advance(seat);
    return rec;
  };

  Game.prototype._advance = function (seat) {
    var h = this.h;
    if (this._alive().length === 1) { this._refundUncalled(); this._finish(false); return; }
    var nx = this._nextToAct(seat);
    if (nx >= 0) { h.toAct = nx; return; }
    this._closeStreet();
  };
  Game.prototype._closeStreet = function () {
    var h = this.h;
    this._refundUncalled();
    h.prevAggressor = h.aggressor;
    if (h.street === 3) { this._finish(true); return; }
    if (this._canAct().length <= 1) { this._runOut(); return; }
    this._deal();
    h.toAct = this._nextToAct(h.button);
    if (h.toAct < 0) this._closeStreet();
  };
  Game.prototype._deal = function () {
    var h = this.h, k = h.street === 0 ? 3 : 1, i;
    h.street++;
    for (i = 0; i < k; i++) h.board.push(h.presetBoard && h.presetBoard.length > h.board.length ? h.presetBoard[h.board.length] : h.deck.pop());
    for (i = 0; i < this.n; i++) { h.bet[i] = 0; h.acted[i] = false; h.locked[i] = false; }
    h.currentBet = 0; h.minRaise = this.bb; h.aggressor = -1;
    h.log.push({ t: 'street', street: h.street, board: h.board.slice() });
    if (h.street === 1) for (i = 0; i < this.n; i++) if (!h.folded[i]) this.players[i].stats.sawFlop++;
  };
  Game.prototype._refundUncalled = function () {
    var h = this.h, m1 = -1, v1 = 0, v2 = 0, i;
    for (i = 0; i < this.n; i++) {
      if (h.bet[i] > v1) { v2 = v1; v1 = h.bet[i]; m1 = i; } else if (h.bet[i] > v2) v2 = h.bet[i];
    }
    if (m1 >= 0 && v1 > v2) {
      var d = v1 - v2;
      this.players[m1].stack += d; h.bet[m1] -= d; h.total[m1] -= d; h.pot -= d; h.currentBet = v2;
      if (h.allin[m1]) h.allin[m1] = false;
      h.log.push({ t: 'refund', seat: m1, amount: d });
    }
  };

  // Who gets what for a given final board. Pure: does not change the game.
  Game.prototype.payouts = function (board) {
    var h = this.h, n = this.n, pay = [], vals = [], i, hand;
    for (i = 0; i < n; i++) {
      pay.push(0);
      if (h.folded[i]) vals.push(-1);
      else { hand = board.slice(0, 5); hand.push(h.hole[i][0], h.hole[i][1]); vals.push(PL.evaluate(hand)); }
    }
    var levels = h.total.filter(function (t) { return t > 0; }).sort(function (a, b) { return a - b; });
    levels = levels.filter(function (x, k) { return k === 0 || x !== levels[k - 1]; });
    var pots = [], prev = 0;
    levels.forEach(function (lv) {
      var amount = 0, elig = [];
      for (i = 0; i < n; i++) if (h.total[i] >= lv) { amount += lv - prev; if (!h.folded[i]) elig.push(i); }
      var last = pots[pots.length - 1];
      if (!elig.length && last) last.amount += amount;
      else if (last && last.elig.join() === elig.join()) last.amount += amount;
      else pots.push({ amount: amount, elig: elig });
      prev = lv;
    });
    pots.forEach(function (pot) {
      var best = -1, winners = [];
      pot.elig.forEach(function (s) { if (vals[s] > best) { best = vals[s]; winners = [s]; } else if (vals[s] === best) winners.push(s); });
      if (!winners.length) return;
      var share = Math.floor(pot.amount / winners.length), rem = pot.amount - share * winners.length;
      winners.sort(function (a, b) { return ((a - h.button - 1 + n) % n) - ((b - h.button - 1 + n) % n); });
      winners.forEach(function (s, k) { pay[s] += share + (k < rem ? 1 : 0); });
      pot.winners = winners;
    });
    return { pay: pay, pots: pots, vals: vals };
  };

  Game.prototype._runOut = function () { // everyone is all-in (or only one player has chips): deal the rest
    var h = this.h, g = this, alive = this._alive(), i;
    var dead = [], sum = [], cnt;
    alive.forEach(function (s) { dead.push(h.hole[s][0], h.hole[s][1]); });
    for (i = 0; i < this.n; i++) sum.push(0);
    cnt = PL.forEachRunout(h.board, dead, function (b) {
      var r = g.payouts(b).pay;
      for (var k = 0; k < r.length; k++) sum[k] += r[k];
    }, 1500);
    h.allInEV = { street: h.street, pay: sum.map(function (x) { return x / cnt; }), eq: PL.equityHands(alive.map(function (s) { return h.hole[s]; }), h.board, 3000), seats: alive };
    h.log.push({ t: 'allin', street: h.street });
    while (h.street < 3) this._deal();
    this._finish(true);
  };

  Game.prototype._finish = function (showdown) {
    var h = this.h, g = this, alive = this._alive(), res, i;
    if (showdown) res = this.payouts(h.board);
    else { res = { pay: [], pots: [{ amount: h.pot, elig: alive, winners: alive }], vals: [] }; for (i = 0; i < this.n; i++) res.pay.push(i === alive[0] ? h.pot : 0); }
    h.over = true; h.toAct = -1;
    var net = [];
    this.players.forEach(function (p, s) {
      p.stack += res.pay[s];
      net.push(p.stack - h.startStacks[s]);
      p.stats.net += net[s];
      if (showdown && !h.folded[s]) { p.stats.wtsd++; if (res.pay[s] > 0) p.stats.wonSd++; }
      if (p.profile) { // losing a big pot puts tilt-prone players on tilt for a while
        if (net[s] <= -30 * g.bb) p.tilt = Math.min(1, p.tilt + (p.profile.tilt || 0)); else p.tilt *= 0.8;
      }
    });
    h.result = {
      showdown: showdown, pay: res.pay, pots: res.pots, vals: res.vals, net: net, alive: alive,
      winners: res.pay.map(function (x, s) { return x > 0 ? s : -1; }).filter(function (s) { return s >= 0; }),
      evNet: h.allInEV ? h.allInEV.pay.map(function (x, s) { return x - h.total[s]; }) : net
    };
    h.log.push({ t: 'result', result: h.result });
  };

  PL.Game = Game; PL.newStats = newStats; PL.STREET_NAMES = STREET_NAMES; PL.POS_NAMES = POS_NAMES;
})(typeof window !== 'undefined' ? window : globalThis);
