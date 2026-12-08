// Ptaki morskie krążące nad wyspą: jedna siatka instancjonowana, skrzydła „machają” przez skalowanie w pionie.
import * as THREE from 'three';
import { losowy } from '../scena/szum.js';

function geometriaPtaka() {
  // Skrzydła w kształcie litery V (końce uniesione) + krótki tułów. Dziób w stronę +X.
  const p = [
    // lewe skrzydło
    0.25, 0, 0, -0.25, 0, 0, 0.0, 0.35, 1.0,
    // prawe skrzydło
    -0.25, 0, 0, 0.25, 0, 0, 0.0, 0.35, -1.0,
    // tułów (dwa trójkąty)
    0.55, 0, 0, -0.5, 0, 0.08, -0.5, 0, -0.08,
    0.55, 0, 0, -0.5, 0.06, 0, -0.5, 0, 0.08,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * @param {{x:number, z:number}} srodek  środek krążenia
 * @param {number} liczba
 */
export function stworzPtaki(srodek, liczba = 14) {
  const los = losowy(77);
  const mat = new THREE.MeshLambertMaterial({ color: 0xf2f2ee, side: THREE.DoubleSide, flatShading: true });
  const mesh = new THREE.InstancedMesh(geometriaPtaka(), mat, liczba);
  mesh.name = 'ptaki';
  mesh.frustumCulled = false;
  const ptaki = [];
  for (let i = 0; i < liczba; i++) {
    ptaki.push({
      r: 50 + los() * 200,
      faza: los() * Math.PI * 2,
      w: (0.08 + los() * 0.08) * (los() < 0.3 ? -1 : 1),
      wys: 22 + los() * 26,
      sx: srodek.x + (los() - 0.5) * 160,
      sz: srodek.z + (los() - 0.5) * 120,
      mach: 6 + los() * 3,
      skala: 0.9 + los() * 0.5,
    });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const e = new THREE.Euler();
  function aktualizuj(czas) {
    ptaki.forEach((p, i) => {
      const k = p.faza + czas * p.w;
      v.set(p.sx + Math.cos(k) * p.r, p.wys + Math.sin(czas * 0.4 + p.faza) * 3, p.sz + Math.sin(k) * p.r);
      // kierunek lotu: styczna do okręgu; lekki przechył do środka
      const kier = Math.atan2(-Math.cos(k) * Math.sign(p.w), -Math.sin(k) * Math.sign(p.w));
      e.set(0.25 * Math.sign(p.w), kier, 0, 'YXZ');
      q.setFromEuler(e);
      const mach = Math.sin(czas * p.mach + p.faza);
      // szybowanie przez część czasu: skrzydła prawie nieruchome
      const szybuje = Math.sin(czas * 0.5 + p.faza * 3) > 0.2;
      s.set(p.skala * 1.4, p.skala * (szybuje ? 0.35 : 0.2 + mach * 0.9), p.skala * 1.4);
      m.compose(v, q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  aktualizuj(0);
  return { mesh, aktualizuj };
}
