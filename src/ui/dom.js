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
