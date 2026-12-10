# Test nowych przycisków (2026-12-10)

Metoda: `npx vite build`, potem dist/kolonia.html otwarty przez file:// w Chrome 158 (puppeteer-core, headless, WebGL programowy SwiftShader), 1366×768 i 1920×1080. Zrzuty: raporty/zrzuty/test-przyciski-*.png (42 pliki).

## Podsumowanie
Przyciski działają i wyglądają spójnie. Nie ma błędów krytycznych. Są trzy uwagi o fokusie klawiatury i czytelności podpisów, w sumie ważne i drobne.

## Wyniki

1. Build i plik do oddania: OK
   - Build bez błędów, dist/kolonia.html = 3 284 153 B (3,28 MB), czyli bez zmiany względem poprzedniej wersji (gzip 888 kB).
   - Tekstury WebP i czcionka WOFF2 są osadzone jako data:. SVG żetonu jest w data:image/svg+xml. Brak odwołań `url(...)` do plików ani zewnętrznych adresów (http(s) występuje tylko jako tekst linków w „Źródłach” i xmlns).
   - Zero nieudanych żądań i zero błędów w konsoli na file://.

2. Przejście całej symulacji z file://: OK (oba rozmiary)
   - Tytułowy, Rozpocznij, 5 tur (Dalej, w ostatniej „Zakończ”), ekran końcowy, Od początku (licznik kroniki 0, tura 0 / 5, przycisk „Następna pora roku”). Konsola: 0 błędów i ostrzeżeń.
   - Uwaga: w danych są na razie tylko 5 tur (dane tymczasowe), nie 10.
   - Płynność: pomiar niemiarodajny, bo SwiftShader (kilka kl./s). Trzeba sprawdzić na prawdziwej karcie graficznej.

3. Przyciski pojedynczo: OK, z uwagami
   - Hover: działa (Rozpocznij, Następna, Dalej, Od początku, tarcza). OK.
   - Disabled #btn-tura: „Trwa pora roku…”, wyszarzony tekst #B9AA92 na #120F0C (kontrast ok. 8:1). OK.
   - Fokus klawiaturą: obrys 3 px #FFD166 na przyciskach i żetonie, na tarczach jasny pierścień. Widoczne. OK.
   - Esc zamyka okno zakładek; × zamyka okno. OK. Panel obiektu: nie udało się go otworzyć automatycznym kliknięciem w środek sceny, więc Esc i × panelu NIE sprawdzone (wymaga ręcznego klikania w obiekt).
   - Tarcze Platea/Ląd/Całość ustawiają widoki, żeton resetuje kamerę. OK (zrzuty 06-*, 07-*).
   - Kronika: przełącza aria-expanded i klasę „zwiniete”; domyślnie zwinięta na 1366, rozwinięta na 1920; licznik rośnie po każdej turze (1, 3, 4, 5, 6) i zeruje się po „Od początku”. OK.

4. Układ: OK
   - Przy obu rozdzielczościach nic się nie nakłada: karta wydarzenia (lewo, nad dolnym paskiem), tarcze (prawy dolny róg), kronika (prawy górny), dolny pasek z osią (cała szerokość). Napisy mieszczą się w przyciskach, polskie znaki (ą ę ś ć ł ż ó) poprawne w Alegreya Sans 800 (document.fonts: załadowana).
   - Ciekawostka: na 1920×1080 tarcze leżą na elemencie sceny (dach domu). To tylko tło.

5. Czytelność na rzutniku: częściowo
   - Napisy na przyciskach głównych: ochra #E2A93B na ciemnym brązie: kontrast wysoki, 24 px. OK.
   - Podpisy tarcz (Platea, Ląd, Całość): małe, białe na jasnym piasku/morzu. Zrzuty 06-widok-*, 19-focus-tarcza: „Całość” i „Ląd” słabo odcinają się od piasku. WAŻNE.

## Błędy i uwagi (po jednej)

- BŁĄD, ważny: podpisy pod tarczami widoków mają za mały kontrast na jasnej scenie (piasek, przybój). Odtworzenie: Rozpocznij, patrz prawy dolny róg, 1366×768 lub 1920×1080. Pomoże ciemna plakietka lub mocniejszy cień pod podpisem, albo większa czcionka.
- BŁĄD, ważny (dostępność): na ekranie tytułowym klawisz Tab nie trafia na „Rozpocznij”, tylko na ukryte za nakładką przyciski „Historia kontra fikcja”, „Źródła”, kronikę i tarcze (brak pułapki fokusu). Odtworzenie: otwórz plik, naciśnij Tab: fokus idzie na #btn-historia pod ekranem tytułowym. Po Rozpocznij fokus jest na body, więc pierwszy Tab też zaczyna od góry. Spacja uruchamia grę, więc nie blokuje, ale obrys fokusu jest niewidoczny dla użytkownika.
- BŁĄD, drobny: znak × na brązowym żetonie zamykania wygląda na narysowany w SVG (zrzut 09-okno); aria-label jest. To zgodne z projektem, tylko do wiadomości.
- Drobny: tarcze nie mają fokusu w stylu `outline` (outline-style: none), tylko pierścień rysowany inaczej. Widoczny, ale kolor #EFE7D6 jest jasny na piasku (zrzut 19). Sprawdzić na jasnej scenie.
- Drobny: na ekranie końcowym przycisk „Oglądaj kolonię” jest w starym stylu (płaski niebieski), obok „Od początku” w stylu wazy. Niespójne wizualnie, ale poza zakresem (to nie przycisk .glowny).
- Drobny: przyciski „Historia kontra fikcja”/„Źródła” w pasku również w starym stylu.

## ZRODLA.md: OK
Wpisy są dla waza-polysk/meander/palmeta, braz-kuty, tarcza-patyna (CC0), papirus (domena publiczna), drewno (CC0, Poly Haven), zeton-zamknij/pusty (własny rysunek), czcionki Alegreya Sans (OFL, plik licencji w assets/fonty/). Wszystkie 9 plików z assets/ui/ i 2 pliki woff2 pokryte.
Uwaga: „waza-*.webp” i „braz-kuty.webp” to obrazy wygenerowane (Gemini): licencja „–”. Warto zostawić dopisek w „Źródłach”, że obrazy są wygenerowane.

## Teksty
Widoczne [TYMCZASOWE], [ROK], [LICZBA] to dane przykładowe (znane). Brak zakazanych treści i błędów językowych w tekstach interfejsu.
