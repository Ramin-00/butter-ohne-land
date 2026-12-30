import type { Umgebung } from './ton';
import type { Alles } from './klaenge';
import { gemurmel } from './sprache';
import { Filter, TAU, aufPegel, gleichanteilWeg, naht, schlag, stoffe, wandern, zufall, zw } from './dsp';

export type Schicht = 'diesel' | 'rumpf' | 'bugwelle' | 'brandung' | 'sturmwind' | 'hafen' | 'raumton' | 'kuehlschrank' | 'wanduhr' | 'kuechenuhr' | 'gemurmel';
/** [Schicht, Lautstärke, Tiefpass in Hz] */
interface Rezept { schichten: [Schicht, number, number?][]; /** Klang, Pause von/bis in s, Lautstärke, Tiefpass, Hallanteil */ ereignisse: [Alles, number, number, number, number?, number?][]; /** Hall für Klänge: klein, groß */ hall: [number, number]; musikTief: number; musikLaut: number }
export const UMGEBUNGEN: Record<Umgebung, Rezept> = {
  stille: { schichten: [], ereignisse: [], hall: [0.1, 0.03], musikTief: 18000, musikLaut: 1 },
  kai: { schichten: [['hafen', 0.75], ['diesel', 0.16, 260]], ereignisse: [['moewe', 7, 21, 0.34, 3000, 0.7], ['fall', 5, 14, 0.2, 5000, 0.35], ['schwapp', 3, 8, 0.4, 2500, 0.1]], hall: [0, 0.1], musikTief: 18000, musikLaut: 0.9 },
  see: { schichten: [['bugwelle', 0.8], ['diesel', 0.3, 420]], ereignisse: [['moewe', 16, 45, 0.22, 2600, 0.6], ['knarren', 14, 32, 0.12, 1500, 0.2]], hall: [0, 0.07], musikTief: 18000, musikLaut: 0.9 },
  sturm: { schichten: [['sturmwind', 0.95], ['bugwelle', 0.55, 1400], ['diesel', 0.42, 380], ['rumpf', 0.35]], ereignisse: [['woge', 5, 11, 0.95, 5000, 0.25], ['knarren', 2.5, 7, 0.5, 2500, 0.3], ['boe', 6, 13, 0.5, 3000, 0.15], ['glas', 3, 8, 0.28, 6000, 0.2]], hall: [0.3, 0.08], musikTief: 1100, musikLaut: 0.6 },
  unterdeck: { schichten: [['diesel', 0.62], ['rumpf', 0.5], ['bugwelle', 0.2, 480]], ereignisse: [['knarren', 9, 24, 0.24, 2200, 0.3], ['glas', 7, 19, 0.16, 6000, 0.25], ['schwapp', 5, 12, 0.24, 700, 0.1]], hall: [0.32, 0.04], musikTief: 620, musikLaut: 0.85 },
  laden: { schichten: [['raumton', 0.4], ['wanduhr', 0.5], ['brandung', 0.24, 750]], ereignisse: [['moewe', 38, 80, 0.07, 1300, 0.6]], hall: [0.24, 0.02], musikTief: 18000, musikLaut: 0.9 },
  kueche: { schichten: [['raumton', 0.25], ['kuehlschrank', 0.24], ['kuechenuhr', 0.34]], ereignisse: [], hall: [0.16, 0.01], musikTief: 18000, musikLaut: 0.9 },
  salon: { schichten: [['gemurmel', 0.75], ['diesel', 0.26, 300], ['rumpf', 0.2]], ereignisse: [['glas', 3, 9, 0.3, 8000, 0.35], ['wuerfelbecher', 14, 34, 0.18, 3500, 0.35]], hall: [0.2, 0.14], musikTief: 9000, musikLaut: 0.8 },
};

const SR = 32000;
/** Endlos-Lagen. Jede ist verschieden lang, damit sich nie dasselbe Muster überdeckt. */
export function rendereSchicht(s: Schicht): { kanaele: Float32Array[]; sr: number } {
  const z = zufall(s.length * 13 + s.charCodeAt(1)), rund = (sek: number) => Math.round(sek * SR);
  /** Rauschlage: zwei unabhängige Kanäle, Nahtblende 2 s */
  const lage = (sek: number, f: (v: number, k: number) => number, h: (v: number, k: number) => number, q = 0.6, art: 'tief' | 'band' = 'tief') => [0, 1].map((k) => { const n = rund(sek + 2), x = new Float32Array(n), fl = new Filter(art, f(0, k), q, SR), hp = new Filter('hoch', 45, 0.7, SR); for (let i = 0; i < n; i++) { const v = i / rund(sek); if (!(i & 63)) fl.stelle(f(v, k), q); x[i] = hp.t(fl.t(z() * 2 - 1)) * h(v, k); } return naht(x, SR, 2); });
  const plus = (a: Float32Array[], b: Float32Array[], g: number) => { a.forEach((x, k) => { for (let i = 0; i < x.length; i++) x[i] += b[k][i % b[k].length] * g; }); return a; };
  const kreis = (x: Float32Array, y: Float32Array, o: number, g: number) => { for (let i = 0; i < y.length; i++) x[(o + i) % x.length] += y[i] * g; };
  let k: Float32Array[];
  switch (s) {
    case 'diesel': { // Sechszylinder, 375 U/min: 18,75 Zündungen je s, ungleiche Zylinder ergeben das Pochen. 16 s = 50 Arbeitsspiele
      const L = new Float32Array(rund(16)), Rr = new Float32Array(L.length), zyl = [1, 0.55, 0.72, 0.9, 0.48, 0.66], ab = 1 / 18.75;
      for (let i = 0; i < 300; i++) { const a = zyl[i % 6] * zw(z, 0.88, 1.1), o = rund(i * ab + zw(z, 0, 0.0015)); const y = schlag(SR, 0.4, [[46, 0.34, 0.7], [69, 0.26, 0.75], [94, 0.22, 0.9], [141, 0.17, 1.2], [212, 0.12, 1.3], [334, 0.08, 1], [470, 0.05, 0.6]], 0.12, z, 0.15); kreis(L, y, o, a); kreis(Rr, y, o + 9, a * 0.94); const v = schlag(SR, 0.05, [[zw(z, 880, 960), 0.025, 1], [1730, 0.015, 0.6]], 0.6, z); kreis(i % 2 ? L : Rr, v, o + 300, a * 0.09); }
      k = [L, Rr]; break; }
    case 'rumpf': { const w = wandern(z, 9); k = lage(19, (v) => 190 + 130 * w(v), (v) => 0.8 + 0.2 * w(v + 0.3), 2.2); for (const x of k) { let i = 0; for (; i < x.length; i++) { const q = i / SR; x[i] = x[i] * 2 + 0.02 * (Math.sin(TAU * 100 * q) + 0.6 * Math.sin(TAU * 200 * q) + 0.35 * Math.sin(TAU * 300 * q) + 0.15 * Math.sin(TAU * 600 * q)); } } break; }
    case 'bugwelle': { const w = wandern(z, 11), w2 = wandern(z, 7); k = lage(23, (v, c) => 480 + 900 * (c ? w(v) : w(v + 0.04)), (v, c) => 0.45 + 0.75 * (c ? w(v) : w(v + 0.04))); plus(k, lage(23, () => 3600, (v) => 0.05 + 0.4 * w2(v) ** 2, 0.7, 'band'), 0.55); break; }
    case 'brandung': { const n = 4, h = (v: number, c: number) => { const p = (v * n + c * 0.06) % 1; return 0.18 + (p < 0.3 ? (p / 0.3) ** 2 : (1 - (p - 0.3) / 0.7) ** 1.7); }; k = lage(29, (v, c) => 350 + 1300 * h(v, c), h); break; }
    case 'sturmwind': { const w = wandern(z, 13), w2 = wandern(z, 9), w3 = wandern(z, 17); k = lage(27, (v) => 260 + 700 * w(v), (v) => 0.5 + 0.7 * w(v)); plus(k, lage(27, (v) => 420 + 380 * w(v), (v) => w(v) ** 1.4, 6, 'band'), 1.5); plus(k, lage(27, (v) => 900 + 650 * w2(v), (v) => w2(v) ** 2, 9, 'band'), 1); plus(k, lage(27, () => 4200, (v, c) => 0.12 + 0.3 * w3(v + c * 0.1), 0.7, 'band'), 0.5); break; }
    case 'hafen': { const w = wandern(z, 9), w2 = wandern(z, 31); k = lage(21, (v) => 260 + 160 * w(v), () => 0.7); plus(k, lage(21, (v, c) => 700 + 700 * w2(v + c * 0.5), (v, c) => w2(v + c * 0.5) ** 2.2, 1.2, 'band'), 0.9); plus(k, lage(21, () => 2600, () => 1, 0.5, 'band'), 0.08); break; }
    case 'raumton': k = lage(17, () => 210, () => 1, 0.7); plus(k, lage(17, () => 1700, () => 1, 0.4, 'band'), 0.045); break;
    case 'kuehlschrank': { const x = new Float32Array(rund(12)), y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const q = i / SR, a = 1 + 0.12 * Math.sin(TAU * q / 4) + 0.06 * Math.sin(TAU * q * 1.5); const b = Math.sin(TAU * 50 * q) * 0.6 + Math.sin(TAU * 100 * q + 0.5) + Math.sin(TAU * 150 * q) * 0.3 + Math.sin(TAU * 200 * q + 1) * 0.42 + Math.sin(TAU * 300 * q) * 0.2 + Math.sin(TAU * 400 * q + 2) * 0.11 + Math.sin(TAU * 700 * q) * 0.04; x[i] = b * a; y[i] = b * (2 - a); } k = plus([x, y], lage(12, () => 420, () => 1, 0.8), 1.2); break; }
    case 'wanduhr': case 'kuechenuhr': { const gross = s === 'wanduhr', n = 16, takt = gross ? 0.75 : 1, x = new Float32Array(rund(n * takt)); for (let i = 0; i < n; i++) { const tack = i % 2, a = zw(z, 0.88, 1.06), o = rund(i * takt + (tack && gross ? 0.018 : 0)); // Pendel hinkt ein wenig
        if (gross) { kreis(x, schlag(SR, 0.2, stoffe.holz(tack ? 470 : 560, z, 0.9), 0.6, z), o, a); kreis(x, schlag(SR, 0.05, [[2900, 0.02, 1], [4300, 0.012, 0.5]], 0.9, z), o, a * 0.4); kreis(x, schlag(SR, 0.05, [[2300, 0.015, 1]], 0.8, z), o + rund(0.028), a * 0.2); }
        else kreis(x, schlag(SR, 0.06, [[1750, 0.018, 1], [3100, 0.012, 0.7], [640, 0.03, 0.5]], 0.75, z), o, a * (tack ? 0.8 : 1)); }
      k = [x, x.slice()]; break; }
    case 'gemurmel': k = gemurmel(26, SR / 2, 9, z); for (const x of k) gleichanteilWeg(x, SR / 2, 80); break;
  }
  k.forEach((x) => { let m = 0; for (const a of x) m += a; m /= x.length; for (let i = 0; i < x.length; i++) x[i] -= m; });
  const uhr = s.endsWith('uhr'); if (uhr) aufPegel(0.3, ...k); else { let q = 0; for (const a of k[0]) q += a * a; const g = Math.min(0.11 / Math.sqrt(q / k[0].length), 0.9 / k.reduce((m, x) => { for (const a of x) m = Math.max(m, Math.abs(a)); return m; }, 0)); for (const x of k) for (let i = 0; i < x.length; i++) x[i] *= g; }
  return { kanaele: k, sr: s === 'gemurmel' ? SR / 2 : SR };
}
