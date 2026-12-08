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
- MODEL_RECENZENTA: gemini-4-carbon-medium
  (Carbon to flagowy Gemini, na nim stoi domyślny Orchestrator; Gemini zamiast Claude, żeby recenzja
  była niezależna od modelu, który pisze kod. Do pozostałych zadań agy: domyślny model.)
- Wywołanie recenzji: `timeout 900 agy --model gemini-4-carbon-medium -p "$(cat zadania/<plik>.md)" < /dev/null`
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

## Stan projektu
- Etap 0: przygotowanie zrobione (agy, recenzent, podagenci, Node). uruchom.cmd / zbuduj.cmd działają bez PATH.
- Etap 1 (próbka): ZAAKCEPTOWANY 2026-12-08. Wysepka, morze z pianą, dom, statek grecki z brył, oliwki
  proceduralne; dist/kolonia.html 1,45 MB z file://. Test 8/8 OK, recenzja: raporty/recenzja-etap1.md.
  statek wikingów w assets/odrzucone/, drzewo-oliwne.glb nieużywane.
- Etap 2 (cała scena + kamera): W TOKU od 2026-12-08, wariant B-kompakt (patrz Decyzje). Limit 4–5 dni,
  punkt kontrolny 13.12 → jeśli ląd niegotowy, wariant C. Równolegle łowca modeli: paczka na etapy 4–5.
- Na etap 3–4: JSON tylko przez import (fetch nie działa z file://), czcionki UI 18–20 px+, kliknięcia tylko LPM.
  Przed etapem 3 zapytać grupę: nazwy miast, ustrój, liczba osadników, liczba tur, rok wyprawy.
