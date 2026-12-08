// Drzewa oliwne z brył, instancjonowane (2 wywołania rysowania na wszystkie drzewa).
// Model drzewo-oliwne.glb celowo nieużywany: ciemny, cięższy i gorzej czytelny na rzutniku.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETA } from '../scena/paleta.js';
import { losowy } from '../scena/szum.js';

function geometriaPnia() {
  // Dwa pochylone odcinki: skręcony, niski pień oliwki.
  const dol = new THREE.CylinderGeometry(0.22, 0.34, 1.4, 6);
  dol.rotateZ(0.15);
  dol.translate(-0.1, 0.7, 0);
  const gora = new THREE.CylinderGeometry(0.14, 0.22, 1.3, 5);
  gora.rotateZ(-0.3);
  gora.rotateY(0.6);
  gora.translate(0.12, 1.85, 0.05);
  const konar = new THREE.CylinderGeometry(0.08, 0.13, 1.1, 5);
  konar.rotateX(0.7);
  konar.translate(-0.15, 1.75, 0.35);
  return mergeGeometries([dol.toNonIndexed(), gora.toNonIndexed(), konar.toNonIndexed()]);
}

function geometriaKorony() {
  // Kilka spłaszczonych brył: luźna, szarozielona korona.
  const los = losowy(77);
  const czesci = [];
  const kepy = [
    [0, 3.0, 0, 1.35],
    [0.9, 2.7, 0.4, 1.0],
    [-0.8, 2.8, -0.3, 1.05],
    [0.2, 2.6, -0.95, 0.9],
    [-0.3, 3.5, 0.5, 0.85],
  ];
  for (const [x, y, z, r] of kepy) {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(1, 0.7 + los() * 0.15, 1);
    g.rotateY(los() * Math.PI);
    g.translate(x, y, z);
    czesci.push(g);
  }
  return mergeGeometries(czesci);
}

/**
 * Stawia drzewa oliwne w podanych miejscach.
 * @param {{x:number, z:number}[]} miejsca
 * @param {(x:number, z:number) => number} wysokoscTerenu
 * @returns {{grupa: THREE.Group, zGLB: boolean}}
 */
export function stworzDrzewaOliwne(miejsca, wysokoscTerenu) {
  const grupa = new THREE.Group();
  grupa.name = 'drzewa-oliwne';
  const los = losowy(5);

  const pien = new THREE.InstancedMesh(
    geometriaPnia(),
    new THREE.MeshLambertMaterial({ color: PALETA.oliwkaPien, flatShading: true }),
    miejsca.length
  );
  const korona = new THREE.InstancedMesh(
    geometriaKorony(),
    new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }),
    miejsca.length
  );
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  const kol = new THREE.Color();
  const kolA = new THREE.Color(PALETA.oliwkaLiscie);
  const kolB = new THREE.Color(0x96a070);
  miejsca.forEach((m, i) => {
    const sk = 0.85 + los() * 0.35;
    s.set(sk, sk * (0.9 + los() * 0.2), sk);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), los() * Math.PI * 2);
    p.set(m.x, wysokoscTerenu(m.x, m.z) - 0.1, m.z);
    m4.compose(p, q, s);
    pien.setMatrixAt(i, m4);
    korona.setMatrixAt(i, m4);
    kol.copy(kolA).lerp(kolB, los() * 0.5);
    korona.setColorAt(i, kol);
  });
  for (const mesh of [pien, korona]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grupa.add(mesh);
  }
  return { grupa, zGLB: false };
}
