// Automatyczna jakość grafiki. Przez pierwsze ~3 s mierzy liczbę klatek; poniżej 40 kl./s obniża
// rozdzielczość (pixelRatio 1), mapę cieni (1024) i gęstość morza. ?jakosc=niska|wysoka wymusza tryb.

const PROG_FPS = 40;
const ROZGRZEWKA = 0.6; // s: pierwsze klatki (kompilacja shaderów) pomijamy
const CZAS_POMIARU = 3; // s

/**
 * @param {{ renderer: THREE.WebGLRenderer, slonce: THREE.DirectionalLight, morze: object }} cele
 */
export function stworzJakosc({ renderer, slonce, morze }) {
  const param = new URLSearchParams(window.location.search).get('jakosc');
  const tryb = param === 'niska' || param === 'wysoka' ? param : 'auto';
  const dpr = window.devicePixelRatio || 1;
  let poziom = 'wysoka';
  let pomiar = tryb === 'auto' ? { czas: 0, klatki: 0 } : null;
  let zmierzoneFps = null;

  function ustawPoziom(nowy) {
    poziom = nowy;
    if (nowy === 'niska') {
      renderer.setPixelRatio(1);
      slonce.shadow.mapSize.set(1024, 1024);
      morze.ustawGestosc('niska');
    } else {
      renderer.setPixelRatio(Math.min(dpr, tryb === 'wysoka' ? 2 : 1.5));
      slonce.shadow.mapSize.set(2048, 2048);
      morze.ustawGestosc('wysoka');
    }
    if (slonce.shadow.map) {
      slonce.shadow.map.dispose();
      slonce.shadow.map = null; // three utworzy nową mapę w nowym rozmiarze
    }
  }
  ustawPoziom(tryb === 'niska' ? 'niska' : 'wysoka');

  return {
    get tryb() {
      return tryb;
    },
    get poziom() {
      return poziom;
    },
    get fps() {
      return zmierzoneFps;
    },
    /** Wywoływane co klatkę z prawdziwym (nieobciętym) czasem klatki w sekundach. */
    klatka(dtSurowe) {
      if (!pomiar) return;
      pomiar.czas += dtSurowe;
      if (pomiar.czas < ROZGRZEWKA) return;
      pomiar.klatki++;
      if (pomiar.czas >= ROZGRZEWKA + CZAS_POMIARU) {
        zmierzoneFps = pomiar.klatki / (pomiar.czas - ROZGRZEWKA);
        pomiar = null;
        if (zmierzoneFps < PROG_FPS) {
          ustawPoziom('niska');
          console.info(`Jakość: ${zmierzoneFps.toFixed(1)} kl./s < ${PROG_FPS}, przełączam na niską (pixelRatio 1, cienie 1024).`);
        } else {
          console.info(`Jakość: ${zmierzoneFps.toFixed(1)} kl./s, zostaje wysoka.`);
        }
      }
    },
  };
}
