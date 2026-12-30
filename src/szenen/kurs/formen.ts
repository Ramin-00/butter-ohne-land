import { BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, type Object3D, type Texture } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { hatModell, modell } from '../../modelle/modelle';

/** Kleinteile zusammenfassen: Geometrie einfärben, verschieben, verschmelzen */
export class Bau {
  private teile: BufferGeometry[] = [];
  dazu(g: BufferGeometry, f: Color, m = new Matrix4()) { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); const c = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = f.r; c[i + 1] = f.g; c[i + 2] = f.b; } n.setAttribute('color', new BufferAttribute(c, 3)); n.applyMatrix4(m); this.teile.push(n); return this; }
  kasten(b: number, h: number, t: number, x: number, y: number, z: number, f: Color, dreh = 0) { return this.dazu(new BoxGeometry(b, h, t), f, new Matrix4().makeRotationY(dreh).setPosition(x, y + h / 2, z)); }
  rohr(r0: number, r1: number, h: number, x: number, y: number, z: number, f: Color, n = 14) { return this.dazu(new CylinderGeometry(r1, r0, h, n), f, new Matrix4().makeTranslation(x, y + h / 2, z)); }
  kegel(r: number, h: number, x: number, y: number, z: number, f: Color, n = 14) { return this.dazu(new ConeGeometry(r, h, n), f, new Matrix4().makeTranslation(x, y + h / 2, z)); }
  /** Prisma aus einem Umriss in XZ */
  prisma(p: [number, number][], y0: number, y1: number, f: Color, unten = 1) {
    const v: number[] = []; const n = p.length; const a = (i: number) => [p[i % n][0] * unten, y0, p[i % n][1] * unten], b = (i: number) => [p[i % n][0], y1, p[i % n][1]];
    for (let i = 0; i < n; i++) { v.push(...a(i), ...a(i + 1), ...b(i + 1), ...a(i), ...b(i + 1), ...b(i)); if (i > 0 && i < n - 1) v.push(...b(0), ...b(i), ...b(i + 1)); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3)); g.computeVertexNormals(); return this.dazu(g, f);
  }
  geometrie() { return mergeGeometries(this.teile)!; }
  mesh(linie?: number) { const m = new Mesh(this.geometrie(), tintenMaterial({ vertexfarben: true, doppelt: true, linie })); m.castShadow = m.receiveShadow = true; return m; }
}
export const W = tinte(0), D = tinte(0.95), RT = tinte(0, 0, 1), G = tinte(0.5);
const rumpf = (l: number, b: number): [number, number][] => [[-l / 2, -b * 0.36], [-l * 0.44, -b / 2], [l * 0.2, -b / 2], [l * 0.38, -b * 0.3], [l / 2, 0], [l * 0.38, b * 0.3], [l * 0.2, b / 2], [-l * 0.44, b / 2], [-l / 2, b * 0.36]];

/** Kartenmodell der Goldbutt, 2 lang, Bug +X */
export function goldbutt(): Object3D {
  if (hatModell('goldbutt_klein')) return modell('goldbutt_klein', [2, 0.8, 0.5]);
  const b = new Bau();
  b.prisma(rumpf(1.9, 0.46), 0, 0.10, tinte(0.9, 0, 1), 0.92).prisma(rumpf(2, 0.5), 0.10, 0.34, W, 0.95);
  b.kasten(1.25, 0.17, 0.4, -0.12, 0.34, 0, W).kasten(0.8, 0.15, 0.34, -0.12, 0.51, 0, W).kasten(0.24, 0.15, 0.38, 0.26, 0.66, 0, W);
  for (let i = 0; i < 9; i++) b.kasten(0.075, 0.07, 0.42, -0.66 + i * 0.135, 0.39, 0, D); for (let i = 0; i < 5; i++) b.kasten(0.08, 0.06, 0.36, -0.44 + i * 0.13, 0.555, 0, D); b.kasten(0.05, 0.07, 0.34, 0.37, 0.71, 0, D);
  b.rohr(0.12, 0.10, 0.30, -0.2, 0.66, 0, RT).rohr(0.104, 0.10, 0.06, -0.2, 0.94, 0, D).rohr(0.015, 0.01, 0.42, 0.24, 0.8, 0, D, 6).rohr(0.012, 0.012, 0.3, 0.84, 0.34, 0, D, 6);
  const g = new Group(); g.add(b.mesh(0.7)); return g;
}
export function passat() { const b = new Bau(); b.prisma(rumpf(2, 0.26), 0, 0.10, tinte(0.9, 0, 1), 0.9).prisma(rumpf(2.05, 0.27), 0.10, 0.16, W).prisma(rumpf(2.1, 0.28), 0.16, 0.24, D); for (const x of [-0.72, -0.24, 0.24, 0.66]) { b.rohr(0.022, 0.012, 1.05, x, 0.2, 0, D, 6); for (const [h, w] of [[0.48, 0.56], [0.74, 0.44], [0.98, 0.32]]) b.kasten(0.02, 0.02, w, x + 0.02, h, 0, D, 0.5); } return b.mesh(0.3); }
export function haus() { const b = new Bau(); b.kasten(1, 0.62, 0.8, 0, 0, 0, W); const g = new BufferGeometry(); const v = [[-0.56, 0.6, 0.48], [0.56, 0.6, 0.48], [0.56, 1.12, 0], [-0.56, 1.12, 0], [-0.56, 0.6, -0.48], [0.56, 0.6, -0.48]]; const t = [0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2, 1, 5, 2, 4, 0, 3]; g.setAttribute('position', new BufferAttribute(new Float32Array(t.flatMap((i) => v[i])), 3)); g.computeVertexNormals(); return b.dazu(g, RT).geometrie(); }
export function dampfer() { const b = new Bau(); b.prisma(rumpf(1, 0.26), 0, 0.12, D).kasten(0.5, 0.11, 0.18, -0.08, 0.12, 0, W).kasten(0.2, 0.08, 0.15, 0.02, 0.23, 0, W).rohr(0.05, 0.045, 0.15, -0.14, 0.22, 0, RT, 8); return b.mesh(0.62); }
export function segler() { const b = new Bau(); b.prisma(rumpf(0.7, 0.18), 0, 0.08, W).rohr(0.01, 0.008, 0.85, 0.02, 0.08, 0, D, 5); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0.12, 0, -0.34, 0.14, 0.07, 0, 0.88, 0, 0.04, 0.8, 0, 0.32, 0.1, 0.05, 0.04, 0.14, 0]), 3)); g.computeVertexNormals(); return b.dazu(g, W).mesh(0.34); }

/** Druck auf Untergrund: nur die eingefärbten Stellen eines Bildes */
export function abzug(t: Texture, b: number, h: number, linie = 0.5) {
  const m = new Mesh(new PlaneGeometry(b, h).rotateX(-Math.PI / 2), new ShaderMaterial({ side: DoubleSide, uniforms: { t: { value: t }, uLinie: { value: linie }, uAn: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 vU; uniform sampler2D t; uniform float uLinie,uAn; void main(){ vec3 c=texture2D(t,vU).rgb*uAn; if(max(c.r,max(c.g,c.b))<.4) discard; gl_FragColor=vec4(step(.4,c),uLinie); }' })); return m;
}
