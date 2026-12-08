// Animowane morze low-poly. Fale liczone w shaderze wierzchołków (onBeforeCompile na MeshPhongMaterial),
// płaskie cieniowanie z pochodnych, kolor płycizn i piana z tekstury wysokości terenu.
import * as THREE from 'three';
import { PALETA } from './paleta.js';

const ZASIEG = 1400; // połowa boku płaszczyzny morza (m), krawędź ukryta we mgle
const SEGMENTY = 120; // na bok; gęsto przy wyspie, rzadko daleko
const KROK_SRODEK = 2; // rozmiar oczka w centrum (m)

// Fale: suma kilku sinusoid. Ta sama funkcja w JS (dla kołysania statku) i w GLSL.
const FALE = [
  { a: 0.2, kx: 0.28, kz: 0.17, w: 1.1 },
  { a: 0.13, kx: -0.21, kz: 0.36, w: 1.6 },
  { a: 0.07, kx: 0.55, kz: -0.42, w: 2.3 },
  { a: 0.05, kx: -0.7, kz: -0.6, w: 2.9 },
];

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const glslFala = FALE.map(
  (f) => `h += ${f.a.toFixed(3)} * sin(dot(p, vec2(${f.kx.toFixed(3)}, ${f.kz.toFixed(3)})) + t * ${f.w.toFixed(3)});`
).join('\n    ');

/** Siatka o oczkach rosnących z odległością od środka (jeden mesh aż po horyzont). */
function zbudujGeometrie() {
  const pol = SEGMENTY / 2;
  const k = (ZASIEG - KROK_SRODEK * pol) / pol ** 4;
  const wsp = (i) => {
    const t = i - pol;
    const a = Math.abs(t);
    return Math.sign(t) * (KROK_SRODEK * a + k * a ** 4);
  };
  const n = SEGMENTY + 1;
  const poz = new Float32Array(n * n * 3);
  const norm = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 3;
      poz[o] = wsp(i);
      poz[o + 1] = 0;
      poz[o + 2] = wsp(j);
      norm[o + 1] = 1;
    }
  }
  const indeksy = new Uint32Array(SEGMENTY * SEGMENTY * 6);
  let p = 0;
  for (let j = 0; j < SEGMENTY; j++) {
    for (let i = 0; i < SEGMENTY; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      if ((i + j) % 2 === 0) {
        indeksy.set([a, c, d, a, d, b], p);
      } else {
        indeksy.set([a, c, b, b, c, d], p);
      }
      p += 6;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  geo.setIndex(new THREE.BufferAttribute(indeksy, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), ZASIEG * 1.5);
  return geo;
}

/**
 * Tworzy morze. `teren` to wynik stworzTeren() (tekstura wysokości i funkcja wysokości).
 * Zwraca { mesh, aktualizuj(czas), wysokoscFali(x, z) }.
 */
export function stworzMorze(teren) {
  const { obszar, teksturaWysokosci, rozmiarTekstury, wysokosc } = teren;

  const uniformy = {
    uCzas: { value: 0 },
    uWysokosci: { value: teksturaWysokosci },
    uMin: { value: new THREE.Vector2(obszar.minX, obszar.minZ) },
    uRozmiar: { value: rozmiarTekstury.clone() },
    uGlebokie: { value: new THREE.Color(PALETA.morzeGlebokie) },
    uPlytkie: { value: new THREE.Color(PALETA.morzePlytkie) },
    uOcean: { value: new THREE.Color(PALETA.morzeOcean) },
    uPiana: { value: new THREE.Color(PALETA.piana) },
  };

  const mat = new THREE.MeshPhongMaterial({
    color: PALETA.morzeGlebokie,
    specular: 0x1c2a30,
    shininess: 45,
    flatShading: true,
    transparent: true,
  });

  const wspolneGLSL = /* glsl */ `
    uniform float uCzas;
    uniform sampler2D uWysokosci;
    uniform vec2 uMin;
    uniform vec2 uRozmiar;
    float terenH(vec2 p) {
      vec2 uv = (p - uMin + 0.5) / uRozmiar;
      float h = texture2D(uWysokosci, uv).r;
      // Poza teksturą (1 teksel = 1 m) dno płynnie schodzi do -8 m: brak pasów płycizny po horyzont.
      vec2 poza2 = max(uMin - p, p - (uMin + uRozmiar - 1.0));
      float poza = max(max(poza2.x, poza2.y), 0.0);
      return mix(h, -8.0, smoothstep(0.0, 12.0, poza));
    }
    float falaSurowa(vec2 p, float t) {
      float h = 0.0;
      ${glslFala}
      return h;
    }
  `;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniformy);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        ${wspolneGLSL}
        varying vec2 vXZ;
        varying float vFala;`
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3(position);
        vec2 pXZ = (modelMatrix * vec4(position, 1.0)).xz;
        float th = terenH(pXZ);
        float tlumienie = (0.3 + 0.7 * smoothstep(0.0, 3.0, -th)) * (1.0 - smoothstep(120.0, 300.0, length(pXZ)));
        float fala = falaSurowa(pXZ, uCzas) * tlumienie;
        transformed.y += fala;
        vXZ = pXZ;
        vFala = fala;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        ${wspolneGLSL}
        uniform vec3 uGlebokie;
        uniform vec3 uPlytkie;
        uniform vec3 uOcean;
        uniform vec3 uPiana;
        varying vec2 vXZ;
        varying float vFala;`
      )
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `float glebokosc = vFala - terenH(vXZ);
        float plytko = 1.0 - smoothstep(0.0, 4.5, glebokosc);
        vec3 kolorWody = mix(uGlebokie, uPlytkie, plytko);
        float daleko = smoothstep(80.0, 450.0, length(vXZ));
        kolorWody = mix(kolorWody, uOcean, daleko * 0.7);
        // Jaśniejsze grzbiety fal.
        float grzbiet = smoothstep(0.22, 0.4, vFala) * (1.0 - daleko);
        kolorWody = mix(kolorWody, uPiana, grzbiet * 0.07);
        // Piana przy brzegu: stały pas + przesuwające się pasma.
        float pas = 1.0 - smoothstep(0.0, 0.18, glebokosc);
        float strefa = 1.0 - smoothstep(0.05, 0.7, glebokosc);
        float pasma = 0.5 + 0.5 * sin(glebokosc * 16.0 - uCzas * 2.2 + sin(vXZ.x * 0.35) * 1.5);
        float piana = max(pas, strefa * smoothstep(0.35, 0.9, pasma));
        kolorWody = mix(kolorWody, uPiana, piana * 0.85);
        float alfa = mix(0.5, 1.0, smoothstep(0.0, 6.0, glebokosc)); // głęboko: nieprzezroczysta (ukrywa krawędź terenu)
        alfa = max(alfa, piana * 0.9);
        vec4 diffuseColor = vec4(kolorWody, alfa * opacity);`
      );
  };
  mat.customProgramCacheKey = () => 'morze-v1';

  const mesh = new THREE.Mesh(zbudujGeometrie(), mat);
  mesh.name = 'morze';
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;

  /** Wysokość fali w punkcie (x, z) w aktualnym czasie (zgodna z shaderem). */
  function wysokoscFali(x, z, t = uniformy.uCzas.value) {
    let h = 0;
    for (const f of FALE) h += f.a * Math.sin(x * f.kx + z * f.kz + t * f.w);
    const th = wysokosc(x, z);
    const tl = (0.3 + 0.7 * smooth(0, 3, -th)) * (1 - smooth(120, 300, Math.hypot(x, z)));
    return h * tl;
  }

  return {
    mesh,
    uniformy,
    wysokoscFali,
    aktualizuj(czas) {
      uniformy.uCzas.value = czas;
    },
  };
}
