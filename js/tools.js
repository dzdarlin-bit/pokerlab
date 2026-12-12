/* PokerLab - Tools tab: equity calculator, range charts, variance simulator, odds sheet. */
(function (root) {
  'use strict';
  var PL = root.PL, U = PL.ui, h = U.h;

  function field(label, input, hint) { return h('label', { class: 'fld' }, h('span', null, label), input, hint ? h('em', null, hint) : null); }
  function num(v, o) { return h('input', Object.assign({ type: 'number', value: v }, o || {})); }

  // ---- equity calculator ----
  var PRESETS = [['Any two cards', ''], ['Top 10%', '77+,A9s+,KTs+,QTs+,JTs,ATo+,KQo'], ['Top 25%', '22+,A2s+,K8s+,Q9s+,J9s+,T9s,98s,87s,A8o+,KTo+,QTo+,JTo'], ['Tight raiser (top 12%)', '66+,A9s+,KTs+,QTs+,JTs,T9s,ATo+,KQo'], ['Premium', 'TT+,AQs+,AKo']];
  function equityCalc() {
    var hero = h('input', { value: 'AhKh', size: 8 }), board = h('input', { value: '', size: 14, placeholder: 'e.g. Qh7h2c' }),
      rng = h('input', { value: PRESETS[2][1], class: 'wide' }), out = h('div', { class: 'eqout' }), vsHand = h('input', { value: '', size: 8, placeholder: 'optional exact hand, e.g. QsQd' });
    var sel = h('select', { onchange: function () { rng.value = PRESETS[sel.selectedIndex][1]; run(); } }, PRESETS.map(function (p) { return h('option', null, p[0]); }));
    sel.selectedIndex = 2;
    function run() {
      U.clear(out);
      try {
        var hc = PL.cards(hero.value.replace(/\s+/g, '')), bc = PL.cards(board.value.replace(/\s+/g, ''));
        if (hc.length !== 2) throw new Error('Enter exactly two cards for your hand, like AhKh.');
        if (bc.length > 5 || bc.length === 1 || bc.length === 2) throw new Error('The board has 0, 3, 4 or 5 cards.');
        var all = hc.concat(bc), seen = {}; all.forEach(function (c) { if (seen[c]) throw new Error('A card appears twice.'); seen[c] = 1; });
        var r, label;
        if (vsHand.value.trim()) {
          var vc = PL.cards(vsHand.value.replace(/\s+/g, ''));
          if (vc.length !== 2) throw new Error('The opponent hand needs two cards.');
          var eqs = PL.equityHands([hc, vc], bc, 20000);
          r = { eq: eqs[0] }; label = 'against ' + PL.pretty(vc);
        } else {
          var flags = rng.value.trim() ? PL.parseRange(rng.value) : new Uint8Array(169).fill(1);
          var w = U.weightsFromFlags(flags);
          r = PL.equityVsRanges(hc, bc, [w], 20000);
          label = rng.value.trim() ? 'against ' + PL.rangePercent(flags).toFixed(0) + '% of hands' : 'against a random hand';
        }
        out.appendChild(h('div', { class: 'big' }, (r.eq * 100).toFixed(1) + '%'));
        out.appendChild(h('div', { class: 'dim' }, 'chance to win or tie ' + label + '. Needed to break even on a call: pot odds. See the pot odds lesson.'));
      } catch (e) { out.appendChild(h('div', { class: 'bad' }, e.message)); }
    }
    run();
    return h('div', { class: 'tool' }, h('h3', null, 'Equity calculator'),
      h('p', { class: 'dim' }, 'Your chance to win a hand, by simulating thousands of runouts. Cards are written like AhKd (rank then suit: c d h s).'),
      h('div', { class: 'frow' }, field('Your hand', hero), field('Board', board), field('Opponent hand', vsHand)),
      h('div', { class: 'frow' }, field('Opponent range', sel), field('Range text', rng, 'such as 77+,ATs+,KQo')),
      h('button', { class: 'pri', onclick: run }, 'Calculate'), out);
  }

  // ---- range charts ----
  function chartViewer() {
    var C = PL.CHART_STR, items = [];
    ['UTG', 'HJ', 'CO', 'BTN', 'SB'].forEach(function (p) { items.push({ name: 'Open raise from ' + p, raise: C.rfi[p] }); });
    Object.keys(C.vsOpen).forEach(function (k) { var nm = { IP_E: 'In position vs UTG/HJ raise', IP_L: 'In position vs CO/BTN/SB raise', SB_E: 'Small blind vs early raise', SB_L: 'Small blind vs late raise', BB_E: 'Big blind vs early raise', BB_L: 'Big blind vs late raise' }[k] || k; items.push({ name: nm, raise: C.vsOpen[k].raise, call: C.vsOpen[k].call }); });
    items.push({ name: 'Facing a 3-bet', raise: C.vs3bet.raise, call: C.vs3bet.call }, { name: 'Facing a 4-bet', raise: C.vs4bet.raise, call: C.vs4bet.call });
    var sel = h('select', { onchange: draw }, items.map(function (it) { return h('option', null, it.name); })), host = h('div', { class: 'chartbox' });
    function draw() {
      var it = items[sel.selectedIndex], r = PL.parseRange(it.raise || ''), c = PL.parseRange(it.call || '');
      U.clear(host);
      host.appendChild(U.grid(function (id) { return { cls: r[id] ? 'raise' : c[id] ? 'call' : '' }; }, {}));
      host.appendChild(h('div', { class: 'legend' }, h('i', { class: 'raise' }), 'raise (' + PL.rangePercent(r).toFixed(0) + '% of hands) ', it.call ? h('i', { class: 'call' }) : null, it.call ? 'call (' + PL.rangePercent(c).toFixed(0) + '%)' : ''));
    }
    draw();
    return h('div', { class: 'tool' }, h('h3', null, 'Starting hand charts (6-max, 100 big blinds)'), h('p', { class: 'dim' }, 'The ranges the coach uses. Pairs are on the diagonal, suited hands above it, offsuit below. These are a sound default, not the only valid answer.'), sel, host);
  }

  // ---- variance simulator ----
  function gauss() { var u = 0, v = 0; while (!u) u = PL.random(); while (!v) v = PL.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function varianceSim(embedded) {
    var wr = num(5, { step: 0.5 }), sd = num(90, {}), hands = num(10000, { step: 1000 }), roll = num(30, {}), cv = h('canvas', { width: 640, height: 280, class: 'chart' }), info = h('div', { class: 'dim' });
    function run() {
      var w = +wr.value, s = +sd.value, n = Math.max(100, Math.min(200000, +hands.value)), B = +roll.value * 100, paths = [], k, i, x, ruined = 0, mn = 1e9, mx = -1e9, step = Math.max(1, Math.floor(n / 200));
      for (k = 0; k < 12; k++) {
        x = 0; var p = [0];
        for (i = 1; i <= n; i++) { x += w / 100 * 1 + s / 10 * gauss(); if (i % step === 0) p.push(x); }
        paths.push(p); p.forEach(function (v) { if (v < mn) mn = v; if (v > mx) mx = v; });
      }
      // x is in big blinds: per-100 win rate w, per-hand sd s/10 (sd per 100 hands is s*... see note below)
      var c = cv.getContext('2d'), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H);
      var lo = Math.min(mn, -B / 100 * 0), hi = Math.max(mx, 1), pad = 30;
      function X(j, len) { return pad + (W - pad - 8) * j / (len - 1); } function Y(v) { return H - 18 - (H - 30) * (v - lo) / (hi - lo || 1); }
      c.strokeStyle = '#2b3140'; c.fillStyle = '#7d8799'; c.font = '11px sans-serif';
      c.beginPath(); c.moveTo(pad, Y(0)); c.lineTo(W - 8, Y(0)); c.stroke(); c.fillText('0', 6, Y(0) + 4);
      c.fillText(Math.round(hi) + ' bb', 2, 12); c.fillText(Math.round(lo) + ' bb', 2, H - 4);
      var expEnd = w / 100 * n; c.strokeStyle = '#6f8fbf'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(X(0, 2), Y(0)); c.lineTo(X(1, 2), Y(expEnd)); c.stroke(); c.setLineDash([]);
      paths.forEach(function (p, idx) { c.strokeStyle = idx % 2 ? 'rgba(160,175,200,.55)' : 'rgba(120,170,140,.7)'; c.beginPath(); p.forEach(function (v, j) { if (j) c.lineTo(X(j, p.length), Y(v)); else c.moveTo(X(0, p.length), Y(v)); }); c.stroke(); });
      var sig100 = s, sigN = s * Math.sqrt(n / 100), ror = Math.exp(-2 * w * (+roll.value * 100) / (s * s));
      info.textContent = 'Dashed line: your true edge (' + w + ' bb per 100 hands). The 12 paths are random plays of the same skill. After ' + n + ' hands the typical swing around the expected ' + Math.round(expEnd) + ' bb is about ±' + Math.round(sigN) + ' bb (one standard deviation), so ' + (w > 0 && sigN > expEnd ? 'a winning player can easily be behind. ' : '') + 'Risk of ever going broke with ' + roll.value + ' buy-ins at this edge: ' + (ror * 100).toFixed(ror < 0.01 ? 2 : 1) + '%.';
    }
    var box = h('div', { class: 'tool' + (embedded ? ' embedded' : '') }, embedded ? null : h('h3', null, 'Variance and bankroll simulator'),
      h('div', { class: 'frow' }, field('Win rate (bb per 100)', wr, 'good low-stakes players: 2-6'), field('Std. deviation (bb per 100)', sd, 'typical: 80-100'), field('Hands', hands), field('Bankroll (buy-ins)', roll)),
      h('button', { class: 'pri', onclick: run }, 'Simulate again'), cv, info);
    ['change'].forEach(function (ev) { [wr, sd, hands, roll].forEach(function (e) { e.addEventListener(ev, run); }); });
    setTimeout(run, 0);
    return box;
  }

  // ---- sample size ----
  function sampleSize() {
    var wr = num(5, { step: 0.5 }), sd = num(90, {}), out = h('div', { class: 'eqout' });
    function run() {
      var w = +wr.value, s = +sd.value;
      U.clear(out);
      if (!(w > 0) || !(s > 0)) { out.appendChild(h('div', { class: 'dim' }, 'Enter a positive win rate and standard deviation.')); return; }
      var rows = [['68% sure (1 standard error)', 1], ['95% sure (2 standard errors)', 2], ['99.7% sure (3 standard errors)', 3]];
      var t = h('table', { class: 't' }, h('tr', null, h('th', null, 'To be this sure your true win rate is above zero'), h('th', null, 'Hands needed')));
      rows.forEach(function (r) { var n = 100 * Math.pow(r[1] * s / w, 2); t.appendChild(h('tr', null, h('td', null, r[0]), h('td', null, Math.round(n).toLocaleString()))); });
      out.appendChild(t);
      out.appendChild(h('div', { class: 'dim' }, 'Formula: hands = 100 × (z × σ / win rate)². Your observed win rate must be about z standard errors away from zero before you can call it skill.'));
    }
    [wr, sd].forEach(function (e) { e.addEventListener('input', run); });
    run();
    return h('div', { class: 'tool embedded' }, h('div', { class: 'frow' }, field('Observed win rate (bb/100)', wr), field('Std. deviation (bb/100)', sd)), out);
  }

  // ---- odds cheat sheet ----
  function oddsSheet() {
    var t1 = h('table', { class: 't' }, h('tr', null, h('th', null, 'Bet into pot'), h('th', null, 'You must win at least'), h('th', null, 'Odds')));
    [['⅓ pot', 1 / 3], ['½ pot', 0.5], ['⅔ pot', 2 / 3], ['¾ pot', 0.75], ['Pot', 1], ['2× pot', 2]].forEach(function (r) {
      var need = r[1] / (1 + 2 * r[1]); t1.appendChild(h('tr', null, h('td', null, r[0]), h('td', null, (need * 100).toFixed(0) + '%'), h('td', null, ((1 + r[1]) / r[1]).toFixed(1) + ' to 1')));
    });
    var t2 = h('table', { class: 't' }, h('tr', null, h('th', null, 'Draw'), h('th', null, 'Outs'), h('th', null, 'Next card'), h('th', null, 'Flop to river')));
    [['Flush draw', 9], ['Open-ended straight draw', 8], ['Gutshot', 4], ['Two overcards', 6], ['Flush draw + gutshot', 12], ['Pair + overcard to improve', 5]].forEach(function (r) {
      var o = r[1]; t2.appendChild(h('tr', null, h('td', null, r[0]), h('td', null, String(o)), h('td', null, (100 * o / 47).toFixed(0) + '%'), h('td', null, (100 * (1 - (47 - o) / 47 * (46 - o) / 46)).toFixed(0) + '%')));
    });
    var t3 = h('table', { class: 't' }, h('tr', null, h('th', null, 'Matchup (before the flop)'), h('th', null, 'Favourite wins')));
    [['Pair vs two lower cards (AA vs KQ)', '≈ 87%'], ['Pair vs two overcards (88 vs AK)', '≈ 55%'], ['Pair vs one overcard (QQ vs AJ)', '≈ 85%'], ['Dominated (AK vs AQ)', '≈ 74%'], ['Higher vs lower pair (KK vs 77)', '≈ 81%'], ['Suited connectors vs overpair (AA vs 76s)', '≈ 80%']].forEach(function (r) { t3.appendChild(h('tr', null, h('td', null, r[0]), h('td', null, r[1]))); });
    return h('div', { class: 'tool' }, h('h3', null, 'Odds cheat sheet'),
      h('p', { class: 'dim' }, 'Pot odds: break-even equity = bet ÷ (pot + bet + bet). Rule of 2 and 4: outs × 2 for one card, outs × 4 for two cards (use × 3 beyond 8 outs). The table values are exact.'), t1, h('div', { class: 'gap' }), t2, h('div', { class: 'gap' }), t3);
  }

  function showTools(host) {
    U.clear(host);
    var parts = [equityCalc(), chartViewer(), varianceSim(false), oddsSheet()];
    host.appendChild(h('div', { class: 'tools' }, parts));
  }

  PL.tools = { show: showTools, chartViewer: chartViewer, varianceSim: varianceSim, sampleSize: sampleSize, equityCalc: equityCalc, oddsSheet: oddsSheet };
})(window);
