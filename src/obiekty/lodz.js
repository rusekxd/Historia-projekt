// Mała łódź z brył kursująca przez cieśninę (zatoczka Platei ↔ port na lądzie). Dziób w stronę +X.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PALETA } from '../scena/paleta.js';

function stworzModel() {
  const mat = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
  const kadlub = new THREE.BoxGeometry(6, 0.9, 1.8, 6, 1, 1);
  const pos = kadlub.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const u = x / 3;
    const zw = Math.max(0.05, Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.2)));
    pos.setZ(i, pos.getZ(i) * zw * (y < 0 ? 0.5 : 1));
    pos.setY(i, y + (y > 0 ? 0.25 * u * u : 0.3 * Math.abs(u) ** 3));
  }
  kadlub.computeVertexNormals();
  kadlub.translate(0, 0.25, 0);
  const grupa = new THREE.Group();
  const k = new THREE.Mesh(kadlub, mat(PALETA.drewno));
  const maszt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 5), mat(PALETA.drewnoCiemne));
  maszt.position.set(0.6, 2.4, 0);
  const zagielGeo = new THREE.PlaneGeometry(2.6, 2.2, 2, 2);
  const zp = zagielGeo.attributes.position;
  for (let i = 0; i < zp.count; i++) zp.setZ(i, 0.25 * (1 - (zp.getX(i) / 1.3) ** 2));
  zagielGeo.rotateY(Math.PI / 2);
  zagielGeo.computeVertexNormals();
  const zagiel = new THREE.Mesh(zagielGeo, new THREE.MeshLambertMaterial({ color: PALETA.zagiel, side: THREE.DoubleSide, flatShading: true }));
  zagiel.position.set(0.75, 2.8, 0);
  const lawki = mergeGeometries([0, 1].map((i) => new THREE.BoxGeometry(0.25, 0.08, 1.4).translate(-1 + i * 1.6, 0.55, 0)));
  const l = new THREE.Mesh(lawki, mat(PALETA.drewnoCiemne));
  for (const m of [k, maszt, zagiel, l]) {
    m.castShadow = true;
    m.receiveShadow = true;
    grupa.add(m);
  }
  return grupa;
}

/**
 * @param {THREE.Vector3[]} trasa  punkty trasy (y ignorowane), łódź pływa tam i z powrotem
 */
export function stworzLodz(trasa) {
  const grupa = new THREE.Group();
  grupa.name = 'lodz';
  const kolysanie = new THREE.Group();
  kolysanie.add(stworzModel());
  grupa.add(kolysanie);

  const krzywa = new THREE.CatmullRomCurve3(trasa.map((p) => new THREE.Vector3(p.x, 0, p.z)));
  const dlugosc = krzywa.getLength();
  const PREDKOSC = 3.2; // m/s (wiosła/żagiel)
  const POSTOJ = 7; // s na każdym końcu
  const czasRejsu = dlugosc / PREDKOSC;
  const okres = 2 * (czasRejsu + POSTOJ);
  const p = new THREE.Vector3(), t = new THREE.Vector3();
  let gY = 0, gX = 0, gZ = 0;

  function aktualizuj(czas, dt, wysokoscFali) {
    const f = czas % okres;
    let s; // 0..1 wzdłuż trasy
    let wPrzod = true;
    if (f < POSTOJ) s = 0;
    else if (f < POSTOJ + czasRejsu) s = (f - POSTOJ) / czasRejsu;
    else if (f < 2 * POSTOJ + czasRejsu) { s = 1; wPrzod = false; }
    else { s = 1 - (f - 2 * POSTOJ - czasRejsu) / czasRejsu; wPrzod = false; }
    const ss = s * s * (3 - 2 * s) * 0.15 + s * 0.85; // łagodny start i hamowanie
    krzywa.getPointAt(Math.min(1, Math.max(0, ss)), p);
    krzywa.getTangentAt(Math.min(0.999, Math.max(0.001, ss)), t);
    if (!wPrzod) t.negate();
    grupa.position.set(p.x, 0, p.z);
    grupa.rotation.y = Math.atan2(-t.z, t.x);
    // kołysanie na falach
    const h = wysokoscFali(p.x, p.z);
    const hD = wysokoscFali(p.x + t.x * 2.5, p.z + t.z * 2.5);
    const k = 1 - Math.exp(-dt * 3);
    gY += (h - gY) * k;
    gZ += (Math.atan2(hD - h, 2.5) * 0.8 - gZ) * k;
    gX += (Math.sin(czas * 1.3) * 0.04 - gX) * k;
    kolysanie.position.y = gY;
    kolysanie.rotation.z = gZ;
    kolysanie.rotation.x = gX;
  }
  return { grupa, aktualizuj };
}
