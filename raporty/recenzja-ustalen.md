# Recenzja ustaleń (`dane/propozycja-ustalen.md`)

Propozycja spełnia cel i pokrywa wymagania 1–6 bez zakazanych treści, wymaga jednak skrócenia i korekty chronologii. Kod (`silnik.js`, `modele.js`, `interfejs.js`) działa poprawnie, wydajnie i czytelnie na rzutniku (18–26 px).

## Rozstrzygnięcia

| Punkt | Wybór | Uzasadnienie |
|---|---|---|
| Metropolia | **Petrosa** („Skalista”) | Fonetyczna po polsku, tłumaczy brak ziemi i nie koliduje z żadną polis (odpadają historyczne *Anemosa* w Arkadii i *Melainai*). |
| Kolonia i obóz | **Kalikrene** („Piękne Źródło”); obóz **bez nazwy** | Utrwala powód przeprowadzki (woda), nie była miastem (w Atenach istniało źródło *Kallirrhoe*), a brak nazwy obozu eksponuje Plateę. |
| Założyciel | **Eudoros** („Dobry Dar”) | Proste imię z *Iliady* (XVI 179), niezwiązane z Cyreną i wolne od kolizji z tragikiem Agatonem czy Filonem z Aleksandrii. |
| Rok i ludność | **632–612 p.n.e.**; **100 → 600** | Rok 630 na lądzie zgadza się z podręcznikami, a 600 osób odpowiada szacunkom dla młodej kolonii po oznaczeniu uproszczenia. |
| Ustrój (wym. 4) | **Wariant A** (wybierany oikista + Rada Siedmiu + zgromadzenie) | Jasno określa źródło i granice władzy bez ryzyka treści totalitarnych i bez wątku śmierci króla. |
| Liczba tur | **10 tur** (14–16 wydarzeń, ~1000 słów) | 12 tur (13 kropek na `#os-czasu`, ~79 px/kolumnę przy 1366 px) ściśnie podpisy, a 27 kart zamieni symulację w pokaz slajdów. |
| Kapłanka Melisa | **Wprowadzić** | Naturalnie obsadza przewóz świętego ognia, pokazuje rolę kobiet w kulcie i wykorzystuje `postac.glb`. |
| Trudne strony | **Pominąć wzmiankę o nierównościach** | Ogólnik o nierównościach zahacza o zakaz tematów niewolnictwa/wyzysku; wystarczy suchy fakt o głosowaniu dorosłych mężczyzn-obywateli. |
| Pole `"przeskok"` | **Nie dodawać** | Obecny `silnik.js` obsłuży skoki krótką etykietą osi, pierwszym zdaniem karty i wpisem w kronice bez zmian w kodzie. |

## Uwagi według priorytetu

- **Krytyczne:**
  1. **Sprzeczność w turach 4–6:** Wiosna 631 po wiośnie 632 to dopiero **1 rok**, a przeskok *„lato–zima 631: siew na lądzie i budowa domów”* wypada **przed** przeprawą w T6 (wiosna 630). Przeskok 631 musi odbyć się jeszcze na Platei.
  2. **Przeładowanie i `#os-czasu`:** Skrócić do **10 tur** (połączyć T7+T8, handel z T10 włączyć do T9/T11), maks. 1–2 karty/turę (do 60 słów), etykiety osi do 10–12 znaków.
- **Ważne:**
  3. **Niespójność z B-kompakt (T4–T5):** Wg `CLAUDE.md` kryzys wodny rozwiązuje rozmowa z miejscowymi i **rada metropolii** — statek z Petrosy powinien przypomnieć wskazówkę z Delf.
  4. **Zakaz przemocy (pkt 7.12–13):** W faktach pominąć karę śmierci i klątwy woskowe ze Steli Założycieli oraz obrzucanie powracających pociskami (Herodot IV 156).
  5. **Obiekty klikalne w `scena.js`:** `zarejestruj()` obejmuje dziś tylko `dom-1`, `statek`, `lodz` (`MIEJSCA_ZABUDOWY` nie są klikalne). Dodać w etapie 4: `oboz`, `swiatynia`, `ognisko`, `stela-praw`, `statek-kupiecki`, `pola`, `zrodlo`.
- **Drobne:**
  6. **Źródła i UI:** Strażnik przystani w T6 to fikcja `[W]` (w IV 157 został tylko na czas rejsu do Delf); nazwę *Kyre* podaje Kallimach (*Hymn* 2.88), nie Herodot (IV 158: *Źródło Apollina*). Przycisk `'Oglądaj wyspę'` zmienić na `'Oglądaj kolonię'`.
  7. **Modele 3D:** Z internetu (posiadane GLB, nie szukać nowych): `swiatynia`, `lodz`, `postac`, `owca`, `koza`, `amfora`, `skrzynia`, `kosz`, `oltarz`, `statek-kupiecki` (usunąć `water*`, scalić materiały) + z `LowPolyGreekTemple_v1.0/GLB/`: `column_row` (stoa), `brazier` (`ognisko`), `god_stele` (`stela-praw`), `fountain` (źródło); odrzucić `oltarz-2.glb` i `drzewo-oliwne.glb`. Z kodu: teren, morze, 2 pentekontery, szałasy i domy z cegły mułowej (`dom.js`), nabrzeże, pola, oliwki, sylfion.

## Wyniki sprawdzenia faktów

- **Nazwy:** Brak polis *Petrosa* i *Kalikrene*; istniały *Anemosa* ([Pleiades 570080](https://pleiades.stoa.org/places/570080)) i *Melainai* ([Pleiades 540939](https://pleiades.stoa.org/places/540939)); Eudoros w *Iliadzie* ([Il. 16.179](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0133:book=16:card=168)).
- **Ogień z *prytanejonu*:** Zwyczaj ogólnogrecki (I. Malkin, *Religion and Colonization*, 1987, r. 3; *Etym. Magn.* s.v. *Prytaneia*; por. [Hdt. 1.146](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0126:book=1:chapter=146)), brak świadectwa dla Thery/Cyreny.
- **Apollo Karnejos (Thera → Cyrena):** Potwierdzony u Pindara ([Pyth. 5.72–81](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0162:book=P.:poem=5)) i Kallimacha ([Hymn 2.71–88](https://www.theoi.com/Text/CallimachusHymns1.html)).
- **Giligamowie i sylfion:** Wybrzeże z Plateą i Aziris, sylfion od Platei po Syrtę ([Hdt. 4.169](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0126:book=4:chapter=169)).
- **Stela Założycieli (*IGCyr* 011000 / *SEG* 9.3):** Gwarantuje powrót i zwrot majątku po **5 latach** niepowodzeń oraz obywatelstwo i ziemię dla późniejszych przybyszów z Thery ([IGCyr 011000](https://igcyr.unibo.it/igcyr011000)).
- **Przekład S. Hammera (IV 157–158, „Czytelnik”):** Aziris: *„zamykają je z obu stron najpiękniejsze wzgórza lesiste, a z jednej strony mimo płynie rzeka”*; pod Cyreną: *„Hellenowie, tu wam dogodnie jest zamieszkać, bo niebo tutaj jest przedziurawione”* ([Hdt. 4.158](https://www.perseus.tufts.edu/hopper/text?doc=Perseus:text:1999.01.0126:book=4:chapter=158)).

## Propozycje ulepszeń (maks. 3)

1. **Cytat S. Hammera o „przedziurawionym niebie” w faktach:** Autentyczny cytat z Herodota podniesie ocenę merytoryczną u nauczyciela.
2. **Płomień na `brazier.glb` + ciepłe `PointLight`:** Migoczący ogień z Petrosy wizualnie połączy tury 1 i 7 małym nakładem pracy.
3. **Wiersz „Skala mapy (2,5 / 12 / 60 km)” na górze faktów:** Od razu wyjaśni nauczycielowi skrót geograficzny naprzeciw Platei.

GOTOWE
