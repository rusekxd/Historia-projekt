// Punkt wejścia: uruchamia scenę 3D. Logika tur i interfejs dojdą w etapie 3.
import { stworzScene } from './scena/scena.js';

const kontener = document.getElementById('scena');
const ladowanie = document.getElementById('ladowanie');

stworzScene(kontener)
  .then((api) => {
    ladowanie.classList.add('ukryte');
    window.kolonia = api; // do testów z konsoli
  })
  .catch((blad) => {
    console.error(blad);
    ladowanie.textContent = 'Błąd wczytywania sceny. Szczegóły w konsoli (F12).';
  });
