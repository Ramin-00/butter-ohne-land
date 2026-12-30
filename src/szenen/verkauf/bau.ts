import { BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, Euler, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, PlaneGeometry, Quaternion, TubeGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tintenMaterial } from '../../kern/material';

export interface Lage { fase?: number; rx?: number; ry?: number; rz?: number; seg?: number }

/** Sammelt feste Teile und verschmilzt sie zu einem einzigen Netz (ein Zeichenaufruf). x,y,z = Mitte. */
export class Bau {
  private teile: BufferGeometry[] = [];
  dazu(g: BufferGeometry, farbe: Color, x = 0, y = 0, z = 0, o: Lage = {}) {
    const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose();
    n.deleteAttribute('uv');
    n.applyMatrix4(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new Vector3(1, 1, 1)));
    const zahl = n.attributes.position.count, f = new Float32Array(zahl * 3);
    for (let i = 0; i < zahl; i++) { f[i * 3] = farbe.r; f[i * 3 + 1] = farbe.g; f[i * 3 + 2] = farbe.b; }
    n.setAttribute('color', new Float32BufferAttribute(f, 3)); this.teile.push(n); return this;
  }
  kasten(b: number, h: number, t: number, x: number, y: number, z: number, farbe: Color, o: Lage = {}) {
    return this.dazu(o.fase ? new RoundedBoxGeometry(b, h, t, o.seg ?? 2, Math.min(o.fase, b / 2.01, h / 2.01, t / 2.01)) : new BoxGeometry(b, h, t), farbe, x, y, z, o);
  }
  rolle(oben: number, unten: number, h: number, x: number, y: number, z: number, farbe: Color, o: Lage = {}) { return this.dazu(new CylinderGeometry(oben, unten, h, o.seg ?? 20), farbe, x, y, z, o); }
  rohr(punkte: [number, number, number][], r: number, farbe: Color, seg = 40) {
    return this.dazu(new TubeGeometry(new CatmullRomCurve3(punkte.map((p) => new Vector3(...p)), false, 'catmullrom', 0.08), seg, r, 10), farbe);
  }
  fertig(o: { linie?: number; schatten?: number; wirft?: boolean; doppelt?: boolean } = {}): Mesh {
    const m = new Mesh(mergeGeometries(this.teile)!, tintenMaterial({ vertexfarben: true, linie: o.linie, schatten: o.schatten, doppelt: o.doppelt }));
    this.teile.forEach((t) => t.dispose()); this.teile = [];
    m.castShadow = o.wirft ?? true; m.receiveShadow = true; return m;
  }
}

/** Farben auf dem Zeichenblatt: Kanäle sind Platten (r = Petrol, g = Butter, b = Rot), Schwarz = Papier. */
export const T = { papier: '#000', petrol: '#ff0000', halb: '#6a0000', zart: '#2c0000', butter: '#00ff00', rot: '#0000ff', dunkelrot: '#b000ff' } as const;
export type Stift = CanvasRenderingContext2D;

/** Bedrucktes Blatt: Zeichenfläche als Plattentextur. */
export class Blatt {
  readonly ctx: Stift; readonly tex: CanvasTexture; private c: HTMLCanvasElement;
  constructor(readonly b: number, readonly h: number) {
    this.c = document.createElement('canvas'); this.c.width = b; this.c.height = h; this.ctx = this.c.getContext('2d')!;
    this.tex = new CanvasTexture(this.c); this.tex.colorSpace = NoColorSpace; this.tex.anisotropy = 8; this.tex.minFilter = LinearMipmapLinearFilter; this.tex.magFilter = LinearFilter;
  }
  zeichne(fn: (c: Stift, b: number, h: number) => void, leeren = true) {
    const c = this.ctx; c.save(); if (leeren) { c.fillStyle = T.papier; c.fillRect(0, 0, this.b, this.h); } fn(c, this.b, this.h); c.restore(); this.tex.needsUpdate = true; return this;
  }
  tafel(breite: number, hoehe: number, o: { schatten?: number; linie?: number; doppelt?: boolean; seg?: number; leuchtet?: boolean } = {}): Mesh {
    const m = new Mesh(new PlaneGeometry(breite, hoehe, 1, o.seg ?? 1), tintenMaterial({ karte: this.tex, schatten: o.schatten ?? 0.35, linie: o.linie, doppelt: o.doppelt, leuchtet: o.leuchtet }));
    m.receiveShadow = true; m.addEventListener('removed', () => this.tex.dispose()); return m;
  }
}
export const HAND = "'Playwrite DE Grund'", AMT = "'Courier Prime'", TITEL = "'Caprasimo'", JOST = "'Jost Variable'";
export const schriftenLaden = () => Promise.all([HAND, AMT, TITEL, JOST].map((s) => document.fonts.load(`24px ${s}`))).catch(() => {});

const EINER = ['', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
export function zahlwort(n: number): string {
  if (n >= 100) { const h = Math.floor(n / 100); return (h === 1 ? 'ein' : EINER[h]) + 'hundert' + (n % 100 ? zahlwort(n % 100) : ''); }
  if (n < 20) return EINER[n] || 'null';
  const e = n % 10; return (e ? (e === 1 ? 'ein' : EINER[e]) + 'und' : '') + ZEHNER[Math.floor(n / 10)];
}
