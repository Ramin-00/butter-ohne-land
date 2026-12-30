import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { Feder, klemm, wuerfel } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { hatModell, modell } from '../../modelle/modelle';
import { AMT, Bau, Blatt, HAND, JOST, T, TITEL } from './bau';
import type { Kunde } from '../../daten/typen';
import { NAME } from './waren';

const W = tinte(0), D = tinte(0.96), RB = tinte(0.9, 0, 0.95), ROT = tinte(0, 0, 0.95);
export const TRESEN = 0.95;
const fang = (b: number, h: number, t: number, y = h / 2) => { const m = new Mesh(new BoxGeometry(b, h, t), new MeshBasicMaterial({ visible: false })); m.position.y = y; return m; };

/** Tresenplatte mit Resopalmuster, dazu der Handlauf an der Spielerkante. */
export function tresenBauen(muster: (c: CanvasRenderingContext2D, b: number, h: number) => void) {
  const g = new Group(); const b = new Bau();
  b.kasten(3.4, 0.045, 0.86, 0, TRESEN - 0.026, 0.08, W, { fase: 0.012 }).kasten(3.4, 0.05, 0.02, 0, TRESEN - 0.03, 0.515, D, { fase: 0.006 }).kasten(3.4, 0.05, 0.02, 0, TRESEN - 0.03, -0.355, D, { fase: 0.006 });
  b.kasten(3.4, 0.9, 0.7, 0, 0.45, 0.06, D); g.add(b.fertig({ linie: 0.7 }));
  const p = new Blatt(2048, 512).zeichne(muster).tafel(3.38, 0.84, { schatten: 0.8, linie: 0.7 }); p.rotation.x = -Math.PI / 2; p.position.set(0, TRESEN - 0.002, 0.08); g.add(p);
  // Schubladen auf Wiebkes Seite: das Einzige an Bord, was ihr gehört
  const lade = new Blatt(2048, 256).zeichne((c, b, h) => {
    c.fillStyle = T.petrol; c.fillRect(0, 0, b, h); const n = ['Tüten', 'Kordel', 'Bonrollen', 'Kreide', 'Pflaster', 'Privat'], w = b / n.length;
    n.forEach((t, i) => { const x = i * w; c.strokeStyle = T.papier; c.lineWidth = 3.5; c.strokeRect(x + 9, 14, w - 18, h - 30); c.lineWidth = 1.6; for (let k = 0; k < 7; k++) { const y = 34 + k * 28; c.beginPath(); for (let q = 22 + ((k * 53) % 60); q < w - 24 - ((k * 37) % 70); q += 10) c.lineTo(x + q, y + Math.sin(q * 0.03 + k + i) * 4); c.stroke(); }
      c.save(); c.translate(x + w / 2, 74); c.rotate((((i * 7) % 5) - 2) * 0.012); c.fillStyle = T.papier; c.fillRect(-82, -29, 164, 58); c.fillStyle = i === 5 ? T.rot : T.petrol; c.font = `30px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 2); c.restore();
      c.fillStyle = T.papier; c.beginPath(); c.arc(x + w / 2, 138, 30, 0, Math.PI); c.fill(); c.fillStyle = T.petrol; c.beginPath(); c.arc(x + w / 2, 138, 17, 0, Math.PI); c.fill(); });
  }).tafel(2.7, 0.3375, { schatten: 0.3, linie: 0.45 }); lade.position.set(0, TRESEN - 0.235, 0.4125); g.add(lade); return g;
}
export class Handlauf {
  readonly objekt = new Group(); readonly fang = fang(1.7, 0.1, 0.12, 0); readonly heiss = new Feder(0, 0, 200, 20);
  constructor() { const b = new Bau(); b.rolle(0.021, 0.021, 1.72, 0, 0, 0, W, { rz: Math.PI / 2, seg: 14 }); for (const x of [-0.8, 0, 0.8]) b.rolle(0.013, 0.02, 0.09, x, -0.03, -0.035, RB, { rx: 0.9 }); this.objekt.add(b.fertig({ linie: 0.85 }), this.fang); this.objekt.position.set(0, TRESEN + 0.035, 0.6); }
  tick(dt: number) { const h = this.heiss.tick(dt); this.objekt.position.y = TRESEN + 0.035 - h * 0.012; }
}

export class Mikro {
  readonly objekt = new Group(); readonly fang = fang(0.24, 0.5, 0.24); readonly druck = new Feder(0, 0, 420, 22); readonly wink = new Feder(0, 0, 90, 7); private kopf: Object3D | null; private taste: Mesh;
  constructor() {
    const m = modell('mikrofon', [0.16, 0.42, 0.16]);
    if (hatModell('mikrofon')) { this.objekt.add(m); this.kopf = m.getObjectByName('kopf') ?? null; }
    else { const b = new Bau(); b.kasten(0.16, 0.05, 0.16, 0, 0.025, 0, D, { fase: 0.015 }).rolle(0.012, 0.012, 0.26, 0, 0.17, -0.03, W); const f = b.fertig({ linie: 0.5 }); const k = new Bau().rolle(0.045, 0.034, 0.1, 0, 0, 0, W, { rx: 1.25 }).rolle(0.047, 0.047, 0.02, 0, -0.015, -0.045, D, { rx: 1.25 }).fertig({ linie: 0.2 }); k.position.set(0, 0.34, -0.01); this.kopf = k; this.objekt.add(f, k); }
    this.taste = new Bau().rolle(0.03, 0.033, 0.024, 0, 0, 0, ROT, { seg: 20 }).fertig({ linie: 0.95 }); this.taste.position.set(0, 0.055, 0.055); this.objekt.add(this.taste, this.fang);
  }
  tick(dt: number, zeit: number, spricht: boolean) {
    const d = this.druck.tick(dt), w = this.wink.tick(dt); this.taste.position.y = 0.055 - d * 0.018;
    this.objekt.scale.y = 1 - d * 0.03 + w * 0.02; this.objekt.rotation.z = w * 0.05; if (this.kopf && spricht) this.objekt.rotation.x = Math.sin(zeit * 38) * 0.006; else this.objekt.rotation.x = 0;
  }
}

/** Registrierkasse: Hebel, Lade, Bon, der aus dem Schlitz wächst. */
export class Kasse {
  readonly objekt = new Group(); readonly fang = fang(0.52, 0.52, 0.46); readonly hebel = new Feder(0, 0, 240, 15); readonly lade = new Feder(0, 0, 210, 11); readonly stoss = new Feder(0, 0, 380, 14);
  private kurbel: Object3D | undefined; private schub: Object3D | undefined; private ladeZ = 0; private bon: Mesh; private blatt = new Blatt(256, 640); private zeilen: string[] = []; private bonLaenge = new Feder(0, 0, 120, 16); private kopf = ''; readonly bonOrt = new Group(); private kurbelRuhe = 0;
  constructor() {
    const m = modell('kasse', [0.5, 0.45, 0.45]);
    if (hatModell('kasse')) this.objekt.add(m);
    else {
      this.objekt.add(new Bau().kasten(0.48, 0.13, 0.44, 0, 0.065, 0, RB, { fase: 0.015 }).kasten(0.44, 0.17, 0.32, 0, 0.21, -0.05, RB, { fase: 0.03 }).kasten(0.36, 0.13, 0.12, 0, 0.36, -0.13, RB, { fase: 0.03 }).kasten(0.3, 0.075, 0.01, 0, 0.365, -0.068, W).fertig({ linie: 0.3 }));
      const t = new Bau(); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) t.rolle(0.017, 0.019, 0.02, -0.12 + i * 0.055, 0.262 + j * 0.022, 0.085 - j * 0.05, W, { rx: 0.4, seg: 12 }); this.objekt.add(t.fertig({ linie: 0.6 }));
      const k = new Bau().rolle(0.012, 0.012, 0.2, 0, 0.1, 0, W).dazu(new Bau().rolle(0.026, 0.026, 0.06, 0, 0, 0, ROT, { rz: Math.PI / 2 }).fertig().geometry, ROT, 0, 0.2, 0).fertig({ linie: 0.1 }); k.name = 'kurbel'; k.position.set(0.25, 0.18, -0.02); this.objekt.add(k);
      const l = new Bau().kasten(0.44, 0.09, 0.36, 0, 0, 0, D, { fase: 0.008 }).kasten(0.44, 0.1, 0.02, 0, 0, 0.19, W, { fase: 0.006 }).kasten(0.08, 0.018, 0.02, 0, 0, 0.205, D).fertig({ linie: 0.9 }); l.name = 'lade'; l.position.set(0, 0.065, 0.035); this.objekt.add(l);
    }
    this.kurbel = this.objekt.getObjectByName('kurbel'); this.schub = this.objekt.getObjectByName('lade'); this.ladeZ = this.schub?.position.z ?? 0; this.kurbelRuhe = this.kurbel?.rotation.x ?? 0;
    this.bon = this.blatt.tafel(0.13, 0.325, { doppelt: true, schatten: 0.15, linie: 0.78 }); this.bon.geometry.translate(0, 0.1625, 0); this.bonOrt.position.set(-0.13, 0.4, -0.02); this.bonOrt.rotation.x = -0.12; this.bonOrt.scale.setScalar(1.35); this.bonOrt.add(this.bon); this.objekt.add(this.bonOrt, this.fang); this.neuerBon('');
  }
  neuerBon(kopf: string) { this.kopf = kopf; this.zeilen = []; this.bonLaenge.wert = this.bonLaenge.ziel = 0.03; this.male(); this.bon.visible = true; }
  posten(t: string) { this.zeilen.push(t); this.bonLaenge.ziel = Math.min(1, 0.2 + this.zeilen.length * 0.085); this.male(); }
  schluss() { this.bonLaenge.ziel = Math.min(1, 0.34 + this.zeilen.length * 0.085); this.zeilen.push('', 'ABGABENFREI'); this.male(); }
  private male() {
    this.blatt.zeichne((c, b, h) => { c.fillStyle = T.petrol; c.textAlign = 'center'; c.font = `700 30px ${AMT}`; c.fillText('GOLDBUTT', b / 2, 44); c.font = `700 26px ${AMT}`; c.fillText(this.kopf, b / 2, 78); c.fillRect(24, 94, b - 48, 3); c.textAlign = 'left'; this.zeilen.forEach((z, i) => { if (z === 'ABGABENFREI') { c.save(); c.font = `700 30px ${AMT}`; c.fillStyle = T.rot; c.fillText(z, 26, 134 + i * 40); c.restore(); } else c.fillText(z, 26, 134 + i * 40, b - 50); }); void h; });
  }
  tick(dt: number) {
    const h = this.hebel.tick(dt); if (this.kurbel) this.kurbel.rotation.x = this.kurbelRuhe + klemm(h, -0.15, 1.15) * 1.25;
    const l = this.lade.tick(dt); if (this.schub) this.schub.position.z = this.ladeZ + Math.max(0, l) * 0.17;
    const s = this.stoss.tick(dt); this.objekt.scale.set(1 + s * 0.02, 1 - s * 0.03, 1 + s * 0.02);
    const b = klemm(this.bonLaenge.tick(dt), 0.02, 1); this.bon.scale.y = 1; const uv = this.bon.geometry.attributes.uv, p = this.bon.geometry.attributes.position;
    // Streifen wächst aus dem Schlitz: nur der obere Teil ist draußen
    for (let i = 0; i < 4; i++) { const oben = i < 2; p.setY(i, oben ? 0.325 * b : 0); uv.setY(i, oben ? 1 : 1 - b); } p.needsUpdate = uv.needsUpdate = true;
  }
}

/** Der Einkaufszettel: echtes Papier auf einem kleinen Pult, Handschrift, Striche beim Erledigen. */
export class Zettel {
  readonly objekt = new Group(); private blatt = new Blatt(512, 600); private netz: Mesh; private kunde: Kunde | null = null; private striche: Feder[] = []; private soll: number[] = []; private male = true; readonly klopf = new Feder(0, 0, 200, 9);
  constructor() { this.netz = this.blatt.tafel(0.33, 0.387, { schatten: 0.25, doppelt: true, linie: 0.62, seg: 6 }); this.netz.castShadow = true; const p = this.netz.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.19; p.setZ(i, 0.012 * y * y); } this.netz.geometry.computeVertexNormals(); this.objekt.add(this.netz); this.objekt.visible = false; }
  neu(k: Kunde) { this.kunde = k; this.striche = k.zettel.map(() => new Feder(0, 0, 90, 15)); this.soll = k.zettel.map(() => 0); this.male = true; }
  erledigt(i: number, anteil: number) { this.soll[i] = anteil; this.striche[i].ziel = anteil; this.klopf.stoss(1.5); }
  tick(dt: number) {
    this.objekt.scale.setScalar(1 + this.klopf.tick(dt) * 0.12);
    let laeuft = this.male; for (const s of this.striche) { if (Math.abs(s.ziel - s.wert) > 0.002 || Math.abs(s.tempo) > 0.01) { s.tick(dt); laeuft = true; } }
    if (!laeuft || !this.kunde) return; this.male = false; const k = this.kunde;
    this.blatt.zeichne((c, b, h) => {
      const z = wuerfel(k.nummer * 31 + k.zettel.length);
      if (k.nummer % 3 === 0) { c.strokeStyle = T.zart; c.lineWidth = 2; for (let y = 90; y < h; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(b, y); c.stroke(); } for (let x = 20; x < b; x += 34) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } }
      else if (k.nummer % 3 === 1) { c.strokeStyle = T.halb; c.lineWidth = 3; for (let y = 200; y < h; y += 104) { c.beginPath(); c.moveTo(0, y); c.lineTo(b, y); c.stroke(); } }
      // Fahrkartennummer in der Ecke
      c.save(); c.translate(b - 78, 74); c.rotate(0.09); c.strokeStyle = T.rot; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 52, 0, 7); c.stroke(); c.fillStyle = T.rot; c.font = `62px ${TITEL}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(k.nummer), 0, 4); c.restore();
      const n = k.zettel.length, gr = n > 4 ? 54 : 76, abst = n > 4 ? 86 : 118; c.fillStyle = T.petrol; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      k.zettel.forEach((p, i) => {
        const y = 212 + i * abst, x = 38 + z() * 16, t = (p.stueck > 1 ? p.stueck + ' × ' : '') + NAME[p.ware]; c.save(); c.translate(x, y); c.rotate((z() - 0.6) * 0.045); let g = gr; c.font = `${g}px ${HAND}`; let br = c.measureText(t).width; if (br > b - 80) { g *= (b - 80) / br; c.font = `${g}px ${HAND}`; br = b - 80; } c.fillText(t, 0, 0);
        const v = klemm(this.striche[i].wert); if (v > 0.01) { c.strokeStyle = T.petrol; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); for (let q = 0; q <= 1; q += 0.04) c.lineTo(-14 + (br + 30) * v * q, -g * 0.3 + Math.sin(q * v * 7 + i) * 6 - q * v * 6); c.stroke(); } c.restore();
      });
    });
  }
}
/** Pult, an dem der Zettel lehnt */
export function pultBauen() { const g = new Group(); g.add(new Bau().kasten(0.36, 0.012, 0.36, 0, 0.15, -0.02, D, { rx: 0.96, fase: 0.004 }).kasten(0.36, 0.028, 0.03, 0, 0.018, 0.13, RB, { fase: 0.008 }).kasten(0.03, 0.24, 0.02, -0.12, 0.12, -0.12, D).kasten(0.03, 0.24, 0.02, 0.12, 0.12, -0.12, D).fertig({ linie: 0.18 })); return g; }

/** Keil unter dem Tablett, damit man in die Fächer sieht */
export function tablettKeil(p: Vector3) { const g = new Bau(); for (const x of [-0.3, 0.3]) g.kasten(0.05, 0.13, 0.04, p.x + x, TRESEN + 0.06, p.z - 0.17, RB, { fase: 0.008 }); return g.fertig({ linie: 0.18 }); }
export class Muenzteller {
  readonly objekt = new Group(); readonly muenzen: Object3D[] = []; readonly fang = fang(0.24, 0.12, 0.24, 0.05);
  constructor(n: number) {
    const t = modell('muenzteller', [0.2, 0.04, 0.2]); if (hatModell('muenzteller')) this.objekt.add(t); else this.objekt.add(new Bau().rolle(0.1, 0.075, 0.03, 0, 0.015, 0, RB, { seg: 32 }).rolle(0.088, 0.088, 0.004, 0, 0.031, 0, D, { seg: 32 }).fertig({ linie: 0.12 }));
    for (let i = 0; i < n; i++) { const m = muenzeBauen(); const w = i * 2.4; m.position.set(Math.cos(w) * 0.035 * (i ? 1 : 0.4), 0.034 + Math.floor(i / 3) * 0.009, Math.sin(w) * 0.035); m.rotation.y = i; this.muenzen.push(m); this.objekt.add(m); }
    const s = new Blatt(300, 80).zeichne((c, b, h) => { c.strokeStyle = T.rot; c.lineWidth = 5; c.strokeRect(5, 5, b - 10, h - 10); c.fillStyle = T.petrol; c.font = `600 40px ${JOST}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('zahlt die Reederei', b / 2, h / 2 + 2, b - 34); }).tafel(0.2, 0.053, { schatten: 0.1 }); s.position.set(0, 0.028, 0.125); s.rotation.x = -0.5; this.objekt.add(s, this.fang);
  }
}
/** Münze, etwas größer als echt, damit man sie greifen kann */
export function muenzeBauen() { const g = new Group(); if (hatModell('muenze')) { const m = modell('muenze', [0.03, 0.004, 0.03]); m.scale.setScalar(1.9); g.add(m); } else g.add(new Bau().rolle(0.029, 0.029, 0.007, 0, 0, 0, W, { seg: 28 }).dazu(new Bau().rolle(0.02, 0.02, 0.009, 0, 0, 0, D, { seg: 24 }).fertig().geometry, D).fertig({ linie: 0.05 })); return g; }
export const hoch = new Vector3(0, 1, 0);

/** Ständer für den Drahtkorb mit den Kleinigkeiten, von der Kundenseite aus erreichbar */
export function korbStaender(p: Vector3) { return new Bau().rolle(0.012, 0.012, p.y - TRESEN, p.x, (p.y + TRESEN) / 2, p.z, W, { seg: 10 }).rolle(0.05, 0.06, 0.02, p.x, TRESEN + 0.01, p.z, D).fertig({ linie: 0.44 }); }
