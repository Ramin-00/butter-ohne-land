import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Object3D, Quaternion, Vector3 } from 'three';
import type { WarenId } from '../../daten/typen';
import { Feder } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { Bau, Blatt, JOST, T, TITEL } from './bau';
import { MASS, NAME, ORDNUNG, mass, wareBauen } from './waren';

interface Reihe { ware: WarenId; x: number; brett: number; spalten: number; lagen: number; tiefe: number }
const BRETT = [1.04, 1.42, 1.73];
const LINKS: Reihe[] = [
  { ware: 'butter', x: -0.105, brett: 0, spalten: 2, lagen: 2, tiefe: 1 }, { ware: 'kaese', x: 0.235, brett: 0, spalten: 1, lagen: 2, tiefe: 1 },
  { ware: 'fleisch', x: -0.135, brett: 1, spalten: 1, lagen: 2, tiefe: 1 }, { ware: 'kaffee', x: 0.19, brett: 1, spalten: 2, lagen: 1, tiefe: 1 },
  { ware: 'tee', x: 0.02, brett: 2, spalten: 3, lagen: 1, tiefe: 1 },
];
const RECHTS: Reihe[] = [
  { ware: 'schnaps', x: 0.0, brett: 0, spalten: 2, lagen: 1, tiefe: 1 }, { ware: 'wein', x: 0.275, brett: 0, spalten: 2, lagen: 1, tiefe: 1 },
  { ware: 'zigaretten', x: -0.15, brett: 1, spalten: 1, lagen: 3, tiefe: 1 }, { ware: 'parfuem', x: 0.18, brett: 1, spalten: 3, lagen: 1, tiefe: 1 },
  { ware: 'schokolade', x: -0.02, brett: 2, spalten: 2, lagen: 4, tiefe: 1 },
];
export interface Auslage { ware: WarenId; stuecke: Object3D[]; federn: Feder[]; ruhe: Vector3[]; hitze: Mesh; schild: Mesh; heben: Feder; vorrat: number; endlich: boolean; gruppe: Group; seite: number }

/** Zwei Regale neben der Öffnung, zum Spieler gedreht. */
export class Regale {
  readonly wurzel = new Group(); readonly auslagen = new Map<WarenId, Auslage>();
  constructor(stil: 'holz' | 'blech' | 'draht', klein: boolean, vorrat: (w: WarenId) => number | null) {
    for (const seite of [-1, 1]) {
      const g = new Group(); g.position.set(seite * 1.265, 0, 0.0); g.rotation.y = -seite * 0.42; this.wurzel.add(g);
      const b = new Bau(); const br = 0.84, tf = 0.27, farbe = stil === 'holz' ? tinte(0) : stil === 'blech' ? tinte(0) : tinte(0.95);
      if (stil === 'draht') {
        for (const x of [-br / 2, br / 2]) for (const z of [-0.12, 0.12]) b.rolle(0.012, 0.012, 2.1, x, 1.05, z, farbe, { seg: 8 });
        for (const y of BRETT) { for (let i = 0; i < 6; i++) b.kasten(br, 0.01, 0.008, 0, y - 0.006, -0.12 + i * 0.048, farbe); b.kasten(br, 0.045, 0.012, 0, y - 0.03, 0.137, tinte(0)); }
        b.kasten(br, 1.2, 0.01, 0, 1.5, -0.14, tinte(0));
      } else {
        for (const x of [-br / 2, br / 2]) b.kasten(0.035, 2.12, tf, x, 1.06, 0, stil === 'holz' ? tinte(0.9, 0, 0.9) : farbe, { fase: 0.01 });
        for (const y of BRETT) b.kasten(br, 0.03, tf, 0, y - 0.015, 0, farbe, { fase: 0.006 }).kasten(br, 0.05, 0.012, 0, y - 0.03, tf / 2 + 0.002, stil === 'holz' ? tinte(0) : tinte(0, 0, 0.95));
        b.kasten(br, 0.05, tf, 0, 2.06, 0, farbe, { fase: 0.01 }); b.kasten(br, 1.2, 0.012, 0, 1.5, -tf / 2, tinte(0.96));
        if (stil === 'blech') for (let i = 0; i < 12; i++) b.kasten(0.004, 0.02, 0.006, br / 2 * (i % 2 ? 1 : -1), 1 + i * 0.09, tf / 2 + 0.002, tinte(0.95));
      }
      b.kasten(br, 0.9, tf, 0, 0.45, 0, tinte(0.95)); g.add(b.fertig({ linie: 0.28 + seite * 0.04 }));
      for (const r of seite < 0 ? LINKS : RECHTS) this.reihe(g, r, klein, vorrat(r.ware), seite);
    }
  }
  private reihe(g: Group, r: Reihe, klein: boolean, vorrat: number | null, seite: number) {
    const [b, h, t] = mass(r.ware, klein), gr = new Group(); g.add(gr);
    const k = klein ? 1.18 : 1; const spalten = klein && MASS[r.ware][0] < 0.25 ? r.spalten + (r.spalten < 3 ? 1 : 0) : r.spalten; const y0 = BRETT[r.brett];
    const a: Auslage = { ware: r.ware, stuecke: [], federn: [], ruhe: [], heben: new Feder(0, 0, 260, 20), vorrat: vorrat ?? 999, endlich: vorrat !== null, gruppe: gr, seite, hitze: null!, schild: null! };
    const zahl = Math.min(spalten * r.lagen, vorrat ?? 99);
    for (let i = 0; i < zahl; i++) {
      const s = i % spalten, l = Math.floor(i / spalten); const o = wareBauen(r.ware, klein);
      const p = new Vector3(r.x + (s - (spalten - 1) / 2) * (b * k + 0.012), y0 + l * h, 0.045 - l * 0.012); o.position.copy(p); o.rotation.y = ((i * 7) % 5 - 2) * 0.02; o.userData.dreh = o.rotation.y;
      a.stuecke.push(o); a.ruhe.push(p); a.federn.push(new Feder(1, 1, 300, 19)); gr.add(o);
    }
    const B = Math.max(0.24, spalten * (b + 0.012) + 0.03), H = Math.max(0.2, r.lagen * h + 0.1);
    a.hitze = new Mesh(new BoxGeometry(B, H, 0.24), new MeshBasicMaterial({ visible: false })); a.hitze.position.set(r.x, y0 + H / 2 - 0.05, 0.05); gr.add(a.hitze);
    const nr = (ORDNUNG.indexOf(r.ware) + 1) % 10;
    a.schild = new Blatt(400, 92).zeichne((c, bb, hh) => {
      c.strokeStyle = T.petrol; c.lineWidth = 4; c.strokeRect(4, 4, bb - 8, hh - 8); c.fillStyle = T.petrol; c.fillRect(0, 0, 74, hh);
      c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = T.papier; c.font = `600 60px ${JOST}`; c.fillText(String(nr), 38, hh / 2 + 4);
      c.fillStyle = T.petrol; c.font = `56px ${TITEL}`; const n = NAME[r.ware]; const br = c.measureText(n).width; if (br > 300) c.font = `${Math.floor(56 * 300 / br)}px ${TITEL}`; c.fillText(n, 236, hh / 2 + 3);
    }).tafel(0.27, 0.062, { schatten: 0.1 });
    a.schild.position.set(r.x, y0 - 0.034, 0.15); a.schild.rotation.x = -0.12; gr.add(a.schild); this.auslagen.set(r.ware, a);
  }
  /** oberstes sichtbares Stück; null, wenn das Fach leer ist */
  nimm(w: WarenId): { ort: Vector3; dreh: Quaternion } | null {
    const a = this.auslagen.get(w)!; if (a.vorrat <= 0) return null; a.vorrat--;
    let i = a.stuecke.length - 1; while (i > 0 && a.federn[i].ziel < 0.5) i--;
    const o = a.stuecke[i]; const ort = o.getWorldPosition(new Vector3()), dreh = o.getWorldQuaternion(new Quaternion());
    a.federn[i].wert = 0; a.federn[i].ziel = 0; o.userData.nach = a.vorrat >= a.stuecke.length ? 0.9 : Infinity; return { ort, dreh };
  }
  zurueck(w: WarenId) { const a = this.auslagen.get(w)!; a.vorrat++; const i = a.federn.findIndex((f) => f.ziel < 0.5); if (i >= 0) { a.federn[i].ziel = 1; a.federn[i].wert = 0.8; } }
  ort(w: WarenId) { const a = this.auslagen.get(w)!; const i = a.federn.findIndex((f) => f.ziel < 0.5); return a.gruppe.localToWorld((a.ruhe[Math.max(0, i)] ?? a.hitze.position).clone()); }
  ruettel(v: number) { for (const a of this.auslagen.values()) a.federn.forEach((f, i) => f.stoss(v * (i % 2 ? -1 : 1))); }
  tick(dt: number, zeit: number, klirr: number) {
    for (const a of this.auslagen.values()) {
      const h = a.heben.tick(dt);
      a.stuecke.forEach((o, i) => {
        const f = a.federn[i]; if (f.ziel < 0.5 && o.userData.nach !== Infinity) { o.userData.nach -= dt; if (o.userData.nach <= 0) f.ziel = 1; }
        const v = f.tick(dt); o.visible = v > 0.05; o.scale.setScalar(Math.max(0.01, v) * (o.userData.gr ??= o.scale.x || 1));
        const vorn = i === a.stuecke.length - 1 ? 1 : 0.35; o.position.copy(a.ruhe[i]); o.position.z += h * 0.03 * vorn; o.position.y += h * 0.02 * vorn;
        o.rotation.z = Math.sin(zeit * 31 + i * 2.3) * klirr * 0.03; o.rotation.y = o.userData.dreh + h * 0.12 * vorn;
      });
      a.schild.position.z = 0.15 + h * 0.008; a.schild.rotation.z = Math.sin(zeit * 9) * h * 0.02;
    }
  }
}
