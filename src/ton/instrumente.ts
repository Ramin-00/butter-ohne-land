import { Filter, TAU, ausklang, hz, lies, rausch, schlag, stoss, tafel, zw, type Mix, type Zufall, misch } from './dsp';

/** Ein Instrument legt einen Ton in die Mischung. dauer = gehaltene Zeit in Sekunden, v = Anschlag 0..1 */
export type Instrument = (m: Mix, t: number, midi: number, dauer: number, v: number, seite: number, z: Zufall) => void;

/** Halteton aus Wellentafeln: Grundlage für Orgel, Harmonium, Klarinette */
function halteton(sr: number, f: number, dauer: number, o: { an: number; aus: number; dunkel: Float32Array; hell?: Float32Array; hellAnteil?: (t: number) => number; stimmen?: number[]; vib?: [number, number, number]; schleif?: number; z: Zufall }) {
  const n = Math.ceil((dauer + o.aus) * sr), x = new Float32Array(n), st = o.stimmen ?? [0], ph = st.map(() => o.z());
  const inc = st.map((c) => f * 2 ** (c / 1200) / sr), [vf, vt, vv] = o.vib ?? [0, 0, 0], vp = o.z() * TAU, g = 1 / Math.sqrt(st.length);
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.min(1, t / o.an) * (t > dauer ? Math.max(0, 1 - (t - dauer) / o.aus) ** 2 : 1);
    const tiefe = vt * Math.min(1, Math.max(0, (t - vv) / 0.35));
    const st1 = 1 + tiefe * Math.sin(TAU * vf * t + vp) - (o.schleif ? o.schleif * Math.exp(-t * 45) : 0);
    let y = 0; const h = o.hell ? Math.min(1, Math.max(0, o.hellAnteil!(t))) : 0;
    for (let s = 0; s < st.length; s++) { ph[s] += inc[s] * st1; const a = lies(o.dunkel, ph[s]); y += h ? a + (lies(o.hell!, ph[s]) - a) * h : a; }
    x[i] = y * e * g;
  }
  return x;
}

/** Heimorgel, Melodieregister: Teilerorgel mit Rechteckfarbe, Vibratoschalter immer an */
export const heimorgel: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), sr = m.sr;
  const w = tafel('heim', (h) => (h % 2 ? 1 : 0.42) / h ** 1.15 * (h > 14 ? 0.3 : 1) + (h === 4 ? 0.22 : 0), f, sr);
  const x = halteton(sr, f, d, { an: 0.006, aus: 0.045, dunkel: w, vib: [6.1, 0.0065, 0.08], stimmen: [0, 3], z });
  const k = rausch(sr, 0.006, 2600, 0.8, z, (q) => 1 - q); for (let i = 0; i < k.length && i < x.length; i++) x[i] += k[i] * 0.12;
  misch(m, t, x, v * 0.15, s);
};
/** Heimorgel, linke Hand: stumpfes Flötenregister */
export const orgelbegleitung: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), w = tafel('floete', (h) => [0, 1, 0.35, 0.28, 0.12, 0, 0.06][h] ?? 0, f, m.sr);
  misch(m, t, halteton(m.sr, f, d, { an: 0.008, aus: 0.05, dunkel: w, vib: [6.1, 0.004, 0], z }), v * 0.13, s);
};
/** Fußpedal */
export const orgelbass: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), w = tafel('pedal', (h) => [0, 1, 0.55, 0.3, 0.2, 0.12, 0.08][h] ?? 0, f, m.sr);
  const x = halteton(m.sr, f, d, { an: 0.008, aus: 0.07, dunkel: w, z });
  for (let i = 0; i < x.length; i++) x[i] *= 0.55 + 0.45 * Math.exp(-i / m.sr * 5);
  misch(m, t, x, v * 0.24, s);
};
/** Harmonium: zwei leicht verstimmte Zungenreihen, der Balg atmet */
export const harmonium: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), sr = m.sr;
  const du = tafel('zunge1', (h) => 1 / h ** 1.35 * (h > 3 && h < 8 ? 1.5 : 1), f, sr), he = tafel('zunge2', (h) => 1 / h ** 0.85 * (h > 20 ? 0.4 : 1), f, sr);
  const p = z() * TAU, x = halteton(sr, f, d, { an: 0.13, aus: 0.22, dunkel: du, hell: he, hellAnteil: (q) => 0.28 + 0.14 * Math.sin(q * 1.9 + p), stimmen: [-3.5, 3.5, 1201], z });
  const tp = new Filter('tief', 2600, 0.6, sr); for (let i = 0; i < x.length; i++) x[i] = tp.t(x[i] * (0.92 + 0.08 * Math.sin(i / sr * 2.7 + p)));
  misch(m, t, x, v * 0.13, s);
};
/** Klarinette: ungerade Teiltöne, Blatt öffnet sich mit dem Atem */
export const klarinette: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), sr = m.sr;
  const du = tafel('klar1', (h) => (h % 2 ? 1 / h ** 1.7 : 0.05 / h), f, sr), he = tafel('klar2', (h) => (h % 2 ? 1 / h ** 0.95 : 0.22 / h ** 0.8) * (h > 13 ? 0.4 : 1), f, sr);
  const x = halteton(sr, f, d, { an: 0.045, aus: 0.09, dunkel: du, hell: he, hellAnteil: (q) => (0.15 + 0.5 * v) * (0.55 + 0.45 * Math.exp(-q * 3)) * Math.min(1, q / 0.07), vib: [4.8, 0.0042, 0.35], schleif: 0.012, z });
  const luft = rausch(sr, x.length / sr, Math.min(5200, f * 5), 0.8, z, (q) => 0.5 + 0.5 * Math.exp(-q * 9));
  for (let i = 0; i < x.length; i++) { const e = Math.min(1, i / sr / 0.03, (x.length - i) / sr / 0.12), a = 0.86 + 0.14 * Math.sin(Math.PI * Math.min(1, i / (d * sr))); x[i] = x[i] * a + luft[i] * 0.012 * e; }
  misch(m, t, x, v * 0.2, s);
};
/** Vibraphon: Grundton, Doppeloktave, helle dritte Mode; Motor läuft langsam */
export const vibraphon: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), sr = m.sr, n = Math.ceil(Math.min(3.4, Math.max(d + 0.35, 0.5)) * sr), x = new Float32Array(n), p = z() * TAU;
  const teil: [number, number, number][] = [[1, 1.15, 1], [3.984, 4.5, 0.26 * v], [9.9, 16, 0.14 * v]];
  for (const [r, ab, a] of teil) { if (f * r > sr * 0.45) continue; const w = TAU * f * r / sr; for (let i = 0; i < n; i++) x[i] += a * Math.sin(w * i) * Math.exp(-i / sr * ab); }
  const k = schlag(sr, 0.05, [[f * 2.3, 0.03, 0.3], [1900, 0.02, 0.2]], 0.45, z);
  for (let i = 0; i < n; i++) { const q = i / sr, los = q > d ? Math.exp(-(q - d) * 7) : 1; x[i] = (x[i] * (1 - 0.22 * (0.5 + 0.5 * Math.sin(TAU * 4.3 * q + p))) * Math.min(1, i / 40) + (i < k.length ? k[i] * 0.25 : 0)) * los; }
  misch(m, t, ausklang(x, sr, 0.03), v * 0.24, s);
};
/** Klavier: gestreckte Teiltöne, zwei Saiten, Hammer. Ein altes, weiches Instrument. */
export const klavier: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), sr = m.sr, lang = Math.min(3.9, d + 0.5), n = Math.ceil(lang * sr), x = new Float32Array(n), B = 0.00025 * 2 ** ((midi - 60) / 14);
  const hmax = Math.min(16, Math.floor(sr * 0.42 / f));
  for (let h = 1; h <= hmax; h++) {
    const fh = f * h * Math.sqrt(1 + B * h * h), a = Math.abs(Math.sin(Math.PI * h * 0.123)) / h ** (1.75 - 0.6 * v) * 2.2, ab = (0.55 + 0.32 * h) * (f / 262) ** 0.5;
    for (const c of [-0.7, 0.8]) {
      const w = TAU * fh * 2 ** (c / 1200) / sr, rr = Math.exp(-ab / sr), co = 2 * rr * Math.cos(w); let y1 = 0, y2 = -a * 0.5 * Math.sin(w) / rr;
      for (let i = 0; i < n; i++) { const y = co * y1 - rr * rr * y2; y2 = y1; y1 = y; x[i] += y; }
    }
  }
  const k = schlag(sr, 0.09, [[140, 0.07, 0.5], [410, 0.04, 0.3], [980, 0.025, 0.2]], 0.3, z);
  for (let i = 0; i < n; i++) { const q = i / sr; x[i] = (x[i] * (0.45 + 0.55 * Math.exp(-q * 5)) * Math.min(1, i / 50) + (i < k.length ? k[i] * 0.16 : 0)) * (q > d ? Math.exp(-(q - d) * 9) : 1); }
  misch(m, t, ausklang(x, sr, 0.04), v * 0.36, s);
};
/** Gezupfte Saite (Karplus-Strong) mit gestimmter Verzögerung und Korpus */
function saite(sr: number, f: number, lang: number, ab: number, hell: number, zupf: number, z: Zufall) {
  const n = Math.ceil(lang * sr), x = new Float32Array(n), S = 0.5 * (1 - hell) * 0.9 + 0.03;
  const per = sr / f - S, N = Math.floor(per - 0.5), fr = per - N, c = (1 - fr) / (1 + fr), l = new Float32Array(N), rho = 10 ** (-3 / (f * ab));
  let tp = 0; for (let i = 0; i < N; i++) { tp += ((z() * 2 - 1) - tp) * (0.2 + hell * 0.45); l[i] = tp; }
  const p = Math.max(1, Math.round(N * zupf)), l0 = l.slice(); let mw = 0; for (let i = 0; i < N; i++) { l[i] = l0[i] - l0[(i + N - p) % N]; mw += l[i]; } for (let i = 0; i < N; i++) l[i] -= mw / N;
  let j = 0, v1 = 0, a1 = 0, b1 = 0;
  for (let i = 0; i < n; i++) { const y = l[j]; x[i] = y; const g = rho * ((1 - S) * y + S * v1); v1 = y; const a = c * g + a1 - c * b1; a1 = g; b1 = a; l[j] = a; if (++j >= N) j = 0; }
  return x;
}
export const gitarre: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), sr = m.sr, lang = Math.min(3.8, d + 0.7), x = saite(sr, f, lang, 3.2 * (200 / f) ** 0.4, Math.min(0.92, 0.3 + 0.35 * v + (midi - 40) * 0.009), zw(z, 0.17, 0.23), z);
  const k1 = new Filter('glocke', 108, 1.6, sr, 5), k2 = new Filter('glocke', 215, 1.8, sr, 4), k3 = new Filter('tief', 4200, 0.6, sr);
  for (let i = 0; i < x.length; i++) { const q = i / sr; x[i] = k3.t(k2.t(k1.t(x[i]))) * (q > d ? Math.exp(-(q - d) * 6) : 1) * Math.min(1, i / 24); }
  misch(m, t, ausklang(x, sr, 0.04), v * 0.62 * 2 ** ((midi - 52) / 30), s);
};
/** gezupfter Kontrabass */
export const zupfbass: Instrument = (m, t, midi, d, v, s, z) => {
  const f = hz(midi), sr = m.sr, x = saite(sr, f, Math.min(1.8, d + 0.25), 1.3, 0.2, 0.3, z), tp = new Filter('tief', 900, 0.7, sr), g = new Filter('glocke', 120, 1, sr, 4);
  for (let i = 0; i < x.length; i++) { const q = i / sr; x[i] = tp.t(g.t(x[i])) * (q > d ? Math.exp(-(q - d) * 14) : 1) + Math.sin(TAU * f * q) * 0.28 * Math.exp(-q * 2.6) * (q > d ? Math.exp(-(q - d) * 14) : 1) * Math.min(1, q / 0.008); }
  misch(m, t, ausklang(x, sr, 0.03), v * 0.62, s);
};
/** Rhythmusgerät: midi 0 Bumm, 1 Tschak, 2 Zisch, 3 Holz, 4 Rassel */
export const rhythmusgeraet: Instrument = (m, t, art, _d, v, s, z) => {
  const sr = m.sr; let x: Float32Array;
  if (art === 0) { x = new Float32Array(Math.ceil(0.22 * sr)); let p = 0; for (let i = 0; i < x.length; i++) { const q = i / sr; p += (58 + 70 * Math.exp(-q * 60)) / sr; x[i] = Math.sin(TAU * p) * Math.exp(-q * 17) * 1.1; } }
  else if (art === 1) { x = rausch(sr, 0.14, 2100, 0.7, z, stoss(0.01, 7)); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.55 + Math.sin(TAU * 196 * i / sr) * Math.exp(-i / sr * 38) * 0.4; }
  else if (art === 2) { x = rausch(sr, 0.07, 7500, 1.1, z, stoss(0.01, 8)); }
  else if (art === 3) x = schlag(sr, 0.09, [[1180, 0.06, 1], [2350, 0.03, 0.4]], 0.7, z, 0.1);
  else x = rausch(sr, 0.09, 5600, 1.4, z, (q) => Math.sin(Math.PI * q ** 0.6) ** 2);
  misch(m, t, ausklang(x, sr, 0.01), v * 0.3, s);
};
/** Jazzbesen für die Karte */
export const besen: Instrument = (m, t, lang, _d, v, s, z) => { misch(m, t, rausch(m.sr, lang ? 0.28 : 0.09, 4300, 0.7, z, lang ? (q) => Math.sin(Math.PI * q) ** 1.5 * 0.6 : stoss(0.03, 6)), v * 0.12, s); };
