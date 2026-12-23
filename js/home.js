import { drawMoon, moonMap } from './moon-art.js';
import { moon } from './ephem.js';
import { homeCity } from './cities.js';
import { stamps } from './passport.js';
import { STAMPS } from './passport-data.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sim, reduceMotion, COL, rng } from './site.js';
import { planetTexture, planetMaterial, ringMesh, glowTexture, starfield, pointMaterial, imageTexture, skyDome, atmosphere, cloudShell } from './planets.js';
import { bloom } from './gl.js';
import { STORIES, storyArt } from './stories-data.js';

/* ================= HERO: a galaxy you can turn and fly into ================= */
(function galaxy() {
  const host = document.getElementById('galaxy'); if (!host) return;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 2000);
  camera.position.set(0, 13, 30);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.06; controls.enableZoom = false; controls.enablePan = false;
  controls.autoRotate = !reduceMotion; controls.autoRotateSpeed = 0.35; controls.rotateSpeed = 0.6;

  // the disc: a galaxy rendered in Blender, laid flat; stars and glowing clouds on top give it depth
  const galaxyGroup = new THREE.Group(); galaxyGroup.rotation.x = 0.15; scene.add(galaxyGroup);
  const RW = 18, PITCH = 0.45;
  const discTex = imageTexture('galaxy-spiral.jpg');
  const discMat = new THREE.MeshBasicMaterial({ map: discTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, RW * 2), discMat); disc.rotation.x = -Math.PI / 2; galaxyGroup.add(disc);
  // a second, softer copy just above and below makes the disc look thick from the side
  for (const dy of [-0.18, 0.18]) { const d2 = new THREE.Mesh(disc.geometry, new THREE.MeshBasicMaterial({ map: discTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.28, side: THREE.DoubleSide })); d2.rotation.x = -Math.PI / 2; d2.position.y = dy; d2.scale.setScalar(0.985); galaxyGroup.add(d2); }
  const N = innerWidth < 700 ? 14000 : 30000;
  const r = rng(42); const gauss = () => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const cCore = new THREE.Color('#ffe9c4'), cArm = new THREE.Color('#bcd3ff'), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x, y, z, c;
    if (i < N * 0.15) { // bulge
      const rad = Math.abs(gauss()) * 1.3; const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
      x = rad * Math.sin(ph) * Math.cos(th); y = rad * Math.cos(ph) * 0.6; z = rad * Math.sin(ph) * Math.sin(th);
      c = tmp.copy(cCore); size[i] = 0.5 + r() * 1.1;
    } else { // stars along the two arms of the rendered disc
      const rn = 0.08 + Math.pow(r(), 0.8) * 0.62, rad = rn * RW;
      const th = Math.log(rn) / PITCH + (i % 2) * Math.PI + gauss() * 0.16;
      x = Math.cos(th) * rad + gauss() * 0.3; z = -Math.sin(th) * rad + gauss() * 0.3;
      y = gauss() * (0.1 + 0.25 * Math.exp(-rad / 4));
      c = tmp.copy(cCore).lerp(cArm, Math.min(1, rn * 2.2));
      size[i] = 0.35 + Math.pow(r(), 5) * 2.6;
    }
    const b = 0.55 + r() * 0.45; pos.set([x, y, z], i * 3); col.set([c.r * b, c.g * b, c.b * b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  galaxyGroup.add(new THREE.Points(g, pointMaterial(0.8)));
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,236,200,0.9)', 'rgba(255,200,120,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
  core.scale.setScalar(4.5); core.material.opacity = 0.6; galaxyGroup.add(core);
  scene.add(skyDome(900, 0.42));
  const fx = bloom(renderer, scene, camera, { strength: 0.55, radius: 0.5, threshold: 0.55 });

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); fx.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();

  // the galaxy leans gently towards the pointer
  let mx = 0, my = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  // scroll to fly in
  const hero = document.querySelector('.hero'), dive = document.getElementById('dive'), words = document.getElementById('heroText');
  let visible = true, last = performance.now(), dist = reduceMotion ? 33 : 78, raf = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(host);
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const rect = hero.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -rect.top / (rect.height - innerHeight)));
    const target = (innerWidth < 760 ? 44 : 31) - p * (innerWidth < 760 ? 25 : 16); dist += (target - dist) * Math.min(1, dt * (dist > 40 ? 1.4 : 6));
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, dist);
    { const w = host.clientWidth, h = host.clientHeight; camera.setViewOffset(w, h, 0, -h * 0.17 * Math.max(0, 1 - p * 2), w, h); } // the galaxy starts below the title and rises to the middle
    words.style.opacity = Math.max(0, 1 - p * 3.4); words.style.transform = `translate3d(0, ${-p * 160}px, 0)`; words.style.visibility = p > 0.32 ? 'hidden' : 'visible';
    host.style.opacity = 1 - Math.max(0, p - 0.82) / 0.18;
    dive.classList.toggle('on', p > 0.42 && p < 0.94);
    if (!reduceMotion) { galaxyGroup.rotation.y += dt * 0.04; galaxyGroup.rotation.x += (0.15 + my * 0.25 - galaxyGroup.rotation.x) * dt * 2; galaxyGroup.rotation.z += (mx * 0.2 - galaxyGroup.rotation.z) * dt * 2; }
    controls.update(); fx.render();
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  raf = requestAnimationFrame(loop);
})();

/* ================= worlds: weigh yourself ================= */
(function worlds() {
  const host = document.getElementById('worldGl'); if (!host) return;
  const W = [
    { k: 'sun', n: 'The Sun', g: 27.9, c: COL.motion, f: 'Holds 99.8% of all the mass in the solar system. The light leaving it now reaches you in about 8 minutes and 20 seconds. (There is no surface to stand on; this is the pull at its visible edge.)' },
    { k: 'mercury', n: 'Mercury', g: 0.378, c: COL.gravity, f: 'One full day, sunrise to sunrise, lasts 176 Earth days, which is longer than its 88-day year. Days reach about 430 °C and nights drop to about −180 °C.' },
    { k: 'venus', n: 'Venus', g: 0.904, c: COL.math, f: 'The hottest planet, about 465 °C at the surface, even though Mercury is closer to the Sun. Its thick carbon-dioxide air traps the heat. It also spins backwards.' },
    { k: 'earth', n: 'Earth', g: 1, c: COL.light, f: 'The only place we know of with life. Right now you are racing around the Sun at about 30 km every second, and you cannot feel a thing.' },
    { k: 'moon', n: 'The Moon', g: 0.165, c: COL.space, f: 'It drifts about 3.8 cm further from Earth every year. We know because astronauts left mirrors there, and we still bounce lasers off them.' },
    { k: 'mars', n: 'Mars', g: 0.377, c: COL.quantum, f: 'Home of Olympus Mons, a volcano about 22 km tall, roughly two and a half times the height of Everest. Sunsets on Mars are blue.' },
    { k: 'jupiter', n: 'Jupiter', g: 2.53, c: COL.light, f: 'More than twice as massive as all the other planets put together. Its Great Red Spot is a storm wider than the whole Earth.' },
    { k: 'saturn', n: 'Saturn', g: 1.065, c: COL.gravity, f: 'On average it is less dense than water. In a bathtub big enough, Saturn would float. Its rings are mostly chunks of ice, some as small as dust.' },
    { k: 'neptune', n: 'Neptune', g: 1.137, c: COL.motion, f: 'It has the fastest winds in the solar system, around 2,000 km/h. It was found in 1846 by maths before anyone saw it.' },
  ];
  const list = document.getElementById('worldList');
  W.forEach((w, i) => {
    const li = document.createElement('li'); const b = document.createElement('button');
    b.innerHTML = `<i style="background-image:url(img/planets/${w.k}.jpg)"></i>${w.n.replace('The ', '')}`; b.setAttribute('aria-pressed', w.k === 'earth'); b.dataset.i = i;
    li.appendChild(b); list.appendChild(li);
  });

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50); camera.position.set(0, 0.35, 8.4);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(-4, 2.5, 4); scene.add(sun);
  const holder = new THREE.Group(); holder.rotation.z = 0.25; scene.add(holder);
  const geo = new THREE.SphereGeometry(1.55, 96, 64);
  let mesh = null, ring = null, cur = 3, spin = 0;

  function show(i) {
    cur = i; const w = W[i];
    if (mesh) { holder.remove(mesh); }
    if (ring) { holder.remove(ring); ring = null; }
    mesh = new THREE.Mesh(geo, planetMaterial(w.k)); holder.add(mesh);
    if (w.k === 'earth') mesh.add(cloudShell(geo.parameters.radius), atmosphere(geo.parameters.radius, 0x6fb0ff, 1));
    if (w.k === 'saturn') { ring = ringMesh(1.95 * 0.98, 1.95 * 1.97); ring.rotation.x = -Math.PI / 2 + 0.42; holder.add(ring); mesh.scale.setScalar(0.82); }
    mesh.scale.setScalar(w.k === 'saturn' ? 0.82 : 1);
    document.getElementById('worldDisc').style.setProperty('--wc', w.c);
    document.getElementById('worldName').textContent = w.n.replace('The', 'the');
    document.getElementById('worldFact').textContent = w.f;
    list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
    weigh();
    host.animate([{ opacity: 0, transform: 'scale(0.94)', filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 600, easing: 'cubic-bezier(0.16,1,0.3,1)' });
  }
  const input = document.getElementById('myMass'), out = document.getElementById('worldWeigh');
  let shown = 70, target = 70, cr = 0; // the number rolls to its new value and can be redirected on the way
  const put = () => { out.textContent = `${shown < 10 ? shown.toFixed(1) : Math.round(shown)} kg`; };
  function count(kg) { target = kg; if (reduceMotion) { shown = kg; return put(); } if (!cr) cr = requestAnimationFrame(function f() { shown += (target - shown) * 0.16; if (Math.abs(target - shown) < 0.04) { shown = target; cr = 0; } else cr = requestAnimationFrame(f); put(); }); }
  function weigh() {
    const m = Math.max(0, +input.value || 0), w = W[cur];
    const kg = m * w.g; const jump = w.g ? 0.5 / w.g : 0;
    count(kg); document.getElementById('worldJump').textContent = `A 50 cm jump at home becomes ${jump >= 1 ? jump.toFixed(1) + ' m' : Math.round(jump * 100) + ' cm'} here.`;
  }
  input.addEventListener('input', weigh);
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  let visible = false, last = 0, raf = 0;
  const loop = now => { const dt = Math.min((now - last) / 1000, 0.05); last = now; spin += dt * (reduceMotion ? 0.05 : 0.25); if (mesh) mesh.rotation.y = spin; renderer.render(scene, camera); raf = visible ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: '200px' }).observe(host);
  show(3);
})();

/* ================= story tiles ================= */
(function tiles() {
  const box = document.getElementById('storyTiles'); if (!box) return;
  const pick = ['eratosthenes', 'galileo', 'newton', 'neptune', 'helium', 'hammer', 'penzias', 'paledot'];
  box.innerHTML = pick.map(id => { const s = STORIES.find(x => x.id === id); return `<a class="tale" href="stories.html#${s.id}"><div class="tale__pic">${storyArt(s)}</div><span>${s.year}</span><b>${s.title}</b></a>`; }).join('');
  document.getElementById('allStories').textContent = `All ${STORIES.length} stories`;
})();

/* ---------- go and play: the live tiles ---------- */
{ const cv = document.getElementById('playMoon');
  if (cv) { const m = moon(new Date()), c = homeCity(); document.getElementById('playMoonText').textContent = `Right now the Moon is ${Math.round(m.lit * 100)}% lit and ${m.waxing ? 'growing' : 'shrinking'}. See which planets are up over ${c[0]}, and when to look.`;
    new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); moonMap(map => drawMoon(cv, cv.clientWidth || 200, m, map, c[1] < 0)); }, { rootMargin: '300px' }).observe(cv); }
  const n = STAMPS.filter(x => stamps()[x[0]]).length; if (n) document.getElementById('playPass').textContent = `Your passport: ${n} of ${STAMPS.length} stamps`;
  const sc = document.getElementById('playScale'); // rings inside rings, each wider than the last, zooming for ever
  if (sc) sim(sc, { draw(x, w, h, t) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); const cx = w / 2, cy = h * 0.52, z = (reduceMotion ? 0.35 : t * 0.14) % 1, C = ['#ffd15c', '#ff9f45', '#ff7a55', '#ff8fbf', '#c08bff', '#9d97ff', '#6fd6ff', '#6fe0d0'], base = Math.floor(reduceMotion ? 0 : t * 0.14);
    for (let k = 6; k >= -5; k--) { const r = Math.pow(10, (k - z) * 0.26) * h * 0.16; if (r > w * 1.4) continue; const c = C[(((k + base) % 8) + 8) % 8], g = x.createRadialGradient(cx, cy, r * 0.55, cx, cy, r); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, c + '55'); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = g; x.fill(); x.lineWidth = 1.5; x.strokeStyle = c; x.stroke(); } } });
  if (sc) sim(sc, { draw(x, w, h, t) { x.clearRect(0, 0, w, h); const cx = w / 2, cy = h, z = (reduceMotion ? 0.35 : t * 0.16) % 1; for (let k = 4; k >= -3; k--) { const r = Math.pow(10, (k - z) * 0.42) * w * 0.17; if (r > w * 3) continue; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = ((k + Math.floor(reduceMotion ? 0 : t * 0.16)) & 1) ? '#4fdc86' : '#000'; x.fill(); } } });
}
