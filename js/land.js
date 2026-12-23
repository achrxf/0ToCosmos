// The view from the shore: hills, a lit city across the water, and the sky lying in the waves.
// Everything is worked out per pixel, so it stays sharp however far you zoom in.
import * as THREE from 'three';

export function buildLand(starGeo, px, phone) {
  const g = new THREE.Group();
  const U = { uT: { value: 0 }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uMoonLit: { value: 0 }, uTrees: { value: 0 }, uSeed: { value: 0 }, uMw: { value: null }, uSky: { value: new THREE.Matrix3() }, uMilky: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec3 vP; uniform float uT, uMoonLit, uTrees, uSeed, uMilky; uniform vec3 uMoon; uniform sampler2D uMw; uniform mat3 uSky;
      const float DEG = 57.29578;
      float h1(float n){ return fract(sin(n * 12.9898 + uSeed) * 43758.5453); }
      float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float ridge(float a, float s){ return n1(a * 0.07 + s) * 0.42 + n1(a * 0.19 + s * 2.0) * 0.28 + n1(a * 0.55 + s * 3.0) * 0.17 + n1(a * 1.7 + s) * 0.08 + n1(a * 6.0 + s) * 0.02; }
      float town(float a){ float d = a - 17.0; float e = a + 74.0, f = a - 128.0; return exp(-d * d / 330.0) + 0.42 * exp(-e * e / 160.0) + 0.5 * exp(-f * f / 420.0); }
      vec3 glow(float a, float y){ float t = town(a); y = max(y, 0.0); return vec3(0.022, 0.035, 0.074) * exp(-y / 9.0) + vec3(0.30, 0.150, 0.062) * t * exp(-y / 3.6) * 0.5 + vec3(0.10, 0.06, 0.05) * t * exp(-y / 10.0) * 0.26; }
      // one row of buildings: colour in rgb, cover in a
      vec4 row(float a, float y, float w, float s, float tall, vec3 wall, float px){
        float c = floor(a / w), f = fract(a / w), k = h1(c + s), t = town((c + 0.5) * w); float on = step(h1(c * 1.7 + s + 3.0), 0.35 + t * 1.2) * smoothstep(0.05, 0.2, t);
        float side = 0.04 + 0.16 * h1(c + s + 9.0), H = on * (0.16 + tall * t * (0.22 + 0.78 * k * k));
        float top = H; if (k > 0.62) top = f > 0.3 + 0.2 * k && f < 0.78 ? H * 1.16 : H; // a set-back roof
        float body = smoothstep(side - px / w, side + px / w, f) * smoothstep(1.0 - side * 0.5 + px / w, 1.0 - side * 0.5 - px / w, f) * smoothstep(top + px, top - px, y);
        float mast = k > 0.8 ? smoothstep(0.02 + px, 0.02 - px * 0.4, abs(f - 0.55) * w) * smoothstep(top * 1.36 + px, top * 1.36 - px, y) * on : 0.0;
        vec2 g = vec2(f * w / 0.115, y / 0.125), id = floor(g), q = fract(g); float lit = step(0.56 + 0.2 * h1(c + 5.0), h2(id + c * 7.13 + s)) * step(0.07, y);
        float fade = clamp(0.055 / px, 0.0, 1.0); float win = mix(0.20, step(0.24, q.x) * step(q.x, 0.76) * step(0.24, q.y) * step(q.y, 0.70), smoothstep(0.35, 0.9, fade)); float tone = h2(id * 1.3 + c);
        vec3 wc = tone < 0.72 ? vec3(1.0, 0.66, 0.32) : tone < 0.93 ? vec3(1.0, 0.88, 0.70) : vec3(0.6, 0.82, 1.0);
        vec3 col = wall * (0.7 + 0.6 * h1(c + 2.0)) + wc * lit * win * (0.35 + 0.75 * h2(id + 4.0)) * smoothstep(top, top - 0.05, y);
        float bl = k > 0.8 ? smoothstep(0.075, 0.0, length(vec2((f - 0.55) * w, y - top * 1.36))) * (0.55 + 0.45 * sin(uT * 2.2 + k * 40.0)) : 0.0; col += vec3(1.0, 0.09, 0.05) * bl * 2.0;
        return vec4(col, max(max(body, mast), min(1.0, bl * 2.0)));
      }
      vec4 over(vec4 a, vec4 b){ return vec4(b.rgb * b.a + a.rgb * (1.0 - b.a), b.a + a.a * (1.0 - b.a)); } // premultiplied below, straight above
      vec4 shore(float a, float y, float px){
        vec4 o = vec4(0.0); if (y > 11.0) return o; vec3 air = glow(a, 1.0);
        float r1 = 1.2 + 7.6 * ridge(a, 3.0) * (0.55 + 0.45 * sin(a * 0.024 + 2.2)), r2 = 0.7 + 4.6 * ridge(a, 17.0) * (0.6 + 0.4 * sin(a * 0.031)); float cut = 1.0 - 0.62 * clamp(town(a), 0.0, 1.0); r1 *= mix(1.0, cut, 0.35); r2 *= cut;
        o = over(o, vec4(air * 0.62 + vec3(0.004, 0.006, 0.012), smoothstep(r1 + px, r1 - px, y)));
        o = over(o, vec4(air * 0.34 + vec3(0.003, 0.004, 0.008), smoothstep(r2 + px, r2 - px, y)));
        { vec2 g = vec2(a / 0.42, y / 0.26), id = floor(g); vec2 q = fract(g) - 0.5 - (vec2(h2(id), h2(id + 9.0)) - 0.5) * 0.6; float on = step(0.80, h2(id + 31.0)) * smoothstep(r2 * 0.75, r2 * 0.2, y); float s = max(0.045, px * 0.9); o.rgb += vec3(1.0, 0.68, 0.36) * on * exp(-dot(q * vec2(0.42, 0.26), q * vec2(0.42, 0.26)) / (s * s)) * 0.5 * min(1.0, 0.05 / px + 0.25); } // villages on the hills
        o = over(o, row(a, y, 0.95, 11.0, 4.4, vec3(0.040, 0.036, 0.044), px));
        o = over(o, row(a + 0.4, y, 0.74, 47.0, 2.9, vec3(0.022, 0.021, 0.028), px));
        o = over(o, row(a + 0.1, y, 0.56, 83.0, 1.35, vec3(0.011, 0.012, 0.017), px));
        // trees along the water: round crowns in the south, pointed firs in the north
        float tw = 0.5, c = floor(a / tw), f = fract(a / tw) - 0.5, k = h1(c + 61.0), th = (0.22 + 0.62 * k) * step(0.25, h1(c + 71.0)); float ro = th * (1.0 - pow(abs(f) * 2.0, 2.4)) * (0.86 + 0.14 * n1(a * 30.0)), fir = th * 1.5 * (1.0 - abs(f) * 2.0) * (0.84 + 0.16 * step(0.5, fract(y * 9.0 / (th + 0.01)))); float tr = max(0.10 + 0.05 * n1(a * 9.0), mix(ro, fir, uTrees));
        o = over(o, vec4(vec3(0.0025, 0.0035, 0.005) + air * 0.03, smoothstep(tr + px, tr - px, y)));
        { float w = 0.62, i = floor(a / w), q = (fract(a / w) - 0.5) * w; float s = max(0.04, px), on = step(0.34, h1(i + 5.0)) * smoothstep(0.02, 0.25, town(a) + 0.10 * h1(i)); o.rgb += vec3(1.0, 0.60, 0.26) * on * exp(-(q * q + (y - 0.13) * (y - 0.13)) / (s * s)) * 0.9 * min(1.0, 0.06 / px + 0.3); } // lamps on the quay
        return o;
      }
      vec3 heavens(vec3 d, float a, float y){ vec3 q = uSky * d; float t = texture2D(uMw, vec2(fract(atan(-q.z, q.x) / 6.2831853), 0.5 + asin(clamp(q.y, -1.0, 1.0)) / 3.14159265)).r; return glow(a, y) + mix(vec3(0.30, 0.36, 0.62), vec3(0.95, 0.82, 0.70), smoothstep(0.35, 0.95, t)) * t * t * 0.16 * uMilky; }
      void main(){
        vec3 d = normalize(vP); float a = atan(d.x, -d.z) * DEG, y = asin(clamp(d.y, -1.0, 1.0)) * DEG, px = clamp(fwidth(y) + 0.0004, 0.0005, 0.4) * 0.8;
        if (y > 0.0) { vec4 s = shore(a, y, px); vec3 hz = glow(a, y); gl_FragColor = vec4(s.rgb + hz * (1.0 - s.a), s.a); return; }
        // water: find the point on the surface, tilt it with waves, look where it reflects
        vec2 p = d.xz / max(-d.y, 0.0012); float dist = length(p), calm = 1.0 / (1.0 + dist * 0.020); vec2 w1 = vec2(uT * 0.32, uT * 0.21);
        vec2 q = p * 3.4, slo = vec2(0.0); float foot = max(length(dFdx(q)), length(dFdy(q))), fq = 0.34, am = 1.0, A = 0.0, sum = 0.0; mat2 R = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < ${phone ? 5 : 7}; i++) { float keep = 1.0 - smoothstep(0.35, 0.9, foot * fq); if (keep > 0.0) { vec2 z = q * fq * vec2(1.0, 1.0) + w1 * (1.0 + float(i) * 0.75) * (mod(float(i), 2.0) < 0.5 ? 1.0 : -1.0); float v = n2(z), e = 0.12; vec2 gr = vec2(n2(z + vec2(e, 0.0)) - v, n2(z + vec2(0.0, e)) - v) / e; slo += gr * am * keep; A += v * am * keep; } sum += am; q = R * q; fq *= 1.93; am *= 0.72; }
        A /= sum; slo /= sum; vec2 away = normalize(p), side = vec2(-away.y, away.x); float sl = dot(slo, away) * 1.55, sx = dot(slo, side) * 1.3;
        float dep = -y, amp = mix(0.55, 2.6, smoothstep(0.0, 14.0, dep)) ; vec3 col = vec3(0.0); float ws = 0.0;
        for (int i = 0; i < ${phone ? 4 : 7}; i++) { float t = (float(i) + 0.5) / ${phone ? '4.0' : '7.0'} - 0.5; float yy = abs(dep + sl * amp + t * (0.5 + dep * 0.85)), aa = a + sx * (0.12 + dep * 0.10); float w = 1.0 - abs(t) * 1.1; vec4 s = shore(aa, yy, px + 0.03 + dep * 0.03); col += (s.rgb + glow(aa, yy) * (1.0 - s.a)) * w; ws += w; } col /= ws;
        vec3 r = normalize(vec3(d.x + sx * 0.05, -d.y + sl * 0.10, d.z)); float up = asin(clamp(r.y, 0.0, 1.0)) * DEG; col += (heavens(r, a, up) - glow(a, up)) * smoothstep(3.0, 12.0, dep);
        float fr = 0.24 + 0.76 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 5.0); col *= fr * 0.92;
        col += vec3(0.0025, 0.0065, 0.013) * (0.6 + 0.9 * A); float cr = max(0.0, sl); col += (vec3(0.030, 0.045, 0.075) + glow(a, 0.0) * 0.35) * cr * cr * 1.5; // the water's own colour, and the sky on the crests
        if (uMoonLit > 0.0) { vec3 m = normalize(vec3(uMoon.x, uMoon.y, uMoon.z)); vec3 rr = normalize(vec3(d.x + sx * 0.16, -d.y + sl * 0.30, d.z + sx * 0.05)); float c = max(0.0, dot(rr, m)); float path = pow(c, 1400.0) * 1.6 + pow(c, 160.0) * 0.35 * smoothstep(0.05, 0.4, sl) + pow(c, 14.0) * 0.02; col += vec3(1.0, 0.95, 0.84) * path * uMoonLit; }
        float mist = exp(-dep / 0.55) * 0.55; col = mix(col, glow(a, 0.0) * 0.9, mist * 0.6);
        gl_FragColor = vec4(col, 1.0);
      }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 96, 64), mat); dome.renderOrder = 50; dome.frustumCulled = false; g.add(dome);

  // the brightest stars, lying in the water
  const sm = new THREE.ShaderMaterial({
    uniforms: { uT: U.uT, uPx: { value: px }, uZoom: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: `attribute float mag; attribute float phase; uniform float uT, uPx, uZoom; varying vec3 vC; varying float vA;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float alt = degrees(asin(clamp(normalize(w.xyz).y, -1.0, 1.0))); w.y = -w.y; w.x += sin(uT * 1.1 + phase * 9.0) * 1.2; w.y += sin(uT * 1.7 + phase * 5.0) * 5.0;
        float m = mag; vC = color; vA = smoothstep(4.0, 11.0, alt) * clamp((3.9 - m) / 2.6, 0.0, 1.0) * (0.42 + 0.3 * sin(uT * 2.3 + phase * 11.0)); gl_PointSize = clamp(3.4 * pow(10.0, 0.4 * (6.0 - m) * 0.40) * uZoom, 3.0, 60.0) * uPx; gl_Position = vA < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vC; varying float vA; uniform float uT; void main(){ vec2 p = (gl_PointCoord - 0.5) * 2.0; p.x += sin(p.y * 4.0 + uT * 2.0) * 0.035; float r = p.x * p.x * 34.0 + p.y * p.y * 3.4; float a = exp(-r) * vA * (0.75 + 0.25 * sin(p.y * 16.0 - uT * 3.0)); if (a < 0.004) discard; gl_FragColor = vec4(vC * a, a); }` });
  const mir = new THREE.Points(starGeo, sm); mir.frustumCulled = false; mir.renderOrder = 51; mir.matrixAutoUpdate = false; g.add(mir);
  return { group: g, update(t, skyObj, moonDir, moonLit, city, tex, milky, zoom) {
    U.uT.value = t; U.uMw.value = tex; U.uMilky.value = milky ? 1 : 0; sm.uniforms.uZoom.value = zoom; mir.matrix.copy(skyObj.matrixWorld); mir.matrixWorldNeedsUpdate = true; U.uSky.value.setFromMatrix4(skyObj.matrixWorld).transpose();
    if (moonDir) { U.uMoon.value.copy(moonDir).transformDirection(skyObj.matrixWorld); U.uMoonLit.value = moonLit * Math.max(0, Math.min(1, (U.uMoon.value.y + 0.01) * 12)); }
    U.uTrees.value = Math.abs(city[1]) > 46 ? 1 : 0; U.uSeed.value = (Math.abs(city[1] * 7.3 + city[2] * 3.1) % 17) * 0.37;
  } };
}
