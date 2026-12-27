(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Header turns solid after scrolling ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal sections as they scroll into view ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Flowing wave ribbons in the hero ---------- */
  var canvas = document.getElementById('waves');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var hero = canvas.parentElement;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = 0, h = 0, running = false, visible = true, t0 = performance.now();

  var LINES = 16;
  var particles = [];
  for (var i = 0; i < 38; i++) {
    particles.push({
      line: Math.floor(Math.random() * LINES),
      p: Math.random(),
      speed: 0.015 + Math.random() * 0.03,
      size: 0.8 + Math.random() * 1.6
    });
  }

  function resize() {
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(performance.now());
  }

  // y position of ribbon "j" at horizontal fraction u (0..1) and time t (seconds)
  function waveY(j, u, t) {
    var base = h * 0.64;
    var amp = Math.min(h * 0.14, 130, w * 0.13) * (1 + j * 0.03);
    var drift = Math.sin(t * 0.3 + j * 0.09) * 0.35;
    var shape = Math.cos((u - 0.5) * Math.PI * 2 + drift);
    var ripple = Math.sin(u * 9 + t * 0.9 + j * 0.2) * 0.05 + Math.sin(u * 5 - t * 0.6) * 0.06;
    return base + amp * (shape * 0.8 + ripple) + (j - LINES / 2) * 2.4;
  }

  function draw(now) {
    var t = (now - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    var steps = Math.max(40, Math.round(w / 14));
    for (var j = 0; j < LINES; j++) {
      var grad = ctx.createLinearGradient(0, 0, w, 0);
      var a = 0.12 + (j % 4) * 0.07;
      grad.addColorStop(0, 'rgba(160,190,255,0)');
      grad.addColorStop(0.2, 'rgba(190,210,255,' + a + ')');
      grad.addColorStop(0.5, 'rgba(235,242,255,' + (a + 0.18) + ')');
      grad.addColorStop(0.8, 'rgba(190,210,255,' + a + ')');
      grad.addColorStop(1, 'rgba(160,190,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = j % 5 === 0 ? 1.6 : 0.9;
      ctx.shadowColor = 'rgba(170,200,255,0.6)';
      ctx.shadowBlur = j % 5 === 0 ? 10 : 4;
      ctx.beginPath();
      for (var s = 0; s <= steps; s++) {
        var u = s / steps;
        var x = u * w;
        var y = waveY(j, u, t);
        if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // drifting light particles that ride the ribbons
    ctx.shadowBlur = 8;
    for (var k = 0; k < particles.length; k++) {
      var pt = particles[k];
      if (!reduceMotion) pt.p = (pt.p + pt.speed * 0.016) % 1;
      var px = pt.p * w;
      var py = waveY(pt.line, pt.p, t);
      ctx.fillStyle = 'rgba(235,243,255,0.9)';
      ctx.beginPath();
      ctx.arc(px, py, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
  }

  function loop(now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(loop);
  }

  function start() {
    if (running || reduceMotion || !visible || document.hidden) return;
    running = true;
    requestAnimationFrame(loop);
  }
  function stop() { running = false; }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: 0 }).observe(hero);
  }

  resize();
  start();
})();
