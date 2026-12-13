/* The Data Pioneer — 3D "data landscape" for the home page hero.
   A field of bars rises and falls in slow waves; one moving peak is highlighted in copper.
   Pauses when off screen or when the tab is hidden; draws one still frame if the visitor prefers reduced motion. */
(function () {
  var canvas = document.getElementById('hero3d');
  if (!canvas || typeof THREE === 'undefined') return;
  var hero = canvas.closest('.hero3d');
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { hero && hero.classList.add('no-webgl'); return; }
  if (!renderer || !renderer.getContext()) { hero && hero.classList.add('no-webgl'); return; }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = window.innerWidth < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x13263A, 16, 40);
  var camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  var key = new THREE.DirectionalLight(0xffffff, 0.95); key.position.set(9, 16, 7); scene.add(key);
  var rim = new THREE.DirectionalLight(0x8fc2b5, 0.45); rim.position.set(-10, 6, -8); scene.add(rim);

  // Bar field
  var NX = small ? 22 : 34, NZ = small ? 14 : 22, GAP = 0.62;
  var geo = new THREE.BoxGeometry(0.42, 1, 0.42); geo.translate(0, 0.5, 0);
  var mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.08 });
  var count = NX * NZ;
  var bars = new THREE.InstancedMesh(geo, mat, count);
  bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(bars);
  var cells = [];
  for (var i = 0; i < NX; i++) for (var j = 0; j < NZ; j++) cells.push([(i - (NX - 1) / 2) * GAP, (j - (NZ - 1) / 2) * GAP]);

  // Floor grid
  var grid = new THREE.GridHelper(NX * GAP + 4, NX + 6, 0x3d6170, 0x24414f);
  grid.material.transparent = true; grid.material.opacity = 0.35; grid.position.y = -0.01; scene.add(grid);

  // Floating "data dust"
  var PN = small ? 120 : 260, pg = new THREE.BufferGeometry(), pos = new Float32Array(PN * 3);
  var seed = 7; function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; }
  for (var k = 0; k < PN; k++) { pos[k * 3] = (rnd() - 0.5) * NX * GAP; pos[k * 3 + 1] = 1 + rnd() * 6; pos[k * 3 + 2] = (rnd() - 0.5) * NZ * GAP; }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xc28b54, size: 0.06, transparent: true, opacity: 0.7 }));
  scene.add(dust);

  var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  var cLow = new THREE.Color(0x1f5f5a), cMid = new THREE.Color(0x2f8f80), cHigh = new THREE.Color(0x8fc2b5), cPeak = new THREE.Color(0xc28b54), col = new THREE.Color();

  function heights(t) {
    var px = Math.sin(t * 0.18) * NX * GAP * 0.32, pz = Math.cos(t * 0.13) * NZ * GAP * 0.28;
    for (var n = 0; n < count; n++) {
      var x = cells[n][0], z = cells[n][1];
      var w = (0.5 + 0.5 * Math.sin(x * 0.42 + t * 0.7)) * (0.5 + 0.5 * Math.cos(z * 0.5 - t * 0.55));
      var d = (x - px) * (x - px) + (z - pz) * (z - pz);
      var peak = 2.6 * Math.exp(-d / 5.5);
      var h = 0.18 + 1.9 * w + peak;
      v.set(x, 0, z); s.set(1, h, 1); m4.compose(v, q, s); bars.setMatrixAt(n, m4);
      if (peak > 1.6) col.copy(cPeak);
      else if (h > 1.6) col.copy(cMid).lerp(cHigh, Math.min(1, (h - 1.6) / 1.2));
      else col.copy(cLow).lerp(cMid, h / 1.6);
      bars.setColorAt(n, col);
    }
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  }

  // Camera orbit + pointer parallax
  var angle = 0.6, mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', function (e) { tx = (e.clientX / window.innerWidth - 0.5); ty = (e.clientY / window.innerHeight - 0.5); }, { passive: true });
  function place() {
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    var r = small ? 21 : 19;
    camera.position.set(Math.cos(angle + mx * 0.5) * r, 10.5 + my * 3, Math.sin(angle + mx * 0.5) * r);
    camera.lookAt(small ? 0 : -1.5, 0.8, 0);
  }

  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  var ro = new ResizeObserver(function () { resize(); if (reduce) frame(0); }); ro.observe(canvas);
  resize();

  var visible = true, running = false, t0 = performance.now();
  function frame(now) {
    var t = (now - t0) / 1000;
    heights(t + 4);
    if (!reduce) { angle += 0.0009; dust.rotation.y += 0.0006; }
    place();
    renderer.render(scene, camera);
  }
  function loop(now) { if (!visible || document.hidden) { running = false; return; } frame(now); requestAnimationFrame(loop); }
  function start() { if (reduce) { frame(performance.now()); return; } if (!running) { running = true; requestAnimationFrame(loop); } }
  var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); }, { threshold: 0.01 });
  io.observe(canvas);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  hero && hero.classList.add('webgl-on');
  start();
})();
