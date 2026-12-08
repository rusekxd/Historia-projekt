# Symulacja kolonii: schemat pracy

```
                         TY
          (akceptujesz etapy, podejmujecie decyzje w grupie)
                          │
                          ▼
     ┌──────────────────────────────────────────────┐
     │   AGENT GŁÓWNY: Claude Code (Opus)           │
     │   • wie, co się dzieje (pamięć: CLAUDE.md)   │
     │   • sam aktualizuje CLAUDE.md                │
     │   • buduje symulację etapami                 │
     └──────────────┬───────────────────┬───────────┘
                    │                   │
   podagenci Claude │                   │ zadania przez „agy -p”
   (wewnątrz Claude │                   │ (subskrypcja Antigravity)
          Code)     ▼                   ▼
   ┌────────────────────────┐  ┌──────────────────────────────┐
   │ programista-3d         │  │ łowca modeli → assets/modele │
   │ programista-logiki     │  │ research     → dane/research │
   │ historyk               │  │ recenzja     → raporty/      │
   │ tester                 │  │ (Carbon lub inny mocny model)│
   └────────────────────────┘  └──────────────────────────────┘

Claude BUDUJE  ·  Antigravity SZUKA, SPRAWDZA I OCENIA
```

Wynik: jeden plik `dist/kolonia.html` do oddania (termin 22 grudnia 2026).

---

## Instrukcja krok po kroku

### 1. Przygotuj folder
1. Rozpakuj paczkę. Folder `kolonia-repo` to główny folder projektu.
   Folder `.claude` może być ukryty, nie usuwaj go.
2. Otwórz terminal w tym folderze i zrób z niego repozytorium git:
   `git init` → `git add .` → `git commit -m "start"`.
   (oIDE wymaga gita, a przy okazji możesz cofnąć każdą zmianę agenta.)

### 2. Przygotuj Antigravity
1. Uruchom raz `agy` normalnie i zaloguj się. Bez tego tryb automatyczny nie zadziała.
2. Wpisz `agy models` i zobacz, jakie modele masz w subskrypcji.

### 3. Uruchom agenta głównego
W oIDE: Spawn → CLI: Claude Code → preset Quality (Opus prowadzi) → projekt: `kolonia-repo`.
(Bez oIDE: wpisz `claude` w terminalu w tym folderze.)

W polu Goal wklej:
> Przeczytaj CLAUDE.md i instrukcje_kolonia.md. Najpierw przygotowanie:
> uruchom `agy models`, wybierz najmocniejszy model jako MODEL_RECENZENTA, przetestuj
> `agy -p "napisz: działa"` i wpisz wyniki do sekcji „Konfiguracja” w CLAUDE.md.
> Potem pokaż mi listę dostępnych podagentów i plan etapu 1. Nie zaczynaj budowy,
> dopóki nie zaakceptuję planu.

W polu Context dołącz `instrukcje_kolonia.md`.

### 4. Sprawdź, czy wszystko działa
- Agent wypisał czterech podagentów? Podagenci działają.
- Test `agy` dał „działa”? Antigravity działa.
- W CLAUDE.md pojawił się model recenzenta? Agent umie aktualizować swoją pamięć.
Jeśli coś nie działa, skopiuj komunikat błędu i wróć z nim do czatu.

### 5. Ustalcie decyzje w grupie
Przed etapem 4 agent zapyta o punkty „Do ustalenia” (nazwy miast, rok, ustrój,
liczba osadników). Najlepiej ustalcie je wcześniej razem i wklejcie agentowi.

### 6. Praca na co dzień
- Jedna sesja = jeden etap albo jego część. Na start sesji wystarczy:
  „Przeczytaj CLAUDE.md i kontynuuj”.
- Po każdym etapie: obejrzyj efekt, przeczytaj recenzję z `raporty/`, zaakceptuj albo popraw.
- Po każdym zaakceptowanym etapie zrób commit w gicie.

---

## Jak lepiej wykorzystać subskrypcję Antigravity
- **Wszystko, co jest szukaniem albo czytaniem, idzie do Antigravity.** Modele, fakty
  historyczne, inspiracje wyglądu greckich kolonii. Limit Claude zostaje na budowanie.
- **Recenzja po każdym etapie mocnym modelem** (np. Carbon). Inny model wyłapuje inne błędy
  niż ten, który pisał kod.
- **Korekta tekstów.** Gotowe teksty historyka można dać do recenzji pod kątem polszczyzny
  i zrozumiałości dla klasy.
- **Paczki zamiast pojedynczych zadań.** Wszystkie modele etapu w jednym zleceniu
  zużywają mniej limitu niż dziesięć osobnych.
- **Pilnuj limitu.** Jest wspólny dla aplikacji, CLI i innych narzędzi Google. Zostaw zapas
  na ostatni tydzień, kiedy będzie najwięcej poprawek.
