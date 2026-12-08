// Główna scena próbki (etap 1): kawałek wybrzeża Platei, morze, dom osadnika, statek.
import * as THREE from 'three';
import { stworzTeren, MIEJSCE_DOMU } from './teren.js';
import { stworzMorze } from './morze.js';
import { stworzSwiatlo } from './swiatlo.js';
import { stworzKamere } from './kamera.js';
import { stworzDom } from '../obiekty/dom.js';
import { stworzStatek } from '../obiekty/statek.js';
import { stworzDrzewaOliwne } from '../obiekty/roslinnosc.js';
import { dostepneModele } from '../obiekty/modele.js';

const KOLOR_PODSWIETLENIA = new THREE.Color(0xffc861);

/**
 * Tworzy scenę w podanym kontenerze.
 * @param {HTMLElement} kontener
 * @returns {Promise<object>} API sceny (patrz koniec funkcji)
 */
export async function stworzScene(kontener) {
  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  // PCFSoftShadowMap został usunięty w three r18x (ostrzeżenie i przełączenie na PCF),
  // PCFShadowMap daje miękkie krawędzie przez shadow.radius.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  kontener.appendChild(renderer.domElement);

  const scena = new THREE.Scene();
  const swiatlo = stworzSwiatlo(scena);

  // --- Teren i morze ---
  const teren = stworzTeren();
  scena.add(teren.grupa);
  const morze = stworzMorze(teren);
  scena.add(morze.mesh);

  // --- Rejestr obiektów klikalnych (id zgodne z dane/wydarzenia.json) ---
  const obiekty = new Map();
  function zarejestruj(id, obiekt) {
    obiekt.userData.id = id;
    obiekty.set(id, obiekt);
    return obiekt;
  }

  // Dom osadnika na wyrównanym placyku.
  const dom = stworzDom();
  dom.position.set(MIEJSCE_DOMU.x, teren.wysokosc(MIEJSCE_DOMU.x, MIEJSCE_DOMU.z) - 0.05, MIEJSCE_DOMU.z);
  dom.rotation.y = 0.12;
  scena.add(zarejestruj('dom-1', dom));

  // Statek zakotwiczony blisko plaży, równolegle do brzegu.
  const statek = await stworzStatek();
  statek.grupa.position.set(17, 0, 33);
  statek.grupa.rotation.y = 0.18;
  scena.add(zarejestruj('statek', statek.grupa));

  // Drzewa oliwne przy domu (tylko na trawie).
  const kandydaci = [
    { x: -19, z: -5 }, { x: -1, z: -7 }, { x: -16, z: -12 }, { x: 1, z: 1 },
    { x: -21, z: 3 }, { x: -7, z: -12 }, { x: 4, z: -10 },
  ];
  const miejscaDrzew = kandydaci
    .filter((m) => {
      const p = teren.probka(m.x, m.z);
      return p.d > p.bw + 1.5;
    })
    .slice(0, 5);
  const drzewa = await stworzDrzewaOliwne(miejscaDrzew, teren.wysokosc);
  scena.add(drzewa.grupa);

  // --- Kamera ---
  const kam = stworzKamere(renderer.domElement, teren.wysokosc);
  const kamera = kam.kamera;

  function dopasujRozmiar() {
    const szer = kontener.clientWidth || window.innerWidth;
    const wys = kontener.clientHeight || window.innerHeight;
    renderer.setSize(szer, wys);
    kam.ustawProporcje(szer, wys);
  }
  dopasujRozmiar();
  window.addEventListener('resize', dopasujRozmiar);

  // --- Podświetlanie (pulsujący blask materiałów obiektu) ---
  const podswietlone = new Map(); // id → [{ mesh, oryginal }]

  function wylaczPodswietlenie(id) {
    const lista = podswietlone.get(id);
    if (!lista) return;
    for (const { mesh, oryginal } of lista) {
      const kopie = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      kopie.forEach((m) => m.dispose());
      mesh.material = oryginal;
    }
    podswietlone.delete(id);
  }

  /**
   * Podświetla obiekt (wlacz = true) albo gasi podświetlenie (wlacz = false).
   * podswietl(null) gasi wszystkie podświetlenia. Zwraca true, gdy obiekt istnieje.
   */
  function podswietl(id, wlacz = true) {
    if (id === null || id === undefined) {
      [...podswietlone.keys()].forEach(wylaczPodswietlenie);
      return true;
    }
    const obiekt = obiekty.get(id);
    if (!obiekt) {
      console.warn(`podswietl: brak obiektu o id "${id}"`);
      return false;
    }
    if (!wlacz) {
      wylaczPodswietlenie(id);
      return true;
    }
    if (podswietlone.has(id)) return true;
    const lista = [];
    obiekt.traverse((o) => {
      if (!o.isMesh) return;
      const oryginal = o.material;
      const klonuj = (m) => {
        const k = m.clone();
        if (k.emissive) k.emissive.copy(KOLOR_PODSWIETLENIA);
        return k;
      };
      o.material = Array.isArray(oryginal) ? oryginal.map(klonuj) : klonuj(oryginal);
      lista.push({ mesh: o, oryginal });
    });
    podswietlone.set(id, lista);
    return true;
  }

  function aktualizujPodswietlenie(czas) {
    if (podswietlone.size === 0) return;
    const sila = 0.35 + 0.2 * Math.sin(czas * 4);
    for (const lista of podswietlone.values()) {
      for (const { mesh } of lista) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) if (m.emissive) m.emissiveIntensity = sila;
      }
    }
  }

  // --- Pokazywanie obiektów ---
  const pudlo = new THREE.Box3();
  const srodek = new THREE.Vector3();
  const rozmiar = new THREE.Vector3();

  /** Kamera płynnie podlatuje do obiektu (bez zmiany widoczności). */
  function skupNa(id) {
    const obiekt = obiekty.get(id);
    if (!obiekt) {
      console.warn(`skupNa: brak obiektu o id "${id}"`);
      return false;
    }
    pudlo.setFromObject(obiekt);
    pudlo.getCenter(srodek);
    pudlo.getSize(rozmiar);
    const odleglosc = Math.max(16, Math.max(rozmiar.x, rozmiar.y, rozmiar.z) * 2.2);
    kam.lecDo(srodek, odleglosc);
    return true;
  }

  /**
   * Pokazuje obiekt: robi go widocznym i (domyślnie) kieruje na niego kamerę.
   * @param {string} id
   * @param {{ przelot?: boolean }} [opcje]
   */
  function pokazObiekt(id, { przelot = true } = {}) {
    const obiekt = obiekty.get(id);
    if (!obiekt) {
      console.warn(`pokazObiekt: brak obiektu o id "${id}"`);
      return false;
    }
    obiekt.visible = true;
    if (przelot) skupNa(id);
    return true;
  }

  /** Ukrywa obiekt (np. budynek, który powstanie w późniejszej turze). */
  function ukryjObiekt(id) {
    const obiekt = obiekty.get(id);
    if (!obiekt) return false;
    obiekt.visible = false;
    return true;
  }

  // --- Klikanie obiektów ---
  const sluchacze = new Set();
  const raycaster = new THREE.Raycaster();
  const wskaznik = new THREE.Vector2();
  let start = null;

  /** Zwraca id klikalnego obiektu pod punktem ekranu albo null. */
  function trafienie(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    wskaznik.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(wskaznik, kamera);
    const widoczne = [...obiekty.values()].filter((o) => o.visible);
    const traf = raycaster.intersectObjects(widoczne, true)[0];
    if (!traf) return null;
    let o = traf.object;
    while (o && !(o.userData.id && obiekty.get(o.userData.id) === o)) o = o.parent;
    return o ? o.userData.id : null;
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    start = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; // tylko lewy przycisk
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!start || e.button !== 0 || sluchacze.size === 0) return;
    const ruch = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    start = null;
    if (ruch > 5) return; // to było obracanie kamerą, nie kliknięcie
    const id = trafienie(e.clientX, e.clientY);
    if (id) sluchacze.forEach((fn) => fn(id, obiekty.get(id)));
  });

  // Kursor „rączka” nad klikalnymi obiektami: raycast najwyżej raz na klatkę i tylko po ruchu myszy.
  let ruchMyszy = null;
  renderer.domElement.addEventListener('pointermove', (e) => {
    ruchMyszy = e.buttons === 0 && e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
  });
  renderer.domElement.addEventListener('pointerleave', () => {
    ruchMyszy = null;
    renderer.domElement.style.cursor = '';
  });
  function aktualizujKursor() {
    if (!ruchMyszy) return;
    const id = trafienie(ruchMyszy.x, ruchMyszy.y);
    renderer.domElement.style.cursor = id ? 'pointer' : '';
    ruchMyszy = null;
  }

  /** Rejestruje funkcję wywoływaną po kliknięciu obiektu: fn(id, obiekt). Zwraca funkcję wypisującą. */
  function naKlikniecie(fn) {
    sluchacze.add(fn);
    return () => sluchacze.delete(fn);
  }

  // --- Pętla animacji ---
  const zegar = new THREE.Timer();
  zegar.connect(document); // pauza liczenia czasu, gdy karta jest ukryta
  // ?fps w adresie: co 3 s wypisuje w konsoli średnią liczbę klatek i wywołań rysowania.
  const pomiarFps = new URLSearchParams(window.location.search).has('fps') ? { klatki: 0, czas: 0 } : null;
  renderer.setAnimationLoop((znacznik) => {
    zegar.update(znacznik);
    const dt = Math.min(zegar.getDelta(), 0.1);
    const czas = zegar.getElapsed();
    if (pomiarFps) {
      pomiarFps.klatki++;
      pomiarFps.czas += zegar.getDelta();
      if (pomiarFps.czas >= 3) {
        const info = renderer.info.render;
        console.info(`FPS: ${(pomiarFps.klatki / pomiarFps.czas).toFixed(1)}, rysowania: ${info.calls}, trójkąty: ${info.triangles}`);
        pomiarFps.klatki = 0;
        pomiarFps.czas = 0;
      }
    }
    morze.aktualizuj(czas);
    statek.aktualizuj(dt, morze.wysokoscFali);
    kam.aktualizuj(dt);
    swiatlo.aktualizuj(kamera);
    aktualizujPodswietlenie(czas);
    aktualizujKursor();
    renderer.render(scena, kamera);
  });

  // Parametry testowe w adresie: ?pokaz=dom-1, ?podswietl=statek
  const parametry = new URLSearchParams(window.location.search);
  if (parametry.get('pokaz')) pokazObiekt(parametry.get('pokaz'));
  if (parametry.get('podswietl')) podswietl(parametry.get('podswietl'));

  const modele = dostepneModele();
  console.info(
    `Scena gotowa. Modele GLB: ${modele.length ? modele.join(', ') : 'brak (kształty zastępcze)'}; ` +
      `statek z GLB: ${statek.zGLB ? 'tak' : 'nie'}, drzewa z GLB: ${drzewa.zGLB ? 'tak' : 'nie'}.`
  );

  return {
    scena,
    kamera,
    renderer,
    sterowanie: kam.sterowanie,
    obiekty,
    pokazObiekt,
    ukryjObiekt,
    skupNa,
    podswietl,
    naKlikniecie,
    zarejestruj,
    wysokoscTerenu: teren.wysokosc,
    wysokoscFali: (x, z) => morze.wysokoscFali(x, z),
  };
}
