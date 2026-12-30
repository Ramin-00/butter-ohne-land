import { Group, type Object3D, Vector3 } from 'three';
import { klemm, wuerfel } from '../../kern/bewegung';
import { type FigurArt, neueFigur } from '../land/sprechszene';

/** MENGE: Leute im Hintergrund, die Wege ablaufen. Figuren werden wiederverwendet, weil ihr Bau rechnet. */
export interface Person { f: FigurArt; name: string; weg: Vector3[]; tempo: number; warten: number; tempoJetzt: number; ziel: Vector3 | null; amEnde: 'weg' | 'bleibt'; fertig?: () => void; saat: number }
export const GAESTE = Array.from({ length: 16 }, (_, i) => `gast_${String(i + 1).padStart(2, '0')}`);

export class Menge {
  readonly gruppe = new Group(); readonly leute: Person[] = []; private lager: { name: string; f: FigurArt }[] = []; private z: () => number; private nr = 0;
  constructor(readonly max: number, saat: number, private namen = GAESTE) { this.z = wuerfel(saat); }
  /** Figuren vorab bauen, damit sie im Spiel nicht ruckeln */
  vorrat(n: number) { const p: Person[] = []; for (let i = 0; i < n; i++) { const x = this.neu([new Vector3(0, -50, 0)]); if (x) p.push(x); } for (const x of p) this.entferne(x); }
  neu(weg: Vector3[], o: { name?: string; tempo?: number; dreh?: number; amEnde?: 'weg' | 'bleibt'; sitzt?: boolean; fertig?: () => void } = {}): Person | null {
    if (this.leute.length >= this.max) return null;
    const name = o.name ?? this.namen[(this.nr++ * 5 + 2) % this.namen.length]; let i = this.lager.findIndex((x) => x.name === name); if (i < 0 && !o.name && this.lager.length) i = 0;
    const l = i >= 0 ? this.lager.splice(i, 1)[0] : { name, f: neueFigur(name) }; const f = l.f; f.objekt.visible = true; f.objekt.position.copy(weg[0]); f.setz(!!o.sitzt); f.blick(null); this.gruppe.add(f.objekt);
    f.objekt.rotation.y = o.dreh ?? (weg[1] ? Math.atan2(weg[1].x - weg[0].x, weg[1].z - weg[0].z) : 0);
    const p: Person = { f, name: l.name, weg: weg.slice(1), tempo: o.tempo ?? 0.95 + this.z() * 0.35, warten: 0, tempoJetzt: 0, ziel: null, amEnde: o.amEnde ?? 'weg', fertig: o.fertig, saat: this.z() }; this.leute.push(p); return p;
  }
  entferne(p: Person) { const i = this.leute.indexOf(p); if (i < 0) return; this.leute.splice(i, 1); this.gruppe.remove(p.f.objekt); this.lager.push({ name: p.name, f: p.f }); }
  winken(anteil = 1, zu?: Vector3) { for (const p of this.leute) if (p.saat < anteil) { if (zu) p.f.blick(zu); void p.f.geste('winken'); } }
  naechste(o: Object3D) { return this.leute.find((p) => p.f.objekt === o); }
  tick(dt: number, zeit: number) {
    for (const p of [...this.leute]) {
      p.f.tick(dt, zeit); if (p.warten > 0) { p.warten -= dt; continue; }
      const z = p.weg[0], o = p.f.objekt.position; if (!z) continue;
      const dx = z.x - o.x, dz = z.z - o.z, d = Math.hypot(dx, dz), letzter = p.weg.length === 1;
      if (d < (letzter ? 0.05 : 0.28)) { p.weg.shift(); p.ziel = null; if (letzter) { const f = p.fertig; f?.(); if (!p.weg.length && p.amEnde === 'weg') this.entferne(p); } continue; }
      // Abstand zur Person davor
      let frei = 1; for (const q of this.leute) if (q !== p && q.weg.length) { const a = q.f.objekt.position.x - o.x, b = q.f.objekt.position.z - o.z, e = Math.hypot(a, b); if (e < 0.95 && a * dx + b * dz > 0.45 * e * d && q.saat > 0) frei = Math.min(frei, klemm((e - 0.35) / 0.5, 0.15)); }
      const t = p.tempo * (frei > 0.8 ? 1 : frei > 0.45 ? 0.6 : 0.25);
      if (p.ziel !== z || p.tempoJetzt !== t) { p.ziel = z; p.tempoJetzt = t; void p.f.gehe(z, t); }
      if (d > 0.01) o.y += (z.y - o.y) * Math.min(1, (t * dt) / d);
    }
  }
}
