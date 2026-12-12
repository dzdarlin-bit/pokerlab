/* PokerLab - motion helpers (Web Animations API).
   Rules: transform + opacity only, strong ease-out, UI motion under 300ms,
   table motion a little longer, reduced-motion = opacity only. */
(function (root) {
  'use strict';
  var PL = root.PL = root.PL || {};
  var EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  var EASE_IO = 'cubic-bezier(0.77, 0, 0.175, 1)';
  var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(mq && mq.matches); }
  var speed = 1; // 0.6 when the table is in fast mode

  // Run an animation. In reduced-motion mode only the opacity part is kept.
  function anim(el, frames, o) {
    if (!el || !el.animate) return null;
    o = o || {};
    if (reduced()) {
      frames = frames.map(function (f) { return f.opacity != null ? { opacity: f.opacity } : {}; });
      if (!frames.some(function (f) { return f.opacity != null; })) return null;
    }
    var a = el.animate(frames, {
      duration: Math.round((o.duration || 220) * (o.table ? speed : 1)),
      delay: Math.round((o.delay || 0) * (o.table ? speed : 1)),
      easing: o.easing || EASE_OUT,
      fill: o.fill || 'backwards'
    });
    a.id = 'fx';
    return a;
  }

  function fadeUp(el, o) { o = o || {}; return anim(el, [{ opacity: 0, transform: 'translateY(' + (o.y || 8) + 'px)' }, { opacity: 1, transform: 'none' }], o); }
  function stagger(nodes, o) {
    o = o || {};
    Array.prototype.forEach.call(nodes, function (n, i) {
      fadeUp(n, { duration: o.duration || 240, delay: (o.delay || 0) + i * (o.step || 40), y: o.y });
    });
  }
  function pop(el, o) { o = o || {}; return anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(' + (o.to || 1.1) + ')' }, { transform: 'scale(1)' }], { duration: o.duration || 280, delay: o.delay, easing: EASE_OUT, table: o.table, fill: 'none' }); }
  function shake(el) { return anim(el, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(2px)' }, { transform: 'translateX(0)' }], { duration: 320, easing: 'ease-out', fill: 'none' }); }

  // Number count-up for stat tiles. Keeps prefix/suffix text around the number.
  function countUp(el, ms) {
    var txt = el.textContent, m = txt.match(/^([^0-9-]*)(-?[0-9]+(?:\.[0-9]+)?)(.*)$/);
    if (!m || reduced()) return;
    var target = parseFloat(m[2]), dec = (m[2].split('.')[1] || '').length, t0 = null;
    ms = ms || 700;
    function tick(t) {
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = m[1] + (target * e).toFixed(dec) + m[3];
      if (k < 1) root.requestAnimationFrame(tick); else el.textContent = txt;
    }
    root.requestAnimationFrame(tick);
  }

  // Move a temporary element between two points inside a positioned host, then remove it.
  // from/to are {x, y} in pixels relative to the host.
  function fly(host, node, from, to, o) {
    o = o || {};
    if (reduced()) return; // travel is pure movement; the end state is already on screen
    node.style.position = 'absolute'; node.style.left = from.x + 'px'; node.style.top = from.y + 'px';
    node.style.pointerEvents = 'none';
    host.appendChild(node);
    var dx = to.x - from.x, dy = to.y - from.y, rot = o.rotate || 0;
    var a = anim(node, [
      { opacity: o.fromOpacity == null ? 1 : o.fromOpacity, transform: 'translate(-50%,-50%) translate(0,0) rotate(0deg) scale(1)' },
      { opacity: o.toOpacity == null ? 1 : o.toOpacity, transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg) scale(' + (o.scale || 1) + ')' }
    ], { duration: o.duration || 360, delay: o.delay || 0, easing: o.easing || EASE_IO, table: true, fill: 'both' });
    if (!a) { node.remove(); return; }
    a.onfinish = a.oncancel = function () { node.remove(); };
  }

  // Keep running fx animations alive when a view is rebuilt: elements with the same
  // data-k key pick up their animation where the old element left it.
  function snapshot(rootEl) {
    var map = {};
    if (!rootEl || !rootEl.querySelectorAll) return map;
    Array.prototype.forEach.call(rootEl.querySelectorAll('[data-k]'), function (n) {
      if (!n.getAnimations) return;
      var list = n.getAnimations().filter(function (a) { return a.id === 'fx' && a.playState === 'running'; });
      if (list.length) map[n.getAttribute('data-k')] = list.map(function (a) {
        return { frames: a.effect.getKeyframes(), timing: a.effect.getTiming(), t: a.currentTime };
      });
    });
    return map;
  }
  function restore(rootEl, map) {
    Object.keys(map).forEach(function (k) {
      var n = rootEl.querySelector('[data-k="' + k + '"]');
      if (!n) return;
      map[k].forEach(function (s) {
        var a = n.animate(s.frames.map(function (f) { var c = {}; for (var p in f) if (p !== 'offset' && p !== 'computedOffset' && p !== 'composite') c[p] = f[p]; if (f.offset != null) c.offset = f.offset; return c; }),
          { duration: s.timing.duration, delay: s.timing.delay, easing: s.timing.easing, fill: s.timing.fill });
        a.id = 'fx'; a.currentTime = s.t;
      });
    });
  }

  // Small chip burst for rare moments (lesson complete).
  function burst(fromEl) {
    if (!fromEl || reduced()) return;
    var r = fromEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var colors = ['#d9b46a', '#e8d3a0', '#6fbf8f', '#7fa3d6', '#d9776f'];
    for (var i = 0; i < 18; i++) {
      var d = document.createElement('i');
      d.className = 'spark';
      d.style.left = cx + 'px'; d.style.top = cy + 'px'; d.style.background = colors[i % colors.length];
      document.body.appendChild(d);
      var ang = (i / 18) * Math.PI * 2 + Math.random() * 0.3, dist = 60 + Math.random() * 70;
      var a = d.animate([
        { opacity: 1, transform: 'translate(-50%,-50%) translate(0,0) scale(1)' },
        { opacity: 0, transform: 'translate(-50%,-50%) translate(' + Math.cos(ang) * dist + 'px,' + (Math.sin(ang) * dist + 30) + 'px) scale(0.6)' }
      ], { duration: 700 + Math.random() * 250, easing: EASE_OUT, fill: 'both' });
      a.onfinish = (function (n) { return function () { n.remove(); }; })(d);
    }
  }

  PL.fx = {
    EASE_OUT: EASE_OUT, EASE_IO: EASE_IO, reduced: reduced,
    setSpeed: function (s) { speed = s; },
    anim: anim, fadeUp: fadeUp, stagger: stagger, pop: pop, shake: shake, countUp: countUp,
    fly: fly, snapshot: snapshot, restore: restore, burst: burst
  };
})(window);
