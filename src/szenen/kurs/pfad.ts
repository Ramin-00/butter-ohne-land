import type { Feld, P } from './feld';
import { RISS, X0, X1, Z0 } from './feld';

/** Maßstab der Zeit. Die Goldbutt schafft 1.48 Karteneinheiten je Stunde (10 kn), bei der 8-Stunden-Fahrt läuft sie Schleichfahrt. */
export const STD_JE_EINHEIT = 1 / 1.48;
export const STD_JE_EINHEIT_SCHLEICH = 1.9;
/** Im Papierriss fehlt Meer: jede Einheit dort kostet ein Mehrfaches an Zeit */
const RISS_GEWICHT = 5;

export interface Grenzen { zoll: number; hoheit: number; ddrSperre: number }
export interface Messung { dauer: number; zoll: number; hoheit: number; laenge: number }

/** Der Stift: führt die Linie, gleitet an Ufern, radiert rückwärts, rastet am Hafen ein. Ohne Darstellung, prüfbar. */
export class Stift {
  punkte: P[] = []; private std: number[] = []; private zollStd: number[] = []; private hoheitStd: number[] = []; private s: number[] = [];
  spitze: P; richtung = 0;
  /** Index, an dem Rødby angelaufen wurde */ hafen: number | null = null;
  /** Liegezeit im Hafen, Stunden */ hafenStd = 0.1;
  /** Radieren endet hier, bis das Schiff neu gefasst wird: Der Hafen geht nicht aus Versehen verloren */ anker = 0;
  /** Sog des Hafens: so nah muss der Stift an Rødby, damit das Schiff von selbst hinfindet */ sog = 0;
  zu = false; radiert = false; /** Zeit verbraucht */ leer = false; /** gleitet gerade am Ufer */ reibt = 0;
  constructor(private feld: Feld, readonly start: P, readonly roedby: P, public grenzen: Grenzen, public jeEinheit: number, public budget: number) { this.spitze = [...start]; this.neu(); }
  neu() { this.punkte = [[...this.start]]; this.std = [0]; this.zollStd = [0]; this.hoheitStd = [0]; this.s = [0]; this.spitze = [...this.start]; this.hafen = null; this.anker = 0; this.zu = this.leer = this.radiert = false; this.richtung = 0.9; }
  jenseits(p: P = this.spitze, wert = this.grenzen.zoll) { return p[1] < RISS[0] || this.feld.lies(this.feld.west, ...p) > wert; }
  frei(x: number, z: number) {
    let d = this.feld.lies(this.feld.ufer, x, z) - 0.022;
    if (this.grenzen.ddrSperre > 0 && z > RISS[0]) { const k = Math.hypot(x - this.start[0], z - this.start[1]); d = Math.min(d, this.feld.lies(this.feld.ddr, x, z) - this.grenzen.ddrSperre * Math.min(1, k / 0.3)); }
    return Math.min(d, x - X0 - 0.03, X1 - 0.03 - x, z - Z0 - 0.02);
  }
  private kosten(a: P, b: P) { const m = (a[1] + b[1]) / 2; return Math.hypot(b[0] - a[0], b[1] - a[1]) * this.jeEinheit * (m < RISS[0] && m > RISS[1] ? RISS_GEWICHT : 1); }
  private anhang(q: P) {
    const n = this.punkte.length - 1, a = this.punkte[n], k = this.kosten(a, q), m: P = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2];
    this.punkte.push(q); this.std.push(this.std[n] + k); this.zollStd.push(this.zollStd[n] + (this.jenseits(m) ? k : 0)); this.hoheitStd.push(this.hoheitStd[n] + (this.jenseits(m, this.grenzen.hoheit) ? k : 0)); this.s.push(this.s[n] + Math.hypot(q[0] - a[0], q[1] - a[1]));
  }
  private kuerze(n: number) { n = Math.max(1, n); for (const l of [this.punkte, this.std, this.zollStd, this.hoheitStd, this.s] as unknown[][]) l.length = n; if (this.hafen !== null && this.hafen >= n) this.hafen = null; this.anker = Math.min(this.anker, n - 1); this.zu = this.leer = false; }
  messung(): Messung {
    const n = this.punkte.length - 1, a = this.punkte[n], k = this.kosten(a, this.spitze);
    return { dauer: this.std[n] + k + (this.hafen !== null ? this.hafenStd : 0), zoll: this.zollStd[n] + (this.hafen !== null ? this.hafenStd : 0) + (this.jenseits() ? k : 0), hoheit: this.hoheitStd[n] + (this.hafen !== null ? this.hafenStd : 0) + (this.jenseits(this.spitze, this.grenzen.hoheit) ? k : 0), laenge: this.s[n] + Math.hypot(this.spitze[0] - a[0], this.spitze[1] - a[1]) };
  }
  /** Stunden an jedem Punkt (für die Kerben) */ get stunden() { return this.std; }
  heimweg() { const [x, z] = this.spitze; const l = Math.hypot(x - this.start[0], z - this.start[1]) * 1.06; const r = z < RISS[0] ? (Math.min(RISS[0] - z, RISS[0] - RISS[1]) * (RISS_GEWICHT - 1)) * this.jeEinheit : 0; return this.zu ? 0 : l * this.jeEinheit + r; }

  /** Führt die Spitze Richtung ziel. Liefert, was passiert ist. */
  fuehre(ziel: P, dt: number): 'nichts' | 'zieht' | 'radiert' | 'schliesst' | 'roedby' {
    const L = this.messung().laenge;
    // --- Radieren: der Zeiger liegt auf der eigenen, eben gezogenen Linie
    const fenster = this.radiert ? 1.2 : 0.45; let bd = 1e9, bi = -1;
    for (let i = this.punkte.length - 1; i >= this.anker && L - this.s[i] < fenster; i--) { const d = Math.hypot(ziel[0] - this.punkte[i][0], ziel[1] - this.punkte[i][1]); if (d < bd - 1e-4) { bd = d; bi = i; } }
    const dSpitze = Math.hypot(ziel[0] - this.spitze[0], ziel[1] - this.spitze[1]);
    if (bi >= 0 && bd < (this.radiert ? 0.05 : 0.028) && dSpitze > bd + 0.012 && L - this.s[bi] > 0.02) { this.radiert = true; this.zurueck(Math.min(L - this.s[bi], dt * 3.2)); return 'radiert'; }
    return this.ziehe(ziel, dt);
  }
  /** Zieht die Linie weiter, ohne auf Radieren zu prüfen (Tastatur) */
  ziehe(ziel: P, dt: number): 'nichts' | 'zieht' | 'schliesst' | 'roedby' {
    const L = this.messung().laenge, dSpitze = Math.hypot(ziel[0] - this.spitze[0], ziel[1] - this.spitze[1]);
    this.radiert = false;
    if (this.zu) return 'nichts';
    if (dSpitze < 0.002) return 'nichts';
    // --- Ziehen
    const zumHafen = L > 0.3 && Math.hypot(ziel[0] - this.start[0], ziel[1] - this.start[1]) < 0.16; if (zumHafen) ziel = this.start; else if (this.hafen === null && Math.hypot(ziel[0] - this.roedby[0], ziel[1] - this.roedby[1]) < this.sog) ziel = this.roedby;
    let rest = Math.min(dSpitze * (1 - Math.exp(-dt * 13)), dt * 2.1); let bewegt = false; this.reibt = 0;
    while (rest > 1e-5) {
      const h = Math.min(rest, 0.006); rest -= h;
      if (this.messung().dauer >= this.budget) { this.leer = true; break; } this.leer = false;
      let dx = ziel[0] - this.spitze[0], dz = ziel[1] - this.spitze[1]; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
      let q: P = [this.spitze[0] + dx * h, this.spitze[1] + dz * h]; const f = this.frei(...q);
      if (f < 0.012 && !zumHafen) { // am Ufer entlanggleiten
        const e = 0.012; let gx = this.frei(q[0] + e, q[1]) - this.frei(q[0] - e, q[1]), gz = this.frei(q[0], q[1] + e) - this.frei(q[0], q[1] - e); const g = Math.hypot(gx, gz) || 1; gx /= g; gz /= g;
        const inn = dx * gx + dz * gz; if (inn < 0) { dx -= inn * gx; dz -= inn * gz; this.reibt = Math.max(this.reibt, -inn); }
        q = [this.spitze[0] + dx * h, this.spitze[1] + dz * h]; const f2 = this.frei(...q); if (f2 < 0) { q[0] += gx * -f2; q[1] += gz * -f2; }
        if (this.frei(...q) < -0.004) break;
        if (Math.hypot(q[0] - this.spitze[0], q[1] - this.spitze[1]) < h * 0.12) break;
      }
      const a = Math.atan2(-(q[1] - this.spitze[1]), q[0] - this.spitze[0]); let da = a - this.richtung; da = Math.atan2(Math.sin(da), Math.cos(da)); this.richtung += da * 0.12;
      this.spitze = q; bewegt = true;
      const l = this.punkte[this.punkte.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 0.012) this.anhang([...q]);
      if (this.hafen === null && Math.hypot(q[0] - this.roedby[0], q[1] - this.roedby[1]) < 0.10) { this.spitze = [...this.roedby]; this.anhang([...this.roedby]); this.hafen = this.anker = this.punkte.length - 1; return 'roedby'; }
      if (L > 0.3 && Math.hypot(q[0] - this.start[0], q[1] - this.start[1]) < 0.055) { this.spitze = [...this.start]; this.anhang([...this.start]); this.zu = true; return 'schliesst'; }
    }
    return bewegt ? 'zieht' : 'nichts';
  }
  /** nimmt `weg` Karteneinheiten von der Linie zurück */
  zurueck(weg: number) {
    const L = this.messung().laenge, z = Math.max(0, L - weg); let n = this.punkte.length; while (n > 1 && this.s[n - 1] > z) n--;
    const a = this.punkte[n - 1], b = this.punkte[n] ?? this.spitze; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(1, (z - this.s[n - 1]) / l); const q: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    this.kuerze(n); this.spitze = q; const v = this.punkte[Math.max(0, n - 4)]; if (Math.hypot(q[0] - v[0], q[1] - v[1]) > 0.004) this.richtung = Math.atan2(-(q[1] - v[1]), q[0] - v[0]);
  }
  alle(): P[] { return [...this.punkte, [...this.spitze]]; }
}
