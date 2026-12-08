// Kamera z OrbitControls i ograniczeniami (nie pod wodę, nie w ziemię, nie za daleko od wyspy).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const GRANICE_CELU = { minX: -65, maxX: 65, minZ: -55, maxZ: 55, minY: 0, maxY: 12 };
const MIN_NAD_ZIEMIA = 2.5; // m nad terenem/wodą

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * @param {HTMLElement} element  element nasłuchujący myszy (canvas)
 * @param {(x:number, z:number) => number} wysokoscTerenu
 */
export function stworzKamere(element, wysokoscTerenu) {
  const kamera = new THREE.PerspectiveCamera(45, 1, 0.5, 3000);
  // Widok startowy: z morza od południowego wschodu na dom, plażę i statek.
  kamera.position.set(46, 24, 66);

  const sterowanie = new OrbitControls(kamera, element);
  sterowanie.target.set(0, 1.5, 12);
  sterowanie.enableDamping = true;
  sterowanie.dampingFactor = 0.08;
  sterowanie.minDistance = 12;
  sterowanie.maxDistance = 170;
  sterowanie.minPolarAngle = 0.12;
  sterowanie.maxPolarAngle = Math.PI * 0.45; // nie schodzimy pod horyzont/wodę
  sterowanie.screenSpacePanning = false; // przesuwanie po płaszczyźnie ziemi
  sterowanie.panSpeed = 0.8;
  sterowanie.rotateSpeed = 0.6;
  sterowanie.zoomSpeed = 0.9;
  sterowanie.update();

  // Płynny przelot kamery (pokazObiekt).
  let przelot = null;
  sterowanie.addEventListener('start', () => {
    przelot = null; // użytkownik przejmuje sterowanie
  });

  /** Przelot do punktu `cel` z kamerą w odległości `odleglosc` (zachowuje kierunek patrzenia). */
  function lecDo(cel, odleglosc, czasTrwania = 1.4) {
    const kier = new THREE.Vector3().subVectors(kamera.position, sterowanie.target).normalize();
    // Utrzymaj przyjemny kąt z góry (ok. 30–55° nad horyzontem).
    const pozioma = Math.hypot(kier.x, kier.z) || 1;
    const katPion = THREE.MathUtils.clamp(Math.atan2(kier.y, pozioma), 0.5, 0.95);
    const kx = kier.x / pozioma, kz = kier.z / pozioma;
    kier.set(kx * Math.cos(katPion), Math.sin(katPion), kz * Math.cos(katPion));
    const d = THREE.MathUtils.clamp(odleglosc, sterowanie.minDistance, sterowanie.maxDistance);
    // Wygaś bezwładność po ostatnim ruchu myszą, żeby nie „dopchnęła” kamery po przelocie.
    // (pola wewnętrzne OrbitControls w three r187; sprawdzane, żeby nowsza wersja nie rzuciła błędem)
    if (sterowanie._sphericalDelta) sterowanie._sphericalDelta.set(0, 0, 0);
    if (sterowanie._panOffset) sterowanie._panOffset.set(0, 0, 0);
    przelot = {
      t: 0,
      czas: czasTrwania,
      celOd: sterowanie.target.clone(),
      celDo: cel.clone(),
      kamOd: kamera.position.clone(),
      kamDo: cel.clone().addScaledVector(kier, d),
    };
  }

  function ograniczenia() {
    const t = sterowanie.target;
    t.x = THREE.MathUtils.clamp(t.x, GRANICE_CELU.minX, GRANICE_CELU.maxX);
    t.z = THREE.MathUtils.clamp(t.z, GRANICE_CELU.minZ, GRANICE_CELU.maxZ);
    t.y = THREE.MathUtils.clamp(t.y, GRANICE_CELU.minY, GRANICE_CELU.maxY);
    const p = kamera.position;
    const minY = Math.max(0, wysokoscTerenu(p.x, p.z)) + MIN_NAD_ZIEMIA;
    if (p.y < minY) p.y = minY;
  }

  return {
    kamera,
    sterowanie,
    lecDo,
    aktualizuj(dt) {
      if (przelot) {
        // W trakcie przelotu bez sterowanie.update(): sami ustawiamy pozycję i kierunek patrzenia.
        przelot.t = Math.min(1, przelot.t + dt / przelot.czas);
        const k = easeInOut(przelot.t);
        sterowanie.target.lerpVectors(przelot.celOd, przelot.celDo, k);
        kamera.position.lerpVectors(przelot.kamOd, przelot.kamDo, k);
        ograniczenia();
        kamera.lookAt(sterowanie.target);
        if (przelot.t >= 1) {
          przelot = null;
          sterowanie.update(); // jedno uzgodnienie stanu sterowania po przelocie
        }
        return;
      }
      sterowanie.update(dt);
      ograniczenia();
    },
    ustawProporcje(szer, wys) {
      kamera.aspect = szer / Math.max(1, wys);
      kamera.updateProjectionMatrix();
    },
  };
}
