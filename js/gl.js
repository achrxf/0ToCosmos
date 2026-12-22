// Shared WebGL helpers: a bloom (glow) pass, so bright things in 3D scenes bleed light like a real camera.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function bloom(renderer, scene, camera, { strength = 0.9, radius = 0.6, threshold = 0.15 } = {}) {
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const pass = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), strength, radius, threshold);
  // the stock blur is cut off at one standard deviation, which draws faint squares around small bright stars: use a full bell curve
  const wide = matchMedia('(pointer: fine)').matches;
  pass.separableBlurMaterials.forEach((m, i) => {
    const kr = (wide ? [6, 10, 13, 16, 19] : [5, 7, 9, 11, 13])[i], sigma = kr / 2.7, c = [];
    for (let k = 0; k < kr; k++) c.push(0.39894 * Math.exp(-0.5 * k * k / (sigma * sigma)) / sigma);
    m.defines.KERNEL_RADIUS = kr; m.uniforms.gaussianCoefficients.value = c; m.needsUpdate = true;
  });
  composer.addPass(pass);
  composer.addPass(new OutputPass());
  return {
    composer, pass,
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); },
    render() { composer.render(); },
  };
}

// B–V colour index → surface temperature (Ballesteros 2012) → an RGB colour close to what the eye sees
export function bvToTemp(bv) { return 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62)); }
export function tempToRGB(T) {
  const t = T / 100; let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  const c = v => Math.max(0, Math.min(255, v)) / 255;
  return [c(r), c(g), c(b)];
}
