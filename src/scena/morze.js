// Animowane morze low-poly dla całej sceny (etap 2).
// • Siatka podąża za kamerą (przyciągana do oczka siatki), oczka rosną z odległością aż po mgłę:
//   nigdzie nie widać krawędzi, a liczba trójkątów jest stała.
// • Fale podnoszą wierzchołki tylko blisko kamery; „fasetki” low-poly liczone są w shaderze pikseli
//   na stałej siatce trójkątów w świecie, więc wyglądają tak samo z bliska i z daleka.
// • Kolor płycizn, mielizn i piana przy brzegu z tekstury wysokości terenu (teren.js),
//   poza teksturą z tego samego wzoru bazowego co teren (uklad.js) – bez pasów po horyzont.
import * as THREE from 'three';
import { PALETA } from './paleta.js';
import { GLSL_TEREN_BAZOWY } from './uklad.js';

const ZASIEG = 9000; // m od kamery do krawędzi siatki (daleko za mgłą)

// Fale: suma kilku sinusoid. Ta sama funkcja w JS (kołysanie statków) i w GLSL.
const FALE = [
  { a: 0.2, kx: 0.28, kz: 0.17, w: 1.1 },
  { a: 0.13, kx: -0.21, kz: 0.36, w: 1.6 },
  { a: 0.07, kx: 0.55, kz: -0.42, w: 2.3 },
  { a: 0.05, kx: -0.7, kz: -0.6, w: 2.9 },
];

const GESTOSC = {
  wysoka: { pol: 66, krok: 2.5, srodek: 18 },
  niska: { pol: 48, krok: 3.5, srodek: 12 },
};

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const glslFala = FALE.map(
  (f) => `h += ${f.a.toFixed(3)} * sin(dot(p, vec2(${f.kx.toFixed(3)}, ${f.kz.toFixed(3)})) + t * ${f.w.toFixed(3)});`
).join('\n    ');

/** Siatka: `srodek` oczek o boku `krok` wokół środka, dalej oczka rosnące geometrycznie aż do ZASIEG. */
function zbudujGeometrie({ pol, krok, srodek }) {
  // Dobór mnożnika wzrostu tak, by ostatni wierzchołek wypadł na ZASIEG.
  const zasiegDla = (g) => krok * srodek + (krok * g * (g ** (pol - srodek) - 1)) / (g - 1);
  let lo = 1.0001, hi = 1.5;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (zasiegDla(mid) > ZASIEG) hi = mid;
    else lo = mid;
  }
  const g = (lo + hi) / 2;
  const wsp1 = [0];
  let x = 0, k = krok;
  for (let i = 1; i <= pol; i++) {
    if (i > srodek) k *= g;
    x += k;
    wsp1.push(x);
  }
  const wsp = [...wsp1.slice(1).reverse().map((v) => -v), ...wsp1];
  const n = wsp.length;
  const poz = new Float32Array(n * n * 3);
  const norm = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 3;
      poz[o] = wsp[i];
      poz[o + 2] = wsp[j];
      norm[o + 1] = 1;
    }
  }
  const s = n - 1;
  const indeksy = new Uint32Array(s * s * 6);
  let p = 0;
  for (let j = 0; j < s; j++) {
    for (let i = 0; i < s; i++) {
      const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
      if ((i + j) % 2 === 0) indeksy.set([a, c, d, a, d, b], p);
      else indeksy.set([a, c, b, b, c, d], p);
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
 * Tworzy morze. `teren` to wynik stworzTeren().
 * Zwraca { mesh, uniformy, wysokoscFali(x, z), aktualizuj(czas, kamera), ustawGestosc(nazwa), ustawSileFal(s) }.
 */
export function stworzMorze(teren) {
  const { teksturaWysokosci, rozmiarTekstury, tekstura, wysokosc } = teren;

  const uniformy = {
    uCzas: { value: 0 },
    uSilaFal: { value: 1 },
    uWysokosci: { value: teksturaWysokosci },
    uTexMin: { value: new THREE.Vector2(tekstura.uMin, tekstura.vMin) },
    uTexKrok: { value: tekstura.krok },
    uTexRozmiar: { value: rozmiarTekstury.clone() },
    uDnoJasne: { value: new THREE.Color(0x9ed8c6) },
    uGlebokie: { value: new THREE.Color(PALETA.morzeGlebokie) },
    uPlytkie: { value: new THREE.Color(PALETA.morzePlytkie) },
    uOcean: { value: new THREE.Color(PALETA.morzeOcean) },
    uPiana: { value: new THREE.Color(PALETA.piana) },
  };

  const mat = new THREE.MeshPhongMaterial({
    color: PALETA.morzeGlebokie,
    specular: 0x2a3a40,
    shininess: 55,
    transparent: true,
  });

  const wspolneGLSL = /* glsl */ `
    uniform float uCzas;
    uniform float uSilaFal;
    uniform sampler2D uWysokosci;
    uniform vec2 uTexMin;
    uniform float uTexKrok;
    uniform vec2 uTexRozmiar;
    ${GLSL_TEREN_BAZOWY}
    float terenH(vec2 p) {
      vec2 uv = doWybrzeza(p);
      vec2 t = (uv - uTexMin) / uTexKrok;
      vec2 poza2 = max(-t, t - (uTexRozmiar - 1.0));
      float poza = max(max(poza2.x, poza2.y), 0.0) * uTexKrok;
      if (poza <= 0.0) return texture2D(uWysokosci, (t + 0.5) / uTexRozmiar).r;
      float hb = terenBazowy(uv);
      if (poza > 40.0) return hb;
      float h = texture2D(uWysokosci, (t + 0.5) / uTexRozmiar).r;
      return mix(h, hb, smoothstep(0.0, 40.0, poza));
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
        varying float vFala;
        varying vec3 vPozSw;`
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3(position);
        vec4 pSw = modelMatrix * vec4(position, 1.0);
        vec2 pXZ = pSw.xz;
        float th = terenH(pXZ);
        float tlumienie = (0.3 + 0.7 * smoothstep(0.0, 3.0, -th)) * uSilaFal;
        float blisko = 1.0 - smoothstep(120.0, 380.0, distance(pSw.xyz, cameraPosition));
        float fala = falaSurowa(pXZ, uCzas) * tlumienie * blisko;
        transformed.y += fala;
        vXZ = pXZ;
        vFala = fala;
        vPozSw = vec3(pXZ.x, fala, pXZ.y);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        ${wspolneGLSL}
        uniform vec3 uDnoJasne;
        uniform vec3 uGlebokie;
        uniform vec3 uPlytkie;
        uniform vec3 uOcean;
        uniform vec3 uPiana;
        varying vec2 vXZ;
        varying float vFala;
        varying vec3 vPozSw;
        float hash2(vec2 c) {
          vec3 p3 = fract(vec3(c.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        // Normalna płaskiej fasetki: trójkąt stałej siatki o boku S w świecie, wysokości z funkcji fal.
        vec3 normalFasety(vec2 p, float S, float t) {
          vec2 q = p / S;
          vec2 c = floor(q);
          vec2 f = q - c;
          vec2 A, B, C;
          if (mod(c.x + c.y, 2.0) < 0.5) {
            if (f.x > f.y) { A = vec2(0.0); B = vec2(1.0, 0.0); C = vec2(1.0); }
            else { A = vec2(0.0); B = vec2(1.0); C = vec2(0.0, 1.0); }
          } else {
            if (f.x + f.y < 1.0) { A = vec2(0.0); B = vec2(1.0, 0.0); C = vec2(0.0, 1.0); }
            else { A = vec2(1.0, 0.0); B = vec2(1.0); C = vec2(0.0, 1.0); }
          }
          vec2 a = (c + A) * S + (vec2(hash2(c + A), hash2(c + A + 7.3)) - 0.5) * S * 0.35;
          vec2 b = (c + B) * S + (vec2(hash2(c + B), hash2(c + B + 7.3)) - 0.5) * S * 0.35;
          vec2 cc = (c + C) * S + (vec2(hash2(c + C), hash2(c + C + 7.3)) - 0.5) * S * 0.35;
          vec3 pa = vec3(a.x, falaSurowa(a, t), a.y);
          vec3 pb = vec3(b.x, falaSurowa(b, t), b.y);
          vec3 pc = vec3(cc.x, falaSurowa(cc, t), cc.y);
          vec3 n = normalize(cross(pc - pa, pb - pa));
          return n.y < 0.0 ? -n : n;
        }`
      )
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `float glebokosc = vFala - terenH(vXZ);
        vec3 kolorWody = mix(uDnoJasne, uPlytkie, smoothstep(0.1, 1.8, glebokosc));
        kolorWody = mix(kolorWody, uGlebokie, smoothstep(1.4, 5.0, glebokosc));
        kolorWody = mix(kolorWody, uOcean, smoothstep(12.0, 28.0, glebokosc));
        // Jaśniejsze grzbiety fal (tylko tam, gdzie fale podnoszą siatkę).
        kolorWody = mix(kolorWody, uPiana, smoothstep(0.22, 0.4, vFala) * 0.07);
        // Piana przy brzegu: stały pas + przesuwające się pasma.
        float pas = 1.0 - smoothstep(0.0, 0.22, glebokosc);
        float strefa = 1.0 - smoothstep(0.05, 0.75, glebokosc);
        float pasma = 0.5 + 0.5 * sin(glebokosc * 16.0 - uCzas * 2.2 + sin(vXZ.x * 0.35 + vXZ.y * 0.2) * 1.5);
        float piana = max(pas, strefa * smoothstep(0.35, 0.9, pasma)) * step(-0.05, glebokosc);
        kolorWody = mix(kolorWody, uPiana, piana * 0.85);
        // Przy samym brzegu woda prześwituje (widać piasek), dalej jest nieprzezroczysta.
        float alfa = mix(0.45, 1.0, smoothstep(0.0, 0.7, glebokosc));
        alfa = max(alfa, piana * 0.9);
        vec4 diffuseColor = vec4(kolorWody, alfa * opacity);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float dk = length(vPozSw - cameraPosition);
          float k = smoothstep(450.0, 1300.0, dk);
          vec3 nW = vec3(0.0, 1.0, 0.0);
          if (k < 1.0) nW = normalFasety(vXZ, 5.0, uCzas);
          if (k > 0.0) nW = mix(nW, normalFasety(vXZ, 22.0, uCzas), k);
          float tl = (0.35 + 0.65 * smoothstep(0.0, 3.0, glebokosc)) * uSilaFal;
          nW.xz *= min(1.4 * tl, 2.0) * (1.0 - smoothstep(2500.0, 5500.0, dk));
          nW = normalize(nW);
          normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
        }`
      );
  };
  mat.customProgramCacheKey = () => 'morze-v2';

  let gestosc = GESTOSC.wysoka;
  const mesh = new THREE.Mesh(zbudujGeometrie(gestosc), mat);
  mesh.name = 'morze';
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;

  const kamPoz = new THREE.Vector3(0, 500, 0);

  /** Wysokość fali w punkcie (x, z) w aktualnym czasie (zgodna z shaderem wierzchołków). */
  function wysokoscFali(x, z, t = uniformy.uCzas.value) {
    let h = 0;
    for (const f of FALE) h += f.a * Math.sin(x * f.kx + z * f.kz + t * f.w);
    const th = wysokosc(x, z);
    const tl = (0.3 + 0.7 * smooth(0, 3, -th)) * uniformy.uSilaFal.value;
    const dk = Math.hypot(x - kamPoz.x, h * tl - kamPoz.y, z - kamPoz.z);
    return h * tl * (1 - smooth(120, 380, dk));
  }

  return {
    mesh,
    uniformy,
    wysokoscFali,
    aktualizuj(czas, kamera) {
      uniformy.uCzas.value = czas;
      if (kamera) {
        kamPoz.copy(kamera.position);
        const k = gestosc.krok;
        mesh.position.set(Math.round(kamera.position.x / k) * k, 0, Math.round(kamera.position.z / k) * k);
      }
    },
    /** 'wysoka' | 'niska' – gęstość siatki morza (automatyczna jakość). */
    ustawGestosc(nazwa) {
      const nowa = GESTOSC[nazwa];
      if (!nowa || nowa === gestosc) return;
      gestosc = nowa;
      mesh.geometry.dispose();
      mesh.geometry = zbudujGeometrie(gestosc);
    },
    ustawSileFal(s) {
      uniformy.uSilaFal.value = s;
    },
    /** Kolory wody (pory roku): THREE.Color dla głębi szelfu, płycizny i otwartego morza. */
    ustawKolory(glebokie, plytkie, ocean) {
      uniformy.uGlebokie.value.copy(glebokie);
      uniformy.uPlytkie.value.copy(plytkie);
      uniformy.uOcean.value.copy(ocean);
    },
  };
}
