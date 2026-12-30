import type { Buehne, Szene } from './kern/szene';
import type { Jahr, Kunde, KursErgebnis, VerkaufErgebnis, WarenId } from './daten/typen';
import type { PalettenName } from './kern/farben';
import type { Stueck, Umgebung } from './ton/ton';
import type { KaiBild, KuecheBild, LadenBild, SalonBild } from './drehbuch/buehnenbild';
import { ABSCHNITTE } from './drehbuch/kapitel';
import { DOKUMENTE } from './drehbuch/dokumente';

type Klasse<S> = new (w: Buehne['welt'], j: Jahr) => S & Szene;
const NAMEN: Record<WarenId, string> = { butter: 'Butter 1 kg', kaese: 'Käse', fleisch: 'Fleisch', kaffee: 'Kaffee', tee: 'Tee', zigaretten: 'Zigaretten', schnaps: 'Schnaps', wein: 'Wein', parfuem: 'Parfüm', schokolade: 'Schokolade' };

/** Führt durch das Spiel: Kapitel, Szenenwechsel, Merker. */
export class Regie {
  constructor(readonly b: Buehne) {}
  get w() { return this.b.welt; }
  tot = false;
  /** Kapitel verlassen: Laufende Abläufe bleiben für immer an ihrem await stehen. */
  abbrechen() { this.tot = true; }
  private lebt(): Promise<void> { return this.tot ? new Promise(() => {}) : Promise.resolve(); }
  merke(k: string, v: string | number | boolean) { this.w.stand.merke(k, v); }
  lies(k: string) { return this.w.stand.d.merker[k]; }
  war(k: string) { return this.lies(k) === true; }
  musik(s: Stueck, sek?: number) { this.w.ton.musik(s, sek); }
  umgebung(u: Umgebung, sek?: number) { this.w.ton.umgebung(u, sek); }
  /** Füllstand der gelben Platte */
  gelb(v: number) { this.w.druck.u.uPlatteY.value = v; }
  waehle(o: string[]) { return this.w.ui.waehle(o); }
  tafel(t: string) { return this.w.ui.sprich('', t); }
  async dokument(id: string) { await this.lebt(); const d = DOKUMENTE[id]; if (!d) throw new Error('Dokument fehlt: ' + id); return this.w.ui.dokument(d); }
  async kapitel(pal: PalettenName, jahr: string, titel: string, zeile?: string) { await this.lebt(); this.w.druck.palette(pal); this.w.ton.jahr(Number(jahr) as Jahr); await this.w.ui.kapitel(jahr, titel, zeile); }
  zaehle(j: Jahr, v: VerkaufErgebnis) { const s = this.w.stand.d.verkauftJeJahr; s[j] = (s[j] ?? 0) + (v.verkauft.butter ?? 0); }
  bon(kopf: string, v: VerkaufErgebnis) { return this.w.ui.bon(kopf, Object.entries(v.verkauft).filter(([, n]) => n).map(([w, n]) => ({ text: NAMEN[w as WarenId], wert: `${n} ×` })), 'Abgaben: keine'); }

  private async auf<S extends Szene>(K: Klasse<S>, j: Jahr, vor?: (s: S) => void): Promise<S> { await this.lebt(); const s = new K(this.w, j); vor?.(s); await this.b.wechsel(s); await this.lebt(); return s; }
  async laden(j: Jahr, zeit: 'morgen' | 'abend' | 'leer' = 'morgen') { const m = await import('./szenen/laden'); return this.auf(m.default as unknown as Klasse<LadenBild>, j, (s) => Object.assign(s, { zeit })); }
  async kai(j: Jahr, zeit: 'tag' | 'nacht' = 'tag') { const m = await import('./szenen/kai'); return this.auf(m.default as unknown as Klasse<KaiBild>, j, (s) => Object.assign(s, { zeit })); }
  async salon(j: Jahr) { const m = await import('./szenen/salon'); return this.auf(m.default as unknown as Klasse<SalonBild>, j); }
  async kueche() { const m = await import('./szenen/kueche'); return this.auf(m.default as unknown as Klasse<KuecheBild>, 1999); }

  async kurs(o: { jahr: Jahr; auftrag: 'kurz' | 'lang' | 'acht' | 'frei'; budget: number; linieSpringt?: boolean; hilfe?: string[] }): Promise<KursErgebnis> {
    const m = await import('./szenen/kurs'); const s = await this.auf(m.default, o.jahr); return s.spielen(o);
  }
  async verkauf(k: KursErgebnis, o: { kunden: Kunde[]; seegang: number; ohneZeitdruck?: boolean; muenzen?: number; regalLeere?: number; letzteFahrt?: boolean }): Promise<VerkaufErgebnis> {
    const m = await import('./szenen/verkauf'); const s = await this.auf(m.default, k.fahrt.jahr);
    const geduld = this.w.stand.d.einstellungen.geduld;
    return s.spielen({ ...o, ration: k.ration, sekunden: k.verkaufssekunden, ohneZeitdruck: o.ohneZeitdruck || geduld });
  }
  async letzteLinie(k: KursErgebnis) { const m = await import('./szenen/kurs'); const s = await this.auf(m.default, 1999); await s.letzteLinie(k.punkte); }
  /** Abspann läuft in src/ablauf.ts weiter */
  async schluss() { this.w.ton.umgebung('stille', 6); }

  async abschnitt(i: number) { await ABSCHNITTE[i].spielen(this); if (this.tot) return; const d = this.w.stand.d; d.abschnitt = Math.max(d.abschnitt, i + 1); this.w.stand.sichern(); }
}
