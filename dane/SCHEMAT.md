# Schemat danych (dla historyka)

Prawdziwe dane: `dane/wydarzenia.json` i `dane/teksty.json`. Dopóki ich nie ma, program bierze
tymczasowe `dane/przyklad/*` (każdy tekst zaczyna się od „[TYMCZASOWE]”). Wystarczy dodać oba pliki
w katalogu `dane/` i przebudować. Pliki muszą być poprawnym JSON (cudzysłowy ", bez przecinka na końcu).
Dane są wczytywane przy budowaniu (nie przez fetch), więc po każdej zmianie: `zbuduj.cmd`.

## dane/wydarzenia.json
```
{
  "start": { "etykieta", "rok", "pora", "mieszkancy", "akcje": [] },
  "tury": [
    { "nr": 1, "etykieta": "Wypłynięcie", "rok": 630, "pora": "wiosna", "mieszkancy": 200,
      "wydarzenia": [
        { "id": "wyplyniecie", "tytul": "...", "tekst": "... (do 80 słów)",
          "wymaganie": 1, "fakt": true, "kronika": "Jedno zdanie do kroniki.",
          "akcje": [ { "typ": "skupNa", "cel": "statek" } ] }
      ] }
  ]
}
```
- `start`: stan przed pierwszą turą (punkt „wypłynięcie” na osi czasu). `akcje` wykonują się też po „Od początku”.
- `rok`: liczba (wyświetlana jako „630 p.n.e.”) albo tekst (wyświetlany bez zmian, np. znacznik).
- `pora`: `wiosna`, `lato`, `jesien`, `zima` (ustawia też wygląd wyspy).
- `mieszkancy`: liczba (licznik animuje zmianę) albo tekst.
- `etykieta` tury: krótki podpis na osi czasu, do ok. 12 znaków (przy 10 turach; dłuższy zawija się, pełny tekst w podpowiedzi).
- `wymaganie`: 1–6 albo `null`; w interfejsie jako temat: 1 Skąd i dokąd, 2 Czas zakładania, 3 Współpraca z metropolią, 4 Władza, 5 Mieszkańcy, 6 Korzyści.
- `fakt`: `true` = fakt historyczny, `false` = fikcja symulacji.
- `kronika`: jedno zdanie zapisywane w kronice po wydarzeniu.
- Tur może być dowolnie wiele (ostatnia kończy symulację). W turze może być kilka wydarzeń,
  odtwarzają się po kolei; każde czeka na „Dalej”.

### Akcje na scenie (`akcje`)
| typ | cel | działanie |
|---|---|---|
| `pokaz` | id obiektu | pokazuje obiekt (i kieruje na niego kamerę; `"przelot": false` wyłącza) |
| `ukryj` | id obiektu | ukrywa obiekt |
| `podswietl` | id obiektu | podświetla na kilka sekund |
| `skupNa` | id obiektu lub miejsca | kamera podlatuje do celu |
| `widok` | `calosc`, `platea`, `lad` | ustawia widok kamery |
| `animuj` | id obiektu | przesuwa obiekt po `"trasa": [id miejsc lub {x,z}]`, `"czas"` w sekundach |

Id obiektów: `dom-1`, `statek`, `lodz`. Id miejsc: `oboz`, `przystan-platea`, `miejsce-pamieci`, `agora`,
`swiatynia`, `dzielnica-1..3`, `port`, `pola`, `zrodlo`. Nieznane id jest pomijane (ostrzeżenie w konsoli).

## dane/teksty.json
```
{
  "tytulowy": { "tytul": "tytuł gry (opcjonalnie)", "opis": "krótki opis na ekranie tytułowym" },
  "koniec":   { "tytul": "...", "tekst": "..." },
  "obiekty":  { "dom-1": { "tytul", "tekst", "wymaganie", "fakt" } },
  "fakty":    [ { "temat": "...", "fakt": "...", "fikcja": "..." } ],
  "zrodla":   { "ogolne": [ { "tytul", "opis", "link" (opcjonalnie) } ],
                "modele": [ { "nazwa", "autor", "licencja", "link" } ] }
}
```
- `obiekty`: panel po kliknięciu obiektu na scenie (klucz = id obiektu). Brak wpisu = panel „brak opisu”.
- `fakty`: zakładka „Historia kontra fikcja”, jeden wiersz na temat (dwie kolumny).
- `zrodla.modele`: autorzy modeli 3D (CC BY wymaga podania autora); odpowiada `ZRODLA.md`.

## Zmiany względem pierwszej propozycji
Dodano `start`, `etykieta` (oś czasu), `koniec`, `tytulowy`, `fakt` w obiektach, akcję `animuj`;
`rok` i `mieszkancy` mogą być tekstem.
