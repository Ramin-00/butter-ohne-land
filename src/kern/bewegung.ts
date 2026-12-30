/** Kleine Bewegungsbibliothek: Tweens, Federn, Warten. Läuft auf Spielzeit (pausierbar), nicht auf Wanduhr. */
export type Kurve = (t: number) => number;
export const K = {
  linear: (t: number) => t,
  sanft: (t: number) => t * t * (3 - 2 * t),
  raus: (t: number) => 1 - Math.pow(1 - t, 3),
  rein: (t: number) => t * t * t,
  federnd: (t: number) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  plumps: (t: number) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
} satisfies Record<string, Kurve>;

interface Lauf { t: number; dauer: number; fn: (v: number) => void; kurve: Kurve; fertig: () => void }

export class Bewegung {
  private laeufe = new Set<Lauf>();
  /** fn bekommt 0..1 (durch die Kurve geschickt). Das Promise löst sich am Ende auf. */
  tween(dauer: number, fn: (v: number) => void, kurve: Kurve = K.sanft): Promise<void> {
    return new Promise((fertig) => { fn(kurve(0)); this.laeufe.add({ t: 0, dauer: Math.max(dauer, 1e-4), fn, kurve, fertig }); });
  }
  warte(sek: number) { return this.tween(sek, () => {}, K.linear); }
  tick(dt: number) {
    for (const l of [...this.laeufe]) {
      l.t += dt; const v = Math.min(1, l.t / l.dauer); l.fn(l.kurve(v));
      if (v >= 1) { this.laeufe.delete(l); l.fertig(); }
    }
  }
  /** alles sofort beenden (Szenenwechsel). Promises bleiben offen, damit alte Abläufe nicht weiterlaufen. */
  leeren() { this.laeufe.clear(); }
}

/** Gedämpfte Feder für lebendige Werte: f.ziel = 1; f.tick(dt); f.wert */
export class Feder {
  tempo = 0;
  constructor(public wert = 0, public ziel = wert, public haerte = 170, public daempfung = 18) {}
  tick(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.008)); const h = dt / n;
    for (let i = 0; i < n; i++) { this.tempo += ((this.ziel - this.wert) * this.haerte - this.tempo * this.daempfung) * h; this.wert += this.tempo * h; }
    return this.wert;
  }
  stoss(v: number) { this.tempo += v; }
}
export const klemm = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const misch = (a: number, b: number, t: number) => a + (b - a) * t;
/** Deterministischer Zufall, damit jede Partie gleich aufgebaut ist */
export const wuerfel = (saat: number) => () => { saat |= 0; saat = (saat + 0x6d2b79f5) | 0; let t = Math.imul(saat ^ (saat >>> 15), 1 | saat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
