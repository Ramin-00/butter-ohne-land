import type { Klang } from './ton';
import { Filter, TAU, ausklang, aufPegel, bogen, dazu, gleichanteilWeg, hz, lies, rausch, saettige, schlag, stoffe, stoss, tafel, wandern, zufall, zw, type Mode, type Zufall } from './dsp';

/** Klänge, die nur Umgebungen benutzen */
export type Beiklang = 'moewe' | 'woge' | 'knarren' | 'glas' | 'fall' | 'schwapp' | 'boe';
export type Alles = Klang | Beiklang;
const SR = 44100;
const neu = (s: number) => new Float32Array(Math.ceil(s * SR));
const R = (sek: number, f: number | ((v: number) => number), q: number, z: Zufall, h: (v: number) => number, art?: 'band' | 'tief' | 'hoch') => rausch(SR, sek, f, q, z, h, art);
const S = (sek: number, m: Mode[], hart: number, z: Zufall, rauh?: number) => schlag(SR, sek, m, hart, z, rauh);
/** Körner: viele winzige Anrisse. dichte(v) in Körnern je Sekunde */
function koerner(sek: number, dichte: (v: number) => number, f: [number, number], q: number, z: Zufall, h: (v: number) => number) {
  const n = Math.ceil(sek * SR), imp = new Float32Array(n), aus = new Float32Array(n);
  for (let i = 0; i < n; i++) if (z() < dichte(i / n) / SR) { const a = (z() ** 2.5) * h(i / n) * (z() < 0.5 ? -1 : 1), l = 6 + (z() * 40 | 0); for (let j = 0; j < l && i + j < n; j++) imp[i + j] += a * (z() * 2 - 1) * (1 - j / l); }
  for (let b = 0; b < 3; b++) { const fl = new Filter('band', f[0] * (f[1] / f[0]) ** (b / 2), q, SR); for (let i = 0; i < n; i++) aus[i] += fl.t(imp[i]) * 2; }
  return aus;
}
const t = (s: number) => s * SR;
/** dumpfer Körper unter einem Aufschlag */
const bums = (f: number, sek: number, laut: number, fall = 0.4) => { const x = neu(sek); let p = 0; for (let i = 0; i < x.length; i++) { const q = i / x.length; p += f * (1 + fall * Math.exp(-q * 14)) / SR; x[i] = Math.sin(TAU * p) * Math.exp(-q * 6) * Math.min(1, i / 60) * laut * (1 - q); } return x; };

/** [Zielspitze, Bauplan] */
const PLAN: Record<Alles, [number, (z: Zufall) => Float32Array]> = {
  klick: [0.28, (z) => { const x = neu(0.12), f = zw(z, 1150, 1350); dazu(x, S(0.06, stoffe.resopal(f, z), 0.8, z), 0, 0.6); dazu(x, S(0.08, stoffe.resopal(f * 0.78, z), 0.7, z), t(zw(z, 0.022, 0.032)), 1); return x; }],
  papier: [0.42, (z) => { const l = zw(z, 0.34, 0.46), x = neu(l + 0.05), w = wandern(z, 7); dazu(x, R(l, (v) => 2600 + 2200 * w(v * 0.9), 0.7, z, (v) => bogen(v ** 0.7) * (0.35 + 0.65 * w(v))), 0, 0.5); dazu(x, koerner(l, () => 260, [1400, 6500], 1.2, z, (v) => bogen(v ** 0.6)), 0, 1.6); dazu(x, S(0.05, [[320, 0.04, 1], [540, 0.03, 0.5]], 0.2, z), t(l * 0.86), 0.25); return x; }],
  reissen: [0.45, (z) => { const l = zw(z, 0.55, 0.7), x = neu(l + 0.08), w = wandern(z, 9), e = (v: number) => Math.min(1, v * 9) * (0.45 + 0.55 * w(v)) * (v > 0.93 ? (1 - v) / 0.07 : 1); dazu(x, koerner(l, (v) => 500 + 1500 * v, [1500, 7000], 0.9, z, e), 0, 1.5); dazu(x, R(l, (v) => 2000 + 2600 * v, 0.6, z, (v) => e(v) * 0.6), 0, 0.5); dazu(x, koerner(l, () => 160, [420, 900], 1.5, z, e), 0, 1.2); dazu(x, S(0.06, [[700, 0.03, 1], [1900, 0.02, 0.8]], 0.7, z), t(l * 0.95), 0.6); return x; }],
  stempel: [0.75, (z) => { const x = neu(0.5); dazu(x, S(0.1, stoffe.blech(900, z, 0.25), 0.7, z), 0, 0.18); const h = t(0.055); dazu(x, bums(92, 0.22, 1.1), h); dazu(x, S(0.25, stoffe.holz(zw(z, 205, 235), z, 1.2), 0.45, z), h, 1.1); dazu(x, R(0.05, 1900, 0.5, z, stoss(0.04, 8)), h, 0.8); dazu(x, koerner(0.09, () => 700, [1200, 4200], 1, z, bogen), t(0.27), 0.45); dazu(x, S(0.1, stoffe.blech(1100, z, 0.2), 0.6, z), t(0.34), 0.08); return x; }],
  kasse: [0.7, (z) => { const x = neu(2.3);
    // Taste, Kurbelwerk, Glocke, Lade
    dazu(x, S(0.12, stoffe.resopal(900, z), 0.7, z), 0, 0.7); dazu(x, bums(120, 0.1, 0.4), 0);
    for (let i = 0; i < 9; i++) { const o = 0.09 + i * 0.034 + zw(z, -0.004, 0.004); dazu(x, S(0.09, stoffe.blech(zw(z, 1300, 1600), z, 0.12), 0.85, z), t(o), zw(z, 0.22, 0.38)); }
    dazu(x, R(0.34, 420, 1.2, z, (v) => bogen(v) * (0.6 + 0.4 * Math.sin(v * 58))), t(0.08), 0.3);
    dazu(x, S(1.7, stoffe.glocke(zw(z, 2080, 2130), z, 0.8), 0.9, z, 0.1), t(0.44), 0.5);
    dazu(x, S(0.2, stoffe.blech(310, z, 0.5), 0.5, z), t(0.47), 0.5); dazu(x, R(0.2, (v) => 700 + 500 * v, 0.9, z, bogen), t(0.48), 0.4);
    dazu(x, bums(98, 0.2, 0.9), t(0.67)); dazu(x, S(0.25, stoffe.holz(260, z), 0.5, z), t(0.67), 0.8);
    for (let i = 0; i < 9; i++) dazu(x, S(0.25, [[zw(z, 3800, 7600), zw(z, 0.06, 0.2), 1], [zw(z, 7000, 11000), 0.08, 0.6]], 0.95, z, 0.1), t(0.675 + z() ** 2 * 0.22), zw(z, 0.05, 0.16)); return x; }],
  rolladenAuf: [0.7, (z) => rollladen(z, true)],
  rolladenZu: [0.8, (z) => rollladen(z, false)],
  horn: [0.6, (z) => { const l = zw(z, 2.3, 2.6), x = neu(l + 0.7); // Zweiklang, Quinte mit Reibung, wie aus einem Blechtrichter
    for (const [f, a, c] of [[116.5, 1, 0], [174.2, 0.7, 0.02], [117.3, 0.5, 0.01]]) { const w = tafel('horn', (h) => (h < 3 ? 0.7 : 1) / (1 + ((h - 4) / 5) ** 2) / h ** 0.35, f, SR); let p = z(); for (let i = 0; i < x.length; i++) { const s = i / SR - c, e = s < 0 ? 0 : Math.min(1, s / 0.13) * (s > l ? Math.exp(-(s - l) * 14) : 1); p += f * (1 - 0.05 * Math.exp(-Math.max(0, s) * 16) - (s > l ? (s - l) * 0.12 : 0)) / SR; x[i] += lies(w, p) * a * e; } }
    const hauch = R(l, 900, 0.5, z, (v) => Math.min(1, v * 20) * (1 - v) ** 0.2); dazu(x, hauch, 0, 0.12); saettige(x, 1.2); return new Filter('tief', 2300, 0.7, SR).ueber(x); }],
  mikro: [0.4, (z) => { const x = neu(0.32); dazu(x, S(0.12, stoffe.resopal(700, z), 0.7, z), 0, 1); dazu(x, bums(75, 0.12, 0.6), 0); dazu(x, S(0.08, stoffe.blech(1900, z, 0.08), 0.8, z), t(0.028), 0.4); dazu(x, koerner(0.16, (v) => 500 * (1 - v), [900, 3200], 1, z, (v) => 1 - v), t(0.06), 0.9); return x; }],
  greifen: [0.4, (z) => { const x = neu(0.2); dazu(x, koerner(0.14, () => 650, [900, 4200], 0.9, z, bogen), 0, 1); dazu(x, S(0.09, [[zw(z, 230, 280), 0.07, 1], [610, 0.04, 0.5]], 0.15, z), t(0.03), 0.8); return x; }],
  ablegen: [0.42, (z) => { const x = neu(0.24); dazu(x, bums(zw(z, 125, 145), 0.14, 0.9), 0); dazu(x, S(0.12, stoffe.resopal(zw(z, 480, 560), z), 0.35, z), 0, 0.8); dazu(x, koerner(0.08, (v) => 900 * (1 - v), [1100, 3800], 0.9, z, (v) => 1 - v), t(0.008), 1.1); return x; }],
  einrasten: [0.62, (z) => { const x = neu(0.32), h = t(0.026); dazu(x, S(0.05, stoffe.resopal(1500, z), 0.8, z), 0, 0.4); dazu(x, bums(112, 0.19, 1), h); dazu(x, S(0.2, stoffe.holz(zw(z, 330, 350), z, 1.1), 0.5, z), h, 1); dazu(x, S(0.06, [[2300, 0.025, 1], [3700, 0.018, 0.6], [1250, 0.035, 0.8]], 0.85, z), h, 0.95); return x; }],
  passtNicht: [0.4, (z) => { const x = neu(0.62); [[0, 1], [0.105, 0.65], [0.185, 0.4], [0.245, 0.22]].forEach(([o, a], i) => { dazu(x, S(0.12, stoffe.holz(i % 2 ? 262 : 232, z, 0.7), 0.35, z), t(o * zw(z, 0.95, 1.06)), a); }); dazu(x, R(0.24, (v) => 900 - 350 * v, 1.4, z, (v) => bogen(v) * (0.7 + 0.3 * Math.sin(v * 90))), t(0.3), 0.28); dazu(x, S(0.1, stoffe.resopal(420, z), 0.25, z), t(0.52), 0.4); return x; }],
  muenze: [0.36, (z) => { const x = neu(0.75), f = zw(z, 4100, 4700), m = (): Mode[] => [[f, 0.32, 1], [f * 1.58, 0.22, 0.7], [f * 2.31, 0.14, 0.5], [780, 0.06, 0.35]]; let o = 0, d = zw(z, 0.12, 0.15), a = 1; for (let i = 0; i < 9 && o < 0.5; i++) { dazu(x, S(0.4, m(), 0.92, z, 0.15), t(o), a); o += d; d *= 0.72; a *= 0.7; } return x; }],
  ladenglocke: [0.27, (z) => { const x = neu(2.1), f = zw(z, 1840, 1880); [0, 0.13, 0.235, 0.36, 0.52, 0.71].forEach((o, i) => { dazu(x, S(1.2, stoffe.glocke(f * (i % 2 ? 1.004 : 1), z, 0.62), 0.85, z, 0.1), t(o * zw(z, 0.93, 1.07)), 0.9 * 0.66 ** i); }); dazu(x, S(0.2, stoffe.blech(520, z, 0.3), 0.6, z), 0, 0.12); return x; }],
  draht: [0.4, (z) => { const l = zw(z, 0.55, 0.65), x = neu(l + 0.3), w = wandern(z, 8); // Draht spannt, geht satt durch, setzt aufs Holz
    dazu(x, S(0.3, [[412, 0.22, 1], [826, 0.14, 0.6], [1243, 0.09, 0.4]], 0.5, z, 0.2), 0, 0.22); dazu(x, R(l, (v) => 380 + 220 * w(v), 0.9, z, (v) => bogen(v ** 0.8) * (0.5 + 0.5 * w(v)), 'tief'), 0, 1.5); dazu(x, koerner(l, () => 90, [500, 1500], 2, z, bogen), 0, 0.9); dazu(x, S(0.2, stoffe.holz(210, z), 0.35, z), t(l * 0.97), 0.8); dazu(x, bums(100, 0.12, 0.4), t(l * 0.97)); return x; }],
  waage: [0.38, (z) => { const x = neu(1.2); dazu(x, S(0.9, [[zw(z, 1010, 1050), 0.7, 1], [1720, 0.45, 0.7], [2790, 0.3, 0.6], [4300, 0.18, 0.4]], 0.7, z, 0.2), 0, 0.8); dazu(x, bums(150, 0.1, 0.4), 0); [0.27, 0.52, 0.76].forEach((o, i) => dazu(x, S(0.3, [[640, 0.09, 1], [1340, 0.14, 0.8], [2310, 0.07, 0.4]], 0.55, z), t(o * zw(z, 0.96, 1.05)), 0.26 * 0.55 ** i)); return x; }],
  schritt: [0.3, (z) => { const x = neu(0.3), o = t(zw(z, 0.07, 0.095)); dazu(x, bums(zw(z, 88, 104), 0.12, 0.8), 0); dazu(x, S(0.12, stoffe.holz(zw(z, 170, 200), z, 0.7), 0.35, z), 0, 1.3); dazu(x, R(0.07, 1300, 0.6, z, stoss(0.2, 5)), o, 0.3); dazu(x, S(0.08, stoffe.holz(250, z, 0.5), 0.2, z), o, 0.35); return x; }],
  linie: [0.5, (z) => { const x = neu(2.6); // eine Boje aus Blech, unter ihr hebt sich das Wasser; Töne aus dem Thema (g, dann as)
    for (const [m, o, a] of [[67, 0.12, 1], [80, 0.42, 0.55]] as const) { const f = hz(m); dazu(x, S(2.1, [[f, 1.9, 1], [f * 2, 1.1, 0.3], [f * 3.99, 0.6, 0.25], [f * 6.6, 0.25, 0.12]], 0.4, z, 0.15), t(o), a); }
    dazu(x, R(1.7, (v) => 180 + 420 * bogen(v), 0.7, z, bogen, 'tief'), 0, 0.5); dazu(x, bums(65, 0.5, 0.5, 0.1), t(0.1)); return x; }],
  stift: [0.24, (z) => { const l = zw(z, 0.16, 0.24), x = neu(l + 0.02), w = wandern(z, 6); dazu(x, koerner(l, () => 2200, [1900, 5200], 1.1, z, (v) => bogen(v ** 0.7) * (0.5 + 0.5 * w(v))), 0, 1); dazu(x, S(0.05, [[620, 0.03, 1]], 0.3, z), 0, 0.25); return x; }],
  feuerzeug: [0.45, (z) => { const x = neu(0.95); [0, 0.24].forEach((o, i) => { dazu(x, koerner(0.075, () => 2600, [2600, 7600], 1.3, z, (v) => 1 - v * 0.5), t(o), i ? 1.2 : 0.8); dazu(x, S(0.05, stoffe.blech(2100, z, 0.06), 0.9, z), t(o + 0.07), 0.3); }); dazu(x, R(0.5, (v) => 260 + 500 * Math.exp(-v * 9), 0.6, z, (v) => Math.min(1, v * 14) * Math.exp(-v * 4.5) * (1 - v), 'tief'), t(0.32), 1.1); return x; }],
  streichen: [0.3, (z) => { // das letzte Geräusch des Spiels: weich, nah, Krume unter der Klinge
    const l = zw(z, 0.85, 1.05), x = neu(l + 0.35), w = wandern(z, 9), e = (v: number) => bogen(v ** 0.75) * (0.55 + 0.45 * w(v));
    dazu(x, R(l, (v) => 750 + 500 * w(v), 0.6, z, e, 'tief'), 0, 0.9); dazu(x, koerner(l, () => 420, [1100, 3600], 1, z, e), 0, 1); dazu(x, koerner(l, () => 60, [300, 700], 1.6, z, e), 0, 1.1); dazu(x, S(0.25, [[2650, 0.16, 1], [4400, 0.09, 0.5]], 0.5, z, 0.2), t(l * 0.97), 0.05); return new Filter('tief', 5200, 0.6, SR).ueber(x); }],
  wuerfelbecher: [0.55, (z) => { const x = neu(1.75); let o = 0; for (let i = 0; i < 9; i++) { for (let j = 0; j < 3; j++) dazu(x, S(0.06, [[zw(z, 1500, 2700), 0.025, 1], [zw(z, 3300, 5200), 0.014, 0.6], [410, 0.04, 0.8]], 0.7, z), t(o + z() * 0.022), zw(z, 0.6, 1.1)); o += zw(z, 0.085, 0.105); } const k = o + 0.12; dazu(x, bums(105, 0.18, 1), t(k)); dazu(x, S(0.2, stoffe.holz(240, z), 0.4, z), t(k), 0.9); let d = 0.05; for (let i = 0, p = k + 0.16; i < 7; i++, p += d, d *= 1.02) dazu(x, S(0.06, [[zw(z, 1700, 2500), 0.022, 1], [330, 0.04, 0.8]], 0.65, z), t(p + z() * 0.03), 0.9 * 0.8 ** i); return x; }],
  /* ---- nur Umgebung ---- */
  moewe: [0.3, (z) => { const x = neu(2.4); let o = 0; const n = 2 + (z() * 4 | 0), f0 = zw(z, 880, 1080); // fallende, gepresste Rufe
    for (let i = 0; i < n; i++) { const l = i === 0 && n > 3 ? 0.52 : zw(z, 0.2, 0.31), y = neu(l), w = tafel('moewe', (h) => [0, 0.5, 1, 0.8, 0.42, 0.3, 0.14, 0.08][h] ?? 0, 1500, SR); let p = 0; for (let j = 0; j < y.length; j++) { const v = j / y.length, f = f0 * (0.78 + 0.5 * Math.sin(Math.PI * Math.min(1, v * 1.25) ** 0.6)) * (1 + 0.012 * Math.sin(v * l * TAU * 31)); p += f / SR; y[j] = lies(w, p) * bogen(v ** 0.7) ** 0.8 * (0.85 + 0.15 * (z() * 2 - 1)); } dazu(x, y, t(o), (i === 0 ? 0.8 : 1) * 0.86 ** i); o += l + zw(z, 0.05, 0.12); if (o > 1.9) break; } return new Filter('tief', 4200, 0.6, SR).ueber(x); }],
  woge: [0.6, (z) => { const x = neu(3.4); dazu(x, R(3.2, (v) => 160 + 1500 * bogen(Math.min(1, v * 1.6)) ** 2, 0.6, z, (v) => Math.min(1, v * 4) ** 2 * (1 - v) ** 1.4, 'tief'), 0, 1.3); dazu(x, bums(48, 0.8, 1.1, 0.5), t(0.62)); dazu(x, S(1, stoffe.blech(96, z, 1.1), 0.2, z), t(0.62), 0.5); dazu(x, R(1.6, 3300, 0.6, z, (v) => Math.min(1, v * 6) * (1 - v) ** 2.2), t(0.8), 0.28); return x; }],
  knarren: [0.3, (z) => { const l = zw(z, 0.7, 1.3), x = neu(l + 0.2), w = wandern(z, 5), f = zw(z, 210, 330); let p = 0; const m = neu(l); for (let i = 0; i < m.length; i++) { const v = i / m.length; p += (26 + 50 * w(v)) / SR; if (p >= 1) { p -= 1; const a = bogen(v) * zw(z, 0.6, 1); for (let j = 0; j < 30 && i + j < m.length; j++) m[i + j] += a * (1 - j / 30); } } for (const [r, q, a] of [[1, 9, 1], [2.2, 11, 0.7], [3.7, 9, 0.4], [6.1, 7, 0.25]]) { const fl = new Filter('band', f * r, q, SR); for (let i = 0; i < m.length; i++) x[i] += fl.t(m[i]) * a; } return x; }],
  glas: [0.22, (z) => { const x = neu(0.8), f = zw(z, 2300, 3300); for (const [o, a] of [[0, 1], [zw(z, 0.03, 0.07), 0.4]]) dazu(x, S(0.7, [[f, 0.4, 1], [f * 1.51, 0.25, 0.6], [f * 2.4, 0.15, 0.4]], 0.85, z, 0.15), t(o), a); return x; }],
  fall: [0.2, (z) => { const x = neu(0.9); let o = 0; for (let i = 0; i < 2 + (z() * 3 | 0); i++) { dazu(x, S(0.4, [[zw(z, 1450, 1520), 0.22, 1], [2720, 0.16, 0.7], [4300, 0.1, 0.4]], 0.75, z, 0.2), t(o), zw(z, 0.4, 1)); o += zw(z, 0.12, 0.24); } return x; }],
  schwapp: [0.3, (z) => { const l = zw(z, 0.8, 1.3), x = neu(l); dazu(x, R(l, (v) => 350 + 700 * bogen(v), 0.8, z, (v) => bogen(v ** 0.6) ** 1.5, 'tief'), 0, 1); for (let i = 0; i < 6; i++) { const y = neu(0.09), f = zw(z, 320, 720); let p = 0; for (let j = 0; j < y.length; j++) { const v = j / y.length; p += f * (1 + 0.7 * v) / SR; y[j] = Math.sin(TAU * p) * bogen(v) * (1 - v); } dazu(x, y, t(zw(z, 0.1, l - 0.15)), zw(z, 0.08, 0.2)); } return x; }],
  boe: [0.4, (z) => { const l = zw(z, 3.5, 5), x = neu(l), w = wandern(z, 7); dazu(x, R(l, (v) => 330 + 420 * w(v), 5, z, bogen), 0, 0.6); dazu(x, R(l, (v) => 690 + 700 * w(v), 8, z, (v) => bogen(v) ** 1.5), 0, 0.35); dazu(x, R(l, 900, 0.5, z, bogen, 'tief'), 0, 0.5); return x; }],
};
/** Lamellen laufen über die Führung: Tempo und Tonlage ziehen an, am Ende schlägt das Blech an */
function rollladen(z: Zufall, auf: boolean) {
  const l = auf ? 1.55 : 0.95, x = neu(l + 0.9); let o = 0, i = 0;
  while (o < l) { const v = o / l, tempo = auf ? 15 + 24 * Math.min(1, v * 2.2) - 9 * Math.max(0, v - 0.75) * 4 : 17 + 36 * v; const f = (auf ? 520 + 260 * v : 760 - 260 * v) * zw(z, 0.93, 1.07);
    dazu(x, S(0.22, stoffe.blech(f, z, 0.24), zw(z, 0.6, 0.85), z), t(o), (i % 2 ? 0.34 : 0.5) * zw(z, 0.7, 1.1) * (auf ? 0.75 + 0.25 * v : 0.65 + 0.5 * v)); o += 1 / tempo * zw(z, 0.88, 1.12); i++; }
  dazu(x, R(l, (v) => (auf ? 210 + 160 * v : 340 - 120 * v), 1, z, (v) => Math.min(1, v * 8) * (0.7 + 0.3 * Math.sin(v * 95)) * (v > 0.95 ? (1 - v) * 20 : 1)), 0, 0.5);
  const e = t(l); dazu(x, bums(auf ? 105 : 72, 0.3, auf ? 0.7 : 1.5), e); dazu(x, S(0.8, stoffe.blech(auf ? 260 : 170, z, auf ? 0.8 : 1.3), 0.55, z), e, auf ? 0.7 : 1.3); dazu(x, S(0.3, stoffe.holz(190, z), 0.4, z), e, auf ? 0.4 : 0.9);
  if (auf) for (let j = 0; j < 4; j++) dazu(x, S(0.2, stoffe.blech(600, z, 0.2), 0.6, z), e + t(0.09 + j * 0.075), 0.2 * 0.6 ** j); // Nachfedern
  return x;
}
export const KLANGNAMEN = Object.keys(PLAN) as Alles[];
export const ABWANDLUNGEN = 4;
export function rendereKlang(name: Alles, art: number): { kanaele: Float32Array[]; sr: number } {
  const [pegel, bau] = PLAN[name], x = gleichanteilWeg(bau(zufall(art * 131 + KLANGNAMEN.indexOf(name) * 17 + 5)), SR, 25);
  // Stille am Ende abschneiden
  aufPegel(pegel, x); let n = x.length; while (n > 500 && Math.abs(x[n - 1]) < pegel * 0.0015) n--;
  const y = x.slice(0, n); ausklang(y, SR, Math.min(0.02, n / SR / 4)); return { kanaele: [y], sr: SR };
}

/* ---------- Murmelstimmen: ein Holzbläser je Figur ---------- */
/** [Grundton in Hz, Formant 1, Formant 2, Rauheit, Dauer, Blatt: 0 weich … 1 näselnd] */
const STIMMEN: Record<string, [number, number, number, number, number, number]> = {
  vater: [104, 430, 1050, 0.25, 0.17, 0.3], thode: [78, 380, 880, 0.4, 0.19, 0.45], erwin: [128, 480, 1250, 0.2, 0.15, 0.2], rohwer: [158, 440, 1500, 0.1, 0.11, 0.65],
  kaethe: [246, 560, 1500, 0.12, 0.13, 0.35], gerda: [292, 620, 1850, 0.08, 0.1, 0.7], wiebke: [224, 520, 1650, 0.05, 0.11, 0.15],
};
export function rendereSilbe(stimme: string, art: number, alter = 0): { kanaele: Float32Array[]; sr: number } {
  let h = 7; for (const c of stimme) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const s = STIMMEN[stimme] ?? (() => { const q = zufall(h), frau = q() < 0.55; return [frau ? zw(q, 195, 290) : zw(q, 92, 165), zw(q, 420, 640), zw(q, 1000, 1900), zw(q, 0.05, 0.35), zw(q, 0.1, 0.16), q()]; })();
  const z = zufall(h + art * 97 + 3), [g, f1, f2, rauh, d, blatt] = s, tonleiter = [0, 2, 3, 5, 7, -2, -4][art % 7];
  // Altern (0 = 1976 … 1 = 1999): tiefer, langsamer, brüchiger
  const f = g * 2 ** ((tonleiter + zw(z, -0.3, 0.3)) / 12) * (1 - 0.13 * alter), l = d * zw(z, 0.85, 1.2) * (1 + 0.3 * alter), n = Math.ceil((l + 0.05) * SR), x = new Float32Array(n);
  const w = tafel(`mund${blatt.toFixed(2)}`, (k) => (k % 2 ? 1 : 0.25 + 0.7 * blatt) / k ** (1.25 - 0.45 * blatt), f, SR), zu = z(), A = new Filter('band', f1, 3.2, SR), B = new Filter('band', f2, 5, SR), beb = zw(z, 4.8, 6.2); let p = z(), j = 0;
  for (let i = 0; i < n; i++) { const v = Math.min(1, i / (l * SR)), q = i / SR; if (!(i & 31)) { A.stelle(f1 * (0.75 + 0.5 * Math.sin(Math.PI * v ** 0.8)), 3.2); B.stelle(f2 * (zu < 0.5 ? 0.82 + 0.35 * v : 1.15 - 0.3 * v), 5); j += ((z() * 2 - 1) - j) * 0.2; }
    p += f * (1 + 0.035 * Math.sin(Math.PI * v) - 0.05 * v + j * (0.006 + 0.02 * rauh * (1 + alter)) + 0.012 * alter * Math.sin(TAU * beb * q)) / SR;
    const e = Math.min(1, q / 0.018) * (v < 1 ? 1 - 0.35 * v : 0.65 * Math.max(0, 1 - (q - l) / 0.05)) , y = lies(w, p) + (z() * 2 - 1) * (0.05 + 0.18 * rauh * (1 + alter)); x[i] = (y * 0.22 + A.t(y) * 0.8 + B.t(y) * 0.45) * e; }
  gleichanteilWeg(x, SR, 30); let q = 0; for (const a of x) q += a * a; const k = 0.075 / Math.sqrt(q / n); for (let i = 0; i < n; i++) x[i] *= k; ausklang(x, SR, 0.01); return { kanaele: [x], sr: SR };
}
