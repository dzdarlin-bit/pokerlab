/* PokerLab - turns the lessons into a course: module order, extra calculators, drills and spots.
   Loaded after lessons.js and course_lessons.js. Numbers in static tables come from tests/course_numbers.js. */
(function (root) {
  'use strict';
  var PL = root.PL, U = PL.ui, h = U.h, D = PL.drills, CALC = PL.lessons.CALC, GEN = D.GEN;

  // ---------- course order ----------
  var MODULES = [
    ['Foundations', ['rules', 'terms']],
    ['Poker maths', ['combinatorics', 'outs', 'matchups', 'potodds', 'implied', 'foldequity']],
    ['Before the flop', ['preflop', 'facingraises', 'blinds', 'shortstack']],
    ['After the flop', ['texture', 'cbet', 'betting', 'sizing', 'defending', 'turnriver', 'multiway']],
    ['Reading opponents', ['ranges', 'handreading', 'types', 'reads']],
    ['Theory and real games', ['gto', 'tournaments', 'live']],
    ['Mind, money and method', ['variance', 'study', 'quant']]
  ];
  var byId = {};
  PL.lessons.list.concat(PL.courseLessons).forEach(function (l) { byId[l.id] = l; });
  var ordered = [], n = 0;
  MODULES.forEach(function (m) {
    m[1].forEach(function (id) {
      var l = byId[id]; if (!l) throw new Error('missing lesson ' + id);
      n++; l.module = m[0]; l.title = n + '. ' + l.title.replace(/^\d+\.\s*/, '');
      ordered.push(l); delete byId[id];
    });
  });
  Object.keys(byId).forEach(function (id) { ordered.push(byId[id]); }); // anything not placed goes last
  PL.lessons.list.length = 0; Array.prototype.push.apply(PL.lessons.list, ordered);
  PL.lessons.MODULES = MODULES;

  // ---------- helpers ----------
  function pick(a) { return a[Math.floor(PL.random() * a.length)]; }
  function r(a, b) { return a + Math.floor(PL.random() * (b - a + 1)); }
  function shuffleCopy(a) { return PL.shuffle(a.slice()); }
  function numChoices(correct, step, fmt, minV, maxV) {
    var set = [correct], tries = 0;
    while (set.length < 4 && tries++ < 80) {
      var v = correct + step * r(1, 4) * (PL.random() < 0.5 ? -1 : 1);
      if (minV != null && v < minV) continue; if (maxV != null && v > maxV) continue;
      if (set.every(function (x) { return Math.abs(x - v) >= step * 0.99; })) set.push(v);
    }
    set = shuffleCopy(set);
    return { choices: set.map(fmt), ans: set.indexOf(correct) };
  }
  function table(head, rows) {
    var t = h('table', { class: 't' }, h('tr', null, head.map(function (x) { return h('th', null, x); })));
    rows.forEach(function (row) { t.appendChild(h('tr', null, row.map(function (x) { return h('td', null, String(x)); }))); });
    return t;
  }
  function numInput(label, val, onChange, step) {
    var inp = h('input', { type: 'number', value: val, step: step || 1, min: 0, oninput: function () { onChange(+inp.value); } });
    return h('label', { class: 'sl' }, h('span', null, label), inp);
  }
  // Malmuth-Harville ICM: chance of each finishing place, then prize equity
  function icm(stacks, prizes) {
    var res = stacks.map(function () { return 0; });
    function rec(left, place, prob) {
      if (place >= prizes.length || !left.length) return;
      var tot = left.reduce(function (s, i) { return s + stacks[i]; }, 0);
      if (tot <= 0) return;
      left.forEach(function (i) {
        var p = prob * stacks[i] / tot; if (!p) return;
        res[i] += p * prizes[place];
        rec(left.filter(function (j) { return j !== i; }), place + 1, p);
      });
    }
    rec(stacks.map(function (_, i) { return i; }), 0, 1);
    return res;
  }
  PL.icm = icm;

  // ---------- calculators ----------
  // exact flop figures (tests/course_numbers.js); by-river set figure = 1 - C(48,5)/C(50,5)
  CALC.flopodds = function () {
    return table(['Your hand', 'Event', 'On the flop', 'By the river'], [
      ['Pocket pair', 'Set or better', '11.8%', '19.2%'],
      ['Unpaired (like AK)', 'Pair one of your cards (or better)', '32.4%', '48.7%'],
      ['Unpaired', 'Two pair using both cards', '2.0%', ''],
      ['Suited', 'Flush', '0.84%', '6.4%'],
      ['Suited', 'Flush draw (two of your suit on the flop)', '10.9%', ''],
      ['Suited', 'Backdoor flush draw (one of your suit)', '41.6%', ''],
      ['Connectors (like 87)', 'Straight', '1.31%', ''],
      ['Connectors (like 87)', '8-out straight draw (open-ended or double gutshot)', '9.7%', ''],
      ['JJ', 'At least one overcard (Q, K or A) on the flop', '57.0%', ''],
      ['QQ', 'At least one overcard (K or A)', '41.4%', ''],
      ['KK', 'An ace on the flop', '22.6%', '']
    ]);
  };
  // exact equities over all 1,712,304 boards (ties counted half)
  CALC.matchups = function () {
    var rows = [['A♠A♦', 'K♥K♣', '81.3%'], ['A♠A♥', '7♦2♣', '87.4%'], ['A♠A♥', 'J♣T♣', '78.3%'], ['8♠8♥', '6♦6♣', '80.8%'], ['K♠K♥', 'A♦Q♣', '71.6%'], ['K♠K♥', 'A♦K♣', '70.0%'],
      ['Q♠Q♥', 'A♦K♣', '57.2%'], ['Q♠Q♥', 'A♦K♦', '53.8%'], ['7♠7♥', 'A♦K♣', '55.4%'], ['2♠2♥', 'A♦K♣', '53.0%'], ['J♠J♥', 'T♠9♠', '82.3%'], ['T♠9♠', '2♥2♦', '53.8%'],
      ['A♠K♥', 'A♦Q♣', '74.0%'], ['A♥K♥', 'A♠Q♠', '71.3%'], ['A♠K♥', 'Q♦J♣', '64.3%'], ['A♥K♥', 'Q♦J♣', '66.6%'], ['A♠Q♥', 'K♦J♣', '62.6%'], ['A♠J♥', 'K♦Q♣', '59.7%'], ['A♠K♥', '8♦7♦', '58.1%'], ['A♠K♥', 'A♦K♦', '47.5% (91% ties)']];
    var box = h('div');
    box.appendChild(table(['Hand', 'Against', 'First hand\'s equity'], rows));
    box.appendChild(h('p', { class: 'dim' }, 'Exact: every one of the 1,712,304 possible boards was dealt out with this app\'s hand evaluator. Ties count as half a win.'));
    return box;
  };
  CALC.semibluff = function () {
    var P = 100, B = 75, E = 20, out = h('div', { class: 'res' }), box = h('div', { class: 'calc' });
    function upd() {
      var loss = B - E / 100 * (P + 2 * B), fe = loss <= 0 ? 0 : loss / (P + loss), pure = B / (P + B);
      out.textContent = loss <= 0 ? 'Betting profits even if they always call (your equity alone pays for the bet).' :
        'Needed folds: ' + (fe * 100).toFixed(1) + '%  (a pure bluff would need ' + (pure * 100).toFixed(1) + '%)';
    }
    box.appendChild(h('b', null, 'Semi-bluff calculator'));
    box.appendChild(numInput('Pot before your bet', P, function (v) { P = v; upd(); }));
    box.appendChild(numInput('Your bet', B, function (v) { B = v; upd(); }));
    box.appendChild(numInput('Your equity when called (%)', E, function (v) { E = v; upd(); }));
    box.appendChild(out); upd(); return box;
  };
  CALC.geo = function () {
    var P = 20, S = 90, N = 3, out = h('div'), box = h('div', { class: 'calc' });
    function upd() {
      U.clear(out);
      if (!(P > 0) || !(S > 0) || !(N >= 1)) { out.textContent = 'Enter positive numbers.'; return; }
      var f = (Math.pow(1 + 2 * S / P, 1 / N) - 1) / 2, pot = P, seq = [];
      for (var i = 0; i < N; i++) { var b = pot * f; seq.push(b.toFixed(1)); pot += 2 * b; }
      out.appendChild(h('div', { class: 'res' }, 'Bet ' + (f * 100).toFixed(0) + '% of the pot each street'));
      out.appendChild(h('p', { class: 'dim' }, 'Bets: ' + seq.join(', ') + ' (total ' + S + '); final pot ' + pot.toFixed(0) + '.'));
    }
    box.appendChild(h('b', null, 'Geometric bet size'));
    box.appendChild(numInput('Pot now', P, function (v) { P = v; upd(); }));
    box.appendChild(numInput('Effective stack', S, function (v) { S = v; upd(); }));
    box.appendChild(numInput('Bets left (streets)', N, function (v) { N = Math.round(v); upd(); }));
    box.appendChild(out); upd(); return box;
  };
  CALC.icm = function () {
    var stacks = [5000, 3000, 2000, 0], prizes = [50, 30, 20, 0], out = h('div'), box = h('div', { class: 'calc' });
    function upd() {
      U.clear(out);
      var idx = [0, 1, 2, 3].filter(function (i) { return stacks[i] > 0; }), st = idx.map(function (i) { return stacks[i]; });
      var pz = prizes.filter(function (p) { return p > 0; }), tot = st.reduce(function (a, b) { return a + b; }, 0), pool = pz.reduce(function (a, b) { return a + b; }, 0);
      if (!tot || !pool) { out.textContent = 'Enter at least one stack and one prize.'; return; }
      var eq = icm(st, pz);
      out.appendChild(table(['Player', 'Chips', 'Chip share', 'Prize equity', 'Share of prizes'], st.map(function (s, k) {
        return ['P' + (idx[k] + 1), s, (100 * s / tot).toFixed(1) + '%', eq[k].toFixed(2), (100 * eq[k] / pool).toFixed(1) + '%'];
      })));
    }
    box.appendChild(h('b', null, 'ICM calculator (up to 4 players)'));
    var row1 = h('div', { class: 'row wrap' }), row2 = h('div', { class: 'row wrap' });
    [0, 1, 2, 3].forEach(function (i) {
      row1.appendChild(numInput('Stack ' + (i + 1), stacks[i], function (v) { stacks[i] = Math.max(0, v || 0); upd(); }, 100));
      row2.appendChild(numInput('Prize ' + (i + 1), prizes[i], function (v) { prizes[i] = Math.max(0, v || 0); upd(); }));
    });
    box.appendChild(row1); box.appendChild(row2); box.appendChild(out); upd(); return box;
  };
  var CALL_RANGES = { 'Tight (about 10%)': '55+,A9s+,ATo+,KQs', 'Medium (about 21%)': '22+,A2s+,A7o+,K9s+,KTo+,QTs+,QJo', 'Loose (about 31%)': '22+,A2s+,A2o+,K5s+,K9o+,Q8s+,QTo+,J9s+,JTo,T9s' };
  CALC.shove = function () {
    var box = h('div', { class: 'calc' }), out = h('div'), hand = h('input', { type: 'text', value: 'K8o', size: 5 }), stack = h('input', { type: 'number', value: 10, min: 1, step: 1 });
    var sel = h('select', null, Object.keys(CALL_RANGES).map(function (k) { return h('option', { value: k, selected: k.indexOf('Medium') === 0 ? 'selected' : null }, k); }));
    function run() {
      U.clear(out);
      var name = hand.value.trim(), id = PL.CLASS_ID[name.length === 2 ? name.toUpperCase() : name.slice(0, 2).toUpperCase() + name.slice(2).toLowerCase()];
      if (id == null) { out.textContent = 'Type a hand like AA, K8o or 76s.'; return; }
      var hole = [PL.CA[PL.CLASS_COMBOS[id][0]], PL.CB[PL.CLASS_COMBOS[id][0]]], S = Math.max(1, +stack.value || 10);
      var flags = PL.parseRange(CALL_RANGES[sel.value]), w = U.weightsFromFlags(flags), avail = 0, calls = 0;
      for (var i = 0; i < 1326; i++) { if (hole.indexOf(PL.CA[i]) >= 0 || hole.indexOf(PL.CB[i]) >= 0) continue; avail++; if (flags[PL.CCLASS[i]]) calls++; }
      var pc = calls / avail, e = PL.equityVsRanges(hole, [], [w], 6000).eq, ev = (1 - pc) * 1 + pc * (e * 2 * S - S);
      out.appendChild(h('p', null, 'The big blind calls ' + (pc * 100).toFixed(0) + '% of the time. When called you win ' + (e * 100).toFixed(0) + '%.'));
      out.appendChild(h('div', { class: 'res' }, 'Shove: ' + (ev >= 0 ? '+' : '') + ev.toFixed(2) + ' bb   ·   Fold: -0.50 bb   ·   ' + (ev > -0.5 ? 'Shove is better by ' + (ev + 0.5).toFixed(2) + ' bb' : 'Fold is better by ' + (-0.5 - ev).toFixed(2) + ' bb')));
      out.appendChild(h('p', { class: 'dim' }, 'Small blind vs big blind only, no antes. Equity is simulated, so it can be off by about a point.'));
    }
    box.appendChild(h('b', null, 'Small blind shove calculator'));
    box.appendChild(h('div', { class: 'row wrap' }, h('label', { class: 'sl' }, h('span', null, 'Your hand'), hand), h('label', { class: 'sl' }, h('span', null, 'Stack (bb)'), stack), h('label', { class: 'sl' }, h('span', null, 'Big blind calls with'), sel), h('button', { class: 'pri', onclick: run }, 'Work it out')));
    box.appendChild(out);
    return box;
  };

  // ---------- new practice questions ----------
  var FLOP_FACTS = [
    ['You hold a pocket pair. How often do you flop a set or better?', 11.8, 'About 1 time in 8.5.'],
    ['You hold two unpaired cards (like AK). How often does the flop pair at least one of them?', 32.4, 'You miss about two flops in three.'],
    ['You hold two suited cards. How often does the flop bring a flush draw (exactly two of your suit)?', 10.9, ''],
    ['You hold two suited cards. How often do you make a flush by the river?', 6.4, 'Suited hands make flushes rarely; being suited adds only a few points of equity.'],
    ['You hold JJ. How often does the flop show at least one overcard (Q, K or A)?', 57.0, 'More often than not.'],
    ['You hold KK. How often does an ace come on the flop?', 22.6, ''],
    ['You hold a pocket pair. How often do you make a set or better by the river?', 19.2, '1 - C(48,5)/C(50,5).'],
    ['How often is a flop monotone (all three cards one suit)?', 5.2, ''],
    ['How often is a flop paired (like K-K-7)?', 16.9, '']
  ];
  GEN.flopprob = function () {
    var f = pick(FLOP_FACTS), base = Math.round(f[1]), step = base < 15 ? 4 : 8;
    var nc = numChoices(base, step, function (x) { return x + '%'; }, 1, 95);
    return { q: h('p', null, f[0]), choices: nc.choices, ans: nc.ans, why: 'Exact: ' + f[1] + '%. ' + f[2] };
  };
  GEN.boardcombos = function () {
    var ranks = 'AKQJT98765432'.split(''), b = shuffleCopy(ranks).slice(0, 3), others = ranks.filter(function (x) { return b.indexOf(x) < 0; });
    var o1 = pick(others), o2 = pick(others.filter(function (x) { return x !== o1; })), kind = r(0, 4), q, ans, why;
    var hi = function (x, y) { return ranks.indexOf(x) < ranks.indexOf(y) ? x + y : y + x; };
    if (kind === 0) { q = b[0] + b[0]; ans = 3; why = 'One ' + b[0] + ' is on the board, so 3 remain: C(3,2) = 3 combos. Sets are rarer than people think.'; }
    else if (kind === 1) { q = o1 + o1; ans = 6; why = 'No ' + o1 + ' is visible, so all 4 remain: C(4,2) = 6 combos.'; }
    else if (kind === 2) { q = hi(o1, b[1]); ans = 12; why = '4 ' + o1 + 's x 3 remaining ' + b[1] + 's = 12 combos (one ' + b[1] + ' is on the board).'; }
    else if (kind === 3) { q = hi(b[0], b[2]); ans = 9; why = '3 remaining ' + b[0] + 's x 3 remaining ' + b[2] + 's = 9 combos of this two pair.'; }
    else { q = hi(o1, o2); ans = 16; why = 'Neither card is on the board: 4 x 4 = 16 combos (4 suited, 12 offsuit).'; }
    var suits = shuffleCopy(['♠', '♥', '♦', '♣']), board = b.map(function (x, i) { return x + suits[i]; }).join(' ');
    var set = shuffleCopy([ans].concat(shuffleCopy([3, 6, 9, 12, 16, 4].filter(function (x) { return x !== ans; })).slice(0, 3)));
    return { q: h('p', null, 'The board is ' + board + ' (rainbow). Counting all suits, how many combos of ' + q + ' can your opponent have? (Ignore your own cards.)'),
      choices: set.map(String), ans: set.indexOf(ans), why: why };
  };
  GEN.bbdefend = function () {
    var open = pick([2, 2.2, 2.5, 3, 3.5, 4]), need = (open - 1) / (2 * open + 0.5), ans = Math.round(need * 100);
    var nc = numChoices(ans, 4, function (x) { return x + '%'; }, 5, 60);
    return { q: h('p', null, 'Blinds 0.5 / 1. The button raises to ' + open + ' big blinds and the small blind folds. You are in the big blind. What equity do you need to call (ignoring later betting)?'),
      choices: nc.choices, ans: nc.ans, why: 'You call ' + (open - 1) + ' to win a pot of ' + (2 * open + 0.5) + ' (both raises plus the small blind): ' + (open - 1) + ' / ' + (2 * open + 0.5) + ' = ' + (need * 100).toFixed(1) + '%. Smaller raises give the big blind a better price.' };
  };
  GEN.semibluff = function () {
    var P = r(6, 20) * 10, B = Math.round(pick([0.5, 0.66, 0.75, 1]) * P / 5) * 5, e = pick([10, 15, 20, 25, 30]);
    var loss = B - e / 100 * (P + 2 * B);
    if (loss <= 0) return GEN.semibluff();
    var fe = loss / (P + loss), ans = Math.round(fe * 100), nc = numChoices(ans, 5, function (x) { return x + '%'; }, 1, 90);
    return { q: h('p', null, 'The pot is ' + P + '. You bet ' + B + ' with a draw that wins ' + e + '% of the time when called (assume no more betting). How often must your opponent fold for the bet to break even?'),
      choices: nc.choices, ans: nc.ans, why: 'When called you lose on average ' + B + ' - ' + (e / 100) + ' x ' + (P + 2 * B) + ' = ' + loss.toFixed(1) + '. Needed folds = loss / (pot + loss) = ' + loss.toFixed(1) + ' / ' + (P + loss).toFixed(1) + ' = ' + (fe * 100).toFixed(1) + '%. A pure bluff would need ' + Math.round(100 * B / (P + B)) + '%.' };
  };
  GEN.geo = function () {
    var P = pick([10, 15, 20, 25, 30, 40]), S = pick([60, 80, 90, 100, 120]), N = pick([2, 3]), f = (Math.pow(1 + 2 * S / P, 1 / N) - 1) / 2, ans = Math.round(f * 10) * 10;
    var nc = numChoices(ans, 20, function (x) { return x + '% of the pot'; }, 10, 300);
    return { q: h('p', null, 'The pot is ' + P + ' and the effective stacks are ' + S + '. You want to bet the same fraction of the pot on each of the next ' + N + ' streets and be all-in at the end. About what fraction should you bet?'),
      choices: nc.choices, ans: nc.ans, why: '((1 + 2 x ' + S + ' / ' + P + ')^(1/' + N + ') - 1) / 2 = ' + (f * 100).toFixed(0) + '% (rounded to ' + ans + '%). The pot grows by (1 + 2f) each street.' };
  };
  GEN.spr = function () {
    var pot = pick([6, 7, 10, 15, 20, 25, 30]), stack = pick([30, 45, 60, 90, 95]), spr = stack / pot, band = spr < 3 ? 0 : spr <= 8 ? 1 : 2;
    var labels = ['Low (under 3): top pair is usually happy to go all-in', 'Medium (3 to 8): top pair should be careful about stacking off', 'High (over 8): one pair is rarely worth a whole stack'];
    return { q: h('p', null, 'On the flop the pot is ' + pot + ' big blinds and the effective stack behind is ' + stack + '. The stack-to-pot ratio (SPR) is stack / pot. Which band is it in?'),
      choices: labels, ans: band, why: 'SPR = ' + stack + ' / ' + pot + ' = ' + spr.toFixed(1) + '. The lower the SPR, the less room there is to fold later, so strong one-pair hands commit easily.' };
  };
  GEN.multiway = function () {
    var f = pick([50, 60, 70]), k = pick([2, 3]), ans = Math.round(Math.pow(f / 100, k) * 100), nc = numChoices(ans, 6, function (x) { return x + '%'; }, 1, 90);
    return { q: h('p', null, 'You bluff into ' + k + ' opponents. Each one folds ' + f + '% of the time, independently. How often does everyone fold?'),
      choices: nc.choices, ans: nc.ans, why: (f / 100) + '^' + k + ' = ' + ans + '%. Bluffs work far less often against several players.' };
  };
  GEN.icmq = function () {
    var a = pick([4000, 5000, 6000]), b = pick([2500, 3000, 3500]), c = 10000 - a - b, eq = icm([a, b, c], [50, 30, 20]);
    var ans = Math.round(eq[0]), nc = numChoices(ans, 5, function (x) { return x + ' of 100'; }, 20, 60);
    return { q: h('p', null, 'Three players left. Stacks ' + a + ', ' + b + ' and ' + c + '. Prizes 50, 30 and 20 (a pool of 100). About how much is the ' + a + ' stack worth under ICM?'),
      choices: nc.choices, ans: nc.ans, why: 'ICM gives ' + eq.map(function (x) { return x.toFixed(1); }).join(', ') + '. The leader has ' + (a / 100) + '% of the chips but only ' + eq[0].toFixed(1) + '% of the money: chips are worth less the more you have.' };
  };
  var EXTRA_LABEL = { flopprob: 'Flop probabilities', boardcombos: 'Combos on a board', bbdefend: 'Big blind price', semibluff: 'Semi-bluff maths', geo: 'Geometric sizing', spr: 'Stack-to-pot ratio', multiway: 'Multiway bluffs', icmq: 'ICM' };
  Object.keys(EXTRA_LABEL).forEach(function (k) { D.KIND_LABEL[k] = EXTRA_LABEL[k]; });

  // ---------- new spots (each checked in tests/test_course.js to be clear-cut) ----------
  D.SPOTS.comboDraw = { title: 'Combo draw facing a pot-sized bet', hole: 'JhTh', board: '9h8c2h', pot: 100, bet: 100, villain: 'TT+,AQs+,AKo,98s,99,88,22', vdesc: 'a tight player who bets big with strong hands', options: ['Fold', 'Call'],
    note: 'An open-ended straight draw plus a flush draw has up to 15 outs, plus two overcards. Against even strong ranges it is close to a coin flip or better, so it can call a big bet, and it is also a great hand to raise as a semi-bluff.' };
  D.SPOTS.overpairWet = { title: 'Overpair on a very wet board facing a big raise', hole: 'QsQd', board: 'JhTh9c', pot: 100, bet: 150, villain: 'JJ,TT,99,KQs,KQo,QJs,JTs,T9s,87s', vdesc: 'a careful player who check-raised big; they only do this with sets, straights and two pair', options: ['Fold', 'Call'],
    note: 'An overpair feels strong, but on J-T-9 it is a one-pair hand facing straights, sets and two pair. Against a range like this it is a clear fold. Against a player who also raises draws, it becomes a call.' };
  D.SPOTS.polarCatch = { title: 'Bluff-catcher vs an aggressive bettor', hole: 'KhQh', board: 'KsJs7h4d2c', pot: 100, bet: 100, villain: 'KK,JJ,77,KJs,AKs,QTs,T9s,98s,A5s-A2s', vdesc: 'an aggressive player who bets every missed draw on the river', options: ['Fold', 'Call'],
    note: 'Their range is polar: sets and two pair, or missed straight and flush draws. Your top pair beats every bluff. When there are many bluffs for each value hand, call.' };
  D.SPOTS.valueWall = { title: 'Same hand vs a player who never bluffs', hole: 'KhQh', board: 'KsJs7h4d2c', pot: 100, bet: 100, villain: 'KK,JJ,77,KJs,AKs,AKo', vdesc: 'a very tight player who has never been seen bluffing', options: ['Fold', 'Call'],
    note: 'Same cards, same board, same bet. Against a player with no bluffs, top pair with a queen kicker beats nothing that bets. Folding is right. The opponent decides the answer, not your hand.' };
  // the original gutshot spot was too close to call; a 60 bet makes the lesson clear
  D.SPOTS.gutshot.bet = 60;
})(window);
