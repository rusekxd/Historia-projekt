Jesteś niezależnym recenzentem szkolnego projektu: symulacji 3D zakładania greckiej kolonii.
Wymagania są w instrukcje_kolonia.md, stan pracy w CLAUDE.md.

ZADANIE: Recenzja ETAPU 2 (cała scena: wyspa Platea + wybrzeże Libii, kamera, pory roku, auto-jakość) oraz SILNIKA ETAPU 3 (tury, kronika, panele, oś czasu, zakładki — na danych tymczasowych dane/przyklad/*, teksty „[TYMCZASOWE]” celowo). Wariant sceny: B-kompakt (raporty/recenzja-decyzja-wyspa.md, CLAUDE.md → Decyzje).
Kod: src/scena/*, src/obiekty/*, src/tury/*, src/ui/*, src/main.js, kolonia.html, style.css, dane/SCHEMAT.md.
Zrzuty: raporty/zrzuty/etap2-*.png (scena) i etap3-*.png (interfejs). Punkt odniesienia stylu, który użytkownik bardzo polubił: raporty/zrzuty/etap1-po-poprawkach-*.png.
Szczególnie oceń WYGLĄD względem etapu 1: czy scena nie straciła uroku (wyspa jako płaska szara płyta? ląd pusty i wyblakły? za dużo mgły? ciemny pas na morzu u dołu etap2-calosc.png i etap2-platea.png — cień, granica cieni czy kolor głębi?), czytelność na rzutniku, czy widoki kamery dobrze kadrują, czy cieśnina i skala dobrze wyglądają. Podaj konkretne, tanie poprawki (parametry, kolory, kadry).
Oceń też: logikę tur i UI (czytelność, zasłanianie sceny, sterowanie), schemat danych dla historyka, ryzyka file:// i wydajności, rozmiar dist (4 MB — wszystkie GLB z assets/modele są osadzane, część jeszcze nieużywana).
W sekcji modeli: zdecyduj dla etapów 4–5, których modeli z assets/modele/ i z paczki assets/modele/LowPolyGreekTemple_v1.0/GLB/ użyć, a co budować w kodzie (świątynia: swiatynia.glb vs small_temple/tholos z paczki vs kod; ołtarz: oltarz.glb vs oltarz-2.glb (tekstura 412 KB) vs altar z paczki; domy; stoa = column_row?; statek-kupiecki.glb; postac.glb; zwierzęta).
Raport zapisz do raporty/recenzja-etap2.md.

Sprawdź i oceń, niczego nie zmieniając w kodzie:
- czy etap spełnia swój cel i czy wymagania 1–6 z instrukcji są (lub będą) pokryte;
- błędy w kodzie, wydajność, czytelność interfejsu na rzutniku;
- poprawność historyczną i językową tekstów, zakazane treści;
- modele 3D: dla każdego ważnego obiektu zdecyduj „model z internetu” albo „z kodu” (cel: wysoka jakość
  i spójny styl) i wskaż, których modeli szukać albo które wymienić;
- co najbardziej poprawiłoby wrażenie u nauczyciela przy małym nakładzie pracy.
Raport zapisz do pliku podanego w ZADANIU: lista uwag z priorytetem (krytyczne, ważne, drobne)
i maks. 3 propozycje ulepszeń. Ostatnia linia: GOTOWE albo BŁĄD: <powód>.
