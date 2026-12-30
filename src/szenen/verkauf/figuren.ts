import { CapsuleGeometry, Color, CylinderGeometry, Group, Mesh, type Object3D, SphereGeometry, Vector3 } from 'three';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { klemm, wuerfel } from '../../kern/bewegung';

/** Was der Verkauf von einer Figur braucht. Echte Figuren kommen aus src/modelle/figur.ts, die Attrappe springt nur ein, wenn sie fehlen. */
export interface FigurArt {
  objekt: Object3D; kopf: Object3D; hoehe: number;
  tick(dt: number, zeit: number): void; blick(v: Vector3 | null): void; geste(name: string): void;
  gehe(zu: Vector3, tempo: number, blickrichtung?: number): Promise<void>; setz(b: boolean): void; sprich(b: boolean): void; beule(b: boolean): void;
  /** Weltort der Tasche */ tasche(): Vector3; entsorgen(): void;
}
type Roh = FigurArt & { haende: { links: Object3D; rechts: Object3D }; spec: { links?: string; rechts?: string }; f?: Record<string, { ziel: number }>; entsorgen(): void; sofort(): void };
type Modul = { Figur: new (b: unknown) => Roh; FIGUREN: Record<string, unknown> };
const quelle = import.meta.glob('../../modelle/figur.ts') as unknown as Record<string, () => Promise<Modul>>;
let modul: Modul | null = null;
export async function figurenLaden() { try { modul ??= (await Object.values(quelle)[0]?.()) ?? null; } catch (e) { console.warn('Figuren nicht ladbar, Attrappen', e); } }

export function figurBauen(name: string, saat: number): FigurArt {
  if (modul) {
    const namen = Object.keys(modul.FIGUREN), gaeste = namen.filter((n) => n.startsWith('gast_'));
    const b = modul.FIGUREN[name] ?? modul.FIGUREN[gaeste[saat % gaeste.length]]; if (b) return new Echte(new modul.Figur(b));
  }
  return new Attrappe(saat);
}
const UEBERSETZT: Record<string, string> = { greifen: 'reichen' };
class Echte implements FigurArt {
  objekt: Object3D; kopf: Object3D; hoehe: number; private neig = 0;
  constructor(private r: Roh) { this.objekt = r.objekt; this.kopf = r.kopf; this.hoehe = r.hoehe; }
  tick(dt: number, zeit: number) { if (this.neig > 0) { this.neig -= dt; const k = this.r.f; if (k?.kopfZ) { k.kopfZ.ziel = this.neig > 0 ? 0.36 : 0; k.braue.ziel = this.neig > 0 ? 0.7 : 0; } } this.r.tick(dt, zeit); }
  blick(v: Vector3 | null) { this.r.blick(v); } gehe(zu: Vector3, t: number, b?: number) { return this.r.gehe(zu, t, b); } setz(b: boolean) { this.r.setz(b); this.r.sofort(); } sprich(b: boolean) { this.r.sprich(b); } beule(b: boolean) { this.r.beule(b); }
  /** 'neigen' (Kopf schief, fragend) gibt es nur hier */
  geste(n: string) { if (n === 'neigen') { this.neig = 1.1; return; } this.neig = 0; void this.r.geste(UEBERSETZT[n] ?? n); }
  tasche() { const s = this.r.spec, h = /tasche|korb|netz|beutel/.test(s.rechts ?? '') ? this.r.haende.rechts : this.r.haende.links; return h.getWorldPosition(new Vector3()).add(new Vector3(0, -0.12, 0.05)); }
  entsorgen() { this.r.entsorgen(); }
}

class Attrappe implements FigurArt {
  objekt = new Group(); kopf = new Group(); hoehe = 1.7; private weg: { zu: Vector3; tempo: number; dreh?: number; ok: () => void } | null = null; private rumpf: Mesh; private arme: Mesh[] = []; private b: Mesh; private v = 0; private ziel: Vector3 | null = null; private g = 0; private gName = ''; private redet = false; private phase: number;
  constructor(saat: number) {
    const w = wuerfel(saat * 977 + 5); this.phase = w() * 9;
    const mantel = [tinte(0.95), tinte(0.1), tinte(0.9, 0, 0.9), tinte(0, 0, 0.95), tinte(0.6)][saat % 5];
    const M = (f: Color) => tintenMaterial({ farbe: f });
    this.rumpf = new Mesh(new CapsuleGeometry(0.21, 0.55, 6, 16), M(mantel)); this.rumpf.position.y = 0.98; this.rumpf.scale.z = 0.78;
    const beine = new Mesh(new CylinderGeometry(0.13, 0.1, 0.62, 12), M(tinte(0.95))); beine.position.y = 0.32;
    for (const s of [-1, 1]) { const a = new Mesh(new CapsuleGeometry(0.06, 0.42, 4, 10), M(mantel)); a.geometry.translate(0, -0.22, 0); a.position.set(s * 0.25, 1.28, 0); a.rotation.z = s * 0.12; this.arme.push(a); this.objekt.add(a); }
    this.kopf.position.y = 1.52; const k = new Mesh(new SphereGeometry(0.135, 20, 16), M(tinte(0))); k.scale.y = 1.12; this.kopf.add(k);
    const haar = new Mesh(new SphereGeometry(0.15, 18, 12, 0, 7, 0, 1.5), M(w() > 0.5 ? tinte(0.95) : tinte(0, 0, 0.9))); haar.position.y = 0.03; haar.rotation.x = -0.35; this.kopf.add(haar);
    for (const s of [-1, 1]) { const o = new Mesh(new SphereGeometry(0.014, 8, 6), M(tinte(1))); o.position.set(s * 0.05, 0.01, 0.13); this.kopf.add(o); }
    const nase = new Mesh(new SphereGeometry(0.024, 8, 6), M(tinte(0, 0, 0.3))); nase.position.set(0, -0.02, 0.145); this.kopf.add(nase);
    this.b = new Mesh(new SphereGeometry(0.11, 12, 10), M(mantel)); this.b.position.set(0.12, 0.98, 0.16); this.b.visible = false;
    this.objekt.add(this.rumpf, beine, this.kopf, this.b); this.objekt.traverse((o) => { (o as Mesh).castShadow = true; });
  }
  blick(v: Vector3 | null) { this.ziel = v ? v.clone() : null; } geste(n: string) { this.g = 1; this.gName = n; } gehe(zu: Vector3, tempo: number, dreh?: number) { this.weg?.ok(); return new Promise<void>((ok) => { this.weg = { zu: zu.clone(), tempo, dreh, ok }; }); } tasche() { return this.objekt.localToWorld(new Vector3(-0.3, 0.75, 0.16)); } entsorgen() {} setz(b: boolean) { this.objekt.position.y = b ? -0.35 : 0; } sprich(b: boolean) { this.redet = b; } beule(b: boolean) { this.b.visible = b; }
  tick(dt: number, t: number) {
    const w = this.weg, p = this.objekt.position; this.v = 0;
    if (w) { const dx = w.zu.x - p.x, dz = w.zu.z - p.z, d = Math.hypot(dx, dz), soll = d > 0.03 ? Math.atan2(dx, dz) : w.dreh ?? this.objekt.rotation.y, ab = Math.atan2(Math.sin(soll - this.objekt.rotation.y), Math.cos(soll - this.objekt.rotation.y)); this.objekt.rotation.y += ab * Math.min(1, dt * 7); if (d > 0.012) { const v = Math.min(d, w.tempo * dt); p.x += dx / d * v; p.z += dz / d * v; this.v = 1; } else if (Math.abs(ab) < 0.05) { this.weg = null; w.ok(); } }
    const s = Math.sin(t * 8 + this.phase) * klemm(this.v); this.rumpf.position.y = 0.98 + Math.abs(s) * 0.03 + Math.sin(t * 1.6 + this.phase) * 0.004; this.arme[0].rotation.x = s * 0.6; this.arme[1].rotation.x = -s * 0.6;
    let rx = 0, ry = 0, rz = 0; if (this.ziel) { const l = this.objekt.worldToLocal(this.ziel.clone()).sub(this.kopf.position); ry = klemm(Math.atan2(l.x, l.z), -1.1, 1.1); rx = klemm(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.5, 0.7); }
    this.g = Math.max(0, this.g - dt * 1.3); const g = Math.sin((1 - this.g) * 14) * this.g; if (this.gName === 'nicken') rx += g * 0.35; else if (this.gName === 'schuetteln') ry += g * 0.4; else if (this.gName === 'neigen') rz = Math.sin(this.g * 3.1) * 0.35; else this.arme[1].rotation.x -= Math.sin(this.g * 3.1) * 1.2;
    if (this.redet) rx += Math.sin(t * 17) * 0.05; const k = 1 - Math.exp(-dt * 9); this.kopf.rotation.x += (rx - this.kopf.rotation.x) * k; this.kopf.rotation.y += (ry - this.kopf.rotation.y) * k; this.kopf.rotation.z += (rz - this.kopf.rotation.z) * k;
  }
}
