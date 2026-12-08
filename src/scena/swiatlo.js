// Światło sceny: słońce z cieniem (kamera cienia podąża za celem kamery), światło półsferyczne,
// niebo z gradientem i mgła w kolorze horyzontu. Kolory i kierunek zmienia pory.js.
import * as THREE from 'three';
import { PALETA } from './paleta.js';

// Rozmiary (połowa boku) obszaru cieni zależnie od odległości kamery. Dalej niż ostatni poziom: bez cieni.
const POZIOMY_CIENI = [70, 140, 280, 560];
const ODLEGLOSC_SWIATLA = 900;

function stworzNiebo(kolorHoryzontu, kolorZenitu, kierunekSlonca, kolorSlonca) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false, // rysowane jako pierwsze, wszystko inne je zakrywa
    fog: false,
    uniforms: {
      uHoryzont: { value: kolorHoryzontu },
      uZenit: { value: kolorZenitu },
      uSlonceKier: { value: kierunekSlonca },
      uSlonceKolor: { value: kolorSlonca },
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

/** Dodaje światła, niebo i mgłę do sceny. */
export function stworzSwiatlo(scena) {
  const kolorHoryzontu = new THREE.Color(PALETA.horyzont);
  const kolorZenitu = new THREE.Color(PALETA.niebo);
  const kierunek = new THREE.Vector3(0.6, 0.75, 0.3).normalize(); // „do słońca”, ustawia pory.js

  scena.fog = new THREE.Fog(kolorHoryzontu.clone(), 600, 3800);
  scena.background = kolorHoryzontu.clone();

  const hemi = new THREE.HemisphereLight(0xcfe6f2, 0xc9b38a, 1.25);
  hemi.name = 'swiatlo-polsfera';
  scena.add(hemi);

  const slonce = new THREE.DirectionalLight(PALETA.slonce, 2.6);
  slonce.name = 'slonce';
  slonce.castShadow = true;
  slonce.shadow.mapSize.set(2048, 2048);
  const kc = slonce.shadow.camera;
  kc.near = 50;
  kc.far = ODLEGLOSC_SWIATLA * 2;
  slonce.shadow.bias = -0.0003;
  slonce.shadow.radius = 2;
  scena.add(slonce);
  scena.add(slonce.target);

  const niebo = stworzNiebo(kolorHoryzontu, kolorZenitu, kierunek, slonce.color);
  scena.add(niebo);

  let poziom = -1;
  const os1 = new THREE.Vector3(), os2 = new THREE.Vector3(), srodek = new THREE.Vector3();
  const GORA = new THREE.Vector3(0, 1, 0);

  function ustawPoziom(i) {
    poziom = i;
    const H = POZIOMY_CIENI[i];
    kc.left = -H;
    kc.right = H;
    kc.top = H;
    kc.bottom = -H;
    kc.updateProjectionMatrix();
  }
  ustawPoziom(1);

  return {
    slonce,
    hemi,
    niebo,
    kierunek,
    kolorHoryzontu,
    kolorZenitu,
    /** Ustawia kolor horyzontu (niebo, mgła, tło). */
    ustawHoryzont(kolor) {
      kolorHoryzontu.copy(kolor);
      scena.fog.color.copy(kolor);
      scena.background.copy(kolor);
    },
    /**
     * Co klatkę: niebo za kamerą, obszar cieni wokół celu kamery (przyciągany do tekseli mapy cieni).
     * @param {THREE.Camera} kamera
     * @param {THREE.Vector3} cel  punkt, na który patrzy kamera
     */
    aktualizuj(kamera, cel) {
      niebo.position.copy(kamera.position);
      const odl = kamera.position.distanceTo(cel);
      // Poziom obszaru cieni z histerezą (bez przeskoków tam i z powrotem).
      let chce = POZIOMY_CIENI.findIndex((H) => H >= odl * 0.5);
      if (chce < 0) chce = POZIOMY_CIENI.length - 1;
      if (chce > poziom || (chce < poziom && odl * 0.5 < POZIOMY_CIENI[chce] * 0.8)) ustawPoziom(chce);

      const H = POZIOMY_CIENI[poziom];
      const teksel = (2 * H) / slonce.shadow.mapSize.x;
      slonce.shadow.normalBias = teksel * 1.2;
      // Osie kamery cienia (jak w lookAt z wektorem „w górę” = +Y).
      os1.crossVectors(GORA, kierunek);
      if (os1.lengthSq() < 1e-6) os1.set(1, 0, 0);
      os1.normalize();
      os2.crossVectors(kierunek, os1).normalize();
      const p1 = Math.round(cel.dot(os1) / teksel) * teksel;
      const p2 = Math.round(cel.dot(os2) / teksel) * teksel;
      const p3 = cel.dot(kierunek);
      srodek.copy(os1).multiplyScalar(p1).addScaledVector(os2, p2).addScaledVector(kierunek, p3);
      slonce.target.position.copy(srodek);
      slonce.position.copy(srodek).addScaledVector(kierunek, ODLEGLOSC_SWIATLA);
      slonce.target.updateMatrixWorld();
    },
  };
}
