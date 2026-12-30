import { AmbientLight, BoxGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group, InstancedMesh, LatheGeometry, Mesh, Object3D, Plane, PlaneGeometry, PointLight, SphereGeometry, Vector2, Vector3 } from 'three';
import { Feder, K, klemm, wuerfel } from '../kern/bewegung';
import { Meer } from '../kern/meer';
import type { Jahr } from '../daten/typen';
import type { Welt } from '../kern/szene';
import type { SalonBild } from '../drehbuch/buehnenbild';
import { tintenMaterial } from '../kern/material';
import { modell } from '../modelle/modelle';
import { type FigurArt, neueFigur, SprechSzeneBasis } from './land/sprechszene';
import { backe, flaeche, kasten, leinwand, netz, platte, schriftenDa, tinte } from './kai/helfer';
import { himmel, Moewen } from './kai/kulisse';
import { Knobeltisch } from './kai/knobeln';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const HINTEN = -3.1, BANK_Z = -2.52, TISCH_Z = -1.72, DECKE = 2.55, BREIT = 4.7;
interface Platz { x: number; wer: string | null; kissen: Mesh; gasse: number; nachbarn: string[] }

/** SALON 1996: Oberdeck der Goldbutt. Fensterbank längs, Käthe in der Mitte, der Platz neben ihr ist frei. */
export default class Salon extends SprechSzeneBasis implements SalonBild {
  private meer!: Meer; private aussen = new Group(); private pendel: { o: Object3D; f: Feder; k: number }[] = []; private kugel!: Object3D; private flecken!: InstancedMesh; private fleckenAn = new Feder(0.35, 0.35, 5, 4);
  private plaetzeListe: Record<string, Platz> = {}; private paare: { a: FigurArt; b: FigurArt; mitte: Vector3; phase: number; tempo: number }[] = []; private tanzt = false; private spieler!: FigurArt; private hebt = new Map<string, { hoch: Feder; kipp: Feder }>(); private moewen!: Moewen;
  private wiegen = 1; private tisch!: Knobeltisch; private walzen: Object3D[] = []; private walzT = 0; private karten: Object3D[] = [];
  constructor(w: Welt, j: Jahr) { super(w, j); this.kamera.near = 0.08; this.kamera.far = 2200; }

  async bauen() {
    await schriftenDa(); const s = this.szene; this.welt.druck.u.uPlatteY.value = 1; this.raum(); this.moeblieren(); this.schmuck();
    // draußen
    this.meer = new Meer({ groesse: [900, 1300], segmente: 90, seegang: 0.22, reihe: 0.7 }); this.meer.objekt.position.set(0, -4.6, -665); this.aussen.add(this.meer.objekt, himmel('mai')); this.moewen = new Moewen(5, V(0, 2, -15), 9, [], 5); this.aussen.add(this.moewen.gruppe); s.add(this.aussen);
    s.add(new AmbientLight(new Color(1, 0, 0), 2.35)); const so = new DirectionalLight(new Color(1, 0, 0), 1.25); so.position.set(-3.2, 6.5, 6.5); so.target.position.set(0, 0.4, -1.4); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); so.shadow.bias = -0.0006; so.shadow.normalBias = 0.02; so.shadow.radius = 3; Object.assign(so.shadow.camera, { left: -6, right: 6, top: 5, bottom: -4, near: 1, far: 18 }); s.add(so, so.target); const p = new PointLight(new Color(1, 0, 0), 5, 7, 1.6); p.position.set(0, 2.2, -1.2); s.add(p);
    this.orte = { draussen: { p: [-6.2, 0, 0.9] }, bank: { p: [0.42, 0, BANK_Z], dreh: 0, sitzt: true } };
    for (const [k, x] of Object.entries({ kaethe: 0.4, elf: -0.4, l1: -3.35, l2: -2.58, links: -1.82, rechts: 1.86, r1: 2.62, r2: 3.38 })) this.orte[k] = { p: [x, 0, BANK_Z], dreh: 0, sitzt: true };
    this.orte.warten0 = { p: [-1.7, 0, 0.6], dreh: 24 }; this.orte.warten1 = { p: [-0.95, 0, 0.8], dreh: 12 }; this.orte.warten2 = { p: [-2.45, 0, 0.4], dreh: 34 };
    this.ausschnitte = { ganz: { p: [0.1, 1.72, 5.1], z: [0, 0.98, -2], fov: 40 }, kaethe: { p: [0.35, 1.38, 0.55], z: [0.1, 1.06, -2.5], fov: 34 }, tisch: { p: [0, 1.6, -0.3], z: [0, 0.98, -1.95], fov: 43 }, tanzk: { p: [0.75, 1.5, 3.75], z: [0.12, 0.98, -2.2], fov: 35 }, tanz: { p: [-0.5, 1.7, 5], z: [0.1, 0.98, -1.4], fov: 41 } };
    for (const [w, o] of [['kaethe_1996', 'kaethe'], ['gast_05', 'l1'], ['gast_02', 'l2'], ['gast_07', 'r1'], ['gast_10', 'r2']]) this.stelle(w, o);
    this.schnitt('ganz');
  }

  private raum() {
    const s = this.szene; const f: Object3D[] = [];
    const teppich = leinwand(512, 512, (g, b, h) => { g.fillStyle = platte(1); g.fillRect(0, 0, b, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = (x + 0.5 + (y % 2) * 0.5) * 128, Y = (y + 0.5) * 128; for (const [r, c] of [[34, platte(1, 0, 1)], [21, platte(1)], [12, platte(0)], [6, platte(1)]] as const) for (const dx of [0, -512]) { g.fillStyle = c; g.beginPath(); g.moveTo(X + dx, Y - r * 1.3); g.lineTo(X + dx + r, Y); g.lineTo(X + dx, Y + r * 1.3); g.lineTo(X + dx - r, Y); g.fill(); } } }, [4.4, 3.7]);
    const boden = new Mesh(new PlaneGeometry(9.6, 8).rotateX(-Math.PI / 2), tintenMaterial({ karte: teppich, linie: 0.1 })); boden.position.set(0, 0, 0.9); boden.receiveShadow = true; s.add(boden);
    // Rückwand mit gerundeten Fenstern: eine Fläche mit Löchern aus Streifen
    const n = 7, abst = 1.32, fb = 0.98, fy = 1.08, fh = 0.86; const holz = tinte(0.93), hell = tinte(0);
    f.push(kasten(9.6, fy, 0.12, holz, 0, 0, HINTEN, { linie: 0.22 }), kasten(9.6, DECKE - fy - fh, 0.12, hell, 0, fy + fh, HINTEN, { linie: 0.3 })); for (let i = 0; i <= n; i++) { const x = (i - n / 2) * abst; f.push(kasten(abst - fb, fh, 0.12, hell, x, fy, HINTEN, { linie: 0.3 })); }
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * abst; for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const e = netz(flaeche([[0, 0], [0.16, 0], [0.09, 0.025], [0.045, 0.055], [0.02, 0.1], [0, 0.17]], 0.12), hell, { linie: 0.3 }); e.scale.set(-sx, -sy, 1); e.position.set(x + sx * fb / 2, fy + fh / 2 + sy * fh / 2, HINTEN - 0.06); f.push(e); }
      for (const [w, h, dx, dy] of [[fb + 0.1, 0.045, 0, -0.045], [fb + 0.1, 0.045, 0, fh], [0.045, fh, fb / 2 + 0.025, 0], [0.045, fh, -fb / 2 - 0.025, 0]]) f.push(kasten(w, h, 0.05, tinte(1), x + dx, fy + dy, HINTEN + 0.08, { linie: 0.45 }));
      for (const q of [-1, 1]) for (let k = 0; k < 3; k++) f.push(kasten(0.065, fh + 0.2, 0.05, tinte(0, 0, k % 2 ? 1 : 0.9), x + q * (abst / 2 - 0.03 - k * 0.058), fy - 0.1, HINTEN + 0.12 + (k % 2) * 0.02, { linie: 0.5 + (k % 2) * 0.12 })); }
    f.push(kasten(9.6, 0.05, 0.1, tinte(1), 0, fy + fh + 0.12, HINTEN + 0.13, { linie: 0.6 })); for (let i = 0; i < 24; i++) f.push(kasten(0.02, 0.6, 0.01, tinte(0.2), -4.6 + i * 0.4, 0.42, HINTEN + 0.065, { linie: 0.5 }));
    for (const q of [-1, 1]) { f.push(kasten(0.1, DECKE, 9, hell, q * (BREIT + 0.05), 0, 1, { linie: 0.35 }), kasten(0.12, 1.05, 9, holz, q * (BREIT + 0.03), 0, 1, { linie: 0.24 }), kasten(0.14, 0.05, 9, tinte(1), q * (BREIT + 0.02), 1.05, 1, { linie: 0.6 })); }
    f.push(kasten(9.6, 0.1, 9, tinte(0.04), 0, DECKE, 1, { linie: 0.7 })); for (let i = 0; i < 6; i++) f.push(kasten(9.6, 0.07, 0.09, tinte(0.12), 0, DECKE - 0.07, HINTEN + 0.8 + i * 1.15, { linie: 0.76 }));
    // Rettungsring, Notausgang-lose Tür links
    f.push(kasten(0.05, 2, 0.9, tinte(0.05), -BREIT + 0.03, 0, 0.9, { linie: 0.8 }), kasten(0.04, 0.07, 0.07, tinte(1), -BREIT + 0.07, 1, 0.6)); const b = backe(f); b.castShadow = false; s.add(b);
  }
  private moeblieren() {
    const s = this.szene, f: Object3D[] = [], z = wuerfel(5); const rot = tinte(0, 0, 1);
    // Polsterbank mit Knopfreihe
    f.push(kasten(8.8, 0.3, 0.52, tinte(1), 0, 0, BANK_Z - 0.06, { linie: 0.2 })); for (let i = 0; i < 11; i++) { const x = (i - 5) * 0.8; const a = netz(new BoxGeometry(0.79, 0.15, 0.58, 1, 1, 1), rot, { linie: 0.4 + (i % 2) * 0.1 }); a.position.set(x, 0.375, BANK_Z); const l = kasten(0.79, 0.5, 0.13, rot, x, 0.47, HINTEN + 0.18, { linie: 0.55 + (i % 2) * 0.1 }); l.rotation.x = -0.1; f.push(a, l); for (let k = 0; k < 2; k++) { const kn = netz(new SphereGeometry(0.018, 6, 5), tinte(0.1)); kn.position.set(x - 0.18 + k * 0.36, 0.76, HINTEN + 0.225); f.push(kn); } }
    // Tische
    const nummer = (t: string) => leinwand(128, 96, (g) => { g.strokeStyle = platte(1); g.lineWidth = 6; g.strokeRect(6, 6, 116, 84); g.fillStyle = platte(1); g.font = '66px Caprasimo'; g.textAlign = 'center'; g.fillText(t, 64, 72); });
    for (const x of [-2.6, 0, 2.62]) { const b = x ? 2.1 : 1.7; f.push(kasten(b, 0.035, 0.66, tinte(0.03), x, 0.715, TISCH_Z, { linie: 0.15 }), kasten(b + 0.02, 0.045, 0.68, tinte(1), x, 0.68, TISCH_Z, { linie: 0.3 }), kasten(0.1, 0.66, 0.1, tinte(0.1), x, 0.03, TISCH_Z, { linie: 0.5 }), kasten(0.62, 0.04, 0.46, tinte(1), x, 0, TISCH_Z, { linie: 0.4 })); }
    const steh = (n: string, m: [number, number, number], x: number, zz: number, d = 0, k = 1) => { const o = modell(n, m, tinte(0)); o.position.set(x, 0.75, zz); o.rotation.y = d; o.scale.multiplyScalar(k); f.push(o); };
    for (const [x, zz] of [[-3.3, -1.84], [-2.65, -1.9], [3.3, -1.86], [2.55, -1.92], [0.62, -1.93]]) steh('tasse', [0.1, 0.08, 0.1], x, zz, z() * 6); steh('kanne', [0.16, 0.24, 0.16], -2.95, -1.62, 0.7); steh('kanne', [0.16, 0.24, 0.16], 3, -1.6, 2.4);
    for (const x of [-2.05, 2.1]) { const v = netz(new LatheGeometry([[0.001, 0], [0.035, 0], [0.045, 0.05], [0.02, 0.1], [0.026, 0.13]].map(([a, b]) => new Vector2(a, b)), 12), tinte(1)); v.position.set(x, 0.75, -1.62); f.push(v); for (let i = 0; i < 3; i++) { const n = netz(new SphereGeometry(0.03, 8, 6), i % 2 ? tinte(0) : rot); n.position.set(x + (i - 1) * 0.045, 0.94 + (i % 2) * 0.04, -1.62); f.push(n, kasten(0.006, 0.1, 0.006, tinte(1), x + (i - 1) * 0.025, 0.86, -1.62)); } }
    // Orgel des Alleinunterhalters
    const o = new Group(); o.add(kasten(1.15, 0.62, 0.42, tinte(0.95), 0, 0.12, 0, { linie: 0.25 }), kasten(1.2, 0.05, 0.62, tinte(1), 0, 0.74, 0.04, { linie: 0.4 }), kasten(1.08, 0.035, 0.17, tinte(0), 0, 0.79, 0.22, { linie: 0.5 }), kasten(1.08, 0.12, 0.17, tinte(1, 0, 0.6), 0, 0.79, 0.04, { linie: 0.6 }), kasten(1.08, 0.03, 0.15, tinte(0), 0, 0.91, 0.05, { linie: 0.55 }), kasten(1.2, 0.36, 0.05, tinte(0, 0, 1), 0, 0.79, -0.16, { linie: 0.7 })); for (let i = 0; i < 24; i++) for (const [y, zz] of [[0.825, 0.2], [0.94, 0.04]]) if (i % 7 !== 2 && i % 7 !== 6) o.add(kasten(0.02, 0.014, 0.085, tinte(1), -0.5 + i * 0.0435, y, zz)); for (let i = 0; i < 9; i++) o.add(kasten(0.035, 0.02, 0.012, tinte(i % 3 ? 0 : 0.1, 0, i % 3 ? 0 : 1), -0.4 + i * 0.1, 0.84, 0.13));
    const blatt = kasten(0.42, 0.28, 0.012, tinte(0), 0, 1.0, -0.16, { linie: 0.3 }); o.add(blatt); for (let i = 0; i < 5; i++) o.add(kasten(0.34, 0.006, 0.002, tinte(1), 0, 1.04 + i * 0.045, -0.152)); for (const q of [-1, 1]) { const box = new Group(); box.add(kasten(0.4, 0.72, 0.3, tinte(0), 0, 0, 0, { linie: 0.4 })); for (const y of [0.2, 0.52]) { const m = netz(new CylinderGeometry(0.13, 0.13, 0.02, 18).rotateX(Math.PI / 2), tinte(1)); m.position.set(0, y, q * -0.155); box.add(m); } box.position.set(q * 0.88, 0, -0.1); o.add(box); }
    const schild = new Mesh(new PlaneGeometry(1.06, 0.34), tintenMaterial({ farbe: tinte(1, 1, 1), linie: 0.75, karte: leinwand(640, 200, (g) => { g.fillStyle = platte(0, 0, 1); g.fillRect(0, 0, 640, 200); g.globalCompositeOperation = 'source-over'; g.fillStyle = platte(0); g.font = '74px Caprasimo'; g.textAlign = 'center'; g.fillText('Musik & Tanz', 320, 124); }) })); schild.position.set(0, 0.42, -0.215); schild.rotation.y = Math.PI; o.add(schild);
    o.position.set(3.15, 0, -0.15); o.rotation.y = Math.PI - 0.62; o.updateMatrixWorld(true); s.add(o); const og = o.clone(); void og; for (const c of [...o.children]) if (c !== schild) { c.removeFromParent(); const h = new Group(); h.position.copy(o.position); h.rotation.copy(o.rotation); h.add(c); f.push(h); }
    this.spieler = neueFigur('gast_09'); this.spieler.objekt.position.set(3.15 + Math.sin(Math.PI - 0.62) * 0.58, 0, -0.15 + Math.cos(Math.PI - 0.62) * 0.58); this.spieler.objekt.rotation.y = -0.62; s.add(this.spieler.objekt);
    // Groschenautomat
    const au = modell('automat', [0.6, 1.7, 0.5], tinte(0, 0, 1)); au.position.set(-4.2, 0, -1.55); au.rotation.y = 0.75; s.add(au); au.traverse((x) => { if (/walze|rolle/i.test(x.name)) this.walzen.push(x); });
    let ruht = false; this.welt.eingabe.greifbar({ objekt: au, name: 'Groschenautomat', cursor: 'klick', aktiv: () => !ruht, klick: () => { ruht = true; this.welt.ton.spiel('muenze'); this.walzT = 2.2; const x = au.position.x; void this.bew.tween(2.2, (v) => { au.position.x = x + Math.sin(v * 90) * 0.006 * (1 - v); }, K.linear).then(() => { this.welt.ton.spiel('muenze', { tonhoehe: 0.8 }); ruht = false; }); } });
    s.add(backe(f));
    for (const [t, x] of [['10', 0.4], ['11', -0.4]] as const) { const k = new Mesh(new PlaneGeometry(0.15, 0.112), tintenMaterial({ farbe: tinte(1, 1, 1), karte: nummer(t), linie: 0.7, doppelt: true })); k.position.set(x, 0.802, -1.44); k.rotation.x = -0.35; k.castShadow = true; s.add(k); this.karten.push(k); }
    for (const [k, x, gasse, nachbarn] of [['links', -1.82, -1.2, ['gast_02']], ['elf', -0.4, -1.2, ['kaethe_1996']], ['rechts', 1.86, 1.2, ['gast_07']]] as const) { const m = netz(new BoxGeometry(0.62, 0.05, 0.44), tinte(0), { linie: 0.9 }); m.position.set(x, 0.47, BANK_Z + 0.03); m.visible = false; s.add(m); this.plaetzeListe[k] = { x, wer: null, kissen: m, gasse, nachbarn: [...nachbarn] }; }
    this.tisch = new Knobeltisch(this); this.tisch.gruppe.position.set(0, 0.752, TISCH_Z); this.tisch.gruppe.visible = false; s.add(this.tisch.gruppe);
  }
  private schmuck() {
    const s = this.szene;
    // Papiergirlande: Ziehharmonika-Scheiben an Bögen, dazu Lampions
    const g: Object3D[] = []; const farben = [tinte(0, 0, 1), tinte(0), tinte(1)]; for (const [z, a, b] of [[-2.2, -4.5, 0], [-2.2, 0, 4.5], [0.6, -4.5, 0], [0.6, 0, 4.5]]) for (let i = 0; i <= 26; i++) { const t = i / 26, x = a + (b - a) * t, y = DECKE - 0.1 - Math.sin(t * Math.PI) * 0.34; const d = netz(new CylinderGeometry(0.055, 0.055, 0.075, 8).rotateZ(Math.PI / 2 + Math.cos(t * Math.PI) * 0.45), farben[i % 3], { linie: 0.2 + (i % 3) * 0.25 }); d.position.set(x, y, z); g.push(d); }
    const gir = backe(g, { ohneSchatten: true }); s.add(gir);
    for (const x of [-2.6, 2.62]) { const h = new Group(); h.position.set(x, DECKE - 0.06, TISCH_Z); const l = modell('lampe', [0.3, 0.25, 0.3], tinte(1)); l.position.y = -0.36; h.add(l, kasten(0.012, 0.38, 0.012, tinte(1), 0, -0.38, 0)); s.add(h); this.pendel.push({ o: h, f: new Feder(0, 0, 9, 0.5), k: 1 }); }
    const k = new Group(); k.position.set(0, DECKE - 0.05, 0.1); const ball = new Group(); ball.position.y = -0.46; const kern = new Mesh(new SphereGeometry(0.2, 18, 12), tintenMaterial({ farbe: tinte(1, 1, 1), linie: 0.65, karte: leinwand(512, 256, (c) => { const z = wuerfel(3); for (let y = 0; y < 14; y++) for (let x = 0; x < 28; x++) { c.fillStyle = platte([0, 0.1, 0.95, 0.35, 0][Math.floor(z() * 5)]); c.fillRect(x * 18.3 + 1.5, y * 18.3 + 1.5, 15.6, 15.6); } c.globalCompositeOperation = 'destination-over'; }) })); kern.castShadow = true; ball.add(kern); this.kugel = kern; k.add(ball, kasten(0.01, 0.3, 0.01, tinte(1), 0, -0.3, 0)); s.add(k); this.pendel.push({ o: k, f: new Feder(0, 0, 11, 0.5), k: 0.8 });
    this.flecken = new InstancedMesh(new CircleGeometry(1, 10), tintenMaterial({ farbe: tinte(0), leuchtet: true, doppelt: true, linie: 0.12 }), 54); this.flecken.frustumCulled = false; s.add(this.flecken);
  }

  protected ruf(wer: string) { this.stelle(wer, 'warten1'); }
  private nah = '';
  private async rahmen(n: string, sek = 1.6) { if (this.nah !== n) { this.nah = n; await this.blick(n, sek); } }
  async sag(wer: string, text: string, o: { dauer?: number; geste?: string; blick?: string } = {}) { void this.rahmen(this.tanzt ? 'tanzk' : 'kaethe', this.tanzt ? 3 : 1.6); await super.sag(wer, text, o); }

  // ───────── Plätze ─────────
  async plaetze(leute: string[]): Promise<{ nebenKaethe: string }> {
    void this.rahmen('ganz', 1.6); const e = this.welt.eingabe, P = this.plaetzeListe;
    leute.forEach((w, i) => { this.stelle(w, 'draussen'); const f = this.figuren.get(w)!; f.objekt.position.z += i * 0.5; void this.bew.warte(i * 0.4).then(() => this.kommt(w, `warten${i % 3}`, 1.35)); });
    await this.bew.warte(2.6 + leute.length * 0.4); this.welt.ui.hinweis('Nimm die Neuen an die Hand und zieh sie zu einem Platz.');
    await new Promise<void>((alle) => {
      let gesetzt = 0; const offen = new Set(leute), p = V(0, 0, 0), ab: (() => void)[] = []; let wahl = -1, ziel = '';
      const freie = () => Object.keys(P).filter((k) => !P[k].wer);
      const zeige = (k: string) => { ziel = k; for (const [n, q] of Object.entries(P)) { q.kissen.visible = !!k && !q.wer; q.kissen.scale.setScalar(n === k ? 1.12 : 0.86); q.kissen.position.y = n === k ? 0.5 : 0.47; } };
      const hin = (w: string, k: string) => { if (P[k].wer) return; P[k].wer = w; offen.delete(w); zeige(''); this.hebt.delete(w); this.figuren.get(w)!.objekt.position.y = 0; this.figuren.get(w)!.objekt.rotation.z = 0; this.welt.ton.spiel('schritt'); void this.setzeZu(w, k).then(() => { if (++gesetzt === leute.length) { ab.forEach((f) => f()); alle(); } }); };
      for (const w of leute) {
        const f = this.figuren.get(w)!; const heim = V(0, 0, 0);
        ab.push(e.greifbar({ objekt: f.objekt, name: 'Fahrgast', cursor: 'greifen', aktiv: () => offen.has(w), drueber: (an) => { if (an && offen.has(w)) f.blick(this.kamera.position.clone()); },
          start: () => { heim.copy(f.objekt.position); this.hebt.set(w, { hoch: new Feder(0, 0.2, 120, 11), kipp: new Feder(0, 0, 60, 5) }); this.welt.ton.spiel('greifen'); f.geste('schultern'); zeige(freie()[0]); },
          zug: () => { const q = e.aufEbene(new Plane(V(0, 1, 0), -0.95), p); if (!q) return; const o = f.objekt.position, x = klemm(q.x, -4.2, 4.2), zz = klemm(q.z + 0.1, -1.15, 1.9), h = this.hebt.get(w); if (h) h.kipp.ziel = klemm((x - o.x) * -1.1, -0.5, 0.5); o.x += (x - o.x) * 0.22; o.z += (zz - o.z) * 0.22; let best = freie()[0]; for (const k of freie()) if (Math.abs(P[k].x - o.x) < Math.abs(P[best].x - o.x)) best = k; zeige(best); },
          ende: () => { const o = f.objekt.position; if (o.z < 0.35 && ziel) hin(w, ziel); else { this.hebt.get(w)!.hoch.ziel = 0; zeige(''); void this.bew.warte(0.4).then(() => { if (offen.has(w)) { this.hebt.delete(w); o.y = 0; f.objekt.rotation.z = 0; } }); void f.gehe(heim, 1.2); } } }));
      }
      ab.push(e.taste((c) => { const l = [...offen]; if (!l.length) return; const fr = freie(); if (c === 'ArrowUp' || c === 'ArrowDown' || wahl < 0) { wahl = (wahl + 1) % l.length; this.figuren.get(l[wahl])!.geste('winken'); zeige(fr[0]); if (c !== 'Space' && c !== 'Enter') return; return; } wahl %= l.length;
        if (c === 'ArrowLeft' || c === 'ArrowRight') zeige(fr[(fr.indexOf(ziel) + (c === 'ArrowRight' ? 1 : fr.length - 1)) % fr.length]); else if (c === 'Space' || c === 'Enter') { hin(l[wahl], fr.includes(ziel) ? ziel : fr[0]); wahl = -1; } }));
    });
    this.welt.ui.hinweis(null); await this.bew.warte(0.8); return { nebenKaethe: P.elf.wer! };
  }
  private async setzeZu(w: string, k: string) {
    const P = this.plaetzeListe[k], f = this.figuren.get(w)!; this.orte[k] = { p: [P.x, 0, BANK_Z], dreh: 0, sitzt: true }; f.blick(null);
    await f.gehe(V(P.gasse, 0, -1.05), 1.3); for (const n of P.nachbarn) { const g = this.figuren.get(n); g?.blick(this.kopfVon(w)); if (g) this.ruecken(g, Math.sign(g.objekt.position.x - P.x) * 0.07); }
    await f.gehe(V(P.gasse, 0, BANK_Z + 0.22), 1.1); await f.gehe(V(P.x, 0, BANK_Z + 0.1), 1); this.welt.ton.spiel('ablegen', { laut: 0.5 });
    const o = f.objekt, r = o.rotation.y, z0 = o.position.z; f.setz(true); await this.bew.tween(0.45, (v) => { o.rotation.y = r + Math.atan2(Math.sin(-r), Math.cos(-r)) * v; o.position.z = z0 + (BANK_Z - z0) * v; }); (this as unknown as { stehtBei: Map<string, string> }).stehtBei.set(w, k);
    const n = this.figuren.get(P.nachbarn[0]); if (n) { n.blick(this.kopfVon(w)); f.blick(this.kopfVon(P.nachbarn[0])); const paar = `${w}>${k}`; const REAKTION: Record<string, [string, string]> = { 'gerda>elf': ['schultern', 'nicken'], 'gast_14>elf': ['freuen', 'schuetteln'], 'gast_16>elf': ['nicken', 'nicken'], 'gerda>links': ['nicken', 'freuen'], 'gast_14>rechts': ['winken', 'freuen'], 'gast_16>links': ['seufzen', 'seufzen'], 'gast_16>rechts': ['freuen', 'nicken'], 'gast_14>links': ['nicken', 'schultern'], 'gerda>rechts': ['nicken', 'winken'] }; const [a, b] = REAKTION[paar] ?? ['nicken', 'nicken']; f.geste(a); await this.bew.warte(0.55); n.geste(b); await this.bew.warte(1); }
  }
  private ruecken(f: FigurArt, d: number) { const o = f.objekt, x = o.position.x; void this.bew.tween(0.5, (v) => { o.position.x = x + d * v; o.position.y = Math.abs(Math.sin(v * Math.PI * 2)) * 0.03; }); }

  // ───────── Knobeln ─────────
  async knobeln(runden: number) {
    await this.rahmen('tisch', 1.8); this.tisch.gruppe.visible = true; this.karten.forEach((x) => { x.visible = false; }); const k = this.figuren.get('kaethe_1996')!; const alt = this.wiegen; this.wiegen = 0.5;
    await this.tisch.spielen(runden, k, this.kamera, this.figuren.get(this.plaetzeListe.elf.wer ?? '') ?? null); this.wiegen = alt; await this.bew.warte(0.4); this.tisch.gruppe.visible = false; this.karten.forEach((x) => { x.visible = true; }); await this.rahmen('kaethe', 1.6);
  }

  // ───────── Tanz ─────────
  tanz(an: boolean) {
    this.tanzt = an; this.fleckenAn.ziel = an ? 1 : 0.35; if (!an) { for (const p of this.paare) this.szene.remove(p.a.objekt, p.b.objekt); this.paare = []; return; } if (this.paare.length) return; void this.rahmen('tanzk', 3.2); // zurücktreten: Die Tanzenden brauchen Platz im Bild
    [['gast_03', 'gast_08'], ['gast_04', 'gast_11'], ['gast_01', 'gast_12']].forEach(([a, b], i) => { const p = { a: neueFigur(a), b: neueFigur(b), mitte: V([-1.5, 1.95, -3.5][i], 0, [-0.35, -0.7, -0.75][i]), phase: i * 2.1, tempo: 0.85 + i * 0.12 }; this.szene.add(p.a.objekt, p.b.objekt); this.paare.push(p); });
  }
  private arme(f: FigurArt, l: [number, number], r: [number, number]) { const a = f.objekt.getObjectByName('armL'), b = f.objekt.getObjectByName('armR'); a?.rotation.set(l[0], 0, l[1]); b?.rotation.set(r[0], 0, r[1]); }

  private fo = new Object3D(); private zf = Array.from({ length: 108 }, wuerfel(17));
  tick(dt: number, zeit: number) {
    const ruhig = this.welt.wenigerBewegung ? 0.25 : 1, w = Math.sin(zeit * 0.62) * 0.022 * ruhig * this.wiegen, nick = Math.sin(zeit * 0.47 + 1) * 0.5 * ruhig * this.wiegen; this.kameraZusatz.roll = w * 0.55; this.aussen.rotation.z = -w * 0.8; this.aussen.position.y = nick; super.tick(dt, zeit); this.aussen.rotation.x = -Math.atan((this.kamera.position.y - 1.47) / (this.kamera.position.z - HINTEN));
    this.meer.tick(zeit); this.moewen.tick(dt, zeit);
    for (const p of this.pendel) { p.f.ziel = -w * 3.2 * p.k; p.o.rotation.z = p.f.tick(dt); p.o.rotation.x = p.o.rotation.z * 0.3; } this.kugel.rotation.y = zeit * (this.tanzt ? 0.7 : 0.25);
    for (const [n, h] of this.hebt) { const f = this.figuren.get(n)!; f.objekt.position.y = h.hoch.tick(dt); f.objekt.rotation.z = h.kipp.tick(dt); }
    // Musik in den Knochen
    const takt = zeit * 5.2; this.spieler.tick(dt, zeit); this.spieler.setz(true); this.arme(this.spieler, [-0.95 + Math.sin(takt) * 0.12, 0.12 + Math.sin(zeit * 1.3) * 0.18], [-0.95 + Math.cos(takt * 1.5) * 0.14, -0.12 + Math.sin(zeit * 0.9) * 0.2]); this.spieler.objekt.rotation.z = Math.sin(takt / 2) * 0.03;
    for (const p of this.paare) { const a = zeit * p.tempo + p.phase, m = p.mitte, dx = Math.sin(a) * 0.23, dz = Math.cos(a) * 0.23, x = m.x + Math.sin(zeit * 0.31 + p.phase) * 0.3, z = m.z + Math.cos(zeit * 0.27 + p.phase) * 0.18, hoch = Math.abs(Math.sin(takt / 2)) * 0.035 * ruhig; for (const [f, q] of [[p.a, 1], [p.b, -1]] as const) { f.tick(dt, zeit); f.objekt.position.set(x + dx * q, hoch, z + dz * q); f.objekt.rotation.set(0, a + (q > 0 ? Math.PI : 0), Math.sin(takt / 2) * 0.05 * q - w); this.arme(f, [-1.25, q > 0 ? 0.55 : -0.05], [-1.15, q > 0 ? 0.1 : -0.55]); } }
    // Lichtflecken der Kugel auf Boden und Wänden
    const an = this.fleckenAn.tick(dt), o = this.fo; const kx = 0, ky = 2.05, kz = 0.1, dreh = this.kugel.rotation.y; for (let i = 0; i < 54; i++) { const l = this.zf[i * 2] * 6.283 + dreh, n = -1.05 + this.zf[i * 2 + 1] * 0.95; const c = Math.cos(n), rx = Math.cos(l) * c, ry = Math.sin(n), rz = Math.sin(l) * c; let t = 1e9, art = 0; if (ry < 0) { t = -ky / ry; } const tx = (Math.sign(rx) * (BREIT - 0.02) - kx) / rx, tz = (HINTEN + 0.075 - kz) / rz; if (tx > 0 && tx < t) { t = tx; art = 1; } if (tz > 0 && tz < t) { t = tz; art = 2; } const g = t > 7 || art === 2 || (art === 1 && ky + ry * t > 1) ? 1e-4 : an * (0.028 + t * 0.012); o.position.set(kx + rx * t, ky + ry * t, kz + rz * t); if (art === 0) { o.position.y = 0.006; o.rotation.set(-Math.PI / 2, 0, -l + Math.PI / 2); o.scale.set(g, g * Math.min(2.4, 1 / Math.max(0.2, -ry)), 1); } else { o.rotation.set(0, art === 1 ? Math.PI / 2 : 0, 0); o.scale.set(g, g, 1); } o.updateMatrix(); this.flecken.setMatrixAt(i, o.matrix); } this.flecken.instanceMatrix.needsUpdate = true;
    if (this.walzT > 0) { this.walzT -= dt; this.walzen.forEach((x, i) => { if (this.walzT > 0.5 - i * 0.2) x.rotation.x += dt * (14 + i * 3); }); }
  }
}

export async function probe(s: Salon, p: URLSearchParams) {
  const w = p.get('was'); if (p.has('blick')) s.schnitt(p.get('blick')!);
  if (w === 'plaetze') return s.plaetze(['gerda', 'gast_14', 'gast_16']); if (w === 'knobeln') { await s.knobeln(3); return 'fertig'; } if (w === 'tanz') { s.tanz(true); if (!p.has('blick')) s.schnitt('tanz'); }
  if (w === 'sag') { s.tanz(true); await s.sag('kaethe_1996', 'Früher sind wir wegen der Butter gefahren.', { dauer: 9 }); }
  return undefined;
}
