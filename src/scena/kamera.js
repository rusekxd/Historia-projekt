// Kamera z OrbitControls i ograniczeniami wyliczonymi z obszaru sceny (wyspa + cieśnina + wycinek lądu):
// cel kamery nie wychodzi poza obszar, kamera nie schodzi pod wodę ani w teren.
// Widoki z płynnym przelotem (interpolacja po sferze wokół celu, z lekkim „uniesieniem” przy dalekich lotach).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OBSZAR_SCENY, WIDOKI, doWybrzeza, zWybrzeza } from './uklad.js';

const MIN_NAD_ZIEMIA = 2.5; // m nad terenem/wodą
const MARGINES_CELU = 150; // m poza prostokątem sceny
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Stan kamery w opisie sferycznym wokół celu. */
function stanZ(cel, pozycja) {
  const off = new THREE.Vector3().subVectors(pozycja, cel);
  const odl = Math.max(off.length(), 1e-3);
  return { cel: cel.clone(), odl, az: Math.atan2(off.x, off.z), el: Math.asin(THREE.MathUtils.clamp(off.y / odl, -1, 1)) };
}
function pozycjaZ(stan, out) {
  const c = Math.cos(stan.el);
  return out.set(Math.sin(stan.az) * c, Math.sin(stan.el), Math.cos(stan.az) * c).multiplyScalar(stan.odl).add(stan.cel);
}
/** Widok (azymut/elewacja w stopniach) → stan sferyczny. */
function stanWidoku(w) {
  const b = THREE.MathUtils.degToRad(w.azymut);
  // kierunek od celu do kamery w XZ: (sin b, −cos b) → az = atan2(x, z)
  return {
    cel: new THREE.Vector3(w.cel.x, w.cel.y, w.cel.z),
    odl: w.odleglosc,
    az: Math.atan2(Math.sin(b), -Math.cos(b)),
    el: THREE.MathUtils.degToRad(w.elewacja),
  };
}

/**
 * @param {HTMLElement} element  element nasłuchujący myszy (canvas)
 * @param {(x:number, z:number) => number} wysokoscTerenu
 */
export function stworzKamere(element, wysokoscTerenu) {
  const O = OBSZAR_SCENY;
  const granice = {
    uMin: O.uMin - MARGINES_CELU, uMax: O.uMax + MARGINES_CELU,
    vMin: O.vMin - MARGINES_CELU, vMax: O.vMax + MARGINES_CELU,
  };
  const przekatna = Math.hypot(O.uMax - O.uMin, O.vMax - O.vMin);

  const kamera = new THREE.PerspectiveCamera(45, 1, 1, 12000);
  const sterowanie = new OrbitControls(kamera, element);
  sterowanie.enableDamping = true;
  sterowanie.dampingFactor = 0.08;
  sterowanie.minDistance = 8;
  sterowanie.maxDistance = Math.round(przekatna * 1.05); // ok. 1550 m: cała scena w kadrze
  sterowanie.minPolarAngle = 0.08;
  sterowanie.maxPolarAngle = Math.PI * 0.46; // nie schodzimy pod horyzont/wodę
  sterowanie.screenSpacePanning = false; // przesuwanie po płaszczyźnie ziemi
  sterowanie.panSpeed = 0.9;
  sterowanie.rotateSpeed = 0.6;
  sterowanie.zoomSpeed = 1.0;

  const startowy = stanWidoku(WIDOKI.platea);
  sterowanie.target.copy(startowy.cel);
  pozycjaZ(startowy, kamera.position);
  sterowanie.update();

  let przelot = null;
  sterowanie.autoRotateSpeed = 0.35; // obrót tła (ekran tytułowy): ok. 3 min na pełny obrót
  sterowanie.addEventListener('start', () => {
    przelot = null; // użytkownik przejmuje sterowanie
    sterowanie.autoRotate = false; // pierwsza interakcja wyłącza obrót tła
  });

  function zatrzymajBezwladnosc() {
    // pola wewnętrzne OrbitControls w three r187; sprawdzane, żeby nowsza wersja nie rzuciła błędem
    if (sterowanie._sphericalDelta) sterowanie._sphericalDelta.set(0, 0, 0);
    if (sterowanie._panOffset) sterowanie._panOffset.set(0, 0, 0);
  }

  /** Przelot do stanu sferycznego. */
  function lecDoStanu(cel, czasTrwania) {
    zatrzymajBezwladnosc();
    const od = stanZ(sterowanie.target, kamera.position);
    let dAz = cel.az - od.az;
    dAz = Math.atan2(Math.sin(dAz), Math.cos(dAz)); // najkrótsza droga
    const dystans = od.cel.distanceTo(cel.cel);
    przelot = {
      t: 0,
      czas: czasTrwania,
      od,
      doo: { ...cel, az: od.az + dAz },
      uniesienie: Math.min(0.6, dystans / (od.odl + cel.odl)),
    };
  }

  /**
   * Zgodne z etapem 1: przelot do punktu `cel` z odległości `odleglosc` (zachowuje kierunek patrzenia).
   * przesuniecieY: o jaki ułamek połowy wysokości ekranu punkt ma wypaść POWYŻEJ środka kadru
   * (np. 0.25 → ok. 12% wysokości ekranu wyżej; miejsce na kartę wydarzenia u dołu). 0 = dokładnie w środku.
   */
  function lecDo(cel, odleglosc, czasTrwania = 1.4, { przesuniecieY = 0 } = {}) {
    const od = stanZ(sterowanie.target, kamera.position);
    const stan = {
      cel: cel.clone(),
      odl: THREE.MathUtils.clamp(odleglosc, sterowanie.minDistance, sterowanie.maxDistance),
      az: od.az,
      el: THREE.MathUtils.clamp(od.el, 0.5, 0.95),
    };
    if (przesuniecieY) {
      // Cel kamery przesunięty wzdłuż jej osi „w górę” w dół: obiekt wypada wyżej na ekranie.
      const s = przesuniecieY * stan.odl * Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2));
      const se = Math.sin(stan.el), ce = Math.cos(stan.el);
      // oś „w górę” kamery = (−sin el · h, cos el), h = poziomy kierunek od celu do kamery
      stan.cel.x += s * se * Math.sin(stan.az);
      stan.cel.z += s * se * Math.cos(stan.az);
      stan.cel.y -= s * ce;
    }
    lecDoStanu(stan, czasTrwania);
  }

  /**
   * Powolny automatyczny obrót kamery wokół bieżącego celu (tło ekranu tytułowego).
   * Wyłącza go pierwsza interakcja użytkownika (mysz, kółko, dotyk, klawisze) albo obrotTla(false).
   */
  function obrotTla(wlacz = true) {
    sterowanie.autoRotate = !!wlacz;
    return sterowanie.autoRotate;
  }

  /** Widok: 'calosc' | 'platea' | 'lad'. Zwraca false dla nieznanej nazwy. */
  function widok(nazwa, { czas = 2.2, natychmiast = false } = {}) {
    const w = WIDOKI[nazwa];
    if (!w) {
      console.warn(`widok: nieznany widok "${nazwa}" (dozwolone: ${Object.keys(WIDOKI).join(', ')})`);
      return false;
    }
    const s = stanWidoku(w);
    if (natychmiast) {
      przelot = null;
      zatrzymajBezwladnosc();
      sterowanie.target.copy(s.cel);
      pozycjaZ(s, kamera.position);
      sterowanie.update();
      return true;
    }
    lecDoStanu(s, czas);
    return true;
  }

  const pUV = { u: 0, v: 0 };
  const pXZ = { x: 0, z: 0 };
  function ograniczenia() {
    const t = sterowanie.target;
    doWybrzeza(t.x, t.z, pUV);
    const u = THREE.MathUtils.clamp(pUV.u, granice.uMin, granice.uMax);
    const v = THREE.MathUtils.clamp(pUV.v, granice.vMin, granice.vMax);
    if (u !== pUV.u || v !== pUV.v) {
      zWybrzeza(u, v, pXZ);
      t.x = pXZ.x;
      t.z = pXZ.z;
    }
    t.y = THREE.MathUtils.clamp(t.y, -12, 60); // lekko pod wodą dopuszczalne (kadrowanie z przesunięciem)
    const p = kamera.position;
    const minY = Math.max(0, wysokoscTerenu(p.x, p.z)) + MIN_NAD_ZIEMIA;
    if (p.y < minY) p.y = minY;
  }

  const stanTmp = { cel: new THREE.Vector3(), odl: 0, az: 0, el: 0 };

  return {
    kamera,
    sterowanie,
    granice,
    lecDo,
    widok,
    obrotTla,
    get obrotTlaWlaczony() {
      return sterowanie.autoRotate;
    },
    /** Aktualna odległość kamery od celu. */
    get odleglosc() {
      return kamera.position.distanceTo(sterowanie.target);
    },
    aktualizuj(dt) {
      if (przelot) {
        // W trakcie przelotu bez sterowanie.update(): sami ustawiamy pozycję i kierunek patrzenia.
        przelot.t = Math.min(1, przelot.t + dt / przelot.czas);
        const k = easeInOut(przelot.t);
        const { od, doo } = przelot;
        stanTmp.cel.lerpVectors(od.cel, doo.cel, k);
        stanTmp.odl = Math.exp(Math.log(od.odl) + (Math.log(doo.odl) - Math.log(od.odl)) * k) *
          (1 + przelot.uniesienie * Math.sin(Math.PI * k));
        stanTmp.az = od.az + (doo.az - od.az) * k;
        stanTmp.el = od.el + (doo.el - od.el) * k;
        sterowanie.target.copy(stanTmp.cel);
        pozycjaZ(stanTmp, kamera.position);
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
