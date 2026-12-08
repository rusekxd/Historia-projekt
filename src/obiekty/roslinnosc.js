// Roślinność sceny, wszystko instancjonowane (jedno wywołanie rysowania na rodzaj):
// słonorośla na wyspie, zarośla i drzewa w wadi na lądzie, trawa przy potoku, makia na dalekich wzgórzach.
// Kolor materiałów (biały × kolor instancji) zmienia pora roku (pory.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETA } from '../scena/paleta.js';
import { losowy, fbm } from '../scena/szum.js';
import { zWyspy, zWybrzeza, brzegLadu, WYCINEK_LADU } from '../scena/uklad.js';

const OS_Y = new THREE.Vector3(0, 1, 0);

function materialRoslin() {
  return new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
}

/** Wypełnia InstancedMesh: punkty {x, y, z, s, sy?, obrot?, kolor: THREE.Color}. */
function wypelnij(mesh, punkty) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
  punkty.forEach((p, i) => {
    q.setFromAxisAngle(OS_Y, p.obrot ?? 0);
    sc.set(p.s * (p.sx ?? 1), p.s * (p.sy ?? 1), p.s * (p.sz ?? 1));
    v.set(p.x, p.y, p.z);
    m.compose(v, q, sc);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, p.kolor);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

function losujKolor(los, ...hexy) {
  const a = new THREE.Color(hexy[Math.floor(los() * hexy.length)]);
  const b = new THREE.Color(hexy[Math.floor(los() * hexy.length)]);
  return a.lerp(b, los());
}

// ---------------------------------------------------------------- Geometrie
function geometriaKepy() {
  // niska, spłaszczona poduszka słonorośli (jedna bryła, 20 trójkątów)
  const a = new THREE.IcosahedronGeometry(0.6, 0);
  a.scale(1.15, 0.42, 0.9);
  return a;
}

function geometriaKrzewu() {
  const a = new THREE.IcosahedronGeometry(0.9, 0);
  a.scale(1, 0.7, 1);
  a.translate(0, 0.45, 0);
  return a;
}

function geometriaPnia() {
  const dol = new THREE.CylinderGeometry(0.2, 0.32, 1.8, 5, 1, true);
  dol.translate(0, 0.9, 0);
  const konar = new THREE.CylinderGeometry(0.1, 0.16, 1.4, 5, 1, true);
  konar.rotateZ(0.6);
  konar.translate(0.35, 2.0, 0);
  return mergeGeometries([dol.toNonIndexed(), konar.toNonIndexed()]);
}

function geometriaKorony() {
  // szeroka, zaokrąglona korona (szarańczyn / tamaryszek w dolinie)
  const los = losowy(91);
  const czesci = [];
  for (const [x, y, z, r] of [[0, 3.1, 0, 1.65], [1.1, 2.7, 0.45, 1.15], [-1.05, 2.8, -0.35, 1.2], [0.15, 2.65, -1.1, 1.05]]) {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(1, 0.72 + los() * 0.12, 1);
    g.rotateY(los() * Math.PI);
    g.translate(x, y, z);
    czesci.push(g);
  }
  return mergeGeometries(czesci);
}

function geometriaKepkiTrawy() {
  const czesci = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.ConeGeometry(0.09, 0.75 + (i % 2) * 0.25, 3, 1, true);
    g.translate(0, 0.38, 0);
    g.rotateZ(0.25 * (i - 1.5));
    g.rotateY((i * Math.PI) / 2);
    g.translate(Math.cos(i * 2.1) * 0.12, 0, Math.sin(i * 2.1) * 0.12);
    czesci.push(g.toNonIndexed());
  }
  return mergeGeometries(czesci);
}

// ---------------------------------------------------------------- Rozmieszczenie
/**
 * Tworzy całą roślinność sceny.
 * @param {object} teren  wynik stworzTeren() (probka, wysokosc, sciezkaPotoku, wysokoscSiatkiLadu)
 * @returns {{ grupa: THREE.Group, materialy: THREE.Material[], liczby: object }}
 */
export function stworzRoslinnosc(teren) {
  const grupa = new THREE.Group();
  grupa.name = 'roslinnosc';
  const materialy = [];
  const liczby = {};
  const p = { x: 0, z: 0 };

  // --- Słonorośla na wyspie: rzadkie, niskie kępy, skupiskami ---
  {
    const los = losowy(301);
    const punkty = [];
    // Skupiska z dużego szumu (dziesiątki metrów), większe kępy (czytelne na rzutniku).
    for (let proby = 0; punkty.length < 420 && proby < 40000; proby++) {
      const a = -330 + los() * 660, b = -130 + los() * 270;
      zWyspy(a, b, p);
      const s = teren.probka(p.x, p.z);
      if (!s.wyspa || s.h < 0.5 || s.dI < 2 || s.miejsce > 0.05) continue;
      const skupisko = fbm(p.x * 0.01 + 21, p.z * 0.01 - 13, 3); // ten sam szum co zielonkawe płaty na płycie
      if (skupisko < 0.12 && los() < 0.93) continue;
      punkty.push({
        x: p.x, y: s.h - 0.12, z: p.z, s: 1.4 + los() * 1.5, sy: 0.9 + los() * 0.6, obrot: los() * 6.28,
        kolor: losujKolor(los, PALETA.slonorosla, PALETA.slonoroslaOchra, 0x7a8c4c, 0x93a060),
      });
    }
    const mat = materialRoslin();
    const mesh = new THREE.InstancedMesh(geometriaKepy(), mat, punkty.length);
    wypelnij(mesh, punkty);
    mesh.name = 'slonorosla';
    mesh.castShadow = false; // niskie kępy: cień prawie niewidoczny, a kosztuje przebieg mapy cieni
    mesh.receiveShadow = true;
    grupa.add(mesh);
    materialy.push(mat);
    liczby.slonorosla = punkty.length;
  }

  const W = WYCINEK_LADU;
  const wycinek = (los) => zWybrzeza(W.uMin + los() * (W.uMax - W.uMin), W.vMin + los() * (W.vMax - W.vMin), p);

  // --- Zarośla na lądzie: gęściej w wadi i na zboczach, rzadko na równinie ---
  {
    const los = losowy(302);
    const punkty = [];
    for (let proby = 0; punkty.length < 560 && proby < 40000; proby++) {
      wycinek(los);
      const s = teren.probka(p.x, p.z);
      if (s.wyspa || s.h < 0.8 || s.dL < 30 || s.miejsce > 0.03 || s.potok < 3.5) continue;
      const szansa = 0.18 + 0.6 * s.wadi + (s.dL > 190 ? 0.15 : 0) + 0.25 * fbm(p.x * 0.03, p.z * 0.03, 2);
      if (los() > szansa) continue;
      punkty.push({
        x: p.x, y: s.h - 0.1, z: p.z, s: 0.6 + los() * 0.8, sx: 1 + los() * 0.4, sy: 0.8 + los() * 0.4, obrot: los() * 6.28,
        kolor: losujKolor(los, PALETA.zarosla, PALETA.makiaCiemna, PALETA.trawaCiemna, 0x8a8a52),
      });
    }
    const mat = materialRoslin();
    const mesh = new THREE.InstancedMesh(geometriaKrzewu(), mat, punkty.length);
    wypelnij(mesh, punkty);
    mesh.name = 'zarosla';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grupa.add(mesh);
    materialy.push(mat);
    liczby.zarosla = punkty.length;
  }

  // --- Drzewa: pojedyncze w dolinie wadi (przy potoku i u stóp zboczy), kilka na tarasach ---
  {
    const los = losowy(303);
    const punkty = [];
    const zajete = [];
    const wolne = (x, z, r) => zajete.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > r * r);
    let poza = 0;
    for (let proby = 0; punkty.length < 150 && proby < 80000; proby++) {
      wycinek(los);
      const s = teren.probka(p.x, p.z);
      if (s.wyspa || s.h < 1 || s.miejsce > 0.02 || s.potok < 4) continue;
      const wDolinie = s.wadi > 0.35 && s.potok < 30;
      // Poza doliną: pojedyncze drzewa i małe kępy na tarasach i równinie (ok. 45 szt.).
      if (!wDolinie && (poza >= 48 || los() > 0.09 || s.dL < 60)) continue;
      if (!wolne(p.x, p.z, wDolinie ? 7 : 14)) continue;
      if (!wDolinie) poza++;
      zajete.push({ x: p.x, z: p.z });
      punkty.push({
        x: p.x, y: s.h - 0.15, z: p.z, s: 0.95 + los() * 0.7, sy: 0.85 + los() * 0.3, obrot: los() * 6.28,
        kolor: losujKolor(los, PALETA.drzewoLiscie, 0x7d8f4c, 0x667a3d),
      });
    }
    const matPien = new THREE.MeshLambertMaterial({ color: PALETA.drzewoPien, flatShading: true });
    const matKorona = materialRoslin();
    const pien = new THREE.InstancedMesh(geometriaPnia(), matPien, punkty.length);
    const korona = new THREE.InstancedMesh(geometriaKorony(), matKorona, punkty.length);
    wypelnij(pien, punkty.map((q) => ({ ...q, kolor: new THREE.Color(0xffffff) })));
    wypelnij(korona, punkty);
    for (const m of [pien, korona]) {
      m.castShadow = true;
      m.receiveShadow = true;
      grupa.add(m);
    }
    pien.name = 'drzewa-pnie';
    korona.name = 'drzewa-korony';
    materialy.push(matKorona);
    liczby.drzewa = punkty.length;
  }

  // --- Trawa przy potoku i wokół źródła ---
  {
    const los = losowy(304);
    const punkty = [];
    const sc = teren.sciezkaPotoku;
    for (let proby = 0; punkty.length < 460 && proby < 20000; proby++) {
      const i = Math.floor(los() * (sc.length - 1));
      const a = sc[i], b = sc[i + 1];
      const t = los();
      const x0 = a.x + (b.x - a.x) * t, z0 = a.z + (b.z - a.z) * t;
      let tx = b.x - a.x, tz = b.z - a.z;
      const dl = Math.hypot(tx, tz) || 1;
      tx /= dl; tz /= dl;
      const bok = (los() < 0.5 ? -1 : 1) * (1.6 + los() ** 1.5 * 7);
      const x = x0 - tz * bok, z = z0 + tx * bok;
      const s = teren.probka(x, z);
      if (s.wyspa || s.h < 0.25 || s.potok < 1.4) continue;
      punkty.push({
        x, y: s.h - 0.05, z, s: 0.8 + los() * 0.7, obrot: los() * 6.28,
        kolor: losujKolor(los, 0x7f9a45, 0x8fa850, 0x6f8a3c),
      });
    }
    // gęstsza kępa przy źródle
    const zr = teren.zrodlo;
    for (let i = 0; i < 60; i++) {
      const k = los() * Math.PI * 2, r = 3.6 + los() * 4;
      const x = zr.x + Math.cos(k) * r, z = zr.z + Math.sin(k) * r;
      punkty.push({ x, y: teren.wysokosc(x, z) - 0.05, z, s: 1 + los() * 0.8, obrot: los() * 6.28, kolor: losujKolor(los, 0x7f9a45, 0x6f8a3c) });
    }
    const mat = materialRoslin();
    const mesh = new THREE.InstancedMesh(geometriaKepkiTrawy(), mat, punkty.length);
    wypelnij(mesh, punkty);
    mesh.name = 'trawa';
    mesh.receiveShadow = true;
    grupa.add(mesh);
    materialy.push(mat);
    liczby.trawa = punkty.length;
  }

  // --- Makia na dalekich wzgórzach (duże, proste bryły, bez cieni; wysokość z rzadkiej siatki) ---
  {
    const los = losowy(305);
    const punkty = [];
    for (let proby = 0; punkty.length < 900 && proby < 30000; proby++) {
      const u = -3200 + los() * 6400;
      const v = brzegLadu(u) + 90 + los() ** 0.8 * 1900;
      if (u > W.uMin - 10 && u < W.uMax + 10 && v < W.vMax + 10) continue; // wycinek ma własne zarośla
      zWybrzeza(u, v, p);
      const h = teren.wysokoscSiatkiLadu(p.x, p.z);
      if (h === null || h < 3) continue;
      if (fbm(u * 0.004 + 3, v * 0.004, 2) < -0.1 && los() < 0.7) continue;
      const s = 2.2 + los() * 2.8;
      punkty.push({
        x: p.x, y: h - s * 0.25, z: p.z, s, sx: 1 + los() * 0.6, sy: 0.6 + los() * 0.3, obrot: los() * 6.28,
        kolor: losujKolor(los, PALETA.makiaCiemna, PALETA.zarosla, 0x66703f),
      });
    }
    const geo = new THREE.OctahedronGeometry(1, 0);
    geo.translate(0, 0.4, 0);
    const mat = materialRoslin();
    const mesh = new THREE.InstancedMesh(geo, mat, punkty.length);
    wypelnij(mesh, punkty);
    mesh.name = 'makia-daleka';
    grupa.add(mesh);
    materialy.push(mat);
    liczby.makia = punkty.length;
  }

  return { grupa, materialy, liczby };
}

/**
 * Zgodność z etapem 1: drzewa oliwne z brył w podanych miejscach (dziś nieużywane w scenie;
 * przydadzą się w późniejszych turach jako sady kolonistów).
 */
export function stworzDrzewaOliwne(miejsca, wysokoscTerenu) {
  const grupa = new THREE.Group();
  grupa.name = 'drzewa-oliwne';
  const los = losowy(5);
  const pien = new THREE.InstancedMesh(geometriaPnia(), new THREE.MeshLambertMaterial({ color: PALETA.oliwkaPien, flatShading: true }), miejsca.length);
  const korona = new THREE.InstancedMesh(geometriaKorony(), materialRoslin(), miejsca.length);
  const punkty = miejsca.map((m) => ({
    x: m.x, y: wysokoscTerenu(m.x, m.z) - 0.1, z: m.z, s: 0.7 + los() * 0.3, obrot: los() * 6.28,
    kolor: new THREE.Color(PALETA.oliwkaLiscie).lerp(new THREE.Color(0x96a070), los() * 0.5),
  }));
  wypelnij(pien, punkty.map((q) => ({ ...q, kolor: new THREE.Color(0xffffff) })));
  wypelnij(korona, punkty);
  for (const m of [pien, korona]) {
    m.castShadow = true;
    m.receiveShadow = true;
    grupa.add(m);
  }
  return { grupa, zGLB: false };
}
