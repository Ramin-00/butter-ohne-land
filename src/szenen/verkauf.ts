import { Group, Object3D, PerspectiveCamera, Plane, Quaternion, Vector3 } from 'three';
import type { Jahr, Kunde, Ration, VerkaufErgebnis, WarenId } from '../daten/typen';
import { Feder, K, klemm, misch } from '../kern/bewegung';
import type { Eingabe } from '../kern/eingabe';
import { Szene, type Welt } from '../kern/szene';
import { modell } from '../modelle/modelle';
import { ration as rechtsRation } from '../recht/recht';
import { schriftenLaden, zahlwort } from './verkauf/bau';
import { type FigurArt, figurBauen, figurenLaden } from './verkauf/figuren';
import { korbStaender, tablettKeil, Handlauf, Kasse, Mikro, Muenzteller, TRESEN, Zettel, muenzeBauen, pultBauen, tresenBauen } from './verkauf/geraete';
import { Kursschreiber, Raum, FRONT, STIL, TREPPE } from './verkauf/raum';
import { Regale } from './verkauf/regale';
import { VerkaufsTablett } from './verkauf/tablett';
import { NAME, ORDNUNG, mass, wareBauen } from './verkauf/waren';

export interface VerkaufOptionen {
  ration: Ration; kunden: Kunde[]; sekunden: number; /** 0 ruhig .. 1 Sturm */ seegang: number;
  /** 1978: Münzen der Reederei */ muenzen?: number; /** 0 voll .. 1 leer */ regalLeere?: number; letzteFahrt?: boolean;
  durchsageText?: (n: number) => string; ereignisse?: { bei: number; tu: (s: Verkauf) => Promise<void> | void }[]; ohneZeitdruck?: boolean;
  /** wer auf der Bank sitzt (Figurennamen) */ bank?: string[];
}
interface Gast { schritt: Vector3 | null; kunde: Kunde; figur: FigurArt | null; weg: Vector3[]; angekommen: (() => void) | null; platz: number; hat: number[]; dreh: number; tempo: number; stupser: Feder; redet: number; wartet: number; gewartet: boolean; geplaudert: boolean; begruesst: boolean; schmuggel: 'nein' | 'bald' | 'versteckt' | 'zurueck'; geht: boolean; blickZeit: number; irrtum: number }
type Ort = 'hand' | 'flug' | 'fach' | 'rutscht' | 'fort';
interface Stueck { ware: WarenId; o: Object3D; x: Feder; y: Feder; z: Feder; kipp: Feder; nick: Feder; stauch: Feder; ort: Ort; fach: number; n: number; muenze: boolean; vx: number; fall: number; ab: (() => void) | null }

const PLATZ = [new Vector3(0.05, 0, -0.86), new Vector3(0.78, 0, -1.42), new Vector3(1.05, 0, -2.12)];
const AUSGANG = [new Vector3(-0.62, 0, -1.25), new Vector3(-2.75, 0, -1.7)];
const v3 = () => new Vector3();

export default class Verkauf extends Szene {
  kamera = new PerspectiveCamera(48, 16 / 9, 0.1, 40);
  private raum!: Raum; private regale!: Regale; private tablett!: VerkaufsTablett; private kasse = new Kasse(); private mikro = new Mikro(); private zettel = new Zettel(); private rail = new Handlauf(); private schreiber!: Kursschreiber; private teller: Muenzteller | null = null; private muenzHand: Object3D | null = null;
  private pult = new Group(); private lehnen = v3(); private korb!: Object3D; private korbWare: Object3D | null = null;
  private o!: VerkaufOptionen; private klein = false;
  private gaeste: Gast[] = []; private bank: FigurArt[] = []; private stuecke: Stueck[] = []; private naechster = 0;
  private fort = -0.2; private offen = false; private bereit = false; private fertig = false; private ereignis = false; private ruft = 0; private haelt = 0; private stille = 0; private kassiert = false; private leerDruck = 0;
  private stossX = new Feder(0, 0, 210, 13); private stossY = new Feder(0, 0, 210, 13); private neig = new Feder(0, 0, 40, 9);
  private roll = 0; private welle = 0; private wellenUhr = 7; private wellenRichtung = 1; private gehalten = false; private rutschUhr = 0;
  private zeit = 0; private musse = 0; private hinweisAn = ''; private gezeigt = new Set<string>(); private aufruf = 0; private zahl = 0;
  private erg: VerkaufErgebnis = { bedient: 0, verpasst: 0, verkauft: {}, schmuggelGesehen: [], schmuggelLaufenlassen: [] };
  private schluss: (() => void) | null = null; private ebene = new Plane(); private kameraZiel = new Vector3(0, 1.345, -0.4); private offene = new Set<number>();

  constructor(welt: Welt, jahr: Jahr) { super(welt, jahr); }

  async bauen() {
    await Promise.all([schriftenLaden(), figurenLaden()]);
    // Vorläufig, bis spielen() die Fahrt kennt: Raum steht schon, damit der Szenenwechsel nichts Leeres zeigt
    this.raum = new Raum(this.jahr, false, 0.2); this.szene.add(this.raum.wurzel); this.licht(0);
    this.szene.add(tresenBauen(STIL[this.jahr].platte));
    this.schreiber = new Kursschreiber(); this.schreiber.objekt.position.set(-0.66, 1.77, FRONT + 0.2); this.szene.add(this.schreiber.objekt);
    this.pult = pultBauen(); this.pult.position.set(-0.43, TRESEN, 0.22); this.pult.rotation.y = 0.16; this.szene.add(this.pult);
    this.mikro.objekt.position.set(-0.8, TRESEN, 0.02); this.mikro.objekt.rotation.y = 0.5; this.kasse.objekt.scale.setScalar(0.9); this.kasse.objekt.position.set(0.88, TRESEN, -0.04); this.kasse.objekt.rotation.y = -0.22;
    this.korb = modell('drahtkorb', [0.4, 0.25, 0.3]); this.korb.position.set(0.47, TRESEN + 0.17, -0.3); this.korb.scale.setScalar(0.6); this.szene.add(this.korb, korbStaender(this.korb.position));
    this.szene.add(this.mikro.objekt, this.kasse.objekt, this.rail.objekt, this.zettel.objekt);
    this.kamera.position.set(0, 1.66, 1.9);
  }
  groesse(b: number, h: number) {
    const a = b / h; this.kamera.aspect = a; this.kamera.fov = Math.max(44, (2 * Math.atan(0.93 / a) * 180) / Math.PI); this.kamera.updateProjectionMatrix();
  }

  // ───────── Ablauf ─────────
  async spielen(o: VerkaufOptionen): Promise<VerkaufErgebnis> {
    this.o = o; this.klein = o.ration.stufe === 'klein';
    if (o.letzteFahrt || o.seegang > 0.05) { this.szene.remove(this.raum.wurzel); this.raum = new Raum(this.jahr, !!o.letzteFahrt, o.seegang); this.szene.add(this.raum.wurzel); this.licht(0); }
    const bedarf: Partial<Record<WarenId, number>> = {}; for (const k of o.kunden) for (const p of k.zettel) bedarf[p.ware] = (bedarf[p.ware] ?? 0) + p.stueck;
    const leer = o.regalLeere ?? 0;
    this.regale = new Regale(STIL[this.jahr].regal, this.klein, (w) => (leer > 0 ? Math.max(bedarf[w] ?? 0, Math.round((1 - leer) * 3.2 - (ORDNUNG.indexOf(w) % 3))) : null)); this.szene.add(this.regale.wurzel);
    this.tablett = new VerkaufsTablett(o.ration.faecher, this.klein); this.tablett.objekt.position.set(0.17, TRESEN + 0.075, 0.2); const passt = Math.min(1.12, 0.8 / this.tablett.breite); this.tablett.objekt.scale.setScalar(passt); this.tablett.objekt.rotation.x = 0.4; this.szene.add(tablettKeil(this.tablett.objekt.position)); this.szene.add(this.tablett.objekt);
    if (o.muenzen) { this.teller = new Muenzteller(o.muenzen); this.teller.objekt.position.set(0.76, TRESEN, 0.38); this.szene.add(this.teller.objekt); this.erg.muenzen = 0; }
    (o.bank ?? []).slice(0, 3).forEach((n, i) => { const f = figurBauen(n, 40 + i); f.setz(true); f.objekt.position.x = -1.85 + i * 0.5; f.objekt.position.z = -3.12; this.szene.add(f.objekt); this.bank.push(f); });
    this.anmelden(); this.bereit = true;
    this.welt.ton.umgebung(o.seegang > 0.6 ? 'sturm' : 'unterdeck', 1.5);
    await this.vorspann();
    await new Promise<void>((ok) => { this.schluss = ok; });
    return this.erg;
  }
  /** Dunkel, der Laden ist zu; die ersten stehen schon davor. Dann die Linie. */
  private async vorspann() {
    const { ton } = this.welt; const erster = this.o.kunden[0]; void erster;
    this.kasse.lade.wert = 0; this.raum.laden.ziel = 0;
    // Ungeduld hinter dem Rollladen: es klopft
    const klopf = async () => { await this.bew.warte(0.9); for (let i = 0; i < 3; i++) { this.raum.ladenStoss(0.9); ton.spiel('ablegen', { laut: 0.35, tonhoehe: 0.7 }); await this.bew.warte(0.17); } };
    void klopf();
    await this.bew.tween(this.o.letzteFahrt ? 4.2 : 3.1, (v) => { this.fort = misch(-0.2, 0, v); }, K.linear);
    ton.spiel('linie'); this.tablett.oeffnen(() => ton.spiel('klick', { laut: 0.35, tonhoehe: 0.9 + (this.zahl++ % 5) * 0.06 })); this.zahl = 0; this.stossY.stoss(0.25); await this.bew.warte(0.28);
    ton.spiel('rolladenAuf'); this.raum.laden.haerte = 34; this.raum.laden.daempfung = 7.5; this.raum.laden.ziel = 1.0; this.raum.ladenStoss(2.5);
    await this.bew.tween(1.05, (v) => this.licht(v), K.raus);
    this.stossY.stoss(0.5); this.offen = true; this.fort = 0;
  }
  /** 0 = dunkler Laden, 1 = Butterlicht */
  private licht(v: number) {
    const n = this.o?.letzteFahrt ? 0.84 : 1; const r = this.raum;
    r.sonne.intensity = misch(0.06, 2.5, v) * n; r.umlicht.intensity = misch(0.22, 1.25, v) * n; r.butter.intensity = v * 0.95; r.butter.position.set(0, misch(1.7, 2.02, klemm(v * 1.4)), misch(0.5, FRONT - 0.02, klemm(v * 2.4 - 0.7)));
  }
  private async ende() {
    if (this.fertig) return; this.fertig = true; this.bereit = false; this.hinweis(null); const { ton } = this.welt;
    ton.spiel('linie'); this.stille = 0; this.aufruf++;
    for (const s of this.stuecke) if (s.ort === 'hand') this.zurueck(s);
    await this.bew.warte(0.2);
    for (const s of [...this.stuecke]) if (s.ort === 'fach') this.zurueck(s);
    void this.bew.warte(0.34).then(() => this.tablett.schliessen()); await this.bew.warte(0.2); ton.spiel('rolladenZu');
    for (const g of this.gaeste) if (!g.geht && g.figur) { g.figur.blick(new Vector3(0, 1.6, FRONT)); g.figur.geste('schultern'); }
    const vorn = this.gaeste.find((g) => !g.geht && g.figur && g.platz === 0); if (vorn) this.sage(vorn, vorn.kunde.sprueche?.wartet ?? 'Ich war doch dran.', 1.8);
    const langsam = this.o.letzteFahrt ? 3.4 : 1.15; this.raum.laden.haerte = 60; const l = this.raum.laden, a = l.wert;
    await this.bew.tween(langsam, (v) => { l.wert = l.ziel = a * (1 - v); l.tempo = 0; this.licht(1 - v * 0.96); this.raum.ladenStoss(0.5); }, this.o.letzteFahrt ? K.sanft : K.plumps);
    this.stossY.stoss(-0.9); this.regale.ruettel(1.2); this.offen = false;
    this.erg.verpasst = this.o.kunden.filter((k) => k.figur).length - this.erg.bedient;
    this.welt.ui.hinweis(null); await this.bew.warte(this.o.letzteFahrt ? 2 : 0.9); this.schluss?.();
  }

  // ───────── öffentliche Helfer für Ereignisse der Regie ─────────
  warte(s: number) { return this.bew.warte(s); }
  /** Kopf einer anwesenden Nummer, z. B. als Sprechziel */
  kopf(nummer: number) { return this.gaeste.find((g) => g.kunde.nummer === nummer)?.figur?.kopf ?? null; }
  sagt(nummer: number, text: string, dauer?: number) { const g = this.gaeste.find((x) => x.kunde.nummer === nummer); if (g) this.sage(g, text, dauer); }
  boee(staerke = 1) { this.welle = staerke; this.wellenRichtung *= -1; }

  // ───────── Mikrofon und Schlange ─────────
  private ansage(n: number) { const w = zahlwort(n); return this.o.durchsageText?.(n) ?? `Nummer ${w}, zum Einkauf bitte!`; }
  private durchsagen(t: string) { this.ruft = 0.9 + t.length * 0.035; void this.welt.ton.durchsage(t); void this.welt.ui.durchsage(t); }
  private knack() { this.welt.ton.spiel('mikro', { laut: 0.5, tonhoehe: 0.8 }); this.mikro.wink.stoss(5); }
  private rufen() {
    this.mikro.druck.ziel = 1; this.musse = 0;
    if (!this.offen || this.fertig || this.ruft > 0) { this.knack(); return; }
    const leer = this.gaeste.find((g) => !g.figur && g.platz === 0);
    if (leer && this.stille > 0) { if (leer.irrtum++) { this.knack(); return; } this.welt.ton.spiel('mikro'); this.nochmal(leer); return; } // einmal noch, dann bleibt es still
    const da = this.gaeste.filter((g) => !g.geht);
    const k = this.o.kunden[this.naechster]; if (!k) { this.knack(); return; }
    if (da.length >= 3) { this.gedraengel(); return; }
    this.naechster++; this.welt.ton.spiel('mikro'); this.durchsagen(this.ansage(k.nummer));
    const g: Gast = { schritt: null, kunde: k, figur: k.figur ? figurBauen(k.figur, k.nummer) : null, weg: [], angekommen: null, platz: da.length, hat: k.zettel.map(() => 0), dreh: -0.6, tempo: this.jahr === 1981 ? 2.3 : 1.95, stupser: new Feder(0, 0, 120, 8), redet: 0, wartet: 0, gewartet: false, geplaudert: false, begruesst: false, schmuggel: k.schmuggelt ? 'bald' : 'nein', geht: false, blickZeit: 0, irrtum: 0 };
    this.gaeste.push(g);
    if (g.figur) {
      const f = g.figur; f.objekt.position.copy(TREPPE.oben); f.objekt.rotation.y = -Math.PI / 2; f.objekt.visible = false; this.szene.add(f.objekt);
      if (k.schmuggelt && !this.korbWare) { this.korbWare = wareBauen(k.schmuggelt, false); this.korbWare.position.copy(this.korb.position).add(new Vector3(0, 0.05, 0)); this.korbWare.rotation.y = 0.4; this.szene.add(this.korbWare); }
      void this.bew.warte(0.55).then(() => { f.objekt.visible = true; g.weg = [TREPPE.unten.clone(), PLATZ[g.platz].clone()]; if (g.platz === 0) this.vortreten(g); });
    } else { this.aufhorchen(); if (g.platz === 0) this.leererPlatz(g); }
  }
  /** Eine Nummer, die niemandem mehr gehört: wer noch da ist, bleibt stehen und sieht zur Treppe */
  private aufhorchen() {
    const treppe = TREPPE.unten.clone().setY(1.25);
    for (const x of this.gaeste) {
      const f = x.figur; if (!f || !f.objekt.visible) continue; f.blick(treppe); x.blickZeit = 3.4;
      if (x.geht && x.weg.length) { const weg = x.weg; x.weg = []; x.schritt = null; const p = f.objekt.position; void f.gehe(p.clone(), 1, Math.atan2(treppe.x - p.x, treppe.z - p.z)); void this.bew.warte(3.2).then(async () => { f.blick(null); f.geste('seufzen'); await this.bew.warte(1.9); x.tempo = 0.8; x.weg = weg; }); }
    }
  }
  private vortreten(g: Gast) {
    const a = this.aufruf; this.kassiert = false; this.leerDruck = 0;
    const da = () => { if (a !== this.aufruf || g.geht || this.fertig) return; g.begruesst = true; void this.zettelHin(g); };
    if (!g.figur) { this.leererPlatz(g); return; }
    g.weg = [...g.weg.filter((p) => p.distanceTo(TREPPE.unten) < 0.01), PLATZ[0].clone()]; g.angekommen = da;
  }
  private async zettelHin(g: Gast) {
    const k = g.kunde, s = k.sprueche; g.figur!.geste('reichen');
    if (s?.kommt) this.sage(g, s.kommt); else if (k.ueblich) this.sage(g, 'Das Übliche.');
    if (k.schmuggelt) void this.schmuggeln(g);
    this.kasse.neuerBon(`Nr. ${k.nummer}`);
    if (k.ueblich) return;
    const z = this.zettel; z.neu(k); z.objekt.visible = true; this.welt.ton.spiel('papier');
    const von = new Vector3(0.0, TRESEN + 0.28, -0.42), nach = this.pult.localToWorld(new Vector3(0, 0.166, 0.004)); this.lehnen.copy(nach);
    await this.bew.tween(0.5, (v) => { z.objekt.position.lerpVectors(von, nach, v); z.objekt.position.y += Math.sin(v * Math.PI) * 0.14; z.objekt.rotation.set(misch(-1.5, -0.62, v) + Math.sin(v * 9) * 0.12 * (1 - v), misch(0.7, this.pult.rotation.y, v), Math.sin(v * 7) * 0.2 * (1 - v)); }, K.raus);
    z.klopf.stoss(1.2); this.welt.ton.spiel('ablegen', { laut: 0.3, tonhoehe: 1.5 });
  }
  private gedraengel() {
    this.knack(); this.welt.ton.spiel('schritt', { laut: 0.8 }); this.stossX.stoss(0.5);
    this.gaeste.forEach((g, i) => { if (!g.figur || g.geht) return; g.stupser.stoss(i % 2 ? 2.6 : -2.6); g.figur.geste(i ? 'schultern' : 'schuetteln'); });
    const g = this.gaeste.filter((x) => x.figur && !x.geht)[1]; if (g) this.sage(g, ['Nicht drängeln!', 'Einer nach dem anderen.', 'Au, mein Fuß.'][this.zahl++ % 3], 1.5);
    const los = this.stuecke.find((s) => s.ort === 'fach'); if (los) los.stauch.stoss(4); this.regale.ruettel(1.4);
  }
  private nachruecken() {
    let i = 0; for (const g of this.gaeste) { if (g.geht) continue; if (g.platz !== i) { g.platz = i; if (i === 0) this.vortreten(g); else if (g.figur) g.weg = [...g.weg.filter((p) => p.distanceTo(TREPPE.unten) < 0.01), PLATZ[i].clone()]; } i++; }
  }

  // ───────── Die leere Nummer ─────────
  private leererPlatz(g: Gast) {
    this.stille = 0.001; this.aufhorchen(); void this.bew.tween(1.6, (v) => this.licht(1 - v * 0.3)); const a = this.aufruf; this.hinweis(null); this.welt.ton.umgebung('stille', 2.2); this.zettel.objekt.visible = false;
    void this.bew.warte(this.ruft + 1.6).then(async () => {
      if (a !== this.aufruf) return; this.welt.ton.spiel('mikro', { laut: 0.25, tonhoehe: 0.6 });
      await this.bew.warte(7); if (a === this.aufruf && !g.geht) this.leerWeiter(g);
    });
  }
  /** Zweites Rufen, leiser. Es kommt wieder niemand. */
  private nochmal(g: Gast) {
    const a = ++this.aufruf; const t = zahlwort(g.kunde.nummer); this.durchsagen(`Nummer ${t}, bitte.`);
    void this.bew.warte(3.6).then(() => { if (a === this.aufruf) { this.welt.ton.spiel('mikro', { laut: 0.2, tonhoehe: 0.55 }); void this.bew.warte(1.1).then(() => { if (a === this.aufruf) this.leerWeiter(g); }); } });
  }
  private leerWeiter(g: Gast) {
    g.geht = true; this.stille = 0; if (!this.fertig) void this.bew.tween(1.2, (v) => this.licht(0.7 + v * 0.3)); this.aufruf++; this.gaeste = this.gaeste.filter((x) => x !== g); this.welt.ton.umgebung(this.o.seegang > 0.6 ? 'sturm' : 'unterdeck', 3); this.nachruecken();
  }

  // ───────── Greifen und Legen ─────────
  private get vorn() { return this.gaeste.find((g) => g.platz === 0 && !g.geht && g.begruesst && g.figur) ?? null; }
  private stueck(w: WarenId, ort: Vector3, dreh?: Quaternion): Stueck {
    const o = wareBauen(w, this.klein); o.position.copy(ort); if (dreh) o.quaternion.copy(dreh); this.szene.add(o);
    const s: Stueck = { ware: w, o, x: new Feder(ort.x, ort.x, 190, 17), y: new Feder(ort.y, ort.y, 190, 17), z: new Feder(ort.z, ort.z, 190, 17), kipp: new Feder(0, 0, 160, 11), nick: new Feder(0, 0, 160, 11), stauch: new Feder(0, 0, 420, 13), ort: 'hand', fach: -1, n: 0, muenze: false, vx: 0, fall: 0, ab: null };
    o.userData.g = o.scale.x; this.stuecke.push(s); return s;
  }
  private holen(w: WarenId): Stueck | null {
    if (!this.offen || this.fertig) return null; this.musse = 0;
    const r = this.regale.nimm(w); const g = this.vorn;
    if (!r) { this.welt.ton.spiel('passtNicht', { laut: 0.5 }); this.regale.auslagen.get(w)!.heben.stoss(6); if (g) { g.figur!.blick(this.regale.ort(w)); g.blickZeit = 1.4; g.figur!.geste('schultern'); } return null; }
    this.welt.ton.spiel('greifen', { tonhoehe: 0.9 + (ORDNUNG.indexOf(w) % 4) * 0.08, seite: this.regale.auslagen.get(w)!.seite * 0.5 });
    const s = this.stueck(w, r.ort, r.dreh); return s;
  }
  private zurHand(s: Stueck) {
    this.kamera.getWorldDirection(TMP); this.ebene.setFromNormalAndCoplanarPoint(TMP.negate(), HAND_ORT);
    const p = this.welt.eingabe.aufEbene(this.ebene, TMP2); if (!p) return; s.x.ziel = klemm(p.x, -1.5, 1.5); s.y.ziel = Math.max(TRESEN + 0.05, p.y - mass(s.ware, this.klein)[1] * 0.5); s.z.ziel = p.z;
  }
  private ueberTablett(): boolean {
    const t = this.tablett.objekt; const q = TMP.copy(t.position); q.y += 0.08; q.project(this.kamera); const r = TMP2.copy(t.position); r.x += this.tablett.breite * t.scale.x / 2 + 0.07; r.y += 0.08; r.project(this.kamera);
    const e = this.welt.eingabe.ndc; return Math.abs(e.x - q.x) < Math.abs(r.x - q.x) && e.y < q.y + 0.42 && e.y > q.y - 0.42;
  }
  private zahlImFach(i: number) { return this.stuecke.filter((s) => s.fach === i && (s.ort === 'fach' || s.ort === 'flug')).length; }
  /** Der Moment: passt es ins Gesetz, passt es auf den Zettel? */
  private legen(s: Stueck) {
    const g = this.vorn, i = this.tablett.index(s.ware); this.tablett.atme(-1);
    if (!g || this.kassiert) { this.zurueck(s); return; }
    const wi = g.kunde.zettel.findIndex((p, j) => p.ware === s.ware && g.hat[j] < p.stueck); const gewollt = g.kunde.zettel.some((p) => p.ware === s.ware);
    const voll = i >= 0 && this.zahlImFach(i) >= this.tablett.zellen[i].fach.stueck;
    if (i < 0 || voll) { void this.kippelt(s, i, g, gewollt); return; }
    if (wi < 0) { void this.abgelehnt(s, i, g); return; }
    s.fach = i; s.n = this.zahlImFach(i); s.ort = 'flug'; g.hat[wi]++; const zelle = this.tablett.zellen[i], g0 = s.o.userData.g as number; void this.bew.tween(0.2, (v) => { if (s.ort === 'flug') { s.o.scale.setScalar(g0 * misch(1.06, zelle.mass, v)); } });
    void this.fliegen(s, () => this.tablett.platz(i, s.n), 0.17 + s.o.position.distanceTo(this.tablett.platz(i, s.n)) * 0.13).then(() => { if (s.ort !== 'flug') return; this.einrasten(s, g, wi); });
  }
  private einrasten(s: Stueck, g: Gast, wi: number) {
    s.ort = 'fach'; s.stauch.stoss(-9); this.zahl++; const n = this.stuecke.filter((x) => x.ort === 'fach').length;
    this.welt.ton.spiel('einrasten', { tonhoehe: 0.94 + n * 0.06 }); this.stossY.stoss(-0.22); this.tablett.zustand.stoss(3.2);
    const p = g.kunde.zettel[wi]; if (!g.kunde.ueblich) { this.zettel.erledigt(wi, g.hat[wi] / p.stueck); this.welt.ton.spiel('stift', { laut: 0.5 }); }
    if (!g.geht) { g.figur?.blick(s.o.position); g.blickZeit = 0.9; if (this.komplett(g)) g.figur?.geste('nicken'); }
    if (g.kunde.gespraech && !g.geplaudert) { g.geplaudert = true; void this.bew.warte(0.5).then(() => { if (!g.geht) this.sage(g, g.kunde.gespraech!); }); }
    s.ab = this.welt.eingabe.greifbar({ objekt: s.o, cursor: 'greifen', aktiv: () => s.ort === 'fach' && !this.kassiert && this.offen, start: () => { this.losnehmen(s, g, wi); }, zug: () => this.zurHand(s), ende: () => this.loslassen(s) });
  }
  private losnehmen(s: Stueck, g: Gast, wi: number) { s.ort = 'hand'; s.ab?.(); s.ab = null; s.fach = -1; g.hat[wi]--; this.zettel.erledigt(wi, g.hat[wi] / g.kunde.zettel[wi].stueck); this.federnAuf(s); this.tablett.atme(this.tablett.index(s.ware)); this.welt.ton.spiel('greifen'); }
  private loslassen(s: Stueck) { if (s.ort !== 'hand') return; if (this.ueberTablett()) this.legen(s); else this.zurueck(s); }
  private federnAuf(s: Stueck) { const p = s.o.position; for (const [f, v] of [[s.x, p.x], [s.y, p.y], [s.z, p.z]] as const) { f.wert = f.ziel = v; f.tempo = 0; } }
  /** Wurfbogen auf ein (mitrollendes) Ziel */
  private fliegen(s: Stueck, ziel: () => Vector3, dauer: number, hoehe = 0.09, gerade = true) {
    const a = s.o.position.clone(), q = s.o.quaternion.clone(); const z = new Quaternion();
    return this.bew.tween(dauer, (v) => { const b = ziel(); s.o.position.lerpVectors(a, b, v); s.o.position.y += Math.sin(v * Math.PI) * hoehe; if (gerade) s.o.quaternion.slerpQuaternions(q, z, v); }, K.sanft);
  }
  /** Kein Fach im Gesetz: kippelt auf der Kante und rutscht zurück */
  private async kippelt(s: Stueck, i: number, g: Gast, gewollt: boolean) {
    s.ort = 'flug'; const kante = i >= 0 ? this.tablett.platz(i, this.zahlImFach(i)) : this.tablett.klappe(s.ware);
    await this.fliegen(s, () => kante, 0.2); if (s.ort !== 'flug') return;
    this.welt.ton.spiel('passtNicht'); this.tablett.kipp.stoss(9); if (i < 0) this.tablett.klappern(s.ware); this.stossX.stoss(0.16);
    if (gewollt && g.kunde.sprueche?.voll && this.nurEinmal(g, 'voll')) this.sage(g, g.kunde.sprueche.voll); else if (!g.geht) g.figur?.geste(gewollt ? 'schultern' : 'schuetteln'); g.figur?.blick(kante); g.blickZeit = 1;
    if (gewollt && this.teller?.muenzen.length && s.ware === 'butter') { this.hinweis('[ziehen] Das zweite Kilo zahlt die Reederei: Münze aufs Butterfach  [M]', this.teller.objekt, 0.05, 9); }
    await this.bew.tween(0.62, (v) => { s.o.rotation.set(0, 0, Math.sin(v * 19) * 0.24 * (1 - v)); s.o.position.x = kante.x + Math.sin(v * 19) * 0.012; }, K.linear); if (s.ort !== 'flug') return;
    this.zurueck(s);
  }
  private merkSprueche = new Set<string>(); private nurEinmal(g: Gast, k: string) { const s = g.kunde.nummer + k; if (this.merkSprueche.has(s)) return false; this.merkSprueche.add(s); return true; }
  /** Nicht bestellt: sie schiebt es sanft zurück */
  private async abgelehnt(s: Stueck, i: number, g: Gast) {
    s.ort = 'flug'; const p = this.tablett.platz(i, 0).add(new Vector3(0, 0.02, -0.02)); await this.fliegen(s, () => p, 0.24); if (s.ort !== 'flug') return;
    this.welt.ton.spiel('ablegen', { laut: 0.5 }); g.irrtum++; g.figur?.geste(g.kunde.ueblich ? 'neigen' : 'schuetteln'); g.figur?.blick(s.o.position); g.blickZeit = 0.8;
    if (g.kunde.ueblich && g.irrtum === 1) this.sage(g, 'Hm. Nein.', 1.4); else if (!g.kunde.ueblich && this.nurEinmal(g, 'nein')) this.sage(g, 'Das steht da nicht.', 1.4);
    await this.bew.warte(0.42); if (s.ort !== 'flug') return; const z = p.clone().add(new Vector3(0.0, 0, 0.22)); g.figur?.geste('reichen');
    await this.fliegen(s, () => z, 0.3, 0); if (s.ort !== 'flug') return; this.zurueck(s);
    // Wer sich nicht erinnert, dem hilft ihr Blick
    if (g.kunde.ueblich && g.irrtum >= 2) { const f = g.kunde.zettel.find((q, j) => g.hat[j] < q.stueck); if (f) void this.bew.warte(0.5).then(() => { g.figur?.blick(this.regale.ort(f.ware)); g.blickZeit = 2.4; this.regale.auslagen.get(f.ware)!.heben.stoss(3); }); }
  }
  private zurueck(s: Stueck) {
    s.ort = 'flug'; s.fach = -1; s.ab?.(); s.ab = null; this.tablett.atme(-1); const z = this.regale.ort(s.ware);
    void this.fliegen(s, () => z, 0.3, 0.12).then(() => { this.weg(s); this.regale.zurueck(s.ware); this.welt.ton.spiel('ablegen', { laut: 0.4 }); });
  }
  private weg(s: Stueck) { s.ort = 'fort'; s.ab?.(); this.szene.remove(s.o); this.stuecke = this.stuecke.filter((x) => x !== s); }
  private komplett(g: Gast) { return g.kunde.zettel.every((p, j) => g.hat[j] >= p.stueck); }
  private wunsch(g: Gast): WarenId { const z = g.kunde.zettel; return (z.find((p, j) => { const i = this.tablett.index(p.ware); return g.hat[j] < p.stueck && i >= 0 && this.zahlImFach(i) < this.tablett.zellen[i].fach.stueck; }) ?? z[0]).ware; }
  /** Was hätte noch gepasst? */
  private moeglich(g: Gast) { return g.kunde.zettel.some((p, j) => { const i = this.tablett.index(p.ware); return g.hat[j] < p.stueck && i >= 0 && this.zahlImFach(i) < this.tablett.zellen[i].fach.stueck && this.regale.auslagen.get(p.ware)!.vorrat > 0; }); }

  // ───────── Kasse ─────────
  private async kassieren() {
    if (this.fertig || this.kassiert || !this.offen) return; this.musse = 0; const g = this.vorn, { ton } = this.welt;
    this.kasse.hebel.wert = Math.max(this.kasse.hebel.wert, 0.9); this.kasse.hebel.ziel = 0;
    if (!g) { ton.spiel('klick'); this.kasse.stoss.stoss(3); return; }
    const teile = this.stuecke.filter((s) => s.ort === 'fach');
    if (!teile.length && this.leerDruck === 0 && this.moeglich(g)) { this.leerDruck = 1; ton.spiel('klick'); this.kasse.stoss.stoss(5); g.figur!.geste('neigen'); g.figur!.blick(this.kasse.objekt.position); g.blickZeit = 1.2; this.sage(g, g.kunde.ueblich ? 'Weißt du’s nicht mehr?' : 'Und mein Zettel?', 1.6); return; }
    this.kassiert = true; ton.spiel('kasse'); this.kasse.stoss.stoss(8); this.kasse.lade.ziel = 1; this.kasse.lade.stoss(6); this.stossY.stoss(-0.35); this.stossX.stoss(0.12);
    const zaehl = new Map<WarenId, number>(); for (const s of teile) zaehl.set(s.ware, (zaehl.get(s.ware) ?? 0) + 1);
    for (const [w, n] of zaehl) { this.kasse.posten(`${n} ${NAME[w].toUpperCase()}`); this.erg.verkauft[w] = (this.erg.verkauft[w] ?? 0) + n; } this.kasse.schluss();
    this.erg.bedient++; const f = g.figur!; f.geste('reichen'); f.blick(this.tablett.objekt.position); g.blickZeit = 1.1;
    const tasche = () => f.tasche();
    await this.bew.warte(0.14);
    await Promise.all(teile.map(async (s, j) => { await this.bew.warte(j * 0.085); s.ort = 'flug'; ton.spiel('greifen', { tonhoehe: 1.05 + j * 0.05, laut: 0.7 }); const g0 = s.o.scale.x; void this.bew.warte(0.24).then(() => this.bew.tween(0.12, (v) => s.o.scale.setScalar(g0 * (1 - v * 0.75)))); await this.fliegen(s, tasche, 0.36, 0.26, false); this.weg(s); g.stupser.stoss(0.5); }));
    if (this.zettel.objekt.visible) { const z = this.zettel.objekt, a = z.position.clone(); ton.spiel('papier', { laut: 0.5 }); void this.bew.tween(0.36, (v) => { z.position.lerpVectors(a, tasche(), v); z.position.y += Math.sin(v * Math.PI) * 0.2; z.rotation.y += 0.08; z.rotation.z = v * 2; if (v >= 1) { z.visible = false; z.rotation.z = 0; } }, K.sanft); }
    const s = g.kunde.sprueche, ganz = this.komplett(g); this.sage(g, (ganz ? s?.geht : s?.fehlt ?? s?.geht) ?? '');
    if (this.hinweisHalt > 0) this.hinweis(null); if (g.schmuggel === 'versteckt') this.erg.schmuggelLaufenlassen.push(g.kunde.nummer);
    if (this.muenzFach >= 0) { this.tablett.zellen[this.muenzFach].fach.stueck = this.muenzAlt; this.muenzFach = -1; if (this.muenzHand) { const m = this.muenzHand, a = m.position.clone(); this.muenzHand = null; void this.bew.tween(0.35, (v) => { m.position.lerpVectors(a, this.kasse.objekt.position, v); m.position.y += Math.sin(v * 3.14) * 0.2; }).then(() => { this.szene.remove(m); ton.spiel('muenze'); }); } }
    await this.bew.warte(ganz ? 0.22 : 0.5); if (this.fertig) return;
    this.kasse.lade.ziel = 0; ton.spiel('klick', { laut: 0.4 });
    g.geht = true; g.tempo = this.jahr === 1981 ? 1.9 : 1.55; g.weg = AUSGANG.map((p) => p.clone()); g.angekommen = () => { this.szene.remove(f.objekt); f.entsorgen(); this.gaeste = this.gaeste.filter((x) => x !== g); }; this.offene.add(g.kunde.nummer);
    await this.bew.warte(0.3); this.kassiert = false; this.nachruecken();
  }

  // ───────── Schmuggel, Münzen ─────────
  private async schmuggeln(g: Gast) {
    await this.bew.warte(2.1); if (g.geht || !this.korbWare || this.fertig) return; const f = g.figur!, w = this.korbWare;
    f.blick(new Vector3(-1.2, 1.9, -0.4)); g.blickZeit = 1.8; f.geste('verstecken'); await this.bew.warte(0.3); this.welt.ton.spiel('papier', { laut: 0.25, tonhoehe: 0.8 });
    const a = w.position.clone(), g0 = w.scale.x; await this.bew.tween(0.5, (v) => { w.position.lerpVectors(a, f.objekt.localToWorld(new Vector3(0.12, 1.02, 0.15)), v); w.scale.setScalar(g0 * (1 - v * 0.55)); }, K.sanft);
    this.szene.remove(w); this.korbWare = null; if (g.geht) return; f.beule(true); g.schmuggel = 'versteckt';
    // Eine Ecke guckt heraus: Der Mantel ist jetzt sehr eckig
    f.objekt.add(w); w.scale.multiplyScalar(1.7); w.position.set(-0.1, 1.09, 0.36); w.rotation.set(0.35, 0.15, 0.95); this.ecke = w;
    if (!this.gezeigt.has('schmuggel')) { this.gezeigt.add('schmuggel'); this.hinweis('[klick] Antippen. Oder wegsehen.  [A]', f.kopf, -0.35, 7); }
    const ab = this.welt.eingabe.greifbar({ objekt: f.objekt, cursor: 'klick', name: `Nummer ${g.kunde.nummer} antippen`, aktiv: () => g.schmuggel === 'versteckt' && !g.geht && !this.kassiert, klick: () => { ab(); this.ertappt(g); } }); this.ertappbar = () => { if (g.schmuggel === 'versteckt' && !g.geht) { ab(); this.ertappt(g); } };
  }
  private ecke: Object3D | null = null;
  private ertappbar: (() => void) | null = null;
  private ertappt(g: Gast) {
    this.hinweis(null); g.schmuggel = 'zurueck'; this.erg.schmuggelGesehen.push(g.kunde.nummer); const f = g.figur!; this.welt.ton.spiel('klick', { laut: 0.5 }); g.stupser.stoss(1.4); f.geste('seufzen'); f.blick(this.kamera.position); g.blickZeit = 1.6;
    this.sage(g, ['Ach. Das.', 'Man wird ja wohl mal gucken dürfen.'][this.erg.schmuggelGesehen.length % 2], 2);
    void this.bew.warte(0.5).then(async () => { f.beule(false); this.ecke?.removeFromParent(); this.ecke = null; f.geste('reichen'); const w = wareBauen(g.kunde.schmuggelt!, false); this.szene.add(w); const z = this.korb.position.clone().add(new Vector3(0, 0.05, 0)); await this.bew.tween(0.5, (v) => { w.position.lerpVectors(f.objekt.localToWorld(new Vector3(0.12, 1.02, 0.15)), z, v); w.position.y += Math.sin(v * 3.14) * 0.12; w.rotation.y = v * 0.4; }, K.sanft); this.welt.ton.spiel('ablegen'); this.korbWare = w; });
  }
  private muenzFach = -1; private muenzAlt = 1;
  private muenzeNehmen(): Object3D | null { const t = this.teller; if (!t || !t.muenzen.length || this.muenzFach >= 0 || !this.offen) return null; const m = t.muenzen.pop()!; const p = m.getWorldPosition(v3()); t.objekt.remove(m); const n = muenzeBauen(); n.position.copy(p); this.szene.add(n); this.welt.ton.spiel('muenze', { laut: 0.5 }); this.musse = 0; return n; }
  private muenzeZurueck(m: Object3D) { const t = this.teller!; const a = m.position.clone(), z = t.objekt.position.clone().add(new Vector3(0.01, 0.04, 0)); void this.bew.tween(0.25, (v) => m.position.lerpVectors(a, z, v)).then(() => { this.szene.remove(m); const n = muenzeBauen(); n.position.set(0.012 * t.muenzen.length, 0.034 + t.muenzen.length * 0.008, 0); t.objekt.add(n); t.muenzen.push(n); this.welt.ton.spiel('muenze', { laut: 0.5 }); }); }
  /** Reederei zahlt die Abgabe fürs zweite Kilo: das Butterfach fasst eins mehr */
  private async muenzeLegen(m: Object3D) {
    const i = this.tablett.index('butter'), g = this.vorn; if (i < 0 || !g || this.kassiert) { this.muenzeZurueck(m); return; }
    this.muenzFach = i; const z = this.tablett.zellen[i]; this.muenzAlt = z.fach.stueck; const a = m.position.clone(); this.hinweis(null);
    const ziel = () => { const p = this.tablett.platz(i, 0); p.x -= z.b * 0.2; p.z += 0.17; p.y += 0.02; return p; };
    await this.bew.tween(0.28, (v) => { m.position.lerpVectors(a, ziel(), v); m.position.y += Math.sin(v * 3.14) * 0.16; m.rotation.x = v * 12.56; }, K.sanft);
    z.fach.stueck++; z.plaetze.push(z.plaetze[z.plaetze.length - 1].clone()); this.muenzHand = m; this.erg.muenzen = (this.erg.muenzen ?? 0) + 1; this.welt.ton.spiel('muenze'); this.stossY.stoss(-0.12); z.hub.stoss(9); this.tablett.kipp.stoss(3); this.tablett.zustand.stoss(2); g.figur?.geste('nicken'); g.figur?.blick(m.position); g.blickZeit = 1.2;
  }

  // ───────── Sprechen, Hinweise ─────────
  private sage(g: Gast, text: string, dauer?: number) { if (!text || !g.figur) return; const d = dauer ?? 1.5 + text.length * 0.052; g.redet = d * 0.75; g.figur.sprich(true); void this.welt.ui.sprich(g.kunde.name ?? `Nummer ${g.kunde.nummer}`, text, { objekt: g.figur.kopf, kamera: this.kamera, versatzY: Math.max(0.2, g.figur.hoehe - 1.28) }, { dauer: d, stimme: g.kunde.figur }); }
  private hinweisHalt = 0;
  /** `halt`: so viele Sekunden bleibt er stehen, auch wenn der Ratgeber anderes im Sinn hat */
  private hinweis(t: string | null, ziel?: Object3D, versatzY = 0.2, halt = 0) { this.hinweisHalt = t ? halt : 0; if ((t ?? '') === this.hinweisAn) return; this.hinweisAn = t ?? ''; this.welt.ui.hinweis(t, ziel && { ziel: { objekt: ziel, kamera: this.kamera, versatzY } }); }
  private ratgeber(dt: number) {
    if (!this.offen || this.fertig || this.ereignis) return; this.musse += dt; const lern = this.jahr === 1976, g = this.vorn;
    if (this.stille > 0) { this.hinweis(null); return; }
    if (this.hinweisHalt > 0) { this.hinweisHalt -= dt; if (this.hinweisHalt <= 0) { this.hinweis(null); this.musse = 0; } return; }
    const warte = (k: string, ungeduld: number) => this.musse > (lern && !this.gezeigt.has(k) ? 0.7 : ungeduld);
    if (!this.gaeste.some((x) => !x.geht) && this.naechster < this.o.kunden.length) { if (warte('mikro', 7)) { this.hinweis('[klick] Mikrofon: die nächste Nummer rufen  [Leertaste]', this.mikro.objekt, 0.42); } }
    else if (g && !this.kassiert && !this.stuecke.some((s) => s.ort === 'fach') && this.moeglich(g) && !g.kunde.ueblich) { if (warte('ware', 9)) { this.hinweis(`[ziehen] ${NAME[this.wunsch(g)]} aufs Tablett  [${(ORDNUNG.indexOf(this.wunsch(g)) + 1) % 10}]`); if (this.hinweisAn.includes('Tablett')) this.regale.auslagen.get(this.wunsch(g))!.heben.stoss(Math.sin(this.zeit * 5) > 0.93 ? 1.6 : 0); } }
    else if (g && !this.kassiert && !this.moeglich(g) && this.stuecke.some((s) => s.ort === 'fach')) { if (warte('kasse', 7)) this.hinweis('[ziehen] Hebel der Kasse  [Enter]', this.kasse.objekt, 0.4); }
    if (this.musse < 0.05 && this.hinweisAn) { this.gezeigt.add(this.hinweisAn.includes('Mikro') ? 'mikro' : this.hinweisAn.includes('Tablett') ? 'ware' : 'kasse'); this.hinweis(null); }
  }

  // ───────── Eingabe ─────────
  private anmelden() {
    const e = this.welt.eingabe;
    for (const a of this.regale.auslagen.values()) {
      let s: Stueck | null = null; let x0 = 0, y0 = 0;
      e.greifbar({ objekt: a.hitze, cursor: 'greifen', name: NAME[a.ware], aktiv: () => this.bereit && this.offen, drueber: (an) => { a.heben.ziel = an ? 1 : 0; },
        start: () => { s = this.holen(a.ware); x0 = e.px.x; y0 = e.px.y; if (!s) return false; this.zurHand(s); this.tablett.atme(this.tablett.index(a.ware)); },
        zug: () => { if (s) this.zurHand(s); },
        ende: () => { a.heben.ziel = 0; if (!s) return; const kurz = Math.hypot(e.px.x - x0, e.px.y - y0) < 8; const t = s; s = null; if (kurz) this.legen(t); else this.loslassen(t); } });
    }
    e.greifbar({ objekt: this.mikro.fang, name: 'Mikrofon', cursor: 'klick', aktiv: () => this.bereit, drueber: (an) => { if (an) this.mikro.wink.stoss(2.4); }, start: () => { this.haelt = 0.001; this.rufen(); }, ende: () => { this.haelt = 0; this.mikro.druck.ziel = 0; } });
    let zug0 = 0, los = false;
    e.greifbar({ objekt: this.kasse.fang, name: 'Kasse', cursor: 'greifen', aktiv: () => this.bereit && this.offen, drueber: (an) => { if (an) this.kasse.stoss.stoss(1.2); }, start: () => { zug0 = e.px.y; los = false; this.kasse.hebel.ziel = 0.12; },
      zug: () => { if (los) return; const v = klemm((e.px.y - zug0) / (innerHeight * 0.085)); this.kasse.hebel.ziel = 0.12 + v; if (v >= 0.8) { los = true; void this.kassieren(); } }, ende: () => { this.kasse.hebel.ziel = 0; if (!los && Math.abs(e.px.y - zug0) < 8) { this.kasse.hebel.wert = 1; void this.kassieren(); } } });
    e.greifbar({ objekt: this.rail.fang, name: 'Handlauf', cursor: 'greifen', aktiv: () => this.bereit && this.o.seegang > 0.6, drueber: (an) => { this.rail.heiss.ziel = an ? 0.5 : 0; }, start: () => { this.halten(true); }, zug: () => {}, ende: () => this.halten(false) });
    if (this.teller) { let m: Object3D | null = null; e.greifbar({ objekt: this.teller.fang, name: 'Münzteller', cursor: 'greifen', aktiv: () => this.bereit && this.offen && !!this.teller!.muenzen.length && this.muenzFach < 0, start: () => { m = this.muenzeNehmen(); if (!m) return false; this.tablett.atme(this.tablett.index('butter')); }, zug: () => { if (!m) return; this.kamera.getWorldDirection(TMP); this.ebene.setFromNormalAndCoplanarPoint(TMP.negate(), HAND_ORT); const p = e.aufEbene(this.ebene, TMP2); if (p) { m.position.lerp(p, 0.45); m.rotation.x = Math.sin(this.zeit * 6) * 0.3; } }, ende: () => { this.tablett.atme(-1); if (!m) return; const q = m; m = null; const kurz = q.position.distanceTo(this.teller!.objekt.position) < 0.12; if (kurz || this.ueberTablett()) void this.muenzeLegen(q); else this.muenzeZurueck(q); } }); }
    e.taste((code, ev) => {
      if (!this.bereit) return;
      if (code === 'Space') { ev.preventDefault(); this.haelt = 0.001; this.rufen(); }
      else if (code === 'Enter' || code === 'NumpadEnter') { ev.preventDefault(); void this.kassieren(); }
      else if (code === 'KeyM') { const m = this.muenzeNehmen(); if (m) void this.muenzeLegen(m); }
      else if (code === 'KeyA') this.ertappbar?.();
      else if (code === 'KeyH') this.halten(true);
      else if (code === 'Backspace') { const s = this.stuecke.filter((x) => x.ort === 'fach').pop(); const g = this.vorn; if (s && g && !this.kassiert) { const wi = g.kunde.zettel.findIndex((p, j) => p.ware === s.ware && g.hat[j] > 0); if (wi >= 0) { this.losnehmen(s, g, wi); this.zurueck(s); } } }
      else { const d = /^(?:Digit|Numpad)(\d)$/.exec(code); if (d) { const r = this.stuecke.find((x) => x.ort === 'rutscht'); const w = ORDNUNG[(Number(d[1]) + 9) % 10]; if (r && r.ware === w) this.fangen(r); else { const s = this.holen(w); if (s) this.legen(s); } } }
    });
    addEventListener('keyup', this.hoch);
  }
  private hoch = (e: KeyboardEvent) => { if (e.code === 'Space') { this.haelt = 0; this.mikro.druck.ziel = 0; } if (e.code === 'KeyH') this.halten(false); };
  private halten(an: boolean) { if (an === this.gehalten) return; this.gehalten = an; this.rail.heiss.ziel = an ? 1 : 0; if (an) { this.welt.ton.spiel('greifen', { tonhoehe: 0.6 }); this.hinweis(null); } }
  abbauen() { removeEventListener('keyup', this.hoch); super.abbauen(); }

  // ───────── Seegang ─────────
  private see(dt: number) {
    const s = this.o?.seegang ?? 0.15, ruhig = this.welt.wenigerBewegung ? 0.35 : 1, t = this.zeit;
    if (s > 0.6 && this.offen && !this.fertig && this.stille === 0) {
      this.wellenUhr -= dt; if (this.wellenUhr <= 0) { this.wellenUhr = 9.5 + (this.zahl % 3) * 1.7; this.welle = 0.001; this.wellenRichtung *= -1; this.welt.ton.spiel('horn', { laut: 0.18, tonhoehe: 0.5 }); this.regale.ruettel(0.8); if (!this.gezeigt.has('halten')) { this.gezeigt.add('halten'); this.hinweis('[ziehen] Welle! Am Handlauf festhalten  [H]', this.rail.objekt, 0, 4.5); } }
    }
    let boe = 0; if (this.welle > 0) { this.welle += dt; const w = this.welle / 3.6; if (w >= 1) this.welle = 0; else boe = Math.sin(w * Math.PI) ** 2 * this.wellenRichtung; }
    const ziel = Math.sin(t * 0.62) * (0.012 + s * 0.05) + Math.sin(t * 1.07 + 1) * s * 0.022 + boe * 0.17 * s; this.roll = ziel * ruhig;
    // Ware kommt ins Rutschen
    if (Math.abs(boe) > 0.72 && !this.gehalten) { this.rutschUhr += dt; if (this.rutschUhr > 0.22) { this.rutschUhr = -9; const l = this.stuecke.filter((x) => x.ort === 'fach').pop(); if (l && !this.kassiert) this.insRutschen(l); } } else if (boe === 0) this.rutschUhr = 0;
    for (const x of this.stuecke) if (x.ort === 'rutscht') this.rutschen(x, dt);
  }
  private insRutschen(s: Stueck) {
    const g = this.vorn; const wi = g ? g.kunde.zettel.findIndex((p, j) => p.ware === s.ware && g.hat[j] > 0) : -1; if (g && wi >= 0) { g.hat[wi]--; this.zettel.erledigt(wi, g.hat[wi] / g.kunde.zettel[wi].stueck); }
    s.ab?.(); s.ort = 'rutscht'; s.fach = -1; s.vx = -this.wellenRichtung * 0.12; s.fall = 0; this.federnAuf(s); s.o.position.y = TRESEN + 0.05; this.welt.ton.spiel('passtNicht', { tonhoehe: 1.3 }); this.hinweis('[klick] Auffangen!', s.o, 0.05, 6);
    s.ab = this.welt.eingabe.greifbar({ objekt: s.o, cursor: 'greifen', aktiv: () => s.ort === 'rutscht', start: () => { this.fangen(s, true); }, zug: () => this.zurHand(s), ende: () => this.loslassen(s) });
  }
  private fangen(s: Stueck, hand = false) { s.ab?.(); s.ab = null; this.federnAuf(s); this.hinweis(null); this.welt.ton.spiel('greifen', { tonhoehe: 1.3 }); this.vorn?.figur?.geste('nicken'); s.ort = 'hand'; if (!hand) this.legen(s); }
  private rutschen(s: Stueck, dt: number) {
    const o = s.o.position; if (s.fall === 0) {
      s.vx += -this.roll * 3.1 * dt; if (this.gehalten) s.vx *= Math.exp(-dt * 5); o.x += s.vx * dt * 1.6; o.z += (0.36 - o.z) * dt * 1.6; o.y = TRESEN + (o.z > 0.3 || Math.abs(o.x - this.tablett.objekt.position.x) > this.tablett.breite / 2 ? 0.0 : 0.05); s.o.rotation.y += s.vx * dt * 5; s.o.rotation.z = s.vx * 0.12;
      if (Math.abs(o.x) > 1.02) { s.fall = 0.001; }
    } else { s.fall += dt; o.y -= s.fall * 6 * dt; o.x += s.vx * dt; o.z += dt * 0.6; s.o.rotation.z -= s.vx * dt * 7; if (o.y < 0.25) { this.welt.ton.spiel('ablegen', { tonhoehe: 0.55, laut: 1 }); this.stossY.stoss(-0.7); this.vorn?.figur?.geste('schultern'); this.hinweis(null); this.regale.zurueck(s.ware); this.weg(s); } }
  }

  /** Bildschirmorte und Lage für das Prüfskript */
  pruef() {
    const px = (v: Vector3) => { v.project(this.kamera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }; const g = this.vorn;
    return { offen: this.offen, fertig: this.fertig, fort: this.fort, stille: this.stille, ruft: this.ruft, kassiert: this.kassiert, schlange: this.gaeste.filter((x) => !x.geht).length, uebrig: this.o.kunden.length - this.naechster, vorn: g && { nr: g.kunde.nummer, fehlt: g.kunde.zettel.flatMap((p, j) => Array(p.stueck - g.hat[j]).fill(p.ware)), moeglich: this.moeglich(g), beule: g.schmuggel, kopf: px(g.figur!.objekt.localToWorld(new Vector3(0, 1.2, 0.1))) }, muenzen: this.teller?.muenzen.length ?? 0,
      ware: Object.fromEntries([...this.regale.auslagen].map(([w, a]) => [w, px(a.stuecke.length ? a.gruppe.localToWorld(a.ruhe[a.ruhe.length - 1].clone().add(new Vector3(0, 0.05, 0.05))) : a.hitze.getWorldPosition(new Vector3()))])), tablett: px(this.tablett.objekt.position.clone().add(new Vector3(0, 0.05, 0))), kasse: px(this.kasse.objekt.position.clone().add(new Vector3(0, 0.2, 0.1))), mikro: px(this.mikro.objekt.position.clone().add(new Vector3(0, 0.2, 0))), teller: this.teller && px(this.teller.objekt.position.clone().add(new Vector3(0, 0.03, 0))), rutscht: this.stuecke.filter((x) => x.ort === 'rutscht').map((x) => px(x.o.position.clone().add(new Vector3(0, 0.05, 0)))), aufrufe: this.welt.druck.renderer.info.render };
  }

  // ───────── Bild für Bild ─────────
  tick(dt: number, zeit: number) {
    this.zeit = zeit; if (!this.raum) return;
    this.see(dt); const kl = klemm((Math.abs(this.roll) - 0.06) * 9) * (this.o?.seegang ?? 0);
    this.raum.tick(dt, zeit, this.roll);
    // Kamera: hält sich halb gegen das Rollen
    const sx = this.stossX.tick(dt), sy = this.stossY.tick(dt); this.neig.ziel = klemm(this.welt.eingabe.ndc.x > 1 ? 0 : this.welt.eingabe.ndc.x, -1, 1); const nx = this.neig.tick(dt), kraft = this.welt.wenigerBewegung ? 0.3 : 1;
    const k = this.kamera; k.position.set(nx * 0.045 + sx * 0.03 * kraft - this.roll * 0.25, 1.66 + sy * 0.028 * kraft + Math.sin(zeit * 0.5) * 0.004, 1.9); TMP.copy(this.kameraZiel); TMP.x += nx * 0.03; k.lookAt(TMP); k.rotateZ(this.roll * 0.55); k.updateMatrixWorld();
    if (!this.o) return;
    this.regale.tick(dt, zeit, kl); this.tablettTick(dt, zeit); this.kasse.tick(dt); this.mikro.tick(dt, zeit, this.ruft > 0); this.zettel.tick(dt); this.rail.tick(dt);
    if (this.zettel.objekt.visible && !this.kassiert) this.zettel.objekt.rotation.z = Math.sin(zeit * 1.1) * 0.006;
    this.ruft = Math.max(0, this.ruft - dt); if (this.haelt > 0) { this.haelt += dt; if (this.haelt > 1 && this.ruft <= 0 && this.offen && !this.fertig && this.stille === 0) { this.haelt = 0.2; this.rufen(); } }
    if (this.stille > 0) this.stille += dt;
    this.uhr(dt); this.schreiber.tick(dt, this.fort, this.roll, zeit, this.restText());
    for (const s of this.stuecke) this.stueckTick(s, dt);
    for (const g of [...this.gaeste]) this.gastTick(g, dt, zeit); this.bank.forEach((f) => f.tick(dt, zeit));
    this.ratgeber(dt);
  }
  private tablettTick(dt: number, zeit: number) { const s = this.tablett.objekt.userData.s ??= this.tablett.objekt.scale.x; this.tablett.tick(dt, zeit); this.tablett.objekt.scale.multiplyScalar(s); }
  private restText() { if (this.fort < 0) return 'NOCH ZOLLGEBIET'; if (this.fertig) return 'ZOLLGEBIET'; if (this.o.ohneZeitdruck) return 'ZOLLFREI'; const r = Math.ceil((1 - this.fort) * this.o.sekunden); return `NOCH ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; }
  private uhr(dt: number) {
    if (!this.offen || this.fertig) return; const o = this.o, n = o.kunden.length;
    const fertigAlle = this.naechster >= n && !this.gaeste.some((g) => !g.geht);
    if (!this.ereignis && this.stille === 0) {
      if (fertigAlle) this.fort += dt * Math.max(1 / o.sekunden, (1 - this.fort) / 1.6 + 0.02);
      else if (o.ohneZeitdruck) { const z = (this.erg.bedient + 0.4) / (n + 1); if (this.fort < z) this.fort += Math.min(z - this.fort, dt * 0.05); }
      else this.fort += dt / o.sekunden;
    }
    const e = o.ereignisse?.find((x, i) => !this.ereignisWeg.has(i) && x.bei <= this.fort); if (e && !this.ereignis) { this.ereignisWeg.add(o.ereignisse!.indexOf(e)); this.ereignis = true; void Promise.resolve(e.tu(this)).then(() => { this.ereignis = false; }); }
    // Vorwarnung: der Rollladen ruckt
    if (!fertigAlle && !o.ohneZeitdruck && !this.kassiert) { const r = (1 - this.fort) * o.sekunden; this.raum.laden.ziel = r < 9 ? 1 - (1 - r / 9) * 0.16 : 1; if (r < 9 && Math.ceil(r / 3) !== this.ruck) { this.ruck = Math.ceil(r / 3); this.raum.ladenStoss(1.6); this.welt.ton.spiel('klick', { tonhoehe: 0.6 }); } }
    if (this.fort >= 1 && !this.kassiert && !this.ereignis) { this.fort = 1; void this.ende(); }
  }
  private ruck = 0; private ereignisWeg = new Set<number>();
  private stueckTick(s: Stueck, dt: number) {
    const st = s.stauch.tick(dt), g = s.o.userData.g as number;
    if (s.ort === 'hand') {
      const x = s.x.tick(dt), y = s.y.tick(dt), z = s.z.tick(dt); s.kipp.ziel = klemm(-s.x.tempo * 0.16, -0.65, 0.65); s.nick.ziel = klemm(s.y.tempo * 0.12 - s.z.tempo * 0.1, -0.5, 0.5);
      s.o.position.set(x, y, z); s.o.rotation.set(0.12 + s.nick.tick(dt), 0, s.kipp.tick(dt)); s.o.scale.setScalar(g * 1.06);
    } else if (s.ort === 'fach') { s.o.position.copy(this.tablett.platz(s.fach, s.n)); const z = this.tablett.zellen[s.fach]; s.o.quaternion.copy(this.tablett.objekt.quaternion).multiply(QY.setFromAxisAngle(OBEN, z.dreh)); const gg = g * z.mass; s.o.scale.set(gg * (1 - st * 0.35), gg * (1 + st * 0.6), gg * (1 - st * 0.35)); }
  }
  private gastTick(g: Gast, dt: number, zeit: number) {
    const f = g.figur; if (!f) return; if (g.redet > 0) { g.redet -= dt; if (g.redet <= 0) f.sprich(false); }
    const p = f.objekt.position;
    if (g.weg.length && f.objekt.visible && g.schritt !== g.weg[0]) {
      const z = (g.schritt = g.weg[0]), letzte = g.weg.length === 1; const dreh = letzte && !g.geht ? (g.platz === 0 ? 0 : -0.4) : undefined;
      void f.gehe(z, g.tempo * (z.distanceTo(TREPPE.unten) < 0.01 ? 0.9 : 1), dreh).then(() => { if (g.schritt !== z) return; g.schritt = null; g.weg.shift(); if (!g.weg.length) { const a = g.angekommen; g.angekommen = null; a?.(); } });
    }
    p.y = p.z < -2.75 ? klemm((p.x - TREPPE.unten.x) / (TREPPE.oben.x - TREPPE.unten.x)) * TREPPE.oben.y : klemm((p.z + 2.75) / 1.1) * 0.11; // hinterm Tresen etwas erhöht, die Füße sieht man nicht
    const st = g.stupser.tick(dt); f.objekt.rotation.z = st * 0.05 - this.roll * 0.45;
    // Blick
    g.blickZeit -= dt; if (g.blickZeit <= 0 && !g.geht) {
      if (this.stille > 0.9) f.blick(this.stille < 4 ? TREPPE.unten.clone().setY(1.2) : new Vector3(PLATZ[0].x, 1.3, PLATZ[0].z)); // alle schauen zur Treppe, dann auf den leeren Platz
      else { const h = this.stuecke.find((s) => s.ort === 'hand'); f.blick(h ? h.o.position : g.platz === 0 ? this.kamera.position : Math.sin(zeit * 0.4 + g.kunde.nummer) > 0.3 ? new Vector3(1.2, 1.4, -0.2) : new Vector3(0, 1.45, -0.6)); }
      g.blickZeit = 0.12;
    } else if (g.geht && g.blickZeit <= 0) f.blick(null);
    if (g.platz > 0 && !g.geht && !g.weg.length && !g.schritt && this.stille === 0) { g.wartet += dt; if (g.wartet > 9 && !g.gewartet) { g.gewartet = true; if (g.kunde.sprueche?.wartet) this.sage(g, g.kunde.sprueche.wartet); else f.geste('schultern'); } }
    f.tick(dt, zeit);
  }
}
const OBEN = new Vector3(0, 1, 0), QY = new Quaternion(), TMP = v3(), TMP2 = v3(), HAND_ORT = new Vector3(0.17, 1.11, 0.28);

// ───────── Werkbank ─────────
const g = (nummer: number, figur: string, zettel: [WarenId, number][], sprueche: Kunde['sprueche'] = {}, mehr: Partial<Kunde> = {}): Kunde => ({ nummer, figur, zettel: zettel.map(([ware, stueck]) => ({ ware, stueck })), sprueche, ...mehr });
const R = (stufe: Ration['stufe'], f: [WarenId, number, string][]): Ration => ({ stufe, faecher: f.map(([ware, stueck, menge]) => ({ ware, stueck, menge })), satz: '', quellen: [] });
export async function probe(s: Szene, p: URLSearchParams) {
  const j = s.jahr; const gross = R('gross', [['butter', 1, '1 kg'], ['kaese', 1, '1 kg'], ['fleisch', 1, '1 kg'], ['kaffee', 1, '250 g'], ['zigaretten', 1, '200 Stück'], ['schnaps', 1, '1 Liter'], ['wein', 1, '2 Liter'], ['parfuem', 1, '50 g'], ['schokolade', 1, 'bis 100 DM']]);
  const klein = R('klein', [['butter', 1, 'kleine Menge'], ['kaffee', 1, 'kleine Menge'], ['zigaretten', 1, '40 Stück'], ['schnaps', 1, 'Fläschchen'], ['schokolade', 1, 'Tafel']]);
  const o: VerkaufOptionen = { ration: p.get('ration') === 'klein' ? klein : p.get('ration') === 'voll' ? gross : rechtsRation({ jahr: j, stundenAusserhalbZollgebiet: 8, stundenAusserhalbHoheit: 2.5, auslandshafen: j <= 1985 ? 'touch' : 'keiner', dauer: 9 }), sekunden: Number(p.get('sek') ?? 90), seegang: Number(p.get('see') ?? (j === 1985 ? 0.95 : 0.25)), ohneZeitdruck: p.has('ruhe'), kunden: [
    g(8, 'gast_01', [['schokolade', 1], ['butter', 1]], { kommt: 'Oh, eine Neue.', geht: 'Du machst das schon, Deern.' }),
    g(10, `kaethe_${[1976, 1978].includes(j) ? 1976 : j}`, [['butter', j === 1978 ? 2 : 1], ['kaffee', 1], ['zigaretten', 1]], { kommt: 'Zehn, das bin ich.', geht: 'Bis morgen, Kind.', fehlt: 'Dann teilen wir.' }, { ueblich: j === 1996 }),
    g(11, j >= 1985 ? '' : 'erwin', j >= 1985 ? [] : [['schnaps', 1]], { kommt: 'Und elf bin ich.', geht: 'Sie haben nichts gesehen.' }),
    g(12, 'gast_12', [['butter', 1], ['fleisch', 1]], { kommt: 'Geht das auch schneller?', geht: 'Endlich.' }, { schmuggelt: j === 1981 ? 'zigaretten' : undefined }),
  ] };
  if (j === 1978) o.muenzen = 3; if (j === 1999) { o.regalLeere = 0.6; o.letzteFahrt = true; }
  if (p.has('bank')) o.bank = ['erwin', 'gast_03'];
  return (s as Verkauf).spielen(o);
}
