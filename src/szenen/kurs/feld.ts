import { ClampToEdgeWrapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from 'three';
import { DK_BLATT, KARTE, LAND, LOLLAND, LOLLAND_UFER, UFER_OST, UFER_WEST } from '../../daten/kueste';
export type P = [number, number];

/** Blatt: ganzer bedruckter Bereich */
export const X0 = KARTE.x0, X1 = KARTE.x1, Z0 = DK_BLATT.z0, Z1 = KARTE.z1;
export const RISS: [number, number] = [KARTE.z0, DK_BLATT.z1];
const S = 0.01, NX = Math.round((X1 - X0) / S) + 1, NZ = Math.round((Z1 - Z0) / S) + 1;

const strecke = (px: number, pz: number, l: P[]) => { let m = 1e9; for (let i = 1; i < l.length; i++) { const ax = l[i - 1][0], az = l[i - 1][1], dx = l[i][0] - ax, dz = l[i][1] - az; let t = ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1e-9); t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - ax - t * dx, ez = pz - az - t * dz, d = ex * ex + ez * ez; if (d < m) m = d; } return Math.sqrt(m); };
export const imPolygon = (x: number, z: number, p: P[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

/** Abstandsfelder der Bucht: Ufer, Bundesrepublik, DDR. Aus ihnen kommen Kollision, Wasserlinien und die Lage der Grenzen. */
class Feld {
  readonly nx = NX; readonly nz = NZ;
  readonly ufer = new Float32Array(NX * NZ); readonly west = new Float32Array(NX * NZ); readonly ddr = new Float32Array(NX * NZ);
  constructor() {
    // Trave und Wieken gehören nicht zur Seegrenze: erst ab der Mündung nordwärts messen
    const see = UFER_WEST.filter((p, i) => i < UFER_WEST.length && !(p[1] > 0.99 && p[0] < -0.45));
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = X0 + i * S, z = Z0 + j * S, k = j * NX + i, dkSeite = z < (RISS[0] + RISS[1]) / 2;
      const w = strecke(x, z, see), wa = strecke(x, z, UFER_WEST), o = strecke(x, z, UFER_OST);
      const d = dkSeite ? strecke(x, z, LOLLAND_UFER) : Math.min(wa, o);
      this.ufer[k] = (dkSeite ? imPolygon(x, z, LOLLAND) : imPolygon(x, z, LAND)) ? -d : d; this.west[k] = dkSeite ? 3 : w; this.ddr[k] = dkSeite ? 3 : o;
    }
    // Grenzen folgen dem Ufer nicht in jede Bucht: Feld weichzeichnen
    const g = this.west, t = new Float32Array(g.length), r = 15; for (let n = 0; n < 3; n++) for (const quer of [true, false]) { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let s = 0, m = 0; for (let k = -r; k <= r; k++) { const a = quer ? i + k : i, b = quer ? j : j + k; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const w = g[b * NX + a]; if (w === 3) continue; s += w; m++; } t[j * NX + i] = g[j * NX + i] === 3 ? 3 : s / m; } g.set(t); }
  }
  lies(a: Float32Array, x: number, z: number) {
    const u = Math.min(NX - 1.001, Math.max(0, (x - X0) / S)), v = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / S)); const i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i;
    return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + NX] * (1 - f) + a[k + NX + 1] * f) * g;
  }
  textur() {
    const d = new Uint16Array(NX * NZ * 4), h = DataUtils.toHalfFloat;
    for (let k = 0; k < NX * NZ; k++) { d[k * 4] = h(this.ufer[k]); d[k * 4 + 1] = h(this.west[k]); d[k * 4 + 2] = h(this.ddr[k]); d[k * 4 + 3] = h(1); }
    const t = new DataTexture(d, NX, NZ, RGBAFormat, HalfFloatType); t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.needsUpdate = true; return t;
  }
  /** Marschierende Quadrate. Liefert Liniensegmente der Höhenlinie `wert`, auf Wunsch auch die Füllung darüber. */
  hoehenlinie(a: (i: number, j: number) => number, wert: number, fuellung?: (poly: P[]) => void): [P, P][] {
    const seg: [P, P][] = [];
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const e: [number, number, number][] = [[i, j, a(i, j)], [i + 1, j, a(i + 1, j)], [i + 1, j + 1, a(i + 1, j + 1)], [i, j + 1, a(i, j + 1)]]; const n = e.filter((q) => q[2] >= wert).length; if (!n) continue;
      const poly: P[] = [], s: P[] = [];
      for (let k = 0; k < 4; k++) { const p = e[k], q = e[(k + 1) % 4]; if (p[2] >= wert) poly.push([X0 + p[0] * S, Z0 + p[1] * S]); if (p[2] >= wert !== q[2] >= wert) { const t = (wert - p[2]) / (q[2] - p[2]); const m: P = [X0 + (p[0] + t * (q[0] - p[0])) * S, Z0 + (p[1] + t * (q[1] - p[1])) * S]; poly.push(m); s.push(m); } }
      fuellung?.(poly); for (let k = 0; k + 1 < s.length; k += 2) seg.push([s[k], s[k + 1]]);
    }
    return seg;
  }
  gitter(a: Float32Array) { return (i: number, j: number) => a[j * NX + i]; }
  /** Grenzlinie im Abstand `wert` vom Ufer der Bundesrepublik: von Nordwest nach Südost, gleichmäßig in n Punkte geteilt */
  grenze(wert: number, n: number): P[] {
    const seg = this.hoehenlinie(this.gitter(this.west), wert).filter(([p]) => p[1] > RISS[0] + 0.012 && this.lies(this.ufer, ...p) > 0.012 && this.lies(this.ddr, ...p) > 0.03);
    const key = (p: P) => `${Math.round(p[0] * 5000)},${Math.round(p[1] * 5000)}`; const nb = new Map<string, P[]>();
    for (const [p, q] of seg) { (nb.get(key(p)) ?? nb.set(key(p), []).get(key(p))!).push(q); (nb.get(key(q)) ?? nb.set(key(q), []).get(key(q))!).push(p); }
    const weg = new Set<string>(); let best: P[] = [];
    const lauf = (s: P) => { const l = [s]; weg.add(key(s)); for (;;) { const w = nb.get(key(l[l.length - 1]))?.find((q) => !weg.has(key(q))); if (!w) return l; weg.add(key(w)); l.push(w); } };
    const enden = seg.flat().filter((p) => nb.get(key(p))!.length === 1); for (const p of enden) if (!weg.has(key(p))) { const l = lauf(p); if (l.length > best.length) best = l; }
    if (best.length < 2) return []; if (best[0][1] > best[best.length - 1][1]) best.reverse();
    return teile(glaette(best, 6), n);
  }
}
export const glaette = (l: P[], runden: number): P[] => { for (let r = 0; r < runden; r++) l = l.map((p, i) => (i === 0 || i === l.length - 1 ? p : [(l[i - 1][0] + p[0] * 2 + l[i + 1][0]) / 4, (l[i - 1][1] + p[1] * 2 + l[i + 1][1]) / 4])); return l; };
export const teile = (l: P[], n: number): P[] => { const s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const L = s[s.length - 1]; const aus: P[] = []; let k = 0; for (let i = 0; i < n; i++) { const z = (L * i) / (n - 1); while (k < l.length - 2 && s[k + 1] < z) k++; const t = (z - s[k]) / (s[k + 1] - s[k] || 1); aus.push([l[k][0] + t * (l[k + 1][0] - l[k][0]), l[k][1] + t * (l[k + 1][1] - l[k][1])]); } return aus; };
let feld: Feld | null = null;
export const holeFeld = () => (feld ??= new Feld());
export type { Feld };
