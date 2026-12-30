import { AmbientLight, Box3, BoxGeometry, Color, DirectionalLight, Group, Mesh, type Object3D, PointLight, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { K, Feder, wuerfel } from '../kern/bewegung';
import { Meer } from '../kern/meer';
import { modell } from '../modelle/modelle';
import type { Jahr } from '../daten/typen';
import type { Welt } from '../kern/szene';
import type { KaiBild } from '../drehbuch/buehnenbild';
import { SprechSzeneBasis } from './land/sprechszene';
import { backe, kasten, netz, tinte } from './kai/helfer';
import { einrichten, kulisse, LATERNE_X, LATERNE_Z, Leine, Moewen, pfuetzen, Rauch, Regen, Tuecher, WASSER, Zettel, type Wetterlage, wetterlage } from './kai/kulisse';
import { Zolltisch } from './kai/zolltisch';
import { Menge, type Person } from './kai/menge';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const KIND = 'kind';
/** Liegeplatz: Mitte des Schiffs; Bug zeigt flussaufwärts, zur Kamera */
const LIEGT = V(5.6, WASSER, -28);
/** Einstiegspforte des Modells: x = -8.85, Schwelle 0,3 m überm Wasser */
const GANG_Z = LIEGT.z - 8.85, DECK_Y = WASSER + 0.36, WL = 1.75;

/** KAI: Travemünde, Blick flussabwärts. Kaikante bei x = 0, Wasser rechts, Vorderreihe links. */
export default class Kai extends SprechSzeneBasis implements KaiBild {
  /** wird von der Regie vor bauen() gesetzt */
  zeit: 'tag' | 'nacht' = 'tag';
  lage!: Wetterlage; private meer!: Meer; readonly schiff = new Group(); private schornstein = V(-7, 11, 0);
  private leinen: { l: Leine; an: Vector3; poller: Vector3 }[] = []; private moewen!: Moewen; private rauch!: Rauch; private atemwolken?: Rauch; private regen?: Regen; private tuecher!: Tuecher;
  menge!: Menge; private bus!: Object3D; private busZ = new Feder(40, 40, 6, 5); private busNick = new Feder(0, 0, 90, 7); private stoss = new Feder(0, 0, 60, 4); private kind?: Person;
  private strahl?: Group; private zolltisch?: Zolltisch; private gangway!: Object3D; private imBild = ''; private hauch = 0;

  constructor(w: Welt, j: Jahr) { super(w, j); this.kamera.near = 0.2; this.kamera.far = 2400; const q = new URLSearchParams(location.search); if (q.get('szene') === 'kai' && q.get('zeit') === 'nacht') this.zeit = 'nacht'; }

  async bauen() {
    const l = (this.lage = wetterlage(this.jahr, this.zeit === 'nacht')), nacht = l.nacht; const s = this.szene;
    this.welt.druck.u.uPlatteY.value = 1;
    s.add(kulisse(this.jahr, l));
    this.licht();
    this.meer = new Meer({ groesse: [760, 1900], segmente: 130, seegang: l.wind > 1 ? 0.42 : 0.16, reihe: 0.62 }); this.meer.objekt.position.set(379.9, WASSER, -880); this.meer.koerper(LIEGT.x, LIEGT.z - 1.5, 3.4, 14.2, 0); s.add(this.meer.objekt);
    this.schiffBauen(); this.kaiBauen();
    // Möwen
    const sitze = [V(-0.75, 0.62, 0.8), V(-0.75, 0.62, -15), V(LATERNE_X, 5.2, LATERNE_Z(1)), V(-9.2, 2.95, -15.5)];
    this.moewen = new Moewen(nacht ? 3 : l.wind > 1 ? 9 : 15, V(4, 9, -28), 15, nacht ? sitze.slice(1, 3) : sitze); s.add(this.moewen.gruppe);
    this.rauch = new Rauch(26, tinte(nacht ? 0.5 : 0.06)); s.add(this.rauch.netz);
    if (l.kaelte) { this.atemwolken = new Rauch(30, tinte(0)); s.add(this.atemwolken.netz); }
    if (l.regen) { const pf: [number, number, number][] = [[-5.4, 2.6, 1.5], [-9.6, -4.4, 1.9], [-3, -9.5, 1.1], [-7.4, -13.4, 1.4], [-4.6, -19, 1.5], [-10.4, -22, 1.8], [-2.2, -30, 1.3]]; s.add(pfuetzen(pf)); this.regen = new Regen(720, V(-5, 0, -10), 34, pf); s.add(this.regen.gruppe); }
    this.fahnen();
    this.menge = new Menge(this.jahr === 1981 ? 30 : 20, this.jahr); s.add(this.menge.gruppe); if (!nacht) this.menge.vorrat(this.jahr === 1981 ? 24 : 15);
    this.statisten();
    this.orteSetzen();
    this.schnitt('totale'); this.imBild = 'totale';
    this.kleinigkeiten();
  }

  private licht() {
    const l = this.lage; const so = new DirectionalLight(new Color(1, 0, 0), l.tag); const mitte = V(-5, 0, -22); so.position.copy(mitte).add(V(...l.sonne).normalize().multiplyScalar(60)); so.target.position.copy(mitte);
    so.castShadow = true; so.shadow.mapSize.set(2048, 2048); so.shadow.bias = -0.0005; so.shadow.normalBias = 0.05; Object.assign(so.shadow.camera, { left: -30, right: 30, top: 30, bottom: -26, near: 5, far: 130 }); so.shadow.radius = 2;
    this.szene.add(so, so.target, new AmbientLight(new Color(1, 0, 0), l.umlicht));
    if (l.nacht) { for (const [x, y, z, k] of [[-7.6, 3.4, -13.4, 26], [LATERNE_X + 0.8, 4.6, LATERNE_Z(1) + 1, 34]]) { const p = new PointLight(new Color(1, 0, 0), k, 15, 1.7); p.position.set(x, y, z); this.szene.add(p); } }
  }

  private schiffBauen() {
    const b = modell('goldbutt', [36, 8, 9], tinte(0)); b.position.y = -WL; this.schiff.add(b); for (const q of [1, -1]) this.schiff.add(kasten(0.98, 1.62, 0.12, tinte(1), -8.85, 0.42, q * 4.32, { leuchtet: true, linie: 0.3 })); this.schiff.position.copy(LIEGT); this.schiff.rotation.y = -Math.PI / 2; this.szene.add(this.schiff);
    const sch = b.getObjectByName('schornstein'); if (sch) { this.schiff.updateMatrixWorld(true); const k = new Box3().setFromObject(sch); this.schornstein = this.schiff.worldToLocal(V((k.min.x + k.max.x) / 2, k.max.y, (k.min.z + k.max.z) / 2)); }
    // Leinen: Bug, Spring, Achter
    for (const [x, y, px, pz] of [[16.6, 4, -0.75, -6], [13.4, 3.2, -0.75, -24.5], [-12.5, 2.5, -0.75, -33], [-17, 2.6, -0.75, -51]]) { const l = new Leine(0.05); this.szene.add(l.netz); this.leinen.push({ l, an: V(x, y, x > 15 ? 0.9 : x > 0 ? 3 : x < -15 ? 3.3 : 4.1), poller: V(px, 0.32, pz) }); }
  }

  private kaiBauen() {
    const s = this.szene, feste: Object3D[] = [];
    for (const z of [-6, -15, -24.5, -33, -51, -68]) { const p = modell('poller', [0.4, 0.5, 0.4], tinte(1)); p.position.set(-0.75, 0.14, z); feste.push(p); }
    this.gangway = modell('gangway', [1.2, 1, 5], tinte(0.2)); this.gangway.position.set(-0.9, DECK_Y / 2 - 0.05, GANG_Z); einrichten(this.gangway, 'x'); s.add(this.gangway);
    const bude = modell('zollbude', [3, 2.8, 2.5], tinte(0)); bude.position.set(-9.4, 0, -15.6); bude.rotation.y = 0.35; feste.push(bude);
    // Zolltisch
    const tisch = new Group(); tisch.add(kasten(1.9, 0.06, 0.82, tinte(0.08), 0, 0.76, 0, { linie: 0.2 }), kasten(1.76, 0.16, 0.7, tinte(1), 0, 0.6, 0, { linie: 0.6 })); for (const x of [-0.84, 0.84]) for (const z of [-0.32, 0.32]) tisch.add(kasten(0.07, 0.62, 0.07, tinte(1), x, 0, z)); tisch.position.set(-6.4, 0, -13); if (this.jahr !== 1996) feste.push(tisch);
    // Bank mit Blick aufs Wasser
    const bank = new Group(); for (let i = 0; i < 3; i++) bank.add(kasten(1.9, 0.045, 0.12, tinte(0.05), 0, 0.43, -0.15 + i * 0.15, { linie: 0.3 + i * 0.1 })); for (let i = 0; i < 2; i++) { const b = kasten(1.9, 0.12, 0.04, tinte(0.05), 0, 0.62 + i * 0.17, -0.27 - i * 0.03, { linie: 0.5 + i * 0.1 }); b.rotation.x = -0.18; bank.add(b); } for (const x of [-0.78, 0.78]) { bank.add(kasten(0.06, 0.44, 0.42, tinte(1), x, 0, 0)); const r = kasten(0.06, 0.52, 0.06, tinte(1), x, 0.4, -0.25); r.rotation.x = -0.18; bank.add(r); }
    bank.position.set(-3.6, 0, -5.4); bank.rotation.y = 0.78; feste.push(bank);
    s.add(backe(feste));
    this.bus = modell('bus', [11, 3, 2.5], tinte(0, 0, 1)); einrichten(this.bus, 'z'); this.bus.position.set(-15.9, 0, 40); s.add(this.bus); if (!this.lage.nacht) { const zwei = modell('bus', [11, 3, 2.5], tinte(0, 0, 1)); einrichten(zwei, 'z'); zwei.position.set(-15.9, 0, -37); s.add(backe([zwei])); }
    if (this.jahr !== 1996) { this.zolltisch = new Zolltisch(this, !this.lage.nacht); this.zolltisch.gruppe.position.set(-6.4, 0.822, -13); s.add(this.zolltisch.gruppe); }
    if (this.lage.nacht) { this.bus.visible = false; this.leuchtfeuer(); this.laternen(); }
  }

  /** Das Feuer steht seit 1974 oben auf dem Maritim: ein Papierkeil, der durchs Dunkel schneidet */
  private leuchtfeuer() {
    const g = new Group(); for (const d of [0, Math.PI]) { const keil = netz(new BoxGeometry(1, 1, 1), tinte(0), { leuchtet: true, linie: 0.02 }); const p = keil.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.5; p.setXYZ(i, x * 1300, p.getY(i) * (0.8 + x * 34), p.getZ(i) * (0.8 + x * 60)); } keil.rotation.y = d; keil.castShadow = keil.receiveShadow = false; g.add(keil); }
    g.position.set(-74, 122, -720); this.strahl = g; this.szene.add(g);
  }
  private laternen() {
    const teile: Object3D[] = []; for (let i = 0; i < 9; i++) { const b = netz(new SphereGeometry(0.2, 10, 8), tinte(0), { leuchtet: true, linie: 0.9 }); b.position.set(LATERNE_X, 4.9, LATERNE_Z(i)); teile.push(b); }
    this.szene.add(backe(teile, { leuchtet: true, ohneSchatten: true }));
  }

  private fahnen() {
    const l = this.lage, q = V(0.55, 0, -0.83), liste: ConstructorParameters<typeof Tuecher>[0] = []; const masten: Object3D[] = [];
    for (let i = 0; i < 4; i++) { const z = -4 - i * 17; masten.push(kasten(0.09, 8.2, 0.09, tinte(0), -11, 0, z)); masten.push(kasten(0.2, 0.12, 0.2, tinte(1), -11, 8.2, z)); if (!l.nacht) liste.push({ ort: V(-10.95, 8, z), quer: q, b: 2.2, h: 1.4, art: 'fahne', bild: [0, 1, 2, 0][i] }); }
    if (l.waesche) { const x = -28.6; masten.push(kasten(0.02, 0.02, 3, tinte(1), x, 6.1, -30.6)); for (let i = 0; i < 4; i++) liste.push({ ort: V(x, 6.1, -29.4 - i * 0.62), quer: V(0, 0, -1), b: 0.5, h: 0.62 + (i % 2) * 0.35, art: 'waesche', bild: [5, 3, 6, 4][i] }); }
    if (l.wimpel) for (let i = 0; i < 46; i++) { const t = (i % 23) / 22, r = i < 23 ? 0 : 1; const y = 6.4 - Math.sin(t * Math.PI) * 1.2; liste.push({ ort: V(LATERNE_X + t * (r ? 12 : 11), y, LATERNE_Z(r) - 1 - t * 9), quer: V(0.6, 0, -0.8), b: 0.3, h: 0.42, art: 'waesche', bild: [3, 5, 4, 7][i % 4] }); }
    this.tuecher = new Tuecher(liste.length ? liste : [{ ort: V(0, -9, 0), quer: q, b: 0.1, h: 0.1, art: 'waesche', bild: 5 }]); this.szene.add(this.tuecher.netz, backe(masten));
  }

  private statisten() {
    if (this.lage.nacht) return; const z = wuerfel(this.jahr * 3), m = this.menge; const viele = this.jahr === 1981 ? 7 : this.jahr === 1985 || this.jahr === 1978 ? 2 : 4;
    for (let i = 0; i < viele; i++) { const runde = (): Vector3[] => { const x = -23.9 - z() * 2, a = -20 - z() * 40; return [V(x, 0.12, a), V(x + 0.4, 0.12, a - 30), V(x, 0.12, a + 14)]; }; const p = m.neu(runde(), { amEnde: 'bleibt' }); if (p) p.fertig = () => { p.weg = runde().slice(1); p.warten = 1; }; }
    m.neu([V(-9.4, 0, -22)], { amEnde: 'bleibt', dreh: 0.9 }); m.neu([V(-8.7, 0, -21.6)], { amEnde: 'bleibt', dreh: -2 });
    if (this.jahr !== 1985 && this.jahr !== 1996) { this.kind = m.neu([V(-1.9, 0, -11.2)], { name: KIND, amEnde: 'bleibt', dreh: 0.5 }) ?? undefined; m.neu([V(-2.7, 0, -11.9)], { amEnde: 'bleibt', dreh: 0.7 }); }
  }

  private orteSetzen() {
    this.orte = {
      draussen: { p: [-14, 0, 9] }, deck: { p: [-3.6, 0, GANG_Z + 1], dreh: -90 }, gangway: { p: [-4.3, 0, -28.6], dreh: -22 }, neben: { p: [-6.1, 0, -28.9], dreh: 40 },
      zoll: { p: [-6.4, 0, -13.85], dreh: 12 }, bude: { p: [-8.2, 0, -14.6], dreh: 30 }, schlange: { p: [-4.95, 0, -12.6], dreh: -110 }, daneben: { p: [-4.12, 0, -13.35], dreh: -70 }, bus: { p: [-13.8, 0, -34], dreh: -90 }, bank: { p: [-3.6, 0, -5.4], dreh: 45, sitzt: true }, promenade: { p: [-8, 0, -4] },
    };
    this.eingang = 'draussen';
    this.wege = { 'promenade>bank': [[-4.2, 0, -4]], 'draussen>gangway': [[-7, 0, -8]] };
    this.ausschnitte = {
      totale: { p: [-10.4, 2.7, 10], z: [-3.5, 3.7, -18], fov: 38 },
      gangway: { p: [-6.5, 1.45, -24.3], z: [-3.5, 1.5, -30], fov: 32 }, schiff: { p: [-10.8, 2, 1.5], z: [1.6, 4.6, -24], fov: 42 },
      zoll: { p: [-4.3, 1.75, -8.2], z: [-6.5, 1.35, -14.2], fov: 32 }, bus: { p: [-5, 1.9, -21], z: [-11.6, 1.7, -34], fov: 34 },
      bank: { p: [-5.3, 1.45, 0.2], z: [-2.9, 1.5, -7], fov: 34 }, tisch: { p: [-6.35, 1.95, -11.75], z: [-6.4, 0.84, -13.05], fov: 34 },
    };
  }

  // ───────── Regie ─────────
  private async rahmen(ort?: string, sek = 1.7) { if (ort && this.ausschnitte[ort] && this.imBild !== ort) { this.imBild = ort; await this.blick(ort, sek); } }
  async kommt(wer: string, ort?: string) {
    if (!this.figuren.has(wer) && !this.ich.has(wer)) { if (/^thode|^kaethe/.test(wer) && ort === 'gangway') this.stelle(wer, 'deck'); else if (/^rohwer/.test(wer)) this.stelle(wer, 'bude'); else if (ort === 'bank') this.stelle(wer, 'promenade'); }
    void this.rahmen(ort, 2.2); await super.kommt(wer, ort, 1.35);
  }
  async geht(wer: string, wohin?: string) { void this.rahmen(wohin === 'bus' ? 'bus' : wohin, 3); await super.geht(wer, wohin); }
  protected ruf(wer: string) { this.stelle(wer, /^erwin/.test(wer) || this.wo('rohwer') ? 'schlange' : 'neben'); }
  async sag(wer: string, text: string, o: { dauer?: number; geste?: string; blick?: string } = {}) {
    if (wer === 'thode' && !this.figuren.has(wer)) this.stelle('thode', this.wo('rohwer') === 'zoll' ? 'daneben' : 'gangway');
    const ort = this.wo(wer); void this.rahmen(ort === 'schlange' || ort === 'daneben' || ort === 'bude' ? 'zoll' : ort === 'neben' ? 'gangway' : ort, 1.4); await super.sag(wer, text, o);
  }

  async ankunftBus() {
    this.bus.position.z = 34; this.busZ.wert = 34; this.busZ.ziel = -23.5; const z = wuerfel(this.jahr);
    await this.bew.warte(3.4); this.busNick.stoss(-0.9); this.welt.ton.spiel('ladenglocke', { laut: 0.25, tonhoehe: 0.5 }); await this.bew.warte(0.6);
    const n = this.jahr === 1981 ? 14 : 9;
    for (let i = 0; i < n; i++) void this.bew.warte(i * 0.55).then(() => { this.menge.neu([V(-14.2, 0, -20.4 + (i % 2) * -5), V(-9.5 + z(), 0, -26 - z() * 3), V(-5 + z(), 0, GANG_Z + z() - 0.5), V(-3.2, 0, GANG_Z), V(1.1, DECK_Y, GANG_Z), V(2.4, DECK_Y, GANG_Z)], { tempo: 1.35 + z() * 0.4 }); });
    await this.bew.warte(2.4);
  }
  async vonBord(anzahl: number) {
    const z = wuerfel(anzahl); this.moewen.aufstieben(4); const n = Math.min(anzahl, 16);
    let nr = 0; const stadt = (): Vector3[] => [V(-11.6 + z(), 0, -19 + z() * 2), V(-12.2 + z() * 1.4, 0, -9), V(-13 + z() * 1.6, 0, 1), V(-17, 0, 14)]; // die anderen gehen zu Fuß in den Ort, links an der Betrachterin vorbei
    const pfad = () => [V(2.2, DECK_Y, GANG_Z), V(1.1, DECK_Y, GANG_Z), V(-3.2, 0, GANG_Z), V(-4.6 + z() * 0.9, 0, -30 + z()), V(-6.4 + z(), 0, -23.5 + z() * 2), ...(nr++ % 3 ? stadt() : [V(-10.6 + z(), 0, -22.6 + z() * 3), V(-13.4, 0, -28 - z() * 3)])]; // hinter der Bude entlang zum Bus: Vor dem Zolltisch bleibt es frei
    // die ersten sind schon unterwegs, wenn der Vorhang aufgeht
    const anstehen: [number, number][] = [[-4.55, -15.6], [-4.1, -16.7], [-4.25, -18], [-3.8, -19.1]]; // die Ehrlichen warten am Tisch, hintereinander
    for (let i = 0; i < n; i++) {
      const los = (p: Vector3[], o = {}) => this.menge.neu(p, { tempo: 1.25 + z() * 0.25, ...o });
      if (i < 4) { const [x, zz] = anstehen[i], p = los([V(x - 0.1, 0, zz - 2.2 - i * 0.5), V(x, 0, zz)], { amEnde: 'bleibt' }); if (p) p.fertig = () => { const o = p.f.objekt, a = o.rotation.y; void this.bew.tween(0.5, (v) => { o.rotation.y = a + Math.atan2(Math.sin(-0.35 - a), Math.cos(-0.35 - a)) * v; }); p.f.blick(V(-6.4, 1.4, -13.6)); }; }
      else if (i < 9) { const q = i - 4, p = stadt(); los(q < 3 ? [V(-12 + (q % 2) * 0.9, 0, -8.5 - q * 2.6), ...p.slice(q < 1 ? 2 : 1)] : [V(-7.5 - (q - 3) * 1.8, 0, -23 + (q - 3) * 1.4), ...p]); }
      else void this.bew.warte((i - 8) * 0.6).then(() => { los(pfad()); });
    }
    await this.bew.warte(Math.min(5.5, 2.6 + anzahl * 0.22));
  }

  private tuten() {
    this.welt.ton.spiel('horn'); this.moewen.aufstieben(8); const o = V(0, 0, 0);
    for (let i = 0; i < 9; i++) void this.bew.warte(i * 0.16).then(() => { this.schiff.localToWorld(o.copy(this.schornstein)); this.rauch.paff(o.clone().add(V((i % 3) * 0.3 - 0.3, i * 0.1, (i % 2) * 0.4)), 1.2 + (i % 3) * 0.5, V(0.2 - (i % 3) * 0.2, 2.6 + (i % 4) * 0.5, 0), 4.5); });
    if (!this.welt.wenigerBewegung) this.stoss.stoss(0.5); this.menge.winken(0.6, this.schiff.localToWorld(V(4, 6, 0)));
  }
  async schiffBegruessen() {
    this.freiTuten = false; await this.rahmen('schiff', 1.8); const box = this.griff; let warm = false;
    await this.klickAuf(box, 'Goldbutt', { hinweis: 'Klick die Goldbutt an und sag Moin.', drueber: (an) => { if (an && !warm) { warm = true; this.stoss.stoss(0.12); } if (!an) warm = false; } });
    this.freiTuten = true; this.tuten(); await this.bew.warte(2.6);
  }
  async verzollen() {
    if (!this.figuren.has('rohwer')) this.stelle('rohwer', 'zoll'); await this.rahmen('tisch', 2); const t = this.zolltisch!, r = this.figuren.get('rohwer')!; const mitte = V(-6.4, 0.85, -13); r.blick(mitte);
    await t.butterHinlegen(); await this.bew.warte(0.3); r.blick(null); r.geste('seufzen'); await t.rechnen(); r.blick(this.kamera.position.clone());
    await t.stempeln(() => { if (!this.welt.wenigerBewegung) void this.bew.tween(0.4, (v) => { this.kameraZusatz.hoch = Math.sin(v * 22) * 0.012 * (1 - v); }, K.linear); });
    r.blick(mitte); await t.entfaerben(); r.geste('nicken'); await this.bew.warte(1.1); await this.rahmen('zoll', 1.8);
  }

  // ───────── Zum Entdecken ─────────
  private griff!: Mesh;
  private kleinigkeiten() {
    const e = this.welt.eingabe, s = this.szene, ton = this.welt.ton; this.griff = netz(new BoxGeometry(35, 9, 9), tinte(0)); this.griff.position.y = 4.5; this.griff.visible = false; this.schiff.add(this.griff);
    let ruhe = false; e.greifbar({ objekt: this.griff, name: 'Goldbutt', cursor: 'klick', aktiv: () => this.freiTuten && !ruhe, klick: () => { ruhe = true; this.tuten(); void this.bew.warte(4).then(() => { ruhe = false; }); } });
    // Poller zum Anticken
    const po = modell('poller', [0.4, 0.5, 0.4], tinte(1)); po.position.set(-0.75, 0.14, 0.8); s.add(po); this.poller = po; e.greifbar({ objekt: po, name: 'Poller', cursor: 'klick', klick: () => { this.pollerF.stoss(5); ton.spiel('ablegen', { tonhoehe: 0.45 }); this.moewen.aufstieben(6, po.position, 2); } });
    // Kisten, Tau und ein unbewachtes Fischbrötchen
    const kram: Object3D[] = []; for (const [x, y, z, d] of [[-2.7, 0, -1.2, 0.2], [-2.6, 0.27, -1.25, 0.34], [-3.35, 0, -0.9, -0.3]]) { const k = new Group(); k.add(kasten(0.62, 0.24, 0.42, tinte(0.1), 0, 0, 0, { linie: 0.35 + y }), kasten(0.64, 0.03, 0.44, tinte(1), 0, 0.09, 0, { linie: 0.6 }), kasten(0.54, 0.01, 0.34, tinte(1), 0, 0.236, 0, { linie: 0.7 })); k.position.set(x, y, z); k.rotation.y = d; kram.push(k); }
    for (let i = 0; i < 4; i++) { const t = netz(new TorusGeometry(0.3 - i * 0.012, 0.045, 7, 22).rotateX(Math.PI / 2), tinte(i % 2 ? 0.05 : 0.14), { linie: 0.4 + i * 0.1 }); t.position.set(-1.6, 0.05 + i * 0.085, -2.5); kram.push(t); } s.add(backe(kram));
    if (!this.lage.nacht) {
      const br = new Group(); br.add(netz(new SphereGeometry(0.075, 14, 8, 0, 6.3, 0, 1.6).scale(1.5, 0.8, 1).translate(0, 0.045, 0), tinte(0.12, 0, 0.3), { linie: 0.3 }), netz(new SphereGeometry(0.075, 14, 8, 0, 6.3, 1.6, 1.6).scale(1.5, 0.55, 1).translate(0, 0.035, 0), tinte(0.06, 0, 0.2), { linie: 0.34 }), kasten(0.29, 0.018, 0.07, tinte(1), 0, 0.03, 0, { linie: 0.6 }), kasten(0.3, 0.008, 0.24, tinte(0), 0, 0, 0, { linie: 0.8 })); br.position.set(-3.35, 0.27, -0.9); br.rotation.y = 0.5; s.add(br);
      let da = true; const klau = () => { if (!da) return; da = false; this.moewen.raub(0, br, () => ton.spiel('papier', { tonhoehe: 1.4 })); }; e.greifbar({ objekt: br, name: 'Fischbrötchen', cursor: 'klick', aktiv: () => da, klick: klau }); void this.bew.warte(24).then(klau);
    }
    if (this.kind) { const k = this.kind; e.greifbar({ objekt: k.f.objekt, name: 'Kind', cursor: 'klick', klick: () => { k.f.blick(this.kamera.position.clone()); void k.f.geste('winken'); } }); }
    // Laterne: an, aus
    const l = netz(new SphereGeometry(0.24, 14, 10), tinte(0), { leuchtet: true, linie: 0.93 }); l.position.set(LATERNE_X, 4.9, LATERNE_Z(0)); l.visible = this.lage.nacht; l.castShadow = false; const lf = netz(new SphereGeometry(0.45), tinte(0)); lf.visible = false; lf.position.copy(l.position); s.add(l, lf); e.greifbar({ objekt: lf, name: 'Laterne', cursor: 'klick', klick: () => { l.visible = !l.visible; ton.spiel('klick'); } });
    this.zettel = new Zettel(8, V(-6.8, 0, -0.5), 1.7); s.add(this.zettel.netz); e.greifbar({ objekt: this.zettel.netz, name: 'Fahrkartenreste', cursor: 'klick', klick: () => { ton.spiel('papier'); this.zettel.wirbeln(); } });
  }
  private poller!: Object3D; private pollerF = new Feder(0, 0, 420, 9); private zettel!: Zettel; private freiTuten = true;

  tick(dt: number, zeit: number) {
    super.tick(dt, zeit); const l = this.lage, ruhig = this.welt.wenigerBewegung ? 0.35 : 1;
    this.meer.tick(zeit); const wog = l.wind > 1 ? 2.2 : 1; const st = this.stoss.tick(dt);
    this.schiff.position.set(LIEGT.x + Math.sin(zeit * 0.43) * 0.05 * wog * ruhig, WASSER + Math.sin(zeit * 0.9) * 0.05 * wog * ruhig + st * 0.1, LIEGT.z + Math.sin(zeit * 0.31) * 0.12 * ruhig); this.schiff.rotation.x = (Math.sin(zeit * 0.75) * 0.009 * wog + st * 0.02) * ruhig; this.schiff.rotation.z = Math.sin(zeit * 0.55 + 1) * 0.004 * wog * ruhig;
    this.schiff.updateMatrixWorld(); const a = V(0, 0, 0); for (const x of this.leinen) { this.schiff.localToWorld(a.copy(x.an)); x.l.setze(a, x.poller, 0.32 + Math.sin(zeit * 0.43) * 0.12); }
    this.moewen.tick(dt, zeit); this.rauch.tick(dt, l.wind); this.tuecher.tick(zeit, l.wind); this.menge.tick(dt, zeit);
    this.regen?.tick(dt, this.kamera.position, this.kamera.rotation.y); if (this.strahl) this.strahl.rotation.y = -zeit * (ruhig < 1 ? 0.12 : 0.36);
    if (this.atemwolken) { this.hauch -= dt; if (this.hauch < 0) { this.hauch = 0.22; const alle = this.menge.leute; const p = alle[Math.floor(zeit * 4.7) % Math.max(1, alle.length)]; for (const f of [...(p ? [p.f] : []), ...this.figuren.values()]) if (Math.sin(zeit * 1.9) > 0.2) { const o = f.kopf.getWorldPosition(V(0, 0, 0)), r = f.objekt.rotation.y; this.atemwolken.paff(o.add(V(Math.sin(r) * 0.42, 0.1, Math.cos(r) * 0.42)), 0.075, V(Math.sin(r) * 0.4, 0.2, Math.cos(r) * 0.4), 1.2); } } this.atemwolken.tick(dt, 0.2); }
    this.zettel.tick(dt, zeit); const pf = this.pollerF.tick(dt); this.poller.scale.set(1 + pf * 0.12, 1 - pf * 0.16, 1 + pf * 0.12); this.zolltisch?.tick(dt); const bz = this.busZ.tick(dt); this.bus.position.z = bz; this.bus.rotation.x = this.busNick.tick(dt) * 0.02;
  }
}

export async function probe(s: Kai, p: URLSearchParams) {
  const w = p.get('was'); if (p.has('blick')) s.schnitt(p.get('blick')!);
  if (w === 'bus') await s.ankunftBus(); if (w === 'bord') await s.vonBord(12); if (w === 'schiff') await s.schiffBegruessen(); if (w === 'zoll') { await s.kommt('rohwer', 'zoll'); p.has('nur') || (await s.verzollen()); }
  if (w === 'thode') { await s.kommt('thode', 'gangway'); await s.sag('thode', 'Harms? Thode. Und das hier ist die Goldbutt.', { dauer: 9 }); }
  if (w === 'erwin') { await s.kommt('rohwer', 'zoll'); await s.sag('rohwer', 'Zollassistent Rohwer. Haben die Herrschaften Waren anzumelden?', { dauer: 1 }); await s.sag('erwin', 'Zwei Schachteln Zigaretten, Herr Assistent.', { geste: 'reichen', dauer: 1 }); await s.sag('rohwer', 'Das ist zulässig.', { dauer: 9 }); }
  if (w === 'kaethe') { await s.kommt('kaethe_1985', 'gangway'); await s.sag('kaethe_1985', 'Die Elf hab ich noch.', { geste: 'reichen', dauer: 1 }); await s.geht('kaethe_1985', 'bus'); }
  if (w === 'ablauf') { const d = { dauer: 2 }, m = (x: string) => { (window as unknown as { __marke: string }).__marke = x; };
    await s.ankunftBus(); await s.kommt('thode', 'gangway'); m('thode'); await s.sag('thode', 'Sag ihr Moin. Sie merkt sich, wer’s nicht tut.', d); m('schiff'); await s.schiffBegruessen(); m('getutet'); await s.sag('thode', 'Na also. Komm hoch, ich zeig dir die Linie.', { ...d, geste: 'freuen' });
    await s.geht('thode'); m('bord'); await s.vonBord(9); await s.kommt('rohwer', 'zoll'); await s.sag('rohwer', 'Haben die Herrschaften Waren anzumelden?', d); m('erwin'); await s.sag('erwin', 'Nur zwei Schachteln, Herr Assistent.', d); m('thode2'); await s.sag('thode', 'Das war die kleine Ration.', { dauer: 3 }); return 'fertig'; }
  if (w === 'bank') { await s.kommt('vater_alt', 'bank'); await s.sag('vater_alt', 'Lass dich nicht stören. Ich guck nur.', { dauer: 9 }); }
}
