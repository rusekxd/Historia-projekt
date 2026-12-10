// Małe narzędzia do budowania interfejsu. Teksty zawsze przez textContent (bez HTML z danych).

/** h('div', { class: 'x', onclick: fn }, dziecko1, 'tekst') */
export function h(tag, atrybuty = {}, ...dzieci) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(atrybuty ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const d of dzieci.flat()) {
    if (d === null || d === undefined || d === false) continue;
    el.append(d.nodeType ? d : document.createTextNode(String(d)));
  }
  return el;
}

/** Ikona SVG ze stałego tekstu w kodzie (nigdy z danych). viewBox -30..30. */
export function ikona(wnetrze) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 -30 60 60" aria-hidden="true" focusable="false">${wnetrze}</svg>`;
  return document.importNode(new DOMParser().parseFromString(xml, 'image/svg+xml').documentElement, true);
}

/** Znaki na tarczach widoków i żetonie resetu (kolory: ochra, turkus, czarny połysk). */
export const IKONY = {
  platea: '<path d="M-22 -3 C-16 -12 -2 -14 8 -9 C16 -5 22 -1 24 4 C14 6 2 4 -8 4 C-16 4 -22 2 -22 -3Z" transform="rotate(-18)" fill="#F2C35A"/>'
    + '<g fill="none" stroke="#7FE0E4" stroke-width="2.6" stroke-linecap="round"><path d="M-24 14 q6 -5 12 0 t12 0 t12 0 t12 0"/><path d="M-18 22 q6 -5 12 0 t12 0 t12 0"/></g>',
  lad: '<path d="M-27 12 L-14 -10 L-5 0 L4 -16 L17 2 L27 12 Z" fill="#F2C35A"/>'
    + '<path d="M4 -16 L7 -11 L2 -6 L6 0 L1 12" fill="none" stroke="#1E1A16" stroke-width="2.6" stroke-linejoin="round"/>'
    + '<path d="M1 12 q-4 6 2 11" fill="none" stroke="#7FE0E4" stroke-width="2.8" stroke-linecap="round"/>',
  calosc: '<path d="M-27 10 L-17 4 L-7 8 L3 0 L13 7 L27 3 V19 H-27 Z" fill="#F2C35A"/>'
    + '<path d="M-17 -19 C-10 -25 4 -26 14 -21 C8 -16 -6 -14 -17 -19Z" fill="#F2C35A" transform="rotate(-10)"/>'
    + '<path d="M-24 -7 q6 -4 12 0 t12 0 t12 0 t12 0" fill="none" stroke="#7FE0E4" stroke-width="2.6" stroke-linecap="round"/>',
  reset: '<path d="M14 -12 A19 19 0 1 0 19 4" fill="none" stroke="#E2A93B" stroke-width="5" stroke-linecap="round"/>'
    + '<path d="M6 -22 L20 -16 L10 -4 Z" fill="#E2A93B"/>',
};

/** Krótkie tematy wymagań 1–6 (jedno miejsce w kodzie). */
export const TEMATY_WYMAGAN = {
  1: 'Skąd i dokąd', 2: 'Czas zakładania', 3: 'Współpraca z metropolią',
  4: 'Władza', 5: 'Mieszkańcy', 6: 'Korzyści',
};

/** Plakietki: „Fakt historyczny” / „Fikcja symulacji” oraz numer wymagania. */
export function plakietki({ fakt, wymaganie }) {
  const lista = [];
  if (fakt === true) lista.push(h('span', { class: 'plakietka fakt' }, 'Fakt historyczny'));
  else if (fakt === false) lista.push(h('span', { class: 'plakietka fikcja' }, 'Fikcja symulacji'));
  if (Number.isInteger(wymaganie)) lista.push(h('span', { class: 'plakietka wym', title: `Wymaganie ${wymaganie}` }, TEMATY_WYMAGAN[wymaganie] ?? `Wymaganie ${wymaganie}`));
  return h('div', { class: 'plakietki' }, lista);
}

/** Płynnie zmienia liczbę w elemencie (tekst bez zmian, gdy nie jest liczbą). */
export function animujLiczbe(el, nowa, czasMs = 900) {
  clearInterval(el._anim);
  const surowa = el.dataset.wartosc;
  const stara = surowa ? Number(surowa) : NaN;
  el.dataset.wartosc = typeof nowa === 'number' ? String(nowa) : '';
  if (typeof nowa !== 'number' || !Number.isFinite(stara) || stara === nowa) {
    el.textContent = String(nowa);
    return;
  }
  const t0 = performance.now();
  el._anim = setInterval(() => {
    const t = Math.min(1, (performance.now() - t0) / czasMs);
    el.textContent = String(Math.round(stara + (nowa - stara) * t));
    if (t >= 1) clearInterval(el._anim);
  }, 30);
}
