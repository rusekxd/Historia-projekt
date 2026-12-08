// Główna scena (etap 2): wyspa Platea, cieśnina i wycinek wybrzeża Libii z doliną wadi.
// Układ współrzędnych i kierunki: patrz uklad.js (1 j. = 1 m, północ = −Z, wschód = +X).
import * as THREE from 'three';
import { stworzTeren } from './teren.js';
import { stworzMorze } from './morze.js';
import { stworzSwiatlo } from './swiatlo.js';
import { stworzKamere } from './kamera.js';
import { stworzPoryRoku } from './pory.js';
import { stworzJakosc } from './jakosc.js';
import { MIEJSCA_ZABUDOWY, stworzZnacznikiMiejsc } from './miejsca.js';
import { zWyspy, zWybrzeza, brzegLadu, KAT_WYSPY, WIDOKI } from './uklad.js';
import { stworzDom } from '../obiekty/dom.js';
import { stworzStatek } from '../obiekty/statek.js';
import { stworzRoslinnosc } from '../obiekty/roslinnosc.js';
import { stworzPtaki } from '../obiekty/ptaki.js';
import { stworzLodz } from '../obiekty/lodz.js';
import { dostepneModele } from '../obiekty/modele.js';

const KOLOR_PODSWIETLENIA = new THREE.Color(0xffc861);

/**
 * Tworzy scenę w podanym kontenerze.
 * @param {HTMLElement} kontener
 * @returns {Promise<object>} API sceny (patrz koniec funkcji)
 */
export async function stworzScene(kontener) {
  const parametry = new URLSearchParams(window.location.search);
  const t0 = performance.now();

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  // PCFSoftShadowMap został usunięty w three r18x; PCFShadowMap daje miękkie krawędzie przez shadow.radius.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  kontener.appendChild(renderer.domElement);

  const scena = new THREE.Scene();
  const swiatlo = stworzSwiatlo(scena);

  // --- Teren, morze, roślinność ---
  const teren = stworzTeren();
  scena.add(teren.grupa);
  const morze = stworzMorze(teren);
  scena.add(morze.mesh);
  const roslinnosc = stworzRoslinnosc(teren);
  scena.add(roslinnosc.grupa);
  const tTeren = performance.now();

  // --- Rejestr obiektów klikalnych (id zgodne z dane/wydarzenia.json) ---
  const obiekty = new Map();
  function zarejestruj(id, obiekt) {
    obiekt.userData.id = id;
    obiekty.set(id, obiekt);
    return obiekt;
  }

  // --- Miejsca pod zabudowę ---
  const miejscaWgId = new Map(MIEJSCA_ZABUDOWY.map((m) => [m.id, m]));
  /** Miejsce pod zabudowę: { x, z, promien, wysokosc } albo null. */
  function miejsce(id) {
    const m = miejscaWgId.get(id);
    if (!m) {
      console.warn(`miejsce: brak miejsca o id "${id}"`);
      return null;
    }
    return { x: m.x, z: m.z, promien: m.promien, wysokosc: m.wysokosc };
  }
  /** Kopia listy miejsc (z opisem i obszarem 'platea' | 'lad'). */
  function listaMiejsc() {
    return MIEJSCA_ZABUDOWY.map((m) => ({ ...m }));
  }

  // Dom osadnika (na razie przy obozie na wyspie, frontem do zatoczki).
  const oboz = miejscaWgId.get('oboz');
  const dom = stworzDom();
  dom.position.set(oboz.x, oboz.wysokosc - 0.05, oboz.z);
  dom.rotation.y = -KAT_WYSPY;
  scena.add(zarejestruj('dom-1', dom));

  // Statek na wodzie w zatoczce, równolegle do brzegu (dziób na SE).
  const statek = await stworzStatek();
  const pStatku = zWyspy(35, 116);
  statek.grupa.position.set(pStatku.x, 0, pStatku.z);
  statek.grupa.rotation.y = -KAT_WYSPY;
  scena.add(zarejestruj('statek', statek.grupa));

  // Łódź kursująca przez cieśninę: zatoczka Platei ↔ port na lądzie.
  const trasaLodzi = [
    zWyspy(75, 112),
    zWyspy(70, 175),
    zWybrzeza(70, 330),
    zWybrzeza(55, brzegLadu(55) - 60),
    zWybrzeza(45, brzegLadu(45) - 22),
  ];
  const lodz = stworzLodz(trasaLodzi);
  scena.add(zarejestruj('lodz', lodz.grupa));

  // Ptaki morskie nad wyspą.
  const ptaki = stworzPtaki({ x: 0, z: 0 }, 14);
  scena.add(ptaki.mesh);

  // Znaczniki miejsc pod zabudowę tylko w trybie ?debug.
  if (parametry.has('debug')) scena.add(stworzZnacznikiMiejsc(teren.wysokosc));

  // --- Kamera, pory roku, jakość ---
  const kam = stworzKamere(renderer.domElement, teren.wysokosc);
  const kamera = kam.kamera;
  const pory = stworzPoryRoku({
    swiatlo, morze, scena,
    odcienZieleni: teren.odcienZieleni,
    materialyRoslin: roslinnosc.materialy,
  });
  const jakosc = stworzJakosc({ renderer, slonce: swiatlo.slonce, morze });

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
    const sila = 0.13 + 0.09 * Math.sin(czas * 4); // łagodny puls: kolory i detale obiektu zostają czytelne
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

  /** Domyślne przesunięcie kadru w skupNa: obiekt ok. 12% wysokości ekranu powyżej środka (karta u dołu). */
  const PRZESUNIECIE_Y = 0.25;

  /**
   * Kamera płynnie podlatuje do obiektu albo miejsca pod zabudowę (bez zmiany widoczności).
   * @param {string} id
   * @param {{ przesuniecieY?: number, czas?: number }} [opcje]  przesuniecieY: ułamek połowy wysokości
   *   ekranu, o który obiekt wypada powyżej środka (domyślnie 0.25; 0 = w środku kadru)
   */
  function skupNa(id, { przesuniecieY = PRZESUNIECIE_Y, czas = 1.8 } = {}) {
    const obiekt = obiekty.get(id);
    if (!obiekt) {
      const m = miejscaWgId.get(id);
      if (m) {
        kam.lecDo(new THREE.Vector3(m.x, m.wysokosc, m.z), Math.max(40, m.promien * 3.2), czas, { przesuniecieY });
        return true;
      }
      console.warn(`skupNa: brak obiektu ani miejsca o id "${id}"`);
      return false;
    }
    pudlo.setFromObject(obiekt);
    pudlo.getCenter(srodek);
    pudlo.getSize(rozmiar);
    const odleglosc = Math.max(18, Math.max(rozmiar.x, rozmiar.y, rozmiar.z) * 2.5);
    kam.lecDo(srodek, odleglosc, czas, { przesuniecieY });
    return true;
  }

  /**
   * Pokazuje obiekt: robi go widocznym i (domyślnie) kieruje na niego kamerę.
   * @param {string} id
   * @param {{ przelot?: boolean, przesuniecieY?: number }} [opcje]  przesuniecieY jak w skupNa
   */
  function pokazObiekt(id, { przelot = true, przesuniecieY = PRZESUNIECIE_Y } = {}) {
    const obiekt = obiekty.get(id);
    if (!obiekt) {
      console.warn(`pokazObiekt: brak obiektu o id "${id}"`);
      return false;
    }
    obiekt.visible = true;
    if (przelot) skupNa(id, { przesuniecieY });
    return true;
  }

  /**
   * Powolny obrót kamery wokół bieżącego celu (tło ekranu tytułowego, ok. 3 min na obrót).
   * obrotTla(true) włącza, obrotTla(false) wyłącza; sam gaśnie przy pierwszej interakcji użytkownika
   * (przeciągnięcie, kółko, dotyk). Zwraca stan po zmianie.
   */
  function obrotTla(wlacz = true) {
    return kam.obrotTla(wlacz);
  }

  /** Ukrywa obiekt (np. budynek, który powstanie w późniejszej turze). */
  function ukryjObiekt(id) {
    const obiekt = obiekty.get(id);
    if (!obiekt) return false;
    obiekt.visible = false;
    return true;
  }

  // --- Punkty na wodzie (do tras statków; miejsca 'port' i 'przystan-platea' leżą na lądzie) ---
  const PUNKTY_WODNE = {
    'woda-zatoczka': zWyspy(35, 116), // kotwicowisko statku w zatoczce Platei
    'woda-ciesnina': zWybrzeza(60, 320), // środek cieśniny
    'woda-port': zWybrzeza(45, brzegLadu(45) - 24), // przy porcie na lądzie
    'woda-polnoc': zWyspy(-60, -260), // otwarte morze na północ od wyspy
  };
  /** Punkt na wodzie: { x, z } albo null. */
  function punktWodny(id) {
    const p = PUNKTY_WODNE[id];
    return p ? { x: p.x, z: p.z } : null;
  }

  // --- Animacja obiektu po trasie (np. statek przypływa z wyspy do portu) ---
  const animacje = new Map(); // id → { krzywa, czas, t, resolve }
  /**
   * Przesuwa zarejestrowany obiekt po trasie. Punkty: {x, z}, id punktu wodnego ('woda-…') albo id miejsca.
   * @returns {Promise<boolean>} rozwiązywana po dopłynięciu (false, gdy brak obiektu/trasy)
   */
  function animujObiekt(id, trasa, { czas = 20, obracaj = true } = {}) {
    const obiekt = obiekty.get(id);
    if (!obiekt || !Array.isArray(trasa) || trasa.length === 0) {
      console.warn(`animujObiekt: brak obiektu "${id}" albo pustej trasy`);
      return Promise.resolve(false);
    }
    const punkty = [new THREE.Vector3(obiekt.position.x, 0, obiekt.position.z)];
    for (const p of trasa) {
      const q = typeof p === 'string' ? PUNKTY_WODNE[p] ?? miejscaWgId.get(p) : p;
      if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) punkty.push(new THREE.Vector3(q.x, 0, q.z));
    }
    if (punkty.length < 2) return Promise.resolve(false);
    const poprzednia = animacje.get(id);
    if (poprzednia) poprzednia.resolve(false);
    return new Promise((resolve) => {
      animacje.set(id, { obiekt, krzywa: new THREE.CatmullRomCurve3(punkty), czas: Math.max(0.5, czas), t: 0, obracaj, resolve });
    });
  }
  /** Skrót: animuje statek osadników ('statek') po trasie. */
  function animujStatek(trasa, opcje) {
    return animujObiekt('statek', trasa, opcje);
  }
  const tmpP = new THREE.Vector3(), tmpT = new THREE.Vector3();
  function aktualizujAnimacje(dt) {
    for (const [id, a] of animacje) {
      a.t = Math.min(1, a.t + dt / a.czas);
      const s = a.t * a.t * (3 - 2 * a.t);
      a.krzywa.getPointAt(s, tmpP);
      a.obiekt.position.x = tmpP.x;
      a.obiekt.position.z = tmpP.z;
      if (a.obracaj) {
        a.krzywa.getTangentAt(Math.min(0.999, Math.max(0.001, s)), tmpT);
        a.obiekt.rotation.y = Math.atan2(-tmpT.z, tmpT.x);
      }
      if (a.t >= 1) {
        animacje.delete(id);
        a.resolve(true);
      }
    }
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

  /** Rejestruje funkcję wywoływaną co klatkę: fn(dt, czas). Zwraca funkcję wypisującą. */
  const naKlatkeFn = new Set();
  function naKlatke(fn) {
    naKlatkeFn.add(fn);
    return () => naKlatkeFn.delete(fn);
  }

  // --- Pomiar ?fps: napis w rogu + konsola co 3 s (klatki, wywołania rysowania, trójkąty) ---
  let pomiarFps = null;
  if (parametry.has('fps')) {
    const el = document.createElement('div');
    el.id = 'licznik-fps';
    el.style.cssText = 'position:fixed;left:8px;top:8px;z-index:50;padding:6px 10px;border-radius:6px;' +
      'background:rgba(0,0,0,0.6);color:#fff;font:15px/1.35 Consolas,monospace;pointer-events:none;white-space:pre';
    document.body.appendChild(el);
    pomiarFps = { klatki: 0, czas: 0, el };
  }

  // --- Pętla animacji ---
  const zegar = new THREE.Timer();
  zegar.connect(document); // pauza liczenia czasu, gdy karta jest ukryta
  renderer.setAnimationLoop((znacznik) => {
    zegar.update(znacznik);
    const dtSurowe = zegar.getDelta();
    const dt = Math.min(dtSurowe, 0.1);
    const czas = zegar.getElapsed();
    jakosc.klatka(dtSurowe);
    morze.aktualizuj(czas, kamera);
    aktualizujAnimacje(dt);
    statek.aktualizuj(dt, morze.wysokoscFali);
    lodz.aktualizuj(czas, dt, morze.wysokoscFali);
    ptaki.aktualizuj(czas);
    pory.aktualizuj(dt);
    kam.aktualizuj(dt);
    swiatlo.aktualizuj(kamera, kam.sterowanie.target);
    aktualizujPodswietlenie(czas);
    aktualizujKursor();
    for (const fn of naKlatkeFn) {
      try {
        fn(dt, czas);
      } catch (blad) {
        console.error('naKlatke: błąd w funkcji, wypisuję ją.', blad);
        naKlatkeFn.delete(fn);
      }
    }
    renderer.render(scena, kamera);
    if (pomiarFps) {
      pomiarFps.klatki++;
      pomiarFps.czas += dtSurowe;
      if (pomiarFps.czas >= 3) {
        const info = renderer.info.render;
        const tekst = `FPS: ${(pomiarFps.klatki / pomiarFps.czas).toFixed(1)}, rysowania: ${info.calls}, trójkąty: ${info.triangles}, jakość: ${jakosc.poziom}`;
        console.info(tekst);
        pomiarFps.el.textContent = tekst.replace(/, /g, '\n');
        pomiarFps.klatki = 0;
        pomiarFps.czas = 0;
      }
    }
  });

  /** Płynny przelot do widoku: 'calosc' | 'platea' | 'lad'. */
  function widok(nazwa, opcje) {
    return kam.widok(nazwa, opcje);
  }
  /** Powrót do widoku startowego ('platea'). */
  function resetujKamere(opcje) {
    return kam.widok('platea', opcje);
  }
  /** Pora roku: 'wiosna' | 'lato' | 'jesien' | 'zima' (płynnie; { natychmiast: true } bez przejścia). */
  function ustawPoreRoku(pora, opcje) {
    return pory.ustaw(pora, opcje);
  }

  // Parametry testowe w adresie: ?pokaz=dom-1, ?podswietl=statek, ?pora=zima, ?widok=calosc, ?debug, ?fps, ?jakosc=niska
  // (po setTimeout: wygrywają z ustawieniami startowymi logiki tur, które działają zaraz po utworzeniu sceny)
  setTimeout(() => {
    if (parametry.get('pora')) ustawPoreRoku(parametry.get('pora'), { natychmiast: true });
    if (parametry.get('widok')) widok(parametry.get('widok'), { natychmiast: true });
    if (parametry.get('pokaz')) pokazObiekt(parametry.get('pokaz'));
    if (parametry.get('podswietl')) podswietl(parametry.get('podswietl'));
  }, 0);

  const modele = dostepneModele();
  console.info(
    `Scena gotowa w ${Math.round(performance.now() - t0)} ms (teren ${Math.round(tTeren - t0)} ms, ` +
      `trójkąty terenu: ${teren.trojkatyTerenu}). Modele GLB: ${modele.length ? modele.join(', ') : 'brak'}; ` +
      `roślinność: ${JSON.stringify(roslinnosc.liczby)}; jakość: ${jakosc.tryb}.`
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
    // etap 2
    widok,
    resetujKamere,
    WIDOKI: Object.keys(WIDOKI),
    miejsce,
    listaMiejsc,
    MIEJSCA_ZABUDOWY: listaMiejsc(),
    ustawPoreRoku,
    obrotTla,
    get obrotTlaWlaczony() {
      return kam.obrotTlaWlaczony;
    },
    get pora() {
      return pory.nazwa;
    },
    naKlatke,
    punktWodny,
    PUNKTY_WODNE: Object.keys(PUNKTY_WODNE),
    animujObiekt,
    animujStatek,
    get jakosc() {
      return jakosc.poziom;
    },
  };
}
