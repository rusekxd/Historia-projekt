// Punkt wejścia: scena 3D + system tur + interfejs.
import { stworzScene } from './scena/scena.js';
import { wydarzenia, teksty, uzywaPrawdziwych } from './tury/dane.js';
import { stworzSilnik } from './tury/silnik.js';
import { stworzInterfejs } from './ui/interfejs.js';

const kontener = document.getElementById('scena');
const ladowanie = document.getElementById('ladowanie');

stworzScene(kontener)
  .then((api) => {
    window.kolonia = api; // do testów z konsoli
    const akcje = {};
    const { ui } = stworzInterfejs({ api, dane: wydarzenia, teksty, akcje });
    const silnik = stworzSilnik({ dane: wydarzenia, api, ui });
    akcje.nastepna = () => silnik.nastepna();
    akcje.odNowa = () => silnik.odNowa();
    silnik.odNowa();
    window.koloniaSilnik = silnik;
    if (!uzywaPrawdziwych) console.info('Dane tymczasowe (dane/przyklad). Dodaj dane/wydarzenia.json i dane/teksty.json.');
    ladowanie.classList.add('ukryte');
  })
  .catch((blad) => {
    console.error(blad);
    ladowanie.textContent = 'Błąd wczytywania sceny. Szczegóły w konsoli (F12).';
  });
