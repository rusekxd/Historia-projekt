// Wczytywanie modeli GLB z assets/modele/. Brak pliku (albo błąd pliku) → null, bez wyjątku.
// W wersji do oddania Vite osadza pliki jako base64 (vite.config.js), więc działa też z file://.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as klonujSzkielet } from 'three/examples/jsm/utils/SkeletonUtils.js';

const pliki = import.meta.glob('../../assets/modele/*.glb', { eager: true, query: '?url', import: 'default' });

// Do testów: ?bezModeli w adresie wyłącza modele GLB (widać kształty zastępcze).
const BEZ_MODELI = typeof location !== 'undefined' && new URLSearchParams(location.search).has('bezModeli');

// Bez dekoderów Meshopt/Draco (WASM bywa blokowany na szkolnych komputerach): modele muszą być bez kompresji.
const loader = new GLTFLoader();

const pamiec = new Map(); // nazwa → Promise<gltf | null>

function urlModelu(nazwa) {
  const plik = nazwa.endsWith('.glb') ? nazwa : `${nazwa}.glb`;
  return pliki[`../../assets/modele/${plik}`] ?? null;
}

/** Czy plik modelu jest dostępny (bez wczytywania). */
export function czyJestModel(nazwa) {
  return urlModelu(nazwa) !== null;
}

/** Lista dostępnych modeli (nazwy bez .glb). */
export function dostepneModele() {
  return Object.keys(pliki).map((k) => k.split('/').pop().replace(/\.glb$/, ''));
}

/**
 * Wczytuje model i zwraca jego sklonowaną scenę (Object3D) albo null, gdy pliku brak lub jest uszkodzony.
 * Kolejne wywołania dla tej samej nazwy korzystają z pamięci podręcznej.
 */
export async function wczytajModel(nazwa) {
  if (BEZ_MODELI) return null;
  const url = urlModelu(nazwa);
  if (!url) return null;
  if (!pamiec.has(nazwa)) {
    pamiec.set(
      nazwa,
      loader.loadAsync(url).catch((blad) => {
        console.warn(`Model ${nazwa}.glb nie wczytał się, używam kształtu zastępczego.`, blad);
        return null;
      })
    );
  }
  const gltf = await pamiec.get(nazwa);
  if (!gltf) return null;
  const kopia = klonujSzkielet(gltf.scene);
  kopia.animations = gltf.animations;
  return kopia;
}

/**
 * Dopasowuje model: skaluje tak, by najdłuższy wymiar poziomy = `dlugosc` (m),
 * wyśrodkowuje w poziomie, spód ustawia na y = `spod`. Włącza cienie.
 * Opcja `wzdluzX`: obraca model tak, by dłuższy bok leżał wzdłuż osi X.
 */
export function dopasujModel(obiekt, { dlugosc = 1, spod = 0, wzdluzX = false } = {}) {
  let pudlo = new THREE.Box3().setFromObject(obiekt);
  let rozmiar = pudlo.getSize(new THREE.Vector3());
  if (wzdluzX && rozmiar.z > rozmiar.x) {
    obiekt.rotation.y += Math.PI / 2;
    obiekt.updateMatrixWorld(true);
    pudlo = new THREE.Box3().setFromObject(obiekt);
    rozmiar = pudlo.getSize(new THREE.Vector3());
  }
  const naj = Math.max(rozmiar.x, rozmiar.z) || 1;
  const s = dlugosc / naj;
  obiekt.scale.multiplyScalar(s);
  obiekt.updateMatrixWorld(true);
  pudlo = new THREE.Box3().setFromObject(obiekt);
  const srodek = pudlo.getCenter(new THREE.Vector3());
  obiekt.position.x -= srodek.x;
  obiekt.position.z -= srodek.z;
  obiekt.position.y += spod - pudlo.min.y;

  obiekt.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      // Matowy wygląd pasujący do sceny (bez mapy otoczenia metal wychodzi prawie czarny).
      if ('metalness' in m) m.metalness = 0;
      if ('roughness' in m) m.roughness = 0.9;
      // Półprzezroczyste materiały (alphaMode BLEND) psują sortowanie z morzem: wymuś pełne krycie.
      if (m.transparent) {
        m.transparent = false;
        m.opacity = 1;
        m.depthWrite = true;
      }
      m.needsUpdate = true;
    }
  });

  // Opakowanie w grupę: pozycja/obrót grupy nie psują dopasowania.
  const grupa = new THREE.Group();
  grupa.add(obiekt);
  return grupa;
}
