// Statek osadników. Jeśli jest assets/modele/statek.glb, używamy modelu; w przeciwnym razie
// kształt zastępczy z brył: kadłub, taran, rufa, maszt, kwadratowy żagiel i wiosła. Dziób w stronę +X.
import * as THREE from 'three';
import { PALETA } from '../scena/paleta.js';
import { wczytajModel, dopasujModel } from './modele.js';
import { scalWgMaterialu } from './scal.js';

const DLUGOSC = 20; // m
// false = zawsze kształt zastępczy (np. gdy model GLB nie pasuje do epoki).
// false: statek.glb to łódź wikingów (anachronizm); własny statek grecki z brył wygląda wierniej.
const UZYJ_MODELU_GLB = false;
const POL = 9; // połowa długości kadłuba (bez taranu i ozdoby rufy)
const SZER = 3.6;

const mat = (color, opcje = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...opcje });

/** Szerokość kadłuba (połowa) w miejscu u ∈ [-1, 1] wzdłuż długości. */
function polSzerokosci(u) {
  return (SZER / 2) * Math.max(0.03, Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.4)));
}

function stworzKadlub(M) {
  const geo = new THREE.BoxGeometry(POL * 2, 1.8, SZER, 20, 2, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const u = x / POL;
    const gora = y > 0.01;
    const dol = y < -0.01;
    z = (z / (SZER / 2)) * polSzerokosci(u);
    if (dol) z *= 0.45; // wąska stępka
    if (gora) {
      y += 0.45 * u * u; // wznios burt ku końcom
      if (u < -0.55) y += 1.1 * ((-u - 0.55) / 0.45) ** 2; // wysoka rufa
    } else {
      y += 0.7 * Math.abs(u) ** 3; // dno wychodzi z wody na końcach
      if (!dol) y += 0.15 * Math.abs(u) ** 2;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.translate(0, 0.2, 0); // linia wody ok. 0.7 m nad dnem
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, M.kadlub);
}

function walecMiedzy(a, b, r, material) {
  const dl = a.distanceTo(b);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dl, 5), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return mesh;
}

function stworzZagiel(M) {
  const szer = 7.4;
  const wys = 5.2;
  const geo = new THREE.PlaneGeometry(szer, wys, 6, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i); // → oś Z statku
    const py = pos.getY(i);
    const wybrzuszenie = 0.7 * (1 - (px / (szer / 2)) ** 2) * (1 - 0.4 * (py / (wys / 2)) ** 2);
    pos.setXYZ(i, wybrzuszenie, py, px);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, M.zagiel);
}

/** Kształt zastępczy statku (grecka galera handlowo-wiosłowa, ok. 20 m). */
export function stworzStatekZastepczy() {
  const M = {
    kadlub: mat(PALETA.drewno),
    ciemne: mat(PALETA.drewnoCiemne),
    poklad: mat(0x9a7650),
    braz: mat(0x9a7a45),
    zagiel: mat(PALETA.zagiel, { side: THREE.DoubleSide }),
    lina: mat(0x8a7a60),
    biel: mat(0xf2ede2),
    czern: mat(0x1d1a18),
    amfora: mat(0xb8693f),
  };
  const statek = new THREE.Group();
  statek.name = 'statek-zastepczy';

  statek.add(stworzKadlub(M));

  // Pokład.
  const poklad = new THREE.Mesh(new THREE.BoxGeometry(11, 0.1, 2.5), M.poklad);
  poklad.position.set(0, 1.12, 0);
  statek.add(poklad);

  // Taran na dziobie i słupek dziobowy.
  const taran = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 6), M.braz);
  taran.rotation.z = -Math.PI / 2;
  taran.position.set(POL + 0.7, -0.25, 0);
  statek.add(taran);
  const dziob = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0, 0.25), M.ciemne);
  dziob.position.set(POL - 0.1, 1.9, 0);
  dziob.rotation.z = -0.35;
  statek.add(dziob);

  // Zakrzywiona ozdoba rufy (aphlaston).
  const rufa = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.16, 5, 10, Math.PI * 1.1), M.ciemne);
  rufa.position.set(-POL - 0.1, 2.75, 0);
  rufa.rotation.z = Math.PI * 0.05;
  statek.add(rufa);

  // Oczy na dziobie (malowane oko, typowe dla greckich statków), ułożone stycznie do burty:
  // środek odcinka kadłuba między wierzchołkami x = 6.3 i 7.2 (siatka co 0.9 m), więc burta jest tam płaska.
  const x1 = 6.3, x2 = 7.2;
  const w1 = polSzerokosci(x1 / POL), w2 = polSzerokosci(x2 / POL);
  const nachylenie = (w2 - w1) / (x2 - x1); // dz/dx burty (ujemne: kadłub zwęża się ku dziobowi)
  const xOka = (x1 + x2) / 2;
  const zOka = (w1 + w2) / 2;
  const geoBialko = new THREE.CircleGeometry(0.3, 10);
  const geoZrenica = new THREE.CircleGeometry(0.14, 8);
  for (const s of [-1, 1]) {
    const normalna = new THREE.Vector3(-nachylenie, 0, s).normalize(); // na zewnątrz burty
    const obrot = Math.atan2(normalna.x, normalna.z);
    const srodek = new THREE.Vector3(xOka, 0.75, s * zOka);
    const bialko = new THREE.Mesh(geoBialko, M.biel);
    bialko.position.copy(srodek).addScaledVector(normalna, 0.025);
    bialko.rotation.y = obrot;
    const zrenica = new THREE.Mesh(geoZrenica, M.czern);
    const wzdluz = new THREE.Vector3(1, 0, s * nachylenie).normalize(); // styczna, w stronę dziobu
    zrenica.position.copy(srodek).addScaledVector(normalna, 0.04).addScaledVector(wzdluz, 0.06);
    zrenica.rotation.y = obrot;
    statek.add(bialko, zrenica);
  }

  // Dwa wiosła sterowe (pedalia) przy rufie, po obu burtach, na poprzecznej belce.
  const xSter = -7.0;
  const wSter = polSzerokosci(xSter / POL);
  const belka = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, wSter * 2 + 0.8), M.ciemne);
  belka.position.set(xSter, 2.05, 0);
  statek.add(belka);
  for (const s of [-1, 1]) {
    const gora = new THREE.Vector3(xSter, 2.3, s * (wSter + 0.3));
    const dol = new THREE.Vector3(xSter - 1.9, -0.8, s * (wSter + 0.55));
    const trzon = walecMiedzy(gora, dol, 0.09, M.ciemne);
    statek.add(trzon);
    const pioro = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.09), M.ciemne);
    pioro.quaternion.copy(trzon.quaternion);
    pioro.position.copy(dol).addScaledVector(gora.clone().sub(dol).normalize(), 0.6);
    statek.add(pioro);
  }

  // Maszt, reja, żagiel, liny.
  const xMasztu = 0.6;
  const maszt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 9.5, 6), M.ciemne);
  maszt.position.set(xMasztu, 1.1 + 4.75, 0);
  statek.add(maszt);
  const reja = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8.2, 5), M.ciemne);
  reja.rotation.x = Math.PI / 2;
  reja.position.set(xMasztu + 0.15, 9.4, 0);
  statek.add(reja);
  const zagiel = stworzZagiel(M);
  zagiel.position.set(xMasztu + 0.2, 9.3 - 2.6, 0);
  statek.add(zagiel);
  const szczyt = new THREE.Vector3(xMasztu, 10.5, 0);
  statek.add(walecMiedzy(szczyt, new THREE.Vector3(POL - 0.2, 2.2, 0), 0.05, M.lina));
  statek.add(walecMiedzy(szczyt, new THREE.Vector3(-POL + 0.8, 2.4, 0), 0.05, M.lina));

  // Wiosła: jeden InstancedMesh (12 na burtę), pióra płaskie.
  const naBurte = 12;
  const geoW = new THREE.CylinderGeometry(0.07, 0.07, 4.6, 5);
  geoW.translate(0, 2.3 - 0.8, 0); // oś obrotu przy dulce
  const wiosla = new THREE.InstancedMesh(geoW, M.kadlub, naBurte * 2);
  const geoP = new THREE.BoxGeometry(0.08, 0.95, 0.38);
  geoP.translate(0, 4.6 - 0.8 - 0.3, 0);
  const piora = new THREE.InstancedMesh(geoP, M.ciemne, naBurte * 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const jeden = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  let i = 0;
  for (const s of [-1, 1]) {
    const kier = new THREE.Vector3(0, -0.42, s).normalize();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), kier);
    for (let k = 0; k < naBurte; k++) {
      const x = -5.8 + (k * 11.6) / (naBurte - 1);
      p.set(x, 0.95 + 0.45 * (x / POL) ** 2, s * (polSzerokosci(x / POL) + 0.02));
      m.compose(p, q, jeden);
      wiosla.setMatrixAt(i, m);
      piora.setMatrixAt(i, m);
      i++;
    }
  }
  statek.add(wiosla, piora);

  // Ładunek: amfory i skrzynie na pokładzie (zapasy osadników).
  const profil = [[0, 0], [0.1, 0.02], [0.2, 0.22], [0.23, 0.48], [0.17, 0.7], [0.07, 0.82], [0.1, 0.9]].map(
    ([x, y]) => new THREE.Vector2(x, y)
  );
  const geoA = new THREE.LatheGeometry(profil, 6);
  const amfory = new THREE.InstancedMesh(geoA, M.amfora, 8);
  for (let a = 0; a < 8; a++) {
    p.set(-3.5 + (a % 4) * 0.55, 1.17, -0.4 + Math.floor(a / 4) * 0.6);
    m.compose(p, new THREE.Quaternion(), jeden);
    amfory.setMatrixAt(a, m);
  }
  statek.add(amfory);
  const skrzynia = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 1.0), M.poklad);
  skrzynia.position.set(3.2, 1.52, 0.2);
  statek.add(skrzynia);

  statek.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return statek;
}

/**
 * Tworzy statek: model GLB (jeśli jest) albo kształt zastępczy.
 * Zwraca { grupa, model, zGLB, aktualizuj(dt, wysokoscFali) }.
 * `grupa` ustawiasz (pozycja X/Z, obrót Y) – kołysanie działa na wewnętrznej grupie.
 */
export async function stworzStatek() {
  const grupa = new THREE.Group();
  grupa.name = 'statek';
  const kolysanie = new THREE.Group();
  grupa.add(kolysanie);

  let model = null;
  let zGLB = false;
  try {
    const glb = UZYJ_MODELU_GLB ? await wczytajModel('statek') : null;
    if (glb) {
      model = dopasujModel(glb, { dlugosc: DLUGOSC, spod: -0.8, wzdluzX: true });
      zGLB = true;
    }
  } catch (blad) {
    console.warn('Nie udało się przygotować statek.glb, używam kształtu zastępczego.', blad);
  }
  if (!model) model = scalWgMaterialu(stworzStatekZastepczy()); // ok. 9 siatek zamiast 23
  kolysanie.add(model);

  const tmp = new THREE.Vector3();
  const pkt = (lx, lz) => tmp.set(lx, 0, lz).applyMatrix4(grupa.matrixWorld);
  let gladkieY = 0, gladkiPrzechyl = 0, gladkiPrzeglebienie = 0;

  return {
    grupa,
    model,
    zGLB,
    /** Kołysanie zgodne z falami. `wysokoscFali(x, z)` pochodzi z morza. */
    aktualizuj(dt, wysokoscFali) {
      grupa.updateMatrixWorld();
      const h = (lx, lz) => {
        const p = pkt(lx, lz);
        return wysokoscFali(p.x, p.z);
      };
      const hDziob = h(7, 0), hRufa = h(-7, 0), hL = h(0, -1.8), hP = h(0, 1.8);
      const yCel = (hDziob + hRufa + hL + hP) / 4;
      const przeglebienieCel = Math.atan2(hDziob - hRufa, 14) * 0.8;
      const przechylCel = Math.atan2(hL - hP, 3.6) * 0.5;
      const k = 1 - Math.exp(-dt * 3);
      gladkieY += (yCel - gladkieY) * k;
      gladkiPrzechyl += (przechylCel - gladkiPrzechyl) * k;
      gladkiPrzeglebienie += (przeglebienieCel - gladkiPrzeglebienie) * k;
      kolysanie.position.y = gladkieY;
      kolysanie.rotation.z = gladkiPrzeglebienie;
      kolysanie.rotation.x = gladkiPrzechyl;
    },
  };
}
