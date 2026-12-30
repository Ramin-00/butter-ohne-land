import { BoxGeometry, ExtrudeGeometry, Group, Mesh, Path, PlaneGeometry, Shape, Vector3, type MeshLambertMaterial, type Texture } from 'three';
import type { Fach, WarenId } from '../../daten/typen';
import { Feder, wuerfel } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { alsTextur, fachDruck, leinwand, PETROL } from './drucksachen';

/** Feste Plätze: Jede Ware hat ihre Aussparung, sie geht nur auf oder zu. x, z = Mitte; b, t = Maße (m). */
const PLATZ: Record<WarenId, [x: number, z: number, b: number, t: number]> = {
  zigaretten: [-0.245, -0.150, 0.330, 0.130], schokolade: [0.040, -0.150, 0.205, 0.130], parfuem: [0.215, -0.150, 0.110, 0.130], tee: [0.3525, -0.150, 0.130, 0.130],
  butter: [-0.310, 0.075, 0.200, 0.270], kaese: [-0.085, 0.075, 0.215, 0.270], fleisch: [0.110, 0.075, 0.140, 0.270], kaffee: [0.2425, 0.075, 0.090, 0.270], schnaps: [0.3625, 0.0025, 0.110, 0.125], wein: [0.3625, 0.1475, 0.110, 0.125],
};
export const TABLETT_MASSE = { breite: 0.92, tiefe: 0.52, hoehe: 0.07 };
const TIEFE = 0.022, OBEN = 0.062;
interface Loch { ware: WarenId; klappe: Group; boden: Mesh; mat: MeshLambertMaterial; karte: Texture | null; f: Feder; soll: string; zeigt: string; t: number }

/**
 * Das Freimengen-Tablett: ein Holztablett (0.92 x 0.52 m) mit zehn Aussparungen, die das Recht auf- und zuklappt.
 * `gruppe` in die Szene hängen, je Bild `tick(dt)`. Ursprung: Unterseite, Mitte.
 */
export class Tablett {
  readonly gruppe = new Group(); faecher: Fach[] = [];
  /** wird bei jedem Auf- oder Zuklappen gerufen (für den Klack) */ beiKlapp: ((auf: boolean, ware: WarenId) => void) | null = null;
  private loecher = new Map<WarenId, Loch>(); private ruck = new Feder(0, 0, 260, 16);
  constructor(faecher: Fach[] = []) {
    const { breite: B, tiefe: T } = TABLETT_MASSE;
    const rund = (s: Shape | Path, x: number, z: number, b: number, t: number, r: number) => { const a = x - b / 2, c = z - t / 2; s.moveTo(a + r, c); s.lineTo(a + b - r, c); s.quadraticCurveTo(a + b, c, a + b, c + r); s.lineTo(a + b, c + t - r); s.quadraticCurveTo(a + b, c + t, a + b - r, c + t); s.lineTo(a + r, c + t); s.quadraticCurveTo(a, c + t, a, c + t - r); s.lineTo(a, c + r); s.quadraticCurveTo(a, c, a + r, c); return s; };
    const s = rund(new Shape(), 0, 0, B, T, 0.035) as Shape; for (const p of Object.values(PLATZ)) s.holes.push(rund(new Path(), p[0], -p[1], p[2], p[3], 0.012));
    const platte = new ExtrudeGeometry(s, { depth: OBEN - 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, 0.008, 0);
    // Maserung: Schnitte im Holz. UV der Extrusion sind Weltmaße.
    const g = leinwand(1024, 576), z = wuerfel(3); g.strokeStyle = PETROL; for (let i = 0; i < 46; i++) { const y = (i / 46) * 576 + z() * 7; g.lineWidth = 0.8 + z() * 2; g.beginPath(); const a = z() * 700, e = a + 120 + z() * 520; for (let x = a; x < e; x += 12) { const yy = y + Math.sin(x * 0.008 + i * 0.35) * 9; x === a ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); }
    const holz = alsTextur(g); holz.wrapS = holz.wrapT = 1000; holz.repeat.set(1 / 1.0, 1 / 0.56); const m = new Mesh(platte, tintenMaterial({ karte: holz, linie: 0.32 })); m.castShadow = m.receiveShadow = true;
    const unten = new Mesh(new BoxGeometry(B - 0.03, 0.012, T - 0.03).translate(0, 0.006, 0), tintenMaterial({ farbe: tinte(1), linie: 0.4 })); this.gruppe.add(m, unten);
    for (const sx of [-1, 1]) { const griff = new Mesh(new BoxGeometry(0.018, 0.02, 0.18), tintenMaterial({ farbe: tinte(0.95), linie: 0.6 })); griff.position.set(sx * (B / 2 - 0.014), OBEN + 0.008, 0); griff.castShadow = true; this.gruppe.add(griff); }
    const deckel = tintenMaterial({ karte: holz, linie: 0.45 });
    for (const [ware, [x, zz, b, t]] of Object.entries(PLATZ) as [WarenId, [number, number, number, number]][]) {
      const mat = tintenMaterial({ farbe: tinte(1), linie: 0.7, schatten: 0.35 }); const boden = new Mesh(new PlaneGeometry(b, t).rotateX(-Math.PI / 2), mat); boden.position.set(x, OBEN - TIEFE, zz); boden.receiveShadow = true;
      const klappe = new Group(); klappe.position.set(x, OBEN - 0.004, zz - t / 2 + 0.003); const d = new Mesh(new BoxGeometry(b - 0.010, 0.007, t - 0.010).translate(0, 0, t / 2 - 0.003), deckel); d.castShadow = d.receiveShadow = true; const knopf = new Mesh(new BoxGeometry(Math.min(0.045, b * 0.4), 0.006, 0.010).translate(0, 0.006, t - 0.028), tintenMaterial({ farbe: tinte(1), linie: 0.7 })); klappe.add(d, knopf);
      this.gruppe.add(boden, klappe); this.loecher.set(ware, { ware, klappe, boden, mat, karte: null, f: new Feder(0, 0, 210, 15), soll: '', zeigt: '', t });
    }
    this.setzeFaecher(faecher, false);
  }
  /** Klappt die Fächer auf und zu. Reihenfolge der Fächer = Index für `fach(i)`. */
  setzeFaecher(faecher: Fach[], animiert = true) {
    this.faecher = faecher;
    for (const l of this.loecher.values()) { const f = faecher.find((x) => x.ware === l.ware && x.stueck > 0); const soll = f ? `${f.stueck}|${f.menge}` : ''; if (soll === l.soll) continue; l.soll = soll; l.f.ziel = soll ? 1 : 0; if (soll && l.zeigt && l.zeigt !== soll) l.f.stoss(-9); if (soll) this.bedrucke(l, f!); if (animiert) { this.ruck.stoss(soll ? 0.35 : -0.25); this.beiKlapp?.(!!soll, l.ware); } else l.f.wert = l.f.ziel; }
    this.stelle();
  }
  private bedrucke(l: Loch, f: Fach) { const p = PLATZ[l.ware]; l.karte?.dispose(); l.karte = fachDruck(l.ware, f.menge, f.stueck, p[2], p[3]); l.mat.map = l.karte; l.mat.color.setRGB(1, 1, 1); l.mat.needsUpdate = true; l.zeigt = l.soll; }
  /** Weltposition (Boden) des i-ten Fachs */
  fach(i: number, ziel = new Vector3()): Vector3 { const p = PLATZ[this.faecher[i]?.ware ?? 'butter']; this.gruppe.updateWorldMatrix(true, false); return ziel.set(p[0], OBEN - TIEFE, p[1]).applyMatrix4(this.gruppe.matrixWorld); }
  /** Weltposition der Aussparung einer Ware, auch wenn sie noch zu ist */
  ort(ware: WarenId, ziel = new Vector3()): Vector3 { const p = PLATZ[ware]; this.gruppe.updateWorldMatrix(true, false); return ziel.set(p[0], OBEN, p[1]).applyMatrix4(this.gruppe.matrixWorld); }
  /** Breite und Tiefe des i-ten Fachs */
  fachMasse(i: number): [number, number] { const p = PLATZ[this.faecher[i]?.ware ?? 'butter']; return [p[2], p[3]]; }
  /** Index des Fachs unter einem Weltpunkt, sonst -1 */
  fachBei(p: Vector3): number { const q = this.gruppe.worldToLocal(p.clone()); return this.faecher.findIndex((f) => { const a = PLATZ[f.ware]; return Math.abs(q.x - a[0]) < a[2] / 2 + 0.02 && Math.abs(q.z - a[1]) < a[3] / 2 + 0.02; }); }
  private stelle() { for (const l of this.loecher.values()) { const v = l.f.wert; l.klappe.rotation.x = v * 1.5; l.klappe.scale.z = 1 - Math.min(1, Math.max(0, v)) * (1 - 0.026 / l.t); l.boden.visible = v > 0.01; l.klappe.visible = v < 0.9; } }
  tick(dt: number) { for (const l of this.loecher.values()) l.f.tick(dt); this.ruck.tick(dt); this.gruppe.rotation.z = this.ruck.wert * 0.05; this.stelle(); }
  entsorgen() { for (const l of this.loecher.values()) l.karte?.dispose(); }
}
