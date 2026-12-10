# Test interfejsu (2026-12-10), gałąź przyciski-greckie

Środowisko: Chrome headless + SwiftShader (bez GPU), dist/kolonia.html otwarty z file://. Zrzuty: raporty/zrzuty/test-interfejs-*.jpg.
Dane tymczasowe (dane/przyklad): 5 tur, teksty z „[TYMCZASOWE]”, „[ROK]”, „[LICZBA]”. Oceniano interfejs, nie treść.

## 1. Build i plik do oddania: OK
- `npx vite build` bez błędów (496 ms), dist/kolonia.html = 3,45 MB (gzip 1,0 MB).
- Działa z file://, konsola czysta w całym przejściu. Brak zewnętrznych żądań (zero requestów poza file:/data:), czcionki i ikony osadzone (data:).

## 2. Pełne przejście 1366x768 i 1920x1080: OK
Tytuł, Rozpocznij, 5 tur (karty: klik, Spacja, strzałka →), ekran końcowy, Od początku, drugie przejście, ponowne Od początku z ekranu końcowego: bez błędów.
Po „Od początku” wraca poprawnie: licznik tury 0 / 5, kronika 0 i „Nic się jeszcze nie wydarzyło.”, oś (punkt 0 bieżący), przycisk „Następna pora roku”, ekran końcowy ukryty. Esc na ekranie końcowym zamyka go; przycisk tury zostaje „Od początku” i działa.
Uwaga: błędy `setPointerCapture ... No active pointer` pojawiły się tylko przy moich sztucznych zdarzeniach pointer (skan siatki); przy prawdziwym kliknięciu myszą na scenie błędów nie ma. To artefakt testu, nie błąd gry.
Płynność: w SwiftShader (render programowy) 2–3 kl./s, więc FPS na realnym GPU niemierzalny tym narzędziem; nie oceniam.

## 3. Nakładanie się elementów
OK (pomiar prostokątów, 1366x768 i 1920x1080, stany: start, karta, karta + panel + kronika, koniec): zero nakładań, nic poza ekranem. Panel obiektu otwiera się prawdziwym kliknięciem statku (zrzut 05).
- BŁĄD (ważny): panel obiektu + karta nakładają się przy dłuższym opisie obiektu (1366x768). Panel ma max-height 330 px od góry 96 px (do 426), karta zaczyna się od 344. Przy 8 zdaniach w opisie panel 96–410 zachodzi na kartę 344–652 o ok. 66 px. Odtworzenie: start, Następna pora roku, kliknij statek, wstaw dłuższy opis (zrzut 23). Przy krótkich tekstach tymczasowych jest czysto (panel do 282).
- BŁĄD (ważny): karta wydarzenia nie ma max-height ani przewijania (`#karta`, bottom: 116 px). Przy długim tekście (ok. 14 zdań) rośnie w górę i wychodzi poza górną krawędź ekranu (top = −167 px przy 768 px wysokości), przycisk „Dalej” zostaje, ale początek tekstu jest ucięty (zrzut 16). Prawdziwe teksty będą dłuższe niż tymczasowe, więc to realne ryzyko. Potrzebny limit wysokości (np. do górnej krawędzi pod tablicą) i przewijanie.
- Drobny: okno „Historia kontra fikcja” / „Źródła” nie ma przyciemnionego tła; tablica, zwoje i kronika prześwitują i nachodzą górną krawędzią (zrzut 12).

## 4. Oś czasu: OK
Przy 5 punktach podpisy się nie nakładają. Przy 11 punktach (DOM-em): odstęp 87 px, widoczne tylko: początek, bieżąca, koniec; reszta po najechaniu. Nakładania nie ma, układ się skaluje (zrzuty 21, 22). Drobny: długa etykieta bieżącej tury (np. „Dłuższa etykieta tury”) jest szersza niż slot 87 px i może zachodzić na sąsiedni podpis po najechaniu; skrócić etykiety do 1–2 słów.

## 5. Klawiatura
- OK: Spacja na tytule startuje; Spacja/→ uruchamia turę i zamyka kartę; Esc zamyka panel (karta zostaje), okno i ekran końcowy; przy otwartym oknie Spacja nie przesuwa tury.
- OK: fokus widoczny na przycisku tury, „Dalej” na papirusie (brąz) i tarczach widoków (podwójny złoty pierścień, zrzuty 17, 19, 20).
- BŁĄD (ważny): okno modalne (`aria-modal`) nie zatrzymuje Tab: po otwarciu „Historia kontra fikcja” Tab idzie kolejno do btn-zrodla, btn-kronika, tarcz, żetonu, btn-tura (elementy pod oknem), dopiero potem do zakładek i ×. Okno nie przejmuje fokusu przy otwarciu i nie ma pułapki fokusu / inert tła. Odtworzenie: kliknij „Historia kontra fikcja”, naciskaj Tab.
- BŁĄD (drobny): fokus na zwojach (Historia, Źródła, Kronika) to złoty kontur (#ffd166) na żółtym papirusie (#e9cf8f), kontrast ok. 1,2:1, ledwo widoczny (zrzut 18). Użyć ciemnego konturu jak na `.arkusz`.
- Drobny: kolejność Tab w DOM: tablica/zwoje, kronika, widoki, karta, dolny; po starcie fokus nie trafia od razu na kartę po jej otwarciu (trzeba Tab-ować); można rozważyć fokus na „Dalej” po pojawieniu się karty. Spacja działa globalnie, więc nie jest to blokada.

## 6. Czytelność na rzutniku
Rozmiary: tekst karty 20 px, kronika 18 px, plakietki 17 px, podpowiedź 17 px, wartości tablicy 23 px, przyciski 20–24 px, podpisy osi 17 px (bieżący 19 px/800), podpisy tarcz 19 px.
Kontrast na papirusie wysoki (#2B1C0E na #EFE7D6, >10:1); plakietki fakt/fikcja ok. 6:1; podpowiedź #6B5A44 na papirusie ok. 5:1.
- Drobny: etykiety tablicy stanu („Pora roku”, „Rok”…) mają 15 px (zbyt małe na rzutnik; wartości 23 px są dobre). Podnieść do 17–18 px.
- Drobny: podpisy osi na scenie: kontrast zmierzony na tle sceny 3,1–3,7:1 dla pierwszego i bieżącego (złoty na jasnym piasku/turkusie), 4–7:1 dla pozostałych. Duży pogrubiony tekst (19 px/800) spełnia próg 3:1, ale na granicy; pierwszy podpis „Początek” na piasku jest najsłabszy. Rozważyć mocniejszy cień pod podpisami lub ciemniejszy gradient dołu.
- Drobny: wyłączony przycisk „Trwa pora roku…” ma tekst #B9AA92 na ciemnym tle, czytelny; OK.

## 7. Ekran tytułowy: OK
Do czasu „Rozpocznij”: pasek, kronika, widoki, panel, karta, dolny mają `inert`, `visibility:hidden`, opacity 0; Tab trafia wyłącznie w „Rozpocznij” (poza dokumentem wraca na BODY). Po starcie inert zdjęty, klasa .przed-startem usunięta, ekran znika.

## Podsumowanie priorytetów
- Krytyczne: brak.
- Ważne: (1) karta bez limitu wysokości, wychodzi poza ekran; (2) panel obiektu zachodzi na kartę przy dłuższym opisie (1366x768); (3) okno modalne nie przejmuje fokusu / Tab ucieka pod okno.
- Drobne: brak przyciemnienia pod oknem; słaby fokus na zwojach; etykiety tablicy 15 px; kontrast podpisów osi na jasnym piasku; długie etykiety osi.
- Nie sprawdzano: realnej płynności na GPU (brak GPU w teście), ZRODLA.md modeli (poza zakresem tego zlecenia).
