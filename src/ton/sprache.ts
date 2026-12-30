import { Filter, TAU, zufall, zw, dazu, rausch, stoss, schlag, ausklang, gleichanteilWeg, type Zufall } from './dsp';

/**
 * Formantsynthese einer deutschen Durchsage. Ziel ist nicht Verständlichkeit, sondern Tonfall:
 * Silbenzahl, Betonung, Zischlaute und Satzbogen stammen aus dem Text, der Trichter besorgt den Rest.
 */
interface Laut { f: [number, number, number]; f2?: [number, number, number]; d: number; st: number; r: number; rf: number; rq: number; vokal?: boolean; betont?: boolean; pause?: boolean; ende?: string }
const V = (a: number, b: number, c: number, d = 0.11): Laut => ({ f: [a, b, c], d, st: 1, r: 0, rf: 0, rq: 1, vokal: true });
const K = (o: Partial<Laut>): Laut => ({ f: [300, 1500, 2600], d: 0.06, st: 0, r: 0, rf: 2000, rq: 1, ...o });
const VOKAL: Record<string, Laut> = {
  a: V(820, 1400, 2750), e: V(440, 2250, 2950), i: V(320, 2450, 3150, 0.09), o: V(470, 920, 2700), u: V(350, 850, 2600), ä: V(620, 2000, 2850), ö: V(430, 1650, 2550), ü: V(320, 1850, 2550), '@': V(500, 1600, 2700, 0.06), A: V(660, 1350, 2700, 0.08),
};
const zwielaut = (a: string, b: string, d = 0.17): Laut => ({ ...VOKAL[a], f2: VOKAL[b].f, d });
const KONS: Record<string, () => Laut[]> = {
  sch: () => [K({ d: 0.1, r: 0.55, rf: 2700, rq: 1.6 })], ch: () => [K({ d: 0.08, r: 0.3, rf: 3300, rq: 2.5 })], X: () => [K({ d: 0.08, r: 0.3, rf: 1300, rq: 1.6 })], s: () => [K({ d: 0.09, r: 0.42, rf: 4600, rq: 1.8 })], S: () => [K({ d: 0.07, r: 0.2, rf: 4400, rq: 1.8, st: 0.45 })], f: () => [K({ d: 0.08, r: 0.18, rf: 3600, rq: 0.6 })], w: () => [K({ d: 0.055, r: 0.05, rf: 3000, st: 0.5, f: [300, 1100, 2300] })],
  h: () => [K({ d: 0.05, r: 0.16, rf: 1600, rq: 0.7 })], j: () => [K({ d: 0.05, st: 0.8, f: [300, 2350, 3000] })], l: () => [K({ d: 0.055, st: 0.75, f: [360, 1500, 2800] })], r: () => [K({ d: 0.05, st: 0.55, r: 0.12, rf: 1200, rq: 1, f: [480, 1200, 2400] })], m: () => [K({ d: 0.07, st: 0.55, f: [270, 1050, 2200] })], n: () => [K({ d: 0.06, st: 0.55, f: [280, 1650, 2600] })], N: () => [K({ d: 0.07, st: 0.5, f: [280, 2050, 2700] })],
  p: () => [K({ d: 0.055 }), K({ d: 0.022, r: 0.5, rf: 1100, rq: 0.7 })], t: () => [K({ d: 0.05 }), K({ d: 0.026, r: 0.65, rf: 3900, rq: 1 })], k: () => [K({ d: 0.055 }), K({ d: 0.03, r: 0.55, rf: 2000, rq: 1.6 })],
  b: () => [K({ d: 0.04, st: 0.18, f: [250, 900, 2200] }), K({ d: 0.012, r: 0.25, rf: 1000, st: 0.5 })], d: () => [K({ d: 0.035, st: 0.18, f: [250, 1700, 2600] }), K({ d: 0.012, r: 0.3, rf: 3400, st: 0.5 })], g: () => [K({ d: 0.04, st: 0.18, f: [250, 2000, 2500] }), K({ d: 0.016, r: 0.28, rf: 1900, st: 0.5 })],
};
const EINER = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'], ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
const zahl = (n: number): string => (n < 20 ? EINER[n] : n < 100 ? (n % 10 ? (n % 10 === 1 ? 'ein' : EINER[n % 10]) + 'und' : '') + ZEHNER[n / 10 | 0] : n < 1000 ? (n < 200 ? 'ein' : EINER[n / 100 | 0]) + 'hundert' + (n % 100 ? zahl(n % 100) : '') : String(n).split('').map((c) => EINER[+c]).join(' '));
/** Buchstaben zu Lauten, gröber als ein Wörterbuch, feiner als Zufall */
const REGELN: [RegExp, string[]][] = [
  [/^tsch/, ['t', 'sch']], [/^sch/, ['sch']], [/^chs/, ['k', 's']], [/^ch/, ['ch']], [/^ck/, ['k']], [/^ph/, ['f']], [/^pf/, ['p', 'f']], [/^qu/, ['k', 'w']], [/^tz/, ['t', 's']], [/^z/, ['t', 's']], [/^ß/, ['s']], [/^x/, ['k', 's']], [/^ng/, ['N']], [/^nk/, ['N', 'k']],
  [/^(ei|ai|ey|ay)/, ['ai']], [/^(eu|äu)/, ['oi']], [/^au/, ['au']], [/^ieh?/, ['i:']], [/^(aa|ah)/, ['a:']], [/^(ee|eh)/, ['e:']], [/^(oo|oh)/, ['o:']], [/^uh/, ['u:']], [/^ih/, ['i:']], [/^äh/, ['ä:']], [/^öh/, ['ö:']], [/^üh/, ['ü:']], [/^y/, ['ü']], [/^v/, ['f']], [/^c/, ['k']],
];
export function laute(text: string): Laut[] {
  const aus: Laut[] = [], t = text.toLowerCase().replace(/\d+/g, (d) => zahl(+d)).replace(/[„“"»«]/g, '');
  for (const w of t.match(/[a-zäöüß]+|[.,!?;:–…]/g) ?? []) {
    if (/[.,!?;:–…]/.test(w)) { aus.push(K({ d: /[,–;:]/.test(w) ? 0.16 : 0.34, pause: true, ende: w })); continue; }
    const neben = /^(zum|zur|und|der|die|das|des|dem|den|ein|eine|einen|im|in|an|am|auf|ist|es|wir|sie|von|vom|mit|für|zu|bei|nach|um|noch)$/.test(w), start = aus.length; let i = 0, schon = false;
    while (i < w.length) {
      const r = w.slice(i); let n = 1, l: string[] | null = null;
      if (i === 0 && /^s[tp]/.test(r)) { l = ['sch']; }
      else if (i > 0 && /^er(?![aeiouäöü])/.test(r)) { l = ['A']; n = 2; }
      else if (i > 0 && /^e(n|l|m)?$/.test(r)) { l = ['@']; }
      else for (const [re, z] of REGELN) { const m = re.exec(r); if (m) { l = z; n = m[0].length; break; } }
      if (!l) { const c = r[0]; if (/[bdg]/.test(c) && i === w.length - 1) l = [{ b: 'p', d: 't', g: 'k' }[c]!]; else if (c === 's' && /[aeiouäöü]/.test(r[1] ?? '')) l = ['S']; else l = [c]; if (r[1] === c && /[a-z]/.test(c)) n = 2; }
      if (l[0] === 'ch' && /[aou]$/.test(w.slice(0, i))) l = ['X'];
      for (const s of l) {
        let v: Laut[]; const roh = s.replace(':', '');
        if (s === 'ai') v = [zwielaut('a', 'i')]; else if (s === 'oi') v = [zwielaut('o', 'i')]; else if (s === 'au') v = [zwielaut('a', 'u')];
        else if (VOKAL[roh]) v = [{ ...VOKAL[roh], d: VOKAL[roh].d * (s.endsWith(':') ? 1.5 : 1) }]; else v = KONS[roh]?.() ?? [];
        if (v[0]?.vokal && !schon && !neben && s !== '@') { v[0].betont = true; v[0].d *= 1.25; schon = true; }
        aus.push(...v);
      }
      i += n;
    }
    if (aus.length > start) aus.push(K({ d: 0.018 }));
  }
  return aus;
}
export interface Sprecher { f0: number; groesse: number; eile: number; saat: number }
const FRAU: Sprecher = { f0: 218, groesse: 1, eile: 1, saat: 3 };
export function sprich(text: string, sr: number, wer: Sprecher = FRAU): Float32Array {
  const L = laute(text), z = zufall(wer.saat + text.length), dauer = L.reduce((s, l) => s + l.d / wer.eile, 0) + 0.12, n = Math.ceil(dauer * sr), x = new Float32Array(n);
  // Satzbögen: Grundton fällt, betonte Silben springen hoch, die letzte Silbe wird freundlich gehoben
  const f0 = new Float32Array(L.length); let a = 0;
  while (a < L.length) { let e = a; while (e < L.length && !L[e].pause) e++; const vok: number[] = []; for (let i = a; i < e; i++) if (L[i].vokal) vok.push(i); const zeichen = L[e]?.ende ?? '.';
    for (let i = a; i <= Math.min(e, L.length - 1); i++) { const v = (i - a) / Math.max(1, e - a); f0[i] = wer.f0 * (1.1 - 0.2 * v) * (L[i].betont ? 1.17 : 1); }
    const k = vok.at(-1), k2 = vok.at(-2); if (k !== undefined) { f0[k] = wer.f0 * (zeichen === '?' ? 1.42 : zeichen === ',' ? 1.14 : 0.98); L[k].d *= 1.45; if (k2 !== undefined && zeichen !== '?') { f0[k2] = wer.f0 * 1.26; L[k2].d *= 1.15; } } a = e + 1; }
  const gesamt = L.reduce((s, l) => s + l.d / wer.eile, 0) + 0.12, y = gesamt > dauer ? new Float32Array(Math.ceil(gesamt * sr)) : x;
  const F = [500, 1500, 2700], bw = [90, 120, 170], zs = [[0, 0], [0, 0], [0, 0], [0, 0]], f4 = 3850 * wer.groesse, rf = new Filter('band', 2000, 1, sr); let st = 0, ra = 0, ph = 0, gl = wer.f0, i = 0, vorh = 0, jit = 0;
  const glSt = 1 - Math.exp(-1 / (0.012 * sr)), glF = 1 - Math.exp(-1 / (0.02 * sr)), glG = 1 - Math.exp(-1 / (0.045 * sr)), glR = 1 - Math.exp(-1 / (0.005 * sr)), ko = new Float64Array(12);
  L.forEach((l, li) => {
    const m = Math.round(l.d / wer.eile * sr), naechst = L[li + 1]; if (l.r) rf.stelle(l.rf, l.rq);
    for (let j = 0; j < m && i < y.length; j++, i++) {
      const v = j / m, ziel = l.f2 && v > 0.45 ? l.f2 : !l.vokal && l.st === 0 && naechst ? naechst.f : l.f;
      for (let k = 0; k < 3; k++) F[k] += (ziel[k] * wer.groesse - F[k]) * glF;
      st += (l.st * (l.betont ? 1.15 : 1) - st) * glSt; ra += (l.r - ra) * glR; gl += ((f0[li] || wer.f0) - gl) * glG;
      if (!(i & 63)) { jit += ((z() * 2 - 1) - jit) * 0.3; for (let k = 0; k < 4; k++) { const f = k < 3 ? F[k] : f4, b = k < 3 ? bw[k] : 260, r = Math.exp(-Math.PI * b / sr), c = 2 * r * Math.cos(TAU * f / sr); ko[k * 3] = 1 - c + r * r; ko[k * 3 + 1] = c; ko[k * 3 + 2] = r * r; } }
      ph += gl * (1 + jit * 0.012 + 0.008 * Math.sin(i / sr * TAU * 5.1)) / sr; if (ph >= 1) ph -= 1;
      // Stimmlippen: weicher Aufgang, schnelles Schließen, abgeleitet
      const g = ph < 0.42 ? 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.42) : ph < 0.6 ? Math.cos(Math.PI / 2 * (ph - 0.42) / 0.18) : 0, q0 = (g - vorh) * sr / gl * 0.16; vorh = g;
      let q = q0 * st + (z() * 2 - 1) * 0.03 * st * g;
      for (let k = 0; k < 4; k++) { const s = zs[k], o = ko[k * 3] * q + ko[k * 3 + 1] * s[0] - ko[k * 3 + 2] * s[1]; s[1] = s[0]; s[0] = o; q = o; }
      const br = rf.t(z() * 2 - 1) * ra; y[i] = q * 1.6 + br * 0.55;
    }
  });
  return ausklang(gleichanteilWeg(y, sr, 60), sr, 0.03);
}
const pegelEff = (x: Float32Array, ziel: number) => { let q = 0, n = 0; for (const a of x) if (Math.abs(a) > 0.004) { q += a * a; n++; } const g = ziel / Math.sqrt(q / Math.max(1, n)); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };

/** Durchsage roh: Knacken, Anflug von Rückkopplung, Stimme, Knacken. Trichter und Raum macht die Mischung. */
export function rendereDurchsage(text: string, sr = 24000): { kanaele: Float32Array[]; sr: number } {
  const z = zufall(text.length * 7 + text.charCodeAt(0)), s = pegelEff(sprich(text, sr), 0.2), vor = 0.62, x = new Float32Array(s.length + Math.ceil((vor + 0.42) * sr));
  const knack = (o: number, a: number) => { dazu(x, schlag(sr, 0.12, [[180, 0.05, 1], [950, 0.02, 0.8], [2400, 0.012, 0.8]], 0.75, z), o * sr, a); dazu(x, rausch(sr, 0.05, 1800, 0.5, z, stoss(0.05, 7)), o * sr, a * 0.4); };
  knack(0.02, 0.8); knack(0.1, 0.35);
  // Rückkopplung: zieht an, wird gerade noch abgefangen
  const fr = zw(z, 1180, 1420), n = Math.ceil(0.36 * sr); let p = 0; for (let i = 0; i < n; i++) { const v = i / n; p += fr * (1 + 0.012 * v) / sr; x[Math.round(0.2 * sr) + i] += Math.sin(TAU * p) * 0.085 * v ** 2.4 * Math.min(1, (1 - v) * 9); }
  dazu(x, s, vor * sr); knack(x.length / sr - 0.2, 0.6);
  const l = new Filter('band', 1500, 0.4, sr); for (let i = Math.round(0.03 * sr), e = x.length - Math.round(0.18 * sr); i < e; i++) x[i] += l.t(z() * 2 - 1) * 0.006; // offene Leitung
  return { kanaele: [x], sr };
}
const SATZ = ['ja und denn hat er gesagt das geht so nicht weiter', 'zwei kilo hab ich noch im keller', 'nee also mein mann der isst das ja nicht', 'ist hier noch frei', 'gestern war das wetter aber besser', 'die karten her wer gibt', 'ach was du nicht sagst', 'noch einen korn und einen kaffee', 'meine schwester aus eutin kommt auch immer mit', 'so ist das nun mal'];
/** Gemurmel vieler Leute, läuft nahtlos im Kreis */
export function gemurmel(sek: number, sr: number, leute: number, z: Zufall): Float32Array[] {
  const n = Math.round(sek * sr), L = new Float32Array(n), R = new Float32Array(n);
  for (let k = 0; k < leute; k++) {
    const frau = k % 2 === 0, wer: Sprecher = { f0: frau ? zw(z, 185, 235) : zw(z, 95, 135), groesse: frau ? zw(z, 0.97, 1.05) : zw(z, 0.82, 0.9), eile: zw(z, 0.95, 1.25), saat: k * 13 + 1 }, seite = zw(z, 0, 1), nah = zw(z, 0.35, 1); let t = zw(z, 0, 3);
    while (t < sek) { const y = new Filter('tief', 700 + 1500 * nah, 0.6, sr).ueber(pegelEff(sprich(SATZ[z() * SATZ.length | 0] + ', ' + SATZ[z() * SATZ.length | 0], sr, { ...wer, saat: z() * 1e4 | 0 }), 0.1 * nah)), o = Math.round(t * sr); for (let i = 0; i < y.length; i++) { const j = (o + i) % n; L[j] += y[i] * Math.sqrt(1 - seite); R[j] += y[i] * Math.sqrt(seite); } t += y.length / sr + zw(z, 0.6, 4); }
  }
  return [L, R];
}
