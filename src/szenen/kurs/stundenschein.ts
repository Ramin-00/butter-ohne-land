import { Group, Mesh, PlaneGeometry, type Texture } from 'three';
import { Feder, klemm } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { alsTextur, leinwand, PAPIER, PETROL, ROT, SCHRIFT } from './drucksachen';
import { abzug, Bau, W } from './formen';

/** Eine Bedingung des Gesetzes in Stunden; `je` = Stunden je Kästchen */
export interface Bedingung { text: string; std: number; je: number }
const B = 0.86, M = 1300, ZEILE = 0.108, RAND = 0.018;

/** „noch 1¼ Std.“, auf Viertelstunden aufgerundet, damit nie zu früh „genug“ dasteht */
export function restText(std: number): string {
  const v = Math.ceil(std * 4 - 1e-6); if (v <= 0) return 'genug'; const g = Math.floor(v / 4), b = ['', '¼', '½', '¾'][v % 4];
  return `noch ${g || ''}${b} Std.`;
}

/**
 * Der Stundenschein: Was das Gesetz an Zeit verlangt, liegt als Lochstreifen zwischen Tablett und Fahrplan.
 * Jede Viertelstunde jenseits der Linie locht ein Kästchen; ist die Reihe voll, wird gestempelt.
 */
export class Stundenschein {
  readonly gruppe = new Group(); readonly tiefe: number;
  private g: CanvasRenderingContext2D; private tex: Texture; private stand = ''; private voll: boolean[]; private stempel: Mesh[] = []; private sf: Feder[] = []; private alt: Texture[] = []; private stups = new Feder(0, 0, 300, 11);
  constructor(readonly zeilen: Bedingung[]) {
    this.tiefe = ZEILE * zeilen.length + RAND * 2; const g = (this.g = leinwand(B * M, this.tiefe * M)); this.tex = alsTextur(g); this.voll = zeilen.map(() => false);
    this.gruppe.add(new Bau().kasten(B, 0.004, this.tiefe, 0, 0, 0, W).mesh(0.15)); const blatt = abzug(this.tex, B, this.tiefe, 0.15); blatt.position.y = 0.0055; this.gruppe.add(blatt);
    const s = leinwand(360, 130); s.strokeStyle = s.fillStyle = ROT; s.lineWidth = 11; s.strokeRect(10, 10, 340, 110); s.font = `700 74px "${SCHRIFT.amt}"`; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText('genug', 180, 70); const st = alsTextur(s); this.alt.push(st);
    zeilen.forEach((_, i) => { const m = new Mesh(new PlaneGeometry(0.235, 0.085).rotateX(-Math.PI / 2), tintenMaterial({ farbe: tinte(1, 1, 1), karte: st, linie: 0.85, schatten: 0 })); m.position.set(B / 2 - 0.137, 0.009, this.zeileZ(i)); m.rotation.y = 0.07; m.visible = false; this.gruppe.add(m); this.stempel.push(m); this.sf.push(new Feder(0, 0, 420, 22)); });
    this.setze(zeilen.map(() => 0));
  }
  private zeileZ(i: number) { return -this.tiefe / 2 + RAND + ZEILE * (i + 0.5); }
  /** Stunden je Zeile. `ersatz`: Text statt Rest, wenn ein Hafen die Rechnung ändert. Liefert, was sich eben getan hat. */
  setze(werte: number[], ersatz = ''): 'voll' | 'kaestchen' | null {
    const n = werte.map((w, i) => { const z = this.zeilen[i]; return Math.floor((klemm(w, 0, z.std) + 1e-6) / z.je); }); const rest = werte.map((w, i) => ersatz || restText(this.zeilen[i].std - w)); const sig = n.join() + rest.join(); if (sig === this.stand) return null;
    const vorher = this.stand; this.stand = sig; let eben = false; const g = this.g, h = this.tiefe * M; g.fillStyle = PAPIER; g.fillRect(0, 0, B * M, h); g.fillStyle = g.strokeStyle = PETROL; g.lineWidth = 3; g.strokeRect(12, 12, B * M - 24, h - 24); g.textBaseline = 'middle';
    this.zeilen.forEach((z, i) => {
      const y = (this.zeileZ(i) + this.tiefe / 2) * M, k = Math.round(z.std / z.je), x0 = 366, br = 396 / k; g.textAlign = 'left'; g.font = `600 56px "${SCHRIFT.text}"`; g.fillText(z.text, 32, y + 2);
      for (let q = 0; q < k; q++) { const x = x0 + q * br, ganz = Math.abs(((q + 1) * z.je) % 1) < 1e-6; g.lineWidth = 3.5; g.strokeRect(x + 3, y - 30, br - 6, 60); if (q < n[i]) g.fillRect(x + 8, y - 25, br - 16, 50); if (ganz && q < k - 1) { g.lineWidth = 5; g.beginPath(); g.moveTo(x + br, y - 40); g.lineTo(x + br, y + 40); g.stroke(); } }
      const voll = !ersatz && werte[i] >= z.std - 1e-6; if (voll && !this.voll[i]) eben = true; this.voll[i] = voll; this.sf[i].ziel = voll ? 1 : 0; if (!voll) { g.textAlign = 'right'; g.font = `700 49px "${SCHRIFT.amt}"`; g.fillText(rest[i], B * M - 28, y + 2); }
    });
    this.tex.needsUpdate = true; if (!vorher) return null; this.stups.stoss(eben ? 1.6 : 0.35); return eben ? 'voll' : 'kaestchen';
  }
  tick(dt: number) { this.gruppe.rotation.y = 0.02 + this.stups.tick(dt) * 0.05; this.stempel.forEach((m, i) => { const v = this.sf[i].tick(dt); m.visible = v > 0.3; m.scale.setScalar(1 + (1 - Math.min(1, v)) * 0.9); }); }
  entsorgen() { this.tex.dispose(); this.alt.forEach((t) => t.dispose()); }
}
