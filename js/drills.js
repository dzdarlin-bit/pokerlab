/* PokerLab - practice questions (made fresh each time, answers computed by the same engine the bots use) and "play this spot" scenarios. */
(function (root) {
  'use strict';
  var PL = root.PL, U = PL.ui, h = U.h;

  function shuffleCopy(a) { return PL.shuffle(a.slice()); }
  function pick(a) { return a[Math.floor(PL.random() * a.length)]; }
  function r(a, b) { return a + Math.floor(PL.random() * (b - a + 1)); }
  function pct0(x) { return Math.round(x * 100) + '%'; }
  function dealN(n, dead) { var d = PL.shuffle(PL.newDeck()).filter(function (c) { return !dead || dead.indexOf(c) < 0; }); return d.slice(0, n); }
  // make a set of numeric answer choices around the right one
  function numChoices(correct, step, fmt, minV, maxV) {
    var set = [correct], tries = 0;
    while (set.length < 4 && tries++ < 60) {
      var v = correct + step * (r(1, 4)) * (PL.random() < 0.5 ? -1 : 1);
      if (minV != null && v < minV) continue; if (maxV != null && v > maxV) continue;
      if (set.indexOf(v) < 0 && set.every(function (x) { return Math.abs(x - v) >= step * 0.99; })) set.push(v);
    }
    set = shuffleCopy(set);
    return { choices: set.map(fmt), ans: set.indexOf(correct) };
  }
  var VILLAINS = [
    { name: 'a tight player who raised from early position', range: '77+,ATs+,KQs,AJo+' },
    { name: 'a typical player who raised from the button', range: '22+,A2s+,K9s+,QTs+,JTs,T9s,98s,A9o+,KJo+,QJo' },
    { name: 'a very tight player who is betting hard', range: 'TT+,AQs+,AKo' },
    { name: 'a loose player who calls with almost anything', range: '22+,A2s+,K5s+,Q8s+,J8s+,T8s+,97s+,87s,76s,A5o+,K9o+,QTo+,JTo' }
  ];

  // each generator returns {q: node|string, choices: [string], ans: index, why: string}
  var GEN = {};

  GEN.handname = function () {
    var cs, v;
    do { cs = dealN(7); v = PL.evaluate(cs); } while ((v >> 20) === 0 && PL.random() < 0.8);
    var cat = v >> 20, names = PL.CAT_NAME.slice(0, 9).filter(function (n, i) { return i <= 8; });
    var wrong = shuffleCopy(names.filter(function (_, i) { return i !== cat; })).slice(0, 3);
    var choices = shuffleCopy(wrong.concat([names[cat]]));
    return {
      q: h('div', null, h('p', null, 'What is the best five-card hand you can make from these seven cards?'), U.cardsEl(cs)),
      choices: choices, ans: choices.indexOf(names[cat]), why: 'Best five cards: ' + PL.describe(v) + '.'
    };
  };

  GEN.outs = function () {
    var hole, board, dr, tries = 0;
    do { var d = dealN(5); hole = d.slice(0, 2); board = d.slice(2, 5); dr = PL.drawsOf(hole, board); tries++; } while ((dr.outs < 4 || dr.outs > 15) && tries < 400);
    var outs = dr.outs, desc = [];
    if (dr.fd) desc.push('flush draw'); if (dr.oesd) desc.push('open-ended straight draw'); if (dr.gut) desc.push('gutshot');
    var nc = numChoices(outs, 1, function (x) { return x + ' outs'; }, 2, 17);
    var ex = 'You have a ' + (desc.join(' and ') || 'draw') + ': ' + outs + ' outs. Flush draw = 9, open-ended straight draw = 8, gutshot = 4 (overlaps are counted once).';
    return {
      q: h('div', null, h('p', null, 'You hold these cards and the flop is shown. How many cards in the deck improve you to a straight or flush?'), h('div', { class: 'row' }, U.cardsEl(hole), h('span', { class: 'gap' }), U.cardsEl(board))),
      choices: nc.choices, ans: nc.ans, why: ex + ' Rule of 4: about ' + outs * 4 + '% to hit by the river; exact is ' + pct0(PL.hitChance(outs, 2, 47)) + '.'
    };
  };

  GEN.outspct = function () {
    var outs = pick([2, 3, 4, 6, 8, 9, 12, 15]), toCome = pick([1, 2]);
    var unseen = toCome === 2 ? 47 : 46, exact = PL.hitChance(outs, toCome, unseen), approx = outs * (toCome === 2 ? 4 : 2);
    var nc = numChoices(approx, 4, function (x) { return x + '%'; }, 2, 90);
    return {
      q: h('div', null, h('p', null, 'You have ' + outs + ' outs. About what is the chance to hit at least one of them ' + (toCome === 2 ? 'with both the turn AND river still to come (rule of 4)?' : 'with only ONE card still to come (rule of 2)?'))),
      choices: nc.choices, ans: nc.ans, why: 'Multiply outs by ' + (toCome === 2 ? '4' : '2') + ' = ' + approx + '%. The exact figure is ' + (exact * 100).toFixed(1) + '%. (The shortcut gets less exact with many outs.)'
    };
  };

  GEN.potodds = function () {
    var pot = r(4, 40) * 5, bet = pick([0.25, 0.33, 0.5, 0.66, 0.75, 1, 1.5]) * pot; bet = Math.round(bet / 5) * 5 || 5;
    var need = bet / (pot + bet + bet) * 1; // pot here is before the bet; the bettor's bet is in the pot we call into
    need = bet / (pot + 2 * bet);
    var correct = Math.round(need * 100);
    var nc = numChoices(correct, 5, function (x) { return x + '%'; }, 3, 60);
    return {
      q: h('p', null, 'The pot is ' + pot + ' chips and your opponent bets ' + bet + '. You must call ' + bet + '. What winning chance (equity) do you need to break even?'),
      choices: nc.choices, ans: nc.ans, why: 'After the bet the pot is ' + (pot + bet) + '. You pay ' + bet + ' to win ' + (pot + bet) + ', so you need ' + bet + ' / ' + (pot + 2 * bet) + ' = ' + (need * 100).toFixed(1) + '%.'
    };
  };

  GEN.ev = function () {
    var pot = r(6, 30) * 10, call = pick([0.5, 1]) * pot / 2; call = Math.round(call / 5) * 5; var eq = r(20, 60);
    var total = pot + call; // pot already includes the opponent's bet
    var ev = Math.round(eq / 100 * total - call);
    var nc = numChoices(ev, Math.max(5, Math.round(call / 5) * 2), function (x) { return (x >= 0 ? '+' : '') + x + ' chips'; });
    return {
      q: h('p', null, 'The pot (including your opponent\'s bet) is ' + pot + ' chips. You must call ' + call + ' and you estimate ' + eq + '% equity. What is the expected value of calling, in chips?'),
      choices: nc.choices, ans: nc.ans, why: 'EV = equity x (pot + your call) - your call = ' + (eq / 100) + ' x ' + total + ' - ' + call + ' = ' + (eq / 100 * total - call).toFixed(1) + '. Positive = call, negative = fold.'
    };
  };

  GEN.callfold = function () {
    var v = pick(VILLAINS), tries = 0, hole, board, eq, pot, bet, need, d;
    var flags = PL.parseRange(v.range), w = U.weightsFromFlags(flags);
    do {
      d = dealN(5); hole = d.slice(0, 2); board = d.slice(2, 5 + (PL.random() < 0.5 ? 0 : 1));
      pot = r(5, 30) * 10; bet = Math.round(pick([0.33, 0.5, 0.75, 1]) * pot / 5) * 5;
      eq = PL.equityVsRanges(hole, board, [w], 1800).eq; need = bet / (pot + 2 * bet); tries++;
    } while (Math.abs(eq - need) < 0.05 && tries < 40);
    var call = eq > need, info = PL.describeMade(hole, board);
    return {
      q: h('div', null, h('p', null, 'The pot is ' + pot + ' and ' + v.name + ' bets ' + bet + ' into it. Their possible hands: ' + v.range + '.'), h('div', { class: 'row' }, U.cardsEl(hole), h('span', { class: 'gap' }), U.cardsEl(board)), h('p', { class: 'dim' }, 'You have ' + info + '.')),
      choices: ['Call', 'Fold'], ans: call ? 0 : 1,
      why: 'You win about ' + pct0(eq) + ' against that range and need ' + pct0(need) + ' (' + bet + ' / ' + (pot + 2 * bet) + '). ' + (call ? 'You have more than you need: call.' : 'You have less than you need: fold.')
    };
  };

  GEN.preflop = function () {
    var pos = pick(['UTG', 'HJ', 'CO', 'BTN', 'SB']), flags = PL.CHARTS.rfi[pos], cls, tries = 0, id;
    // choose near the boundary so the question is interesting
    do { id = r(0, 168); tries++; } while (tries < 60 && !(PL.CLASS_PCT[id] > 4 && PL.CLASS_PCT[id] < 70));
    var name = PL.CLASS_NAMES[id], ans = flags[id] ? 0 : 1;
    return {
      q: h('p', null, 'Six-player table, 100 big blinds each. Everyone folds to you in the ' + pos + '. Your hand: ' + name + ' (' + (name.length === 2 ? 'pocket pair' : name[2] === 's' ? 'suited' : 'offsuit') + '). What do you do?'),
      choices: ['Raise', 'Fold'], ans: ans,
      why: name + ' is ' + (ans === 0 ? 'inside' : 'outside') + ' a standard ' + pos + ' opening range (about ' + Math.round(PL.rangePercent(flags)) + '% of hands). Open-limping is not recommended.'
    };
  };

  GEN.vsraise = function () {
    var keys = ['IP_E', 'IP_L', 'BB_E', 'BB_L', 'SB_L'], key = pick(keys), c = PL.CHARTS.vsOpen[key], tries = 0, id, hasAction;
    do { id = r(0, 168); tries++; hasAction = c.raise[id] || c.call[id]; } while (tries < 80 && !(hasAction ? PL.random() < 0.7 : PL.CLASS_PCT[id] < 40));
    var act = c.raise[id] ? 0 : c.call[id] ? 1 : 2;
    var seat = key.slice(0, 2) === 'IP' ? 'cutoff or button (in position)' : key.slice(0, 2) === 'BB' ? 'big blind' : 'small blind';
    var opener = key.slice(3) === 'E' ? 'an early-position player (UTG)' : 'a late-position player (button)';
    return {
      q: h('p', null, 'Everyone folds to ' + opener + ', who raises to 2.5 big blinds. You are in the ' + seat + ' with ' + PL.CLASS_NAMES[id] + '. What is the best play?'),
      choices: ['Re-raise (3-bet)', 'Call', 'Fold'], ans: act,
      why: PL.CLASS_NAMES[id] + ' is a ' + ['re-raise', 'call', 'fold'][act] + ' in this spot on the standard chart. Early raisers have strong ranges, so you need a better hand against them. Look at the chart in Tools to see why.'
    };
  };

  GEN.combos = function () {
    var kind = r(0, 3), q, ans, why, hole = null;
    if (kind === 0) { var rk = pick('AKQJT98765432'.split('')); q = 'How many different two-card combinations of ' + rk + rk + ' (a pocket pair) are there?'; ans = 6; why = 'Each rank has 4 suits. Choose 2 of 4 = 6 combos.'; }
    else if (kind === 1) { q = 'How many combos of AKs (ace-king suited) are there?'; ans = 4; why = 'One for each suit: A♠K♠, A♥K♥, A♦K♦, A♣K♣.'; }
    else if (kind === 2) { q = 'How many combos of AKo (ace-king offsuit) are there?'; ans = 12; why = '4 aces x 3 non-matching kings = 12. Total AK = 16 (4 suited + 12 offsuit).'; }
    else { q = 'You hold the A♠. How many combos of AA can your opponent have?'; ans = 3; why = 'You hold one ace, so only 3 aces remain: choose 2 of 3 = 3 combos instead of 6. This is called a blocker effect: your cards remove hands from their range.'; }
    var set = shuffleCopy([ans].concat([3, 4, 6, 8, 12, 16].filter(function (x) { return x !== ans; }).slice(0, 3)));
    return { q: h('p', null, q), choices: set.map(String), ans: set.indexOf(ans), why: why };
  };

  GEN.bluff = function () {
    var pot = r(4, 20) * 10, bet = Math.round(pick([0.33, 0.5, 0.75, 1, 1.5]) * pot / 5) * 5, mode = r(0, 1);
    var be = bet / (pot + bet), mdf = pot / (pot + bet), ans = Math.round((mode ? mdf : be) * 100);
    var nc = numChoices(ans, mode ? 8 : 5, function (x) { return x + '%'; }, 3, 95);
    return {
      q: h('p', null, mode ? 'The pot is ' + pot + ' and your opponent bets ' + bet + '. If they bluff too often, you gain by calling; if too little, by folding. How often must you defend (call or raise) so that their pure bluffs cannot profit (the minimum defence frequency)?'
        : 'The pot is ' + pot + '. You bet ' + bet + ' as a pure bluff (you have no chance to win if called). How often must your opponent fold for the bluff to break even?'),
      choices: nc.choices, ans: nc.ans,
      why: mode ? 'MDF = pot / (pot + bet) = ' + pot + ' / ' + (pot + bet) + ' = ' + ans + '%. If you fold more than this, any bluff makes money.' : 'Break-even fold rate = bet / (pot + bet) = ' + bet + ' / ' + (pot + bet) + ' = ' + ans + '%. You risk ' + bet + ' to win ' + pot + '.'
    };
  };

  GEN.equityguess = function () {
    var kinds = [['AsAd', 'KhKc'], ['AhKh', 'QsQd'], ['JhTh', 'AcAs'], ['AsKd', 'JcJd'], ['7h7d', 'AcKc'], ['9s8s', 'AhKd'], ['AsQd', 'AhJh'], ['KsKd', 'AcQc'], ['5h5d', 'AdKs']];
    var m = pick(kinds), a = PL.cards(m[0]), b = PL.cards(m[1]);
    var eq = PL.equityHands([a, b], [], 6000)[0];
    var correct = Math.round(eq * 100 / 5) * 5, nc = numChoices(correct, 10, function (x) { return x + '%'; }, 5, 95);
    return {
      q: h('div', null, h('p', null, 'Both players go all-in before the flop. About what chance does the FIRST hand have to win (ties count half)?'), h('div', { class: 'row' }, U.cardsEl(a), h('span', { class: 'vs' }, 'vs'), U.cardsEl(b))),
      choices: nc.choices, ans: nc.ans, why: 'Simulated: ' + (eq * 100).toFixed(1) + '%. Pair vs two overcards is about 55/45; a pair vs a smaller pair is about 80/20; dominated hands (AK vs AQ) are about 70/30.'
    };
  };

  GEN.kelly = function () {
    var p = r(52, 70), b = pick([1, 1, 1, 2]), q = 100 - p, f = (b * p / 100 - q / 100) / b, ans = Math.round(f * 100);
    var nc = numChoices(ans, 4, function (x) { return x + '% of bankroll'; }, 1, 60);
    return {
      q: h('p', null, 'A bet pays ' + b + ' to 1 and wins with probability ' + p + '%. The Kelly criterion is f = (b x p - q) / b. What fraction of your bankroll maximises long-run growth?'),
      choices: nc.choices, ans: nc.ans,
      why: 'f = (' + b + ' x ' + (p / 100) + ' - ' + (q / 100) + ') / ' + b + ' = ' + (f * 100).toFixed(1) + '%. Real players use half-Kelly or less because their edge estimate is uncertain and overbetting is much more costly than underbetting.'
    };
  };

  GEN.bayes = function () {
    var prior = pick([10, 15, 20, 25, 30]), ls = pick([60, 70, 80, 90]), lw = pick([10, 20, 25, 30]);
    var post = prior * ls / (prior * ls + (100 - prior) * lw), ans = Math.round(post * 100);
    var nc = numChoices(ans, 8, function (x) { return x + '%'; }, 3, 97);
    return {
      q: h('p', null, 'You think ' + prior + '% of the hands your opponent could have are strong. A strong hand makes this big bet ' + ls + '% of the time; a weak hand ' + lw + '% of the time. They bet. What is the chance they are strong now? (Bayes\' rule)'),
      choices: nc.choices, ans: nc.ans,
      why: 'P(strong | bet) = ' + prior + '% x ' + ls + '% / (' + prior + '% x ' + ls + '% + ' + (100 - prior) + '% x ' + lw + '%) = ' + (prior * ls / 100).toFixed(1) + ' / ' + ((prior * ls + (100 - prior) * lw) / 100).toFixed(1) + ' = ' + ans + '%. The bet is evidence: it moves your belief from ' + prior + '% to ' + ans + '%.'
    };
  };

  GEN.readtype = function () {
    var T = [['TAG', 21, 15], ['LAG', 26, 20], ['NIT', 10, 8], ['STATION', 46, 4], ['MANIAC', 47, 33], ['REC', 27, 9]];
    var t = pick(T), v = t[1] + r(-2, 2), p = t[2] + r(-1, 1);
    var labels = { TAG: 'Solid regular (tight-aggressive)', LAG: 'Loose-aggressive', NIT: 'Very tight', STATION: 'Calling station', MANIAC: 'Maniac', REC: 'Casual player' };
    var opts = shuffleCopy(T.filter(function (x) { return x[0] !== t[0]; })).slice(0, 3).map(function (x) { return x[0]; }).concat([t[0]]);
    opts = shuffleCopy(opts);
    return {
      q: h('p', null, 'After 200 hands you see: VPIP ' + v + '% (plays this % of hands), PFR ' + p + '% (raises before the flop this % of hands). What type of player is this?'),
      choices: opts.map(function (k) { return labels[k]; }), ans: opts.indexOf(t[0]),
      why: labels[t[0]] + ': ' + PL.PROFILES[t[0]].desc + ' Plan: ' + PL.PROFILES[t[0]].exploit
    };
  };

  var KIND_LABEL = { handname: 'Hand names', outs: 'Counting outs', outspct: 'Outs to percent', potodds: 'Pot odds', ev: 'Expected value', callfold: 'Call or fold', preflop: 'Open or fold', vsraise: 'Facing a raise', combos: 'Combinations', bluff: 'Bluffs and defence', equityguess: 'Equity estimates', kelly: 'Kelly criterion', bayes: 'Bayes updates', readtype: 'Reading players' };

  // ---- widget: one practice question at a time ----
  function drillWidget(kinds, title) {
    kinds = Array.isArray(kinds) ? kinds : [kinds];
    var box = h('div', { class: 'drill' }), state = { streak: 0 };
    function next() {
      var kind = pick(kinds), q = GEN[kind](), done = false;
      U.clear(box);
      var fb = h('div', { class: 'fb hide' }), nextBtn = h('button', { class: 'pri hide', onclick: next }, 'Next question');
      var btns = h('div', { class: 'choices' }, q.choices.map(function (c, i) {
        return h('button', { class: 'choice', onclick: function () {
          if (done) return; done = true;
          var ok = i === q.ans, S = U.store, d = S.drills[kind] || (S.drills[kind] = { c: 0, t: 0 });
          d.t++; if (ok) d.c++; U.save(); state.streak = ok ? state.streak + 1 : 0;
          Array.prototype.forEach.call(btns.children, function (b, j) { b.classList.add(j === q.ans ? 'right' : (j === i ? 'wrong' : 'off')); });
          fb.classList.remove('hide'); fb.className = 'fb ' + (ok ? 'good' : 'bad');
          fb.textContent = (ok ? 'Correct. ' : 'Not quite. ') + q.why;
          nextBtn.classList.remove('hide'); nextBtn.focus();
        } }, c);
      }));
      box.appendChild(h('div', { class: 'dhead' }, h('b', null, title || KIND_LABEL[kind]), h('span', { class: 'dim' }, state.streak ? 'Streak: ' + state.streak : '')));
      box.appendChild(h('div', { class: 'dq' }, q.q));
      box.appendChild(btns); box.appendChild(fb); box.appendChild(nextBtn);
    }
    next();
    return box;
  }

  // ---- scripted spots: "play this hand", with the numbers shown afterwards ----
  var SPOTS = {
    flushdraw: { title: 'Flush draw facing a half-pot bet', hole: 'AhJh', board: 'Kh7h2c', pot: 100, bet: 50, villain: '77+,ATs+,KTs+,QJs,AJo+,KQo', vdesc: 'a solid player who raised before the flop', options: ['Fold', 'Call'],
      note: 'A nut flush draw is worth more than its raw equity: when you hit, you often get paid. But always check the direct price first.' },
    topPairBig: { title: 'Top pair facing a big river bet', hole: 'AsTd', board: 'Ac8h5d2s9c', pot: 120, bet: 120, villain: 'TT+,AQs+,A9s-A8s,98s,76s,87s', vdesc: 'a tight player who bet the pot on the river', options: ['Fold', 'Call'],
      note: 'A pot-sized bet only needs to be right 33% of the time to break even. When their range is weighted to strong hands, ask how many combos of worse hands would bet this big.' },
    gutshot: { title: 'Gutshot against a continuation bet', hole: 'Qd9c', board: 'Jh8s3d', pot: 80, bet: 40, villain: '66+,ATs+,KJs+,QJs,AJo+,KQo', vdesc: 'the preflop raiser, who bets the flop often', options: ['Fold', 'Call'],
      note: 'Gutshots (4 outs) rarely have the odds on their own. Overcards can help you: if you pair a queen or nine you may even be best.' },
    setmining: { title: 'Pair against a station\'s raise', hole: 'AdAc', board: 'Ks9h4d', pot: 150, bet: 90, villain: '22+,A2s+,K2s+,Q7s+,J8s+,T8s+,97s+,87s,A2o+,K8o+,QTo+,JTo', vdesc: 'a loose player who rarely folds', options: ['Fold', 'Call'],
      note: 'Overpairs lose value on dry boards when many opponents play loosely, but against wide ranges they are still far ahead.' },
    airball: { title: 'Nothing against a bet', hole: '7c6c', board: 'AhKd9s', pot: 60, bet: 40, villain: 'AJ+,KQ,AQ,AK,99+,A9s,K9s', vdesc: 'a tight player who raised from early position', options: ['Fold', 'Call'],
      note: 'Folding is a tool, not a loss. Chips you do not put in cannot lose.' }
  };
  function spotWidget(id) {
    var s = SPOTS[id], box = h('div', { class: 'drill spot' });
    var hole = PL.cards(s.hole), board = PL.cards(s.board), flags = PL.parseRange(s.villain), w = U.weightsFromFlags(flags);
    var eqRes = null;
    box.appendChild(h('div', { class: 'dhead' }, h('b', null, 'Spot: ' + s.title)));
    box.appendChild(h('p', null, 'You are heads-up against ' + s.vdesc + '. The pot is ' + s.pot + ' and they bet ' + s.bet + '. Your cards and the board:'));
    box.appendChild(h('div', { class: 'row' }, U.cardsEl(hole), h('span', { class: 'gap' }), U.cardsEl(board)));
    box.appendChild(h('p', { class: 'dim' }, 'You have ' + PL.describeMade(hole, board) + '. What do you do?'));
    var fb = h('div', { class: 'fb hide' }), done = false, btns = h('div', { class: 'choices' });
    s.options.forEach(function (o) {
      btns.appendChild(h('button', { class: 'choice', onclick: function () {
        if (done) return; done = true;
        eqRes = PL.equityVsRanges(hole, board, [w], 4000);
        var need = s.bet / (s.pot + 2 * s.bet), eq = eqRes.eq, evCall = eq * (s.pot + s.bet + s.bet) - s.bet, right = evCall >= 0 ? 'Call' : 'Fold';
        U.store.spots[id] = true; U.save();
        Array.prototype.forEach.call(btns.children, function (b) { b.classList.add(b.textContent === right ? 'right' : (b.textContent === o ? 'wrong' : 'off')); });
        U.clear(fb); fb.className = 'fb ' + (o === right ? 'good' : 'bad');
        fb.appendChild(h('p', null, (o === right ? 'Good decision. ' : 'The numbers say ' + right.toLowerCase() + '. ') + 'Their likely hands (' + s.villain + ') are shown below. You win about ' + pct0(eq) + ' against them and need ' + pct0(need) + '. Calling is worth ' + (evCall >= 0 ? '+' : '') + Math.round(evCall) + ' chips on average.'));
        fb.appendChild(h('p', null, s.note));
        fb.appendChild(U.grid(function (id2) { return { cls: flags[id2] ? 'raise' : '' }; }, { small: true }));
        fb.appendChild(h('p', { class: 'dim' }, 'Equity is estimated by simulation against that range (' + eqRes.n + ' deals), so it can be off by about 1 point.'));
      } }, o));
    });
    box.appendChild(btns); box.appendChild(fb);
    return box;
  }

  PL.drills = { GEN: GEN, KIND_LABEL: KIND_LABEL, widget: drillWidget, spot: spotWidget, SPOTS: SPOTS };
})(window);
