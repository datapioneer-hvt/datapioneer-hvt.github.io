/* The Data Pioneer — Census 2011 state explorer (Data & Maps page) */
(function () {
  var root = document.getElementById('atlas');
  var dataEl = document.getElementById('censusData');
  if (!root || !dataEl) return;

  var data = JSON.parse(dataEl.textContent);
  var I = data.india, order = data.states, S = {};
  order.forEach(function (s) { S[s.slug] = s; });

  var svg = document.getElementById('atlasSvg');
  var group = svg.querySelector('.atlas-states');
  var paths = {};
  group.querySelectorAll('path').forEach(function (p) { paths[p.getAttribute('data-slug')] = p; });
  var inner = document.getElementById('atlasMapInner');
  var panel = document.getElementById('atlasPanel');
  var tip = document.getElementById('atlasTip');
  var legend = document.getElementById('atlasLegend');
  var select = document.getElementById('atlasSelect');
  var pin = document.getElementById('atlasPin');
  var selPath = document.getElementById('atlasSelPath');
  var hoverPath = document.getElementById('atlasHover');
  var live = document.getElementById('atlasLive');
  var section = document.getElementById('state-explorer');
  var callout = document.getElementById('atlasCallout');
  var cbg = callout.querySelector('.cbg'), ctx = callout.querySelector('.ctx');
  var codes = {};
  svg.querySelectorAll('.atlas-codes text').forEach(function (t) { codes[t.getAttribute('data-slug')] = t; });
  var vb = svg.viewBox.baseVal;
  var fills = {}, hovered = null;
  var rails = document.getElementById('atlasRails');
  var railHigh = document.getElementById('railHigh'), railLow = document.getElementById('railLow');
  var svgwrap = svg.parentNode;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 900px)');
  var current = null, metric = 'pop', closeTimer = null, swapTimer = null, lastPop = 0;

  /* ---------- formatting ---------- */
  var nf = new Intl.NumberFormat('en-US');
  function n(x) { return nf.format(Math.round(x)); }
  function crore(x) { return x >= 1e7 ? (x / 1e7).toFixed(2) + ' crore' : (x / 1e5).toFixed(2) + ' lakh'; }
  function million(x) { return x >= 1e6 ? (x / 1e6).toFixed(1) + ' million' : n(x / 1e3) + ' thousand'; }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function p1(x) { return x.toFixed(1) + '%'; }

  /* ---------- map colour themes ---------- */
  var RAMP = ['#E4EBF7', '#B7C9EE', '#7E9DE3', '#3F68D1', '#152F86'];
  var INK = ['#172B3A', '#172B3A', '#172B3A', '#FFFFFF', '#FFFFFF'];
  var M = {
    pop: { title: 'Total population', unit: 'million people', breaks: [1, 10, 30, 70],
      val: function (s) { return s.pop / 1e6; }, tip: function (s) { return crore(s.pop) + ' · ' + million(s.pop); } },
    sc: { title: 'Scheduled Castes', unit: '% of population', breaks: [5, 10, 15, 20],
      val: function (s) { return 100 * s.sc / s.pop; }, tip: function (s) { return 'SC ' + p1(100 * s.sc / s.pop); } },
    st: { title: 'Scheduled Tribes', unit: '% of population', breaks: [1, 10, 30, 60],
      val: function (s) { return 100 * s.st / s.pop; }, tip: function (s) { return 'ST ' + p1(100 * s.st / s.pop); } },
    literacy: { title: 'Literacy rate', unit: '%, age 7 and above', breaks: [70, 75, 80, 85],
      val: function (s) { return s.literacy; }, tip: function (s) { return 'Literacy ' + p1(s.literacy); } },
    sex_ratio: { title: 'Sex ratio', unit: 'females per 1,000 males', breaks: [900, 940, 970, 1000],
      val: function (s) { return s.sex_ratio; }, tip: function (s) { return 'Sex ratio ' + s.sex_ratio; } },
    urban: { title: 'Urban population', unit: '% of population', breaks: [20, 30, 40, 60],
      val: function (s) { return s.urban_pct; }, tip: function (s) { return 'Urban ' + p1(s.urban_pct); } }
  };
  function cls(m, v) { var k = 0; m.breaks.forEach(function (b) { if (v >= b) k++; }); return k; }

  function shade(hex) {
    var n = parseInt(hex.slice(1), 16), f = 0.62;
    var r = Math.round((n >> 16) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function unit() { var w = svg.getBoundingClientRect().width; return w ? vb.width / w : 1; }
  function setUnit() {
    svg.style.setProperty('--u', unit().toFixed(3));
    root.style.setProperty('--plate', Math.round(svgwrap.getBoundingClientRect().width) + 'px');
  }
  function retrigger(el, cls) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }

  function paint() {
    var m = M[metric];
    Object.keys(paths).forEach(function (slug) {
      var s = S[slug];
      if (!s) return;
      var k = cls(m, m.val(s));
      fills[slug] = RAMP[k];
      paths[slug].style.fill = slug === hovered ? shade(RAMP[k]) : RAMP[k];
      if (codes[slug]) codes[slug].style.fill = INK[k];
    });
    var b = m.breaks, labels = ['Under ' + b[0], b[0] + '–' + b[1], b[1] + '–' + b[2], b[2] + '–' + b[3], b[3] + ' and above'];
    if (hovered) hoverPath.style.fill = fills[hovered];
    legend.innerHTML = '<div class="lg-title"><b>' + m.title + '</b> · ' + m.unit + '</div><div class="lg-scale">' +
      RAMP.map(function (c, i) { return '<span><i style="background:' + c + '"></i><em>' + labels[i] + '</em></span>'; }).join('') +
      '<span class="lg-sel"><i></i><em>Selected</em></span></div>';
    renderRails();
  }

  /* ---------- side panels: highest and lowest five, with one key fact ---------- */
  var WORD = { pop: 'population', sc: 'SC share', st: 'ST share', literacy: 'literacy rate', sex_ratio: 'sex ratio', urban: 'urban share' };
  var DEF = {
    pop: 'People counted in Census 2011.',
    sc: 'Scheduled Castes as a share of all people.',
    st: 'Scheduled Tribes as a share of all people.',
    literacy: 'Literates as a share of people aged 7 and above.',
    sex_ratio: 'Females for every 1,000 males.',
    urban: 'Share of people living in towns and cities.'
  };
  function shortVal(s) {
    if (metric === 'pop') return s.pop >= 1e6 ? (s.pop / 1e6).toFixed(1) + ' M' : n(s.pop);
    if ((metric === 'sc' && s.sc === 0) || (metric === 'st' && s.st === 0)) return 'None';
    if (metric === 'sex_ratio') return String(s.sex_ratio);
    return p1(M[metric].val(s));
  }
  function indiaVal() {
    if (metric === 'pop') return crore(I.pop);
    if (metric === 'sc') return p1(100 * I.sc / I.pop);
    if (metric === 'st') return p1(100 * I.st / I.pop);
    if (metric === 'literacy') return p1(I.literacy);
    if (metric === 'sex_ratio') return String(I.sex_ratio);
    return p1(I.urban_pct);
  }
  function insight(sorted) {
    var m = M[metric], N = order.length, v = function (s) { return m.val(s); }, c, names;
    if (metric === 'pop') {
      var top = sorted.slice(0, 5).reduce(function (a, s) { return a + s.pop; }, 0);
      return { big: p1(100 * top / I.pop), text: "of India's people live in the five most populous states." };
    }
    if (metric === 'sc') {
      c = order.filter(function (s) { return v(s) > 100 * I.sc / I.pop; }).length;
      return { big: c + ' of ' + N, text: 'states and UTs have an SC share above the India level of ' + indiaVal() + '.' };
    }
    if (metric === 'st') {
      c = order.filter(function (s) { return v(s) > 50; }).length;
      return { big: c + ' of ' + N, text: 'states and UTs have Scheduled Tribes as more than half of their people.' };
    }
    if (metric === 'literacy') {
      c = order.filter(function (s) { return s.literacy < I.literacy; }).length;
      return { big: c + ' of ' + N, text: "states and UTs are below India's literacy rate of " + indiaVal() + '.' };
    }
    if (metric === 'sex_ratio') {
      names = order.filter(function (s) { return s.sex_ratio > 1000; }).map(function (s) { return s.name; });
      return { big: names.length + ' of ' + N, text: 'states and UTs have more females than males' + (names.length && names.length < 4 ? ': ' + names.join(' and ') + '.' : '.') };
    }
    c = order.filter(function (s) { return s.urban_pct > 50; }).length;
    return { big: c + ' of ' + N, text: 'states and UTs have more than half of their people in towns and cities.' };
  }
  function rows(list, lo, hi) {
    return '<ol class="rail-list">' + list.map(function (s, j) {
      var w = hi > lo ? 6 + 94 * (M[metric].val(s) - lo) / (hi - lo) : 50;
      return '<li style="--j:' + j + '"><button type="button" class="rail-row" data-go="' + s.slug + '">' +
        '<span class="rr-n">' + (j + 1) + '</span><span class="rr-name"><span>' + esc(s.name) + '</span>' +
        '<i style="width:' + w.toFixed(1) + '%;background:' + fills[s.slug] + '"></i></span>' +
        '<span class="rr-v">' + shortVal(s) + '</span></button></li>';
    }).join('') + '</ol>';
  }
  function renderRails() {
    var m = M[metric];
    var sorted = order.slice().sort(function (a, b) { return m.val(b) - m.val(a) || a.name.localeCompare(b.name); });
    var lo = m.val(sorted[sorted.length - 1]), hi = m.val(sorted[0]);
    var low = sorted.slice(-5).reverse(), ins = insight(sorted);
    railHigh.innerHTML = '<div class="rail-k">Highest · <b>' + WORD[metric] + '</b></div><h4>Top 5 states and UTs</h4>' +
      rows(sorted.slice(0, 5), lo, hi) +
      '<div class="rail-card"><span class="rc-k">Key insight</span><b>' + ins.big + '</b><p>' + esc(ins.text) + '</p></div>';
    railLow.innerHTML = '<div class="rail-k">Lowest · <b>' + WORD[metric] + '</b></div><h4>Bottom 5 states and UTs</h4>' +
      rows(low, lo, hi) +
      '<div class="rail-card india"><span class="rc-k">India</span><b>' + indiaVal() + '</b><p>' + DEF[metric] + '</p></div>';
  }

  document.querySelectorAll('.atlas-chips [data-metric]').forEach(function (b) {
    b.addEventListener('click', function () {
      metric = b.getAttribute('data-metric');
      document.querySelectorAll('.atlas-chips [data-metric]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      paint();
    });
  });

  /* ---------- hover and tooltip ---------- */
  var wrap = svg.parentNode;
  function unhover() {
    if (!hovered) return;
    paths[hovered].style.fill = fills[hovered];
    if (codes[hovered]) codes[hovered].classList.remove('up');
    hovered = null;
    hoverPath.setAttribute('d', '');
    hoverPath.classList.remove('on');
  }
  function hoverOn(slug) {
    if (hovered === slug) return;
    unhover();
    if (slug === current) return;
    var p = paths[slug];
    hovered = slug;
    p.style.fill = shade(fills[slug]);
    hoverPath.setAttribute('d', p.getAttribute('d'));
    hoverPath.style.fill = fills[slug];
    retrigger(hoverPath, 'on');
    if (codes[slug]) codes[slug].classList.add('up');
  }
  function hideTip() { tip.hidden = true; unhover(); }
  group.addEventListener('pointermove', function (e) {
    var p = e.target.closest('path'); if (!p) return;
    var slug = p.getAttribute('data-slug'), s = S[slug]; if (!s) return;
    if (e.pointerType === 'touch') return;
    hoverOn(slug);
    tip.innerHTML = '<b>' + esc(s.name) + '</b><span>' + M[metric].tip(s) + '</span>';
    tip.hidden = false;
    var r = wrap.getBoundingClientRect(), x = e.clientX - r.left + 16, y = e.clientY - r.top + 16;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > r.width) x = e.clientX - r.left - w - 12;
    if (y + h > r.height) y = e.clientY - r.top - h - 12;
    tip.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  });
  group.addEventListener('pointerleave', hideTip);
  svg.addEventListener('pointerleave', hideTip);
  group.addEventListener('click', function (e) {
    var p = e.target.closest('path'); if (!p) return;
    var slug = p.getAttribute('data-slug');
    if (slug === current) { close(); return; }
    unhover();
    open(slug, true);
  });

  /* ---------- pin for very small states, name tag for the selected one ---------- */
  var probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  probe.setAttribute('fill', 'none'); svg.appendChild(probe);
  function point(slug) {
    var p = paths[slug];
    return { x: parseFloat(p.getAttribute('data-lx')), y: parseFloat(p.getAttribute('data-ly')) };
  }
  function placePin(slug) {
    var parts = paths[slug].getAttribute('d').split(/(?=M)/), best = 0;
    parts.forEach(function (d) {
      probe.setAttribute('d', d);
      var b = probe.getBBox(); best = Math.max(best, Math.max(b.width, b.height));
    });
    var pt = point(slug);
    if (best < 18) {
      pin.setAttribute('transform', 'translate(' + pt.x + ' ' + (pt.y - 8) + ')');
      pin.classList.add('on');
    } else pin.classList.remove('on');
  }
  function placeCallout(slug) {
    var s = S[slug], pt = point(slug), u = unit();
    var fs = 13 * u, padX = 10 * u, h = 26 * u, tri = 6 * u, gap = 14 + 8 * u;
    ctx.textContent = s.name;
    ctx.style.fontSize = fs + 'px';
    var w = ctx.getComputedTextLength() + 2 * padX;
    var minX = vb.x + 6, maxX = vb.x + vb.width - 6;
    var cx = Math.min(Math.max(pt.x, minX + w / 2), maxX - w / 2);
    var tipY = pt.y - gap, top = tipY - tri - h, below = top < vb.y + 6;
    if (below) { tipY = pt.y + 10 * u; top = tipY + tri; }
    var l = cx - w / 2, r = cx + w / 2, b = top + h, px = Math.min(Math.max(pt.x, l + 8 * u), r - 8 * u);
    var d = below
      ? 'M' + l + ' ' + top + 'H' + (px - tri) + 'L' + px + ' ' + tipY + 'L' + (px + tri) + ' ' + top + 'H' + r + 'V' + b + 'H' + l + 'Z'
      : 'M' + l + ' ' + top + 'H' + r + 'V' + b + 'H' + (px + tri) + 'L' + px + ' ' + tipY + 'L' + (px - tri) + ' ' + b + 'H' + l + 'Z';
    cbg.setAttribute('d', d);
    ctx.setAttribute('x', cx);
    ctx.setAttribute('y', top + h / 2 + fs * 0.36);
    retrigger(callout, 'on');
  }

  /* ---------- the state profile ---------- */
  function row(k, label, v, share) {
    return '<div class="ap-row"><i class="' + k + '"></i><span>' + label + '</span><b>' + n(v) + '</b><em>' + p1(share) + '</em></div>';
  }
  function none(s) {
    var t = '';
    if (s.sc === 0) t += esc(s.name) + ' had no notified Scheduled Castes in 2011. ';
    if (s.st === 0) t += esc(s.name) + ' had no notified Scheduled Tribes in 2011. ';
    return t;
  }
  function tile(label, value, india) {
    return '<div class="ap-tile"><span>' + label + '</span><b>' + value + '</b><small>India ' + india + '</small></div>';
  }
  function profile(s) {
    var sc = 100 * s.sc / s.pop, st = 100 * s.st / s.pop, ot = 100 - sc - st;
    var top = s.top5[0].pop, prev = order[s.rank - 2], next = order[s.rank];
    var dl = s.districts === 1 ? '1 district in 2011' : s.districts + ' districts in 2011';
    return '' +
      '<div class="ap-top ap-anim" style="--i:0"><div><div class="ap-type">' + s.type + ' · Census 2011</div><h3>' + esc(s.name) + '</h3></div>' +
      '<button type="button" class="ap-close" aria-label="Close and go back to the India map"><span aria-hidden="true">✕</span></button></div>' +
      (s.note ? '<p class="ap-note ap-anim" style="--i:1">' + esc(s.note) + '</p>' : '') +
      '<div class="ap-pop ap-anim" style="--i:1"><div class="ap-label">Total population</div>' +
      '<div class="ap-big" data-count="' + s.pop + '">' + n(s.pop) + '</div>' +
      '<div class="ap-sub"><span>' + crore(s.pop) + '</span><span>' + million(s.pop) + '</span><span>' + s.share.toFixed(2) + '% of India</span><span>Rank ' + s.rank + ' of ' + order.length + '</span></div>' +
      '<div class="ap-mf"><span><i class="m"></i>Males ' + n(s.male) + '</span><span><i class="f"></i>Females ' + n(s.female) + '</span></div></div>' +
      '<div class="ap-block ap-anim" style="--i:2"><div class="ap-h"><b>Social groups</b><span>Share of population</span></div>' +
      '<div class="ap-stack" role="img" aria-label="Scheduled Castes ' + p1(sc) + ', Scheduled Tribes ' + p1(st) + ', all others ' + p1(ot) + '">' +
      '<i class="sc" style="width:' + sc + '%"></i><i class="st" style="width:' + st + '%"></i><i class="ot" style="width:' + ot + '%"></i></div>' +
      '<div class="ap-rows">' + row('sc', 'Scheduled Castes (SC)', s.sc, sc) + row('st', 'Scheduled Tribes (ST)', s.st, st) +
      row('ot', 'All others (OBC + General)', s.others, ot) + '</div>' +
      '<p class="ap-fn">' + none(s) + 'Census 2011 does not count OBC and General separately, so they are shown together.</p></div>' +
      '<div class="ap-grid ap-anim" style="--i:3">' +
      tile('Districts (2011)', s.districts, I.districts) +
      tile('Literacy rate', p1(s.literacy), p1(I.literacy)) +
      tile('Sex ratio <i>F per 1,000 M</i>', s.sex_ratio, I.sex_ratio) +
      tile('Child sex ratio <i>age 0–6</i>', s.child_sex_ratio, I.child_sex_ratio) +
      tile('Urban population', p1(s.urban_pct), p1(I.urban_pct)) +
      tile('Density <i>people per sq km</i>', n(s.density), n(I.density)) +
      tile('Households', crore(s.households), crore(I.households)) +
      tile('Work participation <i>workers, % of all</i>', p1(s.wpr), p1(I.wpr)) + '</div>' +
      '<div class="ap-block ap-anim" style="--i:4"><div class="ap-h"><b>' + (s.districts > 5 ? 'Top 5 districts by population' : 'Districts by population') + '</b><span>' + dl + '</span></div>' +
      '<ol class="ap-top5">' + s.top5.map(function (d, j) {
        return '<li><span class="ap-rk">' + (j + 1) + '</span><span class="ap-nm">' + esc(d.name) + '</span>' +
          '<span class="ap-bar"><i style="width:' + (100 * d.pop / top).toFixed(1) + '%;--j:' + j + '"></i></span>' +
          '<b>' + n(d.pop) + '</b><em>' + p1(100 * d.pop / s.pop) + '</em></li>';
      }).join('') + '</ol><p class="ap-fn">The percentage is each district\'s share of the total. District names are as in Census 2011.</p></div>' +
      '<div class="ap-nav ap-anim" style="--i:5">' +
      (prev ? '<button type="button" data-go="' + prev.slug + '"><small>← Rank ' + prev.rank + '</small>' + esc(prev.name) + '</button>' : '<span></span>') +
      (next ? '<button type="button" class="next" data-go="' + next.slug + '"><small>Rank ' + next.rank + ' →</small>' + esc(next.name) + '</button>' : '<span></span>') +
      '</div>';
  }

  function countUp(from, to, delay) {
    var el = panel.querySelector('[data-count]');
    if (!el || reduce) return;
    var t0 = null, dur = 900;
    el.textContent = n(from);
    setTimeout(function () {
      requestAnimationFrame(function step(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = n(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      });
    }, delay);
  }

  function setURL(slug) {
    try {
      var u = new URL(location.href);
      if (slug) u.searchParams.set('state', slug); else u.searchParams.delete('state');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  function scrollTo(el) {
    if (wide.matches) return;
    setTimeout(function () { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }, 60);
  }

  function open(slug, scroll) {
    var s = S[slug]; if (!s) return;
    var first = !current;
    current = slug;
    root.classList.remove('reveal', 'pre');
    clearTimeout(closeTimer); clearTimeout(swapTimer);
    Object.keys(paths).forEach(function (k) { paths[k].classList.toggle('is-sel', k === slug); });
    Object.keys(codes).forEach(function (k) { codes[k].classList.toggle('is-sel', k === slug); });
    selPath.setAttribute('d', paths[slug].getAttribute('d'));
    retrigger(selPath, 'on');
    placePin(slug);
    placeCallout(slug);
    select.value = slug;
    root.classList.add('has-sel');
    live.textContent = 'Showing ' + s.name + '.';
    setURL(slug);
    var from = first ? 0 : lastPop;
    lastPop = s.pop;
    if (first || panel.hidden) {
      panel.setAttribute('data-first', '');
      panel.innerHTML = profile(s);
      panel.hidden = false;
      void panel.offsetWidth;
      root.classList.add('is-open');
      countUp(0, s.pop, 420);
    } else {
      panel.removeAttribute('data-first');
      panel.classList.add('is-swapping');
      swapTimer = setTimeout(function () {
        panel.innerHTML = profile(s);
        panel.classList.remove('is-swapping');
        countUp(from, s.pop, 60);
      }, reduce ? 0 : 170);
    }
    if (scroll) scrollTo(panel);
  }

  function close() {
    if (!current) return;
    current = null;
    clearTimeout(swapTimer);
    Object.keys(paths).forEach(function (k) { paths[k].classList.remove('is-sel'); });
    Object.keys(codes).forEach(function (k) { codes[k].classList.remove('is-sel'); });
    selPath.setAttribute('d', '');
    selPath.classList.remove('on');
    callout.classList.remove('on');
    pin.classList.remove('on');
    select.value = '';
    root.classList.remove('is-open', 'has-sel');
    live.textContent = 'Back to the India map.';
    setURL(null);
    closeTimer = setTimeout(function () { if (!current) { panel.hidden = true; panel.innerHTML = ''; } }, reduce ? 0 : 700);
    scrollTo(section);
  }

  panel.addEventListener('click', function (e) {
    if (e.target.closest('.ap-close')) { close(); return; }
    var go = e.target.closest('[data-go]');
    if (go) open(go.getAttribute('data-go'), true);
  });
  document.querySelectorAll('.atlas-small [data-go]').forEach(function (b) {
    b.addEventListener('click', function () { open(b.getAttribute('data-go'), true); });
  });
  rails.addEventListener('click', function (e) {
    var go = e.target.closest('[data-go]');
    if (go) { unhover(); open(go.getAttribute('data-go'), true); }
  });
  rails.addEventListener('pointerover', function (e) {
    var go = e.target.closest('[data-go]');
    if (go && e.pointerType !== 'touch') hoverOn(go.getAttribute('data-go'));
  });
  rails.addEventListener('pointerout', function (e) {
    var go = e.target.closest('[data-go]');
    if (go && !go.contains(e.relatedTarget)) unhover();
  });
  select.addEventListener('change', function () {
    if (select.value) open(select.value, true); else close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current) close();
  });

  setUnit();
  paint();
  var rT;
  if ('ResizeObserver' in window) new ResizeObserver(function () { setUnit(); }).observe(svgwrap);
  window.addEventListener('load', setUnit);
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { setUnit(); if (current) placeCallout(current); }, 120);
  });

  /* Open a state from a shared link, e.g. /data/?state=odisha */
  var start = new URLSearchParams(location.search).get('state');
  if (!start && !reduce && 'IntersectionObserver' in window) {
    root.classList.add('pre');
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      root.classList.remove('pre');
      root.classList.add('reveal');
      setTimeout(function () { root.classList.remove('reveal'); }, 2600);
    }, { threshold: 0, rootMargin: '0px 0px -18% 0px' });
    io.observe(root);
  }
  if (start && S[start]) {
    root.classList.add('no-motion');
    open(start, false);
    requestAnimationFrame(function () {
      document.querySelector('.atlas-tools').scrollIntoView({ block: 'start' });
      setTimeout(function () { root.classList.remove('no-motion'); }, 50);
    });
  }
})();
