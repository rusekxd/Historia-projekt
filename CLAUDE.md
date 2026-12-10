# Projekt: symulacja kolonii

Wymagania nauczyciela i plan etapów: instrukcje_kolonia.md (źródło prawdy, nie zmieniaj bez zgody użytkownika).
Komunikacja z użytkownikiem po polsku, krótko.

## Twoja rola
Jesteś jedynym agentem prowadzącym projekt. Wiesz, co się dzieje, i pilnujesz całości.
- Planujesz, budujesz i sprawdzasz. Większe zadania możesz dać podagentom z .claude/agents/
  (programista-3d, programista-logiki, historyk, tester).
- Szukanie modeli, research i recenzje zlecasz pomocnikom Antigravity (sekcja niżej).
- Ten plik jest twoją pamięcią. Aktualizujesz go sam (zasady niżej).

## Jak aktualizujesz ten plik
- Po każdym etapie, decyzji użytkownika albo ważnym odkryciu zaktualizuj sekcje
  „Stan projektu” i „Decyzje”.
- Możesz dopisywać zasady, które okazały się potrzebne (np. „modele skaluj do 1 jednostki = 1 m”).
  Przy każdej nowej zasadzie dopisz krótko dlaczego.
- Nie usuwaj ani nie łagodź zasad z sekcji „Zasady stałe” bez zgody użytkownika.
- Plik ma zostać krótki: stare wpisy ze „Stanu projektu” streszczaj w jedną linię.

## Zasady stałe
1. Pracuj etapami z instrukcje_kolonia.md. Po każdym etapie pokaż efekt (3–5 punktów) i czekaj na akceptację.
2. Najpierw działająca prosta całość, potem rozbudowa. Funkcje dziel na: MUSI BYĆ / FAJNIE BY BYŁO / JEŚLI ZDĄŻYMY.
3. Nie zgaduj decyzji z „Do ustalenia” (nazwy, ustrój, liczby). Pytaj użytkownika: to projekt grupowy.
4. Zakazane treści: przemoc, nienawiść, wyzysk, niewolnictwo, ośmieszanie, treści kontrowersyjne i totalitarne.
5. Po każdym większym kawałku pracy uruchom testera, a po każdym etapie recenzję Antigravity.
6. Termin: 22 grudnia 2026. Gdy etap się opóźnia, zaproponuj uproszczenie.
7. Praca przez lokalny serwer (np. npx vite). Wersja do oddania: jeden plik dist/kolonia.html
   z osadzonymi skryptami i modelami (vite-plugin-singlefile, modele jako base64),
   bo po dwukliku (file://) moduły ES i pliki GLB się nie wczytają.

## Pomocnicy Antigravity (agy)
Używasz ich, żeby oszczędzać limit Claude: Antigravity szuka, czyta i ocenia, ty budujesz.
Szablony zadań są w narzedzia/. Wypełnij {{ZADANIE}}, zapisz jako zadania/<rodzaj>-<nr>.md i uruchom:
  timeout 900 agy -p "$(cat zadania/<plik>.md)" < /dev/null
  (PowerShell: agy -p (Get-Content -Raw zadania/<plik>.md))
Model recenzenta dodaj flagą --model <MODEL_RECENZENTA>.
- lowca-modeli.md: szuka i pobiera modele GLB wysokiej jakości (dowolna darmowa licencja), dopisuje ZRODLA.md.
- research.md: sprawdza fakty historyczne i zbiera ciekawostki do dane/research/.
- recenzja.md: niezależna ocena etapu (kod, wygląd, treść, wymagania 1–6).
Zasady:
- Wynik czytaj z pliku raportu, nie z tego, co agy wypisze na ekran.
- Zbieraj prośby w paczki (np. wszystkie modele etapu naraz), nie wołaj agy po jednym drobiazgu.
- Jeśli agy się zawiesi albo raport kończy się „BŁĄD”: jedna ponowna próba, potem zapytaj użytkownika.
  Przy modelach wstaw na razie kształt zastępczy i pracuj dalej.
- Uwagi z recenzji oceniasz sam: poprawiasz to, co słuszne, resztę opisujesz użytkownikowi.

## Konfiguracja
- MODEL_RECENZENTA: gemini-4-neon-high (zmiana z gemini-4-carbon-medium 2026-12-10, decyzja użytkownika)
  (Gemini zamiast Claude, żeby recenzja była niezależna od modelu, który pisze kod.
  Do pozostałych zadań agy: domyślny model.)
- Wywołanie recenzji: `timeout 900 agy --model gemini-4-neon-high -p "$(cat zadania/<plik>.md)" < /dev/null`
  (flagi przed -p, dlaczego: bezpieczniej dla parsera flag agy).
- agy działa: tak, 2026-12-08 (`agy -p "napisz: działa"` → „działa”, domyślny model i Carbon Medium).
- Podagenci: przeniesieni z agents/ do .claude/agents/ (2026-12-08), bo z agents/ Claude Code ich nie widzi.

## Decyzje
- 2026-12-08: plan etapu 1 zaakceptowany (z próbą pliku do oddania już w etapie 1).
- Plik wejściowy to kolonia.html (nie index.html), żeby build dawał od razu dist/kolonia.html.
- Node.js 26 LTS zainstalowany przez winget; w Bash dopisz `export PATH="/c/Program Files/nodejs:$PATH"`,
  dopóki sesja nie zostanie zrestartowana (dlaczego: stara sesja nie widzi nowego PATH).
- agy: `--mode auto` niedostępny na tym koncie; tryb domyślny w -p i tak zapisuje pliki (sprawdzone 2026-12-08).
- Research Platei (dane/research/platea.md): dwóch kandydatów na Plateę (Fteiha przy Gasr al-Bomba
  i Dżazirat al-Ulba / Seal Island); wyspa niska, płaska, wydłużona NW–SE, skąpa roślinność, brak słodkiej wody.
  Liczby z researchu agy traktuj ostrożnie (sprawdzić źródła przed tekstami).
- 2026-12-08, decyzja użytkownika: modelujemy Dżazirat al-Ulba (Seal Island, ok. 32.2326 N, 23.2823 E)
  jako Plateę, bo historycy częściej wskazują ją jako bardziej prawdopodobną.
- Modele GLB wczytywane przez import.meta.glob z assets/modele/; brak pliku → kształt zastępczy.
- 2026-12-08, decyzja użytkownika: modele mają być wysokiej jakości, większość z internetu. O tym, co z internetu,
  a co z kodu, decyduje recenzent agy (szablon recenzja.md); wykonuję jego decyzję, chyba że łamie zasady stałe.
- 2026-12-08, decyzja użytkownika: złagodzone licencje: dowolna darmowa (CC0/BY/BY-SA/BY-NC), licencję tylko
  przepisać ze strony do ZRODLA.md, bez osobnego sprawdzania. Autorów BY nadal podajemy w „Źródłach”
  (dlaczego: wymaga tego instrukcja nauczyciela, a ZRODLA.md wypełnia agy automatycznie, więc to nic nie kosztuje).
- 2026-12-08, użytkownik: styl próbki etapu 1 (stylizowany low-poly, paleta, światło) bardzo się podoba.
  Kierować się nim jako punktem odniesienia, ale bez sztywnego trzymania się; ulepszenia wyglądu są mile widziane.
- 2026-12-08, użytkownik: praca na mocnym komputerze osobistym. Wydajność nie ogranicza ambicji wyglądu,
  ale zostaje automatyczne obniżanie jakości (dlaczego: plik może być otwierany na słabym sprzęcie szkolnym).
  Otwarte: czy pokaz/oddanie jest na komputerze użytkownika, czy na szkolnym.
- 2026-12-08, użytkownik: obecne GUI jest zbyt zatłoczone; przed zmianami miał być zainstalowany skill UI/UX.
  Zainstalowany oficjalny skill Anthropic frontend-design w .claude/skills/frontend-design/ (Apache 2.0, przeczytany,
  same wskazówki, bez skryptów). Zasada: każdą zmianę wyglądu UI robić według tego skilla (plan tokenów → przegląd
  → kod → zrzuty i krytyka), a ocenę robić skillem design:design-critique (dlaczego: życzenie użytkownika).
- Większe modele: przed osadzeniem kompresować (tekstury do 1024 px / WebP, ewentualnie meshopt),
  dlaczego: base64 powiększa plik o ok. 1/3, a całość musi szybko wczytać się na szkolnym komputerze.
- 2026-12-08, decyzja użytkownika (po konsultacji historyk + programista-3d + research + Carbon):
  wariant B-kompakt: start na Platei (obóz), kłopot z wodą rozwiązany rozmową z miejscowymi i radą metropolii,
  przenosiny na brzeg Libii naprzeciw (dolina wadi ze źródłem), tam rośnie wymyślone miasto; Platea zostaje
  przystanią i miejscem pamięci. Cieśnina wizualnie 300–400 m, ląd ok. 500×400 m.
  W „faktach i fikcji”: odległości skrócone (ląd ~2,5 km, źródła ~12 km, Aziris ~60 km), miasto wymyślone,
  nie nazywać go Aziris ani Cyrena. Szczegóły: raporty/recenzja-decyzja-wyspa.md, dane/research/woda-i-lad.md.
  Dobrze, by grupa potwierdziła u nauczyciela, że kawałek lądu obok Platei jest OK.
(Reszta: patrz „Do ustalenia” w instrukcje_kolonia.md)

## Stan projektu (koniec dnia 2026-12-08)
- Etap 0–1: zrobione, etap 1 zaakceptowany (commit 14013de na gałęzi etap-1; użytkownik zmerguje sam).
  Pracujemy na gałęzi etap-1 — NIE przełączać na main przed merge'em.
- Etap 2 (scena B-kompakt): zbudowana; test raporty/test-etap2.md, recenzja raporty/recenzja-etap2.md.
  Poprawki wyglądu sceny (morze, ciepła Platea z fasetkami, mgła, paleta lądu, kadry, pory roku, obrotTla,
  przesunięcie kadru w skupNa) zlecone programiście-3d wieczorem; wynik: raporty/zrzuty/etap2-poprawki-*.png.
  Etap 2 jeszcze NIE pokazany użytkownikowi do akceptacji.
- Etap 3 (silnik tur/UI na danych tymczasowych dane/przyklad/*): działa, błędy funkcjonalne z testu poprawione.
- Modele: nieużywane w assets/odrzucone/, wybrane z paczki jako assets/modele/paczka-*.glb (decyzje recenzenta:
  raporty/recenzja-etap2.md sekcja 5). Cały folder paczki w .gitignore.
- Konwencja sceny: 1 j. = 1 m, północ = −Z, wschód = +X, środek wyspy (0,0,0), ląd na SW.

- 2026-12-10: etap-1 zmerge'owany do main (PR #2), pracujemy na main.
- 2026-12-10: propozycje przycisków (inspiracja: oprawy przycisków z Total War: Three Kingdoms, przeniesione
  do archaicznej Grecji) w button-designs/: 01–04 SVG, 05–08 rastry ze zdjęć Gemini (button-designs/zdjecia/,
  źródła w ZRODLA-ZDJEC.md), źródło rastrów: button-designs/_fabryka/fabryka.html, podgląd: podglad.html.
  Użytkownik wybrał: 6 główne, 7 widoki, 8 kronika, 4 zamykanie. WDROŻONE (style.css, src/ui/*, assets/ui/*.webp
  ~66 KB, assets/fonty/ Alegreya Sans 800 woff2, OFL). Test: raporty/test-przyciski.md; poprawione: podpisy tarcz
  (podkładka), fokus na ekranie tytułowym (inert). Zwój także dla Historia/Źródła/„Oglądaj kolonię”.
  Commit 2292089 na gałęzi przyciski-greckie (nie wypchnięty; zrzuty test-przyciski-*.png celowo poza gitem, 33 MB).
  Otwarte: tarcze nie pokazują bieżącego widoku, panel obiektu do sprawdzenia ręcznie.
- 2026-12-10: cały interfejs przerobiony pod przyciski (skill frontend-design). Zasada: papirus z wałkami (.arkusz)
  = do czytania (karta, panel, kronika, okno, ekrany), czarny połysk + brąz = sterowanie/stan (tablica stanu).
  Bez pełnych pasków: tablica stanu i zwoje unoszą się na scenie, dół to lekki cień z trasą podróży
  (statek = bieżąca tura, podpisy tylko początek/koniec/bieżąca, reszta po najechaniu; mieści 10–12 tur).
  Fakt = oliwka #4F6B2A, fikcja = ciemny turkus #1F6A72. Czcionka Alegreya Sans 400/700/800 osadzona.
  Przed „Rozpocznij” widać tylko scenę i tytuł. dist ~3,45 MB. Test: raporty/test-interfejs.md; poprawione:
  limit wysokości karty (przewijanie), panel obiektu skraca się nad kartą (dopasujPanel), okno przejmuje fokus
  (inert pod spodem), fokus na zwojach, etykiety tablicy 16 px, mocniejszy cień pod osią. Zacommitowane na przyciski-greckie.
  Otwarte (drobne): fokus nie przechodzi sam na „Dalej”, tarcze nie pokazują bieżącego widoku.
  Uwaga CSS: reguły „#ui h3/p { margin: 0 }” i „#ui button { font: inherit }” mają wysoki priorytet,
  nowe reguły marginesów/czcionek poprzedzaj #ui.
  Nowy szablon agy: narzedzia/lowca-obrazow.md.
  Zadania agy, które użytkownik woli puścić sam, daję mu jako gotowy prompt do wklejenia.

## Do zrobienia jutro (w tej kolejności)
1. Przeczytać raport poprawek sceny (zrzuty etap2-poprawki-*), ocenić.
2. Ustalenia „Do ustalenia” (użytkownik powierzył mi wybór; propozycja dane/propozycja-ustalen.md, recenzja
   raporty/recenzja-ustalen.md). Mój wybór, CZEKA NA POTWIERDZENIE: Petrosa (metropolia), Kalikrene (kolonia),
   obóz bez nazwy, oikista Eudoros, kapłanka Melisa (ogień), 632–612 p.n.e. (ląd od 630), 10 tur, 100 → 600
   mieszkańców, ustrój A (wybierany oikista + Rada Siedmiu + zgromadzenie, potem coroczni urzędnicy), bez wzmianki
   o nierównościach, bez pola „przeskok”. Poprawić chronologię T4–T6 (rok 631 jeszcze na Platei), pominąć karę
   śmierci/klątwy ze Steli i IV 156 (obrzucanie). Cytat Hammera sprawdzić w książce przed użyciem.
3. Nowy interfejs: plan wg skilla frontend-design przedstawiony 2026-12-08 („trasa podróży” zamiast osi czasu,
   bez pasków, jeden przycisk „Kronika” z szufladą 3 zakładek, kamera Platea/Ląd/Całość, kolory: głębia #12303C,
   wapień #EFE7D6, ochra #E2A93B, oliwka #9BB25A (fakt), turkus #5FC3C9 (fikcja/trasa), czcionka Alegreya Sans
   osadzona). Użytkownik odpisał „Okej”, ale kazał przerwać — potwierdzić jutro przed budową.
   Po budowie: zrzuty + design:design-critique, potem tester.
4. Po potwierdzeniu ustaleń: historyk pisze dane/wydarzenia.json i dane/teksty.json (10 tur).
5. Recenzja (Neon High) i pokazanie użytkownikowi etapów 2–3. Punkt kontrolny 13.12 (ląd gotowy, inaczej wariant C).
