/* The Data Pioneer — 3D India map for the home page hero.
   Each state rises by its population (Census 2011). Hover to read it, click to open it in the State Explorer. */
(function () {
  var box = document.getElementById('b3d');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var tip = box.querySelector('.b3d-tip');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function fail() { box.classList.add('no-webgl'); }
  if (!window.THREE) { fail(); return; }
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); }
  catch (e) { fail(); return; }
  if (!renderer.getContext()) { fail(); return; }

  var small = window.innerWidth < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  var stage = new THREE.Group(); scene.add(stage);
  var map = new THREE.Group(); map.rotation.x = -Math.PI / 2; stage.add(map);

  // colours and lights come from the page's CSS, so each page style can theme the map
  var cs = getComputedStyle(box);
  function cv(n, d) { var v = cs.getPropertyValue(n).trim(); return v || d; }
  function cn(n, d) { var v = parseFloat(cs.getPropertyValue(n)); return isNaN(v) ? d : v; }
  scene.add(new THREE.HemisphereLight(new THREE.Color(cv('--map-sky', '#bff3ff')), new THREE.Color(cv('--map-ground', '#050d14')), cn('--map-hemi', 0.55)));
  var key = new THREE.DirectionalLight(0xffffff, cn('--map-key', 1.05)); key.position.set(-7, 16, 6); scene.add(key);
  var warm = new THREE.DirectionalLight(new THREE.Color(cv('--map-warm', '#ff9a3c')), cn('--map-warmi', 0.45)); warm.position.set(10, 5, -8); scene.add(warm);

  var LOW = new THREE.Color(cv('--map-low', '#0A3440')), HIGH = new THREE.Color(cv('--map-high', '#22E3BF')), HOT = new THREE.Color(cv('--map-hot', '#FF7A1A'));
  var SIDE = cn('--map-side', 0.38);
  var meshes = [], hovered = null, start = null, fmt = new Intl.NumberFormat('en-IN');

  function parse(d) {
    var rings = [];
    d.split('M').forEach(function (seg) {
      seg = seg.replace(/z/g, '').trim();
      if (!seg) return;
      var parts = seg.split('l'), a = parts[0].trim().split(/\s+/).map(Number);
      var x = a[0], y = a[1], pts = [[x, y]];
      if (parts[1]) {
        var n = parts[1].trim().split(/\s+/).map(Number);
        for (var i = 0; i + 1 < n.length; i += 2) { x += n[i]; y += n[i + 1]; pts.push([x, y]); }
      }
      if (pts.length > 2) rings.push(pts);
    });
    return rings;
  }

  function build(data) {
    var W = data.w, H = data.h, s = 12 / W, cx = W / 2, cy = H / 2;
    var maxPop = Math.max.apply(null, data.states.map(function (st) { return st.pop; }));
    data.states.forEach(function (st) {
      var t = Math.sqrt(st.pop / maxPop), h = 0.06 + 1.45 * t;
      var col = LOW.clone().lerp(HIGH, Math.min(1, Math.pow(t, 1.35) * 1.08));
      var shapes = parse(st.d).map(function (ring) {
        return new THREE.Shape(ring.map(function (p) { return new THREE.Vector2((p[0] - cx) * s, -(p[1] - cy) * s); }));
      });
      var geo = new THREE.ExtrudeGeometry(shapes, { depth: h, bevelEnabled: false, curveSegments: 1 });
      var cap = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, metalness: 0.15 });
      var side = new THREE.MeshStandardMaterial({ color: col.clone().multiplyScalar(SIDE), roughness: 0.7, metalness: 0.05 });
      var mesh = new THREE.Mesh(geo, [cap, side]);
      mesh.userData = { st: st, base: col.clone(), grow: 0 };
      mesh.scale.z = reduce ? 1 : 0.001;
      var c = 0; shapes[0].getPoints().forEach(function (v) { c += v.x; });
      mesh.userData.delay = reduce ? 0 : 0.25 + 0.9 * ((c / shapes[0].getPoints().length) / 12 + 0.5);
      map.add(mesh); meshes.push(mesh);
    });
    box.classList.add('ready');
    resize();
    if (reduce) render(); else requestAnimationFrame(loop);
  }

  function resize() {
    var w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // fit the whole map: distance from the tighter of the vertical and horizontal fields of view
    var vf = camera.fov * Math.PI / 360, hf = Math.atan(Math.tan(vf) * camera.aspect);
    var dist = (camera.aspect < 1.3 ? 7.1 : 6.7) / Math.sin(Math.min(vf, hf));
    camera.position.set(0, dist * 0.74, dist * 0.67);
    camera.lookAt(0, 0, 0.35);
    camera.updateProjectionMatrix();
    render();
  }

  var mx = 0, my = 0, visible = true;
  function render() { renderer.render(scene, camera); }
  function loop(now) {
    if (!start) start = now;
    var t = (now - start) / 1000;
    meshes.forEach(function (m) {
      var k = Math.min(1, Math.max(0, (t - m.userData.delay) / 1.1));
      var e = 1 - Math.pow(1 - k, 3);
      m.scale.z = Math.max(0.001, e);
      var target = m === hovered ? 0.18 : 0;
      m.position.z += (target - m.position.z) * 0.18;
    });
    stage.rotation.y += ((Math.sin(t * 0.18) * 0.22 + mx * 0.25) - stage.rotation.y) * 0.05;
    stage.rotation.x += ((my * 0.08) - stage.rotation.x) * 0.05;
    render();
    if (visible) requestAnimationFrame(loop);
  }

  var ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(e) {
    var r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    var hit = ray.intersectObjects(meshes, false)[0];
    return hit ? hit.object : null;
  }
  function setHover(m, e) {
    if (hovered && hovered !== m) hovered.material[0].color.copy(hovered.userData.base);
    hovered = m;
    if (m) {
      m.material[0].color.copy(HOT);
      var st = m.userData.st;
      tip.innerHTML = '<b>' + st.name + '</b><span>' + (st.pop / 1e7).toFixed(2) + ' crore people · literacy ' +
        st.lit.toFixed(1) + '%</span><em>Click to explore</em>';
      tip.hidden = false;
      var r = box.getBoundingClientRect(), x = e.clientX - r.left + 18, y = e.clientY - r.top + 18;
      if (x + tip.offsetWidth > r.width - 8) x = e.clientX - r.left - tip.offsetWidth - 14;
      if (y + tip.offsetHeight > r.height - 8) y = e.clientY - r.top - tip.offsetHeight - 14;
      tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      canvas.style.cursor = 'pointer';
    } else { tip.hidden = true; canvas.style.cursor = ''; }
    if (reduce) render();
  }
  canvas.addEventListener('pointermove', function (e) {
    var r = box.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width) * 2 - 1;
    my = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (e.pointerType !== 'touch') setHover(pick(e), e);
  });
  canvas.addEventListener('pointerleave', function () { mx = my = 0; setHover(null); });
  canvas.addEventListener('click', function (e) {
    var m = pick(e);
    if (!m) return;
    if (e.pointerType === 'touch' && hovered !== m) { setHover(m, e); return; }
    window.location.href = '/data/?state=' + m.userData.st.slug;
  });

  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(box);
  else window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var was = visible; visible = es[0].isIntersecting;
      if (visible && !was && !reduce && meshes.length) requestAnimationFrame(loop);
    }).observe(box);
  }
  fetch(box.getAttribute('data-src')).then(function (r) { return r.json(); }).then(build).catch(fail);
})();
