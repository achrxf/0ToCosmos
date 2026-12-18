// A real-time ray-traced black hole. Each pixel's light ray is bent step by step
// around the hole (Schwarzschild geometry, units where the event-horizon radius = 1),
// so the glowing disc behind the hole appears above and below it, as in real images.
import { reduceMotion } from './site.js';

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uCam; uniform mat3 uRot; uniform float uDisk; uniform float uSteps; uniform sampler2D uDiscTex; uniform sampler2D uSkyTex; uniform float uTexOn;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 sky(vec3 d){
  if (uTexOn > 0.5) {
    vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5);
    vec3 c = texture2D(uSkyTex, uv).rgb; return c * c * 1.6;
  }
  vec3 col = vec3(0.0);
  for (int k = 0; k < 2; k++) {
    float sc = k == 0 ? 90.0 : 240.0;
    vec3 q = d * sc; vec3 id = floor(q); float h = hash(id + float(k) * 7.0); vec3 f = fract(q) - 0.5;
    float s = smoothstep(0.12, 0.0, length(f)) * step(k == 0 ? 0.992 : 0.985, h);
    col += s * mix(vec3(1.0, 0.82, 0.9), vec3(0.75, 0.9, 1.0), hash(id + 3.0)) * (k == 0 ? 3.0 : 1.2);
  }
  float band = exp(-pow(d.y * 2.6 - sin(d.x * 2.0 + d.z) * 0.35, 2.0) * 3.0);
  float n = vnoise(d * 6.0) * 0.6 + vnoise(d * 18.0) * 0.4;
  col += vec3(0.22, 0.15, 0.28) * band * (0.25 + 0.9 * n * n);
  return col;
}
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(uRot * vec3(uv, 1.25));
  vec3 p = uCam; vec3 v = rd;
  vec3 c = cross(p, v); float h2 = dot(c, c);
  vec3 col = vec3(0.0); float tr = 1.0;
  for (int i = 0; i < 300; i++) {
    if (float(i) > uSteps) break;
    float r = length(p);
    if (r < 1.0) { tr = 0.0; break; }
    float dt = clamp(0.07 * r, 0.015, 1.2);
    vec3 acc = -1.5 * h2 * p / pow(r, 5.0);
    v += acc * dt; vec3 np = p + v * dt;
    if (uDisk > 0.5 && p.y * np.y < 0.0) {
      vec3 hit = mix(p, np, p.y / (p.y - np.y)); float hr = length(hit.xz);
      if (hr > 2.6 && hr < 10.0) {
        float t = (hr - 2.6) / 7.4; float ang = atan(hit.z, hit.x);
        vec3 vel = normalize(vec3(-hit.z, 0.0, hit.x));
        float dop = clamp(1.0 + 0.6 * dot(vel, -normalize(v)), 0.3, 1.9);
        vec3 hot; float I;
        if (uTexOn > 0.5) {
          float spin = uTime * 1.6 / pow(hr / 3.0, 1.5);
          vec2 q = vec2(cos(ang - spin), sin(ang - spin)) * hr / 10.0;
          hot = texture2D(uDiscTex, q * 0.5 + 0.5).rgb * 1.05;
          hot *= mix(vec3(1.0), vec3(1.0, 0.85, 0.95), smoothstep(0.5, 1.0, t));
          I = pow(dop, 1.6) * smoothstep(0.0, 0.04, t);
        } else {
          float swirl = 0.55 + 0.45 * sin(ang * 4.0 - uTime * 1.2 + hr * 2.3);
          float rings = 0.65 + 0.35 * sin(hr * 7.0 + 0.5 * sin(ang * 2.0));
          hot = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.58, 0.32), smoothstep(0.0, 0.5, t));
          hot = mix(hot, vec3(0.95, 0.42, 0.62), smoothstep(0.45, 1.0, t));
          I = pow(1.0 - t, 1.6) * 2.2 * rings * swirl * dop * dop;
        }
        col += tr * hot * I;
        tr *= 0.25 + 0.5 * t;
      }
    }
    p = np;
    if (r > 60.0) break;
  }
  if (tr > 0.0) col += tr * sky(normalize(v));
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(0.95)), 1.0);
}`;

export function createBlackHole(host, { distance = 20, pitch = 0.16, yaw = 0, auto = 0.05, scale = 0.6, disk = true, steps = 260, interactive = true } = {}) {
  const cv = document.createElement('canvas'); cv.style.width = '100%'; cv.style.height = '100%'; cv.style.display = 'block';
  if (interactive) { cv.style.cursor = 'grab'; cv.style.touchAction = 'pan-y'; }
  host.appendChild(cv);
  const gl = cv.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
  if (!gl) { host.innerHTML = '<p style="padding:24px">Your browser could not start WebGL, so the black hole cannot be drawn here.</p>'; return null; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const uRes = U('uRes'), uTime = U('uTime'), uCam = U('uCam'), uRot = U('uRot'), uDisk = U('uDisk'), uSteps = U('uSteps'), uTexOn = U('uTexOn');
  // textures: the accretion disc rendered in Blender, and the real starry sky
  let loaded = 0;
  const loadTex = (unit, file, name) => {
    const t = gl.createTexture(); const img = new Image();
    img.onload = () => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, name === 'uSkyTex' ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U(name), unit); loaded++;
    };
    img.src = new URL('../img/' + file, import.meta.url).href;
  };
  loadTex(0, 'accretion-disc.jpg', 'uDiscTex'); loadTex(1, 'starfield.jpg', 'uSkyTex');
  const st = { distance, pitch, yaw, disk, quality: scale, steps, t: 0, tYaw: yaw, tPitch: pitch, tDist: distance };

  function resize() {
    const r = host.getBoundingClientRect(); if (!r.width) return;
    const k = Math.min(devicePixelRatio || 1, 2) * st.quality;
    cv.width = Math.max(2, Math.round(r.width * k)); cv.height = Math.max(2, Math.round(r.height * k));
    gl.viewport(0, 0, cv.width, cv.height);
  }
  new ResizeObserver(resize).observe(host); resize();

  if (interactive) {
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: st.tYaw, pitch: st.tPitch }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', e => { if (!drag) return; st.tYaw = drag.yaw - (e.clientX - drag.x) * 0.006; st.tPitch = Math.max(-1.3, Math.min(1.3, drag.pitch + (e.clientY - drag.y) * 0.005)); });
    cv.addEventListener('pointerup', () => { drag = null; cv.style.cursor = 'grab'; });
  }

  let visible = false, raf = 0, last = 0, slowFrames = 0;
  const frame = now => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; st.t += dt;
    if (!reduceMotion) st.tYaw += auto * dt;
    st.yaw += (st.tYaw - st.yaw) * Math.min(1, dt * 6); st.pitch += (st.tPitch - st.pitch) * Math.min(1, dt * 6); st.distance += (st.tDist - st.distance) * Math.min(1, dt * 4);
    // adaptive quality: if frames are slow, render fewer pixels
    if (dt > 0.034) { if (++slowFrames > 20 && st.quality > 0.3) { st.quality *= 0.8; slowFrames = 0; resize(); } } else slowFrames = Math.max(0, slowFrames - 1);
    const cp = Math.cos(st.pitch), sp = Math.sin(st.pitch), cy = Math.cos(st.yaw), sy = Math.sin(st.yaw);
    const cam = [st.distance * cp * sy, st.distance * sp, st.distance * cp * cy];
    const f = cam.map(x => -x / st.distance); // forward
    let rgt = [f[2], 0, -f[0]]; const rl = Math.hypot(...rgt); rgt = rgt.map(x => x / rl);
    const up = [rgt[1] * f[2] - rgt[2] * f[1], rgt[2] * f[0] - rgt[0] * f[2], rgt[0] * f[1] - rgt[1] * f[0]];
    gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uTime, st.t); gl.uniform3f(uCam, ...cam);
    gl.uniformMatrix3fv(uRot, false, [-rgt[0], -rgt[1], -rgt[2], up[0], up[1], up[2], f[0], f[1], f[2]]);
    gl.uniform1f(uDisk, st.disk ? 1 : 0); gl.uniform1f(uSteps, st.steps); gl.uniform1f(uTexOn, loaded === 2 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = visible ? requestAnimationFrame(frame) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }, { rootMargin: '80px' }).observe(host);
  return st;
}
