// Teren etapu 2: wyspa Platea (Dżazirat al-Ulba), cieśnina i wycinek wybrzeża Libii z doliną wadi.
// Skala: 1 jednostka = 1 m. Kierunki i układy pomocnicze: patrz uklad.js (północ = −Z, wschód = +X).
import * as THREE from 'three';
import { szum2, fbm, losowy } from './szum.js';
import { PALETA } from './paleta.js';
import {
  smooth, doWyspy, doWybrzeza, zWyspy, zWybrzeza, brzegLadu, dnoBazowe, terenBazowy,
  osWadi, szerokoscWadi, dnoWadi, ZRODLO_D, WYSPA, ZATOCZKA, WYCINEK_LADU,
} from './uklad.js';
import { MIEJSCA_ZABUDOWY } from './miejsca.js';

// Tekstura wysokości dla shadera morza (układ wybrzeża, 4 m na teksel).
export const TEKSTURA = { uMin: -1100, uMax: 1100, vMin: -480, vMax: 600, krok: 4 };
// Siatki pomijają czworokąty całkiem pod wodą głębiej niż ten próg (morze jest tam nieprzezroczyste).
const PROG_POMINIECIA = -1.5;

// Wspólny obiekt wyników próbki (bez alokacji; czytać zaraz po wywołaniu).
const S = {
  h: 0, wyspa: false, dI: 0, piasek: 0, P: 0, dL: 0, wadi: 0, potok: 999, zielen: 0, miejsce: 0,
};
let BEZ_KORYTA = false;

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

// ---------------------------------------------------------------- Wyspa
function wyspaH(a, b) {
  const RA = WYSPA.polDlugosci;
  const RB = (b < 0 ? WYSPA.polSzerokosciPn : WYSPA.polSzerokosciPd) *
    (1 - 0.24 * smooth(60, 320, a)) * (1 + 0.1 * smooth(-100, -320, a));
  const ea = a / RA, eb = b / RB;
  const r0 = Math.sqrt(ea * ea + eb * eb);
  const zab = 1 + 0.075 * fbm(a * 0.011 + 3.1, b * 0.011 - 7.4, 3);
  const r = r0 * zab;
  const g = (Math.sqrt((ea / RA) ** 2 + (eb / RB) ** 2) / Math.max(r0, 1e-3)) * zab;
  let d = Math.min(220, (1 - r) / Math.max(g, 1e-6));

  // Zatoczka od strony lądu (wycięcie koła).
  const odlZat = Math.hypot(a - ZATOCZKA.a, b - ZATOCZKA.b);
  d = smin(d, odlZat - ZATOCZKA.r, 18);
  const wZatoce = 1 - smooth(ZATOCZKA.r + 10, ZATOCZKA.r + 70, odlZat);

  // Piaszczystość: brzeg od lądu (SW), zatoczka i kraniec SE; brzeg NE skalisty.
  const piasek = Math.max(smooth(10, 90, b + 0.1 * a), wZatoce, 0.6 * smooth(220, 310, a));

  // Płyta wapienna z łagodnymi garbami (ok. 2,5–6 m), kulminacją w części NW (do ok. 7,5 m)
  // i niskim grzbietem skalnym wzdłuż brzegu nawietrznego (NE). Nachylenia rzędu kilku stopni
  // wystarczą, żeby słońce „zapaliło” fasetki low-poly, a wyspa nadal czyta się jako płaska.
  let P = 3.3 + 1.25 * fbm(a * 0.0075 + 11, b * 0.0075 - 3, 3) + 0.55 * fbm(a * 0.024 - 4, b * 0.024 + 6, 2);
  P += 2.7 * Math.exp(-((a + 140) ** 2 + (b + 25) ** 2) / (2 * 58 * 58));
  const grzbiet = Math.exp(-(((b + 72 - 10 * fbm(a * 0.012, 2.5, 2)) / 26) ** 2)) * (1 - smooth(170, 300, Math.abs(a + 30)));
  P += 1.5 * grzbiet * (0.7 + 0.5 * fbm(a * 0.02 + 8, 1.5, 2));
  P = Math.min(7.5, Math.max(2.2, P));
  // Drobny uskok płyty (ok. ±0,28 m, oczko ~3 m): nieregularne fasetki jak na wysepce z etapu 1.
  const uskok = 0.28 * szum2(a * 0.41 + 1.7, b * 0.41 - 2.9) * smooth(6, 20, d);
  P += uskok;

  S.dI = d;
  S.piasek = piasek;
  S.P = P;

  if (d >= 0) {
    const hs = P * Math.min(1, 0.45 * (d / 32) + 0.55 * smooth(0, 32, d));
    const hr = P * (0.55 * smooth(-0.5, 3.5, d) + 0.45 * smooth(5, 11, d));
    return hr + (hs - hr) * piasek;
  }
  // Pod wodą: stromiej przy skałach (NE), łagodnie przy piasku, głębsza niecka w zatoczce.
  let spadek = 0.07 + (0.035 - 0.07) * piasek;
  spadek += (0.06 - spadek) * wZatoce;
  let hw = d * spadek - 0.5 * smooth(0, -3, d) * (1 - piasek);
  hw += 0.45 * fbm(a * 0.02 + 5, b * 0.02, 2) * smooth(-8, -40, d);
  // Mielizna za północno-zachodnim krańcem (1,1–2,5 m), mniejsza; łagodnie przechodzi w dno szelfu (−6,2 m).
  const ea2 = (a + 355) / 190, eb2 = (b + 10) / 95;
  const re = Math.sqrt(ea2 * ea2 + eb2 * eb2);
  if (re < 1.8) {
    const hm = -1.15 - 1.4 * smooth(0.25, 1.0, re) - 3.7 * smooth(0.95, 1.8, re) +
      0.45 * fbm(a * 0.018 + 2, b * 0.018 - 6, 3) * (1 - smooth(0.8, 1.2, re));
    hw = Math.max(hw, Math.min(hm, -1.12));
  }
  if (d < -40) hw = Math.min(hw, -1.12);
  hw -= 0.04 * Math.max(0, -d - 300);
  return Math.max(hw, -30);
}

// ---------------------------------------------------------------- Ląd
const wZr = { u: 0, v: 0 };
let ZRODLO_UV = null; // ustawiane leniwie (wymaga osi wadi)
function przygotujZrodlo() {
  const m = MIEJSCA_ZABUDOWY.find((p) => p.id === 'zrodlo');
  const uv = doWybrzeza(m.x, m.z, { u: 0, v: 0 });
  const v2 = uv.v - 45;
  ZRODLO_UV = { u: uv.u, v: uv.v, u2: osWadi(v2), v2 };
}

/** Odległość od osi potoku (m) w układzie wybrzeża. */
function odlegloscPotoku(u, v, d) {
  if (!ZRODLO_UV) przygotujZrodlo();
  const Z = ZRODLO_UV;
  if (d > ZRODLO_D + 4) return 999;
  if (v < Z.v2) return Math.abs(u - osWadi(v));
  // odcinek źródło → oś doliny
  const ex = Z.u - Z.u2, ev = Z.v - Z.v2;
  let t = ((u - Z.u2) * ex + (v - Z.v2) * ev) / (ex * ex + ev * ev);
  t = Math.min(1, Math.max(0, t));
  return Math.hypot(u - (Z.u2 + ex * t), v - (Z.v2 + ev * t));
}

function ladH(u, v) {
  const d = v - brzegLadu(u);
  S.dL = d;
  S.wadi = 0;
  S.potok = 999;
  const rdzen = 1 - smooth(650, 900, Math.abs(u));
  let h;
  if (d < 0) {
    h = Math.max(dnoBazowe(v), d * 0.05);
    if (rdzen > 0) {
      // Łachy piasku w cieśninie (zawsze ≥ 1,1 m pod wodą).
      if (v > 110 && v < 440) {
        const lacha = fbm(u * 0.0045 + 2, v * 0.012 - 1, 3);
        const g = Math.max(0, lacha - 0.08) * 7 * rdzen * smooth(110, 200, v) * (1 - smooth(380, 440, v));
        if (g > 0) h = Math.max(h, Math.min(h + g, -2.1)); // łachy jaśniejszym turkusem, nie białą plamą
      }
      h += 0.3 * fbm(u * 0.02 + 9, v * 0.02, 2) * rdzen * smooth(-6, -30, d);
      // W cieśninie nie ma siatki terenu: dno zawsze ≥ 1,15 m pod wodą (morze jest tam nieprzezroczyste).
      if (v > 110 && v < 440 && d < -25) h = Math.min(h, -1.15);
    }
  } else {
    let h0 = d < 28 ? d * 0.07 : 1.96 + (d - 28) * 0.03;
    h0 += 1.6 * fbm(u * 0.008 + 1.3, v * 0.008 - 2.2, 3) * smooth(25, 80, d);
    // Dwa tarasy; ich linia i wysokość falują wzdłuż wybrzeża (nie biegną jak od linijki).
    const s1 = 205 + 30 * fbm(u * 0.004 + 7, 3.3, 2) + 12 * fbm(u * 0.015 + 1, 9.1, 2);
    const s2 = 345 + 40 * fbm(u * 0.0035 - 3, 8.1, 2) + 14 * fbm(u * 0.013 - 4, 2.7, 2);
    // Stopnie łagodne (szeroka strefa przejścia), żeby z daleka nie wyglądały jak schody od linijki.
    const w1 = 9 * (0.7 + 0.6 * fbm(u * 0.003 + 11, 0.5, 2)), w2 = 12 * (0.7 + 0.6 * fbm(u * 0.0028 - 8, 4.4, 2));
    const r1 = 15 + 7 * fbm(u * 0.006 + 2, 6.1, 2), r2 = 18 + 8 * fbm(u * 0.005 - 6, 1.9, 2);
    h = h0 + w1 * smooth(s1 - r1, s1 + r1, d) + w2 * smooth(s2 - r2, s2 + r2, d);
    // Skarpa Wyżyny Cyrenajki i pagórki na niej.
    const sk = d + 70 * fbm(u * 0.0015 + 2, 1.1, 2);
    h += 85 * smooth(690, 960, sk) + 45 * smooth(1400, 2600, d);
    if (d > 480) h += 35 * fbm(u * 0.0025 + 5, v * 0.0025, 4) * smooth(520, 1000, d);
    // Drobna rzeźba (oczko ~4–8 m): na łagodnej równinie słońce rysuje fasetki low-poly.
    h += (0.4 * szum2(u * 0.13, v * 0.13) + 0.32 * szum2(u * 0.23 + 3.1, v * 0.23 - 1.7)) * smooth(1.5, 4, h0);

    // Dolina wadi wcina się w równinę, tarasy i skarpę (najwyżej ok. 16 m w głąb).
    const e = Math.abs(u - osWadi(v));
    const W = szerokoscWadi(d);
    const sciana = 26 + Math.min(d, 800) * 0.035;
    if (e < W + sciana) {
      const hf = Math.max(dnoWadi(d) + 0.25 * fbm(u * 0.03, v * 0.03, 2), h - (5 + 11 * smooth(120, 450, d)));
      if (h > hf) {
        const k = smooth(W, W + sciana, e);
        h = hf + (h - hf) * k;
        S.wadi = 1 - k;
      }
    }
  }
  // Koryto potoku od źródła do morza i małe ujście.
  if (d > -20 && d < ZRODLO_D + 4 && Math.abs(u - osWadi(v)) < 80) {
    const dp = odlegloscPotoku(u, v, d);
    S.potok = dp;
    if (!BEZ_KORYTA) {
      h -= 0.5 * (1 - smooth(1.2, 4.5, dp)) * smooth(-20, -8, d);
      if (d < 30) h -= 0.9 * (1 - smooth(2.5, 10, dp)) * (1 - smooth(8, 30, d)) * smooth(-20, -6, d);
    }
  }
  return h;
}

const pW = { a: 0, b: 0 };
const pL = { u: 0, v: 0 };

/** Surowa próbka terenu (bez placyków). */
function probkaSurowa(x, z) {
  doWyspy(x, z, pW);
  doWybrzeza(x, z, pL);
  const hL = ladH(pL.u, pL.v);
  let hI = -999;
  if (Math.abs(pW.a) < 1000 && Math.abs(pW.b) < 700) hI = wyspaH(pW.a, pW.b);
  if (hI > hL) {
    S.h = hI;
    S.wyspa = true;
  } else {
    S.h = hL;
    S.wyspa = false;
  }
  return S;
}

// --- Placyki pod zabudowę: wysokość = średnia z kilku punktów, z minimum (np. port nad wodą).
for (const m of MIEJSCA_ZABUDOWY) {
  let suma = probkaSurowa(m.x, m.z).h;
  for (let i = 0; i < 8; i++) {
    const k = (i / 8) * Math.PI * 2;
    suma += probkaSurowa(m.x + Math.cos(k) * m.promien * 0.5, m.z + Math.sin(k) * m.promien * 0.5).h;
  }
  m.wysokosc = Math.round(Math.max(m.minWysokosc, suma / 9) * 100) / 100;
}
const PLACYKI = MIEJSCA_ZABUDOWY.filter((m) => m.wyrownaj);
const ZRODLO = MIEJSCA_ZABUDOWY.find((m) => m.id === 'zrodlo');
export const PROMIEN_OCZKA_ZRODLA = 3.2;

/** Próbka terenu z placykami. Zwraca wspólny obiekt S (h, wyspa, dI, piasek, P, dL, wadi, potok, miejsce). */
export function probkaTerenu(x, z) {
  probkaSurowa(x, z);
  S.miejsce = 0;
  for (const m of PLACYKI) {
    const dx = x - m.x, dz = z - m.z;
    const r = m.promien * 1.3;
    if (dx * dx + dz * dz > r * r) continue;
    const w = 1 - smooth(m.promien * 0.8, r, Math.sqrt(dx * dx + dz * dz));
    S.h += (m.wysokosc - S.h) * w;
    if (w > S.miejsce) S.miejsce = w;
  }
  // Małe oczko źródła.
  const dzr = Math.hypot(x - ZRODLO.x, z - ZRODLO.z);
  if (dzr < 5) S.h = Math.min(S.h, ZRODLO.wysokosc - 0.45 * (1 - smooth(PROMIEN_OCZKA_ZRODLA - 1.2, PROMIEN_OCZKA_ZRODLA + 0.6, dzr)));
  return S;
}

/** Wysokość terenu w punkcie świata (x, z). */
export function wysokoscTerenu(x, z) {
  return probkaTerenu(x, z).h;
}

// ---------------------------------------------------------------- Kolory
const kol = (hex) => new THREE.Color(hex);
const C = {
  podWoda: kol(PALETA.piasekPodWoda), dno: kol(0x86a597), mokry: kol(PALETA.piasekMokry), piasek: kol(PALETA.piasek),
  ziemia: kol(PALETA.ziemia), skala: kol(PALETA.skala), skalaC: kol(PALETA.skalaCiemna),
  wapien: kol(PALETA.wapien), wapienC: kol(PALETA.wapienCiemny), szczelina: kol(PALETA.wapienSzczelina),
  wypalona: kol(PALETA.ziemiaWypalona), ochra: kol(PALETA.rowninaOchra), oliwka: kol(PALETA.rowninaOliwka),
  tarasy: kol(PALETA.tarasy), wadi: kol(PALETA.wadiZielen), bujna: kol(PALETA.wadiBujna),
  makia: kol(PALETA.makia), makiaC: kol(PALETA.makiaCiemna),
  slonor: kol(PALETA.slonorosla), wapienJ: kol(0xf3e6c8),
};
const tmpK = new THREE.Color();

/** Kolor ściany terenu; ustawia też S.zielen (0–1: jak mocno pora roku zabarwia ścianę). */
function kolorSciany(cx, cz, nachylenie, wynik, krawedz = 5) {
  const s = probkaTerenu(cx, cz);
  const h = s.h;
  const drg = szum2(cx * 0.9 + 11, cz * 0.9 - 4) * 0.5 + 0.5;
  s.zielen = 0;
  if (h < -0.25) {
    wynik.copy(C.podWoda).lerp(C.dno, Math.min(1, -h / 5));
  } else if (h < 0.32) {
    wynik.copy(C.mokry).lerp(C.piasek, drg * 0.3);
  } else if (s.wyspa) {
    const d = s.dI;
    if (nachylenie > 0.38 || (d < 9 && s.piasek < 0.45 && h < s.P * 0.97)) {
      wynik.copy(C.skala).lerp(C.skalaC, drg).lerp(C.wapienC, 0.25);
    } else if (s.piasek > 0.5 && d < 34 && h < s.P - 0.2) {
      wynik.copy(C.piasek).lerp(C.mokry, drg * 0.2);
    } else {
      // Duże, czytelne plamy (dziesiątki metrów): jasny wapień, ciemniejsze płaty, ochra wypalonej ziemi,
      // zielonkawe płaty słonorośli w zagłębieniach; wierzchołki garbów jaśniejsze, nawietrzny grzbiet skalny.
      const n1 = fbm(cx * 0.012 + 3, cz * 0.012 - 1, 3);
      const n3 = fbm(cx * 0.006 - 5, cz * 0.006 + 3, 2);
      wynik.copy(C.wapien).lerp(C.wapienC, Math.min(1, smooth(-0.1, 0.45, n3) * 0.75));
      if (n1 > 0.12) wynik.lerp(C.wypalona, smooth(0.12, 0.38, n1) * 0.8);
      const n4 = fbm(cx * 0.01 + 21, cz * 0.01 - 13, 3);
      const nisko = 1 - smooth(3.0, 5.5, h);
      if (n4 > 0.15) wynik.lerp(C.slonor, smooth(0.15, 0.42, n4) * 0.55 * (0.55 + 0.45 * nisko));
      const n2 = fbm(cx * 0.009 - 9, cz * 0.009 + 4, 2);
      if (n2 > 0.2 && s.piasek > 0.25) wynik.lerp(C.piasek, smooth(0.2, 0.4, n2) * 0.8);
      if (h > 5.6) wynik.lerp(C.wapienJ, smooth(5.6, 7.2, h) * 0.5);
      const szcz = Math.abs(szum2(cx * 0.07 + 7, cz * 0.07 + 2));
      if (szcz < 0.035) wynik.lerp(C.szczelina, 0.55);
      if (nachylenie > 0.14) wynik.lerp(C.skala, Math.min(0.6, (nachylenie - 0.14) * 3));
      if (d < 14) wynik.lerp(s.piasek > 0.5 ? C.piasek : C.skala, (1 - smooth(5, 14, d)) * 0.6);
      s.zielen = 0.35; // pora roku lekko barwi płytę (latem złocieje, zimą zielenieje)
    }
  } else {
    const d = s.dL;
    const blPotok = 1 - smooth(2, 16, s.potok);
    if (d < 26 && nachylenie < 0.3 && s.potok > 7) {
      wynik.copy(C.piasek).lerp(C.mokry, drg * 0.2);
      const skalisty = fbm(cx * 0.012 + 8, cz * 0.012 - 3, 2);
      if (skalisty > 0.3) wynik.lerp(C.skala, smooth(0.3, 0.5, skalisty) * 0.7);
    } else if (nachylenie > 0.42) {
      wynik.copy(C.skala).lerp(C.tarasy, drg * 0.5);
      s.zielen = 0.15;
    } else {
      const n = fbm(cx * 0.012 + 2, cz * 0.012 + 8, 3) * 0.5 + 0.5;
      wynik.copy(C.ochra).lerp(C.oliwka, smooth(0.3, 0.72, n));
      if (d > 190 && d < 560) wynik.lerp(C.tarasy, 0.3);
      if (drg > 0.88 && krawedz < 12) wynik.lerp(C.makiaC, 0.45); // pojedyncze ciemniejsze ściany: kępy zarośli
      s.zielen = 0.45;
      const wyz = smooth(470, 620, d);
      if (wyz > 0) {
        const m = fbm(cx * 0.01 + 4, cz * 0.01, 3) * 0.5 + 0.5;
        tmpK.copy(C.makia).lerp(C.makiaC, m);
        wynik.lerp(tmpK, wyz);
        s.zielen = 0.45 + 0.15 * wyz;
      }
      // Stoki skarpy i progi tarasów (od ok. 13°): plamy jasnej skały i ochry zamiast jednolitej zieleni.
      if (nachylenie > 0.022) {
        const plama = 0.55 + 0.45 * fbm(cx * 0.02 - 7, cz * 0.02 + 5, 2);
        tmpK.copy(C.tarasy).lerp(C.skala, drg * 0.6);
        wynik.lerp(tmpK, smooth(0.022, 0.09, nachylenie) * 0.75 * plama);
        s.zielen *= 1 - 0.5 * smooth(0.022, 0.09, nachylenie);
      }
      if (d < 50) {
        wynik.lerp(C.ziemia, (1 - smooth(26, 50, d)) * 0.6);
        s.zielen *= smooth(26, 50, d);
      }
    }
    if (s.wadi > 0.2 && nachylenie < 0.45) {
      // Zieleń głównie na dnie doliny; na zboczach i w wąwozie na skarpie słabiej (z daleka bez ciemnej „rynny”).
      tmpK.copy(C.wadi).lerp(C.oliwka, 0.35 * (fbm(cx * 0.05, cz * 0.05, 2) * 0.5 + 0.5)).lerp(C.bujna, blPotok);
      const sila = smooth(0.35, 0.92, s.wadi) * 0.85 * (1 - 0.65 * smooth(520, 760, d)) * (1 - 0.5 * smooth(0.18, 0.4, nachylenie));
      wynik.lerp(tmpK, sila);
      s.zielen = Math.max(s.zielen, s.wadi * 0.8);
    } else if (s.wadi > 0.05 && nachylenie >= 0.3) {
      // Strome ściany doliny: jasna skała tarasów (po stronie cienia nie robi się czarna dziura).
      wynik.lerp(C.tarasy, 0.35);
    }
    if (blPotok > 0 && h > 0.3) {
      wynik.lerp(C.bujna, blPotok * 0.9);
      s.zielen = Math.max(s.zielen, blPotok);
    }
  }
  // Losowy odcień ściany (low-poly); słabszy na dużych, wydłużonych trójkątach rzadkiej siatki (bez pasów).
  wynik.multiplyScalar(1 + (drg - 0.5) * 0.12 * (1 - smooth(14, 40, krawedz)));
  return wynik;
}

// ---------------------------------------------------------------- Siatki
function hash(i, j, k) {
  let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function zakres(od, doo, krok) {
  const w = [];
  for (let x = od; x <= doo + 1e-6; x += krok) w.push(x);
  return w;
}
/** Współrzędne rosnące od `od` co `krok`, mnożąc krok przez `wzrost`, aż do `doo`. */
function rosnace(od, krok, wzrost, doo, kierunek = 1) {
  const w = [];
  let x = od, k = krok;
  while ((doo - x) * kierunek > 0) {
    k *= wzrost;
    x += k * kierunek;
    w.push(x);
  }
  return w;
}

/**
 * Siatka terenu w obróconym układzie (us × vs), w kawałkach (frustum culling).
 * @returns {THREE.Mesh[]}
 */
function zbudujSiatke({ us, vs, przeksztalc, material, nazwa, kawalek = 48, cienie = () => false, pomijaj = true }) {
  const nu = us.length - 1, nv = vs.length - 1;
  const W = nu + 1;
  const X = new Float32Array(W * (nv + 1));
  const Z = new Float32Array(W * (nv + 1));
  const Y = new Float32Array(W * (nv + 1));
  const p = { x: 0, z: 0 };
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      let u = us[i], v = vs[j];
      przeksztalc(u, v, p);
      let h = wysokoscTerenu(p.x, p.z);
      const kU = Math.min(i > 0 ? us[i] - us[i - 1] : 1e9, i < nu ? us[i + 1] - us[i] : 1e9);
      const kV = Math.min(j > 0 ? vs[j] - vs[j - 1] : 1e9, j < nv ? vs[j + 1] - vs[j] : 1e9);
      const brzeg = i === 0 || j === 0 || i === nu || j === nv;
      if (!brzeg && h > 0.6 && kU < 9 && kV < 9) {
        // Lekkie przesunięcie wierzchołków nad wodą: nieregularne trójkąty low-poly.
        u += (hash(i, j, 1) - 0.5) * kU * 0.42;
        v += (hash(i, j, 2) - 0.5) * kV * 0.42;
        przeksztalc(u, v, p);
        h = wysokoscTerenu(p.x, p.z);
      }
      const k = j * W + i;
      X[k] = p.x;
      Z[k] = p.z;
      Y[k] = h;
    }
  }

  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const kolor = new THREE.Color();
  const meshe = [];

  for (let cj = 0; cj < nv; cj += kawalek) {
    for (let ci = 0; ci < nu; ci += kawalek) {
      const poz = [], kolory = [], ziel = [];
      const dodaj = (k1, k2, k3) => {
        a.set(X[k1], Y[k1], Z[k1]);
        b.set(X[k2], Y[k2], Z[k2]);
        c.set(X[k3], Y[k3], Z[k3]);
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        const kr = Math.max(Math.abs(ab.x) + Math.abs(ab.z), Math.abs(ac.x) + Math.abs(ac.z));
        const n = ab.cross(ac);
        if (n.y < 0) { const t = b.clone(); b.copy(c); c.copy(t); n.negate(); }
        n.normalize();
        const nach = 1 - Math.abs(n.y);
        if (kr > 26) {
          // Duże trójkąty rzadkiej siatki: kolor w każdym wierzchołku (płynne plamy zamiast prostokątnych bloków).
          for (const w of [a, b, c]) {
            kolorSciany(w.x, w.z, nach, kolor, kr);
            poz.push(w.x, w.y, w.z);
            kolory.push(kolor.r, kolor.g, kolor.b);
            ziel.push(S.zielen);
          }
          return;
        }
        kolorSciany((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3, nach, kolor, kr);
        const z = S.zielen;
        for (const w of [a, b, c]) {
          poz.push(w.x, w.y, w.z);
          kolory.push(kolor.r, kolor.g, kolor.b);
          ziel.push(z);
        }
      };
      const jMax = Math.min(cj + kawalek, nv), iMax = Math.min(ci + kawalek, nu);
      for (let j = cj; j < jMax; j++) {
        for (let i = ci; i < iMax; i++) {
          const k00 = j * W + i, k10 = k00 + 1, k01 = k00 + W, k11 = k01 + 1;
          // Pomijamy tylko drobne czworokąty (w rzadkiej części siatki interpolacja mogłaby odsłonić dziurę).
          if (pomijaj && us[i + 1] - us[i] < 12 && vs[j + 1] - vs[j] < 12 &&
            Math.max(Y[k00], Y[k10], Y[k01], Y[k11]) < PROG_POMINIECIA) continue;
          if ((i + j) % 2 === 0) {
            dodaj(k00, k01, k11);
            dodaj(k00, k11, k10);
          } else {
            dodaj(k00, k01, k10);
            dodaj(k10, k01, k11);
          }
        }
      }
      if (poz.length === 0) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(kolory, 3));
      geo.setAttribute('aZielen', new THREE.Float32BufferAttribute(ziel, 1));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, material);
      mesh.name = `${nazwa}-${ci}-${cj}`;
      mesh.receiveShadow = true;
      mesh.castShadow = cienie(geo.boundingSphere.center);
      meshe.push(mesh);
    }
  }

  // Wysokość powierzchni siatki (interpolacja w trójkątach; potrzebna dla obiektów na rzadkiej siatce).
  const znajdz = (arr, x) => {
    if (x < arr[0] || x > arr[arr.length - 1]) return -1;
    let lo = 0, hi = arr.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (arr[mid] <= x) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  function probkuj(u, v) {
    const i = znajdz(us, u), j = znajdz(vs, v);
    if (i < 0 || j < 0) return null;
    const fu = (u - us[i]) / (us[i + 1] - us[i]), fv = (v - vs[j]) / (vs[j + 1] - vs[j]);
    const k00 = j * W + i;
    const h00 = Y[k00], h10 = Y[k00 + 1], h01 = Y[k00 + W], h11 = Y[k00 + W + 1];
    if ((i + j) % 2 === 0) {
      return fv >= fu ? h00 + (h11 - h01) * fu + (h01 - h00) * fv : h00 + (h10 - h00) * fu + (h11 - h10) * fv;
    }
    return fu + fv <= 1 ? h00 + (h10 - h00) * fu + (h01 - h00) * fv : h11 + (h01 - h11) * (1 - fu) + (h10 - h11) * (1 - fv);
  }
  return { meshe, probkuj };
}

/** Materiał terenu: kolory ścian + odcień pory roku na ścianach z roślinnością (atrybut aZielen). */
function stworzMaterialTerenu() {
  const uOdcien = { value: new THREE.Color(1, 1, 1) };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOdcienZieleni = uOdcien;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aZielen;\nuniform vec3 uOdcienZieleni;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix(vec3(1.0), uOdcienZieleni, aZielen);');
  };
  mat.customProgramCacheKey = () => 'teren-v2';
  return { mat, uOdcien };
}

// ---------------------------------------------------------------- Tekstura wysokości
function zbudujTeksture() {
  const { uMin, uMax, vMin, vMax, krok } = TEKSTURA;
  const nu = Math.round((uMax - uMin) / krok) + 1;
  const nv = Math.round((vMax - vMin) / krok) + 1;
  const dane = new Uint16Array(nu * nv);
  const p = { x: 0, z: 0 };
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      zWybrzeza(uMin + i * krok, vMin + j * krok, p);
      dane[j * nu + i] = THREE.DataUtils.toHalfFloat(wysokoscTerenu(p.x, p.z));
    }
  }
  const tex = new THREE.DataTexture(dane, nu, nv, THREE.RedFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return { tex, rozmiar: new THREE.Vector2(nu, nv) };
}

// ---------------------------------------------------------------- Skały i płyty wapienne
function znieksztalconaBryla(promien, ziarno) {
  const geo = new THREE.IcosahedronGeometry(promien, 0);
  const los = losowy(ziarno);
  const pos = geo.attributes.position;
  const mapa = new Map();
  for (let i = 0; i < pos.count; i++) {
    const klucz = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    if (!mapa.has(klucz)) mapa.set(klucz, 0.75 + los() * 0.5);
    const s = mapa.get(klucz);
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s, pos.getZ(i) * s);
  }
  geo.computeVertexNormals();
  return geo;
}

function nachylenieW(x, z) {
  const e = 2;
  const hx = wysokoscTerenu(x + e, z) - wysokoscTerenu(x - e, z);
  const hz = wysokoscTerenu(x, z + e) - wysokoscTerenu(x, z - e);
  return Math.hypot(hx, hz) / (2 * e);
}

function stworzSkaly() {
  const los = losowy(21);
  const punkty = [];
  const p = { x: 0, z: 0 };
  // 1) Niskie skaliste progi na brzegu nawietrznym (NE) wyspy.
  for (let proby = 0; punkty.length < 190 && proby < 20000; proby++) {
    const a = -330 + los() * 640, b = -150 + los() * 170;
    zWyspy(a, b, p);
    const s = probkaTerenu(p.x, p.z);
    if (!s.wyspa || s.dI < -5 || s.dI > 7 || s.piasek > 0.45 || s.miejsce > 0.05) continue;
    punkty.push({ x: p.x, z: p.z, h: s.h, sk: 0.8 + los() * 1.9, kolor: 0 });
  }
  // 2) Pojedyncze kamienie na płycie wapiennej (mniej, ale większe: bez drobnej „ospy” z daleka).
  for (let n = 0, proby = 0; n < 24 && proby < 8000; proby++) {
    const a = -300 + los() * 600, b = -110 + los() * 220;
    zWyspy(a, b, p);
    const s = probkaTerenu(p.x, p.z);
    if (!s.wyspa || s.dI < 15 || s.miejsce > 0.05) continue;
    punkty.push({ x: p.x, z: p.z, h: s.h, sk: 0.7 + los() * 0.8, kolor: 0.3 });
    n++;
  }
  // 3) Skały na stopniach tarasów i zboczach wadi.
  const W = WYCINEK_LADU;
  for (let n = 0, proby = 0; n < 135 && proby < 20000; proby++) {
    zWybrzeza(W.uMin + los() * (W.uMax - W.uMin), W.vMin + 60 + los() * (W.vMax - W.vMin - 60), p);
    const s = probkaTerenu(p.x, p.z);
    if (s.wyspa || s.h < 1 || s.miejsce > 0.05 || s.potok < 6) continue;
    if (nachylenieW(p.x, p.z) < 0.28) continue;
    punkty.push({ x: p.x, z: p.z, h: probkaTerenu(p.x, p.z).h, sk: 0.9 + los() * 1.8, kolor: 0.6 });
    n++;
  }
  // 4) Skupiska głazów na tarasach i równinie (3–5 głazów, akcenty 3D pod przyszłe miasto).
  for (let n = 0, proby = 0; n < 30 && proby < 6000; proby++) {
    zWybrzeza(W.uMin + 20 + los() * (W.uMax - W.uMin - 40), W.vMin + 90 + los() * (W.vMax - W.vMin - 110), p);
    const s = probkaTerenu(p.x, p.z);
    if (s.wyspa || s.h < 2 || s.miejsce > 0.01 || s.wadi > 0.1 || s.dL < 70) continue;
    if (nachylenieW(p.x, p.z) > 0.3) continue;
    const ile = 3 + Math.floor(los() * 3);
    for (let i = 0; i < ile; i++) {
      const k = los() * Math.PI * 2, r = i === 0 ? 0 : 1.5 + los() * 3.5;
      const x = p.x + Math.cos(k) * r, z = p.z + Math.sin(k) * r;
      punkty.push({ x, z, h: wysokoscTerenu(x, z), sk: (i === 0 ? 1.4 : 0.6) + los() * 1.1, kolor: 0.45 });
    }
    n++;
  }
  // 5) Kamienie wokół oczka źródła.
  for (let i = 0; i < 9; i++) {
    const k = (i / 9) * Math.PI * 2 + los() * 0.3;
    const r = PROMIEN_OCZKA_ZRODLA + 0.6 + los() * 0.8;
    const x = ZRODLO.x + Math.cos(k) * r, z = ZRODLO.z + Math.sin(k) * r;
    punkty.push({ x, z, h: wysokoscTerenu(x, z), sk: 0.45 + los() * 0.45, kolor: 0.5 });
  }

  // Dwie grupy: duże skały rzucają cień, małe tylko go odbierają (tańszy przebieg mapy cieni).
  const geo = znieksztalconaBryla(1, 5);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const sc = new THREE.Vector3(), v = new THREE.Vector3(), k = new THREE.Color();
  const kA = new THREE.Color(PALETA.skala), kB = new THREE.Color(PALETA.skalaCiemna), kW = new THREE.Color(PALETA.wapien);
  const grupa = new THREE.Group();
  grupa.name = 'skaly';
  for (const duze of [true, false]) {
    const lista = punkty.filter((pt) => (pt.sk >= 1.3) === duze);
    const mesh = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((pt, i) => {
      const sk = pt.sk;
      sc.set(sk * (0.9 + los() * 0.6), sk * (0.45 + los() * 0.35), sk * (0.9 + los() * 0.6));
      e.set(los() * 0.4, los() * Math.PI * 2, los() * 0.4);
      q.setFromEuler(e);
      v.set(pt.x, pt.h - sk * 0.18, pt.z);
      m.compose(v, q, sc);
      mesh.setMatrixAt(i, m);
      k.copy(kA).lerp(kB, los()).lerp(kW, pt.kolor * los());
      mesh.setColorAt(i, k);
    });
    mesh.castShadow = duze;
    mesh.receiveShadow = true;
    mesh.name = duze ? 'skaly-duze' : 'skaly-male';
    grupa.add(mesh);
  }
  return grupa;
}

/** Płaskie płyty spękanego wapienia na wyspie. */
function stworzPlyty() {
  const los = losowy(44);
  const punkty = [];
  const p = { x: 0, z: 0 };
  for (let proby = 0; punkty.length < 160 && proby < 10000; proby++) {
    const a = -310 + los() * 620, b = -120 + los() * 230;
    zWyspy(a, b, p);
    const s = probkaTerenu(p.x, p.z);
    if (!s.wyspa || s.dI < 6 || s.miejsce > 0.02) continue;
    if (s.piasek > 0.6 && s.dI < 34) continue;
    punkty.push({ x: p.x, z: p.z, h: s.h });
  }
  const geo = znieksztalconaBryla(1, 9);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, punkty.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  const sc = new THREE.Vector3(), v = new THREE.Vector3(), k = new THREE.Color();
  const kA = new THREE.Color(PALETA.wapien), kB = new THREE.Color(PALETA.wapienCiemny);
  punkty.forEach((pt, i) => {
    const s = 1.2 + los() * 2.4;
    sc.set(s * (1 + los() * 0.6), 0.12 + los() * 0.1, s * (0.7 + los() * 0.4));
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), los() * Math.PI * 2);
    v.set(pt.x, pt.h + 0.02, pt.z);
    m.compose(v, q, sc);
    mesh.setMatrixAt(i, m);
    k.copy(kA).lerp(kB, los() * 0.8);
    mesh.setColorAt(i, k);
  });
  mesh.receiveShadow = true;
  mesh.name = 'plyty-wapienia';
  return mesh;
}

// ---------------------------------------------------------------- Potok i źródło
function sciezkaPotoku() {
  if (!ZRODLO_UV) przygotujZrodlo();
  const Z = ZRODLO_UV;
  const pkt = [];
  // od źródła do osi doliny
  const n1 = 15;
  for (let i = 0; i <= n1; i++) {
    const t = i / n1;
    pkt.push({ u: Z.u + (Z.u2 - Z.u) * t, v: Z.v + (Z.v2 - Z.v) * t });
  }
  // wzdłuż osi doliny do morza
  for (let v = Z.v2 - 3; ; v -= 3) {
    const u = osWadi(v);
    const d = v - brzegLadu(u);
    pkt.push({ u, v });
    if (d < -4) break;
  }
  const p = { x: 0, z: 0 };
  BEZ_KORYTA = true;
  const wynik = pkt.map(({ u, v }) => {
    zWybrzeza(u, v, p);
    const s = probkaTerenu(p.x, p.z);
    return { x: p.x, z: p.z, y: Math.max(s.h + 0.12, 0.04), d: s.dL };
  });
  BEZ_KORYTA = false;
  wynik[0].y = ZRODLO.wysokosc - 0.1;
  return wynik;
}

function stworzWodeSlodka(sciezka) {
  const mat = new THREE.MeshPhongMaterial({
    color: PALETA.woda, specular: 0x4a6a6a, shininess: 70, flatShading: true,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const poz = [];
  const lewy = [], prawy = [];
  for (let i = 0; i < sciezka.length; i++) {
    const a = sciezka[Math.max(0, i - 1)], b = sciezka[Math.min(sciezka.length - 1, i + 1)];
    let tx = b.x - a.x, tz = b.z - a.z;
    const dl = Math.hypot(tx, tz) || 1;
    tx /= dl; tz /= dl;
    const p = sciezka[i];
    const szer = 1.1 + 0.25 * Math.sin(i * 1.7) + 2.2 * (1 - smooth(0, 28, p.d)) + (i < 3 ? 0.6 : 0);
    lewy.push([p.x - tz * szer, p.y, p.z + tx * szer]);
    prawy.push([p.x + tz * szer, p.y, p.z - tx * szer]);
  }
  for (let i = 0; i < sciezka.length - 1; i++) {
    const l0 = lewy[i], p0 = prawy[i], l1 = lewy[i + 1], p1 = prawy[i + 1];
    poz.push(...l0, ...p0, ...l1, ...l1, ...p0, ...p1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  geo.computeVertexNormals();
  // Ujednolicenie orientacji (normalne w górę).
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  for (let t = 0; t < pos.count; t += 3) {
    if (nrm.getY(t) < 0) {
      for (const o of [0, 1, 2]) nrm.setXYZ(t + o, -nrm.getX(t + o), -nrm.getY(t + o), -nrm.getZ(t + o));
      const x = pos.getX(t + 1), y = pos.getY(t + 1), z = pos.getZ(t + 1);
      pos.setXYZ(t + 1, pos.getX(t + 2), pos.getY(t + 2), pos.getZ(t + 2));
      pos.setXYZ(t + 2, x, y, z);
    }
  }
  const potok = new THREE.Mesh(geo, mat);
  potok.name = 'potok';
  potok.receiveShadow = true;

  const oczko = new THREE.Mesh(new THREE.CircleGeometry(PROMIEN_OCZKA_ZRODLA, 10), mat);
  oczko.rotation.x = -Math.PI / 2;
  oczko.position.set(ZRODLO.x, ZRODLO.wysokosc - 0.1, ZRODLO.z);
  oczko.name = 'oczko-zrodla';
  oczko.receiveShadow = true;
  return [potok, oczko];
}

// ---------------------------------------------------------------- Całość
/** Tworzy teren sceny. */
export function stworzTeren() {
  const grupa = new THREE.Group();
  grupa.name = 'teren';
  const { mat, uOdcien } = stworzMaterialTerenu();

  // Wyspa: siatka 3 m w układzie wyspy (drobne fasetki z bliska; pod wodą czworokąty są pomijane).
  const { meshe: wyspa } = zbudujSiatke({
    us: zakres(-412, 356, 3),
    vs: zakres(-172, 180, 3),
    przeksztalc: zWyspy,
    material: mat,
    nazwa: 'teren-wyspa',
    kawalek: 64,
  });
  // Ląd: 5 m w wycinku, coraz rzadziej na zewnątrz (wybrzeże i wzgórza aż po mgłę).
  const W = WYCINEK_LADU;
  const usF = zakres(W.uMin, W.uMax, 5);
  const us = [...rosnace(W.uMin, 5, 1.14, -6500, -1).reverse(), ...usF, ...rosnace(W.uMax, 5, 1.14, 6500, 1)];
  // Pas skarpy Cyrenajki (v ≈ 880–1560) gęściej, co 12 m: ostre fasetki zamiast pionowych smug.
  const vsF = [...zakres(W.vMin, 560, 5), ...zakres(566, W.vMax, 6), ...zakres(W.vMax + 12, 1564, 12)];
  const vs = [...vsF, ...rosnace(vsF[vsF.length - 1], 12, 1.1, 6500, 1)];
  // Teren lądu tylko odbiera cienie (łagodne stoki prawie nic nie rzucają, a to ok. połowa trójkątów cienia).
  const { meshe: lad, probkuj: probkujLad } = zbudujSiatke({
    us, vs,
    przeksztalc: zWybrzeza,
    material: mat,
    nazwa: 'teren-lad',
    kawalek: 64,
    pomijaj: true,
  });
  for (const m of [...wyspa, ...lad]) grupa.add(m);

  grupa.add(stworzSkaly());
  grupa.add(stworzPlyty());
  const sciezka = sciezkaPotoku();
  for (const m of stworzWodeSlodka(sciezka)) grupa.add(m);

  const { tex, rozmiar } = zbudujTeksture();
  let trojkaty = 0;
  grupa.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh) trojkaty += o.geometry.attributes.position.count / 3;
  });
  return {
    grupa,
    wysokosc: wysokoscTerenu,
    probka: probkaTerenu,
    teksturaWysokosci: tex,
    rozmiarTekstury: rozmiar,
    tekstura: TEKSTURA,
    odcienZieleni: uOdcien.value,
    sciezkaPotoku: sciezka,
    zrodlo: ZRODLO,
    trojkatyTerenu: trojkaty,
    terenBazowy,
    /** Wysokość rzadkiej siatki lądu w punkcie świata (null poza siatką). */
    wysokoscSiatkiLadu(x, z) {
      const p = doWybrzeza(x, z);
      return probkujLad(p.u, p.v);
    },
  };
}
