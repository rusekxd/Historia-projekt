// Interfejs użytkownika (po polsku): ekran tytułowy, pasek, kronika, panele, oś czasu, zakładki.
// Treści historyczne pochodzą wyłącznie z danych (teksty.json / wydarzenia.json); tu tylko etykiety.
import { h, plakietki, animujLiczbe, ikona, IKONY } from './dom.js';
import { PORY, formatujRok } from '../tury/silnik.js';

const TYTUL_GRY = 'Kolonia: podróż w nieznane, nowe początki'; // domyślny; nadpisuje teksty.tytulowy.tytul

/**
 * Buduje interfejs. Zwraca obiekt `ui` dla silnika tur oraz funkcje sterujące.
 * @param {{ api: object, dane: object, teksty: object, akcje: object }} p
 *   akcje: { nastepna(), odNowa(), start() } podpinane przez main.js
 */
export function stworzInterfejs({ api, dane, teksty, akcje }) {
  const korzen = h('div', { id: 'ui' });
  document.body.append(korzen);
  const ma = (n) => typeof api[n] === 'function';

  let tytulOtwarty = true;
  let oknoOtwarte = false;
  let kartaDalej = null; // funkcja zamykająca bieżącą kartę wydarzenia
  let koniecOtwarty = false;
  let koniecGry = false;

  // ---------- Pasek górny ----------
  const polaPaska = {
    rok: h('span', { class: 'wartosc', id: 'pasek-rok' }),
    pora: h('span', { class: 'wartosc', id: 'pasek-pora' }),
    mieszkancy: h('span', { class: 'wartosc', id: 'pasek-mieszkancy' }),
    tura: h('span', { class: 'wartosc', id: 'pasek-tura' }),
  };
  const pole = (etykieta, el) => h('div', { class: 'pole' }, h('span', { class: 'etykieta' }, etykieta), el);
  const przyciskHistoria = h('button', { class: 'przycisk zwoj', id: 'btn-historia', onclick: () => otworzOkno('historia') }, 'Historia kontra fikcja');
  const przyciskZrodla = h('button', { class: 'przycisk zwoj', id: 'btn-zrodla', onclick: () => otworzOkno('zrodla') }, 'Źródła');
  const pasek = h('header', { id: 'pasek' },
    pole('Rok', polaPaska.rok), pole('Pora roku', polaPaska.pora),
    pole('Mieszkańcy', polaPaska.mieszkancy), pole('Tura', polaPaska.tura),
    h('div', { class: 'rozpychacz' }), przyciskHistoria, przyciskZrodla);

  // ---------- Kronika ----------
  const listaKroniki = h('div', { class: 'kronika-lista', id: 'kronika-lista' });
  const licznikKroniki = h('span', { id: 'kronika-licznik', title: 'Liczba wpisów' }, '0');
  const kronika = h('aside', { id: 'kronika', class: 'zwiniete' },
    h('button', { class: 'przycisk zwoj kronika-przelacznik', id: 'btn-kronika', 'aria-expanded': 'false',
      onclick: () => przelaczKronike() }, 'Kronika', licznikKroniki),
    h('div', { class: 'kronika-cialo' },
      listaKroniki));
  function przelaczKronike(otwarta) {
    const otw = otwarta ?? kronika.classList.contains('zwiniete');
    kronika.classList.toggle('zwiniete', !otw);
    document.getElementById('btn-kronika')?.setAttribute('aria-expanded', String(otw));
  }
  let sekcjeKroniki = new Map();
  let liczbaWpisow = 0;

  // ---------- Panel obiektu ----------
  const panelTytul = h('h2', { id: 'panel-tytul' });
  const panelTekst = h('p', { id: 'panel-tekst' });
  const panelZnaczniki = h('div', { id: 'panel-znaczniki' });
  const panel = h('aside', { id: 'panel-obiektu', class: 'ukryty', role: 'dialog', 'aria-labelledby': 'panel-tytul' },
    h('button', { class: 'przycisk zamknij', id: 'panel-zamknij', 'aria-label': 'Zamknij panel', onclick: () => zamknijPanel() }, '×'),
    panelTytul, panelZnaczniki, panelTekst);
  function otworzPanel(id) {
    const wpis = teksty.obiekty?.[id];
    panelTytul.textContent = wpis?.tytul ?? id;
    panelTekst.textContent = wpis?.tekst ?? 'Brak opisu tego obiektu w danych.';
    panelZnaczniki.replaceChildren(plakietki(wpis ?? {}));
    panel.classList.remove('ukryty');
  }
  function zamknijPanel() { panel.classList.add('ukryty'); }

  // ---------- Karta wydarzenia ----------
  const karta = h('section', { id: 'karta', class: 'ukryty', 'aria-live': 'polite' });
  function pokazWydarzenie(w, { ostatnie }) {
    return new Promise((resolve) => {
      const dalej = h('button', { class: 'przycisk glowny', id: 'btn-dalej' },
        ostatnie ? 'Zakończ' : 'Dalej');
      karta.replaceChildren(
        h('h2', {}, w.tytul), plakietki(w), h('p', {}, w.tekst),
        h('div', { class: 'karta-stopka' }, h('span', { class: 'podpowiedz' }, 'Spacja lub →'), dalej));
      karta.classList.remove('ukryty');
      requestAnimationFrame(() => karta.classList.add('wejscie'));
      kartaDalej = () => {
        kartaDalej = null;
        karta.classList.remove('wejscie');
        karta.classList.add('ukryty');
        resolve();
      };
      dalej.addEventListener('click', () => kartaDalej?.());
    });
  }

  // ---------- Dolny pasek: przycisk tury + oś czasu ----------
  const przyciskTury = h('button', { class: 'przycisk glowny', id: 'btn-tura', onclick: () => { document.activeElement?.blur(); akcje.nastepna(); } },
    'Następna pora roku');
  const os = h('ol', { id: 'os-czasu', 'aria-label': 'Oś czasu' });
  const punkty = [dane.start, ...dane.tury].map((t, i) => {
    const li = h('li', { class: 'punkt', title: `${t.etykieta ?? ''} (${PORY[t.pora] ?? ''}, ${formatujRok(t.rok)})` },
      h('span', { class: 'kropka' }), h('span', { class: 'podpis' }, t.etykieta ?? (i === 0 ? 'Początek' : `Tura ${i}`)));
    os.append(li);
    return li;
  });
  const dolny = h('footer', { id: 'dolny' }, przyciskTury, os);

  // ---------- Widoki kamery ----------
  const widoki = h('div', { id: 'widoki' });
  if (ma('widok')) {
    for (const [nazwa, etykieta] of [['platea', 'Platea'], ['lad', 'Ląd'], ['calosc', 'Całość']]) {
      widoki.append(h('button', { class: 'tarcza', 'data-widok': nazwa, title: `Widok: ${etykieta}`, onclick: () => api.widok(nazwa) },
        h('span', { class: 'lico' }, ikona(IKONY[nazwa])), h('span', { class: 'podpis' }, etykieta)));
    }
  }
  if (ma('resetujKamere')) widoki.append(h('button', { class: 'zeton', title: 'Reset kamery', 'aria-label': 'Reset kamery',
    onclick: () => api.resetujKamere() }, ikona(IKONY.reset)));
  if (!widoki.children.length) widoki.classList.add('ukryty');

  // ---------- Okno z zakładkami ----------
  const zakladki = { historia: 'Historia kontra fikcja', zrodla: 'Źródła' };
  const trescOkna = h('div', { class: 'okno-tresc', id: 'okno-tresc' });
  const paskiZakladek = Object.entries(zakladki).map(([k, e]) =>
    h('button', { class: 'zakladka', 'data-zakladka': k, role: 'tab', onclick: () => otworzOkno(k) }, e));
  const okno = h('div', { id: 'okno', class: 'ukryty', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'okno-ramka' },
      h('div', { class: 'okno-gora', role: 'tablist' }, paskiZakladek,
        h('div', { class: 'rozpychacz' }),
        h('button', { class: 'przycisk zamknij', id: 'okno-zamknij', 'aria-label': 'Zamknij okno', onclick: () => zamknijOkno() }, '×')),
      trescOkna));
  okno.addEventListener('click', (e) => { if (e.target === okno) zamknijOkno(); });

  function zrobHistorie() {
    const wiersze = (teksty.fakty ?? []).map((f) =>
      h('div', { class: 'fk-wiersz' },
        h('h3', {}, f.temat),
        h('div', { class: 'fk-kolumny' },
          h('div', { class: 'fk-kol fakt' }, h('strong', {}, 'Fakt historyczny'), h('p', {}, f.fakt)),
          h('div', { class: 'fk-kol fikcja' }, h('strong', {}, 'Fikcja symulacji'), h('p', {}, f.fikcja)))));
    return [h('p', { class: 'wstep' }, 'Co wiemy ze źródeł, a co wymyśliła symulacja.'),
      ...(wiersze.length ? wiersze : [h('p', {}, 'Brak danych.')])];
  }
  function zrobZrodla() {
    const z = teksty.zrodla ?? {};
    return [
      h('h3', {}, 'Źródła historyczne'),
      ...(z.ogolne ?? []).map((s) => h('div', { class: 'zr-wpis' }, h('strong', {}, s.tytul), h('p', {}, s.opis),
        s.link ? h('a', { href: s.link, target: '_blank', rel: 'noopener' }, s.link) : null)),
      h('h3', {}, 'Modele 3D'),
      h('div', { class: 'zr-tabela' },
        h('div', { class: 'zr-wiersz zr-naglowek' }, h('span', {}, 'Model'), h('span', {}, 'Autor'), h('span', {}, 'Licencja')),
        ...(z.modele ?? []).map((m) => h('div', { class: 'zr-wiersz' },
          m.link ? h('a', { href: m.link, target: '_blank', rel: 'noopener' }, m.nazwa) : h('span', {}, m.nazwa),
          h('span', {}, m.autor), h('span', {}, m.licencja)))),
    ];
  }
  function otworzOkno(nazwa) {
    paskiZakladek.forEach((b) => b.classList.toggle('aktywna', b.dataset.zakladka === nazwa));
    trescOkna.replaceChildren(...(nazwa === 'historia' ? zrobHistorie() : zrobZrodla()));
    trescOkna.scrollTop = 0;
    okno.classList.remove('ukryty');
    oknoOtwarte = true;
  }
  function zamknijOkno() { okno.classList.add('ukryty'); oknoOtwarte = false; }

  // ---------- Ekran końcowy ----------
  const koniecOkno = h('div', { id: 'koniec', class: 'ukryty', role: 'dialog' },
    h('div', { class: 'ekran-ramka' },
      h('h1', {}, teksty.koniec?.tytul ?? 'Koniec symulacji'),
      h('p', {}, teksty.koniec?.tekst ?? ''),
      h('div', { class: 'ekran-przyciski' },
        h('button', { class: 'przycisk glowny', id: 'btn-od-poczatku', onclick: () => { document.activeElement?.blur(); akcje.odNowa(); } }, 'Od początku'),
        h('button', { class: 'przycisk zwoj', id: 'btn-ogladaj', onclick: () => { koniecOkno.classList.add('ukryty'); koniecOtwarty = false; } }, 'Oglądaj kolonię'))));

  // ---------- Ekran tytułowy ----------
  const tytulowy = h('div', { id: 'tytulowy', role: 'dialog', 'aria-labelledby': 'tytul-h1' },
    h('div', { class: 'ekran-ramka' },
      h('h1', { id: 'tytul-h1' }, teksty.tytulowy?.tytul ?? TYTUL_GRY),
      teksty.tytulowy?.opis ? h('p', { class: 'opis' }, teksty.tytulowy.opis) : null,
      h('ul', { class: 'instrukcja' },
        h('li', {}, 'Przeciągnij myszą, aby obracać widok.'),
        h('li', {}, 'Prawy przycisk (lub Shift + przeciąganie): przesuwanie.'),
        h('li', {}, 'Kółko myszy: przybliżanie i oddalanie.'),
        h('li', {}, 'Kliknij obiekt, aby zobaczyć informacje.'),
        h('li', {}, 'Przycisk „Następna pora roku” (lub Spacja) uruchamia kolejne wydarzenia.')),
      h('button', { class: 'przycisk glowny', id: 'btn-start', onclick: () => zamknijTytulowy() }, 'Rozpocznij')));
  // Dopóki ekran tytułowy jest otwarty, reszta interfejsu jest nieaktywna (Tab trafia tylko w „Rozpocznij”).
  const podTytulowym = () => [pasek, kronika, widoki, panel, karta, dolny];
  function zamknijTytulowy() {
    if (!tytulOtwarty) return;
    tytulOtwarty = false;
    podTytulowym().forEach((el) => { el.inert = false; });
    tytulowy.classList.add('znika');
    setTimeout(() => tytulowy.classList.add('ukryty'), 400);
    akcje.start?.();
  }

  korzen.append(pasek, kronika, widoki, panel, karta, dolny, okno, koniecOkno, tytulowy);
  podTytulowym().forEach((el) => { el.inert = true; });
  requestAnimationFrame(() => document.getElementById('btn-start')?.focus({ preventScroll: true }));
  przelaczKronike(window.innerWidth >= 1500);

  // ---------- Klawiatura ----------
  const wPolu = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (oknoOtwarte) zamknijOkno();
      else if (koniecOtwarty) { koniecOkno.classList.add('ukryty'); koniecOtwarty = false; }
      else if (!panel.classList.contains('ukryty')) zamknijPanel();
      return;
    }
    if (wPolu(e) || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === ' ' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (e.repeat) return;
      if (tytulOtwarty) zamknijTytulowy();
      else if (oknoOtwarte) return;
      else if (kartaDalej) kartaDalej();
      else if (koniecOtwarty || koniecGry) return;
      else akcje.nastepna();
    }
  });
  window.addEventListener('keyup', (e) => { if (e.key === ' ' && !wPolu(e)) e.preventDefault(); });

  // ---------- Kliknięcia obiektów na scenie ----------
  api.naKlikniecie?.((id) => { if (!tytulOtwarty && !oknoOtwarte) otworzPanel(id); });

  // ---------- Interfejs dla silnika tur ----------
  function ustawPunktOsi(nr) {
    punkty.forEach((li, i) => {
      li.classList.toggle('minela', i < nr);
      li.classList.toggle('biezaca', i === nr);
      if (i === nr) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
  const ui = {
    ustawStan({ rok, pora, mieszkancy, nr, liczba }) {
      polaPaska.rok.textContent = formatujRok(rok);
      polaPaska.pora.textContent = PORY[pora] ?? pora ?? '';
      polaPaska.pora.dataset.pora = pora;
      animujLiczbe(polaPaska.mieszkancy, mieszkancy);
      polaPaska.tura.textContent = `${nr} / ${liczba}`;
      ustawPunktOsi(nr);
    },
    zablokuj(tak) {
      przyciskTury.disabled = tak;
      przyciskTury.textContent = tak ? 'Trwa pora roku…' : 'Następna pora roku';
      korzen.classList.toggle('gra', tak);
    },
    ustawKoniec(tak) {
      koniecGry = tak;
      przyciskTury.classList.toggle('koniec', tak);
      if (tak) { przyciskTury.textContent = 'Od początku'; przyciskTury.disabled = false; }
      else { koniecOkno.classList.add('ukryty'); koniecOtwarty = false; }
    },
    pokazWydarzenie,
    dodajDoKroniki(w, tura) {
      document.getElementById('kronika-pusta')?.remove();
      let sekcja = sekcjeKroniki.get(tura.nr);
      if (!sekcja) {
        const naglowek = h('h3', {}, `Tura ${tura.nr}: ${PORY[tura.pora] ?? ''}, ${formatujRok(tura.rok)}`);
        const wpisy = h('div', { class: 'wpisy' });
        sekcja = { wpisy, el: h('section', { class: 'kronika-sekcja' }, naglowek, wpisy) };
        sekcjeKroniki.set(tura.nr, sekcja);
        listaKroniki.prepend(sekcja.el);
      }
      const wpis = h('div', { class: 'kronika-wpis' + (w.fakt === true ? ' fakt' : ' fikcja') },
        h('strong', {}, w.tytul), h('p', {}, w.kronika ?? w.tytul), plakietki({ fakt: w.fakt }));
      sekcja.wpisy.prepend(wpis);
      licznikKroniki.textContent = String(++liczbaWpisow);
      listaKroniki.scrollTop = 0;
    },
    wyczyscKronike() {
      listaKroniki.replaceChildren();
      sekcjeKroniki = new Map();
      liczbaWpisow = 0;
      licznikKroniki.textContent = '0';
      listaKroniki.append(h('div', { class: 'kronika-wpis-pusty', id: 'kronika-pusta' }, 'Nic się jeszcze nie wydarzyło.'));
      kartaDalej?.();
      zamknijPanel();
    },
    koniec() {
      koniecOtwarty = true;
      koniecOkno.classList.remove('ukryty');
    },
  };
  listaKroniki.append(h('div', { class: 'kronika-wpis-pusty', id: 'kronika-pusta' }, 'Nic się jeszcze nie wydarzyło.'));
  return { ui, otworzOkno, zamknijOkno, zamknijTytulowy };
}
