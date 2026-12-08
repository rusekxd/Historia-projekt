// Układ współrzędnych i geografia sceny (etap 2).
//
// KONWENCJA: 1 jednostka = 1 m, oś Y w górę, poziom morza y = 0.
//   północ = −Z, południe = +Z, wschód = +X, zachód = −X.
//   Początek (0, 0, 0) = środek wyspy Platea.
//
// Dwa pomocnicze układy (obrócone wokół osi Y):
//   • „wybrzeże” (u, v): u biegnie wzdłuż brzegu Libii na WSCHÓD-POŁUDNIOWY-WSCHÓD (azymut 125°),
//     v w głąb lądu na POŁUDNIOWY-POŁUDNIOWY-ZACHÓD (azymut 215°). Brzeg lądu leży przy v ≈ 470.
//   • „wyspa” (a, b): a wzdłuż dłuższej osi wyspy na POŁUDNIOWY WSCHÓD (azymut 135°, oś NW–SE),
//     b na POŁUDNIOWY ZACHÓD (w stronę lądu). b < 0 to brzeg nawietrzny (północno-wschodni).
import * as THREE from 'three';
import { fbm } from './szum.js';

export const KAT_WYBRZEZA = THREE.MathUtils.degToRad(35);
export const KAT_WYSPY = THREE.MathUtils.degToRad(45);

const cW = Math.cos(KAT_WYBRZEZA), sW = Math.sin(KAT_WYBRZEZA);
const cI = Math.cos(KAT_WYSPY), sI = Math.sin(KAT_WYSPY);

/** (u, v) wybrzeża → świat. Zwraca obiekt {x, z} (out opcjonalny, bez alokacji). */
export function zWybrzeza(u, v, out = { x: 0, z: 0 }) {
  out.x = u * cW - v * sW;
  out.z = u * sW + v * cW;
  return out;
}
/** Świat → (u, v) wybrzeża. */
export function doWybrzeza(x, z, out = { u: 0, v: 0 }) {
  out.u = x * cW + z * sW;
  out.v = -x * sW + z * cW;
  return out;
}
/** (a, b) wyspy → świat. */
export function zWyspy(a, b, out = { x: 0, z: 0 }) {
  out.x = a * cI - b * sI;
  out.z = a * sI + b * cI;
  return out;
}
/** Świat → (a, b) wyspy. */
export function doWyspy(x, z, out = { a: 0, b: 0 }) {
  out.a = x * cI + z * sI;
  out.b = -x * sI + z * cI;
  return out;
}

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// --- Geografia bazowa (te same wzory w JS i w shaderze morza, poza obszarem tekstury wysokości) ---

/** Linia brzegu lądu (v) w funkcji u – wersja gładka, bez szczegółów. */
export function brzegBazowy(u) {
  return 468 + 40 * Math.sin(0.0023 * u + 0.7) + 22 * Math.sin(0.0061 * u + 2.1);
}
/**
 * Dno morza z dala od brzegów: szelf ok. 6 m w cieśninie i wokół wyspy (nasycony turkus),
 * próg oceaniczny daleko na północy, poza głównym kadrem (bez ciemnego pasa u dołu ekranu).
 */
export function dnoBazowe(v) {
  return -6.2 - 10 * smooth(-280, -950, v) - 10 * smooth(-950, -2200, v);
}
/** Teren bazowy (bez wyspy i szczegółów): morze + łagodna plaża lądu. */
export function terenBazowy(u, v) {
  const d = v - brzegBazowy(u);
  if (d > 0) return d * 0.07;
  return Math.max(dnoBazowe(v), d * 0.05);
}

/** Ten sam teren bazowy w GLSL (dla shadera morza). */
export const GLSL_TEREN_BAZOWY = /* glsl */ `
  float brzegBazowy(float u) {
    return 468.0 + 40.0 * sin(0.0023 * u + 0.7) + 22.0 * sin(0.0061 * u + 2.1);
  }
  float dnoBazowe(float v) {
    return -6.2 - 10.0 * (1.0 - smoothstep(-950.0, -280.0, v)) - 10.0 * (1.0 - smoothstep(-2200.0, -950.0, v));
  }
  float terenBazowy(vec2 uv) {
    float d = uv.y - brzegBazowy(uv.x);
    if (d > 0.0) return d * 0.07;
    return max(dnoBazowe(uv.y), d * 0.05);
  }
  vec2 doWybrzeza(vec2 xz) {
    return vec2(xz.x * ${cW.toFixed(7)} + xz.y * ${sW.toFixed(7)}, -xz.x * ${sW.toFixed(7)} + xz.y * ${cW.toFixed(7)});
  }
`;

// --- Wadi (dolina okresowej rzeki) na lądzie ---

/** Oś doliny wadi (u) w funkcji v. */
export function osWadi(v) {
  const t = v - 470;
  return -40 + 28 * Math.sin(t * 0.009) + 12 * Math.sin(t * 0.021 + 1.3);
}
/** Połowa szerokości dna wadi w odległości d od brzegu. */
export function szerokoscWadi(d) {
  return 42 - 0.035 * Math.min(Math.max(d, 0), 600);
}
/** Wysokość dna wadi (bez koryta potoku). */
export function dnoWadi(d) {
  return 0.35 + Math.max(d, 0) * 0.021;
}
export const U_UJSCIA = osWadi(505);
/** Linia brzegu lądu ze szczegółami (zatoczka u ujścia wadi, drobne wcięcia); daleko od wycinka = bazowa. */
export function brzegLadu(u) {
  const detal = 1 - smooth(600, 850, Math.abs(u));
  if (detal <= 0) return brzegBazowy(u);
  const zatoka = 16 * Math.exp(-(((u - U_UJSCIA) / 55) ** 2));
  return brzegBazowy(u) + detal * (24 * fbm(u * 0.006 + 4.2, 1.7, 3) + 7 * fbm(u * 0.025 - 1, 5.5, 2) + zatoka);
}
/** Źródło: u stóp wschodniego zbocza doliny, ok. 340 m od brzegu. */
export const ZRODLO_D = 340;

// --- Obszary sceny (do granic kamery, tekstury, siatek) ---

/** Szczegółowy wycinek lądu w układzie wybrzeża. */
export const WYCINEK_LADU = { uMin: -290, uMax: 300, vMin: 345, vMax: 880 };
/** Prostokąt sceny w układzie wybrzeża: wyspa + cieśnina + wycinek lądu. */
export const OBSZAR_SCENY = { uMin: -480, uMax: 480, vMin: -240, vMax: 880 };
/** Wyspa w swoim układzie (a, b): półosie. */
export const WYSPA = { polDlugosci: 320, polSzerokosciPn: 118, polSzerokosciPd: 132 };
/** Zatoczka na brzegu od strony lądu (układ wyspy). */
export const ZATOCZKA = { a: 35, b: 150, r: 68 };

// --- Widoki kamery ---
// cel: punkt patrzenia; azymut: z której strony patrzy kamera (stopnie od północy zgodnie z zegarem,
// 45 = kamera na północnym wschodzie od celu); elewacja: kąt nad horyzontem; odleglosc: m od celu.
function cel(p, y) {
  return { x: p.x, y, z: p.z };
}
// Interfejs zasłania ok. 60–90 px u góry i u dołu ekranu: ważne obiekty w środkowym pasie kadru.
export const WIDOKI = {
  platea: { cel: cel(zWyspy(20, 65), 3), azymut: 74, elewacja: 23, odleglosc: 410 },
  lad: { cel: cel(zWybrzeza(40, 625), 8), azymut: 18, elewacja: 24, odleglosc: 470 },
  calosc: { cel: cel(zWybrzeza(-10, 265), 4), azymut: 42, elewacja: 27, odleglosc: 980 },
};
