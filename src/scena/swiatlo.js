// Światło sceny: słońce z cieniem, światło półsferyczne, niebo z gradientem i mgła w kolorze horyzontu.
import * as THREE from 'three';
import { PALETA } from './paleta.js';

// Kierunek „do słońca”: z południowego zachodu, wysoko (ciepłe przedpołudnie).
const KIERUNEK_SLONCA = new THREE.Vector3(-0.55, 0.72, 0.42).normalize();

function stworzNiebo(kolorHoryzontu, kolorZenitu, kierunekSlonca) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false, // rysowane jako pierwsze, wszystko inne je zakrywa
    fog: false,
    uniforms: {
      uHoryzont: { value: kolorHoryzontu },
      uZenit: { value: kolorZenitu },
      uSlonceKier: { value: kierunekSlonca },
      uSlonceKolor: { value: new THREE.Color(PALETA.slonce) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vKier;
      void main() {
        vKier = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uHoryzont;
      uniform vec3 uZenit;
      uniform vec3 uSlonceKier;
      uniform vec3 uSlonceKolor;
      varying vec3 vKier;
      void main() {
        vec3 k = normalize(vKier);
        float t = clamp(k.y, 0.0, 1.0);
        vec3 kolor = mix(uHoryzont, uZenit, pow(t, 0.4));
        float s = max(dot(k, normalize(uSlonceKier)), 0.0);
        kolor += uSlonceKolor * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.18);
        gl_FragColor = vec4(kolor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const niebo = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), mat);
  niebo.name = 'niebo';
  niebo.frustumCulled = false;
  niebo.renderOrder = -1;
  return niebo;
}

/** Dodaje światła, niebo i mgłę do sceny. Zwraca obiekty do późniejszej zmiany (np. pory roku). */
export function stworzSwiatlo(scena) {
  const kolorHoryzontu = new THREE.Color(PALETA.horyzont);
  const kolorZenitu = new THREE.Color(PALETA.niebo);

  scena.fog = new THREE.Fog(kolorHoryzontu, 200, 1150);
  scena.background = kolorHoryzontu;

  const hemi = new THREE.HemisphereLight(0xcfe6f2, 0xc9b38a, 1.25);
  hemi.name = 'swiatlo-polsfera';
  scena.add(hemi);

  const slonce = new THREE.DirectionalLight(PALETA.slonce, 2.6);
  slonce.name = 'slonce';
  slonce.target.position.set(0, 0, -5);
  slonce.position.copy(slonce.target.position).addScaledVector(KIERUNEK_SLONCA, 150);
  slonce.castShadow = true;
  slonce.shadow.mapSize.set(2048, 2048);
  const kc = slonce.shadow.camera;
  kc.left = -78;
  kc.right = 78;
  kc.top = 62;
  kc.bottom = -62;
  kc.near = 20;
  kc.far = 300;
  kc.updateProjectionMatrix();
  slonce.shadow.bias = -0.0004;
  slonce.shadow.normalBias = 0.04;
  slonce.shadow.radius = 2;
  scena.add(slonce);
  scena.add(slonce.target);

  const niebo = stworzNiebo(kolorHoryzontu, kolorZenitu, KIERUNEK_SLONCA.clone());
  scena.add(niebo);

  return {
    slonce,
    hemi,
    niebo,
    kierunekSlonca: KIERUNEK_SLONCA,
    /** Niebo podąża za kamerą, żeby horyzont był zawsze daleko. */
    aktualizuj(kamera) {
      niebo.position.copy(kamera.position);
    },
  };
}
