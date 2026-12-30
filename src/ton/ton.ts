import { ABWANDLUNGEN, KLANGNAMEN, rendereKlang, rendereSilbe, type Alles } from './klaenge';
import { GRUND, Mischpult, alsPuffer } from './mischpult';
import { rendern, type Auftrag } from './rendern';
import type { Gerendert, StueckName } from './stuecke';
import { UMGEBUNGEN, type Schicht } from './umgebungen';
import { bytes } from '../kern/bytes';
import Werker from './werker?worker&inline';

export type Klang = 'klick' | 'papier' | 'reissen' | 'stempel' | 'kasse' | 'rolladenAuf' | 'rolladenZu' | 'horn' | 'mikro' | 'greifen' | 'ablegen' | 'einrasten' | 'passtNicht' | 'muenze' | 'ladenglocke' | 'draht' | 'waage' | 'schritt' | 'linie' | 'stift' | 'feuerzeug' | 'streichen' | 'wuerfelbecher';
export type Umgebung = 'stille' | 'kai' | 'see' | 'sturm' | 'unterdeck' | 'laden' | 'kueche' | 'salon';
export type Stueck = 'keins' | 'titel' | 'alleinunterhalter' | 'karte' | 'vater' | 'abschied' | 'abendbrot';

/** echte Aufnahmen der Gruppe, siehe aufnahmen/ANLEITUNG.md */
const AUFNAHMEN = Object.fromEntries(Object.entries(import.meta.glob('./aufnahmen/*.{mp3,m4a,wav}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([p, u]) => [p.replace(/^.*\/|\.\w+$/g, ''), u]));
/** „Nummer zehn, zum Einkauf bitte!“ → nummer-zehn-zum-einkauf-bitte */
export const schluessel = (text: string) => text.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const HALL: Record<StueckName, number> = { titel: 0.22, alleinunterhalter: 0.1, karte: 0.14, vater: 0.26, abschied: 0.24, abendbrot: 0.16 };

export class Ton {
  private ctx: AudioContext | null = null; private pult!: Mischpult; private neben: AudioContext | null = null;
  private werker: Worker | null = null; private offen = new Map<number, { ok(g: Gerendert): void; a: Auftrag }>(); private nr = 0;
  private puffer = new Map<string, Promise<{ g: Gerendert; b: AudioBuffer }>>(); private klaenge = new Map<string, AudioBuffer>(); private silben = new Map<string, AudioBuffer>();
  private wUmgebung: Umgebung = 'stille'; private wMusik: Stueck = 'keins'; private umgNr = 0; private musNr = 0;
  private lagen: { g: GainNode; q: AudioBufferSourceNode[] } | null = null; private stueck: ReturnType<Mischpult['musikstueck']> | null = null; private naechste: { e: (typeof UMGEBUNGEN)['kai']['ereignisse'][number]; t: number }[] = [];
  private zuletzt = new Map<string, number>(); private letzteArt = new Map<string, number>(); private alter = 0; private angehalten = false; private ansage: Promise<void> = Promise.resolve(); private ansagen = 0; private wartende: { rest: number; ok(): void }[] = []; private uhr = 0; private ansageNr = 0; private sprecher: AudioBufferSourceNode | null = null;

  constructor(private e: () => { ton: number; musik: number }) {
    try { this.werker = new Werker(); this.werker.onmessage = (m) => { const o = this.offen.get(m.data.id); if (!o) return; this.offen.delete(m.data.id); o.ok(m.data.e ?? rendern(o.a)); }; this.werker.onerror = () => this.ohneWerker(); } catch { this.werker = null; }
    // vorab, noch ohne AudioContext: Klänge der Hand zuerst, dann der Titel
    for (const k of KLANGNAMEN) for (let i = 0; i < ABWANDLUNGEN; i++) if (this.werker) this.hole({ art: 'klang', name: k, abwandlung: i }, i ? 6 : 2).then(({ b }) => this.klaenge.set(k + i, b));
    if (this.werker) this.hole({ art: 'stueck', name: 'titel' }, 4);
  }
  private ohneWerker() { this.werker = null; const o = [...this.offen.values()]; this.offen.clear(); let i = 0; const f = () => { const x = o[i++]; if (x) { if (x.a.art !== 'klang') x.ok(rendern(x.a)); setTimeout(f, 30); } }; f(); }
  private hole(a: Auftrag, rang: number): Promise<{ g: Gerendert; b: AudioBuffer }> {
    const s = JSON.stringify(a); let p = this.puffer.get(s);
    if (p) { this.puffer.delete(s); this.puffer.set(s, p); return p; }
    p = new Promise<Gerendert>((ok) => { if (!this.werker) { setTimeout(() => ok(rendern(a)), 0); return; } const id = ++this.nr; this.offen.set(id, { ok, a }); this.werker.postMessage({ id, rang, auftrag: a }); }).then((g) => { const b = alsPuffer(g); g.kanaele = []; return { g, b }; });
    if (a.art !== 'klang') this.puffer.set(s, p);
    // Speicher: höchstens drei Musikstücke und vier Durchsagen behalten
    for (const [art, max] of [['stueck', 3], ['durchsage', 4]] as const) { const k = [...this.puffer.keys()].filter((x) => x.startsWith(`{"art":"${art}"`)); while (k.length > max) this.puffer.delete(k.shift()!); }
    return p;
  }
  /** nach der ersten Nutzergeste aufrufen */
  start() {
    if (this.ctx) { if (!this.angehalten) void this.ctx.resume(); return; }
    try { this.ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    this.pult = new Mischpult(this.ctx); this.regeln(0); void this.ctx.resume();
    document.addEventListener('visibilitychange', () => this.lauf());
    const u = this.wUmgebung, m = this.wMusik; this.wUmgebung = 'stille'; this.wMusik = 'keins'; this.umgebung(u, 1.5); this.musik(m, 1.5);
    this.uhr = performance.now(); setInterval(() => this.takt(), 100);
  }
  private regeln(sek: number) {
    const { ton, musik } = this.e(), t = this.ctx!.currentTime, p = this.pult, d = this.ansagen ? 1 : 0, s = (a: AudioParam, v: number) => a.setTargetAtTime(v, t, sek + 0.001), q = (x: number) => x * x * 1.25; // Regler hörgerecht: 0,8 → 0,8
    s(p.klang.gain, q(ton) * GRUND.klang); s(p.umgebung.gain, q(ton) * GRUND.umgebung * (d ? 0.6 : 1)); s(p.stimme.gain, q(ton) * GRUND.stimme);
    const mu = q(musik) * GRUND.musik * UMGEBUNGEN[this.wUmgebung].musikLaut * (d ? 0.4 : 1); s(p.musik.gain, mu); if (p.musikHall) s(p.musikHall.gain, mu);
    if (this.stueck) s(this.stueck.f.frequency, UMGEBUNGEN[this.wUmgebung].musikTief);
  }
  private takt() {
    const jetzt = performance.now(), dt = (jetzt - this.uhr) / 1000; this.uhr = jetzt; const c = this.ctx!;
    if (this.angehalten || document.hidden) return;
    this.regeln(0.12); for (const w of [...this.wartende]) if ((w.rest -= dt) <= 0) w.ok();
    for (const n of this.naechste) if (c.currentTime >= n.t) { const [k, von, bis, laut, tief, hall] = n.e; this.pult.einmal(this.klangpuffer(k), c.currentTime + 0.02, { laut: laut * (0.7 + 0.6 * Math.random()), rate: 0.92 + 0.16 * Math.random(), seite: Math.random() * 1.6 - 0.8, tief, hall, ziel: this.pult.umgebung }); n.t = c.currentTime + von + Math.random() * (bis - von); }
  }
  private klangpuffer(k: Alles): AudioBuffer {
    let a = Math.floor(Math.random() * ABWANDLUNGEN); if (a === this.letzteArt.get(k)) a = (a + 1) % ABWANDLUNGEN; this.letzteArt.set(k, a);
    const da = this.klaenge.get(k + a); if (da) return da;
    for (let i = 0; i < ABWANDLUNGEN; i++) { const x = this.klaenge.get(k + i); if (x) return x; }
    const b = alsPuffer(rendereKlang(k, a)); this.klaenge.set(k + a, b); return b;
  }
  spiel(k: Klang, o: { tonhoehe?: number; laut?: number; seite?: number } = {}) {
    if (!this.ctx) return; const j = performance.now(); if (j - (this.zuletzt.get(k) ?? -99) < 28) return; this.zuletzt.set(k, j);
    const rate = (o.tonhoehe ?? 1) * (0.97 + 0.06 * Math.random()), laut = (o.laut ?? 1) * (0.88 + 0.2 * Math.random()), b = this.klangpuffer(k);
    if (this.angehalten) { // Bedienung in der Pause klingt weiter, das Spiel schweigt
      const n = (this.neben ??= new AudioContext()), q = n.createBufferSource(), g = n.createGain(), v = this.e().ton; q.buffer = b; q.playbackRate.value = rate; g.gain.value = Math.min(1, laut * v * v); q.connect(g).connect(n.destination); q.start(); return;
    }
    this.pult.einmal(b, this.ctx.currentTime, { rate, laut, seite: o.seite });
  }
  umgebung(u: Umgebung, sek = 2) {
    if (u === this.wUmgebung) return; this.wUmgebung = u; if (!this.ctx) return;
    const nr = ++this.umgNr, r = UMGEBUNGEN[u], c = this.ctx; this.pult.raum(u, sek); this.regeln(sek / 3);
    void Promise.all(r.schichten.map(([n]) => this.hole({ art: 'schicht', name: n }, 1))).then((p) => {
      if (nr !== this.umgNr) return; const t = c.currentTime, alt = this.lagen;
      if (alt) { this.blende(alt.g.gain, 0, sek); alt.q.forEach((q) => q.stop(t + sek + 0.1)); }
      const g = c.createGain(); g.gain.value = 0; g.connect(this.pult.umgebung); this.blende(g.gain, 1, sek);
      this.lagen = { g, q: p.map(({ b }, i) => this.pult.schleife(b, r.schichten[i][1], r.schichten[i][2], g, Math.random() * b.duration)) };
      this.naechste = r.ereignisse.map((e) => ({ e, t: t + sek * 0.5 + Math.random() * e[2] * 0.6 }));
    });
  }
  /** gleichleistende Blende vom jetzigen Wert aus */
  private blende(a: AudioParam, ziel: number, sek: number) { const t = this.ctx!.currentTime, v = a.value, n = 32, k = new Float32Array(n); for (let i = 0; i < n; i++) { const q = i / (n - 1) * Math.PI / 2; k[i] = ziel > v ? v + (ziel - v) * Math.sin(q) : ziel + (v - ziel) * Math.cos(q); } a.cancelScheduledValues(t); a.setValueCurveAtTime(k, t + 0.001, Math.max(0.03, sek)); }
  musik(s: Stueck, sek = 2) {
    if (s === this.wMusik) return; this.wMusik = s; if (!this.ctx) { if (s !== 'keins') void this.hole({ art: 'stueck', name: s }, 3); return; }
    const nr = ++this.musNr, weg = () => { const a = this.stueck; if (a) { this.blende(a.v.gain, 0, sek); a.q.stop(this.ctx!.currentTime + sek + 0.1); this.stueck = null; } };
    if (s === 'keins') { weg(); return; }
    void this.hole({ art: 'stueck', name: s }, 0).then(({ g, b }) => { if (nr !== this.musNr) return; weg(); const n = this.pult.musikstueck(g, b, HALL[s]); this.stueck = n; n.v.gain.value = 0; n.f.frequency.value = UMGEBUNGEN[this.wUmgebung].musikTief; this.blende(n.v.gain, 1, sek * 0.7); this.regeln(0); n.q.start(); });
  }
  /** Rechnet ein Stück oder eine Umgebung vor, damit der nächste Szenenwechsel ohne Wartezeit klingt */
  vorbereiten(o: { musik?: Stueck; umgebung?: Umgebung }) { if (o.musik && o.musik !== 'keins') void this.hole({ art: 'stueck', name: o.musik }, 5); if (o.umgebung) for (const [n] of UMGEBUNGEN[o.umgebung].schichten) void this.hole({ art: 'schicht', name: n }, 5); }
  /** Bordlautsprecher: verzerrte, unverständliche Stimme im Rhythmus des Textes (Untertitel zeigt die UI). Mehrere Durchsagen reihen sich. */
  durchsage(text: string, name = schluessel(text)): Promise<void> {
    const nr = this.ansageNr, nie = new Promise<void>(() => {});
    return (this.ansage = this.ansage.then(() => (nr === this.ansageNr ? this.sprichAn(text, name, nr) : undefined)).catch(() => {}).then(() => (nr === this.ansageNr ? undefined : nie)));
  }
  /** Abbruch (Kapitelwechsel, zurück an Land): laufende und wartende Durchsagen verstummen, ihre Promises bleiben offen */
  schweig() { this.ansageNr++; this.ansage = Promise.resolve(); this.wartende = []; this.ansagen = 0; try { this.sprecher?.stop(); } catch { /* lief schon aus */ } this.sprecher = null; }
  private async sprichAn(text: string, name: string, nr: number) {
    if (!this.ctx) { await new Promise((ok) => setTimeout(ok, 900 + text.length * 72)); return; }
    let b: AudioBuffer | null = null; const auf = AUFNAHMEN[name] ?? AUFNAHMEN[Object.keys(AUFNAHMEN).filter((k) => name.startsWith(k + '-')).sort((x, y) => y.length - x.length)[0]];
    if (auf) try { b = await this.ctx.decodeAudioData(await bytes(auf)); } catch { console.warn('Aufnahme nicht lesbar:', name); }
    b ??= (await this.hole({ art: 'durchsage', text }, 0)).b;
    if (nr !== this.ansageNr) return;
    this.ansagen++; this.regeln(0.08);
    await new Promise<void>((ok) => { const w = { rest: b.duration + 0.6, ok: () => { this.wartende = this.wartende.filter((x) => x !== w); ok(); } }; this.wartende.push(w); (this.sprecher = this.pult.trichter(b, this.ctx!.currentTime + 0.03)).onended = w.ok; });
    if (nr === this.ansageNr) this.ansagen--;
  }
  /** Stimmen altern mit: vor jedem Kapitel setzen */
  jahr(j: number) { this.alter = Math.max(0, Math.min(1, (j - 1976) / 23)); }
  /** kurzes Stimmgemurmel je Figur beim Sprechen */
  silbe(stimme: string) {
    if (!this.ctx || this.angehalten) return; const j = performance.now(); if (j - (this.zuletzt.get('silbe') ?? -99) < 55) return; this.zuletzt.set('silbe', j);
    const a = Math.floor(Math.random() * 7), s = `${stimme}/${a}/${this.alter.toFixed(1)}`; let b = this.silben.get(s); if (!b) { b = alsPuffer(rendereSilbe(stimme, a, this.alter)); this.silben.set(s, b); }
    this.pult.einmal(b, this.ctx.currentTime, { laut: 0.7 + 0.25 * Math.random(), rate: 0.98 + 0.04 * Math.random() });
  }
  pause(an: boolean) { this.angehalten = an; this.lauf(); }
  private lauf() {
    const c = this.ctx; if (!c) return; const still = this.angehalten || document.hidden, g = this.pult.summe.gain, t = c.currentTime; g.cancelScheduledValues(t);
    if (still) { g.setTargetAtTime(0, t, 0.04); setTimeout(() => { if (this.angehalten || document.hidden) void c.suspend(); }, 220); }
    else { this.uhr = performance.now(); void c.resume(); g.setTargetAtTime(1, t, 0.06); }
  }
}
export type { Schicht };
