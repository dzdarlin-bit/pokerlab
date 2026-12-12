/* PokerLab - equity (Monte Carlo and exact), made-hand strength, draws. */
(function (root) {
  'use strict';
  var PL = root.PL;
  var evaluate = PL.evaluate;

  var _used = new Uint8Array(52);
  var _h7 = [0, 0, 0, 0, 0, 0, 0];

  function remaining(dead) {
    var u = new Uint8Array(52), out = [], i;
    for (i = 0; i < dead.length; i++) u[dead[i]] = 1;
    for (i = 0; i < 52; i++) if (!u[i]) out.push(i);
    return out;
  }

  // Equity of `hole` against nOpp random hands.
  function equityVsRandom(hole, board, nOpp, trials) {
    var deck = remaining(hole.concat(board)), need = 5 - board.length, take = need + 2 * nOpp;
    var win = 0, tie = 0, b = board.slice(), t, i, j, o;
    while (b.length < 5) b.push(0);
    var hand = [0, 0, 0, 0, 0, 0, 0];
    for (t = 0; t < trials; t++) {
      for (i = 0; i < take; i++) { // partial shuffle
        j = i + Math.floor(PL.random() * (deck.length - i));
        o = deck[i]; deck[i] = deck[j]; deck[j] = o;
      }
      for (i = 0; i < need; i++) b[board.length + i] = deck[i];
      for (i = 0; i < 5; i++) hand[i] = b[i];
      hand[5] = hole[0]; hand[6] = hole[1];
      var hv = evaluate(hand), best = 0, ties = 0;
      for (o = 0; o < nOpp; o++) {
        hand[5] = deck[need + 2 * o]; hand[6] = deck[need + 2 * o + 1];
        var ov = evaluate(hand);
        if (ov > best) best = ov;
        if (ov === hv) ties++;
      }
      if (hv > best) win++; else if (hv === best) tie += 1 / (ties + 1);
    }
    return { eq: (win + tie) / trials, win: win / trials, tie: tie / trials, n: trials };
  }

  // Prepare a weighted range (Float32Array of 1326 weights) for sampling, removing dead cards.
  function prepRange(weights, dead) {
    var u = new Uint8Array(52), i, idx = [], cum = [], total = 0;
    for (i = 0; i < dead.length; i++) u[dead[i]] = 1;
    for (i = 0; i < 1326; i++) {
      var w = weights ? weights[i] : 1;
      if (w > 0 && !u[PL.CA[i]] && !u[PL.CB[i]]) { total += w; idx.push(i); cum.push(total); }
    }
    if (!idx.length && weights) return prepRange(null, dead);
    return { idx: idx, cum: cum, total: total };
  }
  function sampleCombo(pr) {
    var x = PL.random() * pr.total, lo = 0, hi = pr.cum.length - 1;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (pr.cum[mid] > x) hi = mid; else lo = mid + 1; }
    return pr.idx[lo];
  }

  // Equity of `hole` against one weighted range per opponent.
  function equityVsRanges(hole, board, ranges, trials) {
    var dead = hole.concat(board), prs = ranges.map(function (r) { return prepRange(r, dead); });
    var nOpp = prs.length, need = 5 - board.length, win = 0, tie = 0, done = 0, t, i, o, k, c;
    var oa = new Array(nOpp), ob = new Array(nOpp), b = board.slice();
    while (b.length < 5) b.push(0);
    var hand = _h7;
    for (t = 0; t < trials; t++) {
      for (i = 0; i < 52; i++) _used[i] = 0;
      for (i = 0; i < dead.length; i++) _used[dead[i]] = 1;
      var ok = true;
      for (o = 0; o < nOpp && ok; o++) {
        ok = false;
        for (k = 0; k < 16; k++) {
          c = sampleCombo(prs[o]);
          if (!_used[PL.CA[c]] && !_used[PL.CB[c]]) { oa[o] = PL.CA[c]; ob[o] = PL.CB[c]; _used[oa[o]] = 1; _used[ob[o]] = 1; ok = true; break; }
        }
      }
      if (!ok) continue;
      for (i = 0; i < need; i++) {
        do { c = Math.floor(PL.random() * 52); } while (_used[c]);
        _used[c] = 1; b[board.length + i] = c;
      }
      for (i = 0; i < 5; i++) hand[i] = b[i];
      hand[5] = hole[0]; hand[6] = hole[1];
      var hv = evaluate(hand), best = 0, ties = 0;
      for (o = 0; o < nOpp; o++) {
        hand[5] = oa[o]; hand[6] = ob[o];
        var ov = evaluate(hand);
        if (ov > best) best = ov;
        if (ov === hv) ties++;
      }
      if (hv > best) win++; else if (hv === best) tie += 1 / (ties + 1);
      done++;
    }
    if (!done) return { eq: 0.5, win: 0.5, tie: 0, n: 0 };
    return { eq: (win + tie) / done, win: win / done, tie: tie / done, n: done };
  }

  // Call fn(fullBoard) for every runout (exact when <= 2 cards to come, sampled otherwise). Returns count.
  function forEachRunout(board, dead, fn, mcTrials) {
    var deck = remaining(dead.concat(board)), need = 5 - board.length, b = board.slice(), i, j, n = 0;
    if (need === 0) { fn(b); return 1; }
    if (need === 1) { for (i = 0; i < deck.length; i++) { b[4] = deck[i]; fn(b); n++; } return n; }
    if (need === 2) {
      for (i = 0; i < deck.length; i++) for (j = i + 1; j < deck.length; j++) { b[3] = deck[i]; b[4] = deck[j]; fn(b); n++; }
      return n;
    }
    mcTrials = mcTrials || 3000;
    for (n = 0; n < mcTrials; n++) {
      for (i = 0; i < need; i++) {
        j = i + Math.floor(PL.random() * (deck.length - i));
        var t = deck[i]; deck[i] = deck[j]; deck[j] = t; b[board.length + i] = deck[i];
      }
      fn(b);
    }
    return n;
  }

  // Equity of several known hands against each other.
  function equityHands(holes, board, mcTrials) {
    var dead = [], eq = holes.map(function () { return 0; }), hand = [0, 0, 0, 0, 0, 0, 0], vals = new Array(holes.length);
    holes.forEach(function (h) { dead.push(h[0], h[1]); });
    var n = forEachRunout(board, dead, function (b) {
      var best = -1, cnt = 0, p, i;
      for (i = 0; i < 5; i++) hand[i] = b[i];
      for (p = 0; p < holes.length; p++) {
        hand[5] = holes[p][0]; hand[6] = holes[p][1];
        vals[p] = evaluate(hand);
        if (vals[p] > best) { best = vals[p]; cnt = 1; } else if (vals[p] === best) cnt++;
      }
      for (p = 0; p < holes.length; p++) if (vals[p] === best) eq[p] += 1 / cnt;
    }, mcTrials);
    return eq.map(function (x) { return x / n; });
  }

  // ---- made-hand strength: what share of all possible two-card hands does this hand beat right now ----
  var _boardCache = {}, _boardCacheKeys = [];
  function boardTable(board) {
    var key = board.slice().sort(function (a, b) { return a - b; }).join(',');
    var t = _boardCache[key];
    if (t) return t;
    var vals = new Int32Array(1326), u = new Uint8Array(52), list = [], i, hand = board.slice();
    hand.push(0, 0);
    var n = board.length;
    for (i = 0; i < n; i++) u[board[i]] = 1;
    for (i = 0; i < 1326; i++) {
      if (u[PL.CA[i]] || u[PL.CB[i]]) { vals[i] = -1; continue; }
      hand[n] = PL.CA[i]; hand[n + 1] = PL.CB[i];
      vals[i] = evaluate(hand); list.push(vals[i]);
    }
    list.sort(function (a, b) { return a - b; });
    t = { vals: vals, sorted: list };
    _boardCache[key] = t; _boardCacheKeys.push(key);
    if (_boardCacheKeys.length > 60) delete _boardCache[_boardCacheKeys.shift()];
    return t;
  }
  function pctlFromTable(t, v) {
    var s = t.sorted, lo = 0, hi = s.length, mid;
    while (lo < hi) { mid = (lo + hi) >> 1; if (s[mid] < v) lo = mid + 1; else hi = mid; }
    var first = lo; hi = s.length;
    while (lo < hi) { mid = (lo + hi) >> 1; if (s[mid] <= v) lo = mid + 1; else hi = mid; }
    return (first + (lo - first) / 2) / s.length;
  }

  // ---- draws (flop and turn only) ----
  function drawsOf(hole, board) {
    var d = { fd: false, nutFd: false, oesd: false, gut: false, outs: 0 };
    if (board.length < 3 || board.length > 4) return d;
    var sc = [0, 0, 0, 0], hc = [0, 0, 0, 0], mask = 0, bmask = 0, i, r, s;
    for (i = 0; i < board.length; i++) { sc[board[i] & 3]++; bmask |= 1 << (board[i] >> 2); }
    for (i = 0; i < 2; i++) hc[hole[i] & 3]++;
    mask = bmask | (1 << (hole[0] >> 2)) | (1 << (hole[1] >> 2));
    var all = hole.concat(board), cat = evaluate(all) >> 20;
    if (cat >= 5) return d;
    for (s = 0; s < 4; s++) if (hc[s] >= 1 && sc[s] + hc[s] === 4) {
      d.fd = true;
      var top = -1;
      for (i = 0; i < 2; i++) if ((hole[i] & 3) === s && (hole[i] >> 2) > top) top = hole[i] >> 2;
      var higherMissing = 0;
      for (r = 12; r > top; r--) { var onBoard = false; for (i = 0; i < board.length; i++) if (board[i] === r * 4 + s) onBoard = true; if (!onBoard) higherMissing++; }
      d.nutFd = higherMissing === 0;
    }
    if (cat < 4) {
      var n = 0;
      for (r = 0; r < 13; r++) {
        if (mask & (1 << r)) continue;
        if (PL.straightHigh(mask | (1 << r)) >= 0 && PL.straightHigh(bmask | (1 << r)) < 0) n++;
      }
      if (n >= 2) d.oesd = true; else if (n === 1) d.gut = true;
    }
    d.outs = (d.fd ? 9 : 0) + (d.oesd ? 8 : 0) + (d.gut ? 4 : 0) - (d.fd && d.oesd ? 2 : 0) - (d.fd && d.gut ? 1 : 0);
    return d;
  }

  // bucket: S strong, G good, M medium, W weak, A air, D strong draw, d weak draw
  function bucketOf(pctl, dr) {
    if (pctl >= 0.92) return 'S';
    if (pctl >= 0.78) return 'G';
    if (dr.fd || dr.oesd) return 'D';
    if (pctl >= 0.58) return 'M';
    if (dr.gut) return 'd';
    if (pctl >= 0.38) return 'W';
    return 'A';
  }
  function handInfo(hole, board) {
    var t = boardTable(board), v = t.vals[PL.comboIndex(hole[0], hole[1])];
    var p = pctlFromTable(t, v), dr = drawsOf(hole, board);
    return { val: v, cat: v >> 20, pctl: p, draws: dr, bucket: bucketOf(p, dr) };
  }

  // Plain-language name of the hero's hand relative to the board.
  function describeMade(hole, board) {
    var R = PL.RANK_NAME, r0 = hole[0] >> 2, r1 = hole[1] >> 2, hi = Math.max(r0, r1), lo = Math.min(r0, r1);
    if (!board.length) {
      if (r0 === r1) return 'pocket ' + PL.RANK_PLURAL[r0].toLowerCase();
      return R[hi].toLowerCase() + '-' + R[lo].toLowerCase() + ((hole[0] & 3) === (hole[1] & 3) ? ' suited' : ' offsuit');
    }
    var v = evaluate(hole.concat(board)), cat = v >> 20, bcat = evaluate(board) >> 20, name;
    var br = board.map(function (c) { return c >> 2; }).sort(function (a, b) { return b - a; });
    var distinct = br.filter(function (x, i) { return i === 0 || x !== br[i - 1]; });
    if (cat === bcat && cat <= 3 && cat > 0 && r0 !== r1 && br.indexOf(r0) < 0 && br.indexOf(r1) < 0) {
      name = R[hi].toLowerCase() + ' high (the ' + PL.CAT_NAME[cat].toLowerCase() + ' is on the board)';
    } else if (cat === 0) {
      name = (hi > br[0] && lo > br[0]) ? 'two overcards (' + R[hi].toLowerCase() + ' high)' : R[hi].toLowerCase() + ' high';
    } else if (cat === 1) {
      var pr = (v >> 16) & 15;
      if (r0 === r1) name = pr > br[0] ? 'an overpair' : pr < br[br.length - 1] ? 'an underpair' : 'a pocket pair below the top card';
      else {
        var kick = pr === r0 ? r1 : r0;
        if (pr === distinct[0]) name = 'top pair, ' + (kick >= 9 ? 'good' : kick >= 6 ? 'medium' : 'weak') + ' kicker';
        else if (pr === distinct[distinct.length - 1]) name = 'bottom pair';
        else name = 'middle pair';
      }
    } else if (cat === 2) {
      name = (bcat >= 1 && (r0 === r1 || br.indexOf(r0) < 0 || br.indexOf(r1) < 0)) ? 'two pair (one pair is on the board)' : 'two pair';
    } else if (cat === 3) {
      name = r0 === r1 ? 'a set (pocket pair + one on the board)' : 'trips';
    } else {
      name = (cat === bcat && board.length === 5 && evaluate(board) === v) ? 'the board (' + PL.CAT_NAME[cat].toLowerCase() + ')' : 'a ' + PL.CAT_NAME[cat].toLowerCase();
    }
    var dr = drawsOf(hole, board), extra = [];
    if (dr.fd) extra.push(dr.nutFd ? 'nut flush draw' : 'flush draw');
    if (dr.oesd) extra.push('open-ended straight draw');
    if (dr.gut) extra.push('gutshot straight draw');
    return name + (extra.length ? ' + ' + extra.join(' + ') : '');
  }

  // Chance to hit at least one of `outs` cards with `toCome` cards to come and `unseen` unknown cards.
  function hitChance(outs, toCome, unseen) {
    var miss = 1, i;
    for (i = 0; i < toCome; i++) miss *= (unseen - outs - i) / (unseen - i);
    return 1 - miss;
  }

  PL.remaining = remaining;
  PL.equityVsRandom = equityVsRandom; PL.equityVsRanges = equityVsRanges; PL.equityHands = equityHands; PL.forEachRunout = forEachRunout;
  PL.boardTable = boardTable; PL.handInfo = handInfo; PL.drawsOf = drawsOf; PL.bucketOf = bucketOf; PL.pctlFromTable = pctlFromTable;
  PL.describeMade = describeMade; PL.hitChance = hitChance;
})(typeof window !== 'undefined' ? window : globalThis);
