/* PokerLab - app shell: tabs, Learn tab, Stats tab, settings. */
(function (root) {
  'use strict';
  var PL = root.PL, U = PL.ui, h = U.h, $ = U.$;
  var current = 'learn', lessonIdx = 0, built = {};
  var FIX = { loose: 'Stick to the starting-hand charts (Tools tab).', tight: 'In late position and the big blind, play more of the chart hands.', passive: 'Raise or fold before the flop; avoid limping.',
    badcall: 'Compare your win chance with the price before every call.', badfold: 'Check pot odds before folding to small bets.', value: 'Bet strong hands for value, and bet bigger against calling stations.',
    bluff: 'Bluff only against players who fold, with hands that have outs.', sizing: 'Use about half to two-thirds of the pot for most bets.' };

  function go(tab) {
    current = tab;
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    ['learn', 'play', 'tools', 'stats'].forEach(function (t) { $('#tab-' + t).classList.toggle('hide', t !== tab); });
    moveTabInd();
    if (tab === 'learn') showLearn();
    else if (tab === 'play') PL.play.show($('#tab-play'));
    else if (tab === 'tools') { if (!built.tools) { PL.tools.show($('#tab-tools')); built.tools = true; } }
    else if (tab === 'stats') showStats();
    window.scrollTo(0, 0);
  }

  // sliding underline under the active tab (transform only)
  function moveTabInd() {
    var ind = $('.tabind'), b = $('#tabs button.on');
    if (!ind || !b) return;
    ind.style.transform = 'translateX(' + b.offsetLeft + 'px) scaleX(' + (b.offsetWidth / 100) + ')';
  }

  // ---- Learn ----
  var lastRatio = null, sideScroll = 0;
  var mList = true;   // phone only: show the lesson list (true) or the open lesson (false); CSS ignores it on wider screens
  var phoneMQ = root.matchMedia ? root.matchMedia('(max-width:640px)') : { matches: false };
  function openLesson(i) { lessonIdx = i; mList = false; showLearn(); window.scrollTo(0, 0); }
  function showLearn() {
    var oldSide = $('#tab-learn .lside'); if (oldSide) sideScroll = oldSide.scrollTop;
    var host = U.clear($('#tab-learn')), S = U.store, list = PL.lessons.list;
    var done = list.filter(function (l) { return S.lessons[l.id]; }).length, ratio = done / list.length;
    var fill = h('i', { style: 'transform:scaleX(' + ratio + ')' });
    var side = h('nav', { class: 'lside' }, h('div', { class: 'lprog' }, h('span', null, h('b', null, String(done)), ' of ' + list.length + ' lessons done'), h('div', { class: 'bar' }, fill)));
    if (lastRatio != null && lastRatio !== ratio) PL.fx.anim(fill, [{ transform: 'scaleX(' + lastRatio + ')' }, { transform: 'scaleX(' + ratio + ')' }], { duration: 600, easing: PL.fx.EASE_IO, delay: 100 });
    lastRatio = ratio;
    var lastMod = null;
    list.forEach(function (l, i) {
      if (l.module && l.module !== lastMod) { lastMod = l.module; side.appendChild(h('div', { class: 'lmod' }, l.module)); }
      side.appendChild(h('button', { class: 'litem' + (i === lessonIdx ? ' on' : '') + (S.lessons[l.id] ? ' done' : ''), onclick: function () { openLesson(i); } },
        h('span', { class: 'chk' }, S.lessons[l.id] ? '✓' : ''), h('span', null, l.title)));
    });
    side.appendChild(h('button', { class: 'litem' + (lessonIdx === -1 ? ' on' : ''), onclick: function () { openLesson(-1); } }, h('span', { class: 'chk' }), h('span', null, 'Practice drills')));
    var main = h('div', { class: 'lmain' });
    if (lessonIdx === -1) practice(main);
    else PL.lessons.render(list[lessonIdx], main, function () { var i = lessonIdx; if (U.store.lessons[list[i].id] && i < list.length - 1) lessonIdx = i + 1; showLearn(); window.scrollTo(0, 0); });
    main.insertBefore(h('button', { class: 'lback', onclick: function () { mList = true; showLearn(); } }, '‹ All lessons'), main.firstChild);
    var toc = buildToc(main);
    host.appendChild(h('div', { class: 'learn' + (toc ? ' withtoc' : '') + (mList ? ' mlist' : ' mread') }, side, main, toc));
    side.scrollTop = sideScroll;
    if (mList && phoneMQ.matches) { var on = side.querySelector('.litem.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center' }); }
    if (toc) spyToc();
  }

  // "On this page" rail for wide screens: one link per section heading of the lesson.
  function buildToc(main) {
    var heads = main.querySelectorAll('.lbody > h3');
    if (heads.length < 2) return null;
    var nav = h('nav', { class: 'ltoc', 'aria-label': 'On this page' }, h('div', { class: 'ltoct' }, 'On this page'));
    Array.prototype.forEach.call(heads, function (hd, i) {
      hd.id = 'sec-' + i; hd.setAttribute('tabindex', '-1');
      nav.appendChild(h('a', { href: '#sec-' + i, onclick: function (e) {
        e.preventDefault();
        hd.focus({ preventScroll: true }); // keyboard users continue from the section they jumped to
        hd.scrollIntoView({ behavior: PL.fx.reduced() ? 'auto' : 'smooth', block: 'start' });
      } }, hd.textContent));
    });
    return nav;
  }
  // Scroll-spy: the active section is the last heading above the top ~third of the window.
  // One window listener for the whole app; it reads whatever rail is on screen now.
  var spyQueued = false;
  function spyNow() {
    spyQueued = false;
    var toc = current === 'learn' && $('#tab-learn .ltoc');
    if (!toc) return;
    var heads = document.querySelectorAll('#tab-learn .lbody > h3'), links = toc.querySelectorAll('a'), best = 0, lim = root.innerHeight * 0.35;
    Array.prototype.forEach.call(heads, function (hd, j) { if (hd.getBoundingClientRect().top < lim) best = j; });
    Array.prototype.forEach.call(links, function (a, j) { a.classList.toggle('on', j === best); });
  }
  function spyToc() { spyNow(); }
  root.addEventListener('scroll', function () { if (!spyQueued) { spyQueued = true; root.requestAnimationFrame(spyNow); } }, { passive: true });

  function practice(main) {
    var D = PL.drills, kinds = Object.keys(D.KIND_LABEL), S = U.store, sel = 'mix';
    main.appendChild(h('h2', null, 'Practice drills'));
    main.appendChild(h('p', { class: 'goal' }, 'Short questions that build speed. Speed matters at the table: the arithmetic should feel automatic.'));
    var box = h('div');
    function load() {
      U.clear(box);
      box.appendChild(D.widget(sel === 'mix' ? kinds : [sel], sel === 'mix' ? 'Mixed practice' : D.KIND_LABEL[sel]));
    }
    var chips = h('div', { class: 'chips' });
    function drawChips() {
      U.clear(chips);
      [['mix', 'Mixed']].concat(kinds.map(function (k) { return [k, D.KIND_LABEL[k]]; })).forEach(function (p) {
        var st = S.drills[p[0]];
        chips.appendChild(h('button', { class: 'chip' + (sel === p[0] ? ' on' : ''), onclick: function () { sel = p[0]; drawChips(); load(); } }, p[1] + (st && st.t ? ' ' + Math.round(100 * st.c / st.t) + '%' : '')));
      });
    }
    drawChips(); load();
    main.appendChild(chips); main.appendChild(box);
    var spots = h('div', { class: 'spots' }, h('h3', null, 'Play a spot'));
    Object.keys(D.SPOTS).forEach(function (k) { spots.appendChild(h('div', { class: 'spotwrap' }, D.spot(k))); });
    main.appendChild(spots);
  }

  // ---- Stats ----
  // Results chart, drawn at the screen's pixel density so lines stay sharp.
  function niceStep(span) { var raw = span / 4, p = Math.pow(10, Math.floor(Math.log10(raw || 1))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
  function lineChart(cv, hist) {
    var dpr = root.devicePixelRatio || 1, W = cv.clientWidth || 760, H = cv.clientHeight || 280;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var a = [0], b = [0], i, n = hist.length;
    for (i = 0; i < n; i++) { a.push(a[i] + hist[i][0]); b.push(b[i] + hist[i][1]); }
    var lo = Math.min.apply(null, a.concat(b).concat([0])), hi = Math.max.apply(null, a.concat(b).concat([1]));
    var step = niceStep(hi - lo); lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    var L = 52, R = 16, T = 16, B = 30;
    function X(j) { return L + (W - L - R) * j / Math.max(1, n); } function Y(v) { return T + (H - T - B) * (hi - v) / (hi - lo || 1); }
    c.font = '11px "Segoe UI Variable Text","Segoe UI",sans-serif'; c.textBaseline = 'middle';
    for (var v = lo; v <= hi + 1e-9; v += step) {
      c.strokeStyle = Math.abs(v) < 1e-9 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.06)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(L, Math.round(Y(v)) + 0.5); c.lineTo(W - R, Math.round(Y(v)) + 0.5); c.stroke();
      var dec = step >= 1 ? 0 : Math.min(2, Math.ceil(-Math.log10(step) - 1e-9)), lab = Math.abs(v) < 1e-9 ? '0' : (v > 0 ? '+' : '') + v.toFixed(dec);
      c.fillStyle = '#7d8799'; c.textAlign = 'right'; c.fillText(lab + ' bb', L - 8, Y(v));
    }
    c.textAlign = 'right'; c.fillText(n + ' hands', W - R, H - 12); c.textAlign = 'left'; c.fillText('0', L, H - 12);
    function path(arr) { c.beginPath(); arr.forEach(function (v, j) { if (j) c.lineTo(X(j), Y(v)); else c.moveTo(X(0), Y(v)); }); }
    // soft fill between the actual line and zero
    var g = c.createLinearGradient(0, T, 0, H - B); g.addColorStop(0, 'rgba(217,180,106,.20)'); g.addColorStop(1, 'rgba(217,180,106,0)');
    path(a); c.lineTo(X(n), Y(0)); c.lineTo(X(0), Y(0)); c.closePath(); c.fillStyle = g; c.fill();
    c.lineJoin = 'round'; c.lineCap = 'round';
    path(a); c.strokeStyle = '#d9b46a'; c.lineWidth = 2.2; c.stroke();
    // luck-adjusted line on top, dashed, so it stays visible where the two lines match
    path(b); c.setLineDash([5, 5]); c.strokeStyle = '#8fb3e6'; c.lineWidth = 1.8; c.stroke(); c.setLineDash([]);
    [[a, '#d9b46a'], [b, '#8fb3e6']].forEach(function (s) { c.beginPath(); c.arc(X(n), Y(s[0][n]), 3.5, 0, Math.PI * 2); c.fillStyle = s[1]; c.fill(); });
  }

  function showStats() {
    var host = U.clear($('#tab-stats')), S = U.store, st = S.stats, bb100 = st.hands ? st.net / st.hands * 100 : 0, ev100 = st.hands ? st.ev / st.hands * 100 : 0;
    var wrap = h('div', { class: 'stats' });
    function tile(k, v, s) { return h('div', { class: 'tile' }, h('div', { class: 'tk' }, k), h('div', { class: 'tv' + (v === '–' ? ' na' : '') }, v), s ? h('div', { class: 'ts' }, s) : null); }
    var acc = st.decisions ? 100 * (st.decisions - st.mistakes - st.inaccs) / st.decisions : null;
    wrap.appendChild(h('div', { class: 'tiles' },
      tile('Hands played', String(st.hands), st.sessions + ' session' + (st.sessions === 1 ? '' : 's')),
      tile('Result', (bb100 >= 0 ? '+' : '') + bb100.toFixed(1), 'bb per 100 hands (actual)'),
      tile('Luck-adjusted', (ev100 >= 0 ? '+' : '') + ev100.toFixed(1), 'bb per 100 (all-in luck removed)'),
      tile('Decisions agreeing with coach', acc == null ? '–' : acc.toFixed(0) + '%', st.decisions + ' decisions, ' + st.mistakes + ' mistakes'),
      tile('VPIP / PFR', st.hands >= 20 ? Math.round(100 * st.vpip / st.hands) + ' / ' + Math.round(100 * st.pfr / st.hands) : '–', (st.hands >= 20 ? '' : 'Shows after 20 hands. ') + 'Solid is about 20-27 / 15-20')));
    wrap.appendChild(h('h3', null, 'Results over time'));
    if (st.hist.length < 5) wrap.appendChild(h('p', { class: 'dim' }, 'Play a few hands and your graph will appear here. Gold = what happened. Blue = what you would have won with average luck in all-in situations. The gap between them is luck.'));
    else {
      var cv = h('canvas', { class: 'chart' });
      wrap.appendChild(h('div', { class: 'chartbox' },
        h('div', { class: 'ckey' }, h('span', null, h('i', { class: 'kg' }), 'Actual result'), h('span', null, h('i', { class: 'kb' }), 'Luck-adjusted (all-in luck removed)')), cv));
      wrap.appendChild(h('p', { class: 'dim' }, 'The gap between the lines is luck. With ' + st.hist.length + ' hands, one standard deviation of luck is roughly ±' + Math.round(9 * Math.sqrt(st.hist.length)) + ' bb, so do not read much into results until you have thousands of hands. Judge yourself by the decision quality below.'));
    }
    wrap.appendChild(h('h3', null, 'Your leaks'));
    var keys = Object.keys(st.leaks).sort(function (x, y) { return (st.leakCost[y] || 0) - (st.leakCost[x] || 0); });
    if (!keys.length) wrap.appendChild(h('p', { class: 'dim' }, 'No flagged mistakes yet. Leaks are mistakes the coach has caught, grouped by type, with an estimate of the cost.'));
    else {
      var hasCost = keys.some(function (k) { return (st.leakCost[k] || 0) > 0.05; });
      var t = h('table', { class: 't' }, h('tr', null, h('th', null, 'Leak'), h('th', null, 'Times'), hasCost ? h('th', null, 'Est. cost (bb)') : null, h('th', null, 'What to do')));
      keys.forEach(function (k) {
        t.appendChild(h('tr', null, h('td', null, h('b', null, PL.coach.LEAKS[k] || k)), h('td', null, String(st.leaks[k])), hasCost ? h('td', null, (st.leakCost[k] || 0).toFixed(1)) : null, h('td', null, FIX[k] || '')));
      });
      wrap.appendChild(t);
    }
    wrap.appendChild(h('h3', null, 'Drill accuracy'));
    var dk = Object.keys(S.drills).filter(function (k) { return S.drills[k].t; });
    if (!dk.length) wrap.appendChild(h('p', { class: 'dim' }, 'No drills done yet. Try Learn then Practice drills.'));
    else {
      var dt = h('table', { class: 't' }, h('tr', null, h('th', null, 'Skill'), h('th', null, 'Correct'), h('th', null, 'Accuracy')));
      dk.forEach(function (k) { var d = S.drills[k]; dt.appendChild(h('tr', null, h('td', null, PL.drills.KIND_LABEL[k] || k), h('td', null, d.c + ' / ' + d.t), h('td', null, Math.round(100 * d.c / d.t) + '%'))); });
      wrap.appendChild(dt);
    }
    wrap.appendChild(h('div', { class: 'gap' }));
    var fileIn = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: function () {
      var f = fileIn.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try { var d = JSON.parse(rd.result); if (!d || typeof d !== 'object' || !d.stats) throw new Error('bad'); localStorage.setItem('pokerlab.v1', JSON.stringify(d)); location.reload(); }
        catch (e) { alert('That file is not a PokerLab progress file.'); }
      };
      rd.readAsText(f);
    } });
    wrap.appendChild(h('div', { class: 'row wrap' },
      h('button', { onclick: function () {
        U.save(); var blob = new Blob([localStorage.getItem('pokerlab.v1') || '{}'], { type: 'application/json' });
        var a = h('a', { href: URL.createObjectURL(blob), download: 'pokerlab-progress.json' }); document.body.appendChild(a); a.click(); a.remove();
      } }, 'Export progress'),
      h('button', { onclick: function () { if (confirm('Importing replaces your current progress. Continue?')) fileIn.click(); } }, 'Import progress'),
      h('button', { class: 'danger', onclick: function () { if (confirm('Erase all progress and statistics?')) { U.reset(); built = {}; PL.play.reset && PL.play.reset(); showStats(); } } }, 'Reset all progress'),
      fileIn));
    host.appendChild(wrap);
    if (cv) {
      lineChart(cv, st.hist);
      // draw the chart in from left to right once, when the tab opens
      PL.fx.anim(cv, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 700, delay: 150, easing: PL.fx.EASE_IO });
    }
    var tiles = wrap.querySelectorAll('.tile');
    PL.fx.stagger(tiles, { step: 50, duration: 260 });
    Array.prototype.forEach.call(wrap.querySelectorAll('.tv'), function (v) { PL.fx.countUp(v, 700); });
  }

  // ---- settings ----
  function settings() {
    var S = U.store.settings;
    function sel(key, opts) { var s = h('select', { onchange: function () { S[key] = s.value; U.save(); } }, opts.map(function (o) { return h('option', { value: o[0] }, o[1]); })); s.value = S[key]; return s; }
    function chk(key) { var c = h('input', { type: 'checkbox', onchange: function () { S[key] = c.checked; U.save(); if (key === 'fourColor' && PL.play.refresh) PL.play.refresh(); } }); c.checked = !!S[key]; return c; }
    var tbl = Object.keys(PL.TABLES).map(function (k) { return [k, PL.TABLES[k].label]; });
    var box = h('div', { class: 'settings' }, h('h2', null, 'Settings'),
      h('label', { class: 'fld' }, h('span', null, 'When I make a mistake'), sel('mistake', [['warn', 'Warn me before I commit (recommended)'], ['after', 'Tell me afterwards'], ['off', 'Stay silent (hints only on request)']])),
      h('label', { class: 'fld' }, h('span', null, 'Table (applies to the next new session)'), sel('table', tbl)),
      h('label', { class: 'fld row' }, chk('autoHint'), h('span', null, 'Show a hint automatically on every turn (training wheels)')),
      h('label', { class: 'fld row' }, chk('fast'), h('span', null, 'Fast bots (shorter thinking delay)')),
      h('label', { class: 'fld row' }, chk('fourColor'), h('span', null, 'Four-colour deck (each suit its own colour)')),
      h('p', { class: 'dim' }, 'Your progress is saved on this device automatically. To move it or back it up, use Export progress on the Stats tab.'),
      h('button', { class: 'pri', onclick: function () { close(); } }, 'Done'));
    var close = U.modal(box, function () { if (current === 'play') PL.play.refresh(); });
  }

  function init() {
    // a mouse click should not leave focus on the tab (it would draw a focus ring once a hotkey is pressed)
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (b) { b.addEventListener('click', function (e) { if (e.detail > 0) b.blur(); go(b.getAttribute('data-tab')); }); });
    $('#btnSettings').addEventListener('click', settings);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#modal').classList.contains('hide')) { $('#modal').click(); } });
    var rz = null, wasPhone = phoneMQ.matches;
    window.addEventListener('resize', function () {
      moveTabInd();
      clearTimeout(rz); rz = setTimeout(function () {
        var cv = $('#tab-stats .chart'); if (current === 'stats' && cv) lineChart(cv, U.store.stats.hist);
        if (phoneMQ.matches !== wasPhone) { wasPhone = phoneMQ.matches; if (current === 'play' && PL.play.refresh) PL.play.refresh(); }  // table seats use a different layout on phones
      }, 120);
    });
    // Offline support when served over http(s) (the phone app). The desktop app loads from file:// and skips this.
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      // When an update has installed, reload once so the new version runs now instead of on the next launch.
      // Skipped on the very first install (no previous controller), where nothing is out of date.
      var hadCtrl = !!navigator.serviceWorker.controller, reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () { if (hadCtrl && !reloaded) { reloaded = true; location.reload(); } });
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').then(function (r) { if (r.update) r.update().catch(function () {}); }).catch(function () { /* offline cache unavailable; the app still works online */ });
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      });
    }
    go('learn');
    // first placement of the tab underline should not slide in from the left
    var ind = $('.tabind'); if (ind) { ind.style.transition = 'none'; moveTabInd(); void ind.offsetWidth; ind.style.transition = ''; }
  }
  PL.app = { go: go };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
