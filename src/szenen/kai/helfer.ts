import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ExtrudeGeometry, Matrix3, Matrix4, Mesh, type MeshLambertMaterial, NoColorSpace,
  type Object3D, RepeatWrapping, Shape, SRGBColorSpace, type Texture, Vector3,
} from 'three';
import { tintenMaterial, type TintenOptionen } from '../../kern/material';
import { tinte } from '../../kern/farben';

/** Druckmaterial, das die Linien-ID je Eckpunkt trägt (Attribut aLinie). So behalten zusammengebackene Teile ihre Trennlinien. */
export function linienMaterial(o: TintenOptionen = {}): MeshLambertMaterial {
  const m = tintenMaterial({ vertexfarben: true, doppelt: true, linie: 0.5, ...o });
  const alt = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    alt.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLinie; varying float vLinie;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLinie=aLinie;');
    s.fragmentShader = s.fragmentShader.replace('uniform float uSchatten', 'varying float vLinie; uniform float uSchatten').replace('vec4(druck, uLinie)', 'vec4(druck, vLinie)');
  };
  m.customProgramCacheKey = () => 'tinte-linie';
  return m;
}

/** Backt beliebig viele (auch verschachtelte) Objekte zu EINEM Netz. Farbe und Linien-ID landen in den Eckpunkten. */
export function backe(objekte: Object3D[], o: TintenOptionen & { ohneSchatten?: boolean } = {}): Mesh {
  const teile: { g: BufferGeometry; m: Matrix4; f: Color | null; l: number }[] = []; let nv = 0, ni = 0;
  for (const w of objekte) {
    w.updateMatrixWorld(true);
    w.traverse((x) => {
      const n = x as Mesh; if (!n.isMesh || !n.visible) return;
      const mat = n.material as MeshLambertMaterial;
      teile.push({ g: n.geometry, m: n.matrixWorld, f: mat.vertexColors && n.geometry.attributes.color ? null : mat.color ?? new Color(), l: mat.userData.u?.uLinie.value ?? 0.5 });
      const p = n.geometry.attributes.position.count; nv += p; ni += n.geometry.index?.count ?? p;
    });
  }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), F = new Float32Array(nv * 3), L = new Float32Array(nv), I = new Uint32Array(ni);
  const v = new Vector3(), nm = new Matrix3(); let a = 0, b = 0;
  for (const { g, m, f, l } of teile) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (a + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3);
      if (f) f.toArray(F, (a + i) * 3); else { F[(a + i) * 3] = c.getX(i); F[(a + i) * 3 + 1] = c.getY(i); F[(a + i) * 3 + 2] = c.getZ(i); }
      L[a + i] = l;
    }
    const spiegel = m.determinant() < 0; const x = g.index, k = x?.count ?? p.count;
    for (let i = 0; i < k; i++) { const j = spiegel ? i - (i % 3) + [0, 2, 1][i % 3] : i; I[b + i] = a + (x ? x.getX(j) : j); }
    a += p.count; b += k;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(N, 3)); g.setAttribute('color', new BufferAttribute(F, 3)); g.setAttribute('aLinie', new BufferAttribute(L, 1)); g.setIndex(new BufferAttribute(I, 1));
  const netz = new Mesh(g, linienMaterial(o)); netz.castShadow = !o.ohneSchatten; netz.receiveShadow = true; return netz;
}

/** Quader mit Ursprung unten mittig */
export function kasten(b: number, h: number, t: number, f: Color, x = 0, y = 0, z = 0, o: TintenOptionen = {}): Mesh {
  const g = new BoxGeometry(b, h, t); g.translate(0, h / 2, 0); const m = new Mesh(g, tintenMaterial({ farbe: f, ...o })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}
export function netz(g: BufferGeometry, f: Color, o: TintenOptionen = {}): Mesh { const m = new Mesh(g, tintenMaterial({ farbe: f, ...o })); m.castShadow = m.receiveShadow = true; return m; }

/** Leinwand, deren RGB direkt als Plattendeckung gelesen wird: fillStyle = platte(p,y,r) */
export const platte = (p: number, y = 0, r = 0) => `rgb(${Math.round(p * 255)},${Math.round(y * 255)},${Math.round(r * 255)})`;
export function leinwand(b: number, h: number, male: (g: CanvasRenderingContext2D, b: number, h: number) => void, kachel?: [number, number]): Texture {
  const c = document.createElement('canvas'); c.width = b; c.height = h; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, b, h); male(g, b, h);
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.anisotropy = 8; if (kachel) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...kachel); } return t;
}
void SRGBColorSpace;
/** Schriftzug gesperrt, bis die lokalen Schriften da sind */
export const schriftenDa = () => Promise.race([Promise.all(['24px Caprasimo', '24px "Courier Prime"', 'bold 24px "Courier Prime"', '24px "Jost Variable"', '24px "Playwrite DE Grund"'].map((f) => document.fonts.load(f))), new Promise((ok) => setTimeout(ok, 1500))]);

export function flaeche(punkte: [number, number][], tiefe: number, fase = 0): BufferGeometry {
  const s = new Shape(); punkte.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  return new ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: fase > 0, bevelSize: fase, bevelThickness: fase, bevelSegments: 1 });
}
export { tinte };
