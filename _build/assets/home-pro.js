/* The Data Pioneer — home page motion: fade sections in as they scroll into view, count numbers up */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function count(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var to = parseFloat(el.dataset.bcount), dec = parseInt(el.dataset.dec || '0', 10);
    if (reduce || isNaN(to)) return;
    var t0 = null, dur = 1400;
    (function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = (to * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  function show(el) {
    el.classList.add('on');
    [].forEach.call(el.querySelectorAll('[data-bcount]'), count);
  }
  var els = [].slice.call(document.querySelectorAll('.p-in'));
  if (!('IntersectionObserver' in window) || reduce) { els.forEach(show); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
  els.forEach(function (el) { io.observe(el); });
})();
