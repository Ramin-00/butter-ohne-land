/** BROT UND BUTTER: Brotscheibe mit echtem Höhenfeld. Das Messer ist ein Rakel mit Vorrat: es nimmt mit, was zu hoch steht, und legt ab, was fehlt. */
import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Group, type Mesh, Shape, Vector2 } from 'three';
import { klemm, wuerfel } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { deck, leinwand, netz } from './kram';

export const BREIT = 0.19, TIEF = 0.142, DICK = 0.015;
const NX = 136, NZ = 102, DX = BREIT / (NX - 1), DZ = TIEF / (NZ - 1);
export const KLINGE = 0.078, FAECHER = 26;

export class Brotscheibe {
  readonly gruppe = new Group();
  /** Butterhöhe in m je Zelle */
  readonly h = new Float32Array(NX * NZ);
  private innen = new Uint8Array(NX * NZ); private zellen = 0; private bisse: { x: number; z: number; r: number }[] = [];
  private brot: Mesh; private butter: Mesh; private pos: BufferAttribute; private far: BufferAttribute; private rand: number[] = []; private krume; private saat: number;
  schmutzig = false;
  constructor(saat = 1) {
    this.saat = saat; const z = wuerfel(saat * 77 + 5); for (let i = 0; i < 5; i++) this.rand.push((z() - 0.5) * 0.02);
    this.krume = leinwand(512, 384, (g) => {
      const zz = wuerfel(saat * 13); g.fillStyle = deck(0, 0, 0.0); g.fillRect(0, 0, 512, 384); g.fillStyle = deck(0.85, 0, 0.6);
      for (let i = 0; i < 130; i++) { const r = 1.2 + Math.pow(zz(), 4) * 6; g.beginPath(); g.ellipse(zz() * 512, zz() * 384, r, r * (0.5 + zz() * 0.4), zz() * 3, 0, 7); g.fill(); }
    });
    this.brot = netz(this.brotForm(), { karte: this.krume, linie: 0.42 }); this.gruppe.add(this.brot);
    const g = new BufferGeometry(); this.pos = new BufferAttribute(new Float32Array(NX * NZ * 3), 3); this.far = new BufferAttribute(new Float32Array(NX * NZ * 3), 3); const nor = new Float32Array(NX * NZ * 3); for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
    g.setAttribute('position', this.pos); g.setAttribute('color', this.far); g.setAttribute('normal', new BufferAttribute(nor, 3)); const ix: number[] = []; for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; ix.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); } g.setIndex(ix);
    this.butter = netz(g, { vertexfarben: true, linie: 0.78, schatten: 0.35 }, [0, DICK, 0]); this.butter.castShadow = false; this.gruppe.add(this.butter);
    this.maske(); this.zeichnen(true);
  }
  /** Radius des Umrisses in Richtung w: Kastenbrot, oben gewölbt */
  private radius(w: number): number {
    const c = Math.cos(w), s = Math.sin(w), a = BREIT / 2 - 0.004, b = TIEF / 2 - 0.004, n = s > 0 ? 4.2 : 2.7;
    let r = Math.pow(Math.pow(Math.abs(c) / a, n) + Math.pow(Math.abs(s) / b, n), -1 / n); r *= 1 + this.rand[0] * Math.sin(w * 2 + 1) + this.rand[1] * Math.sin(w * 3) + this.rand[2] * Math.sin(w * 5 + 2) * 0.6;
    for (const q of this.bisse) { const p = c * q.x + s * q.z, d = p * p - (q.x * q.x + q.z * q.z - q.r * q.r); if (d > 0) { const t = p - Math.sqrt(d); if (t > 0.004 && t < r) r = t; } }
    return r;
  }
  private drin(x: number, z: number) { return Math.hypot(x, z) < this.radius(Math.atan2(z, x)); }
  private brotForm(): BufferGeometry {
    const p: Vector2[] = []; for (let i = 0; i < 150; i++) { const w = (i / 150) * Math.PI * 2, r = this.radius(w) - 0.002; p.push(new Vector2(Math.cos(w) * r, -Math.sin(w) * r)); }
    const g = new ExtrudeGeometry(new Shape(p.reverse()), { depth: DICK - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 1 }); g.rotateX(-Math.PI / 2); g.translate(0, 0.002, 0);
    const P = g.attributes.position as BufferAttribute, N = g.attributes.normal as BufferAttribute, U = g.attributes.uv as BufferAttribute, f = new Float32Array(P.count * 3); void f;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / BREIT + 0.5, 0.5 - P.getZ(i) / TIEF);
    // Kruste als Eckfarbe: Seiten braun, Schnittfläche hell
    const farbe = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), seite = Math.abs(N.getY(i)) < 0.8, biss = this.bisse.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 0.004); const k = seite && !biss; farbe[i * 3] = k ? 0.75 : 0; farbe[i * 3 + 2] = k ? 0.9 : 0; } g.setAttribute('color', new BufferAttribute(farbe, 3));
    return g;
  }
  private kruste: Mesh | null = null;
  private maske() { this.zellen = 0; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = (i / (NX - 1) - 0.5) * BREIT, z = (j / (NZ - 1) - 0.5) * TIEF; const d = this.drin(x * 1.035, z * 1.045) ? 1 : 0; this.innen[j * NX + i] = d; this.zellen += d; }
    // Kruste als eigener Ring, damit Karte und Farbe sich nicht mischen
    if (this.kruste) { this.gruppe.remove(this.kruste); this.kruste.geometry.dispose(); }
    const g = this.brotForm(), n = g.index ? g.toNonIndexed() : g.clone(), c = n.attributes.color, p = n.attributes.position; const pos: number[] = [], nor: number[] = []; for (let i = 0; i < p.count; i += 3) if (c.getX(i) + c.getX(i + 1) + c.getX(i + 2) > 1.4) for (let k = 0; k < 3; k++) { pos.push(p.getX(i + k) * 1.004, p.getY(i + k), p.getZ(i + k) * 1.004); nor.push(n.attributes.normal.getX(i + k), n.attributes.normal.getY(i + k), n.attributes.normal.getZ(i + k)); }
    const kg = new BufferGeometry(); kg.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); kg.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); this.kruste = netz(kg, { farbe: tinte(0.6, 0, 0.9), linie: 0.42 }); this.gruppe.add(this.kruste); g.dispose(); n.dispose();
  }
  /** Anteil der bestrichenen Fläche */
  get deckung() { let n = 0; for (let i = 0; i < this.h.length; i++) if (this.innen[i] && this.h[i] > 0.00035) n++; return n / Math.max(1, this.zellen); }
  get mittlereDicke() { let s = 0; for (let i = 0; i < this.h.length; i++) if (this.innen[i]) s += this.h[i]; return s / Math.max(1, this.zellen); }
  /**
   * Ein kleiner Zug des Messers. (x,z) Klingenmitte, (kx,kz) Richtung der Klinge, vorrat: Volumen je Klingenabschnitt, profil: Riefen der Klinge.
   * Liefert die bewegte Menge (für Klang und Widerstand).
   */
  zug(x: number, z: number, kx: number, kz: number, vorrat: Float32Array, profil: Float32Array, voll: number, druck = 1): number {
    const halb = KLINGE / 2, w = 0.0026, A = DX * DZ; let bewegt = 0;
    const i0 = Math.max(0, Math.floor(((x - halb) / BREIT + 0.5) * (NX - 1))), i1 = Math.min(NX - 1, Math.ceil(((x + halb) / BREIT + 0.5) * (NX - 1))), j0 = Math.max(0, Math.floor(((z - halb) / TIEF + 0.5) * (NZ - 1))), j1 = Math.min(NZ - 1, Math.ceil(((z + halb) / TIEF + 0.5) * (NZ - 1)));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const c = j * NX + i; if (!this.innen[c]) continue;
      const dx = (i / (NX - 1) - 0.5) * BREIT - x, dz = (j / (NZ - 1) - 0.5) * TIEF - z, s = dx * kx + dz * kz, q = Math.abs(dx * -kz + dz * kx); if (q > w || Math.abs(s) > halb) continue;
      const u = (s / KLINGE + 0.5) * (FAECHER - 1), b = Math.min(FAECHER - 2, Math.floor(u)), f = u - b, v = vorrat[b] * (1 - f) + vorrat[b + 1] * f, r = profil[b] * (1 - f) + profil[b + 1] * f;
      const soll = (0.0005 + 0.0034 * Math.pow(klemm(v / voll), 0.75)) * (0.62 + 0.76 * r) * druck, h = this.h[c];
      if (h > soll) { const weg = (h - soll) * 0.55; this.h[c] -= weg; vorrat[b] += weg * A * (1 - f); vorrat[b + 1] += weg * A * f; bewegt += weg * A; }
      else { const dazu = Math.min(soll - h, (v * 0.5) / A) * 0.8; if (dazu > 0) { this.h[c] += dazu; vorrat[b] = Math.max(0, vorrat[b] - dazu * A * (1 - f)); vorrat[b + 1] = Math.max(0, vorrat[b + 1] - dazu * A * f); bewegt += dazu * A; } }
    }
    if (bewegt) this.schmutzig = true; return bewegt;
  }
  /** Höhenfeld ins Netz übertragen: Relief als Rasterschatten in die Eckfarbe gebacken */
  zeichnen(sofort = false) {
    if (!this.schmutzig && !sofort) return; this.schmutzig = false; const h = this.h, P = this.pos.array as Float32Array, F = this.far.array as Float32Array;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = j * NX + i, da = this.innen[c] && h[c] > 0.0002, H = da ? h[c] : 0;
      P[c * 3] = (i / (NX - 1) - 0.5) * BREIT; P[c * 3 + 1] = da ? H + 0.0004 : -0.0012; P[c * 3 + 2] = (j / (NZ - 1) - 0.5) * TIEF;
      const l = i > 0 ? h[c - 1] : H, r = i < NX - 1 ? h[c + 1] : H, o = j > 0 ? h[c - NX] : H, u = j < NZ - 1 ? h[c + NX] : H; const steil = ((r - l) / DX) * 0.55 + ((u - o) / DZ) * -0.95;
      F[c * 3] = klemm(-steil * 1.5 - 0.06, 0, 0.62); F[c * 3 + 1] = 1; F[c * 3 + 2] = klemm(-steil * 0.5 - 0.05, 0, 0.3);
    }
    // nur Zellen zeichnen, auf denen Butter liegt
    const ix = this.butter.geometry.index!, I = ix.array as Uint16Array; let n = 0; const da = (c: number) => this.innen[c] && h[c] > 0.0002;
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; if (da(a) || da(a + 1) || da(a + NX) || da(a + NX + 1)) { I[n++] = a; I[n++] = a + NX; I[n++] = a + 1; I[n++] = a + 1; I[n++] = a + NX; I[n++] = a + NX + 1; } }
    ix.needsUpdate = true; this.butter.geometry.setDrawRange(0, n); this.butter.visible = n > 0;
    this.pos.needsUpdate = this.far.needsUpdate = true; this.butter.geometry.computeBoundingSphere();
  }
  beiss(x: number, z: number, r = 0.026) {
    for (const [dx, dz, k] of [[0, 0, 1], [0.6, 0.35, 0.62], [-0.6, 0.35, 0.62]]) this.bisse.push({ x: x + dx * r, z: z + dz * r, r: r * k });
    this.maske(); const g = this.brotForm(); this.brot.geometry.dispose(); this.brot.geometry = g; this.zeichnen(true);
  }
  /** Schnittkrume verdeckt nichts: Trefferfläche für den Zeiger */
  get flaeche() { return this.brot; }
}
