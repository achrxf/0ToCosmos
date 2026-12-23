import * as THREE from 'three';
import { sim, bindRange, bindSeg, COL, sup, reduceMotion } from './site.js';
import { stage3d, dotTexture } from './heroes.js';
import { imageTexture, skyDome } from './planets.js';
import { createBlackHole } from './blackhole.js';
import { label, text, arrowTo, globe } from './draw.js';

const BG = '#0e0e10', C = COL.holes;
const hero = createBlackHole(document.getElementById('bhHero'), { distance: 15, pitch: 0.28, yaw: 1.2, auto: 0.035, scale: 0.75 });
if (hero) addEventListener('scroll', () => { hero.tDist = 15 - Math.min(scrollY / innerHeight, 1) * 5; }, { passive: true });

const fmtNum = n => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
function humanTime(s) {
  const y = s / 3.156e7;
  if (s < 1e-6) return s.toExponential(1) + ' s';
  if (s < 60) return s.toPrecision(2) + ' seconds';
  if (s < 3600) return (s / 60).toPrecision(2) + ' minutes';
  if (s < 86400 * 2) return (s / 3600).toPrecision(2) + ' hours';
  if (y < 2) return Math.round(s / 86400) + ' days';
  if (y < 1e6) return fmtNum(y) + ' years';
  if (y < 1e9) return (y / 1e6).toPrecision(3) + ' million years';
  if (y < 1e12) return (y / 1e9).toPrecision(3) + ' billion years';
  const e = Math.floor(Math.log10(y)); return `${(y / 10 ** e).toFixed(1)} × 10${sup(e)} years`;
}

/* ---------- 1. anatomy in 3D ---------- */
{
  const host = document.getElementById('anatGl');
  const s = stage3d(host, { camPos: [0, 4, 22], autoRotate: 0.35, zoom: true, bloom: { strength: 0.6, radius: 0.45, threshold: 0.62 } });
  s.controls.minDistance = 8; s.controls.maxDistance = 45;
  const parts = {};
  s.scene.add(skyDome(400, 0.35));
  const discTex = imageTexture('accretion-disc.jpg'); discTex.wrapS = discTex.wrapT = THREE.ClampToEdgeWrapping;
  // horizon: pure black; its edge shows against the light behind it
  const hz = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
    uniforms: { uHi: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uHi; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-max(dot(vN,vV),0.0), 6.0); gl_FragColor = vec4(vec3(1.0,0.6,0.4)*f*0.35*uHi, 1.0); }',
  }));
  s.scene.add(hz); parts.horizon = hz;
  // photon sphere: a faint glassy shell with a bright ring of trapped light
  const ps = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1.5, 96, 64), new THREE.ShaderMaterial({
    uniforms: { uHi: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float uHi; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(vN,vV)), 3.0); gl_FragColor = vec4(vec3(1.0,0.82,0.55)*f*0.5*uHi, f*0.5*uHi); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  ps.add(shell); s.scene.add(ps); parts.photon = shell;
  // the innermost stable orbit, 3 radii
  const isco = new THREE.Mesh(new THREE.TorusGeometry(3, 0.025, 8, 256), new THREE.MeshBasicMaterial({ color: 0x6fd6ff, transparent: true }));
  isco.rotation.x = Math.PI / 2; s.scene.add(isco); parts.isco = isco;
  // the disc: a Blender-rendered texture, spun faster near the centre, brighter on the side coming towards you
  const discMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uHi: { value: 1 }, uTex: { value: discTex }, uCam: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){ vP = position.xy; vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uT, uHi; uniform sampler2D uTex; uniform vec3 uCam; varying vec2 vP; varying vec3 vW;
      void main(){ float r = length(vP); float a = atan(vP.y, vP.x);
        float spin = uT * 2.2 / pow(r / 3.0, 1.5);
        vec2 q = vec2(cos(a + spin), sin(a + spin)) * r / 10.0;
        vec3 c = texture2D(uTex, q * 0.5 + 0.5).rgb;
        // orbit direction is +angle; light from gas moving towards the camera is boosted
        vec3 vel = normalize(vec3(-sin(a), 0.0, -cos(a)));
        float dop = 1.0 + 0.32 * dot(vel, normalize(uCam - vW));
        c *= pow(dop, 2.0) * 1.05 * uHi;
        gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }`,
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const disc = new THREE.Mesh(new THREE.RingGeometry(2.9, 10, 256, 16), discMat);
  disc.rotation.x = -Math.PI / 2; s.scene.add(disc); parts.disc = disc;
  // the far side of the disc, bent up over the top by gravity: a ring of light that always faces you
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.52, 3.2, 192, 8), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uHi: { value: 1 }, uTex: { value: discTex } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uT, uHi; uniform sampler2D uTex; varying vec2 vP;
      void main(){ float r = length(vP); float a = atan(vP.y, vP.x);
        float rr = 3.0 + (r - 1.52) / 1.68 * 6.0;
        vec2 q = vec2(cos(a * 0.5 + uT * 0.6), sin(a * 0.5 + uT * 0.6)) * rr / 10.0;
        vec3 c = texture2D(uTex, q * 0.5 + 0.5).rgb;
        float top = 0.35 + 0.65 * smoothstep(-0.2, 0.9, sin(a));
        float edge = smoothstep(1.52, 1.62, r) * (1.0 - smoothstep(2.4, 3.2, r));
        c *= top * edge * 1.9 * uHi;
        gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  s.scene.add(halo); parts.halo = halo;
  // a thin bright photon ring right at the shadow's edge
  const pring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.56, 192, 1), new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  s.scene.add(pring);
  // jets: two glowing cones of streaming plasma
  const jetMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uHi: { value: 1 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: `uniform float uT, uHi; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ float along = vUv.y; float around = vUv.x;
        float s = n(vec2(around * 12.0, along * 18.0 - uT * 3.0)) * 0.6 + n(vec2(around * 30.0, along * 50.0 - uT * 6.0)) * 0.4;
        float core = pow(abs(dot(vN, vV)), 1.5);
        float fade = smoothstep(0.0, 0.08, along) * (1.0 - smoothstep(0.55, 1.0, along));
        float I = core * fade * (0.25 + s) * 0.55 * uHi;
        gl_FragColor = vec4(vec3(0.6, 0.8, 1.0) * I, I); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const jets = new THREE.Group();
  for (const sgn of [1, -1]) { const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.12, 15, 48, 32, true), jetMat); cone.position.y = sgn * 8.6; if (sgn < 0) cone.rotation.z = Math.PI; jets.add(cone); }
  jets.material = jetMat; s.scene.add(jets); parts.jets = jets;
  const centre = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  s.scene.add(centre); parts.centre = centre; centre.visible = false;
  const INFO = {
    horizon: ['Event horizon', 'The point of no return. Nothing inside, not even light, can ever get out. Its size is set only by the mass: about 6 km across for every Sun’s worth.', [0, 1.05, 0]],
    photon: ['Photon sphere', 'At one and a half times the horizon’s radius, light can travel in a circle around the hole. This ring of trapped light is what outlines the dark “shadow” in black hole images.', [1.5, 0.3, 0]],
    isco: ['Innermost stable orbit', 'At three times the horizon’s radius (for a black hole that is not spinning). Closer than this, nothing can orbit for long: gas and stars plunge straight in.', [-3, 0, 0]],
    disc: ['Accretion disc', 'Gas swirling inwards, squeezed and rubbed until it reaches millions of degrees. The brightest discs, around giant black holes, are quasars that outshine whole galaxies.', [7, 0, 0]],
    jets: ['Jets', 'Magnetic fields twisted by the spinning hole and disc fling particles out from the poles at nearly the speed of light. Some jets stretch further than the galaxy they come from.', [0, 7, 0]],
    centre: ['The centre', 'Einstein’s equations predict a singularity, a point of infinite density. Physicists expect a future theory of quantum gravity to replace it with something finite. Nobody knows yet.', [0, 0, 0]],
  };
  const labels = document.getElementById('anatLabels'), cap = document.getElementById('anatCap');
  let cur = 'horizon';
  const tag = document.createElement('div'); tag.className = 'anat-tag'; labels.appendChild(tag);
  const v = new THREE.Vector3();
  s.tick = (dt, t) => {
    disc.material.uniforms.uT.value = t; halo.material.uniforms.uT.value = t; jetMat.uniforms.uT.value = t;
    discMat.uniforms.uCam.value.copy(s.camera.position);
    halo.quaternion.copy(s.camera.quaternion); pring.quaternion.copy(s.camera.quaternion);
    const p = INFO[cur][2]; v.set(...p).project(s.camera);
    const r = host.getBoundingClientRect();
    tag.style.transform = `translate3d(${(v.x + 1) / 2 * r.width}px, ${(1 - v.y) / 2 * r.height}px, 0)`;
  };
  bindSeg('#anatPart', k => {
    cur = k; tag.textContent = INFO[k][0];
    cap.innerHTML = `<strong>${INFO[k][0]}.</strong> ${INFO[k][1]}`;
    const dim = (o, on) => { if (o.material.uniforms?.uHi) o.material.uniforms.uHi.value = on ? 1 : 0.25; else { o.material.opacity = on ? 1 : 0.2; o.material.transparent = true; } };
    hz.material.uniforms.uHi.value = k === 'horizon' ? 2.2 : 1;
    dim(shell, k === 'photon'); dim(isco, k === 'isco'); dim(disc, k !== 'jets' && k !== 'photon'); dim(halo, k !== 'jets' && k !== 'photon'); jetMat.uniforms.uHi.value = k === 'jets' ? 1.0 : 0.3;
    pring.material.opacity = k === 'photon' ? 1 : 0.6;
    centre.visible = k === 'centre'; hz.visible = k !== 'centre';
  });
}

/* ---------- 2. sizes ---------- */
{
  const cv = document.getElementById('sizeCv');
  let lm = 1; // log10 of solar masses
  const REF = [ // name, diameter km
    ['a large city', 40], ['Wales', 250], ['the Moon', 3474], ['the Earth', 12742], ['Jupiter', 139820], ['the Sun', 1.39e6],
    ['the Moon’s orbit', 768800], ['Mercury’s orbit', 1.16e8], ['Earth’s orbit', 2.99e8], ['Neptune’s orbit', 9.0e9], ['the whole solar system out to Pluto’s orbit', 1.18e10],
  ];
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const M = 10 ** lm, D = 5.9 * M; // horizon diameter in km
    let ref = REF[0]; REF.forEach(r => { if (r[1] <= D * 1.6) ref = r; });
    const big = Math.max(D, ref[1]), sc = (Math.min(w * 0.42, h * 0.75)) / big;
    const cy = h * 0.5, x1 = w * 0.28, x2 = w * 0.72;
    const rb = Math.max(2, D * sc / 2), rr = Math.max(2, ref[1] * sc / 2);
    ctx.fillStyle = 'rgba(255, 122, 85,0.25)'; ctx.beginPath(); ctx.arc(x1, cy, rb * 1.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x1, cy, rb, 0, 7); ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#6fd6ff'; ctx.lineWidth = ref[0].includes('orbit') ? 2 : 0; ctx.fillStyle = ref[0].includes('orbit') ? 'transparent' : '#3a6fb0';
    const gl = { 'the Moon': 'moon', 'the Earth': 'earth', Jupiter: 'jupiter', 'the Sun': 'sun' }[ref[0]]; ctx.beginPath(); ctx.arc(x2, cy, rr, 0, 7); if (gl) globe(ctx, gl, x2, cy, rr, { shade: gl !== 'sun' }); else if (ref[0].includes('orbit')) ctx.stroke(); else ctx.fill();
    text(ctx, 'black hole horizon', x1, h - 14, { c: '#fff', size: 13, align: 'center', weight: 700 });
    text(ctx, ref[0], x2, h - 14, { c: '#a1a1a6', size: 13, align: 'center' });
    text(ctx, 'drawn to the same scale', 16, 26, { c: '#a1a1a6', size: 12 });
  } });
  const kindOf = M => M < 3 ? 'Lighter than any black hole made by a dying star. Only tiny primordial ones from the Big Bang could be this light, if they exist.' : M < 150 ? 'A stellar black hole: the collapsed core of a giant star.' : M < 1e5 ? 'An intermediate black hole. Rare and hard to find; only a handful of good candidates are known.' : 'A supermassive black hole, the kind that sits in the heart of a galaxy.';
  const out = () => {
    const M = 10 ** lm, rKm = 2.95 * M, D = 2 * rKm;
    document.getElementById('szR').textContent = D < 1000 ? D.toFixed(0) + ' km' : D < 1.5e8 ? fmtNum(D) + ' km' : (D / 1.496e8).toFixed(1) + ' × Earth–Sun distance';
    const rho = M * 1.989e30 / (4 / 3 * Math.PI * (rKm * 1000) ** 3);
    document.getElementById('szD').textContent = rho > 1e6 ? `${(rho / 10 ** Math.floor(Math.log10(rho))).toFixed(1)} × 10${sup(Math.floor(Math.log10(rho)))} kg/m³` : rho > 0.5 ? `${rho.toPrecision(2)} kg/m³ ${rho > 600 && rho < 2000 ? '(about water)' : rho < 600 ? '(less than water)' : ''}` : `${rho.toPrecision(2)} kg/m³ (thinner than air)`;
    document.getElementById('szCap').textContent = kindOf(M);
    s.redraw();
  };
  const sl = bindRange('szM', v => { const M = 10 ** v; return M < 1000 ? M.toPrecision(3).replace(/\.?0+$/, '') + ' Suns' : M < 1e6 ? fmtNum(M) + ' Suns' : M < 1e9 ? (M / 1e6).toPrecision(3) + ' million Suns' : (M / 1e9).toPrecision(3) + ' billion Suns'; }, v => { lm = v; out(); });
  document.querySelectorAll('#sizes [data-m]').forEach(b => b.addEventListener('click', () => { sl.value = b.dataset.m; sl.dispatchEvent(new Event('input')); }));
}

/* ---------- 3. spaghettification ---------- */
{
  const cv = document.getElementById('tideCv'), cap = document.getElementById('tdCap');
  let M = 10, fall = -1;
  const G = 6.674e-11, Ms = 1.989e30, c = 3e8;
  const geo = () => { const GM = G * M * Ms, rs = 2 * GM / c / c, rsp = Math.cbrt(2 * GM * 2 / 1000); return { rs, rsp }; }; // tides of 100 g across a 2 m body
  const say = () => {
    const { rs, rsp } = geo(), km = x => fmtNum(x / 1000) + ' km';
    cap.innerHTML = rsp > rs ? `Deadly tides begin about <strong>${km(rsp)}</strong> from the centre, ${Math.round(rsp / rs)} times further out than the horizon (${km(rs)}). You are torn apart long before you arrive.` : `The horizon is <strong>${km(rs)}</strong> from the centre. Deadly tides only start ${km(rsp)} from the centre, well inside. You cross the horizon in one piece.`;
  };
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const { rs, rsp } = geo(), R = Math.max(rs, rsp) * 3.2, cx = w * 0.12, cy = h * 0.55, sc = (w * 0.84) / R;
    if (fall >= 0) fall = Math.min(1, fall + dt * 0.28);
    const pos = fall < 0 ? R * 0.95 : R * 0.95 * (1 - Math.pow(fall, 2.2));
    // zones
    ctx.fillStyle = 'rgba(255,107,107,0.14)'; ctx.beginPath(); ctx.arc(cx, cy, rsp * sc, -1.2, 1.2); ctx.lineTo(cx, cy); ctx.fill();
    ctx.strokeStyle = '#ff6b6b'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, rsp * sc, -1.2, 1.2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, rs * sc), 0, 7); ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, 'deadly tides', cx + rsp * sc * Math.cos(-0.9), cy + rsp * sc * Math.sin(-0.9) - 8, { c: '#ff6b6b', size: 12, weight: 700 });
    text(ctx, 'horizon', cx + Math.max(3, rs * sc) + 6, cy + Math.max(3, rs * sc) * 0.6 + 16, { c: C, size: 12, weight: 700 });
    // astronaut, stretched by the tide
    const x = cx + pos * sc; let st = pos < rsp ? Math.min(14, Math.pow(rsp / Math.max(pos, rsp * 0.05), 3)) : 1;
    if (pos < rs && rs > rsp) st = 1; // big hole: still fine at the horizon
    const L = 26 * st, W = 10 / Math.sqrt(st);
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, cy - W / 2, L, W); ctx.beginPath(); ctx.arc(x + L, cy, Math.max(3, 7 / Math.sqrt(st)), 0, 7); ctx.fill();
    if (fall >= 1) label(ctx, rsp > rs ? 'Torn apart before reaching the horizon' : 'Crossed the horizon in one piece', w - 16, 30, { align: 'right', bg: rsp > rs ? '#5a1f1f' : C, fg: rsp > rs ? '#fff' : '#000' });
  } });
  bindSeg('#tdM', v => { M = +v; fall = -1; say(); });
  document.getElementById('tdGo').addEventListener('click', () => { fall = 0; });
}

/* ---------- 4. time near a black hole ---------- */
{
  const cv = document.getElementById('timeCv');
  let rr = 2, f = Math.sqrt(0.5), aFar = 0, aNear = 0;
  sim(cv, { draw(ctx, w, h, t, dt) {
    aFar += dt * 1.2; aNear += dt * 1.2 * f;
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const cx = w * 0.3, cy = h * 0.55, R = h * 0.16;
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.stroke();
    const fx = cx + R * Math.min(rr, 4.5); ctx.fillStyle = C; ctx.beginPath(); ctx.arc(fx, cy - R * 1.2, 8, 0, 7); ctx.fill();
    const clock = (x, y, a, name, col) => {
      ctx.strokeStyle = '#444'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 40, 0, 7); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * 32, y - Math.cos(a) * 32); ctx.stroke();
      text(ctx, name, x, y + 64, { c: '#fff', size: 13, align: 'center', weight: 700 });
    };
    clock(fx, cy - R * 1.2 - 70, aNear, 'your friend', C);
    clock(w * 0.84, h * 0.3, aFar, 'you, far away', '#fff');
  } });
  const fmtH = hr => hr < 48 ? hr.toPrecision(3) + ' hours' : hr < 24 * 365 * 2 ? (hr / 24).toPrecision(3) + ' days' : fmtNum(hr / 24 / 365.25) + ' years';
  bindRange('tmR', v => { const x = 1 + 10 ** (-4 + 5 * v); return x < 1.01 ? `${x.toFixed(4)}× horizon` : `${x.toFixed(2)}× horizon`; }, v => {
    rr = 1 + 10 ** (-4 + 5 * v); f = Math.sqrt(1 - 1 / rr);
    document.getElementById('tmX').textContent = '1 hour';
    document.getElementById('tmF').textContent = fmtH(1 / f);
  });
}

/* ---------- 5. falling in ---------- */
{
  const cv = document.getElementById('fallCv');
  let T = -1;
  sim(cv, { draw(ctx, w, h, t, dt) {
    if (T >= 0) T += dt;
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const half = w / 2;
    ctx.fillStyle = '#151515'; ctx.fillRect(half - 1, 0, 2, h);
    // Ben's view: approach slows exponentially; light reddens and fades
    const draw = (x0, dist, colour, alpha) => {
      const cx = x0 + 40, cy = h * 0.55, R = h * 0.2;
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.stroke();
      const x = cx + R + dist * (half - R - 90);
      if (alpha > 0.01) { ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, cy, 9, 0, 7); ctx.fill(); ctx.fillRect(x - 3, cy + 9, 6, 18); ctx.globalAlpha = 1; }
    };
    let benD = 1, benA = 1, benC = '#fff', adaD = 1, adaNote = 'Ready to fall', benNote = 'Watching from far away';
    if (T >= 0) {
      const k = Math.min(T / 2.2, 1);
      benD = T < 2.2 ? 1 - 0.85 * k * k : 0.15 * Math.exp(-(T - 2.2) * 0.9);
      const red = Math.min(1, Math.max(0, (T - 1.6) / 4)); benA = T < 2.2 ? 1 : Math.exp(-(T - 2.2) * 0.45);
      benC = `rgb(255,${Math.round(255 * (1 - red))},${Math.round(255 * (1 - red) * 0.9)})`;
      benNote = T < 2.2 ? 'She speeds up…' : T < 6 ? 'She slows, reddens and dims at the edge' : 'Frozen and faded. He never sees her cross.';
      adaD = Math.max(-1, 1 - (T / 2.6) ** 2 * 1.0);
      adaNote = adaD > 0 ? 'Falling. Nothing feels strange.' : adaD > -0.6 ? 'Crossed the horizon. Still nothing special here.' : 'Deep inside: no way back. Tides growing.';
    }
    draw(0, benD, benC, benA);
    const ax = Math.max(adaD, -0.9);
    draw(half, ax, '#fff', 1);
    text(ctx, 'Ben sees', 16, 26, { c: '#a1a1a6', size: 13, weight: 700 }); text(ctx, benNote, 16, 46, { c: '#fff', size: 13 });
    text(ctx, 'Ada feels', half + 16, 26, { c: '#a1a1a6', size: 13, weight: 700 }); text(ctx, adaNote, half + 16, 46, { c: '#fff', size: 13 });
  } });
  document.getElementById('flGo').addEventListener('click', () => { T = 0; });
}

/* ---------- 6. Hawking radiation ---------- */
{
  const cv = document.getElementById('hawkCv');
  let lm = 30.3, parts = [], acc = 0;
  const T = M => 1.227e23 / M, L = M => 8.38e-17 * M ** 3;
  const massName = M => M < 1e12 ? `${(M / 1e9).toPrecision(2)} billion kg (a large hill)` : M < 1e15 ? 'a mountain' : M < 3e22 ? 'an asteroid' : M < 3e23 ? 'the Moon' : M < 3e26 ? 'the Earth' : M < 3e29 ? 'Jupiter' : M < 1e31 ? 'the Sun' : M < 1e37 ? 'a supermassive black hole' : 'a giant galaxy-core black hole';
  sim(cv, { draw(ctx, w, h, t, dt) {
    const M = 10 ** lm, temp = T(M);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.5, R = 18 + (lm - 9) / 31 * h * 0.28;
    const glow = Math.min(1, Math.max(0, (Math.log10(temp) + 7) / 18));
    acc += dt * (2 + glow * 60);
    while (acc > 1) { acc--; const a = Math.random() * 6.283; parts.push({ a, r: R, v: 40 + glow * 160, l: 1, out: Math.random() < 0.5 }); }
    parts = parts.filter(p => { p.l -= dt * 0.8; p.r += p.out ? p.v * dt : -p.v * dt * 0.3; if (p.r < R * 0.8 || p.l < 0) return false; ctx.globalAlpha = p.l; ctx.fillStyle = p.out ? `hsl(${30 + glow * 180},90%,${60 + glow * 30}%)` : '#555'; ctx.fillRect(cx + Math.cos(p.a) * p.r, cy + Math.sin(p.a) * p.r, 3, 3); return true; });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, `As heavy as ${massName(M)}`, 16, 26, { c: '#a1a1a6', size: 13 });
    if (temp < 2.7) label(ctx, 'Colder than the Big Bang’s afterglow: it is still growing', w - 16, h - 16, { align: 'right' });
    else if (L(M) < 4.35e17) label(ctx, 'Would already have evaporated, if made in the Big Bang', w - 16, h - 16, { align: 'right', bg: C, fg: '#000' });
  } });
  bindRange('hwM', v => `10${sup(Math.round(v))} kg`, v => {
    lm = v; const M = 10 ** v, temp = T(M);
    document.getElementById('hwT').textContent = temp < 1 ? `${(temp * 1e9).toPrecision(2)} billionths of a degree above absolute zero` : temp < 1e4 ? `${temp.toPrecision(3)} K` : `${temp.toExponential(1)} K`;
    document.getElementById('hwL').textContent = humanTime(L(M));
  });
}

/* ---------- 7. the chirp ---------- */
{
  const cv = document.getElementById('chirpCv');
  let m1 = 36, m2 = 29, run = -1, audio = null;
  const DUR = 1.6;
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    if (run >= 0) run += dt;
    const p = run < 0 ? 0 : Math.min(run / DUR, 1);
    const tau = Math.max(1 - p, 0.002); // time to merger, 0..1
    const sep = Math.pow(tau, 0.25), phase = run < 0 ? t * 1.5 : -Math.pow(tau, 0.625) * 60;
    const cx = w / 2, cy = h * 0.36, D = h * 0.26 * sep, tot = m1 + m2;
    const r1 = 6 + m1 * 0.22, r2 = 6 + m2 * 0.22;
    if (p < 1) {
      [[m2 / tot, r1, 0], [m1 / tot, r2, Math.PI]].forEach(([k, r, off]) => { const x = cx + Math.cos(phase + off) * D * k * 2, y = cy + Math.sin(phase + off) * D * k * 2 * 0.45; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.stroke(); });
    } else { const R = (r1 + r2) * 0.8; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = C; ctx.lineWidth = 3; ctx.stroke(); label(ctx, `One black hole of about ${Math.round(tot * 0.95)} Suns`, cx, cy + R + 34, { align: 'center' }); }
    // the waveform so far
    const gy = h * 0.8, gh = h * 0.12; ctx.fillStyle = '#1a1a1c'; ctx.fillRect(16, gy - gh - 10, w - 32, gh * 2 + 20);
    ctx.strokeStyle = C; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= w - 32; x++) { const q = x / (w - 32) * p, ta = Math.max(1 - q, 0.002); const amp = q >= 0.999 ? 0 : Math.min(1, 0.12 / Math.pow(ta, 0.25)); const y = gy - Math.sin(-Math.pow(ta, 0.625) * 120) * amp * gh; x ? ctx.lineTo(16 + x, y) : ctx.moveTo(16 + x, y); }
    ctx.stroke();
    text(ctx, 'the wave, as the detectors record it', 24, gy - gh + 4, { c: '#a1a1a6', size: 12 });
  } });
  bindRange('cm1', v => v + ' Suns', v => m1 = v);
  bindRange('cm2', v => v + ' Suns', v => m2 = v);
  document.getElementById('chGo').addEventListener('click', () => {
    run = 0;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const ac = audio, o = ac.createOscillator(), g = ac.createGain(), now = ac.currentTime;
      const fPeak = 250 * 65 / (m1 + m2); // heavier pairs merge at lower pitch
      o.type = 'sine'; o.connect(g); g.connect(ac.destination);
      const N = 60;
      for (let i = 0; i <= N; i++) { const q = i / N, tau = Math.max(1 - q, 0.004); const f = Math.min(fPeak, fPeak * 0.16 * Math.pow(tau, -0.375)); o.frequency.setValueAtTime(f, now + q * DUR); g.gain.setValueAtTime(Math.min(0.35, 0.05 * Math.pow(f / (fPeak * 0.16), 0.9)), now + q * DUR); }
      g.gain.setValueAtTime(0.35, now + DUR); g.gain.exponentialRampToValueAtTime(0.001, now + DUR + 0.25);
      o.start(now); o.stop(now + DUR + 0.3);
    } catch (e) { /* no sound available: the picture still plays */ }
  });
}
