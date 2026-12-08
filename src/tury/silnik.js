// System tur: odtwarza wydarzenia kolejnych tur (akcje na scenie + komunikaty interfejsu).
// Gracz nie wpływa na przebieg; silnik tylko pilnuje kolejności. Nie zna DOM: rozmawia przez obiekt `ui`.

const CZAS_PODSWIETLENIA_MS = 5000;

export const PORY = { wiosna: 'Wiosna', lato: 'Lato', jesien: 'Jesień', zima: 'Zima' };

/** Formatuje rok: liczba -> „630 p.n.e.”, tekst bez zmian. */
export function formatujRok(rok) {
  return typeof rok === 'number' ? `${rok} p.n.e.` : String(rok ?? '');
}

/**
 * @param {object} p
 * @param {object} p.dane   zawartość wydarzenia.json
 * @param {object} p.api    API sceny (metody opcjonalne są sprawdzane)
 * @param {object} p.ui     { ustawStan, pokazWydarzenie, dodajDoKroniki, wyczyscKronike, koniec, zablokuj }
 */
export function stworzSilnik({ dane, api, ui }) {
  const tury = dane.tury;
  const poczatkowaWidocznosc = new Map();
  const poczatkowyUklad = new Map();
  for (const [id, obj] of api.obiekty ?? []) {
    poczatkowaWidocznosc.set(id, obj.visible);
    poczatkowyUklad.set(id, { poz: obj.position.clone(), rot: obj.rotation.clone() });
  }
  const animowane = new Set();

  const poraZAdresu = new URLSearchParams(window.location.search).get('pora'); // ?pora= ma pierwszeństwo (test)
  let numer = 0; // 0 = przed pierwszą turą, 1..N = ostatnio zagrana tura
  let gra = false;
  let koniecPokazany = false;
  let zegarPodswietlen = null;
  const swiat = { obiekty: new Set() };

  const ma = (nazwa) => typeof api[nazwa] === 'function';

  function wykonajAkcje(akcja) {
    try {
      const { typ, cel } = akcja;
      switch (typ) {
        case 'pokaz': api.pokazObiekt(cel, { przelot: akcja.przelot !== false }); break;
        case 'ukryj': api.ukryjObiekt(cel); break;
        case 'skupNa': api.skupNa(cel); break;
        case 'widok': if (ma('widok')) api.widok(cel); break;
        case 'animuj': if (ma('animujObiekt')) { animowane.add(cel); api.animujObiekt(cel, akcja.trasa, { czas: akcja.czas ?? 12 }); } break;
        case 'podswietl':
          if (api.podswietl(cel, true)) swiat.obiekty.add(cel);
          break;
        default: console.warn(`Nieznany typ akcji: ${typ}`);
      }
    } catch (blad) {
      console.warn('Akcja nie powiodła się:', akcja, blad);
    }
  }

  function zgasPodswietlenia() {
    clearTimeout(zegarPodswietlen);
    if (swiat.obiekty.size) {
      try { api.podswietl(null); } catch (e) { /* scena mogła zniknąć */ }
      swiat.obiekty.clear();
    }
  }

  function ustawStan(obj, nr) {
    if (ma('ustawPoreRoku')) api.ustawPoreRoku(poraZAdresu ?? obj.pora);
    ui.ustawStan({
      rok: obj.rok, pora: obj.pora, mieszkancy: obj.mieszkancy,
      nr, liczba: tury.length,
    });
  }

  function odNowa() {
    zgasPodswietlenia();
    // Przerwij trwające animacje (nowa, krótka animacja zastępuje starą), potem przywróć układ.
    const przywrocUklad = () => {
      for (const [id, obj] of api.obiekty ?? []) {
        const u = poczatkowyUklad.get(id);
        if (u) { obj.position.copy(u.poz); obj.rotation.copy(u.rot); }
      }
    };
    for (const id of animowane) {
      const u = poczatkowyUklad.get(id);
      if (u && ma('animujObiekt')) api.animujObiekt(id, [{ x: u.poz.x, z: u.poz.z }], { czas: 0.5, obracaj: false });
    }
    if (animowane.size) setTimeout(przywrocUklad, 700);
    animowane.clear();
    przywrocUklad();
    for (const [id, obj] of api.obiekty ?? []) obj.visible = poczatkowaWidocznosc.get(id) ?? true;
    numer = 0;
    koniecPokazany = false;
    gra = false;
    ui.wyczyscKronike();
    if (ma('resetujKamere')) api.resetujKamere();
    const s = dane.start;
    ustawStan(s, 0);
    (s.akcje ?? []).forEach(wykonajAkcje);
    ui.zablokuj(false);
    ui.ustawKoniec(false);
  }

  async function nastepna() {
    if (gra) return;
    if (numer >= tury.length) { odNowa(); return; } // po ostatniej turze przycisk działa jak „Od początku”
    gra = true;
    ui.zablokuj(true);
    const tura = tury[numer];
    numer += 1;
    zgasPodswietlenia();
    ustawStan(tura, numer);
    const w = tura.wydarzenia ?? [];
    for (let i = 0; i < w.length; i++) {
      const wyd = w[i];
      zgasPodswietlenia();
      (wyd.akcje ?? []).forEach(wykonajAkcje);
      zegarPodswietlen = setTimeout(zgasPodswietlenia, CZAS_PODSWIETLENIA_MS);
      ui.dodajDoKroniki(wyd, tura);
      await ui.pokazWydarzenie(wyd, { ostatnie: i === w.length - 1 && numer >= tury.length });
    }
    zgasPodswietlenia();
    gra = false;
    ui.zablokuj(false);
    if (numer >= tury.length) {
      koniecPokazany = true;
      ui.ustawKoniec(true);
      ui.koniec();
    }
  }

  return {
    nastepna, odNowa,
    get gra() { return gra; },
    get numer() { return numer; },
    get koniec() { return numer >= tury.length; },
    tury, start: dane.start,
  };
}
