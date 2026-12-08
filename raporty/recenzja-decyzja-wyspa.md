# Recenzja decyzji: kształt symulacji (etapy 2–5)

**Werdykt:** **Wariant B w wersji kompaktowej (B-kompakt)** pod twardymi warunkami, z awaryjnym cięciem do **C**. **A** przekreśla cel rozwiniętego państwa (miasto na bezwodnych 20 ha wygląda jak wioska i przeczy brakowi wody oraz znalezisk z VII w. p.n.e.), a **C** psuje dydaktykę 3D (przełom i pola są tylko w tekście, a miasto rośnie na skale bez wody). Rekomendacja B ma jednak **trzy słabe punkty**: za długi czas prac 3D (7–9 dni), pułapkę geograficzną naprzeciw Ulby i za szeroką cieśninę (700 m).

## Ocena merytoryczna i wymagania 1–6
- **Wymóg „wyspa Platea”:** B nie odejdzie od tematu, **jeśli** po przeprowadzce Platea nie opustoszeje, lecz zostanie morską bramą polis (przystań, latarnia, okręg pamięci założycieli) widoczną w jednym kadrze z lądem.
- **Uczciwość miasta „naprzeciw wyspy”:** Uczciwe po podpisaniu **dwóch** uproszczeń. Prawdziwy brzeg 2,5 km naprzeciw Dżazirat al-Ulba to sucha Marmaryka ze słoną laguną Ajn al-Ghazala (słodkie źródła są 10–12 km dalej, a żyzne Aziris/Wadi al-Chalig ~60 km na płn.-zach.). Sam Herodot (IV 157) pisał jednak o Aziris „naprzeciw wyspy” — w „Faktach i fikcji” podpiszcie więc: (1) **skrót przestrzenny** (zbliżenie cieśniny, źródeł i zielonego wadi) oraz (2) **fikcyjność samego miasta**.
- **Wymagania 1–6 i zakazane treści:** B naturalnie pokrywa wszystkie 6 punktów (pkt 2: etapy obóz → polis; pkt 3: rada i pomoc metropolii przy kryzysie wodnym; pkt 6: zboże, oliwa, sylfion, port). Pokojowa pomoc Libijczyków omija przemoc; przy ustroju i ludności (pkt 4–5) pominąć niewolnictwo.

## Modele 3D dla wariantu B
- **Z internetu (GLB, low-poly, `metalness=0`):** świątynia (`swiatynia.glb` — wyłączyć przezroczystość `mat25`), *stoa* na agorę, ołtarz/stela założyciela, statek kupiecki, owce/kozy, amfory. **Odrzucić:** `drzewo-oliwne.glb` (czarna korona, brak instancingu).
- **Z kodu (`InstancedMesh` / `mergeGeometries`):** teren wyspy i zatoki z wadi, szałasy obozu, 2–3 warianty domów (cegła mułowa → dachówka), obecna *pentekontera*, nabrzeże, pola (*kleroi*), oliwki, słonorośla.

## Uwagi według priorytetu
- **Krytyczne:**
  1. **Budżet 7–9 dni na 3D (zostało 14 dni do 22.12):** Grozi zawaleniem tur, kroniki, 6 paneli i testów. **Warunek:** maks. **4–5 dni** na scenę; ląd to tylko wycinek wybrzeża z jednym wadi (~500×400 m). Punkt cięcia **13.12**: brak ≥40 FPS na dwubrzegu = natychmiastowy powrót do **C**.
  2. **Cieśnina 700 m jest za szeroka na rzutnik:** Rozbije kadr na dwa małe brzegi i puste morze. Skrócić wizualnie do **300–400 m**.
- **Ważne:**
  3. **Ustalenia przed Etapem 3:** Zamknąć nazwy metropolii i kolonii, ustrój, liczbę osadników i liczbę tur (np. 12–16 pór roku).
  4. **Wydajność i `file://`:** Domy łączyć przez `mergeGeometries`, pola/drzewa jako `InstancedMesh`, JSON przez statyczny `import` (nie `fetch`), tekst UI min. `18–20 px`.
- **Drobne:**
  5. **Nazewnictwo:** Nie nazywać wymyślonego miasta „Aziris” ani „Cyreną” — zostawić je wyłącznie w panelu historycznym.

## Propozycje ulepszeń (maks. 3)
1. **Trzy widoki kamery (`Całe państwo`, `Wyspa Platea`, `Miasto na lądzie`):** Na rzutniku jednym kliknięciem pokazują drogę od obozu do cywilizacji.
2. **Kursująca łódź między wyspą a lądem:** Prosta animacja `lerp` wizualnie spaja Plateę i nowe miasto.
3. **Ramka „Fakty a symulacja” ze skalą (2,5 / 12 / 60 km):** Nauczyciel od razu doceni świadomy skrót geograficzny.

GOTOWE
