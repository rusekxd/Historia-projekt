Jesteś niezależnym recenzentem szkolnego projektu: symulacji 3D zakładania greckiej kolonii.
Wymagania są w instrukcje_kolonia.md, stan pracy w CLAUDE.md.

ZADANIE: Recenzja ETAPU 1: próbka (kawałek wyspy, morze, dom, statek). Tylko etap 1: tur, kroniki, paneli i tekstów jeszcze nie ma (etapy 3-4), cała wyspa Platea to etap 2.
Kod: src/scena/*, src/obiekty/*, src/main.js, kolonia.html, style.css, vite.config.js. Build: dist/kolonia.html (jeden plik z modelami w base64).
Zrzuty ekranu: raporty/zrzuty/etap1-*.png (obejrzyj je, oceń wygląd: spójność palety, czytelność, styl low-poly, wierność epoce VII w. p.n.e.: dom grecki, statek grecki z brył).
Statek: celowo własny z brył (UZYJ_MODELU_GLB=false), bo statek.glb to łódź wikingów.
Oceń też: wydajność na słabym szkolnym laptopie (zintegrowana grafika), ryzyka dla działania z file:// i czy architektura (API stworzScene) dobrze przygotowuje etapy 2-5.
Wyspa w etapie 2 będzie modelowana jako Dżazirat al-Ulba (niska, płaska, skąpa roślinność): wskaż, co z próbki trzeba zmienić pod to.

Sprawdź i oceń, niczego nie zmieniając w kodzie:
- czy etap spełnia swój cel i czy wymagania 1–6 z instrukcji są (lub będą) pokryte;
- błędy w kodzie, wydajność, czytelność interfejsu na rzutniku;
- poprawność historyczną i językową tekstów, zakazane treści;
- co najbardziej poprawiłoby wrażenie u nauczyciela przy małym nakładzie pracy.
Raport zapisz do raporty/recenzja-ostatnia.md: lista uwag z priorytetem (krytyczne, ważne, drobne)
i maks. 3 propozycje ulepszeń. Ostatnia linia: GOTOWE albo BŁĄD: <powód>.
