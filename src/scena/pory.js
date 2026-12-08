// Pory roku: płynna zmiana kąta i barwy słońca, nieba, mgły, wysokości fal i odcienia roślinności.
// Klimat Cyrenajki: zima i wiosna zielone (deszcze), lato suche i żółtawe, jesień ochrowa.
import * as THREE from 'three';

const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);

// Każda pora ma wyraźnie inną barwę światła, nieba, morza i roślinności, ale w jednej palecie:
// wiosna – świeża i zielonkawa, lato – jasne, złote i spokojne, jesień – ciepła ochra i nisko słońce,
// zima – chłodna, szaroniebieska, mocniej falujące morze i bliższa mgła.
export const PORY_ROKU = {
  wiosna: {
    elewacja: 50, azymut: 118, slonce: 0xfff0d6, sila: 2.6,
    hemiNiebo: 0xcfe6f2, hemiZiemia: 0xc9b38a, hemiSila: 1.25,
    horyzont: 0xc4dde8, zenit: 0x4f93d4, mglaOd: 1600, mglaDo: 5200, fale: 1.0,
    morzeGlebokie: 0x2f8fa3, morzePlytkie: 0x5fc3c9, morzeOcean: 0x257a94,
    odcien: lin(0.94, 1.04, 0.84), // ziemia z roślinnością
    rosliny: lin(0.94, 1.06, 0.88), // kępy, krzewy, drzewa
  },
  lato: {
    elewacja: 68, azymut: 125, slonce: 0xfff0cc, sila: 3.0,
    hemiNiebo: 0xdfe9ec, hemiZiemia: 0xd9bf8a, hemiSila: 1.35,
    horyzont: 0xdfe3d8, zenit: 0x4c9be0, mglaOd: 1700, mglaDo: 5500, fale: 0.6,
    morzeGlebokie: 0x1f9db0, morzePlytkie: 0x6cd6d2, morzeOcean: 0x1e86a2,
    odcien: lin(1.24, 1.02, 0.6),
    rosliny: lin(1.14, 1.0, 0.66),
  },
  jesien: {
    elewacja: 38, azymut: 130, slonce: 0xffcf98, sila: 2.55,
    hemiNiebo: 0xdcd9d0, hemiZiemia: 0xcca57a, hemiSila: 1.2,
    horyzont: 0xe2d2b6, zenit: 0x5b8cc0, mglaOd: 1500, mglaDo: 5000, fale: 1.4,
    morzeGlebokie: 0x2f8996, morzePlytkie: 0x67bdb6, morzeOcean: 0x27718a,
    odcien: lin(1.2, 0.9, 0.6),
    rosliny: lin(1.16, 0.88, 0.6),
  },
  zima: {
    elewacja: 28, azymut: 142, slonce: 0xe2ebf6, sila: 1.95,
    hemiNiebo: 0xb9cad8, hemiZiemia: 0x9fa08e, hemiSila: 1.15,
    horyzont: 0xa9bac6, zenit: 0x587ea2, mglaOd: 1200, mglaDo: 4600, fale: 2.1,
    morzeGlebokie: 0x2a7c92, morzePlytkie: 0x5aaab6, morzeOcean: 0x1f6079,
    odcien: lin(0.8, 1.08, 0.96),
    rosliny: lin(0.8, 1.06, 1.0),
  },
};

const NAZWY = Object.keys(PORY_ROKU);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Zamienia opis pory na wartości liczbowe/kolory (do interpolacji). */
function stan(p) {
  return {
    elewacja: p.elewacja, azymut: p.azymut, sila: p.sila, hemiSila: p.hemiSila,
    mglaOd: p.mglaOd, mglaDo: p.mglaDo, fale: p.fale,
    slonce: new THREE.Color(p.slonce), hemiNiebo: new THREE.Color(p.hemiNiebo), hemiZiemia: new THREE.Color(p.hemiZiemia),
    horyzont: new THREE.Color(p.horyzont), zenit: new THREE.Color(p.zenit),
    morzeGlebokie: new THREE.Color(p.morzeGlebokie), morzePlytkie: new THREE.Color(p.morzePlytkie),
    morzeOcean: new THREE.Color(p.morzeOcean),
    odcien: p.odcien.clone(), rosliny: p.rosliny.clone(),
  };
}

/**
 * @param {{ swiatlo, morze, scena, odcienZieleni: THREE.Color, materialyRoslin: THREE.Material[] }} cele
 */
export function stworzPoryRoku({ swiatlo, morze, scena, odcienZieleni, materialyRoslin }) {
  let biezacy = stan(PORY_ROKU.wiosna);
  let od = null, docel = null, t = 1, czasTrwania = 2.5;
  let nazwa = 'wiosna';
  const tmp = stan(PORY_ROKU.wiosna);

  function zastosuj(s) {
    const el = THREE.MathUtils.degToRad(s.elewacja);
    const az = THREE.MathUtils.degToRad(s.azymut);
    // Azymut liczony od północy (−Z) zgodnie z ruchem wskazówek zegara (wschód = +X).
    swiatlo.kierunek.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    swiatlo.slonce.color.copy(s.slonce);
    swiatlo.slonce.intensity = s.sila;
    swiatlo.hemi.color.copy(s.hemiNiebo);
    swiatlo.hemi.groundColor.copy(s.hemiZiemia);
    swiatlo.hemi.intensity = s.hemiSila;
    swiatlo.ustawHoryzont(s.horyzont);
    swiatlo.kolorZenitu.copy(s.zenit);
    scena.fog.near = s.mglaOd;
    scena.fog.far = s.mglaDo;
    morze.ustawSileFal(s.fale);
    morze.ustawKolory(s.morzeGlebokie, s.morzePlytkie, s.morzeOcean);
    odcienZieleni.copy(s.odcien);
    for (const m of materialyRoslin) m.color.copy(s.rosliny);
  }

  function mieszaj(a, b, k, w) {
    for (const klucz of Object.keys(w)) {
      if (w[klucz].isColor) w[klucz].copy(a[klucz]).lerp(b[klucz], k);
      else w[klucz] = a[klucz] + (b[klucz] - a[klucz]) * k;
    }
    return w;
  }

  zastosuj(biezacy);

  return {
    /**
     * Ustawia porę roku: 'wiosna' | 'lato' | 'jesien' | 'zima'. Domyślnie płynnie (ok. 2,5 s).
     * @returns {boolean} false, gdy nazwa nieznana
     */
    ustaw(nowa, { natychmiast = false, czas = 2.5 } = {}) {
      const klucz = String(nowa || '').toLowerCase().replace('ś', 's').replace('ń', 'n');
      if (!PORY_ROKU[klucz]) {
        console.warn(`ustawPoreRoku: nieznana pora "${nowa}" (dozwolone: ${NAZWY.join(', ')})`);
        return false;
      }
      nazwa = klucz;
      const cel = stan(PORY_ROKU[klucz]);
      if (natychmiast) {
        biezacy = cel;
        t = 1;
        docel = null;
        zastosuj(biezacy);
        return true;
      }
      const zrodlo = docel ? tmp : biezacy; // w trakcie przejścia startujemy z bieżącej mieszanki
      od = mieszaj(zrodlo, zrodlo, 0, stan(PORY_ROKU.wiosna)); // kopia
      docel = cel;
      t = 0;
      czasTrwania = Math.max(0.1, czas);
      return true;
    },
    get nazwa() {
      return nazwa;
    },
    aktualizuj(dt) {
      if (!docel) return;
      t = Math.min(1, t + dt / czasTrwania);
      mieszaj(od, docel, easeInOut(t), tmp);
      zastosuj(tmp);
      if (t >= 1) {
        biezacy = docel;
        docel = null;
      }
    },
  };
}
