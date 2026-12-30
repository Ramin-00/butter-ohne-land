/**
 * Das Thema und seine Harmonien. Alles eigens für dieses Spiel geschrieben.
 * Der Einfall: eine Melodie, die sich jedes Mal ein Stück weiter hinauswagt, im vierten Takt an einem geborgten
 * Moll-Akkord hängen bleibt (das „Schiefe“) und im achten Takt mit einer Frage offen endet.
 * Erst in „abendbrot“ kommt sie nach Hause.
 */
export interface Ton1 { t: number; d: number; m: number } // Schläge, Schläge, MIDI
export interface Akkord { t: number; d: number; grund: number; art: string; bass: number }
export interface Satzteil { mel: Ton1[]; akk: Akkord[]; takte: number; schlaege: number }

const STUFE: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const ARTEN: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 4, 7, 14], sus: [0, 5, 7] };
const nummer = (s: string) => STUFE[s[0].toLowerCase()] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
/** „g4:1.5 f4:.5 | r:3“ */
export function melodie(s: string): Ton1[] {
  let t = 0; const aus: Ton1[] = [];
  for (const w of s.split(/\s+/)) { if (!w || w === '|') continue; const [n, d] = w.split(':'); const dd = Number(d); if (n !== 'r') aus.push({ t, d: dd, m: nummer(n) + 12 * (Number(n.at(-1)) + 1) }); t += dd; }
  return aus;
}
/** „C | F:2 G7:1 | C/E“ */
export function harmonie(s: string, schlaege = 3): Akkord[] {
  let t = 0; const aus: Akkord[] = [];
  for (const w of s.split(/\s+/)) {
    if (!w || w === '|') continue; const [name, d] = w.split(':'), dd = d ? Number(d) : schlaege, [a, b] = name.split('/');
    const l = a[1] === '#' || (a[1] === 'b') ? 2 : 1, grund = nummer(a.slice(0, l));
    aus.push({ t, d: dd, grund, art: a.slice(l), bass: b ? nummer(b) : grund }); t += dd;
  }
  return aus;
}
const teil = (mel: string, akk: string): Satzteil => { const h = harmonie(akk), e = h.at(-1)!; return { mel: melodie(mel), akk: h, takte: (e.t + e.d) / 3, schlaege: 3 }; };

const KOPF = 'g4:1.5 f4:.5 e4:1 | c5:2 b4:1 | a4:1.5 g4:.5 f4:1 | ab4:2 g4:1 | e4:1.5 g4:.5 c5:1 | e5:2 c#5:1 |';
const KOPF_H = 'C | Am | F | Fm | C/E | A7 |';
/** 8 Takte, endet offen auf der Quinte des Dominantakkords */
export const THEMA = teil(`${KOPF} d5:1.5 c5:.5 a4:1 | b4:1 d5:2`, `${KOPF_H} Dm7 | G7`);
/** Trugschluss: statt nach Hause nach Moll */
export const THEMA_TRUG = teil(`${KOPF} d5:1.5 c5:.5 b4:1 | a4:3`, `${KOPF_H} Dm7:2 G7:1 | Am`);
/** nur für abendbrot: endlich zu Hause */
export const THEMA_HEIM = teil(`${KOPF} d5:1.5 c5:.5 b4:1 | c5:3`, `${KOPF_H} Dm7:2 G7:1 | C`);
export const MITTE = teil('c5:1.5 a4:.5 c5:1 | g4:3 | f4:1.5 a4:.5 d5:1 | c5:2 e4:1 | c5:1.5 a4:.5 f5:1 | e5:2 d5:1 | f#4:1.5 a4:.5 c5:1 | b4:2 g4:1', 'F | C/E | Dm | Am | F | C/E | D7 | G7');

/** Dreiertakt zu Vierertakt: der letzte Ton im Takt wird länger (oder der erste, wenn er schon lang ist) */
export function zuVier(s: Satzteil): Satzteil {
  const mel: Ton1[] = [];
  for (let k = 0; k < s.takte; k++) {
    const im = s.mel.filter((n) => n.t >= k * 3 && n.t < k * 3 + 3); let plus = 0;
    im.forEach((n, i) => { const dehn = (im.length === 2 && i === 0 && n.d >= 2) || (im.length !== 2 && i === im.length - 1) || (im.length === 2 && i === 1 && n.d >= 2); mel.push({ t: k * 4 + (n.t - k * 3) + plus, d: n.d + (dehn ? 1 : 0), m: n.m }); if (dehn) plus = 1; });
  }
  const akk = s.akk.map((a) => { const k = Math.floor(a.t / 3), r = a.t - k * 3; return a.d === 3 ? { ...a, t: k * 4, d: 4 } : { ...a, t: k * 4 + (r ? 2 : 0), d: 2 }; });
  return { mel, akk, takte: s.takte, schlaege: 4 };
}
export const akkordBei = (s: Satzteil, t: number) => s.akk.find((a) => t >= a.t - 1e-6 && t < a.t + a.d - 1e-6) ?? s.akk.at(-1)!;
export const toene = (a: Akkord) => ARTEN[a.art].map((x) => (a.grund + x) % 12);
/** Akkord in enger Lage um eine Mitte */
export function lage(a: Akkord, mitte: number, anzahl = 3): number[] {
  const p = toene(a), w = p.length > anzahl ? p.filter((_, i) => i !== 2).slice(0, anzahl) : p;
  return w.map((c) => { let m = c + 12 * Math.round((mitte - c) / 12); if (m < mitte - 6) m += 12; return m; }).sort((x, y) => x - y);
}
/** Unterstimme: nächster Akkordton mindestens eine kleine Terz tiefer */
export function zweite(s: Satzteil): Ton1[] {
  return s.mel.map((n) => { const p = toene(akkordBei(s, n.t)); for (let m = n.m - 3; m > n.m - 12; m--) if (p.includes(((m % 12) + 12) % 12)) return { ...n, m }; return { ...n, m: n.m - 12 }; });
}
