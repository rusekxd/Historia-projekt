# Test etapu 2 (scena) + silnik etapu 3 (tury, UI) — dane tymczasowe

Data: 2026-12-08. Chrome headless, SwiftShader (CPU, ~8 kl./s), dist/kolonia.html z file://. Zrzuty: raporty/zrzuty/test-etap2-*.png.
Teksty [TYMCZASOWE], [ROK], [LICZBA] pominięte celowo. Wymagania 1–6 i treści historyczne: nie dotyczy jeszcze.

## Wynik ogólny
Scena i silnik działają, konsola czysta (0 błędów i ostrzeżeń na file://). Dwa błędy ekranu końcowego/restartu (krytyczny + ważny) i kilka drobnych.

## Błędy

### 1. KRYTYCZNY: "Od początku" nie zamyka ekranu końcowego
Odtworzenie: przejdź wszystkie 5 tur → ekran "Koniec symulacji" → kliknij "Od początku".
Skutek: stan wraca (pasek 0/5, kronika 0, kamera na Platei, przycisk "Następna pora roku" aktywny), ale okno #koniec zostaje widoczne i zasłania scenę oraz przycisk tury. Spacja nie działa (koniecOtwarty = true). Wyjście tylko przez "Oglądaj wyspę". Powtarzalne (2 niezależne przebiegi).
Przyczyna w kodzie: src/ui/interfejs.js, ui.ustawKoniec(false) (wołane z odNowa) nie ukrywa #koniec ani nie zeruje koniecOtwarty.

### 2. WAŻNY: po "Oglądaj wyspę" nie ma jak zacząć od nowa
Odtworzenie: koniec → "Oglądaj wyspę". Przycisk tury to "Zakończono" (wyłączony), Spacja nic nie robi, brak innego przycisku "Od początku". Pozostaje F5.
Propozycja: stały mały przycisk "Od początku" (np. w pasku) albo Spacja/przycisk na końcu ponownie otwierające ekran końcowy.

### 3. WAŻNY: karta wydarzenia zasłania obiekt, na który kamera się skupia
Odtworzenie: tura 3 (pokaz dom-1) i tura 1 (skupNa statek) przy 1366×768: karta (środek-dół ekranu) przykrywa dom/statek; widać tylko dach lub maszt (test-etap2-p1-tura3.png, panel-i-karta-1366.png). Przy 1920×1080 dom jest widoczny nad kartą.
Propozycja: przesunąć środek kadru skupNa w górę o wysokość karty albo karta w dolnym rogu.

### 4. DROBNY: ekran tytułowy, "Rozpocznij" przyklejony do ostatniego punktu listy
1366 i 1920: przycisk stoi w tej samej linii co ostatnia pozycja listy, stykając się z jej tekstem ("...kolejne wydarzenia.[Rozpocznij]"; zrzuty test-etap2-tytulowy-1366.png, tyt-1920.png). Rect-y się nie przecinają (przycisk dotyka krawędzi), ale wygląda na nachodzenie. Powinien być pod listą, z odstępem.

### 5. DROBNY: ?pora=... w adresie jest nadpisywane
?pora=zima|lato|jesien: scena ustawia porę, ale silnik w odNowa() wymusza 'wiosna' (pasek pokazuje "Wiosna", scena wraca do wiosny z przejściem). Parametr testowy działa tylko przez window.kolonia.ustawPoreRoku(). Nie wpływa na grę.

### 6. DROBNY: tytuł gry wpisany w kodzie
src/ui/interfejs.js: TYTUL_GRY = "Kolonia: podróż w nieznane, nowe początki" – nazwa jest w „Do ustalenia” (zasada 3), a nie w danych/teksty.json. Warto przenieść do danych i potwierdzić z grupą.

### 7. DROBNY: etykiety "Wymaganie N" widoczne dla gracza
Karty i panele pokazują plakietkę "Wymaganie 1/4/5" – to etykieta robocza z instrukcji, uczeń/odbiorca może jej nie zrozumieć. Decyzja do podjęcia (zostawić dla nauczyciela czy ukryć).

### 8. DROBNY: wygląd (zrzuty)
- Wadi na lądzie (pas wzdłuż strumienia) czyta się jako ciemny, szeroki pas/„rynna” w górę wzgórza; na lądzie widać poziome stopnie/tarasy (test-etap2-kamera-lad.png, pora-jesien-lad.png).
- Z bliska trójkąty terenu wyspy są duże i widoczne jako ciemniejsze płaty (p1-tura3.png); w etapie 1 powierzchnia była gładsza. Stylistyka low-poly, więc do oceny użytkownika.
- Pory roku różnią się subtelnie (zima: ciemniejsze, chłodniejsze morze i światło; jesień: złotawy ląd; lato: jasne). Zimą nie ma wizualnego znaku poza kolorem (zgodnie z klimatem Libii, ale na pasku pora jest jedyną wskazówką).
- Brak: ciemnego pasa na morzu, widocznych krawędzi terenu, migotania cieni (w statycznych zrzutach).

### 9. DROBNY: zoom kółkiem po skrajnym obrocie
W jednym przebiegu po serii skrajnych przeciągnięć (widok z góry, y≈620) 30 kroków kółka "w przód" nie zmieniło pozycji kamery. Przy normalnym użyciu kółko działa (Platea y 224 → 50 i z powrotem). Nie udało się ustalić, czy to limit, czy artefakt Puppeteera; do sprawdzenia ręcznie.

## OK
1. Build: bez błędów, dist/kolonia.html = 4,03 MB (gzip 1,3 MB; etap 1 miał 1,6 MB). OK.
2. file://: ekran tytułowy → Rozpocznij (przycisk i Spacja) → 5 tur (przyciski oraz Spacja/→, 7 wydarzeń) → ekran końcowy → "Od początku" → drugie przejście. Stan po restarcie: pasek 0/5, kronika 0, kamera na Platei, statek na miejscu (-57.3, 106.8), dom widoczny, przycisk aktywny. Statek po animujObiekt wraca na końcu trasy; w danych przykładowych statek się nie rusza. Łódź kursuje w pętli niezależnie od restartu (patrol z założenia, nie wraca na "start"; to nie błąd). Wyjątek: błędy 1 i 2 powyżej.
3. Kamera: Całość/Platea/Ląd/Reset dają sensowne kadry (zrzuty kamera-*.png). Reset = ten sam kadr co Platea. Szybkie klikanie 8 widoków pod rząd: kamera kończy w ostatnim (Ląd), stabilnie. Skrajne obracanie/oddalanie/pan: minimalna wysokość kamery 79,7 m, zawsze 79,5+ m nad terenem lub falą; brak wejścia pod wodę lub teren (zrzuty kamera-skrajny-dol, zoom-out-nisko, pan).
4. Kliknięcia: dom-1 "Dom osadnika", statek "Statek osadników", lodz "Łódź przewozowa" otwierają panele; prawy przycisk nie otwiera; Esc i X zamykają. Przy 1366×768 panel (prawy górny róg) nie zasłania przycisków widoków, przycisku tury ani kroniki, także razem z kartą.
5. Pory: zima/lato/jesień (przez API) i zmiana pory w trakcie tur działają bez błędów i skoków (zrzuty P-*.png, tura2-przejscie-pory-*.png). Najdłuższa klatka podczas tur 0,4 s przy SwiftShader, bez klatek >0,5 s.
6. Wydajność (SwiftShader, CPU): calosc ~8 kl./s (niska 8,5; wysoka 8,1), platea ~7,5–8 (82–83 wywołania, 191–208 tys. trójkątów), lad ~8,6 (44 wywołania, 165 tys.). Auto-jakość działa (przy <40 kl./s przełącza na niską z komunikatem w konsoli). Różnica niska/wysoka mała na CPU; realnej płynności na GPU nie da się tu ocenić. Czas startu sceny ok. 0,3–0,6 s.
7. UI: czcionki 18–24 px na obu rozdzielczościach, kontrast dobry (jasny tekst na ciemnym, plakietki Fakt/Fikcja czytelne). Kronika: zwinięta od startu przy 1366, rozwinięta przy 1920 (>=1500), przycisk zwija/rozwija, przewija się, nie zasłania przycisków. Oś czasu czytelna. Zakładki "Historia kontra fikcja" i "Źródła" działają, Esc zamyka. Wyjątek: błąd 4.
9. ZRODLA.md: wszystkie 13 plików GLB w assets/modele/ (amfora, drzewo-oliwne, kosz, koza, lodz, naczynia, oltarz, oltarz-2, owca, postac, skrzynia, statek-kupiecki, swiatynia) mają wpis; paczka LowPolyGreekTemple_v1.0 wpisana osobno (licencja własna, bez wymogu atrybucji). Wszyscy autorzy CC BY (anreiterlorenz, KillianHzr, Alexandre Thomas, Poly by Google, Bruno Oliveira, Paul Spooner, jeremy) są w zakładce "Źródła" (z licencją i linkiem). Drobna uwaga: paczki reodesuxz nie ma w zakładce (niewymagane).
Teksty: bez zakazanych treści i błędów językowych w widocznych tekstach (poza celowymi znacznikami). Zrozumiałość dobra; tytuł "Wymaganie N" patrz punkt 7.
8. Ogólny urok: spójny z etapem 1 (paleta, morze z płyciznami, piana, statek z brył); nowy ląd Libii i wyspa wyglądają wiarygodnie jako płaska wyspa przy wybrzeżu; ptaki i łódź ożywiają scenę.
