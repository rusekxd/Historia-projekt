// Miejsca pod zabudowę na przyszłe etapy (bez budynków). Teren pod nimi jest wyrównany w teren.js.
// Pozycje opisane w układzie wyspy (a, b) albo wybrzeża (u = wzdłuż brzegu, d = metry od linii brzegu w głąb lądu).
import * as THREE from 'three';
import { zWyspy, zWybrzeza, brzegLadu, osWadi, szerokoscWadi, ZRODLO_D } from './uklad.js';

const osWadiOdBrzegu = (d) => {
  // oś wadi zależy od v, a v od u; dwie iteracje wystarczą (oś odchyla się łagodnie)
  let u = osWadi(470 + d);
  for (let i = 0; i < 3; i++) u = osWadi(brzegLadu(u) + d);
  return u;
};

const DEFINICJE = [
  // --- Wyspa Platea ---
  { id: 'oboz', obszar: 'platea', a: 20, b: 35, promien: 22, opis: 'Obóz pierwszych osadników przy zatoczce' },
  { id: 'przystan-platea', obszar: 'platea', a: 35, b: 70, promien: 14, opis: 'Przystań: plaża w zatoczce do wyciągania statków' },
  { id: 'miejsce-pamieci', obszar: 'platea', a: -140, b: -25, promien: 10, opis: 'Najwyższe miejsce wyspy (miejsce pamięci)' },
  // --- Ląd (Libia) ---
  { id: 'port', obszar: 'lad', u: 45, d: 20, promien: 24, minWysokosc: 1.2, opis: 'Port przy ujściu wadi' },
  { id: 'dzielnica-1', obszar: 'lad', u: 110, d: 45, promien: 32, opis: 'Dzielnica mieszkalna przy porcie' },
  { id: 'agora', obszar: 'lad', u: 175, d: 120, promien: 30, opis: 'Agora (plac zgromadzeń i targ)' },
  { id: 'dzielnica-2', obszar: 'lad', u: 95, d: 155, promien: 34, opis: 'Dzielnica mieszkalna nad doliną' },
  { id: 'swiatynia', obszar: 'lad', u: 235, d: 268, promien: 20, opis: 'Świątynia na pierwszym tarasie' },
  { id: 'dzielnica-3', obszar: 'lad', u: -150, d: 80, promien: 36, opis: 'Dzielnica za doliną (zachodni brzeg wadi)' },
  { id: 'pola', obszar: 'lad', u: osWadiOdBrzegu(200), d: 200, promien: 60, wyrownaj: false, opis: 'Pola na dnie wadi' },
  {
    id: 'zrodlo',
    obszar: 'lad',
    u: osWadiOdBrzegu(ZRODLO_D) + szerokoscWadi(ZRODLO_D) * 0.78,
    d: ZRODLO_D,
    promien: 7,
    opis: 'Źródło słodkiej wody u stóp zbocza doliny',
  },
];

/**
 * Lista miejsc: { id, obszar: 'platea'|'lad', x, z, promien, wysokosc, wyrownaj, opis }.
 * `wysokosc` uzupełnia teren.js (wysokość wyrównanego placyku).
 */
export const MIEJSCA_ZABUDOWY = DEFINICJE.map((m) => {
  let p;
  if (m.obszar === 'platea') p = zWyspy(m.a, m.b);
  else p = zWybrzeza(m.u, brzegLadu(m.u) + m.d);
  return {
    id: m.id,
    obszar: m.obszar,
    x: Math.round(p.x * 10) / 10,
    z: Math.round(p.z * 10) / 10,
    promien: m.promien,
    wysokosc: 0,
    wyrownaj: m.wyrownaj !== false,
    minWysokosc: m.minWysokosc ?? 0.6,
    opis: m.opis,
  };
});

const POCZATEK_ZNACZNIKOW = 0.35;

/** Znaczniki miejsc do trybu ?debug: okrąg na terenie i podpis. Jedna grupa, kilka wywołań rysowania. */
export function stworzZnacznikiMiejsc(wysokoscTerenu) {
  const grupa = new THREE.Group();
  grupa.name = 'znaczniki-miejsc';
  const matWyspa = new THREE.LineBasicMaterial({ color: 0xff8a1f, depthTest: false, transparent: true });
  const matLad = new THREE.LineBasicMaterial({ color: 0xe0359b, depthTest: false, transparent: true });
  for (const m of MIEJSCA_ZABUDOWY) {
    const pkt = [];
    const n = 48;
    for (let i = 0; i < n; i++) {
      const k = (i / n) * Math.PI * 2;
      const x = m.x + Math.cos(k) * m.promien;
      const z = m.z + Math.sin(k) * m.promien;
      pkt.push(new THREE.Vector3(x, Math.max(0, wysokoscTerenu(x, z)) + POCZATEK_ZNACZNIKOW, z));
    }
    const linia = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pkt), m.obszar === 'platea' ? matWyspa : matLad);
    linia.renderOrder = 10;
    grupa.add(linia);

    // Podpis (tekst na płótnie → sprite)
    const plotno = document.createElement('canvas');
    plotno.width = 256;
    plotno.height = 64;
    const ctx = plotno.getContext('2d');
    ctx.fillStyle = 'rgba(20,20,20,0.7)';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px Segoe UI, Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.id, 128, 33);
    const tex = new THREE.CanvasTexture(plotno);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sprite.scale.set(64, 16, 1);
    sprite.position.set(m.x, m.wysokosc + 18, m.z);
    sprite.renderOrder = 11;
    grupa.add(sprite);
  }
  return grupa;
}
