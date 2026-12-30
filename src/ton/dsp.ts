/** Klangbaukasten: reine Rechenfunktionen auf Float32Array. Läuft im Worker, im Hauptfaden und in Node. */
export type Zufall = () => number;
/** kleiner, wiederholbarer Zufallsgenerator (mulberry32) */
export function zufall(saat: number): Zufall {
  let a = (saat * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const zw = (z: Zufall, a: number, b: number) => a + (b - a) * z();
export const TAU = Math.PI * 2;
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export interface Mix { l: Float32Array; r: Float32Array; sr: number }
export const mix = (sek: number, sr: number): Mix => { const n = Math.ceil(sek * sr); return { l: new Float32Array(n), r: new Float32Array(n), sr }; };
/** Mono-Klang gleichleistend verteilt in eine Stereomischung legen */
export function misch(m: Mix, t: number, x: Float32Array, laut = 1, seite = 0) {
  const o = Math.round(t * m.sr), w = (seite + 1) * Math.PI / 4, gl = Math.cos(w) * laut, gr = Math.sin(w) * laut;
  const a = Math.max(0, -o), e = Math.min(x.length, m.l.length - o);
  for (let i = a; i < e; i++) { m.l[o + i] += x[i] * gl; m.r[o + i] += x[i] * gr; }
}
export function dazu(ziel: Float32Array, x: Float32Array, ab: number, laut = 1) {
  const o = Math.round(ab), e = Math.min(x.length, ziel.length - o);
  for (let i = Math.max(0, -o); i < e; i++) ziel[o + i] += x[i] * laut;
}

/** Biquad (RBJ) mit nachstellbaren Werten */
export class Filter {
  private b0 = 1; private b1 = 0; private b2 = 0; private a1 = 0; private a2 = 0; private z1 = 0; private z2 = 0;
  constructor(readonly art: 'tief' | 'hoch' | 'band' | 'glocke', f: number, q: number, readonly sr: number, readonly db = 0) { this.stelle(f, q); }
  stelle(f: number, q: number) {
    const w = TAU * Math.min(f, this.sr * 0.47) / this.sr, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0, b1, b2, a0 = 1 + al, a2 = 1 - al; const a1 = -2 * c;
    if (this.art === 'tief') { b1 = 1 - c; b0 = b2 = b1 / 2; }
    else if (this.art === 'hoch') { b1 = -(1 + c); b0 = b2 = -b1 / 2; }
    else if (this.art === 'band') { b0 = al; b1 = 0; b2 = -al; }
    else { const A = 10 ** (this.db / 40); b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  t(x: number) { const y = this.b0 * x + this.z1; this.z1 = this.b1 * x - this.a1 * y + this.z2; this.z2 = this.b2 * x - this.a2 * y; return y; }
  ueber(x: Float32Array) { for (let i = 0; i < x.length; i++) x[i] = this.t(x[i]); return x; }
}

/** Rauschstoß durch ein Band; huelle(0..1) formt den Verlauf */
export function rausch(sr: number, sek: number, f: number | ((v: number) => number), q: number, z: Zufall, huelle: (v: number) => number, art: 'band' | 'tief' | 'hoch' = 'band') {
  const n = Math.ceil(sek * sr), x = new Float32Array(n), wandert = typeof f === 'function', fl = new Filter(art, wandert ? f(0) : f, q, sr);
  // Band wird auf gleiche Lautheit gebracht, egal wie schmal
  const aus = art === 'band' ? Math.sqrt(sr / 2 / Math.max(200, (wandert ? f(0.5) : f) / q)) * 0.7 : 1;
  for (let i = 0; i < n; i++) { const v = i / n; if (wandert && !(i & 31)) fl.stelle(f(v), q); x[i] = fl.t(z() * 2 - 1) * huelle(v) * aus; }
  return x;
}
/** Hüllen */
export const stoss = (an: number, ab: number) => (v: number) => (v < an ? v / an : Math.exp(-(v - an) * ab) * (1 - v) ** 0.5);
export const bogen = (v: number) => Math.sin(Math.PI * v);

/** [Frequenz, Nachklang in s bis -60 dB, Stärke] */
export type Mode = [number, number, number];
/** Ein Körper aus Eigenschwingungen wird von einem kurzen Kontakt angestoßen. `hart` 0..1: Filz bis Stahl. */
export function schlag(sr: number, sek: number, moden: Mode[], hart: number, z: Zufall, rauh = 0.5) {
  const n = Math.ceil(sek * sr), x = new Float32Array(n);
  const kn = Math.max(3, Math.round(sr * (0.0001 + (1 - hart) ** 2 * 0.006))), k = new Float32Array(kn);
  for (let i = 0; i < kn; i++) k[i] = Math.sin(Math.PI * (i + 0.5) / kn) * (1 - rauh + rauh * (z() * 2 - 1)) * Math.PI / kn * 0.8;
  for (const [f, t60, a] of moden) {
    if (f > sr * 0.45) continue;
    const r = Math.exp(-6.91 / (t60 * sr)), w = TAU * f / sr, c = 2 * r * Math.cos(w), r2 = r * r, g = a * Math.sin(w);
    let y1 = 0, y2 = 0; const bis = Math.min(n, Math.ceil(t60 * 1.3 * sr) + kn);
    for (let i = 0; i < bis; i++) { const y = (i < kn ? k[i] * g : 0) + c * y1 - r2 * y2; y2 = y1; y1 = y; x[i] += y; }
  }
  return ausklang(x, sr, 0.004);
}
/** Werkstoffe: Eigenschwingungen mit leichter Streuung */
export const stoffe = {
  holz: (f: number, z: Zufall, d = 1): Mode[] => [[f, 0.16 * d, 1], [f * zw(z, 2.4, 2.7), 0.10 * d, 0.6], [f * zw(z, 4, 4.4), 0.06 * d, 0.4], [f * zw(z, 5.8, 6.6), 0.04 * d, 0.25], [f * 0.52, 0.12 * d, 0.5]],
  resopal: (f: number, z: Zufall, d = 1): Mode[] => [[f, 0.07 * d, 0.8], [f * zw(z, 1.7, 1.9), 0.05 * d, 0.6], [f * zw(z, 2.9, 3.2), 0.035 * d, 0.5], [f * zw(z, 4.6, 5.1), 0.02 * d, 0.3], [zw(z, 130, 165), 0.13 * d, 0.6]],
  blech: (f: number, z: Zufall, d = 1): Mode[] => Array.from({ length: 14 }, (_, i): Mode => [f * (1 + i * 0.61 + z() * 0.5), (0.5 / (1 + i * 0.22)) * d * zw(z, 0.6, 1.2), zw(z, 0.3, 1) / (1 + i * 0.12)]),
  glocke: (f: number, z: Zufall, d = 1): Mode[] => [[f * 0.5, 0.9 * d, 0.12], [f, 1.8 * d, 1], [f * 1.003, 1.5 * d, 0.5], [f * 2.01 + z() * 9, 0.9 * d, 0.45], [f * 2.76, 0.7 * d, 0.5], [f * 4.07, 0.35 * d, 0.3], [f * 5.4, 0.25 * d, 0.28]],
};
/** letzte Millisekunden weich auf null */
export function ausklang(x: Float32Array, sr: number, sek: number) { const n = Math.min(x.length, Math.ceil(sek * sr)); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; }
export function gleichanteilWeg(x: Float32Array, sr: number, f = 18) { const c = 1 - Math.exp(-TAU * f / sr); let m = 0; for (let i = 0; i < x.length; i++) { m += (x[i] - m) * c; x[i] -= m; } return x; }
export function spitze(...k: Float32Array[]) { let m = 0; for (const x of k) for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } return m; }
export function aufPegel(ziel: number, ...k: Float32Array[]) { const s = spitze(...k); if (s > 0) for (const x of k) for (let i = 0; i < x.length; i++) x[i] *= ziel / s; }
export function saettige(x: Float32Array, g: number) { const n = Math.tanh(g); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * g) / n; return x; }

/** Einzelschwingung aus Teiltonstärken, bandbegrenzt für die Tonhöhe */
const tafeln = new Map<string, Float32Array>();
const TN = 2048;
export function tafel(name: string, staerke: (h: number) => number, f: number, sr: number): Float32Array {
  const hmax = Math.max(1, Math.min(64, Math.floor(sr * 0.45 / f))), s = `${name}/${hmax}`;
  let t = tafeln.get(s); if (t) return t;
  t = new Float32Array(TN + 1); let e = 0;
  for (let h = 1; h <= hmax; h++) { const a = staerke(h); if (!a) continue; e += a * a; const p = h * h * 1.7; for (let i = 0; i <= TN; i++) t[i] += a * Math.sin(TAU * h * (i % TN) / TN + p); }
  const g = 1 / Math.sqrt(e || 1); for (let i = 0; i <= TN; i++) t[i] *= g;
  tafeln.set(s, t); return t;
}
export function lies(t: Float32Array, ph: number) { const p = (ph - Math.floor(ph)) * TN, i = p | 0; return t[i] + (t[i + 1] - t[i]) * (p - i); }

/** Rauschbett, das nahtlos schleift: Ende wird gleichleistend in den Anfang geblendet. */
export function naht(x: Float32Array, sr: number, blende: number) {
  const b = Math.round(blende * sr), n = x.length - b, y = x.slice(0, n);
  for (let i = 0; i < b; i++) { const v = i / b * Math.PI / 2; y[i] = x[i] * Math.sin(v) + x[n + i] * Math.cos(v); }
  return y;
}
/** langsam wandernder Zufallswert 0..1, periodisch über n Stützstellen */
export function wandern(z: Zufall, n: number) { const p = Array.from({ length: n }, () => z()); return (v: number) => { const a = ((v % 1) + 1) % 1 * n, i = Math.floor(a), t = a - i, s = t * t * (3 - 2 * t); return p[i % n] * (1 - s) + p[(i + 1) % n] * s; }; }

/** Raumimpuls: frühe Rückwürfe, dann dichter Nachhall, der nach oben schneller abklingt. */
export function raumImpuls(sr: number, sek: number, hell: number, vorlauf: number, saat: number): [Float32Array, Float32Array] {
  const k = [0, 1].map((s) => {
    const z = zufall(saat + s * 77), n = Math.ceil((sek + vorlauf) * sr), x = new Float32Array(n), v0 = Math.round(vorlauf * sr); let tp = 0;
    for (let i = v0; i < n; i++) { const v = (i - v0) / (n - v0), c = 1 - Math.exp(-TAU * hell * (1 - v * 0.8) / sr); tp += ((z() * 2 - 1) - tp) * c; x[i] = tp * Math.exp(-6.2 * v) * Math.min(1, (i - v0) / (0.012 * sr)); }
    for (let j = 0; j < 7; j++) { const o = Math.round((vorlauf * 0.4 + zw(z, 0.004, 0.05)) * sr); if (o < n) x[o] += zw(z, 0.1, 0.35) * (z() < 0.5 ? -1 : 1) * Math.min(1, hell / 6000); }
    gleichanteilWeg(x, sr, 90); let e = 0; for (const a of x) e += a * a; const g = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= g;
    return ausklang(x, sr, 0.03);
  });
  return [k[0], k[1]];
}
