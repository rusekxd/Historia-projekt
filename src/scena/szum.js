// Prosty, deterministyczny szum 2D (value noise + fBm), bez zewnętrznych bibliotek.

function hash(ix, iz) {
  // Szybki hash liczb całkowitych → [0, 1)
  let h = (ix * 374761393 + iz * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function gladko(t) {
  return t * t * (3 - 2 * t);
}

/** Szum wartości w zakresie [-1, 1]. */
export function szum2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = gladko(x - ix);
  const fz = gladko(z - iz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  const v = a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  return v * 2 - 1;
}

/** Fraktalny szum (kilka oktaw), wynik mniej więcej w [-1, 1]. */
export function fbm(x, z, oktawy = 4) {
  let suma = 0;
  let amp = 0.5;
  let norm = 0;
  let f = 1;
  for (let i = 0; i < oktawy; i++) {
    suma += amp * szum2(x * f + i * 17.3, z * f - i * 9.1);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return suma / norm;
}

/** Deterministyczny generator liczb losowych (mulberry32). */
export function losowy(ziarno = 1) {
  let s = ziarno >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
