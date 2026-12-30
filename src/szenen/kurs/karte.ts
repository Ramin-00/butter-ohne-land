import { BufferAttribute, BufferGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, ShapeUtils, SphereGeometry, Vector2, Vector3, type Object3D, type Texture } from 'three';
import type { Jahr } from '../../daten/typen';
import { DK_BLATT, KARTE, LAND, LOLLAND, ORTE, UFER_WEST } from '../../daten/kueste';
import { wuerfel } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { Kielwasser, Meer, rissZacke } from '../../kern/meer';
import { alsTextur, bogenDruck, landDruck, leinwand, PETROL, schriftSee } from './drucksachen';
import { holeFeld, RISS, X0, X1, Z0, Z1, type P } from './feld';
import { Bau, D, dampfer, haus, passat, RT, segler, W } from './formen';

const H1 = 0.026, H2 = 0.040, H3 = 0.054, KLIFF = 0.078;
export const SEE_Y = 0.006;
const uvVon = (x: number, z: number): [number, number] => [(x - X0) / (X1 - X0), 1 - (z - Z0) / (Z1 - Z0)];

function relief(poly: P[], y0: number, y1: number, oben: MeshMat, seite: MeshMat): Object3D {
  const c = poly.map((p) => new Vector2(...p)); if (ShapeUtils.isClockWise(c)) { c.reverse(); }
  const g = new BufferGeometry(), pos: number[] = [], uv: number[] = [];
  for (const [a, b, d] of ShapeUtils.triangulateShape(c, [])) for (const i of [a, d, b]) { pos.push(c[i].x, y1, c[i].y); uv.push(...uvVon(c[i].x, c[i].y)); }
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals();
  const s = waende(c.map((v, i) => [[v.x, v.y], [c[(i + 1) % c.length].x, c[(i + 1) % c.length].y]] as [P, P]), y0, y1);
  const gr = new Group(); const o = new Mesh(g, oben), w = new Mesh(s, seite); o.castShadow = o.receiveShadow = w.receiveShadow = true; gr.add(o, w); return gr;
}
type MeshMat = ReturnType<typeof tintenMaterial>;
function waende(seg: [P, P][], y0: number, y1: number) {
  const pos: number[] = [], uv: number[] = []; let s = 0;
  for (const [a, b] of seg) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]); const u0 = s / 0.2, u1 = (s + l) / 0.2; uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); s += l; }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return g;
}
/** ersetzt die gerade Schnittkante am Riss durch eine gerissene */
const gerissen = (p: P[], z: number, f: (x: number) => number): P[] => p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; if (Math.abs(a[1] - z) > 1e-4 || Math.abs(b[1] - z) > 1e-4) return [Math.abs(a[1] - z) < 1e-4 ? [a[0], f(a[0])] as P : a]; const n = Math.ceil(Math.abs(b[0] - a[0]) / 0.012); return Array.from({ length: n }, (_, k) => { const x = a[0] + ((b[0] - a[0]) * k) / n; return [x, f(x)] as P; }); });

interface Moewe { gr: Group; fl: Mesh[]; schatten: Mesh; phase: number; mitte: P; r: number; flucht: number; v: Vector3; ziel: Object3D }
interface Boot { o: Object3D; spur: Kielwasser; mitte: P; rx: number; rz: number; w: number; phase: number; dreh: number }

/** Die gedruckte Seekarte mit allem, was darauf lebt. */
export class Karte {
  readonly gruppe = new Group(); readonly meer: Meer; readonly feld = holeFeld();
  readonly moewen: Moewe[] = []; private boote: Boot[] = []; private strahl: Mesh<PlaneGeometry, ShaderMaterial>; readonly flagge: Mesh; private texturen: Texture[] = [];
  readonly blatt: Mesh;
  constructor(jahr: Jahr, seegang: number) {
    const rand = 0.085, merk = (t: Texture) => (this.texturen.push(t), t);
    this.blatt = new Mesh(new PlaneGeometry(X1 - X0 + rand * 2, Z1 - Z0 + rand * 2).rotateX(-Math.PI / 2), tintenMaterial({ karte: merk(bogenDruck(rand)), linie: 0.15 })); this.blatt.receiveShadow = true; this.blatt.castShadow = true; this.gruppe.add(this.blatt);
    this.meer = new Meer({ groesse: [X1 - X0, Z1 - Z0], seegang, segmente: 120, massstab: 0.012, reihe: 0.030, linie: 0.5, karte: { feld: merk(this.feld.textur()), schrift: merk(schriftSee(jahr)), rahmen: [X0, Z0, X1 - X0, Z1 - Z0], riss: RISS } });
    this.meer.objekt.position.y = SEE_Y; this.gruppe.add(this.meer.objekt);

    // --- Land als geschichtetes Relief
    const druck = tintenMaterial({ karte: merk(landDruck(jahr)), linie: 0.25, schatten: 0.8 }), seite = tintenMaterial({ farbe: tinte(0.05), linie: 0.25, doppelt: true });
    const hg = leinwand(256, 64); hg.strokeStyle = PETROL; const z = wuerfel(5); for (let i = 0; i < 44; i++) { hg.lineWidth = 1.5 + z() * 2.5; const x = i * 5.9; hg.beginPath(); hg.moveTo(x, 0); hg.lineTo(x + (z() - 0.5) * 5, 24 + z() * 40); hg.stroke(); }
    const ht = merk(alsTextur(hg)); ht.wrapS = 1000; const kliff = tintenMaterial({ karte: ht, linie: 0.25, doppelt: true, schatten: 0.5 });
    this.gruppe.add(relief(gerissen(LAND, KARTE.z0, (x) => KARTE.z0 + rissZacke(x) + 0.003), 0, H1, druck, seite), relief(LOLLAND, 0, H1, druck, seite));
    const nx = this.feld.nx, wolk = (x: number, y: number) => 0.035 * Math.sin(x * 9 + 1) * Math.cos(y * 7.3) + 0.02 * Math.sin(x * 21 + y * 17);
    for (const [wert, y0, y1] of [[0.085, H1, H2], [0.165, H2, H3]]) {
      const pos: number[] = [], uv: number[] = []; const f = (i: number, j: number) => { const x = X0 + i * 0.01, y = Z0 + j * 0.01; if (y < RISS[0] + 0.03 && y > RISS[1] - 0.03) return -1; return -this.feld.ufer[j * nx + i] + wolk(x, y); };
      const seg = this.feld.hoehenlinie(f, wert, (p) => { for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i + 1], p[i]]) { pos.push(q[0], y1, q[1]); uv.push(...uvVon(...q)); } });
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); const nn = new Float32Array(pos.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new BufferAttribute(nn, 3));
      const o = new Mesh(g, druck), w = new Mesh(waende(seg, y0, y1), seite); o.receiveShadow = o.castShadow = true; this.gruppe.add(o, w);
    }
    // Brodtener Steilufer
    const nah = (q: P) => UFER_WEST.reduce((b, p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); return d < b[1] ? [i, d] : b; }, [0, 9])[0]; const st = UFER_WEST.slice(nah(ORTE.steilA), nah(ORTE.steilB) + 1);
    const inn = st.map((p, i): P => { const e = 0.02, gx = this.feld.lies(this.feld.ufer, p[0] - e, p[1]) - this.feld.lies(this.feld.ufer, p[0] + e, p[1]), gz = this.feld.lies(this.feld.ufer, p[0], p[1] - e) - this.feld.lies(this.feld.ufer, p[0], p[1] + e), n = Math.hypot(gx, gz) || 1, t = Math.sin((i / (st.length - 1)) * Math.PI) * 0.085 + 0.004; return [p[0] + (gx / n) * t, p[1] + (gz / n) * t]; });
    this.gruppe.add(relief([...st.map((p, i): P => [p[0] + (inn[i][0] - p[0]) * 0.06, p[1] + (inn[i][1] - p[1]) * 0.06]), ...inn.reverse()], H1, KLIFF, druck, kliff));

    // --- Orte
    const hg_ = haus(), orte: [P, number, number][] = [[ORTE.travemuende, 0.085, 26], [[ORTE.travemuende[0] + 0.07, ORTE.travemuende[1] + 0.03], 0.06, 14], [ORTE.niendorf, 0.06, 12], [ORTE.timmendorf, 0.06, 9], [ORTE.scharbeutz, 0.05, 7], [ORTE.haffkrug, 0.035, 5], [ORTE.neustadt, 0.07, 15], [ORTE.pelzerhaken, 0.03, 4], [ORTE.boltenhagen, 0.05, 7], [[ORTE.priwall[0] + 0.06, ORTE.priwall[1] - 0.09], 0.03, 5], [[ORTE.roedby[0] - 0.01, ORTE.roedby[1] - 0.10], 0.06, 9]];
    const inst = new InstancedMesh(hg_, tintenMaterial({ vertexfarben: true, doppelt: true, linie: 0.8 }), 140); let n = 0; const mm = new Matrix4(), belegt: P[] = [];
    for (const [p, r, zahl] of orte) for (let i = 0, v = 0; i < zahl && v < 400; v++) { const a = z() * 6.3, q = Math.sqrt(z()) * r, x = p[0] + Math.cos(a) * q * 1.3, y = p[1] + Math.sin(a) * q; const d = -this.feld.lies(this.feld.ufer, x, y); if (d < 0.018 || belegt.some((b) => Math.hypot(b[0] - x, b[1] - y) < 0.027)) continue; belegt.push([x, y]); const s = 0.019 + z() * 0.007; mm.makeRotationY((z() - 0.5) * 0.9).scale(new Vector3(s, s * (0.9 + z() * 0.4), s)).setPosition(x, this.hoehe(x, y), y); inst.setMatrixAt(n++, mm); i++; }
    inst.count = n; inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; this.gruppe.add(inst);
    // Wahrzeichen: Alter Leuchtturm, Maritim-Hochhaus (mit dem Leuchtfeuer), St. Lorenz, Molen, Anleger
    const b = new Bau(), lt = ORTE.leuchtturm, h = this.hoehe(...lt); b.rohr(0.016, 0.012, 0.10, lt[0], h, lt[1], RT).rohr(0.017, 0.017, 0.006, lt[0], h + 0.10, lt[1], W).rohr(0.009, 0.009, 0.02, lt[0], h + 0.106, lt[1], D).kegel(0.014, 0.014, lt[0], h + 0.126, lt[1], RT);
    const ma: P = [lt[0] - 0.045, lt[1] - 0.035]; b.kasten(0.034, 0.17, 0.022, ma[0], H1, ma[1], W); for (let i = 0; i < 9; i++) b.kasten(0.0345, 0.006, 0.0225, ma[0], H1 + 0.016 + i * 0.0165, ma[1], D); b.kasten(0.07, 0.022, 0.04, ma[0] - 0.02, H1, ma[1] + 0.006, W).rohr(0.008, 0.008, 0.012, ma[0], H1 + 0.17, ma[1], D, 8);
    const ki: P = [ORTE.travemuende[0] + 0.02, ORTE.travemuende[1] + 0.02]; b.kasten(0.016, 0.055, 0.016, ki[0], H1, ki[1], RT).kegel(0.013, 0.06, ki[0], H1 + 0.055, ki[1], D, 4).kasten(0.035, 0.03, 0.018, ki[0] + 0.024, H1, ki[1], RT);
    for (const [x0, z0, x1, z1] of [[-0.482, 0.905, -0.428, 0.893], [-0.462, 0.990, -0.415, 0.962]]) { const l = Math.hypot(x1 - x0, z1 - z0); b.kasten(l, 0.018, 0.009, (x0 + x1) / 2, 0, (z0 + z1) / 2, W, -Math.atan2(z1 - z0, x1 - x0)); b.rohr(0.006, 0.005, 0.03, x1, 0.018, z1, z0 < 0.95 ? RT : W, 8); }
    const r = ORTE.roedby; b.kasten(0.008, 0.016, 0.06, r[0] - 0.045, 0, r[1] + 0.012, W).kasten(0.008, 0.016, 0.06, r[0] + 0.05, 0, r[1] + 0.018, W).rohr(0.006, 0.005, 0.03, r[0] - 0.10, 0, r[1] - 0.016, D, 8).rohr(0.006, 0.005, 0.03, r[0] + 0.105, 0, r[1] + 0.014, D, 8).rohr(0.002, 0.002, 0.13, r[0] - 0.045, 0.016, r[1] - 0.012, D, 5);
    this.gruppe.add(b.mesh(0.7));
    const pa = passat(); pa.scale.setScalar(0.055); pa.position.set(ORTE.passat[0] - 0.022, 0.006, ORTE.passat[1] - 0.018); pa.rotation.y = 0.42; this.gruppe.add(pa);
    // Danebrog
    const fg = leinwand(74, 56, 'rgb(0,0,255)'); fg.fillStyle = 'rgb(0,0,0)'; fg.fillRect(24, 0, 8, 56); fg.fillRect(0, 24, 74, 8); this.flagge = new Mesh(new PlaneGeometry(0.075, 0.052, 8, 1).translate(0.0375, 0, 0), tintenMaterial({ karte: merk(alsTextur(fg)), doppelt: true, linie: 0.9 })); this.flagge.position.set(r[0] - 0.045, 0.118, r[1] - 0.012); this.gruppe.add(this.flagge);
    // Leuchtfeuer: seit 1972 oben auf dem Maritim-Hochhaus, der Alte Leuchtturm ist dunkel. Strahlen wie im Holzschnitt
    this.strahl = new Mesh(new PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new ShaderMaterial({ side: DoubleSide, uniforms: { uAn: { value: 0 }, uW: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 v; uniform float uAn,uW; void main(){ float r=length(v), a=atan(v.y,v.x)-uW; a=atan(sin(a),cos(a)); float s=abs(fract(a*14.)-.5); if(r>uAn||r<.05||abs(a)>.42||s>.24*(1.-r)+.02) discard; gl_FragColor=vec4(0.,0.,0.,.5); }' })); this.strahl.position.set(ma[0], H1 + 0.182, ma[1]); this.gruppe.add(this.strahl);

    // --- Boote: 1981 ist Hochbetrieb
    const zahl = jahr === 1981 ? 7 : jahr === 1976 ? 4 : jahr === 1978 || jahr >= 1999 ? 1 : jahr === 1985 ? 1 : 3;
    const bahnen: [number, number, number, number, number, 0 | 1][] = [[0.42, 0.10, 0.34, 0.12, 0.055, 0], [-0.75, 0.36, 0.13, 0.10, 0.10, 1], [-0.62, -0.14, 0.16, 0.05, 0.09, 1], [0.86, -0.12, 0.24, 0.26, -0.045, 0], [-0.22, 0.02, 0.22, 0.24, -0.05, 0], [0.55, -0.42, 0.36, 0.13, 0.05, 0], [-0.86, 0.12, 0.07, 0.12, -0.09, 1]];
    bahnen.slice(0, zahl).forEach(([x, y, rx, rz, w, art], i) => { const o = art ? segler() : dampfer(); o.scale.setScalar(art ? 0.062 : 0.075); const spur = new Kielwasser(art ? 0.10 : 0.17, 0.05, 0.013, 20); this.gruppe.add(o, spur.objekt); this.boote.push({ o, spur, mitte: [x, y], rx, rz, w, phase: i * 2.1, dreh: i * 0.7 }); });

    // --- Möwen
    const fluegel = new BufferGeometry(); fluegel.setAttribute('position', new BufferAttribute(new Float32Array([-0.013, 0, 0, 0.015, 0, 0, 0.004, 0.012, 0.036, -0.013, 0, 0, 0.004, 0.012, 0.036, -0.008, 0.012, 0.036, -0.008, 0.012, 0.036, 0.004, 0.012, 0.036, -0.012, 0.004, 0.078]), 3)); fluegel.computeVertexNormals();
    const weiss = tintenMaterial({ farbe: tinte(0), doppelt: true, linie: 0.95, schatten: 0.4 }), dunkel = tintenMaterial({ farbe: tinte(1), linie: 0.25, leuchtet: true, doppelt: true });
    for (let i = 0; i < (jahr >= 1999 ? 1 : 3); i++) {
      const gr = new Group(), l = new Mesh(fluegel, weiss), re = new Mesh(fluegel, weiss); re.scale.z = -1; const k = new Bau(); k.kasten(0.042, 0.009, 0.010, 0, -0.004, 0, W).kasten(0.008, 0.005, 0.005, 0.024, -0.002, 0, RT); const ziel = new Mesh(new SphereGeometry(0.075, 6, 4), tintenMaterial()); ziel.visible = false; gr.add(l, re, k.mesh(0.95), ziel);
      const sg = new BufferGeometry(); sg.setAttribute('position', new BufferAttribute(new Float32Array([0.013, 0, 0, -0.012, 0, 0, -0.004, 0, 0.034, -0.004, 0, 0.034, -0.012, 0, 0, -0.018, 0, 0.072, 0.013, 0, 0, -0.004, 0, -0.034, -0.012, 0, 0, -0.004, 0, -0.034, -0.018, 0, -0.072, -0.012, 0, 0]), 3)); sg.computeVertexNormals(); const s = new Mesh(sg, dunkel); this.gruppe.add(gr, s); this.moewen.push({ gr, fl: [l, re], schatten: s, phase: i * 2.3, mitte: [[-0.75, 0.60], [-0.1, 0.55], [-0.95, -0.3]][i] as P, r: [0.26, 0.4, 0.22][i], flucht: 0, v: new Vector3(), ziel });
    }
  }
  /** Geländehöhe */
  hoehe(x: number, z: number) { const d = -this.feld.lies(this.feld.ufer, x, z); if (d < 0) return SEE_Y; const w = 0.035 * Math.sin(x * 9 + 1) * Math.cos(z * 7.3) + 0.02 * Math.sin(x * 21 + z * 17); return d + w > 0.165 ? H3 : d + w > 0.085 ? H2 : H1; }
  scheuche(m: Moewe) { m.flucht = 6; m.v.set((Math.sin(m.phase * 7) > 0 ? 1 : -1) * 0.7, 0.45, -0.6); }
  tick(dt: number, zeit: number) {
    this.meer.tick(zeit);
    const t = (zeit % 3.4) / 3.4; const u = this.strahl.material.uniforms; const an = t < 0.13 ? t / 0.13 : t < 0.24 ? 1 : 0; u.uAn.value = an * 0.95; u.uW.value = 0.75; this.strahl.visible = an > 0;
    const fp = this.flagge.geometry.attributes.position as BufferAttribute; for (let i = 0; i < fp.count; i++) { const x = fp.getX(i); fp.setZ(i, Math.sin(x * 70 - zeit * 7) * x * 0.14); } fp.needsUpdate = true;
    for (const b of this.boote) { const a = zeit * b.w * 1.4 + b.phase, c = Math.cos(b.dreh), s = Math.sin(b.dreh); const lx = Math.cos(a) * b.rx, lz = Math.sin(a) * b.rz; const x = b.mitte[0] + lx * c - lz * s, z = b.mitte[1] + lx * s + lz * c; const dx = -Math.sin(a) * b.rx * Math.sign(b.w), dz = Math.cos(a) * b.rz * Math.sign(b.w); b.o.position.set(x, SEE_Y + 0.001 + this.meer.hoehe(x, z), z); b.o.rotation.set(Math.sin(zeit * 1.7 + b.phase) * 0.06, Math.atan2(-(dx * s + dz * c), dx * c - dz * s), Math.sin(zeit * 1.3 + b.phase) * 0.05); b.spur.spur(x, z); }
    for (const m of this.moewen) {
      if (m.flucht > 0) { m.flucht -= dt; if (m.flucht > 1.5) m.gr.position.addScaledVector(m.v, dt * 1.6); else if (m.flucht + dt > 1.5) m.gr.position.set(m.mitte[0] - 2.4, 0.9, m.mitte[1] - 1.2); }
      const a = zeit * 0.32 + m.phase, zx = m.mitte[0] + Math.cos(a) * m.r + Math.sin(a * 0.37) * 0.2, zz = m.mitte[1] + Math.sin(a) * m.r * 0.7, zy = 0.30 + Math.sin(a * 1.7) * 0.05; const p = m.gr.position;
      if (m.flucht <= 1.5) { const k = 1 - Math.exp(-dt * (m.flucht > 0 ? 1.4 : 8)); p.lerp(new Vector3(zx, zy, zz), p.lengthSq() ? k : 1); }
      const r = m.flucht > 1.5 ? Math.atan2(-m.v.z, m.v.x) : Math.atan2(-Math.cos(a) * 0.7, -Math.sin(a)); m.gr.rotation.set(0.18, r, 0); const f = m.flucht > 0 ? Math.sin(zeit * 21) * 0.75 : Math.sin(zeit * 6 + m.phase) * 0.3 * Math.max(0, Math.sin(zeit * 0.7 + m.phase)) + 0.08; m.fl[0].rotation.x = -f; m.fl[1].rotation.x = f;
      m.schatten.position.set(p.x + p.y * 0.35, this.hoehe(p.x + p.y * 0.35, p.z + p.y * 0.2) + 0.008, p.z + p.y * 0.2); m.schatten.rotation.y = r; m.schatten.visible = m.flucht <= 1.5;
    }
  }
  entsorgen() { this.meer.entsorgen(); this.texturen.forEach((t) => t.dispose()); }
}
