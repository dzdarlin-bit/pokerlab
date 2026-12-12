/* PokerLab - the Play tab: table, action bar, coach panel, hand history. */
(function (root) {
  'use strict';
  var PL = root.PL, U = PL.ui, h = U.h, coach = PL.coach;
  var WIDE_SEATS = [[50, 85], [12, 66], [12, 24], [50, 18], [88, 24], [88, 66]];
  var WIDE_BETS = [[50, 69], [29, 61], [29, 35], [50, 35], [71, 35], [71, 61]];
  // upright table on phones: seats down the long sides, bets pulled in toward the middle
  var TALL_SEATS = [[50, 86], [15, 68], [15, 25], [50, 10], [85, 25], [85, 68]];
  var TALL_BETS = [[50, 71], [31, 61], [31, 33], [50, 24], [69, 33], [69, 61]];
  var phoneMQ = root.matchMedia ? root.matchMedia('(max-width:640px)') : { matches: false };
  var SEATPOS = WIDE_SEATS, BETPOS = WIDE_BETS;
  function pickLayout() { var tall = phoneMQ.matches; SEATPOS = tall ? TALL_SEATS : WIDE_SEATS; BETPOS = tall ? TALL_BETS : WIDE_BETS; }
  // phones stack the coach under the table: bring it into view when it has something to say
  function revealCoach() {
    if (!phoneMQ.matches || !el.coach) return;
    var r = el.coach.getBoundingClientRect();
    if (r.top > root.innerHeight - 140 || r.bottom < 60) el.coach.scrollIntoView({ behavior: PL.fx.reduced() ? 'auto' : 'smooth', block: 'start' });
  }
  var game = null, timer = null, thinking = -1, coachMode = 'idle', adv = null, advKey = '', warn = null, decisions = [], lastVerdict = null, rangeSeat = null;
  var raiseTo = 0, el = {}, built = false, recorded = -1, prev = null;

  function S() { return U.store; }
  function money(x) { return String(Math.round(x * 10) / 10); }
  function bbOf(x) { return (Math.round(x / game.bb * 10) / 10) + ' bb'; }
  function stName(s) { return ['Preflop', 'Flop', 'Turn', 'River'][s]; }

  function build(host) {
    U.clear(host);
    el.tableSel = h('select', { onchange: function () { S().settings.table = el.tableSel.value; U.save(); } },
      Object.keys(PL.TABLES).map(function (k) { return h('option', { value: k }, PL.TABLES[k].label); }));
    el.tableSel.value = S().settings.table;
    el.info = h('span', { class: 'pinfo' });
    el.felt = h('div', { class: 'felt' });
    el.act = h('div', { class: 'actbar' });
    el.coach = h('div', { class: 'coachbox' });
    el.log = h('div', { class: 'handlog' });
    var left = h('div', { class: 'pcol' },
      h('div', { class: 'pbar' }, el.tableSel, h('button', { onclick: newSession }, 'New session'), el.info,
        h('span', { class: 'keys', title: 'Keyboard shortcuts' }, h('kbd', null, 'F'), ' fold ', h('kbd', null, 'C'), ' check/call ', h('kbd', null, 'R'), ' raise ', h('kbd', null, 'H'), ' hint ', h('kbd', null, 'Space'), ' next')),
      el.felt, el.act);
    var right = h('aside', { class: 'coachcol' }, el.coach, h('div', { class: 'logtitle' }, 'Hand history'), el.log);
    host.appendChild(h('div', { class: 'play' }, left, right));
    built = true;
  }

  function newSession() {
    clearTimeout(timer);
    var players = [{ name: 'You', isHero: true }].concat(PL.makeTable(S().settings.table));
    game = new PL.Game({ players: players, buyin: 1000 });
    S().stats.sessions++; U.save();
    coachMode = 'idle'; adv = null; warn = null; decisions = []; recorded = -1; rangeSeat = null; prev = null;
    startHand();
  }
  function startHand() {
    clearTimeout(timer);
    game.startHand();
    decisions = []; adv = null; advKey = ''; warn = null; lastVerdict = null; coachMode = 'idle'; thinking = -1; rangeSeat = null;
    if (game.players[0].justRebought && game.handNo > 1) lastVerdict = { note: 'You were out of chips, so you rebought for 1000.' };
    if (S().settings.autoHint && game.h.toAct === 0) { /* hint shown when it is the hero's turn */ }
    render(); step();
  }

  function step() {
    clearTimeout(timer);
    var hd = game.h;
    if (hd.over) { handOver(); render(); return; }
    var seat = hd.toAct;
    if (seat === 0) {
      thinking = -1;
      var L = game.legal(0);
      raiseTo = defaultRaise(L);
      if (S().settings.autoHint) { coachMode = 'hint'; getAdv(); }
      render(); return;
    }
    var d = PL.botDecide(game, seat), delay = S().settings.fast ? 120 : PL.botThinkMs(game, seat, d);
    thinking = seat; render();
    timer = setTimeout(function () { thinking = -1; game.act(seat, d); render(); step(); }, delay);
  }

  function defaultRaise(L) {
    var hd = game.h, bb = game.bb, to;
    if (hd.street === 0) to = hd.currentBet <= bb ? (2.5 + countLimpers()) * bb : hd.currentBet * 3;
    else to = hd.currentBet + 0.5 * (hd.pot + L.toCall);
    to = Math.round(to / (bb / 2)) * (bb / 2);
    return Math.max(L.minTo, Math.min(L.maxTo, to));
  }
  function countLimpers() { var n = 0; game.h.actions.forEach(function (a) { if (a.street === 0 && a.type === 'call') n++; }); return n; }

  function getAdv() {
    var key = game.h.no + ':' + game.h.actions.length;
    if (advKey !== key || !adv) { adv = coach.advise(game, 0); advKey = key; }
    return adv;
  }

  // ---- the hero acts ----
  function heroAct(action) {
    var hd = game.h;
    if (hd.over || hd.toAct !== 0) return;
    var a = getAdv(), v = coach.judge(game, 0, action, a);
    var mode = S().settings.mistake;
    if (mode === 'warn' && v.level !== 'ok' && !(warn && warn.confirmed)) {
      warn = { action: action, verdict: v, adv: a }; coachMode = 'warn'; render(); revealCoach(); return;
    }
    var L = game.legal(0);
    var label = labelOf(action, L);
    if (action.type === 'fold' && L.canCheck) label += ' (played as a check)'; // the engine turns a free fold into a check
    decisions.push({ street: hd.street, pos: game.posName(0), label: label, level: v.level, msg: v.msg, leak: v.leak, cost: v.cost, headline: a.headline, handDesc: a.handDesc });
    lastVerdict = { level: v.level, msg: v.msg, headline: a.headline, label: label };
    warn = null; adv = null;
    coachMode = (mode === 'after' && v.level !== 'ok') ? 'after' : (mode === 'off' ? 'idle' : 'idle');
    if (mode === 'after' && v.level !== 'ok') { coachMode = 'after'; lastVerdict.show = true; }
    game.act(0, action);
    render(); step();
  }
  function labelOf(a, L) {
    if (a.type === 'fold') return 'Fold';
    if (a.type === 'check') return 'Check';
    if (a.type === 'call') return 'Call ' + L.toCall;
    return (game.h.currentBet === 0 ? 'Bet ' : 'Raise to ') + a.to;
  }

  // ---- end of hand: statistics and review ----
  function handOver() {
    var hd = game.h;
    if (recorded === hd.no) return;
    recorded = hd.no;
    var st = S().stats, res = hd.result, bb = game.bb;
    var net = res.net[0] / bb, ev = res.evNet[0] / bb;
    st.hands++; st.net += net; st.ev += ev;
    st.hist.push([Math.round(net * 10) / 10, Math.round(ev * 10) / 10]); if (st.hist.length > 6000) st.hist.splice(0, st.hist.length - 6000);
    if (hd.vpipDone[0]) st.vpip++; if (hd.pfrDone[0]) st.pfr++;
    decisions.forEach(function (d) {
      st.decisions++;
      if (d.level === 'mistake') st.mistakes++; else if (d.level === 'inaccuracy') st.inaccs++;
      if (d.leak && d.level !== 'ok') { st.leaks[d.leak] = (st.leaks[d.leak] || 0) + 1; st.leakCost[d.leak] = (st.leakCost[d.leak] || 0) + (d.cost || 0) / bb; }
    });
    U.save();
    coachMode = 'review';
  }

  // ---- rendering ----
  function seatEl(i) {
    var hd = game.h, p = game.players[i], pos = SEATPOS[i], folded = hd.folded[i], over = hd.over, res = hd.result;
    var show = i === 0 || (over && res.showdown && !folded);
    var cls = 'seat' + (i === 0 ? ' hero' : '') + (folded ? ' folded' : '') + (hd.toAct === i && !over ? ' turn' : '') + (over && res.pay[i] > 0 ? ' winner' : '') + (rangeSeat === i ? ' picked' : '');
    var tag = '';
    if (i !== 0) tag = S().settings.table === 'random' ? '' : p.profile.short;
    var st = p.stats, hud = '';
    if (i !== 0 && st.hands >= 8) hud = 'VPIP ' + Math.round(100 * st.vpip / st.hands) + ' · PFR ' + Math.round(100 * st.pfr / st.hands);
    var last = lastActionLabel(i);
    var cards = h('div', { class: 'hole' });
    if (!folded) [0, 1].forEach(function (k) { var c = U.cardEl(show ? hd.hole[i][k] : -1, { small: i !== 0 }); c.setAttribute('data-k', 'h' + i + '_' + k); cards.appendChild(c); });
    var e = h('div', { class: cls, style: 'left:' + pos[0] + '%;top:' + pos[1] + '%', onclick: function () { if (i !== 0) { rangeSeat = i; if (coachMode === 'idle') coachMode = 'idle'; renderCoach(); markPicked(); } } },
      cards,
      h('div', { class: 'plate' },
        h('div', { class: 'avatar' }, p.name.charAt(0)),
        h('div', { class: 'pname' }, p.name, hd.button === i ? h('span', { class: 'dbtn' }, 'D') : null, game.posName(i) ? h('span', { class: 'ppos' }, game.posName(i)) : null),
        h('div', { class: 'pstack' }, p.stack + (hd.allin[i] && !folded ? ' (all-in)' : '')),
        tag ? h('div', { class: 'ptag' }, tag) : null,
        hud ? h('div', { class: 'phud' }, hud) : null,
        thinking === i ? h('div', { class: 'think' }, 'thinking', h('span', { class: 'dots' }, h('i'), h('i'), h('i'))) : (last ? h('div', { class: 'plast' + (folded ? ' f' : '') }, last) : null)));
    return e;
  }
  function markPicked() { Array.prototype.forEach.call(el.felt.querySelectorAll('.seat'), function (s, i) { s.classList.toggle('picked', i === rangeSeat); }); }
  function lastActionLabel(i) {
    var hd = game.h, a = null, k;
    for (k = hd.actions.length - 1; k >= 0; k--) if (hd.actions[k].seat === i) { a = hd.actions[k]; break; }
    if (hd.folded[i]) return 'Folded';
    if (!a || a.street !== hd.street) return '';
    if (a.type === 'call') return a.allin ? 'Call (all-in)' : 'Call';
    if (a.type === 'check') return 'Check';
    if (a.type === 'bet') return 'Bet' + (a.allin ? ' (all-in)' : '');
    if (a.type === 'raise') return 'Raise' + (a.allin ? ' (all-in)' : '');
    return '';
  }

  function render() {
    if (!game || !built) return;
    var hd = game.h, FX = PL.fx;
    pickLayout();
    FX.setSpeed(S().settings.fast ? 0.5 : 1);
    var keep = FX.snapshot(el.felt);
    // rebuild everything except the effects layer (flying chips and cards live there)
    Array.prototype.slice.call(el.felt.children).forEach(function (c) { if (c !== el.fxl) el.felt.removeChild(c); });
    if (!el.fxl) { el.fxl = h('div', { class: 'fxl' }); el.felt.appendChild(el.fxl); }
    el.felt.appendChild(h('div', { class: 'rail' }));
    el.felt.appendChild(h('div', { class: 'feltmark' }, 'Poker', h('b', null, 'Lab')));
    var center = h('div', { class: 'center' },
      h('div', { class: 'potl', 'data-k': 'pot' }, h('i', { class: 'potchip' }), 'Pot ', h('b', null, String(hd.pot))),
      h('div', { class: 'board' }, [0, 1, 2, 3, 4].map(function (k) {
        if (k >= hd.board.length) return h('div', { class: 'card slot' });
        var c = U.cardEl(hd.board[k]); c.setAttribute('data-k', 'b' + k); return c;
      })));
    el.felt.appendChild(center);
    for (var i = 0; i < game.n; i++) {
      el.felt.appendChild(seatEl(i));
      if (hd.bet[i] > 0 && !hd.over) el.felt.appendChild(h('div', { class: 'bet', 'data-k': 'bet' + i, style: 'left:' + BETPOS[i][0] + '%;top:' + BETPOS[i][1] + '%' }, chipStack(hd.bet[i]), String(hd.bet[i])));
    }
    if (hd.over) el.felt.appendChild(resultBanner());
    FX.restore(el.felt, keep);
    animateTable();
    var hero = game.players[0].stats;
    el.info.textContent = 'Hand ' + game.handNo + ' · your stack ' + game.players[0].stack + ' (' + bbOf(game.players[0].stack) + ') · session ' + (hero.net >= 0 ? '+' : '') + money(hero.net / game.bb) + ' bb';
    renderActions(); renderCoach(); renderLog();
  }

  function resultBanner() {
    var res = game.h.result, bits = [];
    res.winners.forEach(function (s) { bits.push(game.players[s].name + ' wins ' + res.pay[s]); });
    var me = res.net[0], txt = me > 0 ? 'You won ' + bbOf(me) : me < 0 ? 'You lost ' + bbOf(-me) : 'You broke even';
    return h('div', { class: 'banner ' + (me > 0 ? 'up' : me < 0 ? 'down' : ''), 'data-k': 'banner' }, h('b', null, txt), h('span', null, bits.join(' · ')));
  }

  // ---- table motion: compare with the last render and animate what changed ----
  function chipStack(n) {
    var k = n >= game.bb * 20 ? 3 : n >= game.bb * 4 ? 2 : 1, s = h('span', { class: 'stack' });
    for (var j = 0; j < k; j++) s.appendChild(h('i'));
    return s;
  }
  function feltPt(p) { return { x: p[0] / 100 * el.felt.clientWidth, y: p[1] / 100 * el.felt.clientHeight }; }
  function relPt(node) {
    var f = el.felt.getBoundingClientRect(), r = node.getBoundingClientRect();
    return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height / 2 };
  }
  function q(k) { return el.felt.querySelector('[data-k="' + k + '"]'); }
  function animateTable() {
    var hd = game.h, FX = PL.fx, n = game.n, i, k;
    var cur = { hand: game.handNo, board: hd.board.length, bet: hd.over ? hd.bet.map(function () { return 0; }) : hd.bet.slice(), folded: hd.folded.slice(), over: hd.over, shown: [] };
    for (i = 0; i < n; i++) { var c0 = q('h' + i + '_0'); cur.shown[i] = !!(c0 && !c0.classList.contains('back')); }
    var p = prev; prev = cur;
    if (!el.felt.clientWidth) return;              // table not on screen
    var potEl = q('pot'), pot = potEl ? relPt(potEl) : feltPt([50, 42]);
    function betIn(s, delay) {
      var b = q('bet' + s); if (!b) return;
      var a = feltPt(SEATPOS[s]), z = feltPt(BETPOS[s]);
      FX.anim(b, [{ opacity: 0, transform: 'translate(-50%,-50%) translate(' + (a.x - z.x) + 'px,' + (a.y - z.y) + 'px) scale(.85)' },
        { opacity: 1, transform: 'translate(-50%,-50%) translate(0,0) scale(1)' }], { duration: 300, delay: delay, table: true });
    }
    function flip(card, delay) {
      FX.anim(card, [{ opacity: 0, transform: 'perspective(600px) translateY(-8px) rotateY(85deg)' },
        { opacity: 1, transform: 'perspective(600px) translateY(0) rotateY(0deg)' }], { duration: 320, delay: delay, table: true });
    }

    if (!p || p.hand !== cur.hand) {
      // deal two rounds, starting left of the button, from the middle of the table
      var order = [], m = 0;
      for (k = 1; k <= n; k++) order.push((hd.button + k) % n);
      [0, 1].forEach(function (c) {
        order.forEach(function (s) {
          var card = q('h' + s + '_' + c); if (!card) return;
          var to = relPt(card);
          FX.anim(card, [{ opacity: 0, transform: 'translate(' + (pot.x - to.x) + 'px,' + (pot.y - to.y) + 'px) rotate(-14deg) scale(.8)' },
            { opacity: 1, transform: 'translate(0,0) rotate(0deg) scale(1)' }], { duration: 340, delay: 50 * m++, table: true });
        });
      });
      for (i = 0; i < n; i++) if (cur.bet[i] > 0) betIn(i, 120);
      return;
    }

    // bets swept into the pot when a street ends
    var swept = 0;
    for (i = 0; i < n; i++) if (p.bet[i] > 0 && cur.bet[i] < p.bet[i]) {
      FX.fly(el.fxl, h('div', { class: 'fxchips' }, h('i'), h('i')), feltPt(BETPOS[i]), pot, { duration: 380, delay: 35 * swept++, toOpacity: 0, scale: 0.8 });
    }
    if (swept && potEl) FX.pop(potEl, { delay: 330, to: 1.12, table: true });
    // new chips go out from the player's seat
    for (i = 0; i < n; i++) if (cur.bet[i] > p.bet[i]) betIn(i, 0);
    // folded cards slide to the middle and fade
    for (i = 0; i < n; i++) if (cur.folded[i] && !p.folded[i]) {
      var from = feltPt(SEATPOS[i]); from.y -= i === 0 ? 46 : 36;
      [0, 1].forEach(function (c) {
        FX.fly(el.fxl, h('div', { class: 'card back' + (i === 0 ? '' : ' sm') }), { x: from.x + (c ? 10 : -10), y: from.y }, pot,
          { duration: 360, delay: c * 30, toOpacity: 0, scale: 0.7, rotate: c ? 20 : -20 });
      });
    }
    // new board cards turn over, flop one after another
    for (k = p.board; k < cur.board; k++) { var bc = q('b' + k); if (bc) flip(bc, (swept ? 260 : 0) + (k - p.board) * 110); }
    // showdown: opponents' cards turn face up
    var rv = 0;
    for (i = 1; i < n; i++) if (cur.shown[i] && !p.shown[i]) { flip(q('h' + i + '_0'), 120 + rv * 90); flip(q('h' + i + '_1'), 160 + rv * 90); rv++; }
    // hand over: pot goes to the winner(s), then the result banner
    if (cur.over && !p.over) {
      var res = hd.result, wd = 450 + rv * 90 + (swept ? 200 : 0);
      res.winners.forEach(function (w, j) {
        var to = feltPt(SEATPOS[w]); to.y -= 10;
        FX.fly(el.fxl, h('div', { class: 'fxchips win' }, h('i'), h('i'), h('i')), pot, to, { duration: 520, delay: wd + j * 80, toOpacity: 0.2, scale: 0.9 });
      });
      var bn = q('banner');
      if (bn) FX.anim(bn, [{ opacity: 0, transform: 'translateX(-50%) translateY(10px) scale(.96)' }, { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)' }], { duration: 280, delay: wd + 250, table: true });
    }
  }

  function renderActions() {
    var hd = game.h, bar = U.clear(el.act);
    if (hd.over) {
      bar.appendChild(h('button', { class: 'pri big', onclick: startHand }, 'Next hand  (Space)'));
      return;
    }
    if (hd.toAct !== 0) { bar.appendChild(h('div', { class: 'wait' }, 'Waiting for ' + game.players[hd.toAct].name + '...')); bar.appendChild(hintBtn(true)); return; }
    var L = game.legal(0), bb = game.bb;
    var row = h('div', { class: 'arow' });
    row.appendChild(h('button', { class: 'afold', onclick: function () { heroAct({ type: 'fold' }); } }, h('u', null, 'F'), 'old'));
    row.appendChild(h('button', { class: 'acall', onclick: function () { heroAct({ type: L.canCheck ? 'check' : 'call' }); } }, L.canCheck ? h('span', null, h('u', null, 'C'), 'heck') : h('span', null, h('u', null, 'C'), 'all ' + L.toCall + (L.toCall >= game.players[0].stack ? ' (all-in)' : ''))));
    if (L.canRaise) {
      var verb = hd.currentBet === 0 ? 'Bet' : 'Raise to';
      var num = h('input', { type: 'number', class: 'amt', min: L.minTo, max: L.maxTo, step: bb / 2, value: raiseTo });
      var sl = h('input', { type: 'range', class: 'slide', min: L.minTo, max: L.maxTo, step: 1, value: raiseTo });
      var btn = h('button', { class: 'araise', onclick: function () { heroAct({ type: 'raise', to: raiseTo }); } }, '', h('u', null, 'R'), (raiseTo >= L.maxTo ? 'aise all-in ' : 'aise ') + '');
      function setTo(v, noFocus) {
        v = Math.max(L.minTo, Math.min(L.maxTo, Math.round(+v || L.minTo))); raiseTo = v; num.value = v; sl.value = v;
        btn.lastChild.textContent = (v >= L.maxTo ? 'aise all-in ' : 'aise ') + (hd.currentBet === 0 ? '(bet ' : '(to ') + v + ')';
      }
      sl.addEventListener('input', function () { setTo(sl.value); });
      num.addEventListener('change', function () { setTo(num.value); });
      setTo(raiseTo);
      var potSize = hd.pot + L.toCall;
      function preset(label, frac) { return h('button', { class: 'pre', onclick: function () { setTo(hd.currentBet + frac * potSize); } }, label); }
      var presets = h('div', { class: 'presets' },
        h('button', { class: 'pre', onclick: function () { setTo(L.minTo); } }, 'Min'), preset('⅓', 1 / 3), preset('½', 0.5), preset('⅔', 2 / 3), preset('¾', 0.75), preset('Pot', 1),
        h('button', { class: 'pre', onclick: function () { setTo(L.maxTo); } }, 'All-in'));
      row.appendChild(h('div', { class: 'rbox' }, h('div', { class: 'rtop' }, btn, num), sl, presets));
    }
    row.appendChild(hintBtn(false));
    bar.appendChild(row);
  }
  function hintBtn(disabled) {
    return h('button', { class: 'hintbtn', disabled: disabled, onclick: function () { if (game.h.toAct !== 0 || game.h.over) return; coachMode = 'hint'; getAdv(); renderCoach(); revealCoach(); } }, h('u', null, 'H'), 'int');
  }

  // ---- coach panel ----
  function pill(level) { return level === 'ok' ? '✓' : level === 'inaccuracy' ? '!' : '✗'; }
  function renderCoach() {
    var c = U.clear(el.coach), hd = game.h;
    if (coachMode === 'warn' && warn) {
      var v = warn.verdict, a = warn.adv;
      c.appendChild(h('div', { class: 'cwarn ' + v.level }, h('div', { class: 'ctitle' }, v.level === 'mistake' ? 'Hold on: this looks like a mistake' : 'Hold on: this looks slightly off'),
        h('p', null, v.msg), h('p', { class: 'dim' }, 'Coach suggests: ' + a.headline),
        h('div', { class: 'wbtns' }, h('button', { class: 'pri', onclick: function () { warn = null; coachMode = 'hint'; getAdv(); renderCoach(); } }, 'Reconsider (show advice)'),
          phoneMQ.matches ? h('button', { onclick: function () { warn = null; coachMode = 'idle'; renderCoach(); root.scrollTo({ top: 0, behavior: PL.fx.reduced() ? 'auto' : 'smooth' }); } }, 'Back to table') : null,
          h('button', { onclick: function () { warn.confirmed = true; heroAct(warn.action); } }, 'Do it anyway'))));
      return;
    }
    if (coachMode === 'hint' && hd.toAct === 0 && !hd.over) { adviceView(c, getAdv()); rangeSection(c); return; }
    if (coachMode === 'after' && lastVerdict && lastVerdict.show) {
      c.appendChild(h('div', { class: 'cwarn ' + lastVerdict.level }, h('div', { class: 'ctitle' }, 'Your last decision: ' + lastVerdict.label), h('p', null, lastVerdict.msg), h('p', { class: 'dim' }, 'Coach would have: ' + lastVerdict.headline)));
    }
    if (coachMode === 'review' && hd.over) { reviewView(c); rangeSection(c); return; }
    if (!(coachMode === 'after' && lastVerdict && lastVerdict.show)) {
      c.appendChild(h('div', { class: 'cidle' }, h('div', { class: 'ctitle' }, 'Coach'),
        lastVerdict && lastVerdict.level ? h('p', { class: lastVerdict.level === 'ok' ? 'good' : 'dim' }, lastVerdict.level === 'ok' ? '✓ Your last decision (' + lastVerdict.label + ') matched the advice.' : 'Last decision flagged: ' + lastVerdict.msg) : null,
        lastVerdict && lastVerdict.note ? h('p', { class: 'dim' }, lastVerdict.note) : null,
        h('p', { class: 'dim' }, hd.toAct === 0 && !hd.over ? 'Your turn. Press Hint (H) for advice, or just act. Mistakes setting: ' + ({ warn: 'warn before I commit', after: 'tell me afterwards', off: 'silent' })[S().settings.mistake] + '.' : 'Watch the action. The coach reads each opponent from how they bet.')));
    }
    rangeSection(c);
  }

  function adviceView(c, a) {
    var N = a.numbers, box = h('div', { class: 'cadv' });
    box.appendChild(h('div', { class: 'ctitle' }, 'Coach advice'));
    box.appendChild(h('div', { class: 'chead' }, a.headline));
    if (a.alt && a.alt.length) box.appendChild(h('div', { class: 'dim' }, 'Also acceptable: ' + a.alt.map(function (x) { return x === 'raise' ? 'bet / raise' : x; }).join(', ') + '.'));
    var nums = h('div', { class: 'cnums' });
    function nm(k, v) { nums.appendChild(h('div', null, h('span', null, k), h('b', null, v))); }
    if (a.pre) { nm('Your hand', a.hand + ' · top ' + (a.top < 10 ? a.top.toFixed(1) : Math.round(a.top)) + '%'); if (N.toCall) nm('Price', N.toCall + ' to win ' + N.pot + ' (need ' + coach.pct(N.potOdds) + ')'); if (N.eq != null) nm('Your equity', coach.pct(N.eq)); }
    else {
      nm('Your hand', a.handDesc); nm('Win chance', '≈' + coach.pct(N.eq)); nm('Pot', String(N.pot) + (N.toCall ? ' · to call ' + N.toCall : ''));
      if (N.toCall) nm('You need', coach.pct(N.need) + ' · EV of call ' + (N.evCall >= 0 ? '+' : '') + Math.round(N.evCall));
      if (N.outs) nm('Outs', N.outs + ' (' + coach.pct(N.hit1) + ' next card' + (N.hit2 ? ', ' + coach.pct(N.hit2) + ' by river' : '') + ')');
      nm('Stack / pot (SPR)', N.spr.toFixed(1));
    }
    box.appendChild(nums);
    var ul = h('ul', { class: 'creasons' }); a.reasons.forEach(function (r) { ul.appendChild(h('li', null, r)); }); box.appendChild(ul);
    if (a.rangeText) box.appendChild(h('p', { class: 'dim' }, a.rangeText));
    if (a.pre && a.chart) { // show the chart for this spot with the hand marked
      var id = PL.CLASS_ID[a.hand];
      var fl = a.chart.raise ? a.chart : { raise: a.chart, call: new Uint8Array(169) };
      box.appendChild(h('details', null, h('summary', null, 'Show the recommended range for "' + a.chartName + '"'), U.grid(function (cid) { return { cls: fl.raise[cid] ? 'raise' : fl.call && fl.call[cid] ? 'call' : '', mark: cid === id }; }, { small: true }),
        h('div', { class: 'legend' }, h('i', { class: 'raise' }), 'raise ', h('i', { class: 'call' }), 'call')));
    }
    box.appendChild(h('p', { class: 'fine' }, 'Win chances are simulated against the hands this opponent probably has, estimated from their betting. It is a strong guide, not a perfect answer.'));
    c.appendChild(box);
  }

  function reviewView(c) {
    var hd = game.h, res = hd.result, box = h('div', { class: 'creview' });
    box.appendChild(h('div', { class: 'ctitle' }, 'Hand review'));
    var luck = res.evNet[0] - res.net[0];
    if (hd.allInEV) box.appendChild(h('p', { class: 'dim' }, 'You were all-in with ' + coach.pct(hd.allInEV.eq[hd.allInEV.seats.indexOf(0)] || 0) + ' to win. Your expected result was ' + bbOf(res.evNet[0]) + '; you got ' + bbOf(res.net[0]) + '. ' + (Math.abs(luck) > game.bb ? (luck > 0 ? 'Unlucky this time.' : 'Lucky this time.') : 'Close to expectation.')));
    if (!decisions.length) box.appendChild(h('p', { class: 'dim' }, 'You made no decisions this hand (folded in the blinds or the hand ended first).'));
    decisions.forEach(function (d) {
      box.appendChild(h('div', { class: 'rv ' + d.level }, h('span', { class: 'rvmark' }, pill(d.level)), h('div', null,
        h('b', null, stName(d.street) + ' (' + d.pos + '): ' + d.label), d.level === 'ok' ? h('div', { class: 'dim' }, 'Matches the coach (' + d.headline + ').') : h('div', null, d.msg, h('div', { class: 'dim' }, 'Coach: ' + d.headline)))));
    });
    c.appendChild(box);
  }

  function rangeSection(c) {
    var hd = game.h, live = [];
    for (var i = 1; i < game.n; i++) if (!hd.folded[i]) live.push(i);
    if (!live.length) return;
    if (rangeSeat == null || hd.folded[rangeSeat]) rangeSeat = (hd.aggressor > 0 && !hd.folded[hd.aggressor]) ? hd.aggressor : live[0];
    var dead = hd.hole[0].concat(hd.board);
    var wts = game.tracker.classWeights(rangeSeat, dead), p = game.players[rangeSeat], pr = coach.readPlayer(p.stats);
    var box = h('details', { class: 'rangebox' }, h('summary', null, 'Opponents and their likely hands'));
    var tabs = h('div', { class: 'otabs' }, live.map(function (s) { return h('button', { class: s === rangeSeat ? 'on' : '', onclick: function () { rangeSeat = s; renderCoach(); } }, game.players[s].name); }));
    box.appendChild(tabs);
    var line = p.name + (S().settings.table !== 'random' ? ' (' + p.profile.label + ')' : '');
    box.appendChild(h('div', { class: 'dim' }, line));
    if (pr) box.appendChild(h('div', { class: 'dim' }, 'Read after ' + p.stats.hands + ' hands: ' + pr.type + '. ' + pr.tip));
    else box.appendChild(h('div', { class: 'dim' }, 'Not enough hands yet for a read (15 needed). The grid below comes from this hand\'s betting only.'));
    box.appendChild(U.grid(function (id) { var w = wts[id]; return { cls: 'wt', alpha: w, title: PL.CLASS_NAMES[id] + ': ' + Math.round(w * 100) + '%' }; }, { small: true }));
    box.appendChild(h('div', { class: 'fine' }, 'Brighter = more likely, after removing cards you can see. Rows and columns go from Ace down to Two; suited hands are above the diagonal.'));
    if (hd.board.length >= 3) {
      var sm = game.tracker.summary(rangeSeat, hd.board.slice(0, hd.street + 2));
      if (sm) box.appendChild(h('div', { class: 'dim' }, 'By strength: ' + (sm.S + sm.G > 0 ? coach.pct(sm.S + sm.G) + ' strong, ' : '') + coach.pct(sm.M + sm.W) + ' medium/weak pairs, ' + coach.pct(sm.D + sm.d) + ' draws, ' + coach.pct(sm.A) + ' nothing.'));
    }
    if (el.rangeOpen) box.open = true;
    box.addEventListener('toggle', function () { el.rangeOpen = box.open; });
    c.appendChild(box);
  }

  function logLines() {
    var hd = game.h, out = [], n = function (s) { return game.players[s].name; };
    hd.log.forEach(function (e) {
      if (e.t === 'blinds') out.push('Hand ' + hd.no + ': ' + n(e.sb) + ' posts ' + game.sb + ', ' + n(e.bb) + ' posts ' + game.bb + '.');
      else if (e.t === 'action') {
        var a = e.a, w = n(a.seat), txt;
        if (a.type === 'fold') txt = w + ' folds'; else if (a.type === 'check') txt = w + ' checks'; else if (a.type === 'call') txt = w + ' calls ' + a.amount;
        else txt = w + (a.type === 'bet' ? ' bets ' : ' raises to ') + (a.type === 'bet' ? a.amount : a.to);
        out.push(txt + (a.allin ? ' (all-in)' : '') + '.');
      } else if (e.t === 'street') out.push('— ' + ['', 'Flop', 'Turn', 'River'][e.street] + ': ' + PL.pretty(e.board) + ' —');
      else if (e.t === 'refund') out.push(n(e.seat) + ' gets ' + e.amount + ' back (uncalled).');
      else if (e.t === 'result') {
        var r = e.result;
        if (r.showdown) r.alive.forEach(function (s) { out.push(n(s) + ' shows ' + PL.pretty(hd.hole[s]) + ': ' + PL.describe(r.vals[s]) + '.'); });
        r.winners.forEach(function (s) { out.push(n(s) + ' wins ' + r.pay[s] + '.'); });
      }
    });
    return out;
  }
  function renderLog() {
    var L = U.clear(el.log), hole = 'Your cards: ' + PL.pretty(game.h.hole[0]) + '.';
    L.appendChild(h('div', { class: 'll you' }, hole));
    logLines().forEach(function (t) { L.appendChild(h('div', { class: 'll' }, t)); });
    L.scrollTop = L.scrollHeight;
  }

  // ---- keyboard ----
  document.addEventListener('keydown', function (e) {
    var tab = U.$('#tab-play');
    if (!game || tab.classList.contains('hide') || e.ctrlKey || e.metaKey || e.altKey) return;
    var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') { if (e.key !== 'Enter' || tg !== 'INPUT' || e.target.type !== 'number') return; }
    var hd = game.h, k = e.key.toLowerCase();
    if (hd.over) { if (k === ' ' || k === 'enter') { e.preventDefault(); startHand(); } return; }
    if (hd.toAct !== 0) return;
    var L = game.legal(0);
    if (coachMode === 'warn' && warn) {
      if (k === 'escape') { warn = null; coachMode = 'hint'; getAdv(); renderCoach(); }
      else if (k === 'enter') { warn.confirmed = true; heroAct(warn.action); }
      return;
    }
    if (k === 'f') heroAct({ type: 'fold' });
    else if (k === 'c') heroAct({ type: L.canCheck ? 'check' : 'call' });
    else if (k === 'r' || (k === 'enter' && tg === 'INPUT')) { if (L.canRaise) heroAct({ type: 'raise', to: raiseTo }); }
    else if (k === 'h') { coachMode = 'hint'; getAdv(); renderCoach(); }
  });

  PL.play = {
    show: function (host) { if (!built) build(host); if (!game) newSession(); else render(); },
    get game() { return game; },
    refresh: function () { if (game && built) render(); }
  };
})(window);
