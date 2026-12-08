// Grecki dom z brył (VII w. p.n.e., prosty dom osadnika): bielone ściany, dach z terakoty,
// dziedziniec z murkiem od frontu. Wymiary w metrach, front (drzwi) w stronę +Z.
// Wydajność: wszystkie części scalone w jedną geometrię na materiał (ok. 9 wywołań rysowania na dom),
// a geometrie i materiały są współdzielone przez kolejne wywołania stworzDom().
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETA } from '../scena/paleta.js';

const SZER = 6; // X
const GLEB = 5; // Z
const WYS_SCIAN = 2.8;
const COKOL = 0.4;
const SPADEK = 0.9; // wysokość szczytu dachu nad ścianami
const OKAP = 0.35; // wysunięcie dachu

let MAT = null;
function materialy() {
  if (MAT) return MAT;
  const m = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  MAT = {
    sciany: m(PALETA.sciany),
    murek: m(0xc9a47c), // ciepły, ciemniejszy od piasku plaży (#e8d5a3), żeby się nie zlewał
    cokol: m(PALETA.cokol),
    dach: m(PALETA.dachowka),
    dachCiemny: m(0x9a4430),
    drewno: m(PALETA.drewno),
    ciemne: m(0x3a2e26),
    klepisko: m(0xd2bf97),
    amfora: m(0xb8693f),
  };
  return MAT;
}

/** Zbiera części domu pogrupowane według materiału, potem scala je w jedną geometrię na materiał. */
class Kolektor {
  constructor() {
    this.czesci = new Map(); // nazwa materiału → BufferGeometry[]
  }
  dodaj(nazwaMat, geo, pozycja = null, obrot = null, skala = null) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.clearGroups();
    for (const nazwa of Object.keys(g.attributes)) {
      if (nazwa !== 'position' && nazwa !== 'normal') g.deleteAttribute(nazwa);
    }
    const m = new THREE.Matrix4().compose(
      pozycja ?? new THREE.Vector3(),
      obrot ?? new THREE.Quaternion(),
      skala ?? new THREE.Vector3(1, 1, 1)
    );
    g.applyMatrix4(m);
    if (!this.czesci.has(nazwaMat)) this.czesci.set(nazwaMat, []);
    this.czesci.get(nazwaMat).push(g);
  }
  pudelko(nazwaMat, sx, sy, sz, x, y, z) {
    this.dodaj(nazwaMat, new THREE.BoxGeometry(sx, sy, sz), new THREE.Vector3(x, y, z));
  }
  scal() {
    const wynik = new Map();
    for (const [nazwa, lista] of this.czesci) {
      const g = mergeGeometries(lista);
      g.computeBoundingBox();
      g.computeBoundingSphere();
      wynik.set(nazwa, g);
      lista.forEach((x) => x.dispose());
    }
    return wynik;
  }
}

function szczyt(K) {
  // Trójkątny szczyt (graniastosłup) między ścianami a dachem.
  const ksztalt = new THREE.Shape();
  ksztalt.moveTo(-SZER / 2, 0);
  ksztalt.lineTo(SZER / 2, 0);
  ksztalt.lineTo(0, SPADEK);
  ksztalt.closePath();
  const geo = new THREE.ExtrudeGeometry(ksztalt, { depth: GLEB, bevelEnabled: false });
  K.dodaj('sciany', geo, new THREE.Vector3(0, COKOL + WYS_SCIAN, -GLEB / 2));
}

function dach(K) {
  const yGora = COKOL + WYS_SCIAN;
  const kat = Math.atan2(SPADEK, SZER / 2);
  const bieg = SZER / 2 + OKAP;
  const dlug = bieg / Math.cos(kat);
  const grub = 0.14;
  const dlZ = GLEB + OKAP * 2;
  const os = new THREE.Vector3(0, 0, 1);
  const geoPolac = new THREE.BoxGeometry(dlug, grub, dlZ);
  const geoGasior = new THREE.BoxGeometry(dlug, 0.1, 0.16);
  const rzedy = 7;

  for (const strona of [-1, 1]) {
    const q = new THREE.Quaternion().setFromAxisAngle(os, -strona * kat);
    const sx = (strona * bieg) / 2;
    const yPolaci = yGora + SPADEK - (bieg / 2) * Math.tan(kat);
    K.dodaj('dach', geoPolac, new THREE.Vector3(sx, yPolaci + grub / 2 + 0.02, 0), q);
    // Rzędy gąsiorów (kalyptery) na połaci.
    for (let r = 0; r < rzedy; r++) {
      const z = -dlZ / 2 + 0.35 + (r * (dlZ - 0.7)) / (rzedy - 1);
      K.dodaj('dachCiemny', geoGasior, new THREE.Vector3(sx, yPolaci + grub + 0.07, z), q);
    }
  }
  // Kalenica.
  K.pudelko('dachCiemny', 0.26, 0.2, dlZ, 0, yGora + SPADEK + 0.17, 0);
}

function amfora(K, x, y, z, skala = 1) {
  const profil = [
    [0.0, 0.0], [0.12, 0.02], [0.24, 0.25], [0.28, 0.55], [0.22, 0.8], [0.09, 0.95], [0.08, 1.1], [0.12, 1.14],
  ].map(([px, py]) => new THREE.Vector2(px, py));
  K.dodaj('amfora', new THREE.LatheGeometry(profil, 7), new THREE.Vector3(x, y, z), null,
    new THREE.Vector3(skala, skala, skala));
}

let GEOMETRIE = null; // nazwa materiału → scalona geometria (wspólna dla wszystkich domów)

function zbudujGeometrie() {
  const K = new Kolektor();

  // Kamienny cokół i ściany.
  K.pudelko('cokol', SZER + 0.3, COKOL, GLEB + 0.3, 0, COKOL / 2, 0);
  K.pudelko('sciany', SZER, WYS_SCIAN, GLEB, 0, COKOL + WYS_SCIAN / 2, 0);
  szczyt(K);
  dach(K);

  // Drzwi z nadprożem (front, +Z).
  const zFront = GLEB / 2;
  K.pudelko('drewno', 1.1, 2.0, 0.12, 0, COKOL + 1.0, zFront + 0.03);
  K.pudelko('cokol', 1.5, 0.22, 0.25, 0, COKOL + 2.1, zFront + 0.05);
  // Małe okienka (otwory z ciemnym wnętrzem).
  for (const x of [-1.9, 1.9]) K.pudelko('ciemne', 0.55, 0.45, 0.08, x, COKOL + 2.05, zFront + 0.02);
  for (const s of [-1, 1]) K.pudelko('ciemne', 0.08, 0.45, 0.55, s * (SZER / 2 + 0.02), COKOL + 2.05, -0.8);

  // Dziedziniec przed domem: klepisko i murek z bramką.
  const dzG = 4.2;
  const dzS = SZER + 0.6;
  const zD0 = zFront + 0.1;
  const zD1 = zD0 + dzG;
  const murW = 1.3;
  const murT = 0.35;
  K.pudelko('klepisko', dzS, 0.12, dzG, 0, 0.06, (zD0 + zD1) / 2);
  for (const s of [-1, 1]) {
    K.pudelko('murek', murT, murW, dzG, s * (dzS / 2 - murT / 2), murW / 2, (zD0 + zD1) / 2);
  }
  const brama = 1.4;
  const odcinek = (dzS - brama) / 2;
  for (const s of [-1, 1]) {
    K.pudelko('murek', odcinek, murW, murT, s * (brama / 2 + odcinek / 2), murW / 2, zD1 - murT / 2);
    // Słupki bramy.
    K.pudelko('cokol', 0.45, murW + 0.25, 0.45, s * (brama / 2 + 0.22), (murW + 0.25) / 2, zD1 - murT / 2);
  }

  // Wyposażenie dziedzińca: amfory i kamienny ołtarzyk domowy.
  amfora(K, -2.4, 0.12, zD0 + 0.6);
  amfora(K, -1.8, 0.12, zD0 + 0.5, 0.85);
  K.pudelko('cokol', 0.7, 0.8, 0.7, 2.0, 0.52, zD0 + 2.2);

  return K.scal();
}

/**
 * Tworzy dom. Zwraca THREE.Group z początkiem w środku podstawy budynku (na poziomie gruntu).
 * Dom z dziedzińcem zajmuje ok. 6.7 × 9.5 m. Każde wywołanie daje nową grupę,
 * ale geometrie i materiały są wspólne (podświetlenie klonuje materiał tylko na czas podświetlenia).
 */
export function stworzDom() {
  const M = materialy();
  if (!GEOMETRIE) GEOMETRIE = zbudujGeometrie();
  const dom = new THREE.Group();
  dom.name = 'dom';
  for (const [nazwa, geo] of GEOMETRIE) {
    const mesh = new THREE.Mesh(geo, M[nazwa]);
    mesh.name = `dom-${nazwa}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    dom.add(mesh);
  }
  return dom;
}
