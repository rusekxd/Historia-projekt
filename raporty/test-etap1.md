# Test etapu 1 (próbka) — 2026-12-08

Środowisko: Chrome headless (puppeteer-core w katalogu tymczasowym poza projektem; package.json nietknięty), flagi `--disable-gpu --use-angle=swiftshader` (renderowanie programowe). Zrzuty: `raporty/zrzuty/test-etap1-*.png`.

| # | Punkt | Wynik | Priorytet |
|---|---|---|---|
| 1 | `npm run build` | OK. Bez błędów, 26 modułów, `dist/kolonia.html` = 1 604 722 B (1,6 MB, gzip 419 kB). | — |
| 2 | dist/kolonia.html z file:// | OK. Brak błędów i wyjątków w konsoli; „Wczytywanie…” znika (`#ladowanie.ukryte`, display none); scena się renderuje (test-etap1-dist-file.png); log „Scena gotowa. Modele GLB: drzewo-oliwne, statek, swiatynia; statek z GLB: nie, drzewa z GLB: tak”. Same ostrzeżenia Chrome o „GPU stall due to ReadPixels” (artefakt SwiftShader, nie błąd projektu). | — |
| 3 | Serwer deweloperski (npx vite, port 5199) | OK, scena i ukrycie napisu działają (test-etap1-dev.png). Serwer zatrzymany (port 5199 wolny). Jedyny błąd w konsoli: 404 na `/favicon.ico`. | drobny: BŁĄD kosmetyczny — brak favicony. Odtworzenie: otwórz kolonia.html przez vite, F12. Poprawka: `<link rel="icon" href="data:,">` |
| 4 | `?bezModeli` + API | OK. `?bezModeli` bez błędów, drzewa z brył, statek i dom bez zmian. `pokazObiekt('dom-1')`, `podswietl('statek')`, `podswietl(null)` bez wyjątków (także `pokazObiekt('statek')` i nieistniejące id `'xx'`). `pokazObiekt` płynnie przesuwa kamerę na dom (po ~6 s kadr jak w `?pokaz=dom-1`); `?pokaz=dom-1` i `?podswietl=statek` działają (statek zabarwiony na złoto). | — |
| 5 | Wydajność (SwiftShader, 1366×768, programowo, bez GPU) | OK z uwagą. `?fps` wypisuje w konsoli: 12,3–14,3 kl./s, 110 wywołań rysowania, 105 704 trójkątów. Na zwykłym laptopie z GPU powinno być płynnie; 110 draw calls i ~106 tys. trójkątów to dużo jak na samą próbkę, a dojdą kolejne budynki. | drobny: uwaga — przed etapami z wieloma budynkami warto scalać geometrie (instancing) i pilnować budżetu. Napis FPS nie jest widoczny na ekranie, tylko w konsoli (jeśli to zamierzone: OK). |
| 6 | Zmiana rozmiaru | OK. 1366×768 → 1920×1080 → 800×1000: canvas zawsze równy oknu (np. `1920x1080 css 1920x1080`), obraz bez rozciągnięcia, bez pasków (test-etap1-1920.png, test-etap1-800x1000.png). | — |
| 7 | assets/modele a ZRODLA.md | OK. 3 pliki (statek.glb, swiatynia.glb, drzewo-oliwne.glb), wszystkie mają wpis z licencją; CC BY 3.0 (swiatynia, Alexandre Thomas / Ashtom) ma autora i sekcję atrybucji. Uwaga: swiatynia.glb jest wczytywana („Modele GLB: … swiatynia”), a na zrzutach jej nie widać (próbka bez świątyni) — nieużywany plik w modelach, więc atrybucja jest na zapas; trzeba ją pokazać w grze/oddaniu, gdy świątynia się pojawi. | drobny (informacja) |
| 8 | Statek | OK. `UZYJ_MODELU_GLB = false`, log „statek z GLB: nie”. Na zrzutach jest statek grecki z brył: ciemny kadłub, jeden żagiel, rząd wioseł, amfory na pokładzie, zakrzywiony ozdobny dziób, a nie łódź wikingów. Uwaga: statek.glb (Viking Boat) nadal wpisany w ZRODLA.md i leży w assets, choć nieużywany — zostanie wbity w dist? (rozmiar 1,6 MB sugeruje, że modele są osadzone). | drobny: rozważ usunięcie statek.glb z assets i dist, żeby nie nosić nieużywanego modelu wikingów i nie zwiększać pliku. |

## Wygląd (ogólnie)
Scena czytelna: wyspa low-poly z plażą i wzgórzem, morze z pianą przy brzegu, dom z czerwonym dachem, murkiem i amforami, oliwki, krzaki, skały. Brak migotania ani artefaktów na zrzutach. Cienie poprawne.

## Punkty niedotyczące etapu 1
Tury, kronika, panele, teksty (zakazane treści, błędy językowe), wymagania 1–6 z instrukcji: nie dotyczy etapu 1. Jedyny tekst na ekranie to „Wczytywanie…” (poprawny, znika).

## Podsumowanie
Błędów krytycznych i ważnych: 0. Drobne: brak favicony (404 w dev), nieużywany statek.glb/swiatynia.glb w assets (rozmiar pliku), wysoka liczba wywołań rysowania do obserwacji.
