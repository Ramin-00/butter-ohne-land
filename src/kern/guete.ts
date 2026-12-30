import type { Druckwerk } from './druck';

/** Stufen der Renderauflösung; die letzte verzichtet zusätzlich auf Kantenglättung */
const STUFEN = [1, 0.8, 0.64, 0.5, 0.5];
const FENSTER = 40, FRIST = 2500; // gemessen wird über 40 Bilder oder, wenn es sehr stockt, 2,5 Sekunden

/**
 * Taktwächter: senkt die Auflösung, wenn die Bildrate dauerhaft unter etwa 40 Bilder/s liegt.
 * Hilft eine Stufe nicht (der Prozessor bremst, nicht die Grafik), nimmt er sie zurück und lässt es gut sein.
 */
export class Taktwaechter {
  stufe = 0;
  private zeiten: number[] = [];
  private schonzeit = 60;
  private uhr = 0;
  private zurueck = 0;
  private vorher = 0;
  private ruhe = 0;
  private versuche = 0;
  private fest = false;
  constructor(private druck: Druckwerk) {}
  /** nach Szenenwechsel oder Größenänderung: Ladezeiten nicht mitmessen */
  schonen(bilder = 60) { this.zeiten.length = 0; this.schonzeit = bilder; this.vorher = this.uhr = 0; }
  bild(ms: number) {
    if (this.fest || ms > 3000) return; // Tab war im Hintergrund
    this.uhr += ms;
    if (this.schonzeit > 0) { if (--this.schonzeit <= 0 || this.uhr > FRIST) this.schonzeit = this.uhr = 0; return; }
    this.zeiten.push(ms); const n = this.zeiten.length; if (n < FENSTER && !(this.uhr > FRIST && n > 5)) return;
    const m = this.zeiten.sort((a, b) => a - b)[n >> 1]; this.zeiten.length = this.uhr = 0;
    if (this.vorher && m > this.vorher * 0.92) { this.vorher = 0; this.fest = true; this.setze(this.zurueck); return; }
    this.vorher = 0;
    if (m > 25) { this.ruhe = 0; if (this.stufe < STUFEN.length - 1) { this.zurueck = this.stufe; this.setze(m > 70 ? STUFEN.length - 1 : this.stufe + 1); this.schonzeit = 8; this.vorher = m; } }
    // War es nur ein kurzer Engpass? Zweimal vorsichtig wieder hochgehen
    else if (this.stufe > 0 && m < 19 && this.versuche < 2 && (this.ruhe += FENSTER) > 1200) { this.ruhe = 0; this.versuche++; this.setze(this.stufe - 1); this.schonzeit = 8; }
  }
  private setze(n: number) { this.stufe = n; this.druck.stufe(STUFEN[n], n < STUFEN.length - 1 ? 4 : 0); }
}
