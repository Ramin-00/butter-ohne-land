/**
 * LADEN HARMS, Niendorf. Alles in Petrol auf Papier, kein Gelb: auch die Butter ist papierweiß.
 * Raum: Theke längs X um den Ursprung, Kundschaft bei +Z, Vater bei -Z. Rückwand mit Regal und Fenster zur See, Vorderwand mit Ladentür zur Straße.
 */
import { AmbientLight, BoxGeometry, CircleGeometry, type BufferAttribute, Color, DirectionalLight, Group, type Mesh, type Object3D, Plane, PlaneGeometry, PointLight, Vector3 } from 'three';
import type { LadenBild } from '../drehbuch/buehnenbild';
import type { Jahr } from '../daten/typen';
import type { Szene } from '../kern/szene';
import { Feder, K, klemm, misch } from '../kern/bewegung';
import type { Greifbar } from '../kern/eingabe';
import { tinte } from '../kern/farben';
import { Meer } from '../kern/meer';
import { hatModell, modell } from '../modelle/modelle';
import { band, deck, Halter, kasten, knoten, ladenpapier, leinwand, netz, Papier, regalware, rolle, schleife, schnur, schnurSetzen, schriften } from './land/kram';
import { neueFigur, type FigurArt, SprechSzeneBasis } from './land/sprechszene';

const THEKE = 0.95;
/** Butterriegel: 1 cm Dicke = 100 g */
const RH = 0.1, RT = 0.1099, GRAMM_JE_M = 10000;
const RIEGEL = 0.27, GIER = -0.62;
const LEER: Record<number, number> = { 1976: 1, 1978: 0.74, 1981: 0.46, 1985: 0.13 };
const v3 = new Vector3();

export default class Laden extends SprechSzeneBasis implements LadenBild {
  zeit: 'morgen' | 'abend' | 'leer' = 'morgen';
  private tasten = new Halter();
  private meer!: Meer; private schiff!: Object3D; private schiffFahrt = 0; private schiffTempo = 0;
  private waage!: { g: Object3D; balken: Object3D; links: Object3D; rechts: Object3D; arm: number; yl: number; yr: number };
  private neigung = 0; private neigTempo = 0; private last = 0; private gegen = 0; private anschlag = 0;
  private stueck = new Group(); private tuer!: { fluegel: Object3D; glocke: Object3D | null; auf: number };
  private glocke = new Feder(0, 0, 60, 1.4); private schild!: Group; private uhr!: { std: Object3D; min: Object3D; sek: Object3D };
  private uhrzeit = 5.75 * 60; private sekunde = 0; private uhrLaut = 0; private radioG!: Object3D; private radioAn = false; private radioT = 0;
  private lampe!: PointLight | null; private drahtDing!: Object3D; private arbeit = new Group(); private laeuft: ((dt: number, zeit: number) => void)[] = [];

  async bauen() {
    await schriften();
    const q = new URLSearchParams(location.search); if (q.get('szene') === 'laden' && q.get('zeit')) this.zeit = q.get('zeit') as 'abend';
    const abend = this.zeit === 'abend', leer = this.jahr === 1981 || this.zeit === 'leer', fuelle = LEER[this.jahr] ?? 0.1;
    if (leer) this.ich.add('vater');
    this.uhrzeit = abend ? 18 * 60 + 52 : leer ? 14 * 60 + 3 : 5 * 60 + 46;
    this.szene.add(this.arbeit);
    this.raum(abend); this.einrichtung(fuelle); this.aussen(abend); this.licht(abend);
    this.orte = {
      vater: { p: [-0.34, 0, -0.78], dreh: 6 }, theke: { p: [0.22, 0, 0.86], dreh: 186 }, draussen: { p: [-1.0, 0, 5.2], dreh: 180 }, tuer: { p: [-1.0, 0, 2.3], dreh: 180 },
    };
    this.eingang = 'draussen'; this.wege = { 'draussen>theke': [[-1.0, 0, 3.2], [-0.8, 0, 2.2]], 'draussen>tuer': [[-1.0, 0, 3.2]] };
    this.ausschnitte = {
      theke: { p: [0.42, 1.6, 2.25], z: [0.12, 1.24, -0.6], fov: 34 },
      schnitt: { p: [0.17, 1.32, 0.62], z: [-0.03, 1.115, -0.05], fov: 47 },
      waage: { p: [0.62, 1.5, 1.35], z: [0.26, 1.2, -0.1], fov: 38 },
      papier: { p: [0.14, 1.62, 0.95], z: [0.08, 1.0, 0.03], fov: 36 },
      stueck: { p: [0.2, 1.42, 1.18], z: [-0.04, 1.17, -0.2], fov: 40 },
      fenster: { p: [0.75, 1.5, 0.55], z: [1.1, 1.46, -2], fov: 30 },
      hinten: { p: [-0.42, 1.66, -1.4], z: [0.02, 1.27, 1.4], fov: 46 },
      wisch: { p: [-0.25, 1.62, -1.15], z: [0.05, 1.12, 0.7], fov: 48 },
      tuer: { p: [-0.55, 1.6, 0.95], z: [-0.95, 1.5, 3], fov: 34 },
      schiff: { p: [-0.1, 1.58, -0.6], z: [1.32, 1.4, 3], fov: 30 },
      strasse: { p: [0.4, 1.58, 0.5], z: [0.75, 1.5, 3], fov: 40 },
    };
    if (leer) this.schnitt('hinten'); else { this.schnitt('theke'); this.stelle('vater', 'vater'); }
  }

  // ───────────────────────── Raum ─────────────────────────
  private raum(abend: boolean) {
    const wand = tinte(1), putz = tinte(0), H = 2.75, s = this.szene;
    const platte = (x0: number, x1: number, y0: number, y1: number, z: number, f: Color, d = 0.12) => { const m = netz(new BoxGeometry(x1 - x0, y1 - y0, d), { farbe: f, linie: 0.2, schatten: f.r > 0.5 ? 0 : 1 }, [(x0 + x1) / 2, (y0 + y1) / 2, z]); s.add(m); return m; };
    // Rückwand mit Fenster x .55..1.95, y 1.02..2.12
    platte(-2.6, 0.55, 0, H, -1.95, wand); platte(1.95, 2.6, 0, H, -1.95, wand); platte(0.55, 1.95, 0, 1.02, -1.95, wand); platte(0.55, 1.95, 2.12, H, -1.95, wand);
    this.fenster(1.25, 1.02, 1.4, 1.1, -1.9, 1);
    // Vorderwand: Tür x -1.45..-.55, Schaufenster .25..2.15
    platte(-2.6, -1.47, 0, H, 3.06, putz); platte(-0.53, 0.25, 0, H, 3.06, putz); platte(2.15, 2.6, 0, H, 3.06, putz); platte(-1.47, -0.53, 2.12, H, 3.06, putz); platte(0.25, 2.15, 0, 0.72, 3.06, putz); platte(0.25, 2.15, 2.12, H, 3.06, putz);
    platte(-2.6, -1.47, 0, 0.72, 2.98, wand, 0.04); platte(-0.53, 0.25, 0, 0.72, 2.98, wand, 0.04); platte(0.25, 2.6, 0, 0.7, 2.98, wand, 0.04);
    this.fenster(1.2, 0.72, 1.9, 1.4, 3.02, -1);
    for (const x of [-2.6, 2.6]) { const w = netz(new BoxGeometry(0.12, H, 5.1), { farbe: putz, linie: 0.26 }, [x + Math.sign(x) * 0.06, H / 2, 0.55]); s.add(w); const p = netz(new BoxGeometry(0.03, 0.95, 5.1), { farbe: wand, linie: 0.31, schatten: 0 }, [x - Math.sign(x) * 0.01, 0.475, 0.55]); s.add(p); }
    const decke = netz(new BoxGeometry(5.4, 0.1, 5.2), { farbe: tinte(0), linie: 0.12, schatten: 0.55 }, [0, H + 0.05, 0.55]); s.add(decke);
    const fliesen = leinwand(128, 128, (g) => { g.fillStyle = deck(1); g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, true); fliesen.repeat.set(9, 9);
    const boden = netz(new PlaneGeometry(5.4, 5.4), { karte: fliesen, linie: 0.45 }, [0, 0, 0.55]); boden.rotation.x = -Math.PI / 2; s.add(boden);
    // Uhr zwischen Tür und Schaufenster
    const zb = leinwand(512, 512, (g) => { g.translate(256, 256); g.fillStyle = deck(1); for (let i = 0; i < 60; i++) { g.save(); g.rotate((i * Math.PI) / 30); g.fillRect(i % 5 ? -2 : -5, -236, i % 5 ? 4 : 10, i % 5 ? 14 : 26); g.restore(); } g.font = '64px Caprasimo'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) g.fillText(String(i), Math.sin((i * Math.PI) / 6) * 172, -Math.cos((i * Math.PI) / 6) * 172 + 4); });
    const u = new Group(); u.position.set(-0.14, 1.93, 2.97); u.rotation.y = Math.PI; s.add(u);
    const ring = rolle(0.2, 0.05, tinte(1), [0, 0, 0], 0.2, 48); ring.rotation.x = Math.PI / 2; u.add(ring);
    const blatt = netz(new CircleGeometry(0.185, 48), { karte: zb, linie: 0.6, schatten: 0 }, [0, 0, 0.052], false); u.add(blatt);
    const zeiger = (l: number, b: number, z: number, f: Color) => { const g = new Group(); g.add(kasten(b, l, 0.004, { farbe: f, linie: 0.95, schatten: 0 }, [0, -l * 0.14, 0], 0.001)); g.position.z = z; u.add(g); return g; };
    this.uhr = { std: zeiger(0.1, 0.014, 0.056, tinte(1)), min: zeiger(0.155, 0.009, 0.062, tinte(1)), sek: zeiger(0.165, 0.003, 0.068, tinte(1)) };
    u.name = 'uhr';
    void abend;
  }
  private fenster(x: number, y: number, b: number, h: number, z: number, innen: number) {
    const f = tinte(0), r = 0.055, g = new Group(); g.position.set(x, y, z);
    for (const [bb, hh, px, py] of [[b + r, r, 0, -r / 2], [b + r, r, 0, h - r / 2], [r, h, -b / 2, 0], [r, h, b / 2, 0], [0.032, h, innen > 0 ? 0 : -b * 0.2, 0], [b, 0.028, 0, h * 0.7]]) g.add(kasten(bb, hh, 0.07, { farbe: f, linie: 0.52 }, [px, py, 0], 0.008));
    g.add(kasten(b + 0.2, 0.035, 0.2, { farbe: f, linie: 0.55 }, [0, -0.06, 0.08 * innen], 0.008)); this.szene.add(g);
  }

  private einrichtung(fuelle: number) {
    const s = this.szene;
    const theke = modell('ladentheke', [2.6, 0.95, 0.7], tinte(1)); s.add(theke);
    // Regal links hinter der Theke
    for (const [x, saat] of [[-1.42, 11], [-2.6 + 0.3, 0]] as const) {
      if (!saat) continue;
      const r = modell('ladenregal', [2.2, 2.2, 0.4]); r.position.set(x + 0.62, 0, -1.68);
      if (!hatModell('ladenregal')) { r.clear(); r.add(kasten(2.2, 2.2, 0.03, tinte(1), [0, 0, -0.18])); for (const y of [0.05, 0.45, 0.85, 1.25, 1.65, 2.02]) r.add(kasten(2.2, 0.03, 0.36, { farbe: tinte(0), linie: 0.15 }, [0, y, 0], 0.004)); for (const q of [-1.1, 0, 1.1]) r.add(kasten(0.035, 2.2, 0.38, { farbe: tinte(0), linie: 0.17 }, [q, 0, 0], 0.004)); }
      s.add(r);
      const br = BRETTER.flatMap((y, i) => [-1, 1].map((q) => ({ x0: q < 0 ? -1.06 : 0.04, x1: q < 0 ? -0.04 : 1.06, y, z: 0, tiefe: 0.34, hoch: (BRETTER[i + 1] ?? y + 0.4) - y - 0.03 })));
      const w = regalware(br, fuelle, saat); if (w) r.add(w);
    }
    // auf der Theke: Block, Waage, Gewichte, Dose
    const block = modell('butterblock', [0.4, 0.25, 0.25], tinte(0)); block.position.set(-0.93, THEKE, -0.08); block.rotation.y = 0.35; if (this.jahr < 1985) s.add(block);
    const wg = modell('waage', [0.5, 0.4, 0.3], tinte(0)); wg.position.set(0.72, THEKE, -0.06); s.add(wg);
    if (wg.userData.platzhalter) { wg.clear(); wg.add(kasten(0.2, 0.03, 0.14, tinte(1)), rolle(0.014, 0.28, tinte(1))); const b = new Group(); b.name = 'balken'; b.position.y = 0.28; b.add(kasten(0.36, 0.016, 0.02, tinte(1), [0, 0, 0])); wg.add(b); for (const q of [-1, 1]) { const p = new Group(); p.name = q < 0 ? 'schale_links' : 'schale_rechts'; p.position.set(q * 0.17, 0.12, 0); p.add(rolle(0.075, 0.012, tinte(0), [0, 0, 0], 0.085), rolle(0.003, 0.16, tinte(1))); wg.add(p); } }
    const links = knoten(wg, 'schale_links')!, rechts = knoten(wg, 'schale_rechts')!, balken = knoten(wg, 'balken')!;
    this.waage = { g: wg, balken, links, rechts, arm: Math.abs(rechts.position.x - links.position.x) / 2 || 0.17, yl: links.position.y, yr: rechts.position.y };
    ([['gewicht_50', 0.03, 1.08], ['gewicht_100', 0.036, 1.15], ['gewicht_100', 0.036, 1.23]] as const).forEach(([n, r, x], i) => { const g = modell(n, [r, r * 1.4, r], tinte(1)); g.position.set(x, THEKE, 0.12 - i * 0.02); s.add(g); });
    this.radioG = modell('radio', [0.45, 0.28, 0.2], tinte(1)); this.radioG.position.set(-0.98, THEKE, this.jahr === 1981 ? 0.14 : 0.18); this.radioG.rotation.y = this.jahr === 1981 ? Math.PI - 0.5 : 0.3; if (this.jahr === 1981) { block.position.set(-0.35, 0, -9); s.add(this.radioG); }
    // Tür
    const t = modell('ladentuer', [0.92, 2.1, 0.06], tinte(1)); t.position.set(-1, 0, 2.985); t.rotation.y = Math.PI; s.add(t);
    let fl = knoten(t, 'fluegel'), gl = knoten(t, 'glocke');
    if (t.userData.platzhalter) { t.clear(); fl = new Group(); fl.position.set(-0.45, 0, 0); for (const [b, h, x, y] of [[0.1, 2.08, 0.05, 0], [0.1, 2.08, 0.85, 0], [0.9, 0.75, 0.45, 0], [0.9, 0.1, 0.45, 1.98]]) fl.add(kasten(b, h, 0.045, { farbe: tinte(1), linie: 0.4 }, [x, y, 0])); fl.add(rolle(0.02, 0.1, tinte(0), [0.84, 1, 0.05])); t.add(fl); gl = new Group(); gl.position.set(0.1, 2.06, 0.1); gl.add(rolle(0.035, 0.05, tinte(0), [0, -0.08, 0], 0.012)); t.add(gl); }
    this.tuer = { fluegel: fl!, glocke: gl, auf: 0 };
    this.schildBauen(fl!);
    if (this.jahr === 1985) { const a = netz(new PlaneGeometry(0.42, 0.58), { karte: leinwand(420, 580, (g) => { g.fillStyle = deck(1); g.font = '28px "Courier Prime"'; for (let i = 0; i < 21; i++) g.fillRect(40, 130 + i * 19, 340 - ((i * 53) % 90) * (i % 4 === 3 ? 2 : 0.3), 5); g.font = '40px Caprasimo'; g.fillText('Urteil', 60, 66); g.font = '28px "Courier Prime"'; g.fillText('Luxemburg 1984', 60, 106); }), doppelt: true, linie: 0.77 }, [1.55, 1.34, 2.99]); a.rotation.y = Math.PI; a.rotation.z = 0.03; s.add(a); }
    const dazu = (n: string, x: number, y: number, z: number, dreh: number, skala = 1) => { if (!hatModell(n)) return; const o = modell(n); o.position.set(x, y, z); o.rotation.y = dreh; o.scale.setScalar(skala); s.add(o); };
    dazu('schubladenregal', -2.36, 0, 0.9, Math.PI / 2); dazu('emailleschild', -2.02, 1.3, 2.94, Math.PI, 0.95); dazu('papierrolle', 1.12, THEKE, -0.2, -0.5, 0.8);
    if (this.jahr !== 1981) dazu('zeitung', -0.52, THEKE, 0.2, 0.35); if (this.jahr < 1981) dazu('bonbonglas', -1.18, THEKE, 0.16, 0);
    // Haken mit dem Butterdraht
    this.drahtDing = this.drahtBauen(); this.drahtDing.visible = false; s.add(this.drahtDing);
    this.paketBauen(); s.add(this.stueck);
  }
  private schildBauen(fluegel: Object3D) {
    const t = (wort: string, klein: string) => leinwand(640, 360, (g) => { g.fillStyle = deck(1); g.fillRect(0, 0, 640, 360); g.strokeStyle = g.fillStyle = deck(0); g.lineWidth = 7; g.strokeRect(22, 22, 596, 316); g.textAlign = 'center'; g.font = '104px Caprasimo'; g.fillText(wort, 320, 205, 560); g.font = '500 40px "Jost Variable"'; g.fillText(klein, 320, 275); });
    const g = new Group(); const br = 0.36, ho = 0.2;
    const a = netz(new PlaneGeometry(br, ho), { karte: t('Geschlossen', 'Kaufmann Harms'), linie: 0.8, schatten: 0.4 }, [0, -0.17, 0.006]), b = netz(new PlaneGeometry(br, ho), { karte: t('Geöffnet', 'Bitte eintreten'), linie: 0.8, schatten: 0.4 }, [0, -0.17, -0.006]); b.rotation.y = Math.PI;
    g.add(a, b, kasten(br + 0.004, ho + 0.004, 0.009, tinte(1), [0, -0.27 - 0.002, 0], 0.002), schnur([-0.13, -0.07, 0, 0, 0, 0, 0.13, -0.07, 0], 0.002, tinte(1)));
    // hängt mittig im Türglas, Innenseite
    fluegel.updateWorldMatrix(true, false); const p = fluegel.worldToLocal(new Vector3(-1, 1.66, 2.93)); g.position.copy(p); fluegel.add(g); this.schild = g;
  }
  private drahtBauen() { const g = new Group(); const d = modell('draht', [0.35, 0.05, 0.05]); if (d.userData.platzhalter) { d.clear(); d.add(schnur([-0.16, 0, 0, 0, 0, 0, 0.16, 0, 0], 0.0016, tinte(1))); for (const q of [-1, 1]) { const h = rolle(0.013, 0.1, tinte(0.96), [q * 0.165, 0, -0.05]); h.rotation.x = Math.PI / 2; d.add(h); } } g.add(d); return g; }
  private paketBauen() { const p = new Papier(0.115, 0.03, 0.115, ladenpapier()).zu(1); this.stueck.add(p.gruppe, band(0.117, 0.036, 0.117)); const sl = schleife(); sl.position.y = 0.038; this.stueck.add(sl); this.stueck.position.set(0.05, THEKE, 0.02); this.stueck.rotation.y = 0.28; this.stueck.visible = false; }

  // ───────────────────────── draußen ─────────────────────────
  /** Rückfenster: Strand und See. 1981 sieht der Vater nach vorn: dort endet die Straße an der Promenade, dahinter fährt die Goldbutt. */
  private vorn = false;
  private aussen(abend: boolean) {
    const s = this.szene, y = -2.2, vorn = (this.vorn = this.ich.has('vater')), q = vorn ? 1 : -1;
    this.meer = new Meer({ groesse: [520, 420], seegang: abend ? 0.12 : 0.22, segmente: 40, reihe: 1.6 }); this.meer.objekt.position.set(0, y, q * (vorn ? 243 : 236)); s.add(this.meer.objekt);
    const sand = leinwand(256, 256, (g) => { g.fillStyle = deck(1); for (let i = 0; i < 46; i++) { const x = (i * 97) % 250, Y = (i * 61) % 250; if (i % 3) g.fillRect(x, Y, 2.5, 2.5); else { g.beginPath(); g.ellipse(x, Y, 11, 1.6, 0.1, 0, 7); g.fill(); } } }, true); sand.repeat.set(70, 6);
    const strand = netz(new PlaneGeometry(200, 26), { karte: sand, linie: 0.05, schatten: 0 }, [0, y + 0.35, q * (vorn ? 24 : 15)], false); strand.rotation.x = -Math.PI / 2 - q * 0.02; s.add(strand);
    const koerbe = vorn ? [[7.5, 21, 3.6], [11.5, 23, 2.8], [5.2, 25, 3.3]] : [[3.4, -13, 0.6], [6.6, -15, -0.3], [-1, -16, 0.2]];
    if (this.jahr !== 1978 && hatModell('strandkorb')) for (const [x, z, d] of koerbe) { const k = modell('strandkorb', [1.2, 1.6, 0.9]); k.position.set(x, y + 0.35, z); k.rotation.y = d; k.traverse((o) => { o.castShadow = false; }); s.add(k); }
    this.schiff = modell('goldbutt', [36, 9, 9], tinte(0)); this.schiff.position.set(-60, y - 0.2, q * 118); s.add(this.schiff); this.schiff.visible = false; this.schiff.traverse((o) => { o.castShadow = false; });
    if (abend) { const himmel = netz(new PlaneGeometry(700, 160), { karte: leinwand(8, 256, (g) => { const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, deck(0.62)); v.addColorStop(0.55, deck(0.3)); v.addColorStop(0.8, deck(0.04)); v.addColorStop(1, deck(0)); g.fillStyle = v; g.fillRect(0, 0, 8, 256); }), leuchtet: true, linie: 0.02 }, [0, 72, -430], false); s.add(himmel); }
    // Gehweg aus Platten, Bordstein, Kopfsteinpflaster, Promenade mit Mauer
    const flach = (z0: number, z1: number, h: number, bild: (g: CanvasRenderingContext2D) => void, mass: number, linie: number) => { const t = leinwand(256, 256, bild, true); t.repeat.set(90 / mass, (z1 - z0) / mass); const m = netz(new PlaneGeometry(90, z1 - z0), { karte: t, linie, schatten: 0.5 }, [0, h, (z0 + z1) / 2]); m.rotation.x = -Math.PI / 2; m.castShadow = false; s.add(m); };
    const platten = (g: CanvasRenderingContext2D) => { g.fillStyle = deck(1); g.fillRect(0, 0, 256, 7); g.fillRect(0, 128, 256, 7); g.fillRect(0, 0, 7, 128); g.fillRect(128, 128, 7, 128); };
    const steine = (g: CanvasRenderingContext2D) => { g.fillStyle = deck(1); g.fillRect(0, 0, 256, 256); g.fillStyle = deck(0); for (let r = 0; r < 6; r++) for (let c = -1; c < 5; c++) { const x = c * 58 + (r % 2) * 29, h = (r * 7 + c * 13 + 26) % 5; g.beginPath(); g.ellipse(x + 26, r * 42.7 + 10, 19 - h, 2.6 + (h % 3), 0, 0, 7); g.fill(); } };
    flach(3.1, 5.6, -0.12, platten, 1.3, 0.08); s.add(kasten(90, 0.13, 0.14, { farbe: tinte(0), linie: 0.6 }, [0, -0.25, 5.66], 0.01)); flach(5.7, 10.6, -0.24, steine, 1.5, 0.16); s.add(kasten(90, 0.13, 0.14, { farbe: tinte(0), linie: 0.6 }, [0, -0.25, 10.66], 0.01)); flach(10.7, vorn ? 14 : 22, -0.12, platten, 1.6, 0.09);
    if (vorn) { s.add(kasten(60, 0.42, 0.3, { farbe: tinte(0), linie: 0.62 }, [31.2, -0.12, 14.1], 0.03)); if (hatModell('laterne')) for (const x of [4.6, 12.5]) { const l = modell('laterne'); l.position.set(x, -0.12, 13.4); l.traverse((o) => { o.castShadow = false; }); s.add(l); } }
    const namen = ['haus_c', 'haus_a', 'haus_e', 'haus_b', 'haus_d'];
    namen.slice(0, vorn ? 3 : 5).forEach((n, i) => { const h = modell(n, [7, 8, 8], tinte(0.1)); h.position.set(vorn ? -1.9 - i * 7.3 : (i - 2) * 7.3 + 1.5, -0.12, vorn ? 17.5 : 21); h.rotation.y = Math.PI; s.add(h); h.traverse((o) => { o.castShadow = false; }); });
  }
  private licht(abend: boolean) {
    const s = this.szene, leer = this.ich.has('vater');
    const sonne = new DirectionalLight(new Color(1, 0, 0), abend ? 0.9 : 2.6);
    if (leer) { sonne.position.set(2.6, 4.6, 7.4); sonne.target.position.set(0, 0.6, 0.6); } else { sonne.position.set(4.2, abend ? 2.6 : 3.7, -6); sonne.target.position.set(0.1, 0.6, 0.2); }
    sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.bias = -0.0005; sonne.shadow.normalBias = 0.012; Object.assign(sonne.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 16 });
    const fuell = new DirectionalLight(new Color(1, 0, 0), abend ? 0.7 : 1.5); fuell.position.set(-1.2, 2.4, leer ? -3 : 4);
    s.add(sonne, sonne.target, fuell, new AmbientLight(new Color(1, 0, 0), abend ? 1.25 : 2.0));
    this.lampe = null; if (abend) { this.lampe = new PointLight(new Color(1, 0, 0), 5.5, 6, 1.6); this.lampe.position.set(0.05, 2.1, 0.35); s.add(this.lampe); const k = modell('kuechenlampe', [0.3, 0.2, 0.3], tinte(1)); k.position.set(0.05, 2.62, 0.35); if (k.userData.platzhalter) k.position.y = 2.25; s.add(k); }
  }

  // ───────────────────────── Ablauf je Bild ─────────────────────────
  tick(dt: number, zeit: number) {
    super.tick(dt, zeit); this.meer.tick(zeit);
    for (const f of [...this.laeuft]) f(dt, zeit);
    // Waage: träger Balken mit Anschlägen
    const w = this.waage, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const moment = (this.last - this.gegen) * 0.055 - this.neigung * 14, traeg = 1 + (this.last + this.gegen) * 0.0016;
      this.neigTempo += ((moment - this.neigTempo * 0.62) / traeg) * h; this.neigung += this.neigTempo * h;
      if (Math.abs(this.neigung) > 0.2) { this.neigung = Math.sign(this.neigung) * 0.2; if (Math.abs(this.neigTempo) > 0.25 && zeit - this.anschlag > 0.12) { this.anschlag = zeit; this.welt.ton.spiel('waage', { laut: klemm(Math.abs(this.neigTempo) * 0.5) }); } this.neigTempo *= -0.36; }
    }
    w.balken.rotation.z = this.neigung; const d = Math.sin(this.neigung) * w.arm; w.links.position.y = w.yl - d; w.rechts.position.y = w.yr + d;
    // Uhr: springt sekundenweise, mit Nachzittern
    this.sekunde += dt; const s = Math.floor(this.sekunde), q = this.sekunde - s;
    if (this.uhrLaut > 0 && q < dt) this.welt.ton.spiel('klick', { laut: this.uhrLaut, tonhoehe: s % 2 ? 0.62 : 0.7 });
    this.uhr.sek.rotation.z = -((s + 1 - Math.exp(-q * 26) * Math.cos(q * 60)) * Math.PI) / 30;
    this.uhr.min.rotation.z = -(this.uhrzeit * Math.PI) / 30; this.uhr.std.rotation.z = -(this.uhrzeit * Math.PI) / 360;
    this.glocke.tick(dt); if (this.tuer.glocke) this.tuer.glocke.rotation.z = this.glocke.wert;
    this.tuer.fluegel.rotation.y = -this.tuer.auf * 1.25;
    // Schiff draußen
    if (this.schiffTempo) { this.schiffFahrt += dt * this.schiffTempo; this.schiff.position.x = this.schiffFahrt; this.schiff.position.y = -2.4 + this.meer.hoehe(this.schiffFahrt, this.schiff.position.z) * 0.6; this.schiff.rotation.z = Math.sin(zeit * 0.6) * 0.012; }
    if (this.radioAn && !this.welt.wenigerBewegung) { this.radioT += dt; this.radioG.position.y = THEKE + Math.max(0, Math.sin(this.radioT * 21)) * 0.0012; }
  }
  async blick(n: string, sek?: number) {
    if (n === 'fenster') { this.schiffLos(this.zeit === 'abend' ? 1.5 : 4, 0); this.figuren.get('vater')?.blick(new Vector3(1.3, 1.6, -8)); }
    return super.blick(n, sek);
  }
  private schiffLos(tempo: number, von = -26) { this.schiff.visible = true; this.schiffFahrt = von; this.schiffTempo = tempo; if (tempo < 0) this.schiff.rotation.y = Math.PI; }

  // Tür geht mit, wenn jemand kommt oder geht
  async kommt(wer: string, ort = 'theke', tempo?: number) { const neu = !this.figuren.has(wer) && !this.ich.has(wer); if (neu) void this.bew.warte(0.9).then(() => this.tuerAuf()); await super.kommt(wer, ort, tempo ?? 1.15); }
  async geht(wer: string, wohin?: string, tempo?: number) { if (wer !== 'vater') void this.bew.warte(1.1).then(() => this.tuerAuf()); await super.geht(wer, wohin, tempo ?? 1.25); }
  private async tuerAuf() {
    this.welt.ton.spiel('ladenglocke'); this.glocke.stoss(9);
    await this.bew.tween(0.55, (v) => { this.tuer.auf = v; }, K.raus); await this.bew.warte(0.9); await this.bew.tween(0.9, (v) => { this.tuer.auf = 1 - v; }, K.rein); this.welt.ton.spiel('ablegen', { laut: 0.5 }); this.glocke.stoss(3);
  }

  stueckZeigen(an: boolean) { this.stueck.visible = an; }
  radio(an: boolean) { this.radioAn = an; this.welt.ton.spiel('klick', { tonhoehe: 0.8 }); if (an) void this.blick('hinten', 0.01); }

  // ───────────────────────── Butter schneiden ─────────────────────────
  async schneiden(ziel: number): Promise<number> {
    const { ton, ui } = this.welt; const vater = this.figuren.get('vater');
    const platz = this.arbeit; platz.clear(); platz.position.set(-0.14, THEKE, -0.02);
    // Holzbrett mit Vaters Bleistiftstrichen, darauf der Riegel (Achse lokal X, Schnittende +X)
    const lok = new Group(); lok.rotation.y = GIER; platz.add(lok);
    const BR = 0.5, BT = 0.21, x0 = -0.21, xE = x0 + RIEGEL; const brettOben = 0.022;
    const striche = leinwand(1000, 420, (g) => {
      g.fillStyle = deck(0.62, 0, 0.95); g.fillRect(0, 0, 1000, 420); g.strokeStyle = deck(0.95, 0, 0.95); g.lineWidth = 2.5; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 20 + i * 30); g.bezierCurveTo(300, 8 + i * 31, 600, 36 + i * 29, 1000, 18 + i * 30); g.stroke(); }
      g.fillStyle = deck(0); g.font = '34px "Playwrite DE Grund"'; g.textAlign = 'center';
      for (const [gr, t] of [[125, '¼'], [250, '½'], [375, ''], [500, '1']] as const) { const x = ((xE - gr / GRAMM_JE_M + BR / 2) / BR) * 1000; g.fillRect(x - 2.5, 322, 5, t ? 30 : 18); if (t) g.fillText(t, x, 396); }
      const xe = ((xE + BR / 2) / BR) * 1000; g.fillRect(xe - 2.5, 322, 5, 44);
    });
    lok.add(kasten(BR, brettOben, BT, { farbe: tinte(0.62, 0, 0.95), linie: 0.36 }, [0, 0, 0], 0.005)); const aufdruck = netz(new PlaneGeometry(BR * 0.985, BT * 0.97), { karte: striche, linie: 0.36 }, [0, brettOben + 0.0006, 0]); aufdruck.rotation.x = -Math.PI / 2; aufdruck.castShadow = false; lok.add(aufdruck);
    const rest = new Riegel(RIEGEL), ab = new Riegel(0.02); rest.lage(x0, brettOben, 0.012); ab.netz.visible = false; const zR = -0.012; rest.netz.position.z = ab.netz.position.z = zR; lok.add(rest.netz, ab.netz);
    // Kerbe zeigt die Stelle
    const kerbe = new Group(); kerbe.add(kasten(0.0016, 0.0008, RT, { farbe: tinte(1), linie: 0.99 }, [0, RH + 0.0004, 0], 0.0002), kasten(0.0016, 0.016, 0.0008, { farbe: tinte(1), linie: 0.99 }, [0, RH - 0.016, RT / 2 + 0.0004], 0.0002)); kerbe.position.set(0, brettOben, zR); lok.add(kerbe);
    // Draht: weicher Bogen mit zwei Holzgriffen
    const dr = new Group(); lok.add(dr); const faden = schnur(new Array(33).fill(0).map((_, i) => (i % 3 === 2 ? i : 0)), 0.0011, tinte(1)); dr.add(faden); const G = 0.15;
    const griffe = [-1, 1].map((q) => { const g = new Group(); const h = rolle(0.0115, 0.085, tinte(0.98), [0, -0.0425, 0], 0.0095); h.rotation.z = Math.PI / 2; h.position.x = 0.0425; g.add(h); for (const k of [-0.02, 0.02]) { const r = rolle(0.0122, 0.004, tinte(0), [k, 0, 0]); r.rotation.z = Math.PI / 2; g.add(r); } g.position.z = q * G; dr.add(g); return g; });
    dr.position.set(xE - 0.05, brettOben + RH + 0.05, zR);

    if (vater) { vater.geste('reichen'); vater.blick(platz.getWorldPosition(new Vector3())); }
    await this.blick('schnitt', 1.7);

    // ── ansetzen und ziehen ──
    const ebOben = new Plane(new Vector3(0, 1, 0), -(THEKE + brettOben + RH));
    const sicht = new Vector3(), ebSenk = new Plane();
    let dicke = 0.055, zielDicke = dicke, zug = false, yFaden = brettOben + RH + 0.045, handY = yFaden, bieg = 0, biegT = 0, zitter = 0, unten = false, grundY = 0, griffStart = 0, schall = 0; const oberk = brettOben + RH;
    const rauh = new Float32Array(33);
    const e = this.welt.eingabe;
    ui.hinweis('Draht greifen, ansetzen und langsam nach unten ziehen');
    let fertig!: () => void; const durch = new Promise<void>((ok) => { fertig = ok; });
    const fass = netz(new BoxGeometry(RIEGEL + 0.3, 0.34, 0.42), tinte(0), [0, 0.12, 0]); fass.visible = false; lok.add(fass); // unsichtbar, aber vom Zeigerstrahl zu treffen
    const punktY = () => { this.kamera.getWorldDirection(sicht); sicht.y = 0; sicht.normalize(); ebSenk.setFromNormalAndCoplanarPoint(sicht, lok.getWorldPosition(v3)); const p = e.aufEbene(ebSenk, v3); return p ? p.y - THEKE : null; };
    const greif: Greifbar = {
      objekt: fass, name: 'Butterdraht', cursor: 'greifen',
      start: () => { const y = punktY(); if (y === null) return false; zug = true; griffStart = y; grundY = handY; ton.spiel('greifen'); },
      zug: () => { const y = punktY(); if (y !== null) handY = Math.min(oberk + 0.06, grundY + (y - griffStart)); },
      ende: () => { zug = false; if (yFaden > oberk) handY = oberk + 0.045; else handY = yFaden; },
    };
    const abGreif = e.greifbar(greif); let schwebeMaus = true;
    const letzte = e.px.clone();
    const schritt = (dt: number, zeit: number) => {
      const drin = yFaden < oberk;
      if (e.px.distanceToSquared(letzte) > 4) { schwebeMaus = true; letzte.copy(e.px); }
      if (!drin && !zug && !this.tasten.druck) {
        if (this.tasten.x) { schwebeMaus = false; zielDicke -= this.tasten.x * dt * 0.022; }
        else if (schwebeMaus && Math.abs(e.ndc.x) <= 1) { const p = e.aufEbene(ebOben, v3); if (p) { const l = lok.worldToLocal(p.clone()); zielDicke = xE - l.x; } }
        zielDicke = klemm(zielDicke, 0.006, 0.13); handY += (oberk + 0.04 + (this.welt.wenigerBewegung ? 0 : Math.sin(zeit * 1.7) * 0.003) - handY) * (1 - Math.exp(-dt * 8));
      }
      if (this.tasten.druck) handY = Math.max(brettOben - 0.03, Math.min(handY, yFaden) - dt * 0.055);
      if (!drin) dicke += (zielDicke - dicke) * (1 - Math.exp(-dt * 16));
      // Faden folgt der Hand; in der Butter nur zäh
      const vor = yFaden, not = handY - yFaden;
      if (yFaden > oberk + 0.0005) { yFaden += not * (1 - Math.exp(-dt * 22)); if (yFaden < oberk) yFaden = oberk; }
      else if (yFaden > oberk) { if (handY < oberk - 0.004) { yFaden = oberk - 0.0006; ton.spiel('draht', { laut: 0.5 }); } else if (not > 0) yFaden += not * 0.3; else yFaden = oberk + 0.0002; }
      else if (yFaden <= oberk && not < 0) { const kraft = klemm(-not - 0.004, 0, 0.05), v = Math.min(0.1, kraft * 2.3) * (0.86 + 0.14 * Math.sin(yFaden * 900)); yFaden = Math.max(brettOben + 0.0008, yFaden - v * dt); }
      const tempo = (vor - yFaden) / Math.max(dt, 1e-4);
      if (drin) {
        const r = Math.round(((yFaden - brettOben) / RH) * 32); const hart = klemm((tempo - 0.045) / 0.05); for (let i = Math.max(0, r); i <= 32; i++) if (!rauh[i] && i >= r) rauh[i] = 0.12 + hart * 0.88;
        schall -= dt; if (tempo > 0.006 && schall <= 0) { schall = 0.16; ton.spiel('streichen', { laut: 0.12 + tempo * 3, tonhoehe: 0.7 + tempo * 3 }); }
      }
      const zielBieg = drin && !unten ? klemm(-not, 0, 0.05) * 0.62 : 0; biegT += ((zielBieg - bieg) * 420 - biegT * 17) * dt; bieg += biegT * dt; zitter *= Math.exp(-dt * 7);
      // Bild
      const xS = xE - dicke; dr.position.set(xS, yFaden, zR); const p: number[] = []; const halb = RT / 2;
      for (let i = 0; i <= 20; i++) { const z = misch(-G, G, i / 20), a = klemm((Math.abs(z) - halb) / (G - halb)); p.push(Math.sin(zeit * 90 + i) * zitter * 0.002, -bieg * (a * a * 0.4 + a * 0.6) + Math.sin(zeit * 130) * zitter * 0.004 * (1 - a), z); }
      schnurSetzen(faden, p, 0.0011); griffe.forEach((g) => { g.position.y = -bieg; g.rotation.z = 0; });
      kerbe.position.x = xS; kerbe.visible = !drin;
      const tief = klemm((oberk - yFaden) / RH);
      if (drin) { ab.netz.visible = true; rest.laenge(RIEGEL - dicke); rest.form(yFaden - brettOben, tief, -1, rauh, bieg); ab.laenge(dicke); ab.lage(xS, brettOben, zR); ab.form(yFaden - brettOben, tief, 1, rauh, bieg); }
      if (vater) vater.blick(dr.getWorldPosition(v3).clone());
      if (!unten && yFaden <= brettOben + 0.0012) { unten = true; fertig(); }
    };
    this.laeuft.push(schritt);
    await durch;
    abGreif(); e.gezogen = null; ui.hinweis(null); lok.remove(fass); zitter = 1; ton.spiel('ablegen'); ton.spiel('draht', { laut: 0.8 });
    const gramm = Math.round(dicke * GRAMM_JE_M);
    await this.bew.warte(0.12);
    this.laeuft = this.laeuft.filter((x) => x !== schritt);

    // ── Scheibe kippt satt um ──
    const scheibe = new Group(); const xS = xE - dicke; scheibe.position.set(xE, brettOben, zR); lok.add(scheibe); ab.lage(-dicke, 0, 0); ab.netz.position.set(-dicke, 0, 0); ab.setzHaltung(0.05); scheibe.add(ab.netz); void xS;
    void this.bew.tween(0.7, (v) => { dr.position.y = brettOben + v * 0.16; dr.position.x = xE - dicke - v * 0.12; bieg = 0; griffe.forEach((g) => { g.position.y = 0; }); });
    await this.bew.tween(0.42, (v) => { scheibe.rotation.z = -v * (Math.PI / 2); ab.setzHaltung(0.05 * (1 - v)); }, (t) => t * t * (1.0 + 0.0 * t));
    ton.spiel('ablegen', { tonhoehe: 0.75 }); void this.bew.tween(0.45, (v) => { const q = Math.sin(v * Math.PI * 2.5) * Math.exp(-v * 4) * 0.12; scheibe.scale.set(1 + q, 1, 1 + q); ab.netz.scale.x = 1 - q * 2; }, K.linear);
    dr.visible = false; await this.bew.warte(0.35);

    // ── auf die Waage ──
    const g250 = modell(ziel === 250 ? 'gewicht_250' : 'gewicht_100', [0.045, 0.06, 0.045], tinte(1)); this.szene.add(g250); const w = this.waage;
    const gew0 = new Vector3(1.0, THEKE + 0.25, -0.35); void this.blick('waage', 1.6); vater?.geste('reichen');
    await this.bew.tween(0.9, (v) => { w.rechts.getWorldPosition(v3); g250.position.lerpVectors(gew0, v3, v); g250.position.y += Math.sin(v * Math.PI) * 0.1 + this.schaleOben() * v; });
    w.rechts.attach(g250); this.gegen = ziel; ton.spiel('ablegen', { tonhoehe: 1.3 });
    await this.bew.warte(0.35);
    // Mittelpunkt der Scheibe als eigene Hülle
    const last = new Group(); this.szene.add(last); scheibe.updateWorldMatrix(true, true); const mitte = scheibe.localToWorld(new Vector3(-dicke, RH / 2, 0)); last.position.copy(mitte); last.rotation.y = GIER; last.attach(scheibe); 
    const ruheort = last.position.clone();
    ui.hinweis('Zieh die Butter auf die leere Schale');
    await new Promise<void>((ok) => {
      const eb = new Plane(new Vector3(0, 0.55, 0.835).normalize(), 0), ziel3 = last.position.clone(), tempo = new Vector3(); let haelt = false, faellt = false; const off = new Vector3();
      const schale = () => { w.links.getWorldPosition(v3); v3.y += this.schaleOben(); return v3; };
      const lege = async () => { if (faellt) return; faellt = true; ab2(); weg(); this.laeuft = this.laeuft.filter((x) => x !== folg); const a = last.position.clone(), r0 = last.rotation.clone(); await this.bew.tween(0.16 + a.distanceTo(schale()) * 0.9, (v) => { last.position.lerpVectors(a, schale(), v); last.position.y += Math.sin(v * Math.PI) * a.distanceTo(v3) * 0.25; last.rotation.x = r0.x * (1 - v); last.rotation.z = r0.z * (1 - v); }, K.rein); ok(); };
      const ab2 = e.greifbar({ objekt: last, name: 'Butterstück', cursor: 'greifen', start: (p) => { haelt = true; eb.setFromNormalAndCoplanarPoint(new Vector3(0, 0.55, 0.835).normalize(), p); off.copy(last.position).sub(p); ton.spiel('greifen'); },
        zug: () => { const p = e.aufEbene(eb, v3); if (p) { ziel3.copy(p).add(off); ziel3.y = Math.max(ziel3.y + 0.05, THEKE + 0.06); const s = schale().clone(); ziel3.z = misch(ziel3.z, s.z, klemm(1 - Math.abs(ziel3.x - s.x) / 0.25)); } },
        ende: () => { haelt = false; const s = schale(); if (Math.hypot(last.position.x - s.x, (last.position.y - s.y) * 0.5) < 0.17) void lege(); else ziel3.copy(ruheort); } });
      const weg = e.taste((c) => { if (c === 'Space' || c === 'Enter') void lege(); });
      const folg = (dt: number) => { const a = last.position.clone(); last.position.lerp(ziel3, 1 - Math.exp(-dt * (haelt ? 13 : 8))); tempo.copy(last.position).sub(a).divideScalar(Math.max(dt, 1e-3)); last.rotation.z += (klemm(-tempo.x * 0.25, -0.35, 0.35) - last.rotation.z) * (1 - Math.exp(-dt * 9)); vater?.blick(last.position.clone()); };
      this.laeuft.push(folg);
    });
    w.links.attach(last); this.last = gramm; this.neigTempo += 0.5; ton.spiel('ablegen', { tonhoehe: 0.8 }); ui.hinweis(null);
    void this.bew.tween(0.4, (v) => { const q = Math.sin(v * Math.PI * 2) * Math.exp(-v * 4) * 0.08; last.scale.set(1 + q, 1 - q * 2, 1 + q); }, K.linear);
    vater?.blick(w.balken.getWorldPosition(new Vector3()));
    // ausschwingen lassen
    let ruhe = 0, dauer = 0; await new Promise<void>((ok) => { const f = (dt: number) => { dauer += dt; ruhe = Math.abs(this.neigTempo) < 0.03 ? ruhe + dt : 0; if ((dauer > 2.2 && ruhe > 0.5) || dauer > 6.5) { this.laeuft = this.laeuft.filter((x) => x !== f); ok(); } }; this.laeuft.push(f); });
    vater?.geste(Math.abs(gramm - ziel) <= 6 ? 'nicken' : 'schultern'); vater?.blick(this.kamera.position.clone()); await this.bew.warte(0.9);

    // ── ins Papier ──
    void this.bew.tween(0.5, (v) => { platz.scale.setScalar(Math.max(0.001, 1)); platz.position.x = -0.14 - v * 0.5; platz.position.z = -0.02 - v * 0.05; });
    const hoch = Math.max(0.008, dicke); const pap = new Papier(RH + 0.008, hoch, RT + 0.008, ladenpapier()); pap.gruppe.position.set(0.1, THEKE + 0.001, 0.6); this.szene.add(pap.gruppe); ton.spiel('papier');
    void this.blick('papier', 1.3); await this.bew.tween(0.6, (v) => { pap.gruppe.position.z = 0.7 - v * 0.62; pap.gruppe.rotation.y = (1 - v) * 0.6; }, K.raus);
    this.szene.attach(last); this.last = 0; const p0 = last.position.clone(), w0 = last.rotation.y;
    await this.bew.tween(0.75, (v) => { last.position.lerpVectors(p0, pap.gruppe.position, v); last.position.y += Math.sin(v * Math.PI) * 0.12 + 0.001; last.rotation.set(0, misch(w0, 0, v), 0); }); ton.spiel('ablegen', { tonhoehe: 0.85 }); vater?.blick(pap.gruppe.position.clone());
    ui.hinweis('Einschlagen: zieh die Papierkanten über die Butter');
    for (const schritte of [[0], [1], [2, 3]]) await this.falten(pap, schritte);
    ui.hinweis(null);
    // Band und Schleife, dann liegt es da
    const bd = band(RH + 0.012, hoch + 0.005, RT + 0.012), sl = schleife(); bd.scale.set(1.3, 1, 1.3); pap.gruppe.add(bd); sl.position.y = hoch + 0.007; sl.scale.setScalar(0.01); pap.gruppe.add(sl);
    await this.bew.tween(0.28, (v) => { bd.scale.set(1.3 - 0.3 * v, 1, 1.3 - 0.3 * v); }, K.raus); ton.spiel('einrasten', { laut: 0.6 }); await this.bew.tween(0.3, (v) => sl.scale.setScalar(Math.max(0.01, v)), K.federnd);
    pap.gruppe.attach(last); last.visible = false;
    await this.bew.warte(0.5); g250.removeFromParent(); this.gegen = 0;
    void this.bew.tween(1.2, (v) => { pap.gruppe.position.z = 0.08 - v * 0.02; pap.gruppe.rotation.y = v * 0.25; });
    vater?.blick(this.kamera.position.clone()); await this.blick('theke', 1.7);
    return gramm;
  }
  private schaleOben() { return this.schale0; }
  private schale0 = 0.013;

  /** Eine oder zwei Papierklappen umlegen: ziehen, klicken oder Leertaste */
  private falten(p: Papier, welche: number[]): Promise<void> {
    const e = this.welt.eingabe, ton = this.welt.ton; let a = 0, ziel = 0, start = 0, fertig = false, heb = 0; const erst = p.klappen[welche[0]].g;
    return new Promise((ok) => {
      const eb = new Plane(new Vector3(0, 1, 0), -(THEKE + 0.01)); const mitte = p.gruppe.position; const abst = () => { const q = e.aufEbene(eb, v3); return q ? Math.hypot(q.x - mitte.x, q.z - mitte.z) : 0.2; };
      const zu = () => { if (fertig) return; fertig = true; ab.forEach((f) => f()); weg(); ton.spiel('papier'); const a0 = a; void this.bew.tween(0.3 * (1.2 - a0), (v) => welche.forEach((i) => p.falz(i, misch(a0, 1, v))), K.raus).then(() => { ton.spiel('einrasten', { laut: 0.35, tonhoehe: 0.9 }); this.laeuft = this.laeuft.filter((x) => x !== f); const g = p.gruppe; void this.bew.tween(0.16, (v) => { g.scale.y = 1 - Math.sin(v * Math.PI) * 0.1; }); ok(); }); };
      const ab = welche.map((i) => e.greifbar({ objekt: p.klappen[i].g, name: 'Papierkante', cursor: 'greifen', drueber: (an) => { heb = an ? 0.09 : 0; }, klick: zu, start: () => { start = abst(); ton.spiel('papier', { laut: 0.3 }); }, zug: () => { ziel = klemm(((start - abst()) / 0.12)); }, ende: () => { if (ziel > 0.42) zu(); else ziel = 0; } }));
      const weg = e.taste((c) => { if (c === 'Space' || c === 'Enter') zu(); });
      const f = (dt: number, zeit: number) => { if (fertig) return; const wink = this.welt.wenigerBewegung ? 0.05 : 0.035 + 0.03 * Math.sin(zeit * 2.6); a += (Math.max(ziel, wink, heb) - a) * (1 - Math.exp(-dt * 14)); welche.forEach((i) => p.falz(i, a)); }; this.laeuft.push(f); void erst;
    });
  }

  // ───────────────────────── 1985: Draht und Schild ─────────────────────────
  async drahtNehmen() {
    const v = this.figuren.get('vater'), d = this.drahtDing; await this.blick('theke', 0.8); v?.geste('reichen'); d.visible = true; d.scale.setScalar(1);
    const a = new Vector3(-0.3, 1.16, -0.42), b = new Vector3(0.02, 1.13, 0.16); void this.blick('stueck', 1.9);
    await this.bew.tween(1.5, (t) => { d.position.lerpVectors(a, b, t); d.rotation.set(0, -0.2 + t * 0.1, 0); });
    const schweb = (_: number, z: number) => { d.position.y = 1.13 + (this.welt.wenigerBewegung ? 0 : Math.sin(z * 1.3) * 0.004); }; this.laeuft.push(schweb);
    await this.klickAuf(d, 'Butterdraht', { hinweis: 'Nimm den Draht' }); this.laeuft = this.laeuft.filter((x) => x !== schweb);
    this.welt.ton.spiel('greifen'); this.welt.ton.spiel('draht', { laut: 0.4 }); const c = d.position.clone(); v?.blick(this.kamera.position.clone());
    await this.bew.tween(1.0, (t) => { d.position.lerpVectors(c, v3.copy(this.kamera.position).add(new Vector3(0.05, -0.45, -0.15)), t); d.rotation.z = t * 0.3; }, K.rein); d.visible = false; v?.geste('nicken'); await this.bew.warte(0.8);
  }
  async schildUmdrehen() {
    await this.blick('tuer', 2.4); const g = this.schild, e = this.welt.eingabe, ton = this.welt.ton; this.welt.ui.hinweis('Dreh das Schild um');
    let w = 0, ziel = 0, fertig = false, haelt = false, x0 = 0, pend = 0; let ok!: () => void; const ende = new Promise<void>((f) => { ok = f; });
    const dreh = () => { if (fertig) return; fertig = true; ziel = Math.PI; ton.spiel('klick', { tonhoehe: 0.7 }); this.welt.ui.hinweis(null); ok(); };
    const ab = e.greifbar({ objekt: g, name: 'Türschild', cursor: 'greifen', drueber: (an) => { if (!haelt && !fertig) ziel = an ? 0.18 : 0; }, klick: dreh, start: () => { haelt = true; x0 = e.px.x; ton.spiel('greifen', { laut: 0.6 }); }, zug: () => { ziel = klemm(Math.abs(e.px.x - x0) / 230) * Math.PI; if (ziel > Math.PI * 0.62) { haelt = false; dreh(); } }, ende: () => { haelt = false; if (!fertig) ziel = 0; } });
    const weg = e.taste((c) => { if (c === 'Space' || c === 'Enter') dreh(); });
    let t = 0; const f = (dt: number, zeit: number) => { t += ((ziel - w) * 38 - t * 5.2) * dt; w += t * dt; pend = Math.sin(zeit * 3) * Math.min(0.05, Math.abs(t) * 0.02); g.rotation.set(0, w, pend); }; this.laeuft.push(f);
    await ende; ab(); weg(); e.gezogen = null; await this.bew.warte(2.6);
    // Von innen steht jetzt „Geöffnet“ da. Das Licht geht aus.
    ton.spiel('klick', { tonhoehe: 0.5 }); const l = this.lampe; if (l) { const i = l.intensity; await this.bew.tween(0.12, (v) => { l.intensity = i * (1 - v); }); } await this.bew.warte(2);
  }

  // ───────────────────────── 1981: eine Stunde ─────────────────────────
  async leereStunde(): Promise<void> {
    const e = this.welt.eingabe, ton = this.welt.ton, ui = this.welt.ui, ab: (() => void)[] = []; this.uhrLaut = 0.75;
    const getan = new Set<string>(); let taten = 0, t = 0, gesperrt = false, vorbeiAn = false; const ruhig = this.welt.wenigerBewegung;
    let musse = 0; const tat = (n: string) => { getan.add(n); taten++; musse = 0; ui.hinweis(null); void this.bew.tween(0.5, () => {}).then(() => {}); };
    this.schnitt('hinten');
    // ── Theke wischen: Lappen und ein Ring, den es immer schon gab ──
    const lappen = new Group(); const tuch = netz(new PlaneGeometry(0.2, 0.15, 14, 10), { karte: leinwand(256, 192, (g) => { g.fillStyle = deck(1); for (let i = 0; i < 8; i++) { g.fillRect(0, i * 24, 256, 7); g.fillRect(i * 32, 0, 7, 192); } }), doppelt: true, linie: 0.66 }); tuch.rotation.x = -Math.PI / 2; lappen.add(tuch); lappen.position.set(-0.32, THEKE + 0.012, -0.05); lappen.rotation.y = 0.4; this.szene.add(lappen);
    const flecken = new Array(5).fill(0).map((_, i) => { const m = netz(new PlaneGeometry(0.13, 0.13), { karte: leinwand(128, 128, (g) => { g.strokeStyle = deck(0.8); g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 46, 0.4 + i, 5.8 + i); g.stroke(); }), linie: 0.36, schatten: 0 }, [[-0.05, 0.22, 0.5, 0.36, 0.08][i], THEKE + 0.0015, [-0.12, 0.12, -0.05, 0.2, 0.22][i]], false); m.rotation.x = -Math.PI / 2; m.scale.setScalar(0.75 + (i % 3) * 0.2); m.visible = i < 3; this.szene.add(m); return m; });
    const eb = new Plane(new Vector3(0, 1, 0), -(THEKE + 0.01)); let gewischt = 0, wt = 0; const lz = lappen.position.clone(), falten = tuch.geometry.attributes.position as BufferAttribute;
    const welle = (staerke: number, z: number) => { for (let i = 0; i < falten.count; i++) { const x = falten.getX(i), y = falten.getY(i); falten.setZ(i, 0.004 + (Math.sin(x * 60 + z * 3) * Math.cos(y * 48 + x * 20)) * (0.004 + staerke * 0.008)); } falten.needsUpdate = true; tuch.geometry.computeVertexNormals(); }; welle(0, 0);
    const wische = (x: number, z: number, dt: number) => { lz.x = klemm(x, -0.75, 0.55); lz.z = klemm(z, -0.24, 0.24); const a = lappen.position.clone(); lappen.position.lerp(lz, 1 - Math.exp(-dt * 12)); const weg = lappen.position.distanceTo(a); gewischt += weg; wt -= dt; if (weg > 0.002 && wt <= 0) { wt = 0.22; ton.spiel('streichen', { laut: 0.16, tonhoehe: 1.3 }); } welle(klemm((weg / dt) * 0.8), this.sekunde); lappen.rotation.y += (Math.atan2(lz.x - a.x, 0.4) - lappen.rotation.y) * dt * 3; for (const f of flecken) if (f.visible && Math.hypot(f.position.x - lappen.position.x, f.position.z - lappen.position.z) < 0.1) { f.scale.multiplyScalar(1 - dt * 5); if (f.scale.x < 0.12) f.visible = false; } if (gewischt > 1.5 && !getan.has('wischen')) tat('wischen'); };
    let dtl = 0.016; ab.push(e.greifbar({ objekt: lappen, name: 'Lappen', cursor: 'greifen', aktiv: () => !gesperrt, zug: () => { const p = e.aufEbene(eb, v3); if (p) wische(p.x, p.z, dtl); }, start: () => { ton.spiel('greifen', { laut: 0.4 }); } }));
    // ── Uhr: ein Klick, der Zeiger springt vor und besinnt sich ──
    const uhr = this.szene.getObjectByName('uhr')!; const uhrTat = async () => { ton.spiel('klick', { tonhoehe: 0.5, laut: 1 }); const u0 = this.uhrzeit; tat('uhr'); if (!ruhig) await this.bew.tween(0.5, (v) => { uhr.rotation.z = Math.sin(v * 18) * 0.05 * (1 - v); this.uhrzeit = u0 + 6 * Math.sin(Math.PI * Math.min(1, v * 1.4)) * (v < 0.72 ? 1 : 0); }, K.linear); this.uhrzeit = u0 - 0; uhr.rotation.z = 0; };
    ab.push(e.greifbar({ objekt: uhr, name: 'Wanduhr', aktiv: () => !gesperrt, klick: () => void uhrTat() }));
    // ── Dose: steht nie ganz gerade ──
    const dose = new Group(); if (hatModell('bonbonglas')) { const gl = modell('bonbonglas'); gl.scale.setScalar(1.15); dose.add(gl, kasten(0.09, 0.05, 0.002, { karte: leinwand(180, 100, (g) => { g.fillStyle = deck(0); g.fillRect(0, 0, 180, 100); g.fillStyle = deck(1); g.fillRect(6, 6, 168, 3); g.fillRect(6, 91, 168, 3); g.font = '36px Caprasimo'; g.textAlign = 'center'; g.fillText('5 Pf', 90, 62); }), linie: 0.9 }, [0, 0.06, 0.086], 0.0005)); } else dose.add(kasten(0.13, 0.17, 0.13, { karte: leinwand(256, 256, (g) => { g.fillStyle = deck(1); g.fillRect(0, 0, 256, 60); g.fillRect(0, 200, 256, 56); g.font = '52px Caprasimo'; g.textAlign = 'center'; g.fillText('BONBON', 128, 146, 220); }), linie: 0.18 }), kasten(0.136, 0.03, 0.136, tinte(1), [0, 0.17, 0])); dose.position.set(0.46, THEKE, 0.16); dose.rotation.y = Math.PI + 0.34; this.szene.add(dose); let schief = 1;
    const doseTat = async () => { const a = dose.rotation.y, z = Math.PI + (schief > 0 ? -0.05 : 0.05); schief = -schief; ton.spiel('ablegen', { tonhoehe: 1.5, laut: 0.5 }); tat('dose'); await this.bew.tween(0.35, (v) => { dose.rotation.y = misch(a, z, v); dose.position.y = THEKE + Math.sin(v * Math.PI) * 0.006; }, K.federnd); await this.bew.warte(7); await this.bew.tween(0.8, (v) => { dose.rotation.y = misch(z, Math.PI + schief * 0.26, v); }); };
    ab.push(e.greifbar({ objekt: dose, name: 'Bonbondose', aktiv: () => !gesperrt, klick: () => void doseTat() }));
    // ── Fliege: die einzige Kundschaft. Setzt sich auf die Waage; die Waage merkt es. ──
    const fliege = new Group(); fliege.add(kasten(0.007, 0.006, 0.013, tinte(1), [0, 0, 0], 0.003)); for (const q of [-1, 1]) { const f = netz(new PlaneGeometry(0.006, 0.014), { farbe: tinte(0.3), doppelt: true }, [q * 0.005, 0.007, -0.004]); f.rotation.set(-1.3, q * 0.4, 0); fliege.add(f); } fliege.scale.setScalar(1.5); this.szene.add(fliege);
    const huelle = netz(new BoxGeometry(0.09, 0.07, 0.09), tinte(0)); huelle.visible = false; fliege.add(huelle);
    const sitze = [new Vector3(0.12, THEKE, -0.12), new Vector3(0, 0, 0), new Vector3(0.3, THEKE, 0.06), new Vector3(-0.1, THEKE, 0.1)]; let sitz = 0, fliegt = false; fliege.position.copy(sitze[0]);
    const schaleOrt = () => { this.waage.links.getWorldPosition(v3); v3.y += this.schale0; return v3; };
    const fliegeTat = async () => { if (fliegt) return; fliegt = true; if (sitz === 1) this.last = 0; const a = fliege.position.clone(); sitz = (sitz + 1) % sitze.length; const b = sitz === 1 ? schaleOrt().clone() : sitze[sitz]; ton.spiel('draht', { laut: 0.12, tonhoehe: 2 }); tat('fliege'); await this.bew.tween(1.5, (v) => { fliege.position.lerpVectors(a, b, v); fliege.position.y += Math.sin(v * Math.PI) * 0.35 + Math.sin(v * 40) * 0.02 * Math.sin(v * Math.PI); fliege.position.x += Math.sin(v * 13) * 0.12 * Math.sin(v * Math.PI); fliege.rotation.y = v * 9; }); fliegt = false; if (sitz === 1) { this.last = 9; this.gegen = 0; } };
    ab.push(e.greifbar({ objekt: fliege, name: 'Fliege', aktiv: () => !gesperrt, klick: () => void fliegeTat() }));
    // ── Fenster und Tür: hinausgehen? Nein. Hinausschauen. ──
    const glas = netz(new BoxGeometry(1.9, 1.4, 0.05), tinte(0), [1.2, 1.42, 3.02]); glas.visible = false; this.szene.add(glas);
    const blickTat = async () => { if (gesperrt) return; gesperrt = true; tat('fenster'); await this.blick('strasse', 1.9); await this.bew.warte(4.2); await this.blick('hinten', 1.9); gesperrt = false; };
    ab.push(e.greifbar({ objekt: glas, name: 'Schaufenster', aktiv: () => !gesperrt, klick: () => void blickTat() }));
    const tuerTat = async () => { if (this.tuer.auf) return; tat('tuer'); await this.bew.tween(0.7, (v) => { this.tuer.auf = Math.sin(v * Math.PI) * 0.05; }); this.glocke.stoss(1.6); };
    ab.push(e.greifbar({ objekt: this.tuer.fluegel, name: 'Ladentür', aktiv: () => !gesperrt, klick: () => void tuerTat() }));

    // ── Leute mit Taschen, alle in eine Richtung ──
    const passant = async (wer: string, tempo: number, halt?: 'spiegeln' | 'klinke') => {
      const f: FigurArt = neueFigur(wer, this.jahr); f.objekt.position.set(4.6, -0.1, 4.0); this.szene.add(f.objekt); const nr = 'p' + wer; this.figuren.set(nr, f);
      if (halt === 'spiegeln') { await f.gehe(new Vector3(1.1, -0.1, 3.75), tempo); const r = f.objekt.rotation.y; await this.bew.tween(0.4, (v) => { f.objekt.rotation.y = misch(r, r < 0 ? -Math.PI : Math.PI, v); }); f.blick(new Vector3(1.05, 1.5, 3)); await this.bew.warte(0.8); f.geste('freuen'); await this.bew.warte(1.9); f.blick(null); }
      if (halt === 'klinke') { await f.gehe(new Vector3(-0.98, -0.1, 3.85), tempo); const r = f.objekt.rotation.y; await this.bew.tween(0.35, (v) => { f.objekt.rotation.y = misch(r, r < 0 ? -Math.PI : Math.PI, v); }); f.geste('reichen'); await this.bew.warte(0.5); await this.bew.tween(0.35, (v) => { this.tuer.auf = v * 0.07; }); this.glocke.stoss(1.1); ton.spiel('klick', { laut: 0.35, tonhoehe: 1.4 }); await this.bew.warte(1.1); f.blick(new Vector3(6, 1.5, 6)); await this.bew.warte(0.7); void this.bew.tween(0.6, (v) => { this.tuer.auf = 0.07 * (1 - v); }); }
      await f.gehe(new Vector3(-5, -0.1, 4.1), tempo * (halt ? 1.25 : 1)); this.entferne(nr);
    };
    // Zeitplan: läuft, ob man etwas tut oder nicht
    const plan: [number, () => void][] = [
      [4, () => void passant('gast_01', 1.15)], [10, () => void passant('gast_05', 1.35)], [15, () => void passant('gast_02', 1.0, 'spiegeln')],
      [29, async () => { vorbeiAn = true; ton.spiel('horn', { laut: 0.14 }); await this.bew.warte(1.2); if (e.gezogen) { e.gezogen = null; } gesperrt = true; this.schiffLos(-4.8, 82); await this.blick('schiff', 2.6); await this.bew.warte(5); tat('schiff'); await this.blick('hinten', 2.4); gesperrt = false; }],
      [41, () => void passant('gast_07', 1.1, 'klinke')], [46, () => void passant('gast_08', 1.3)],
    ];
    // Was ihm auffällt, wenn er nichts zu tun hat: eins nach dem anderen, nie als Liste
    const einfall: [string, string, Object3D][] = [['wischen', '[ziehen] Da ist noch ein Rand auf der Theke.', lappen], ['dose', '[klick] Die Bonbondose steht schief.', dose], ['fliege', '[klick] Eine Fliege. Immerhin Kundschaft.', fliege], ['uhr', '[klick] Geht die Uhr überhaupt?', uhr], ['fenster', '[klick] Draußen ist Betrieb.', glas], ['tuer', '[klick] Ob die Tür klemmt?', this.tuer.fluegel]];
    ui.hinweis('Eine Stunde. Berühr die Dinge im Laden'); musse = -1.5;
    await new Promise<void>((ok) => {
      const f = (dt: number) => {
        dtl = dt; t += dt; this.uhrzeit = 14 * 60 + 3 + klemm(t / 60) * 54 + (this.uhrzeit - Math.floor(this.uhrzeit)) * 0; this.uhrzeit = Math.floor(this.uhrzeit); // Minutenzeiger springt
        while (plan.length && plan[0][0] <= t) plan.shift()![1]();
        if (sitz === 1 && !fliegt) fliege.position.copy(schaleOrt()); else if (!fliegt && !ruhig) { const z = this.sekunde; if (Math.sin(z * 0.9) > 0.55) { fliege.position.x += Math.sin(fliege.rotation.y) * dt * 0.02; fliege.position.z += Math.cos(fliege.rotation.y) * dt * 0.02; fliege.rotation.y += Math.sin(z * 5) * dt * 3; } }
        if (this.tasten.x || this.tasten.y) wische(lz.x - this.tasten.x * dt * 0.9, lz.z + this.tasten.y * dt * 0.9, dt);
        if (gesperrt || e.gezogen) { musse = Math.min(musse, 1); if (gesperrt) ui.hinweis(null); } else { musse += dt; if (musse > 3) { const rest = einfall.filter(([n]) => !getan.has(n)), x = rest[Math.floor((musse - 3) / 8) % Math.max(1, rest.length)]; ui.hinweis(x ? x[1] : null, x && { ziel: { objekt: x[2], kamera: this.kamera, versatzY: 0.02 } }); } }
        if (!gesperrt && vorbeiAn && ((t > 50 && getan.size >= 5) || t > 64)) { this.laeuft = this.laeuft.filter((x) => x !== f); ok(); }
      };
      this.laeuft.push(f);
      const reihe = [doseTat, uhrTat, blickTat, fliegeTat, tuerTat]; let r = 0; ab.push(e.taste((c) => { if ((c === 'Space' || c === 'Enter') && !gesperrt) void reihe[r++ % reihe.length](); }));
    });
    ab.forEach((x) => x()); ui.hinweis(null); this.szene.remove(glas); this.uhrzeit = 14 * 60 + 58;
    if (!ruhig) await this.bew.warte(0.6); this.uhrLaut = 0.3;
  }

  abbauen() { this.tasten.ab(); this.meer.entsorgen(); super.abbauen(); }
}

/** Fachbodenhöhen des Ladenregals */
const BRETTER = [0.08, 0.48, 0.88, 1.28, 1.68];
/** Formbares Butterstück: Quader mit dichtem Gitter, liegt lokal in x 0..L, y 0..RH, z mittig. */
class Riegel {
  readonly netz: Mesh; private basis: Float32Array; private pos: BufferAttribute; private L: number; private halt = 0;
  constructor(l: number) {
    this.L = l; const g = new BoxGeometry(1, RH, RT, 3, 32, 12); g.translate(0.5, RH / 2, 0); this.pos = g.attributes.position as BufferAttribute; this.basis = (this.pos.array as Float32Array).slice();
    this.netz = netz(g, { farbe: tinte(0), linie: 0.63 }); this.form(RH * 2, 0, 0, null, 0);
  }
  laenge(l: number) { this.L = l; }
  lage(x: number, y: number, z: number) { this.netz.position.set(x, y, z); }
  private rauh: Float32Array | null = null;
  /** seite: -1 = Rest (Schnitt am rechten Ende), +1 = Scheibe (Schnitt links), 0 = heil */
  form(y0: number, tief: number, seite: number, rauh: Float32Array | null, druck: number) {
    this.rauh = rauh; const p = this.pos, b = this.basis;
    for (let i = 0; i < p.count; i++) {
      const u = b[i * 3], y = b[i * 3 + 1]; let z = b[i * 3 + 2], x = u * this.L, yy = y;
      // gerundete Längskanten oben, leicht bauchige Seiten
      const o = klemm((y - (RH - 0.008)) / 0.008); if (o > 0) z *= 1 - 0.055 * (1 - Math.sqrt(1 - o * o * 0.96)); z *= 1 + 0.012 * Math.sin((y / RH) * Math.PI);
      const nah = seite < 0 ? u : seite > 0 ? 1 - u : 0;
      if (seite) {
        const d = (y - y0) / RH, n = nah * nah * nah;
        const w = Math.exp(-((y - y0) * (y - y0)) / 0.00016) * n; z *= 1 + w * (0.03 + druck * 1.6); // Butter wölbt sich am Draht
        if (y > y0) { if (seite > 0) { const s = Math.min(0.34, 0.25 * tief) * RH; x += d * d * s * 1.35 + 0.0012 * nah; yy -= d * d * s * 0.22; } else x -= 0.0012 * n + d * 0.0012 * n; }
        if (rauh && nah > 0.99) { const r = rauh[Math.round((y / RH) * 32)]; if (y > y0) x += (Math.sin(z * 900 + y * 260) * 0.5 + Math.sin(z * 330 - y * 1200)) * 0.0011 * r; }
        if (y > RH * 0.98) yy -= druck * 0.05 * n * (tief < 0.12 ? 1 : 0);
      }
      p.setXYZ(i, x, yy, z);
    }
    p.needsUpdate = true; this.netz.geometry.computeVertexNormals(); this.netz.geometry.computeBoundingSphere();
  }
  /** nach dem Schnitt: ganze Scheibe, Neigung klingt aus */
  setzHaltung(h: number) { this.halt = h; const p = this.pos, b = this.basis; for (let i = 0; i < p.count; i++) { const u = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2]; const r = this.rauh && u < 0.01 ? (Math.sin(z * 900 + y * 260) * 0.5 + Math.sin(z * 330 - y * 1200)) * 0.0011 * this.rauh[Math.round((y / RH) * 32)] : 0; p.setXYZ(i, u * this.L + (y / RH) ** 2 * this.halt * RH * 4 + r, y, z * (1 + 0.012 * Math.sin((y / RH) * Math.PI))); } p.needsUpdate = true; this.netz.geometry.computeVertexNormals(); }
}

/** Werkbank: ?szene=laden&jahr=1976[&zeit=abend|leer][&was=schneiden|leer|draht|schild|stueck|fenster|sag] */
export async function probe(s: Szene, p: URLSearchParams) {
  const l = s as Laden, was = p.get('was'); if (p.get('blick')) l.schnitt(p.get('blick')!);
  if (was === 'schneiden') return l.schneiden(250);
  if (was === 'leer') { await l.leereStunde(); await l.kommt('gast_13', 'theke'); await l.sag('gast_13', 'Moin. Können Sie wechseln? Für den Bus.'); await l.sag('vater', 'Wo soll’s denn hingehen?'); await l.geht('gast_13'); return 'fertig'; }
  if (was === 'draht') { await l.drahtNehmen(); return 'fertig'; }
  if (was === 'schild') { await l.schildUmdrehen(); return 'fertig'; }
  if (was === 'stueck') { l.stueckZeigen(true); await l.blick('stueck', 0.1); await l.sag('vater', 'Frau Petersen war hier.'); return 'fertig'; }
  if (was === 'fenster') { await l.blick('fenster', 1); return 'fertig'; }
  if (was === 'sag') { await l.sag('vater', 'Halbes Pfund für Frau Petersen. Vom Block. Nimm den Draht, nicht das Messer.'); return 'fertig'; }
}
