/** KRAM: kleine Bausteine für Laden und Küche (Texturen als Plattendeckung, Kästen, gehaltene Tasten, Einschlagpapier). */
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Group, Matrix4, Mesh, NoColorSpace, type Object3D, PlaneGeometry, RepeatWrapping, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { klemm, wuerfel } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { tintenMaterial, type TintenOptionen } from '../../kern/material';

/** CSS-Farbe einer Plattendeckung für Leinwände */
export const deck = (p: number, y = 0, r = 0) => `rgb(${Math.round(p * 255)},${Math.round(y * 255)},${Math.round(r * 255)})`;
let schrift: Promise<unknown> | null = null;
export const schriften = () => (schrift ??= Promise.all(['40px Caprasimo', '500 40px "Jost Variable"', '40px "Courier Prime"', '40px "Playwrite DE Grund"'].map((f) => document.fonts.load(f, 'Aä½').catch(() => null))));
export function leinwand(b: number, h: number, mal: (g: CanvasRenderingContext2D) => void, kachel = false): CanvasTexture {
  const c = document.createElement('canvas'); c.width = b; c.height = h; const g = c.getContext('2d')!; g.fillStyle = deck(0); g.fillRect(0, 0, b, h); mal(g);
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.anisotropy = 8; if (kachel) t.wrapS = t.wrapT = RepeatWrapping; return t;
}
export function netz(g: BufferGeometry, o: TintenOptionen | Color, ort?: [number, number, number], schatten = true): Mesh {
  const m = new Mesh(g, tintenMaterial(o instanceof Color ? { farbe: o } : o)); if (ort) m.position.set(...ort); m.castShadow = m.receiveShadow = schatten; return m;
}
/** Kasten mit gefasten Kanten; ort = Mitte der Unterseite */
export function kasten(b: number, h: number, t: number, o: TintenOptionen | Color, ort: [number, number, number] = [0, 0, 0], fase = 0.006): Mesh {
  const g = new RoundedBoxGeometry(b, h, t, 2, Math.min(fase, b * 0.45, h * 0.45, t * 0.45)); g.translate(0, h / 2, 0); return netz(g, o, ort);
}
export const rolle = (r: number, h: number, o: TintenOptionen | Color, ort: [number, number, number] = [0, 0, 0], r2 = r, n = 28) => { const g = new CylinderGeometry(r2, r, h, n); g.translate(0, h / 2, 0); return netz(g, o, ort); };
/** Knoten eines Modells suchen */
export const knoten = (o: Object3D, name: string) => o.getObjectByName(name) ?? null;

/** Tasten, die gehalten werden (die Kern-Eingabe meldet nur den Anschlag) */
export class Halter {
  readonly an = new Set<string>();
  private runter = (e: KeyboardEvent) => { this.an.add(e.code); };
  private rauf = (e: KeyboardEvent) => { this.an.delete(e.code); };
  private weg = () => this.an.clear();
  constructor() { addEventListener('keydown', this.runter); addEventListener('keyup', this.rauf); addEventListener('blur', this.weg); }
  ab() { removeEventListener('keydown', this.runter); removeEventListener('keyup', this.rauf); removeEventListener('blur', this.weg); }
  get druck() { return this.an.has('Space') || this.an.has('Enter'); }
  get x() { return (this.an.has('ArrowRight') || this.an.has('KeyD') ? 1 : 0) - (this.an.has('ArrowLeft') || this.an.has('KeyA') ? 1 : 0); }
  get y() { return (this.an.has('ArrowUp') || this.an.has('KeyW') ? 1 : 0) - (this.an.has('ArrowDown') || this.an.has('KeyS') ? 1 : 0); }
}

// ───────────────────────── Regalware ─────────────────────────
const SORTEN = ['ERBSEN', 'LINSEN', 'MEHL', 'ZUCKER', 'SALZ', 'GRIESS', 'KAKAO', 'REIS', 'NUDELN', 'ESSIG', 'SENF', 'SEIFE', 'TEE', 'KERZEN', 'STÄRKE', 'BOHNEN'];
/** 4 x 4 Etiketten, nur Petrol und Papier: Der Laden druckt einfarbig. */
function etiketten() {
  return leinwand(1024, 1024, (g) => {
    SORTEN.forEach((s, i) => {
      const x = (i % 4) * 256, y = Math.floor(i / 4) * 256, dunkel = i % 3 === 0, art = i % 5;
      g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.translate(x, y);
      g.fillStyle = deck(dunkel ? 1 : 0); g.fillRect(0, 0, 256, 256); const v = deck(dunkel ? 0 : 1); g.fillStyle = v; g.strokeStyle = v;
      if (art === 0) { g.fillRect(0, 26, 256, 12); g.fillRect(0, 218, 256, 12); }
      else if (art === 1) { for (let k = 0; k < 8; k++) g.fillRect(k * 32, 176, 16, 80); g.fillRect(0, 168, 256, 8); }
      else if (art === 2) { g.beginPath(); g.arc(128, 60, 34, 0, 7); g.fill(); g.fillRect(0, 200, 256, 56); }
      else if (art === 3) { g.fillRect(0, 0, 256, 70); g.fillRect(0, 190, 256, 8); }
      else { g.lineWidth = 8; g.strokeRect(14, 40, 228, 176); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${s.length > 6 ? 44 : 54}px Caprasimo`; g.fillText(s, 128, 132, 210); g.restore();
    });
  });
}
type Posten = { art: 'dose' | 'karton' | 'tuete' | 'glas'; sorte: number; b: number; h: number; t: number };
/** Füllt Regalbretter mit Ware, alles in EINEM Netz. fuelle 0..1, saat bestimmt, was da liegt. Lücken fressen sich von rechts vorne hinein. */
export function regalware(bretter: { x0: number; x1: number; y: number; z: number; tiefe: number; hoch: number }[], fuelle: number, saat = 7): Mesh | null {
  const teile: BufferGeometry[] = [];
  const m = new Matrix4();
  bretter.forEach((b, bi) => {
    const z = wuerfel(saat + bi * 131), voll = klemm(fuelle * 1.15 - z() * 0.18 * (fuelle < 0.98 ? 1 : 0));
    let x = b.x0 + 0.02;
    while (x < b.x1 - 0.08) {
      const art = (['dose', 'karton', 'tuete', 'dose', 'glas'] as const)[Math.floor(z() * 5)], sorte = Math.floor(z() * 16);
      const h0 = b.hoch, p: Posten = art === 'dose' ? { art, sorte, b: 0.1, h: 0.12, t: 0.1 } : art === 'karton' ? { art, sorte, b: 0.11 + z() * 0.04, h: 0.17 + z() * 0.05, t: 0.06 } : art === 'tuete' ? { art, sorte, b: 0.1, h: 0.17, t: 0.07 } : { art, sorte, b: 0.09, h: 0.15, t: 0.09 };
      p.h = Math.min(p.h * 1.22, h0 * 0.86);
      const n = 2 + Math.floor(z() * 3), stapel = p.h * 2 < h0 * 0.97 ? 2 : 1;
      for (let i = 0; i < n && x + p.b < b.x1; i++) {
        const da = z() < voll && (x - b.x0) / (b.x1 - b.x0) < voll * 1.25;
        if (da) for (let s = 0; s < stapel; s++) {
          if (s && z() > voll) break;
          const g = p.art === 'dose' ? dose(p) : p.art === 'glas' ? glas(p) : karton(p);
          m.makeRotationY((z() - 0.5) * (fuelle > 0.9 ? 0.06 : 0.35)); m.setPosition(x + p.b / 2, b.y + s * p.h, b.z + b.tiefe / 2 - p.t / 2 - 0.03 - z() * 0.02); g.applyMatrix4(m); teile.push(g);
        }
        x += p.b + 0.008;
      }
      x += 0.018 + z() * 0.02;
    }
  });
  if (!teile.length) return null;
  return netz(mergeGeometries(teile)!, { karte: etiketten(), linie: 0.33 });
}
const zelle = (g: BufferGeometry, s: number, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => { const uv = g.attributes.uv as BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, ((s % 4) + 0.01 + 0.98 * (u0 + (u1 - u0) * uv.getX(i))) / 4, 1 - (Math.floor(s / 4) + 1 - 0.01 - 0.98 * (v0 + (v1 - v0) * uv.getY(i))) / 4); return g; };
function dose(p: Posten) { const g = new CylinderGeometry(p.b / 2, p.b / 2, p.h, 18, 1); g.rotateY(Math.PI); // Naht nach hinten
  const uv = g.attributes.uv as BufferAttribute; for (let i = 0; i < 38; i++) uv.setX(i, klemm((uv.getX(i) * 2.2 - 0.6))); for (let i = 38; i < uv.count; i++) uv.setXY(i, 0.02, 0.5); zelle(g, p.sorte); g.translate(0, p.h / 2, 0); return g.toNonIndexed(); }
function glas(p: Posten) { const g = dose({ ...p, h: p.h * 0.84 }); const d = new CylinderGeometry(p.b * 0.4, p.b * 0.4, p.h * 0.16, 14); d.translate(0, p.h * 0.92, 0); const uv = d.attributes.uv as BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.01, 0.99); return mergeGeometries([g, d.toNonIndexed()])!; }
function karton(p: Posten) {
  const g = new RoundedBoxGeometry(p.b, p.h, p.t, 1, 0.004), pos = g.attributes.position as BufferAttribute, nor = g.attributes.normal as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vorn = Math.abs(nor.getZ(i)) > 0.6; uv.setXY(i, vorn ? klemm(pos.getX(i) / p.b + 0.5) : 0.02, vorn ? klemm(pos.getY(i) / p.h + 0.5) : 0.42);
    if (p.art === 'tuete') { const o = klemm((pos.getY(i) / p.h + 0.5 - 0.72) / 0.28); pos.setZ(i, pos.getZ(i) * (1 - o * 0.85)); }
  }
  if (p.art === 'tuete') g.computeVertexNormals(); zelle(g, p.sorte); g.translate(0, p.h / 2, 0); return g.index ? g.toNonIndexed() : g;
}

// ───────────────────────── Einschlagpapier ─────────────────────────
/** Eine Papierklappe: liegt flach (a=0), klappt an der Kante hoch und über den Inhalt (a=1). Läuft lokal entlang +X vom Falz weg. */
class Klappe {
  readonly netz: Mesh; a = 0; private pos: BufferAttribute;
  constructor(private breit: number, private lang: number, private hoch: number, private lage: number, spitz: number, o: TintenOptionen) {
    const N = 12, g = new PlaneGeometry(1, 1, N, 4); const uv = g.attributes.uv as BufferAttribute; this.pos = g.attributes.position as BufferAttribute;
    this.netz = netz(g, { ...o, doppelt: true }); this.spitz = spitz; void uv; this.stelle(0);
  }
  private spitz: number;
  stelle(a: number) {
    this.a = a; const N = 12, p = this.pos; // Winkel: erst Kante 1 (Boden), dann Kante 2 (Oberkante des Inhalts)
    const w1 = klemm(a * 1.6) * (Math.PI / 2) * (1 + 0.12 * Math.sin(Math.PI * klemm(a * 1.6)) * (a < 0.99 ? 1 : 0)), w2 = w1 + klemm((a - 0.35) / 0.65) * (Math.PI / 2);
    let x = 0, y = 0.0008; const punkte: [number, number][] = [[0, y]];
    for (let i = 1; i <= N; i++) { const s = ((i - 0.5) / N) * this.lang, d = this.lang / N; const t = klemm((s - this.hoch) / 0.004 + 0.5); const w = w1 + (w2 - w1) * t; x += Math.cos(w) * d; y += Math.sin(w) * d; punkte.push([x, Math.max(0.0008, y) + (a > 0.9 && s > this.hoch ? this.lage : 0)]); }
    for (let j = 0; j <= 4; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i, s = i / N, br = this.breit * (1 - this.spitz * klemm((s * this.lang - this.hoch) / (this.lang - this.hoch))); p.setXYZ(k, punkte[i][0], punkte[i][1], (0.5 - j / 4) * -br); }
    p.needsUpdate = true; this.netz.geometry.computeVertexNormals(); this.netz.geometry.computeBoundingSphere();
  }
}
/** Bogen Papier mit vier Klappen um einen Inhalt b x h x t (Mitte unten = Ursprung). Klappe 0 hinten, 1 vorn, 2 links, 3 rechts. */
export class Papier {
  readonly gruppe = new Group(); readonly klappen: { g: Group; k: Klappe }[] = [];
  constructor(readonly b: number, readonly h: number, readonly t: number, karte?: CanvasTexture) {
    const o: TintenOptionen = { karte, farbe: tinte(1, 1, 1), linie: 0.71 }; if (!karte) o.farbe = tinte(0.02);
    const boden = netz(new PlaneGeometry(b, t), { ...o, doppelt: true }); boden.rotation.x = -Math.PI / 2; boden.position.y = 0.0008; this.gruppe.add(boden);
    const neu = (br: number, la: number, x: number, z: number, dreh: number, lage: number, spitz: number) => { const g = new Group(); g.position.set(x, 0, z); g.rotation.y = dreh; const k = new Klappe(br, la, h + 0.001, lage, spitz, o); g.add(k.netz); this.gruppe.add(g); this.klappen.push({ g, k }); };
    neu(b, h + t * 0.72, 0, -t / 2, Math.PI / 2, 0.0006, 0); neu(b, h + t * 0.72, 0, t / 2, -Math.PI / 2, 0.0016, 0);
    neu(t, h + b * 0.42, -b / 2, 0, Math.PI, 0.0026, 0.55); neu(t, h + b * 0.42, b / 2, 0, 0, 0.0032, 0.55);
  }
  falz(i: number, a: number) { this.klappen[i].k.stelle(a); }
  zu(a = 1) { this.klappen.forEach((_, i) => this.falz(i, a)); return this; }
}
/** Band überkreuz um einen Quader */
export function band(b: number, h: number, t: number, farbe = tinte(1)): Group {
  const g = new Group(), d = 0.0035, e = 0.0045;
  const teil = (x: number, y: number, z: number, bb: number, hh: number, tt: number) => g.add(kasten(bb, hh, tt, { farbe, linie: 0.9 }, [x, y, z], 0.001));
  teil(0, h + e * 0.6, 0, b + e, d * 0.6, d); teil(0, h + e * 0.6, 0, d, d * 0.6, t + e);
  for (const s of [-1, 1]) { teil((s * (b + e)) / 2, 0, 0, d * 0.6, h + e, d); teil(0, 0, (s * (t + e)) / 2, d, h + e, d * 0.6); }
  return g;
}
/** Schleife obenauf, zwei Ösen und zwei Enden */
export function schleife(farbe = tinte(1)): Group {
  const g = new Group();
  for (const s of [-1, 1]) { const p: number[] = []; for (let i = 0; i <= 24; i++) { const w = (i / 24) * Math.PI * 2; p.push(s * (0.016 - Math.cos(w) * 0.016), 0.004 + Math.sin(w * 0.5) * 0.009, Math.sin(w) * 0.009); } g.add(schnur(p, 0.0017, farbe)); g.add(schnur([0, 0.004, 0, s * 0.012, 0.004, 0.012, s * 0.02, 0.001, 0.03], 0.0017, farbe)); }
  return g;
}
/** Röhre entlang von Punkten [x,y,z,...] */
export function schnur(p: number[], r: number, farbe: Color, seiten = 6): Mesh { const m = netz(new BufferGeometry(), { farbe, linie: 0.9 }); schnurSetzen(m, p, r, seiten); return m; }
const _a = new Vector3(), _t = new Vector3(), _n = new Vector3(), _q = new Vector3();
export function schnurSetzen(m: Mesh, p: number[], r: number, seiten = 6) {
  const n = p.length / 3, g = m.geometry, neu = !g.attributes.position || g.attributes.position.count !== n * seiten;
  if (neu) { g.setAttribute('position', new BufferAttribute(new Float32Array(n * seiten * 3), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n * seiten * 3), 3)); const ix: number[] = []; for (let i = 0; i < n - 1; i++) for (let s = 0; s < seiten; s++) { const a = i * seiten + s, b = i * seiten + ((s + 1) % seiten); ix.push(a, a + seiten, b, b, a + seiten, b + seiten); } g.setIndex(ix); }
  const P = g.attributes.position as BufferAttribute, N = g.attributes.normal as BufferAttribute;
  for (let i = 0; i < n; i++) {
    const v = Math.max(0, i - 1) * 3, w = Math.min(n - 1, i + 1) * 3; _t.set(p[w] - p[v], p[w + 1] - p[v + 1], p[w + 2] - p[v + 2]).normalize(); _a.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    _n.set(0, 1, 0); if (Math.abs(_t.y) > 0.95) _n.set(1, 0, 0); _n.cross(_t).normalize(); _q.crossVectors(_t, _n);
    for (let s = 0; s < seiten; s++) { const w2 = (s / seiten) * Math.PI * 2, c = Math.cos(w2), d = Math.sin(w2); const nx = _n.x * c + _q.x * d, ny = _n.y * c + _q.y * d, nz = _n.z * c + _q.z * d; P.setXYZ(i * seiten + s, _a.x + nx * r, _a.y + ny * r, _a.z + nz * r); N.setXYZ(i * seiten + s, nx, ny, nz); }
  }
  P.needsUpdate = N.needsUpdate = true; g.computeBoundingSphere();
}
/** Einschlagpapier des Ladens mit Aufdruck */
export const ladenpapier = () => leinwand(512, 512, (g) => {
  g.fillStyle = deck(1); g.textAlign = 'center'; g.font = '30px Caprasimo';
  for (let y = 0; y < 5; y++) for (let x = -1; x < 3; x++) { g.fillText('HARMS', 128 + x * 230 + (y % 2) * 115, 66 + y * 104); g.fillRect(128 + x * 230 + (y % 2) * 115 - 44, 78 + y * 104, 88, 3); }
});
