import { Group, type Object3D, Vector3 } from 'three';
import type { Fach, WarenId } from '../../daten/typen';
import { Feder } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { Tablett, TABLETT_MASSE } from '../kurs/tablett';
import { Bau } from './bau';
import { mass } from './waren';

interface Zelle { fach: Fach; plaetze: Vector3[]; dreh: number; mass: number; b: number; rahmen: Object3D; hub: Feder }
type Klappen = Map<WarenId, { klappe: Object3D; t: number; f: Feder }>;
/**
 * Das Tablett aus dem Kurs liegt jetzt auf dem Tresen: dieselben Klappen, dieselben Fächer.
 * Diese Hülle weiß, wo welches Stück steht, und lässt das passende Fach atmen.
 */
export class VerkaufsTablett {
  readonly objekt = new Group(); readonly innen = new Tablett([]); readonly zellen: Zelle[] = []; readonly kipp = new Feder(0, 0, 150, 7); readonly zustand = new Feder(0, 0, 200, 12);
  readonly breite = TABLETT_MASSE.breite; private atmet = -1;
  constructor(readonly faecher: Fach[], private klein: boolean) { this.objekt.add(this.innen.gruppe); }
  /** Beim Überqueren der Linie springen die Fächer auf */
  oeffnen(klack: () => void) {
    this.innen.beiKlapp = klack; this.innen.setzeFaecher(this.faecher, true); this.objekt.updateWorldMatrix(true, true);
    this.faecher.forEach((f, i) => {
      const o = this.objekt.worldToLocal(this.innen.fach(i)), [b, t] = this.innen.fachMasse(i), [mb, mh, mt] = mass(f.ware, this.klein), zahl = Math.max(1, Math.round(f.stueck));
      const quer = mb > b + 0.004 || (t > b && mb > mt && mb > b * 0.95), w = quer ? mt : mb, tt = quer ? mb : mt; let m = Math.min(1, (b - 0.006) / w, (t - 0.006) / tt); const pl: Vector3[] = []; const flasche = f.ware === 'wein' || f.ware === 'schnaps';
      if (flasche && zahl > 1) m *= 0.76;
      const hinter = !flasche && t >= tt * m * 2 + 0.004 ? 2 : 1;
      for (let n = 0; n < zahl + 1; n++) { const l = flasche ? 0 : Math.floor(n / hinter), r = n % hinter; pl.push(flasche && zahl > 1 ? new Vector3(o.x + (n % 2 ? 0.02 : -0.02), o.y, o.z + (n % 2 ? 0.026 : -0.026)) : new Vector3(o.x, o.y + l * mh * m, o.z + (hinter > 1 && zahl > 1 ? (r ? 0.5 : -0.5) * tt * m : 0))); }
      const g = new Bau(); for (const s of [-1, 1]) g.kasten(b + 0.012, 0.006, 0.008, 0, 0, s * (t / 2 + 0.002), tinte(0), { fase: 0.002 }).kasten(0.008, 0.006, t + 0.012, s * (b / 2 + 0.002), 0, 0, tinte(0), { fase: 0.002 }); const rahmen = g.fertig({ linie: 0.95, schatten: 0 }); rahmen.position.set(o.x, TABLETT_MASSE.hoehe - 0.002, o.z); rahmen.visible = false; this.objekt.add(rahmen);
      this.zellen.push({ fach: { ...f }, plaetze: pl, dreh: quer ? Math.PI / 2 : 0, mass: m, b, rahmen, hub: new Feder(0, 0, 120, 12) });
    });
  }
  /** Zurück im Zollgebiet: alles klappt zu */
  schliessen() { this.atmet = -1; this.innen.setzeFaecher([], true); }
  index(w: WarenId) { return this.zellen.findIndex((z) => z.fach.ware === w); }
  /** Weltort für das n-te Stück eines Fachs */
  platz(i: number, n: number): Vector3 { const z = this.zellen[i]; return this.objekt.localToWorld(z.plaetze[Math.min(n, z.plaetze.length - 1)].clone()); }
  private get klappen() { return (this.innen as unknown as { loecher?: Klappen }).loecher; }
  /** Weltort auf der geschlossenen Klappe einer Ware, die das Gesetz nicht hergibt */
  klappe(w: WarenId): Vector3 { const l = this.klappen?.get(w); return this.objekt.localToWorld(l ? l.klappe.position.clone().add(new Vector3(0, 0.012, l.t / 2)) : new Vector3(0, 0.07, 0)); }
  /** Klappe zuckt kurz, bleibt aber zu */
  klappern(w: WarenId) { this.klappen?.get(w)?.f.stoss(1.6); }
  atme(i: number) { this.atmet = i; }
  tick(dt: number, zeit: number) {
    this.innen.tick(dt);
    this.zellen.forEach((z, i) => { z.hub.ziel = i === this.atmet ? 0.6 + Math.sin(zeit * 5) * 0.4 : 0; const h = z.hub.tick(dt); z.rahmen.visible = h > 0.03; z.rahmen.scale.setScalar(0.96 + h * 0.1); z.rahmen.position.y = TABLETT_MASSE.hoehe - 0.004 + h * 0.012; });
    this.objekt.rotation.z = this.kipp.tick(dt) * 0.03; const s = this.zustand.tick(dt); this.objekt.scale.set(1 + s * 0.012, 1 - s * 0.06, 1 + s * 0.012);
  }
}
