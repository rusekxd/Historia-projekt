// Teren próbki: kawałek wybrzeża wyspy Platea w stylu low-poly.
// Skala: 1 jednostka = 1 m. Morze leży na południu (+Z), ląd wznosi się na północ (-Z).
import * as THREE from 'three';
import { szum2, fbm, losowy } from './szum.js';
import { PALETA } from './paleta.js';

// Obszar siatki terenu (z podwodnym „fartuchem” dookoła lądu).
// Margines dobrany tak, by na krawędzi siatki dno było głębiej niż 6 m (krawędź niewidoczna pod wodą).
export const OBSZAR = { minX: -94, maxX: 94, minZ: -84, maxZ: 54, krok: 2 };

// Kształt lądu: spłaszczona elipsa z poszarpanym brzegiem.
const SRODEK = { x: 0, z: -8 };
const PROMIEN = { x: 54, polnoc: 38, poludnie: 26 };

// Miejsce pod dom (wyrównany placyk).
export const MIEJSCE_DOMU = { x: -9, z: -4 };
const PLACYK = { pelny: 7, koniec: 12 };

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Surowa próbka terenu: wysokość h, odległość od brzegu d (m, + na lądzie), szerokość plaży bw. */
function probkaSurowa(x, z) {
  const dx = x - SRODEK.x;
  const dz = z - SRODEK.z;
  const rz = dz > 0 ? PROMIEN.poludnie : PROMIEN.polnoc;
  let r = Math.sqrt((dx / PROMIEN.x) ** 2 + (dz / rz) ** 2);
  r *= 1 + 0.13 * fbm(x * 0.035 + 3.1, z * 0.035 - 7.4, 3);
  const dl = Math.max(Math.hypot(dx, dz), 1e-3);
  const promienLokalny = dl / Math.max(r, 1e-4);
  const d = promienLokalny - dl; // przybliżona odległość od linii brzegu

  // Szeroka plaża od strony południowej, wąski kamienisty brzeg gdzie indziej.
  const poludniowosc = smooth(-0.3, 0.9, dz / dl) * (1 - smooth(34, 50, Math.abs(dx)));
  const bw = 3 + 13 * poludniowosc;

  let h;
  if (d < 0) {
    h = Math.max(-7.5, d * 0.22); // łagodne dno
  } else if (d < bw) {
    h = d * 0.11; // plaża
  } else {
    const e = d - bw;
    const hb = bw * 0.11;
    const wzgorze = 10 * (1 - Math.exp(-e / 14)) * (0.75 + 0.35 * fbm(x * 0.05, z * 0.05, 3));
    const garby = 1.2 * fbm(x * 0.12 + 5, z * 0.12 - 2, 3) * smooth(0, 6, e);
    h = hb + wzgorze + garby;
  }
  // Drobne nierówności (mniej na plaży).
  h += (d > bw ? 0.18 : 0.06) * szum2(x * 0.6, z * 0.6);
  return { h, d, bw };
}

let wysokoscPlacyku = null;

/** Próbka terenu z wyrównanym placykiem pod dom. */
export function probkaTerenu(x, z) {
  const p = probkaSurowa(x, z);
  if (wysokoscPlacyku === null) {
    wysokoscPlacyku = probkaSurowa(MIEJSCE_DOMU.x, MIEJSCE_DOMU.z).h + 0.1;
  }
  const odl = Math.hypot(x - MIEJSCE_DOMU.x, z - MIEJSCE_DOMU.z);
  if (odl < PLACYK.koniec) {
    const w = 1 - smooth(PLACYK.pelny, PLACYK.koniec, odl);
    p.h = p.h + (wysokoscPlacyku - p.h) * w;
  }
  return p;
}

/** Wysokość terenu w punkcie (x, z). */
export function wysokoscTerenu(x, z) {
  return probkaTerenu(x, z).h;
}

const kol = (hex) => new THREE.Color(hex);
const C = {
  podWoda: kol(PALETA.piasekPodWoda),
  dno: kol(0x7f9d93),
  mokry: kol(PALETA.piasekMokry),
  piasek: kol(PALETA.piasek),
  ziemia: kol(PALETA.ziemia),
  trawa: kol(PALETA.trawa),
  trawaC: kol(PALETA.trawaCiemna),
  skala: kol(PALETA.skala),
  skalaC: kol(PALETA.skalaCiemna),
};

function kolorSciany(cx, cz, nachylenie, wynik) {
  const { h, d, bw } = probkaTerenu(cx, cz);
  const drgania = szum2(cx * 0.9 + 11, cz * 0.9 - 4) * 0.5 + 0.5;
  const odlDom = Math.hypot(cx - MIEJSCE_DOMU.x, cz - MIEJSCE_DOMU.z);
  if (odlDom < PLACYK.koniec && h > 0.5) {
    // Wydeptany placyk wokół domu: ziemia przechodząca w trawę.
    wynik.copy(C.ziemia).lerp(C.trawa, smooth(PLACYK.pelny - 2, PLACYK.koniec, odlDom) * 0.8 + drgania * 0.2);
  } else if (h < -0.25) {
    wynik.copy(C.podWoda).lerp(C.dno, Math.min(1, -h / 6));
  } else if (h < 0.3) {
    wynik.copy(C.mokry);
  } else if (d < bw + 0.5 && nachylenie < 0.3) {
    wynik.copy(C.piasek).lerp(C.mokry, drgania * 0.25);
  } else if (nachylenie > 0.42) {
    wynik.copy(C.skala).lerp(C.skalaC, drgania);
  } else {
    const n = fbm(cx * 0.07 + 2, cz * 0.07 + 8, 2) * 0.5 + 0.5;
    wynik.copy(C.trawa).lerp(C.trawaC, n);
    // Pas przejściowy między plażą a trawą.
    const przejscie = 1 - smooth(bw + 0.5, bw + 5, d);
    wynik.lerp(C.ziemia, przejscie * 0.7);
    if (nachylenie > 0.3) wynik.lerp(C.skala, (nachylenie - 0.3) * 4);
  }
  // Lekka losowość odcienia per ściana (efekt low-poly).
  const j = 0.94 + drgania * 0.1;
  wynik.multiplyScalar(j);
  return wynik;
}

function zbudujSiatke() {
  const { minX, maxX, minZ, maxZ, krok } = OBSZAR;
  const nx = Math.round((maxX - minX) / krok);
  const nz = Math.round((maxZ - minZ) / krok);
  const los = losowy(7);

  // Wierzchołki siatki (z lekkim przesunięciem w poziomie dla nieregularności).
  const wx = new Float32Array((nx + 1) * (nz + 1));
  const wz = new Float32Array((nx + 1) * (nz + 1));
  const wy = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i;
      const brzeg = i === 0 || j === 0 || i === nx || j === nz;
      const x = minX + i * krok + (brzeg ? 0 : (los() - 0.5) * krok * 0.45);
      const z = minZ + j * krok + (brzeg ? 0 : (los() - 0.5) * krok * 0.45);
      wx[k] = x;
      wz[k] = z;
      wy[k] = wysokoscTerenu(x, z);
    }
  }

  const liczbaTr = nx * nz * 2;
  const poz = new Float32Array(liczbaTr * 9);
  const kolory = new Float32Array(liczbaTr * 9);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const kolor = new THREE.Color();
  let p = 0;

  const dodajTrojkat = (k1, k2, k3) => {
    a.set(wx[k1], wy[k1], wz[k1]);
    b.set(wx[k2], wy[k2], wz[k2]);
    c.set(wx[k3], wy[k3], wz[k3]);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    const n = ab.cross(ac).normalize();
    const nachylenie = 1 - Math.abs(n.y);
    kolorSciany((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3, nachylenie, kolor);
    for (const v of [a, b, c]) {
      poz[p] = v.x; poz[p + 1] = v.y; poz[p + 2] = v.z;
      kolory[p] = kolor.r; kolory[p + 1] = kolor.g; kolory[p + 2] = kolor.b;
      p += 3;
    }
  };

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k00 = j * (nx + 1) + i;
      const k10 = k00 + 1;
      const k01 = k00 + nx + 1;
      const k11 = k01 + 1;
      // Naprzemienna przekątna: ładniejszy wzór trójkątów.
      if ((i + j) % 2 === 0) {
        dodajTrojkat(k00, k01, k11);
        dodajTrojkat(k00, k11, k10);
      } else {
        dodajTrojkat(k00, k01, k10);
        dodajTrojkat(k10, k01, k11);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(kolory, 3));
  geo.computeVertexNormals(); // geometria bez indeksów → normalne płaskie
  geo.computeBoundingSphere();
  return geo;
}

/** Tekstura wysokości terenu (dla shadera morza: głębokość, kolor płycizn, piana). */
function zbudujTeksture() {
  const { minX, maxX, minZ, maxZ } = OBSZAR;
  const n = 1; // 1 m na teksel
  const sx = Math.round((maxX - minX) / n) + 1;
  const sz = Math.round((maxZ - minZ) / n) + 1;
  const dane = new Uint16Array(sx * sz);
  for (let j = 0; j < sz; j++) {
    for (let i = 0; i < sx; i++) {
      dane[j * sx + i] = THREE.DataUtils.toHalfFloat(wysokoscTerenu(minX + i * n, minZ + j * n));
    }
  }
  const tex = new THREE.DataTexture(dane, sx, sz, THREE.RedFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return { tex, rozmiar: new THREE.Vector2(sx, sz) };
}

function znieksztalconaBryla(promien, ziarno) {
  const geo = new THREE.IcosahedronGeometry(promien, 0);
  const los = losowy(ziarno);
  const pos = geo.attributes.position;
  // Ten sam wierzchołek występuje w kilku trójkątach: przesuwaj według pozycji, żeby bryła była szczelna.
  const mapa = new Map();
  for (let i = 0; i < pos.count; i++) {
    const klucz = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    if (!mapa.has(klucz)) mapa.set(klucz, 0.75 + los() * 0.5);
    const s = mapa.get(klucz);
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s, pos.getZ(i) * s);
  }
  geo.computeVertexNormals();
  return geo;
}

function stworzSkaly() {
  const los = losowy(21);
  const punkty = [];
  let proby = 0;
  while (punkty.length < 16 && proby < 4000) {
    proby++;
    const x = OBSZAR.minX + los() * (OBSZAR.maxX - OBSZAR.minX);
    const z = OBSZAR.minZ + los() * (OBSZAR.maxZ - OBSZAR.minZ);
    const p = probkaTerenu(x, z);
    const przyBrzegu = p.d > -3 && p.d < 2.5 && p.bw < 7; // kamienisty brzeg
    const naZboczu = p.d > p.bw + 8 && los() < 0.08;
    const krancePlazy = p.d > -2 && p.d < 3 && p.bw >= 7 && Math.abs(x) > 26 && los() < 0.3;
    if (!(przyBrzegu || naZboczu || krancePlazy)) continue;
    if (Math.hypot(x - MIEJSCE_DOMU.x, z - MIEJSCE_DOMU.z) < 12) continue;
    punkty.push({ x, z, h: p.h, duza: przyBrzegu || krancePlazy });
  }

  const geo = znieksztalconaBryla(1, 5);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, punkty.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const v = new THREE.Vector3();
  const kol = new THREE.Color();
  punkty.forEach((pt, i) => {
    const sk = pt.duza ? 1.2 + los() * 1.8 : 0.6 + los() * 0.9;
    s.set(sk * (0.9 + los() * 0.5), sk * (0.55 + los() * 0.4), sk * (0.9 + los() * 0.5));
    e.set(los() * 0.4, los() * Math.PI * 2, los() * 0.4);
    q.setFromEuler(e);
    v.set(pt.x, pt.h - sk * 0.25, pt.z);
    m.compose(v, q, s);
    mesh.setMatrixAt(i, m);
    kol.set(PALETA.skala).lerp(new THREE.Color(PALETA.skalaCiemna), los());
    mesh.setColorAt(i, kol);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'skaly';
  return mesh;
}

function stworzZarosla() {
  const los = losowy(33);
  const punkty = [];
  let proby = 0;
  while (punkty.length < 70 && proby < 6000) {
    proby++;
    const x = -60 + los() * 120;
    const z = -48 + los() * 80;
    const p = probkaTerenu(x, z);
    if (p.d < p.bw + 3) continue;
    if (Math.hypot(x - MIEJSCE_DOMU.x, z - MIEJSCE_DOMU.z) < 10) continue;
    // Kępy: gęściej tam, gdzie szum jest dodatni.
    if (fbm(x * 0.08 + 40, z * 0.08, 2) < -0.05 && los() < 0.7) continue;
    punkty.push({ x, z, h: p.h });
  }
  const geo = new THREE.DodecahedronGeometry(0.9, 0);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, punkty.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const v = new THREE.Vector3();
  const kol = new THREE.Color();
  const kolA = new THREE.Color(PALETA.zarosla);
  const kolB = new THREE.Color(PALETA.trawaCiemna);
  punkty.forEach((pt, i) => {
    const sk = 0.6 + los() * 0.9;
    s.set(sk * (1 + los() * 0.5), sk * (0.6 + los() * 0.3), sk * (1 + los() * 0.5));
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), los() * Math.PI * 2);
    v.set(pt.x, pt.h + sk * 0.25, pt.z);
    m.compose(v, q, s);
    mesh.setMatrixAt(i, m);
    kol.copy(kolA).lerp(kolB, los() * 0.6);
    mesh.setColorAt(i, kol);
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = 'zarosla';
  return mesh;
}

/** Tworzy teren próbki z roślinnością i skałami. */
export function stworzTeren() {
  const grupa = new THREE.Group();
  grupa.name = 'teren';

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const ziemia = new THREE.Mesh(zbudujSiatke(), mat);
  ziemia.name = 'ziemia';
  ziemia.receiveShadow = true;
  ziemia.castShadow = true; // wzgórza rzucają cień na zbocza
  grupa.add(ziemia);

  grupa.add(stworzSkaly());
  grupa.add(stworzZarosla());

  const { tex, rozmiar } = zbudujTeksture();
  return {
    grupa,
    ziemia,
    wysokosc: wysokoscTerenu,
    probka: probkaTerenu,
    teksturaWysokosci: tex,
    rozmiarTekstury: rozmiar,
    obszar: OBSZAR,
  };
}
