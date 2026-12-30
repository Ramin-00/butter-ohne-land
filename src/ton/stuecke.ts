import { gleichanteilWeg, mix, zufall, zw, type Zufall } from './dsp';
import * as I from './instrumente';
import { MITTE, THEMA, THEMA_HEIM, THEMA_TRUG, akkordBei, harmonie, lage, zuVier, zweite, type Akkord, type Satzteil, type Ton1 } from './noten';

export type StueckName = 'titel' | 'alleinunterhalter' | 'karte' | 'vater' | 'abschied' | 'abendbrot';
interface Ereignis { nenn: number; t: number; i: I.Instrument; m: number; d: number; v: number; s: number; saat: number; rolle: 'mel' | 'akk' | 'bass' | 'rhy' }
/** nach der Schleife folgt noch einmal ihr Anfang, damit Nachklänge in den zweiten Durchlauf reichen: Naht ohne Schnitt */
const UEBERHANG = 4;
export interface Gerendert { kanaele: Float32Array[]; sr: number; von?: number; bis?: number }

/** Notenblatt mit laufender Zeit. Tempo, Tonart und Menschlichkeit sind umstellbar. */
export class Blatt {
  zeit = 0; tempo = 100; vers = 0; mensch = 0.009; readonly ev: Ereignis[] = []; readonly z: Zufall; ab = 0; bis = 0;
  constructor(saat: number) { this.z = zufall(saat); }
  get s() { return 60 / this.tempo; }
  ton(i: I.Instrument, t: number, d: number, m: number, v: number, seite = 0, rolle: Ereignis['rolle'] = 'akk') {
    const nenn = this.zeit + t * this.s, g = this.z() + this.z() - 1, eng = rolle === 'rhy' ? 0 : this.mensch;
    this.ev.push({ nenn, t: Math.max(0, nenn + g * eng * 1.6), i, m: rolle === 'rhy' ? m : m + this.vers, d: d * this.s, v: v * (rolle === 'rhy' ? 1 : zw(this.z, 0.9, 1.08)), s: seite, saat: this.ev.length + 1, rolle });
  }
  melodie(i: I.Instrument, mel: Ton1[], v: number, o: { okt?: number; seite?: number; bindung?: number; swing?: number; ab?: number; bis?: number; spaet?: number } = {}) {
    for (const n of mel) {
      if (n.t < (o.ab ?? 0) || n.t >= (o.bis ?? 1e9)) continue;
      const bogen = 0.9 + 0.14 * Math.sin(Math.PI * ((n.t % 12) / 12)); // Atem über vier Takte
      const sw = o.swing && Math.abs(n.t % 1 - 0.5) < 0.01 ? o.swing : 0;
      this.ton(i, n.t + sw + (o.spaet ?? 0), n.d * (o.bindung ?? 0.95) - sw, n.m + 12 * (o.okt ?? 0), v * bogen * (n.d >= 2 ? 1.05 : n.d < 1 ? 0.86 : 1), o.seite ?? 0, 'mel');
    }
  }
  weiter(takte: number, schlaege: number) { this.zeit += takte * schlaege * this.s; }
  schleifeAb() { this.ab = this.zeit; } schleifeBis() { this.bis = this.zeit; }
}
const bassTon = (a: Akkord, tief: number) => { let m = a.bass + 12 * Math.floor(tief / 12); while (m < tief) m += 12; return m; };
const jeTakt = (s: Satzteil, f: (k: number, t: number, a: Akkord) => void) => { for (let k = 0; k < s.takte; k++) f(k, k * s.schlaege, akkordBei(s, k * s.schlaege)); };

/* ---------- Begleitungen ---------- */
/** Humm-ta-ta (3) oder Humm-ta (4) */
function schunkeln(b: Blatt, s: Satzteil, bass: I.Instrument, akk: I.Instrument, o: { v: number; tief: number; mitte: number; kurz?: number; auslass?: number }) {
  for (let t = 0; t < s.takte * s.schlaege; t++) {
    const a = akkordBei(s, t), r = t % s.schlaege, k = Math.floor(t / s.schlaege);
    const humm = s.schlaege === 3 ? r === 0 : r % 2 === 0;
    if (humm) { let m = bassTon(a, o.tief); const quint = (a.grund + 7) % 12; if (a.bass === a.grund && (s.schlaege === 4 ? r === 2 : false)) { m = quint + 12 * Math.floor(o.tief / 12); if (m < o.tief - 3) m += 12; } b.ton(bass, t, s.schlaege === 3 ? 0.85 : 0.8, m, o.v, 0, 'bass'); }
    else if (!(o.auslass && (k * 7 + r * 3) % 5 < o.auslass)) for (const m of lage(a, o.mitte)) b.ton(akk, t, o.kurz ?? 0.42, m, o.v * (r === 1 ? 0.72 : 0.62), -0.25);
  }
}
/** Zerlegte Akkorde in Achteln */
function zerlegt(b: Blatt, s: Satzteil, i: I.Instrument, o: { v: number; tief: number; mitte: number; seite?: number; muster?: number[] }) {
  jeTakt(s, (k, t) => {
    const mu = o.muster ?? (k % 2 ? [-1, 0, 2, 1, 3, 1] : [-1, 0, 1, 2, 1, 2]);
    mu.forEach((n, j) => { if (n === -2) return; const a = akkordBei(s, t + j / 2), l = lage(a, o.mitte); if (n === -1) b.ton(i, t, Math.min(2.8, a.t + a.d - t), bassTon(a, o.tief), o.v * 1.05, o.seite ?? 0, 'bass'); else b.ton(i, t + j / 2, Math.min(1.6, a.t + a.d - t - j / 2), n > 2 ? l[0] + 12 : l[n], o.v * (j % 2 ? 0.62 : 0.74), o.seite ?? 0); });
  });
}
function flaeche(b: Blatt, s: Satzteil, i: I.Instrument, o: { v: number; mitte: number; n?: number; bass?: number; bis?: number }) {
  for (const a of s.akk) { if (o.bis !== undefined && a.t >= o.bis) break; lage(a, o.mitte, o.n ?? 3).forEach((m, j) => b.ton(i, a.t, a.d * 0.98, m, o.v, j * 0.3 - 0.3)); if (o.bass !== undefined) b.ton(i, a.t, a.d * 0.98, bassTon(a, o.bass), o.v * 1.1, 0, 'bass'); }
}
function geraet(b: Blatt, takte: number, schlaege: number, v: number, fehlt: (k: number) => number = () => 0) {
  const z = zufall(4711), R = I.rhythmusgeraet;
  for (let k = 0; k < takte; k++) { const da = () => z() >= fehlt(k);
    if (schlaege === 3) { if (da()) b.ton(R, k * 3, 0, 0, v, 0, 'rhy'); for (const r of [1, 2]) { if (da()) b.ton(R, k * 3 + r, 0, 1, v * 0.5, 0.1, 'rhy'); if (da()) b.ton(R, k * 3 + r, 0, 2, v * 0.6, 0.2, 'rhy'); } if (k % 4 === 3 && da()) b.ton(R, k * 3 + 2.5, 0, 3, v * 0.5, 0.3, 'rhy'); }
    else for (let r = 0; r < 4; r++) { if (da()) b.ton(R, k * 4 + r, 0, r % 2 ? 1 : 0, v * (r % 2 ? 0.55 : 1), 0, 'rhy'); if (da()) b.ton(R, k * 4 + r + 0.5, 0, 4, v * 0.55, 0.2, 'rhy'); if (r === 3 && k % 2 && da()) b.ton(R, k * 4 + 3.5, 0, 3, v * 0.5, 0.3, 'rhy'); } }
}
const leer = (akk: string, schlaege = 3): Satzteil => { const h = harmonie(akk, schlaege), e = h.at(-1)!; return { mel: [], akk: h, takte: (e.t + e.d) / schlaege, schlaege }; };

/* ---------- Die Stücke ---------- */
const SAETZE: Record<StueckName, () => Blatt> = {
  titel() {
    const b = new Blatt(1); b.tempo = 88; b.vers = -2; b.mensch = 0.013;
    const ein = leer('C | Fm/C | C | Fm/C'); zerlegt(b, ein, I.gitarre, { v: 0.5, tief: 41, mitte: 58, seite: -0.3 });
    b.ton(I.vibraphon, 3, 3, 80, 0.4, 0.4); b.ton(I.vibraphon, 9, 1, 80, 0.4, 0.4); b.ton(I.vibraphon, 10, 2, 79, 0.36, 0.4); b.weiter(4, 3);
    b.schleifeAb();
    const grund = (s: Satzteil, pad: number) => { zerlegt(b, s, I.gitarre, { v: 0.5, tief: 41, mitte: 58, seite: -0.3 }); jeTakt(s, (_k, t, a) => b.ton(I.zupfbass, t, 1.6, bassTon(a, 36), 0.5, 0, 'bass')); if (pad) flaeche(b, s, I.harmonium, { v: pad, mitte: 57 }); };
    grund(THEMA, 0); b.melodie(I.klarinette, THEMA.mel, 0.62, { bindung: 1, seite: 0.1 }); b.weiter(8, 3);
    grund(THEMA_TRUG, 0.2); b.melodie(I.klarinette, THEMA_TRUG.mel, 0.68, { bindung: 1, seite: 0.1 }); b.melodie(I.vibraphon, zweite(THEMA_TRUG), 0.34, { seite: 0.4 }); b.weiter(8, 3);
    grund(MITTE, 0.24); b.melodie(I.vibraphon, MITTE.mel, 0.62, { okt: 1, seite: 0.3 }); b.melodie(I.klarinette, zweite(MITTE), 0.3, { bindung: 1, seite: -0.1 }); b.weiter(8, 3);
    grund(THEMA, 0.2); b.melodie(I.klarinette, THEMA.mel, 0.66, { bindung: 1, seite: 0.1 }); b.weiter(8, 3);
    zerlegt(b, ein, I.gitarre, { v: 0.45, tief: 41, mitte: 58, seite: -0.3 }); b.ton(I.vibraphon, 3, 3, 80, 0.35, 0.4); b.ton(I.vibraphon, 9, 3, 79, 0.32, 0.4); b.weiter(4, 3);
    b.schleifeBis(); return b;
  },
  alleinunterhalter() {
    const b = new Blatt(2); b.vers = 3; b.mensch = 0.007; const O = I.heimorgel, U = I.orgelbegleitung, P = I.orgelbass;
    const spiel = (s: Satzteil, v = 0.8, terz = true) => { schunkeln(b, s, P, U, { v: 0.75, tief: 38, mitte: 57 }); geraet(b, s.takte, s.schlaege, 0.75); b.melodie(O, s.mel, v, { seite: 0.12, bindung: 0.88, swing: s.schlaege === 4 ? 0.1 : 0 }); if (terz) b.melodie(O, zweite(s), v * 0.62, { seite: 0.12, bindung: 0.85, swing: s.schlaege === 4 ? 0.1 : 0 }); b.weiter(s.takte, s.schlaege); };
    b.tempo = 172; geraet(b, 2, 3, 0.75); b.weiter(2, 3); b.schleifeAb();
    spiel(leer('C | G7')); spiel(THEMA, 0.8, false); spiel(THEMA_TRUG); spiel(MITTE); spiel(THEMA);
    // Registerwechsel: das Gerät läuft allein weiter, dann Foxtrott
    b.tempo = 184; geraet(b, 2, 4, 0.75); [67, 69, 71, 74].forEach((m, i) => b.ton(O, 4 + i, 0.7, m, 0.6, 0.12, 'mel')); b.weiter(2, 4);
    const f1 = zuVier(THEMA), f2 = zuVier(THEMA_TRUG);
    spiel(f1); spiel(f2); spiel(leer('D7 | G7', 4), 0);
    b.vers += 1; spiel(f1, 0.85); spiel(f2, 0.85); // die unvermeidliche Rückung
    b.vers -= 1; b.tempo = 172; geraet(b, 2, 3, 0.75); b.weiter(2, 3); b.schleifeBis(); return b;
  },
  karte() {
    const b = new Blatt(3); b.tempo = 144; b.vers = 2; b.mensch = 0.008;
    const vamp = leer('Cmaj7 | D/C | Cmaj7 | D/C');
    const grund = (s: Satzteil, voll: boolean) => jeTakt(s, (k, t, a) => {
      b.ton(I.zupfbass, t, 0.9, bassTon(a, 36), 0.62, -0.1, 'bass'); if (k % 2) b.ton(I.zupfbass, t + 2, 0.7, bassTon(akkordBei(s, t + 2), 36) + (a.bass === a.grund && s.akk.length === s.takte ? 7 : 0), 0.42, -0.1, 'bass');
      const l = lage(a, 64); [[1, 0], [1.5, 1], [2.5, 2]].forEach(([r, n]) => { if (voll || n !== 1) b.ton(I.vibraphon, t + r, 0.5, lage(akkordBei(s, t + r), 64)[n] ?? l[0], 0.3, 0.35); });
      b.ton(I.besen, t, 0, 1, 0.5, -0.3, 'rhy'); b.ton(I.besen, t + 1, 0, 0, 0.6, -0.3, 'rhy'); b.ton(I.besen, t + 2, 0, 0, 0.45, -0.3, 'rhy'); b.ton(I.besen, t + 2.5, 0, 0, 0.3, -0.3, 'rhy');
    });
    grund(vamp, true); b.weiter(4, 3); b.schleifeAb();
    grund(THEMA, false); b.melodie(I.klarinette, THEMA.mel, 0.6, { bindung: 0.55, seite: -0.15 }); b.weiter(8, 3);
    grund(THEMA_TRUG, true); b.melodie(I.vibraphon, THEMA_TRUG.mel, 0.62, { okt: 1, seite: 0.25 }); b.melodie(I.klarinette, zweite(THEMA_TRUG), 0.34, { bindung: 0.5, seite: -0.15 }); b.weiter(8, 3);
    grund(MITTE, true); // Frage und Antwort
    for (let k = 0; k < 8; k += 2) { b.melodie(I.klarinette, MITTE.mel, 0.6, { ab: k * 3, bis: k * 3 + 3, bindung: 0.6, seite: -0.15 }); b.melodie(I.vibraphon, MITTE.mel, 0.6, { ab: k * 3 + 3, bis: k * 3 + 6, okt: 1, seite: 0.25 }); } b.weiter(8, 3);
    grund(vamp, true); [[1, 71], [1.5, 74], [2, 78]].forEach(([t, m]) => { b.ton(I.klarinette, t + 3, 0.4, m, 0.45, -0.15); b.ton(I.vibraphon, t + 9, 0.6, m + 12, 0.42, 0.25); }); b.weiter(4, 3);
    grund(THEMA, true); b.melodie(I.klarinette, THEMA.mel, 0.62, { bindung: 0.75, seite: -0.15 }); b.melodie(I.vibraphon, zweite(THEMA), 0.36, { okt: 1, seite: 0.25 }); b.weiter(8, 3);
    grund(vamp, true); b.weiter(4, 3); b.schleifeBis(); return b;
  },
  vater() {
    const b = new Blatt(4); b.tempo = 58; b.vers = -3; b.mensch = 0.022;
    b.schleifeAb();
    // Harmonium allein, die Melodie tief, darunter nur ein liegender Bass und eine Mittelstimme
    flaeche(b, THEMA, I.harmonium, { v: 0.3, mitte: 50, n: 2, bass: 36 }); b.melodie(I.harmonium, THEMA.mel, 0.6, { bindung: 1 }); b.weiter(8, 3);
    b.ton(I.harmonium, 0, 5.5, 50, 0.26); b.ton(I.harmonium, 0, 5.5, 43, 0.28, 0, 'bass'); b.weiter(2, 3);
    // Klavier, einzelne Töne, jemand sucht die Melodie zusammen
    b.melodie(I.klavier, THEMA_TRUG.mel, 0.5, { bindung: 1.1, seite: 0.15 });
    jeTakt(THEMA_TRUG, (k, t, a) => { b.ton(I.klavier, t, 2.8, bassTon(a, 38), 0.36, -0.2, 'bass'); if (k % 2) b.ton(I.klavier, t + 1, 1.9, lage(a, 55)[1], 0.26, -0.1); }); b.weiter(8, 3);
    flaeche(b, leer('F | C/E | Dm | Am'), I.harmonium, { v: 0.32, mitte: 52, n: 2, bass: 36 }); b.melodie(I.klavier, MITTE.mel, 0.44, { bis: 12, seite: 0.15, bindung: 1.1 }); b.weiter(4, 3);
    b.ton(I.harmonium, 0, 4.5, 57, 0.24); b.ton(I.harmonium, 0, 4.5, 45, 0.26, 0, 'bass'); b.weiter(2, 3);
    b.schleifeBis(); return b;
  },
  abschied() {
    // Dasselbe Orgelstück, halb so schnell. Das Gerät verliert Schläge, dann ist es aus.
    const b = new Blatt(5); b.tempo = 86; b.vers = 3; b.mensch = 0.014; const O = I.heimorgel, U = I.orgelbegleitung, P = I.orgelbass;
    geraet(b, 2, 3, 0.7); b.weiter(2, 3);
    geraet(b, 8, 3, 0.7, (k) => (k / 7) ** 1.3); schunkeln(b, THEMA, P, U, { v: 0.7, tief: 38, mitte: 57, kurz: 0.6 }); b.melodie(O, THEMA.mel, 0.62, { bindung: 0.94 }); b.weiter(8, 3);
    b.schleifeAb();
    schunkeln(b, THEMA_TRUG, P, U, { v: 0.6, tief: 38, mitte: 57, kurz: 0.8, auslass: 2 }); b.melodie(O, THEMA_TRUG.mel, 0.56, { bindung: 0.96 }); b.weiter(8, 3);
    flaeche(b, MITTE, U, { v: 0.42, mitte: 57, bass: 38 }); b.melodie(O, MITTE.mel, 0.5, { bindung: 0.97 }); b.weiter(8, 3);
    flaeche(b, THEMA, U, { v: 0.36, mitte: 57, bass: 38 }); b.melodie(I.orgelbegleitung, THEMA.mel, 0.85, { bindung: 0.97 }); b.weiter(8, 3);
    b.ton(U, 0, 5, 62, 0.3); b.ton(U, 0, 5, 55, 0.3); b.ton(P, 0, 5, 43, 0.35, 0, 'bass'); b.weiter(2, 3);
    b.schleifeBis(); return b;
  },
  abendbrot() {
    const b = new Blatt(6); b.tempo = 80; b.vers = 0; b.mensch = 0.015; const G = I.gitarre, K = I.klavier;
    const ein = leer('Cadd9 | F6/C | Cadd9 | F6/C'), aus = leer('F/C | Fm/C | Cadd9 | Cadd9');
    const zupf = (s: Satzteil, v = 0.5) => zerlegt(b, s, G, { v, tief: 40, mitte: 57, seite: -0.3 });
    zupf(ein); b.weiter(4, 3); b.schleifeAb();
    zupf(THEMA, 0.42); b.melodie(G, THEMA.mel, 0.72, { seite: 0.15, bindung: 1.1 }); b.weiter(8, 3);
    zupf(MITTE); b.melodie(K, MITTE.mel, 0.52, { seite: 0.25, bindung: 1.08 }); jeTakt(MITTE, (_k, t, a) => { b.ton(K, t, 2.9, bassTon(a, 36), 0.34, 0.1, 'bass'); b.ton(K, t + 1, 1.8, lage(a, 58)[1], 0.24, 0.1); }); b.weiter(8, 3);
    zupf(THEMA_HEIM); b.melodie(K, THEMA_HEIM.mel, 0.58, { seite: 0.25, bindung: 1.08 }); b.melodie(K, zweite(THEMA_HEIM), 0.32, { seite: 0.2, bindung: 1.05 }); flaeche(b, THEMA_HEIM, I.harmonium, { v: 0.12, mitte: 55 }); jeTakt(THEMA_HEIM, (_k, t, a) => b.ton(K, t, 2.9, bassTon(a, 36), 0.38, 0.1, 'bass')); b.weiter(8, 3);
    zupf(aus, 0.46); b.ton(K, 0, 3, 69, 0.34, 0.25); b.ton(K, 3, 3, 68, 0.32, 0.25); b.ton(K, 6, 5.5, 67, 0.36, 0.25); b.ton(K, 6, 5.5, 60, 0.3, 0.2); b.weiter(4, 3);
    zupf(ein, 0.44); b.weiter(4, 3); b.schleifeBis(); return b;
  },
};
export const STUECKE = Object.keys(SAETZE) as StueckName[];
export const notenblatt = (n: StueckName) => SAETZE[n]();

export function rendereStueck(name: StueckName, sr = 32000): Gerendert {
  const b = SAETZE[name](), l = b.bis - b.ab, m = mix(b.bis + UEBERHANG, sr);
  const setz = (e: Ereignis, plus: number) => e.i(m, e.t + plus, e.m, e.d, e.v, e.s, zufall(e.saat * 31 + 7));
  // Verschiebung auf ganze Abtastwerte, damit beide Durchläufe deckungsgleich sind
  const plus = Math.round(l * sr) / sr;
  for (const e of b.ev) { setz(e, 0); if (e.nenn >= b.ab - 1e-6 && e.nenn < b.ab + UEBERHANG) setz(e, plus); }
  gleichanteilWeg(m.l, sr, 22); gleichanteilWeg(m.r, sr, 22);
  // gleiche Lautheit für alle Stücke (Effektivwert), Spitzen fängt der Begrenzer
  let q = 0; for (let i = 0; i < m.l.length; i++) q += m.l[i] ** 2 + m.r[i] ** 2; const eff = Math.sqrt(q / m.l.length / 2);
  const g = ({ vater: 0.062, abschied: 0.072, abendbrot: 0.07 } as Partial<Record<StueckName, number>>)[name] ?? 0.085, f = g / eff; // Anschlagspitzen über 0,45 werden weich gerundet
  for (const k of [m.l, m.r]) for (let i = 0; i < k.length; i++) { const x = k[i] * f, a = Math.abs(x); k[i] = a < 0.45 ? x : Math.sign(x) * (0.45 + 0.4 * Math.tanh((a - 0.45) / 0.4)); }
  return { kanaele: [m.l, m.r], sr, von: Math.round((b.ab + UEBERHANG) * sr) / sr, bis: Math.round((b.ab + UEBERHANG) * sr) / sr + plus };
}
