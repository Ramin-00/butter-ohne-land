import {
  Box3, BufferAttribute, BufferGeometry, type Color, type Material, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, Object3D,
  PlaneGeometry, Quaternion, SphereGeometry, type Texture, Vector2, Vector3,
} from 'three';
import { klemm, wuerfel } from '../../kern/bewegung';
import { tintenMaterial } from '../../kern/material';
import { hatModell, modell } from '../../modelle/modelle';
import type { Jahr } from '../../daten/typen';
import { backe, flaeche, kasten, leinwand, netz, platte, tinte } from './helfer';

/** Wasserspiegel unter der Kaikante (Kai = y 0, Kante = x 0, flussabwärts = -z) */
export const WASSER = -0.95;
export interface Wetterlage {
  baeume: 'laub' | 'kahl' | 'herbst'; regen: boolean; nacht: boolean; himmel: 'sommer' | 'winter' | 'sturm' | 'mai' | 'abend' | 'nacht';
  sonne: [number, number, number]; tag: number; umlicht: number; autos: number; wimpel: boolean; waesche: boolean; wind: number; kaelte: boolean;
}
export function wetterlage(jahr: Jahr, nacht: boolean): Wetterlage {
  const w: Wetterlage = { baeume: 'laub', regen: false, nacht, himmel: 'sommer', sonne: [-0.8, 0.62, 0.6], tag: 2.6, umlicht: 1.75, autos: 9, wimpel: false, waesche: true, wind: 0.5, kaelte: false };
  if (nacht) return { ...w, himmel: 'nacht', tag: 0.7, umlicht: 0.2, sonne: [-0.4, 0.8, 0.5], autos: 5, waesche: false, wind: 0.35 };
  switch (jahr) {
    case 1978: return { ...w, baeume: 'kahl', himmel: 'winter', sonne: [-0.9, 0.5, 0.5], umlicht: 1.75, tag: 2.3, waesche: false, kaelte: true, wind: 0.7 };
    case 1981: return { ...w, autos: 16, wimpel: true, wind: 0.6 };
    case 1985: return { ...w, baeume: 'herbst', regen: true, himmel: 'sturm', tag: 1.1, umlicht: 2.25, waesche: false, wind: 1.5 };
    case 1996: return { ...w, himmel: 'mai', sonne: [-0.75, 0.75, 0.5], autos: 12 };
    case 1999: return { ...w, himmel: 'abend', sonne: [-1, 0.34, 0.42], tag: 2.8, umlicht: 1.75, autos: 6, waesche: false, wind: 0.3 };
    default: return w;
  }
}

/** Kumuluswolke als ausgespartes Papier mit gedruckter Unterseite */
function wolke(g: CanvasRenderingContext2D, x: number, y: number, b: number, z: () => number, bauch: number, grund = 0) {
  const n = 5 + Math.floor(z() * 4); const kugeln: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const t = i / (n - 1); const r = b * (0.1 + 0.13 * Math.sin(t * Math.PI) + z() * 0.05); kugeln.push([x + (t - 0.5) * b * 0.9, y - r * (0.6 + z() * 0.5), r]); }
  const form = (dy: number, k: number) => { g.beginPath(); for (const [cx, cy, r] of kugeln) { g.moveTo(cx + r * k, cy + dy); g.arc(cx, cy + dy, r * k, 0, 7); } g.fill(); g.beginPath(); g.roundRect(x - b * 0.58, y - b * 0.07 + dy, b * 1.16, b * 0.08, b * 0.04); g.fill(); };
  g.save(); g.beginPath(); g.rect(x - b, y - b * 2, b * 2, b * 2 + b * 0.012); g.clip();
  g.fillStyle = platte(grund); form(0, 1);
  if (bauch) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = platte(bauch); g.beginPath(); for (const [cx, cy, r] of kugeln) { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.beginPath(); g.rect(cx - r, cy + r * 0.35, r * 2, r * 2); g.fill(); g.restore(); } }
  g.restore();
}
function himmelBild(art: Wetterlage['himmel']): Texture {
  return leinwand(4096, 1024, (g, b, h) => {
    const z = wuerfel(77); const baender = (stufen: [number, number][]) => { for (const [oben, p] of stufen) { g.fillStyle = platte(p); g.fillRect(0, oben * h, b, h); } };
    if (art === 'nacht') {
      baender([[0, 1], [0.8, 0.965], [0.93, 0.94]]);
      for (let i = 0; i < 260; i++) { const r = 0.7 + Math.pow(z(), 6) * 2.4; g.fillStyle = platte(0); g.beginPath(); g.arc(z() * b, z() * h * 0.86, r, 0, 7); g.fill(); }
      return;
    }
    if (art === 'sturm') {
      baender([[0, 0.2], [0.62, 0.13], [0.86, 0.06]]);
      for (let i = 0; i < 26; i++) wolke(g, z() * b, h * (0.42 + z() * 0.42), 380 + z() * 520, z, 0.3, 0.12 + z() * 0.12);
      return;
    }
    if (art === 'winter') { baender([[0, 0.1], [0.55, 0.06], [0.8, 0.03], [0.92, 0]]); for (let i = 0; i < 22; i++) { const x = z() * b, y = h * (0.35 + z() * 0.5), w = 300 + z() * 900; g.fillStyle = platte(z() > 0.5 ? 0 : 0.14); g.beginPath(); g.roundRect(x, y, w, 6 + z() * 16, 9); g.fill(); } return; }
    if (art === 'abend') { baender([[0, 0.34], [0.3, 0.26], [0.52, 0.18], [0.7, 0.1], [0.85, 0]]); for (let i = 0; i < 24; i++) { const x = z() * b, y = h * (0.45 + z() * 0.42), w = 260 + z() * 900; g.fillStyle = platte(i % 3 ? 0.3 : 0); g.beginPath(); g.roundRect(x, y, w, 5 + z() * 13, 9); g.fill(); } return; }
    if (art === 'mai') { baender([[0, 0.15], [0.42, 0.1], [0.68, 0.06], [0.87, 0]]); g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = z() * b, y = h * (0.2 + z() * 0.45), w = 160 + z() * 380; g.strokeStyle = platte(0); g.lineWidth = 3 + z() * 9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * 0.6, y - 12, x + w, y - 34 - z() * 40); g.stroke(); } for (let i = 0; i < 7; i++) wolke(g, z() * b, h * (0.84 + z() * 0.04), 170 + z() * 140, z, 0.1); return; }
    baender([[0, 0.13], [0.42, 0.09], [0.68, 0.05], [0.86, 0]]);
    for (let i = 0; i < 15; i++) { const y = 0.42 + (i / 15) * 0.44; wolke(g, ((i * 0.381 + 0.07) % 1) * b, h * y, 560 - i * 27, z, 0.13); }
  });
}
export function himmel(art: Wetterlage['himmel']): Mesh {
  const g = new SphereGeometry(1500, 48, 16, Math.PI * 0.95, Math.PI * 1.35, Math.PI * 0.18, Math.PI * 0.325);
  const m = new Mesh(g, tintenMaterial({ karte: himmelBild(art), leuchtet: true, doppelt: true, linie: 0.02 }));
  m.scale.x = -1; m.rotation.y = 0; m.renderOrder = -10; m.material.depthWrite = false; m.material.depthTest = false; m.frustumCulled = false; m.name = 'himmel'; return m;
}

function pflaster(): Texture {
  return leinwand(1024, 1024, (g, b, h) => {
    const z = wuerfel(4); g.lineWidth = 3.2; g.lineJoin = 'round'; const n = 20, hh = h / n;
    for (let r = 0; r < n; r++) { const m = 11, bb = b / m; for (let i = -1; i <= m; i++) { const x = (i + (r % 2) * 0.5) * bb, y = r * hh; const w = z();
      g.fillStyle = platte(w > 0.95 ? 0.16 : w > 0.88 ? 0.07 : 0); g.fillRect(x, y, bb, hh);
      g.strokeStyle = platte(0.85); g.beginPath(); if (z() > 0.3) { g.moveTo(x + 4, y + z() * 2); g.lineTo(x + bb - 6 - z() * 20, y + z() * 3); } if (z() > 0.42) { g.moveTo(x + z() * 2, y + 5); g.lineTo(x + z() * 3, y + hh - 4 - z() * 12); } g.stroke(); } }
  }, [1, 1]);
}
function baumKahl(saat: number): Object3D {
  const z = wuerfel(saat), w = new Group(); const f = tinte(1);
  const ast = (von: Vector3, r: Vector3, l: number, d: number, t: number) => {
    const g = new CylinderGeometry(d * 0.62, d, l, t > 2 ? 3 : 5, 1, true); g.translate(0, l / 2, 0); const m = netz(g, f, { linie: 0.3 }); m.position.copy(von); m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), r)); w.add(m);
    if (t >= 5) return; const e = von.clone().addScaledVector(r, l * 0.96); const n = t === 0 ? 4 : 2 + (z() > 0.6 ? 1 : 0);
    for (let i = 0; i < n; i++) { const a = z() * 6.28, k = 0.42 + z() * 0.3; ast(e, r.clone().add(new Vector3(Math.cos(a) * k, 0.12, Math.sin(a) * k)).normalize(), l * (0.6 + z() * 0.2), d * 0.6, t + 1); }
  };
  ast(new Vector3(), new Vector3(0, 1, 0), 2, 0.17, 0); return w;
}
function baumLaub(saat: number, licht: boolean): Object3D {
  if (!licht && hatModell('baum')) return modell('baum', [3, 5, 3]);
  const z = wuerfel(saat), w = new Group(); w.add(netz(new CylinderGeometry(0.11, 0.17, 2.4, 6).translate(0, 1.2, 0), tinte(1), { linie: 0.3 }));
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.95 : 0; const k = netz(new SphereGeometry(0.85 + z() * 0.4, 9, 7), tinte(licht ? 0.2 : 0.92), { linie: 0.35 }); k.position.set(Math.cos(a) * r, 3.2 + z() * 1.3, Math.sin(a) * r); w.add(k); }
  return w;
}

/** Vorderreihe, Straße, Kai, Ferne. Alles Unbewegte in wenigen Netzen. */
export function kulisse(jahr: Jahr, w: Wetterlage): Group {
  const alles = new Group(), z = wuerfel(1200 + 7); alles.add(himmel(w.himmel));
  // ── Boden ──
  const stein = pflaster(); stein.repeat.set(15 / 2.6, 460 / 2.6);
  const boden = new Mesh(new PlaneGeometry(13.2, 460).rotateX(-Math.PI / 2), tintenMaterial({ karte: stein, linie: 0.12, farbe: tinte(1, 1, 1) })); boden.position.set(-7.4, 0, -190); boden.receiveShadow = true; alles.add(boden);
  const fest: Object3D[] = [];
  fest.push(kasten(6.6, 0.02, 460, tinte(w.nacht ? 0.3 : 0.1), -17.4, -0.02, -190, { linie: 0.2 })); // Fahrbahn
  fest.push(kasten(5, 0.14, 460, tinte(0), -23.1, -0.02, -190, { linie: 0.28 })); // Gehweg
  for (let i = 0; i < 70; i++) fest.push(kasten(0.8, 0.16, 2.94, tinte(0.04), -0.4, -0.02, 28 - i * 3, { linie: 0.4 + (i % 2) * 0.1 })); // Granitkante
  fest.push(kasten(0.6, 1.9, 460, tinte(0.86), -0.34, -2, -190, { linie: 0.6 })); // Kaimauer
  for (let i = 0; i < 16; i++) fest.push(kasten(0.34, 1.9, 0.34, tinte(1), 0.12, -2, 18 - i * 7, { linie: 0.7 })); // Reibhölzer
  for (let i = 0; i < 40; i++) fest.push(kasten(0.14, 0.012, 1.6, tinte(1), -17.4, 0, 20 - i * 6, { linie: 0.8 })); // Mittelstrich
  const bodenNetz = backe(fest); bodenNetz.castShadow = false; alles.add(bodenNetz);

  // ── Häuser ──
  const arten = ['haus_b', 'haus_a', 'haus_d', 'haus_c', 'haus_f', 'haus_e'], nah: Object3D[] = [], fern: Object3D[] = []; let s = 13;
  for (let i = 0; s > -300; i++) {
    const h = modell(arten[(i * 5 + Math.floor(i / 6)) % 6], [7, 9, 8], tinte(i % 3 ? 0 : 0.2, 0, i % 3 ? 0 : 1)); const br = 7.05;
    if (i === 6) s -= 2.6; // Gasse mit Wäsche
    h.position.set(-28.6, 0.1, s - br / 2); h.rotation.y = Math.PI / 2; h.scale.set(1, 0.94 + z() * 0.14, 1); s -= br; (i < 15 ? nah : fern).push(h);
  }
  alles.add(backe(nah)); const f = backe(fern, { ohneSchatten: true }); alles.add(f);

  // ── Ferne: Hügel hinter den Dächern, Priwall, Türme ──
  const ferne: Object3D[] = [];
  const saum = (x0: number, z0: number, x1: number, z1: number, h: number, farbe: Color, saat: number, wild = 1) => {
    const q = wuerfel(saat), l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 7); const p: [number, number][] = [[0, -2]]; let v = 0;
    for (let i = 0; i <= n; i++) { v = v * 0.55 + q() * 0.45; p.push([(i / n) * l, h * (0.5 + 0.35 * Math.sin((i / n) * 3.1) + v * 0.55 * wild)]); p.push([((i + 0.5) / n) * l, h * (0.55 + 0.35 * Math.sin((i / n) * 3.1) + (v + 0.12) * 0.55 * wild)]); } p.push([l * 1.02, -2]);
    const m = netz(flaeche(p, 1), farbe, { linie: 0.45, leuchtet: true }); m.position.set(x0, 0, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); ferne.push(m);
  };
  const wald = tinte(w.nacht ? 1 : 0.9);
  saum(-120, -160, -60, -760, 26, wald, 5); saum(-60, -640, -12, -900, 13, wald, 8);
  saum(330, 60, 128, -330, 15, wald, 11); saum(128, -330, 96, -780, 11, wald, 12, 0.8); saum(96, -780, 90, -1000, 4, wald, 13, 0.5);
  const setz = (n: string, m: [number, number, number], x: number, zz: number, dreh = 0, k = 1, fa = tinte(0)) => { const o = modell(n, m, fa); o.position.set(x, WASSER + 1, zz); o.rotation.y = dreh; o.scale.multiplyScalar(k); ferne.push(o); return o; };
  setz('maritim', [25, 119, 18], -74, -720, 0.5);
  setz('leuchtturm_alt', [8, 31, 8], -20, -560, 0, 1.12, tinte(0.2, 0, 1));
  setz('passat', [115, 50, 14], 62, -560, -1.05).position.y = WASSER;
  setz('molenfeuer', [2, 12, 2], 36, -900, 0, 1.1); { const mole = kasten(70, 2.2, 5, tinte(0.4), 2, WASSER, -902); ferne.push(mole); }
  // Stege, Dalben und Masten flussabwärts
  for (let i = 0; i < 26; i++) { const x = 3 + z() * 13, zz = -84 - i * 9 - z() * 5; if (i % 3) { ferne.push(kasten(0.34, 2.6 + z(), 0.34, tinte(1), x, WASSER - 0.4, zz)); } else { ferne.push(kasten(7 + z() * 6, 0.2, 1.4, tinte(0.12), 4, WASSER + 0.9, zz)); ferne.push(kasten(0.13, 7 + z() * 7, 0.13, tinte(1), x + 3, WASSER, zz + 1)); const r = kasten(1.8, 0.8, 5, tinte(0), x + 3, WASSER, zz + 1); ferne.push(r); } }
  if (hatModell('kutter')) for (const [x, zz, d] of [[4, -92, 1.6], [3.6, -128, 1.5]] as const) setz('kutter', [10, 7, 3.5], x, zz, d).position.y = WASSER;
  const fm = backe(ferne, { ohneSchatten: true, schatten: 0.8 }); fm.receiveShadow = false; alles.add(fm);

  // ── Bäume, Laternen, Poller, Autos ──
  const moebel: Object3D[] = []; const arten2 = [1, 2, 3].map((i) => w.baeume === 'kahl' ? baumKahl(i * 13) : baumLaub(i * 7, false));
  for (let i = 0; i < 17; i++) { const b = arten2[i % 3].clone(); b.position.set(-21.6, 0.1, 7 - i * 11.3); b.rotation.y = i * 1.9; b.scale.multiplyScalar(w.baeume === 'kahl' ? 0.95 : 0.9 + z() * 0.2); moebel.push(b); moebel.push(kasten(1.5, 0.05, 1.5, tinte(0.9), -21.6, 0.1, 7 - i * 11.3)); }
  for (let i = 0; i < 9; i++) { const l = modell('laterne', [0.3, 5, 0.3], tinte(1)); l.position.set(LATERNE_X, 0, LATERNE_Z(i)); moebel.push(l); }
  for (let i = 0; i < w.autos; i++) { const neu = jahr >= 1996; const a = modell(neu ? (i % 4 ? 'auto_b' : 'auto_a') : (i % 5 === 4 ? 'auto_b' : 'auto_a'), [1.7, 1.35, 4], tinte(i % 3 ? 0 : 1)); a.position.set(-19.6, 0, -40 - i * 5.6 - z()); einrichten(a, 'z'); moebel.push(a); }
  if (w.baeume === 'herbst') for (let i = 0; i < 150; i++) { const b = kasten(0.13, 0.008, 0.08, tinte(i % 3 ? 0.95 : 0.4), -21.5 + (z() + z() - 1) * 6 + (i % 6 ? 0 : 9), i % 6 ? 0.001 : 0.004, 6 - z() * 70, { linie: 0.4 }); b.rotation.y = z() * 6; moebel.push(b); }
  alles.add(backe(moebel));
  return alles;
}
export const LATERNE_X = -12.2; export const LATERNE_Z = (i: number) => -9 - i * 17;
/** dreht ein längliches Modell so, dass seine Längsachse in z (oder x) liegt */
export function einrichten(o: Object3D, achse: 'x' | 'z') {
  const m = messen(o); if ((achse === 'z') === (m.x > m.z)) o.rotation.y += Math.PI / 2; return o;
}
export function messen(o: Object3D) { return new Box3().setFromObject(o).getSize(new Vector3()); }

/** Wehende Tücher (Fahnen, Wimpel, Wäsche) in einem Netz. */
interface Tuch { ort: Vector3; quer: Vector3; b: number; h: number; art: 'fahne' | 'waesche'; bild: number; phase: number }
export class Tuecher {
  readonly netz: Mesh; private tuecher: Tuch[] = []; private pos: BufferAttribute; private nx = 8; private ny = 3;
  /** Bildfelder: 0 SH, 1 Lübeck, 2 Dänemark, 3 Rot, 4 Petrol, 5 Papier, 6 Streifen, 7 Signal */
  static bild(): Texture { return leinwand(1024, 128, (g) => {
    const f = (i: number, male: () => void) => { g.save(); g.translate(i * 128, 0); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); male(); g.restore(); }; const r = (p: number, ro: number, x: number, y: number, b: number, h: number) => { g.fillStyle = platte(p, 0, ro); g.fillRect(x, y, b, h); };
    f(0, () => { r(1, 0, 0, 0, 128, 43); r(0, 1, 0, 86, 128, 43); }); f(1, () => { r(0, 1, 0, 64, 128, 64); }); f(2, () => { r(0, 1, 0, 0, 128, 128); r(0, 0, 38, 0, 18, 128); r(0, 0, 0, 55, 128, 18); });
    f(3, () => r(0, 1, 0, 0, 128, 128)); f(4, () => r(1, 0, 0, 0, 128, 128)); f(6, () => { for (let i = 0; i < 8; i++) r(1, 0, i * 16, 0, 7, 128); }); f(7, () => { r(0, 1, 0, 0, 64, 64); r(0, 1, 64, 64, 64, 64); });
  }); }
  constructor(liste: Omit<Tuch, 'phase'>[]) {
    this.tuecher = liste.map((t, i) => ({ ...t, phase: i * 1.7 })); const { nx, ny } = this; const n = (nx + 1) * (ny + 1); const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(liste.length * n * 3), 3); const uv = new Float32Array(liste.length * n * 2), idx: number[] = [];
    liste.forEach((t, k) => { for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { const i = k * n + y * (nx + 1) + x; uv[i * 2] = (t.bild + 0.02 + (x / nx) * 0.96) / 8; uv[i * 2 + 1] = 1 - y / ny; if (x < nx && y < ny) idx.push(i, i + nx + 1, i + 1, i + 1, i + nx + 1, i + nx + 2); } });
    g.setAttribute('position', this.pos); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setIndex(idx);
    this.netz = new Mesh(g, tintenMaterial({ karte: Tuecher.bild(), doppelt: true, linie: 0.77 })); this.netz.castShadow = true; this.netz.frustumCulled = false; this.tick(0, 0.5); g.computeVertexNormals();
  }
  tick(zeit: number, wind: number) {
    const { nx, ny } = this; let i = 0;
    for (const t of this.tuecher) for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) {
      const u = x / nx, v = y / ny; let q = u * t.b, h = -v * t.h, s = 0;
      if (t.art === 'fahne') { const k = klemm(0.35 + wind * 0.55); s = Math.sin(zeit * (5 + wind * 3) - u * 5 + t.phase) * 0.13 * t.b * u; q *= 0.72 + k * 0.26; h -= u * u * t.b * (1 - k) * 0.7; }
      else { s = (Math.sin(zeit * 2.1 + t.phase + u * 2) * 0.12 + 0.12 * wind) * v * t.h; h += Math.sin(u * Math.PI) * -0.04; }
      this.pos.setXYZ(i++, t.ort.x + t.quer.x * q - t.quer.z * s, t.ort.y + h, t.ort.z + t.quer.z * q + t.quer.x * s);
    }
    this.pos.needsUpdate = true;
  }
}

/** Eine Leine mit Durchhang, folgt dem Schiff */
export class Leine {
  readonly netz: Mesh; private p: BufferAttribute; static N = 14;
  constructor(readonly dick = 0.045) { const N = Leine.N, g = new BufferGeometry(); this.p = new BufferAttribute(new Float32Array((N + 1) * 4 * 3), 3); const idx: number[] = []; for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4); idx.push(a, a + 4, b, b, a + 4, b + 4); } g.setAttribute('position', this.p); g.setAttribute('normal', new BufferAttribute(new Float32Array((N + 1) * 12).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); this.netz = new Mesh(g, tintenMaterial({ farbe: tinte(1), doppelt: true, linie: 0.9 })); this.netz.frustumCulled = false; this.netz.castShadow = true; }
  setze(a: Vector3, b: Vector3, hang: number) { const N = Leine.N, d = this.dick; for (let i = 0; i <= N; i++) { const t = i / N, y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * hang, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; this.p.setXYZ(i * 4, x - d, y, z); this.p.setXYZ(i * 4 + 1, x, y + d, z); this.p.setXYZ(i * 4 + 2, x + d, y, z); this.p.setXYZ(i * 4 + 3, x, y - d, z); } this.p.needsUpdate = true; }
}

/** Möwenschwarm, instanziert: Rumpf und zwei Flügel. Kreist, stiebt auf, setzt sich. */
interface Moewe { heim?: Vector3 | null; beute?: { o: Object3D; danach: () => void; hat: boolean }; ort: Vector3; tempo: Vector3; sitz: Vector3 | null; radius: number; mitte: Vector3; hoehe: number; phase: number; dreh: number; scheu: number; schlag: number }
export class Moewen {
  readonly gruppe = new Group(); readonly tiere: Moewe[] = []; private rumpf: InstancedMesh; private fl: InstancedMesh; private o = new Object3D(); private m = new Matrix4();
  constructor(n: number, mitte: Vector3, radius: number, sitze: Vector3[] = [], saat = 3) {
    const z = wuerfel(saat); const profil = [[0.001, -0.36], [0.05, -0.3], [0.075, -0.12], [0.085, 0.06], [0.06, 0.2], [0.055, 0.26], [0.03, 0.31], [0.012, 0.34], [0.001, 0.38]].map(([x, y]) => new Vector2(x, y));
    this.rumpf = new InstancedMesh(new LatheGeometry(profil, 7).rotateX(Math.PI / 2), tintenMaterial({ farbe: tinte(0), linie: 0.15, schatten: 0.6 }), n);
    const g = new BufferGeometry(); // Flügel mit dunkler Spitze
    g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0.13, 0.36, 0.05, 0.16, 0.36, 0.05, -0.03, 0, 0, -0.1, 0.36, 0.05, 0.16, 0.62, 0, 0.05, 0.36, 0.05, -0.03, 0.36, 0.05, -0.03, 0.62, 0, 0.05, 0.6, 0, -0.03, 0.62, 0, 0.05, 0.86, -0.04, -0.1, 0.6, 0, -0.03]), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(13 * 3).map((_, i) => (i % 3 === 0 && i >= 30 ? 1 : i % 3 === 0 ? 0.08 : 0)), 3));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); g.computeVertexNormals();
    this.fl = new InstancedMesh(g, tintenMaterial({ vertexfarben: true, doppelt: true, linie: 0.2, schatten: 0.5 }), n * 2);
    this.rumpf.frustumCulled = this.fl.frustumCulled = false; this.rumpf.castShadow = this.fl.castShadow = true; this.gruppe.add(this.rumpf, this.fl);
    for (let i = 0; i < n; i++) { const sitz = sitze[i] ?? null; const a = z() * 6.28; this.tiere.push({ sitz, ort: sitz ? sitz.clone() : new Vector3(mitte.x + Math.cos(a) * radius, mitte.y + z() * 5, mitte.z + Math.sin(a) * radius), tempo: new Vector3(), radius: radius * (0.35 + z() * 0.8), mitte, hoehe: mitte.y + (z() - 0.3) * radius * 0.35, phase: a, dreh: z() > 0.35 ? 1 : -1, scheu: 0, schlag: z() * 6 }); }
  }
  /** alle fliegen auf; nach `sek` setzen sie sich wieder */
  aufstieben(sek = 7, nahe?: Vector3, r = 1e9) { this.tiere.forEach((t, i) => { if (!nahe || nahe.distanceTo(t.ort) < r) { t.scheu = sek + (i % 5) * 0.7; t.tempo.add(new Vector3(((i * 7) % 5) - 2, 5 + (i % 3), ((i * 3) % 5) - 2)); } }); }
  /** Möwe i stößt auf o herab, nimmt es mit und kommt erst nach einer Weile wieder */
  raub(i: number, o: Object3D, danach: () => void) { const t = this.tiere[i]; if (!t || t.beute) return; t.scheu = 0; t.beute = { o, danach, hat: false }; t.heim ??= t.sitz; t.sitz = o.getWorldPosition(new Vector3()); t.tempo.set(0, 3.2, 0); }
  tick(dt: number, zeit: number) {
    for (const t of this.tiere) { const b = t.beute; if (!b) continue; if (!b.hat) { if (t.ort.distanceTo(t.sitz!) < 0.35) { b.hat = true; t.sitz = null; t.scheu = 9; t.tempo.set(2, 6, -5); b.danach(); } } else { b.o.position.copy(t.ort); b.o.position.y -= 0.16; if (t.scheu <= 0) { b.o.visible = false; t.sitz = t.heim ?? null; t.beute = undefined; } } }
    const ziel = new Vector3(), k = new Vector3();
    this.tiere.forEach((t, i) => {
      t.scheu = Math.max(0, t.scheu - dt); const sitzt = t.sitz && t.scheu <= 0; let schlag: number, faltung = 0;
      const w = t.phase + zeit * t.dreh * (4.2 / t.radius);
      if (sitzt) ziel.copy(t.sitz!); else ziel.set(t.mitte.x + Math.cos(w) * t.radius, t.hoehe + Math.sin(zeit * 0.5 + t.phase * 3) * 1.4, t.mitte.z + Math.sin(w) * t.radius);
      k.subVectors(ziel, t.ort); const d = k.length();
      if (sitzt && d < 0.12) { t.ort.copy(ziel); t.tempo.multiplyScalar(0.8); faltung = 1; schlag = 0; }
      else { const v = Math.min(sitzt ? 5 : 8, d * (sitzt ? 1.6 : 0.9)); k.setLength(v); t.tempo.lerp(k, 1 - Math.exp(-dt * (sitzt ? 3.2 : 1.6))); t.ort.addScaledVector(t.tempo, dt); const fl = klemm(t.tempo.y * 0.5 + 0.35 + (t.scheu > 0 ? 0.4 : 0) + Math.sin(zeit * 0.7 + i) * 0.35); t.schlag += dt * (6 + fl * 13); schlag = Math.sin(t.schlag) * (0.12 + fl * 0.62) + 0.1; }
      const o = this.o; o.position.copy(t.ort); if (faltung) { o.rotation.set(-0.35, t.phase * 1.3 + Math.sin(zeit * 0.6 + t.phase) * 0.4, 0); o.position.y += 0.1; } else o.rotation.set(-klemm(t.tempo.y * 0.1, -0.6, 0.6), Math.atan2(t.tempo.x, t.tempo.z), 0); o.scale.setScalar(1.15); o.updateMatrix(); this.rumpf.setMatrixAt(i, o.matrix);
      const basis = o.matrix; for (const seite of [1, -1]) { this.m.identity(); const f = this.f; f.position.set(seite * 0.05, 0.04, 0); f.rotation.set(0, faltung ? seite * 1.35 : 0, faltung ? 0 : seite * schlag); f.scale.set(seite * (faltung ? 0.62 : 1), 1, 1); f.updateMatrix(); this.m.multiplyMatrices(basis, f.matrix); this.fl.setMatrixAt(i * 2 + (seite > 0 ? 0 : 1), this.m); }
    });
    this.rumpf.instanceMatrix.needsUpdate = this.fl.instanceMatrix.needsUpdate = true;
  }
  private f = new Object3D();
}

/** Schornsteinpaff: gedruckte Papierwolke, die aufquillt und in Rasterpunkten vergeht (schrumpft statt zu verblassen). */
export class Rauch {
  readonly netz: InstancedMesh; private b: { ort: Vector3; v: Vector3; t: number; d: number; g: number }[] = []; private n = 0; private o = new Object3D();
  constructor(readonly max = 26, farbe = tinte(0.1)) { this.netz = new InstancedMesh(new SphereGeometry(1, 12, 9), tintenMaterial({ farbe, linie: 0.33, schatten: 0.35 }), max); this.netz.frustumCulled = false; for (let i = 0; i < max; i++) this.b.push({ ort: new Vector3(), v: new Vector3(), t: 9, d: 1, g: 0 }); this.tick(0, 0); }
  paff(ort: Vector3, g = 1, v = new Vector3(0, 1.6, 0), d = 3) { const b = this.b[this.n++ % this.max]; b.ort.copy(ort); b.v.copy(v); b.t = 0; b.d = d; b.g = g; }
  tick(dt: number, wind: number) { this.b.forEach((b, i) => { b.t += dt; const t = b.t / b.d; if (t < 1) { b.ort.addScaledVector(b.v, dt); b.v.y *= 1 - dt * 0.35; b.v.z += dt * wind * 1.2; } const s = t >= 1 ? 0 : b.g * Math.min(1, t * 6) * (0.55 + t * 0.75) * (1 - Math.pow(t, 4)); this.o.position.copy(b.ort); this.o.scale.setScalar(Math.max(1e-4, s)); this.o.updateMatrix(); this.netz.setMatrixAt(i, this.o.matrix); }); this.netz.instanceMatrix.needsUpdate = true; }
}

/** Regen als gedruckte Striche, dazu Ringe auf dem Boden */
export class Regen {
  readonly gruppe = new Group(); private netz: InstancedMesh; private ringe: InstancedMesh; private t: [number, number, number, number][] = []; private r: [number, number, number][] = []; private o = new Object3D();
  constructor(n: number, readonly mitte: Vector3, readonly weite = 34, readonly pfuetzen: [number, number, number][] = []) {
    const z = wuerfel(9); this.netz = new InstancedMesh(new PlaneGeometry(0.013, 0.85), tintenMaterial({ farbe: tinte(1), leuchtet: true, doppelt: true, linie: 0.5 }), n); (this.netz.material as Material).depthWrite = false;
    for (let i = 0; i < n; i++) this.t.push([(z() - 0.5) * weite, z() * 15, (z() - 0.5) * weite, 0.8 + z() * 0.5]);
    const g = new CylinderGeometry(1, 1, 0.01, 14, 1, true); this.ringe = new InstancedMesh(g, tintenMaterial({ farbe: tinte(0), leuchtet: true, doppelt: true }), 60); for (let i = 0; i < 60; i++) this.r.push([0, 0, z()]);
    this.netz.frustumCulled = this.ringe.frustumCulled = false; this.gruppe.add(this.netz, this.ringe);
  }
  tick(dt: number, kam: Vector3, blick: number) {
    const o = this.o; this.t.forEach((t, i) => { t[1] -= dt * 17 * t[3]; t[0] += dt * 4.5; if (t[1] < -1.7) { t[1] += 16; } const h = this.weite / 2; const x = ((((t[0] - kam.x + h) % this.weite) + this.weite) % this.weite) - h + kam.x, z = ((((t[2] - kam.z + h) % this.weite) + this.weite) % this.weite) - h + kam.z - 10; o.position.set(x, t[1], z); o.rotation.set(0, blick, 0.26, 'YXZ'); o.scale.set(1, t[3], 1); o.updateMatrix(); this.netz.setMatrixAt(i, o.matrix); });
    o.rotation.set(0, 0, 0); this.r.forEach((r, i) => { r[2] += dt * 1.8; if (r[2] > 1) { r[2] = 0; const p = this.pfuetzen[Math.floor(Math.random() * this.pfuetzen.length)] ?? [0, 0, 0]; const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * p[2] * 0.75; r[0] = p[0] + Math.cos(a) * d; r[1] = p[1] + Math.sin(a) * d * 0.6; } o.position.set(r[0], 0.02, r[1]); const s = this.pfuetzen.length ? r[2] * 0.22 + 0.01 : 1e-4; o.scale.set(s, 1, s); o.updateMatrix(); this.ringe.setMatrixAt(i, o.matrix); });
    this.netz.instanceMatrix.needsUpdate = this.ringe.instanceMatrix.needsUpdate = true;
  }
}
export function pfuetzen(liste: [number, number, number][]): Mesh { const q = wuerfel(6); return backe(liste.map(([x, z, r]) => { const p: [number, number][] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, k = r * (0.75 + q() * 0.3); p.push([Math.cos(a) * k, Math.sin(a) * k * 0.6]); } const m = netz(flaeche(p, 0.01).rotateX(-Math.PI / 2), tinte(0.93), { linie: 0.62 }); m.position.set(x, 0.002, z); return m; }), { ohneSchatten: true }); }

/** Fahrkartenreste auf dem Pflaster; ein Klick, und der Wind nimmt sie mit */
export class Zettel {
  readonly netz: InstancedMesh; private p: { o: Vector3; v: Vector3; d: Vector3; w: Vector3 }[] = []; private o = new Object3D(); private z = wuerfel(8);
  constructor(readonly n: number, mitte: Vector3, r: number) {
    const karte = leinwand(128, 64, (g) => { g.fillStyle = platte(1); g.fillRect(0, 0, 128, 5); g.fillRect(0, 59, 128, 5); g.fillRect(12, 16, 52, 7); g.fillRect(12, 30, 70, 4); g.fillRect(12, 40, 60, 4); g.fillStyle = platte(0, 0, 1); g.fillRect(96, 0, 14, 64); });
    this.netz = new InstancedMesh(new PlaneGeometry(0.17, 0.085).rotateX(-Math.PI / 2), tintenMaterial({ karte, doppelt: true, linie: 0.71 }), n); this.netz.castShadow = true; this.netz.frustumCulled = false;
    for (let i = 0; i < n; i++) this.p.push({ o: new Vector3(mitte.x + (this.z() - 0.5) * r * 2, 0.012, mitte.z + (this.z() - 0.5) * r), v: new Vector3(), d: new Vector3(0, this.z() * 6, 0), w: new Vector3() }); this.tick(0, 0);
  }
  wirbeln() { for (const p of this.p) { p.v.set((this.z() - 0.3) * 1.6, 1.6 + this.z() * 1.5, -0.4 - this.z() * 1.6); p.w.set((this.z() - 0.5) * 12, (this.z() - 0.5) * 9, (this.z() - 0.5) * 12); } }
  tick(dt: number, zeit: number) { this.p.forEach((p, i) => { if (p.o.y > 0.012 || p.v.y > 0) { p.v.y -= dt * 1.7; p.v.x += Math.sin(zeit * 3 + i) * dt; p.v.y = Math.max(p.v.y, -0.55); p.o.addScaledVector(p.v, dt); p.d.addScaledVector(p.w, dt); if (p.o.y <= 0.012) { p.o.y = 0.012; p.v.set(0, 0, 0); p.d.x = p.d.z = 0; } } this.o.position.copy(p.o); this.o.rotation.set(p.d.x, p.d.y, p.d.z); this.o.updateMatrix(); this.netz.setMatrixAt(i, this.o.matrix); }); this.netz.instanceMatrix.needsUpdate = true; this.netz.computeBoundingSphere(); }
}
