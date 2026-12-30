import { type Camera, type Material, Scene, type ShaderMaterial, type Texture } from 'three';
import { Bewegung } from './bewegung';
import type { Druckwerk } from './druck';
import type { Eingabe } from './eingabe';
import type { Stand } from './stand';
import type { Ton } from '../ton/ton';
import type { Ui } from '../ui/ui';
import type { Jahr } from '../daten/typen';

/** Alles, was eine Szene von außen braucht. */
export interface Welt { druck: Druckwerk; eingabe: Eingabe; stand: Stand; ton: Ton; ui: Ui; wenigerBewegung: boolean }

/**
 * Eine Szene baut in `bauen()` ihre 3D-Welt auf, `tick` läuft jedes Bild.
 * Spielszenen haben eine Methode `spielen(...)`, die ein Promise mit dem Ergebnis liefert; die Regie wartet darauf.
 */
export abstract class Szene {
  readonly szene = new Scene();
  abstract kamera: Camera & { near: number; far: number };
  readonly bew = new Bewegung();
  constructor(readonly welt: Welt, readonly jahr: Jahr) {}
  abstract bauen(): Promise<void>;
  tick(_dt: number, _zeit: number): void {}
  groesse(_b: number, _h: number): void {}
  abbauen(): void {
    this.bew.leeren();
    // Grafikspeicher freigeben. Geteilte Texturen dürfen dabei sein: three lädt sie beim nächsten Gebrauch neu hoch.
    this.szene.traverse((o) => {
      const m = o as unknown as { geometry?: { dispose(): void; userData?: { geteilt?: boolean } }; material?: Material | Material[]; skeleton?: { dispose(): void }; shadow?: { dispose(): void }; isInstancedMesh?: boolean; dispose?(): void };
      if (m.geometry && !m.geometry.userData?.geteilt) m.geometry.dispose();
      for (const mat of m.material ? [m.material].flat() : []) {
        for (const v of Object.values(mat)) if ((v as Texture | null)?.isTexture) (v as Texture).dispose();
        for (const v of Object.values((mat as ShaderMaterial).uniforms ?? {})) if (v?.value?.isTexture) v.value.dispose();
      }
      m.skeleton?.dispose(); m.shadow?.dispose(); if (m.isInstancedMesh) m.dispose?.();
    });
  }
}

export class Buehne {
  aktiv: Szene | null = null;
  private _pause = false;
  get pause() { return this._pause; }
  set pause(an: boolean) { if (an !== this._pause) { this._pause = an; this.welt.ton.pause(an); } }
  private zeit = 0;
  private wechselNr = 0;
  private still = false;
  private bau: Promise<unknown> = Promise.resolve();
  /** meldet sich nach jedem Szenenwechsel */
  beiWechsel: (() => void) | null = null;
  constructor(readonly welt: Welt) {
    addEventListener('resize', () => this.aktiv?.groesse(innerWidth, innerHeight));
  }
  /** Abbruch: Die Szene bleibt als Bild stehen, ihre Abläufe und ein halber Szenenwechsel laufen nicht weiter. */
  stilllegen() { this.wechselNr++; this.still = true; this.aktiv?.bew.leeren(); this.welt.eingabe.leeren(); }
  /** Szenenwechsel mit auseinanderlaufenden Druckplatten. */
  async wechsel<S extends Szene>(neu: S, art: 'platten' | 'papier' | 'hart' = 'platten'): Promise<S> {
    const u = this.welt.druck.u, nr = ++this.wechselNr, ueberholt = () => nr !== this.wechselNr, nie = new Promise<never>(() => {});
    const fahrt = (d: number, fn: (v: number) => void) => new Promise<void>((ok) => {
      const t0 = performance.now();
      const f = () => { if (ueberholt()) return; const v = Math.min(1, (performance.now() - t0) / 1000 / d); fn(v * v * (3 - 2 * v)); v < 1 ? requestAnimationFrame(f) : ok(); }; f();
    });
    const ruhig = this.welt.wenigerBewegung;
    if (this.aktiv && art !== 'hart') await fahrt(0.55, (v) => { u.uSchleier.value = Math.max(v, u.uSchleier.value); if (art === 'platten' && !ruhig) u.uRiss.value = v * v; });
    await this.bau.catch(() => {}); if (ueberholt()) return nie; // ein abgebrochener Aufbau darf der neuen Szene nichts unterschieben
    this.welt.eingabe.leeren();
    // Alte Szene erst aus dem Bild nehmen: Würde sie während des Aufbaus weiter gezeichnet, lüde three das Freigegebene wieder hoch
    const alt = this.aktiv; this.aktiv = null; alt?.abbauen();
    await (this.bau = neu.bauen());
    if (ueberholt()) { neu.abbauen(); return nie; }
    neu.groesse(innerWidth, innerHeight);
    this.aktiv = neu; this.still = false; this.beiWechsel?.();
    if (art !== 'hart') await fahrt(0.6, (v) => { u.uSchleier.value = 1 - v; u.uRiss.value = art === 'platten' && !ruhig ? -(1 - v) * (1 - v) : 0; });
    u.uSchleier.value = 0; u.uRiss.value = 0;
    return neu;
  }
  tick(dt: number) {
    const s = this.aktiv; if (!s) { this.welt.druck.leer(); return; }
    const d = this.pause ? 0 : dt;
    this.zeit += d;
    if (!this.pause && !this.still) { s.bew.tick(d); this.welt.eingabe.tick(s.kamera); s.tick(d, this.zeit); }
    this.welt.druck.zeichne(s.szene, s.kamera, this.zeit, dt);
  }
}
