# Raport modeli 3D — etapy 4–5 (kolonia Platea, VII w. p.n.e.)

Data pobrania: 2026-12-08
Styl odniesienia: `raporty/zrzuty/etap1-po-poprawkach-*.png` (stylizowany low-poly, płaskie kolory, ciepła paleta śródziemnomorska, bez materiałów półprzezroczystych).

## Pobrane modele

| Plik | Rozmiar | Licencja | Pasuje stylem? |
|---|---|---|---|
| `assets/modele/owca.glb` | 153,3 KB (156 948 B) | CC0 1.0 | Tak — fasetowana owca low-poly, płaskie kolory (0 tekstur, 610 trójkątów, nieprzezroczysta, Quaternius — ten sam styl co `drzewo-oliwne.glb`). Zawiera 2 animacje (`Armature\|Idle`, `Armature\|Jump`). |
| `assets/modele/koza.glb` | 43,6 KB (44 692 B) | CC-BY 3.0 | Tak — fasetowana koza low-poly w ciepłych odcieniach brązu i bieli (622 trójkąty, 1 płaska paleta PNG 32×32 px / 124 B, `metallic=0`, `roughness=1`, nieprzezroczysta, Poly by Google). |
| `assets/modele/amfora.glb` | 30,2 KB (30 964 B) | CC-BY 3.0 | Tak — terakotowa grecka amfora low-poly z pasami w stylu geometrycznym pasującym do VII w. p.n.e. (448 trójkątów, 0 tekstur, `metallic=0`, `roughness=1`, nieprzezroczysta, Bruno Oliveira). |
| `assets/modele/naczynia.glb` | 93,0 KB (95 204 B) | CC-BY 3.0 | Tak — dodatkowy zestaw 8 glinianych naczyń/dzbanów na targ (3 840 trójkątów, 0 tekstur, płaskie jasne kolory, `metallic=0`, `roughness=0,90`, nieprzezroczyste, Paul Spooner). |
| `assets/modele/skrzynia.glb` | 35,0 KB (35 812 B) | CC0 1.0 | Tak — dodatkowa drewniana skrzynia targowa/portowa w tym samym stylu Quaterniusa (784 trójkąty, 0 tekstur, nieprzezroczysta). |
| `assets/modele/kosz.glb` | 126,7 KB (129 732 B) | CC-BY 3.0 | Tak — dodatkowy kosz targowy w ciepłym odcieniu terakoty/wikliny (1 932 trójkąty, 0 tekstur, `metallic=0`, `roughness=0,97`, nieprzezroczysty, Poly by Google). |
| `assets/modele/oltarz.glb` | 57,0 KB (58 380 B) | CC0 1.0 | Tak — klasyczny kamienny prostopadłościenny ołtarz/postument (*bomos*) ze schodkową bazą i gzymsem (1 182 trójkąty, 0 tekstur, płaski kolor jasnego kamienia, nieprzezroczysty, Quaternius). |
| `assets/modele/postac.glb` | 470,3 KB (481 600 B) | CC0 1.0 | Tak — prosta stylizowana postać low-poly w krótkiej terakotowej tunice/peplosie (1 786 trójkątów, 0 tekstur, nieprzezroczysta, Quaternius). Zawiera 11 animacji, w tym chód (`HumanArmature\|Female_Walk`), stanie (`Female_Idle`, `Female_Standing`) i siedzenie (`Female_Sitting`). |
| `assets/modele/lodz.glb` | 15,5 KB (15 840 B) | CC-BY 3.0 | Tak — mała drewniana łódź wiosłowa z ławkami i parą wioseł (260 trójkątów, 0 tekstur, `metallic=0`, nieprzezroczysta, ciepły brąz, jeremy). Idealna do kursowania wyspa–ląd. |

## Uwagi techniczne i jakościowe

- **Walidacja glTF 2.0**: Wszystkie 9 nowych plików w `assets/modele/` to poprawne binarne pliki glTF 2.0 (`.glb`), bez zewnętrznych odwołań (`ext=0`), bez materiałów półprzezroczystych (`alphaMode=OPAQUE`), o łącznym rozmiarze ok. **1,02 MB** (każdy poniżej 0,5 MB).
- **Tekstury**: 8 z 9 modeli ma 0 tekstur bitmapowych (czyste kolory materiałów); jedyna tekstura to 32×32 px (124 B) płaska paleta w `koza.glb` (znacznie poniżej limitu 1024 px).
- **Materiały metaliczne**: Modele Poly by Google / Bruno Oliveira / Paul Spooner / jeremy mają `metallicFactor = 0`. Modele Quaterniusa z eksportu Poly Pizza (`owca.glb`, `skrzynia.glb`, `oltarz.glb`, `postac.glb`) mają domyślny `metallicFactor = 0.4` (identycznie jak istniejące `drzewo-oliwne.glb`) — jeśli silnik w scenie nie nadpisuje `metalness`, warto przy ładowaniu ustawić `metalness = 0` dla pełnej spójności matowej.
- **Świątynia (`swiatynia-2.glb`) — pominięto**: Istniejący model `assets/modele/swiatynia.glb` (*Greek Temple* by Alexandre Thomas / Ashtom, CC-BY 3.0, 385,6 KB, 5 212 trójkątów, 0 tekstur) jest już bardzo czystą, pełną perypteralną świątynią dorycką. W darmowych repozytoriach z automatycznym pobraniem nie znaleziono ładniejszego modelu w spójnym stylu, więc zgodnie z instrukcją pominięto `swiatynia-2.glb`.

## Lista braków (do pobrania ręcznie)

1. **`stoa.glb` (grecka stoa / portyk z kolumnami na agorę)** — brak darmowego modelu greckiej stoi z bezpośrednim automatycznym pobraniem GLB (na Poly Pizza / Quaternius / Kenney są wyłącznie pojedyncze kolumny lub średniowieczne stragany).
   - **Najlepszy wybór — do pobrania ręcznie (itch.io, 0 USD / Name your own price):** **Low Poly Greek Temple Pack - Free 3D Assets** (autor: `reodesuxz`) — https://reodesuxz.itch.io/low-poly-greek-temple-pack
     - Licencja ze strony pobrania: *Free for personal and commercial projects. No attribution required. Please do not resell or redistribute the files.*
     - Zawartość: archiwum ZIP 404 KB z 26 osobnymi modelami `.glb` (flat-shaded low-poly, 0 tekstur, terakotowe dachy i białe kolumny — dokładnie paleta z `etap1-po-poprawkach-*.png`), w tym grecki portyk/stoa z kolumnadą, tolos/świątynia z terakotowym dachem, ołtarz z ogniem, stela, amfora i pitos.
   - **Alternatywa — do pobrania ręcznie (Sketchfab, wymaga darmowego konta):** **Doric Building** (autor: `nuzly`, licencja: CC Attribution, 6 186 ścianek) — https://sketchfab.com/3d-models/doric-building-012e0a897e154d669fcc15046a7f308c

2. **`statek-kupiecki.glb` (starożytny grecki/śródziemnomorski statek handlowy z żaglem)** — wszystkie automatycznie pobieralne żaglowce na Poly Pizza / Quaternius / Kenney to nowożytne galeony z armatami, nowoczesne jachty z żaglami trójkątnymi albo łodzie wikingów (odrzucone).
   - **Najlepszy wybór — do pobrania ręcznie (Sketchfab, wymaga darmowego konta):** **Greek Merchant ship** (autor: `anreiterlorenz`) — https://sketchfab.com/3d-models/greek-merchant-ship-7dc636bb5f284f5ca6f63bf9c7de78ba
     - Licencja ze strony pobrania: **CC Attribution**
     - Parametry i styl: tylko **3 428 ścianek**, low-poly, płaskie kolory, wierny starożytny grecki statek handlowy (*holkas*) z pojedynczym żaglem rejowym, wiosłem sterowym i amforami na pokładzie (bez wikingów, bez armat, bez koła sterowego).
   - **Alternatywa — do pobrania ręcznie (Sketchfab):** **Low Poly Ancient Dhow Ship** (autor: `Nisa Nurul Azizah`, licencja: CC Attribution, 1 554 ścianki) — https://sketchfab.com/3d-models/low-poly-ancient-dhow-ship-f25b4552dce24d379833160dd217db84

3. **Opcjonalny zamiennik ołtarza — do pobrania ręcznie (Sketchfab):** jeśli obok pobranego `assets/modele/oltarz.glb` (Quaternius) potrzebny będzie ołtarz z wolutami: **Greek altar - Low Poly** (autor: `KillianHzr`, licencja: CC Attribution, 728 ścianek) — https://sketchfab.com/3d-models/greek-altar-low-poly-a95da6a647c246e7a6f3b51ec11904b4

GOTOWE
