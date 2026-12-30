import { AmbientLight, BoxGeometry, CatmullRomCurve3, Color, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Plane, PlaneGeometry, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, type Object3D } from 'three';
import type { Fahrt, Jahr, KursErgebnis, Ration } from '../daten/typen';
import { ORTE } from '../daten/kueste';
import { Feder, K, klemm, misch } from '../kern/bewegung';
import { tinte } from '../kern/farben';
import { tintenMaterial } from '../kern/material';
import { Kielwasser } from '../kern/meer';
import { Szene } from '../kern/szene';
import { grenzen, ration } from '../recht/recht';
import { Band } from './kurs/band';
import { alsTextur, leinwand, PAPIER, PETROL, ROT, SCHRIFT, schriftenLaden } from './kurs/drucksachen';
import { glaette, teile, type P } from './kurs/feld';
import { goldbutt } from './kurs/formen';
import { Plakat } from './kurs/plakat';
import { hatModell, modell } from '../modelle/modelle';
import { Karte, SEE_Y } from './kurs/karte';
import { STD_JE_EINHEIT, STD_JE_EINHEIT_SCHLEICH, Stift } from './kurs/pfad';
import { Stundenschein } from './kurs/stundenschein';
import { Tablett } from './kurs/tablett';
import { Schattenuhr } from './kurs/uhr';

/** `jahr` ist nur zur Bequemlichkeit der Regie da; maßgeblich ist das Jahr aus dem Konstruktor. */
export interface KursAuftrag { jahr?: Jahr; auftrag?: 'kurz' | 'lang' | 'acht' | 'frei'; budget: number; linieSpringt?: boolean; hilfe?: string[] }

/** Lage der Linien in Karteneinheiten vor dem Ufer (1 = 12,5 km). Schematisch: Die Breite der Seezollgrenze ist nicht belegt. */
export const LINIE = { zoll: 0.34, hoheit: 0.60 };
const NL = 220, SCHIFF = 0.098, YL = 0.0145;
const NEIGUNG = 1.17;
/** Liegeplatz vor der Mole von Rødby: weit genug draußen, dass man die Leinen sieht */
const LIEGEPLATZ: P = [ORTE.roedby[0], ORTE.roedby[1] + 0.066];
const START: P = [-0.405, 0.900];
const FAHRWASSER: P[] = [[-0.560, 1.008], [-0.518, 0.985], [-0.470, 0.952], [-0.435, 0.925]];
const nurUv = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';

/** KURS. Man zeichnet, und das Gesetz schnitzt das Tablett. */
export default class Kurs extends Szene {
  kamera = new PerspectiveCamera(24, 16 / 9, 0.02, 40);
  karte!: Karte; stift!: Stift; tablett!: Tablett; uhr: Schattenuhr | null = null; schein: Stundenschein | null = null;
  private tropfen!: InstancedMesh; private tropf: { a: Vector3; b: Vector3; t: number; gr: number }[] = []; private tablettPause = 0; private offen = new Set<string>(); private sonne!: DirectionalLight;
  private schiff!: Group; private kiel!: Kielwasser; private linie!: Band; private kanal!: Band; private rot!: Band; private alt!: Band; private kerben!: InstancedMesh; private zahlen: Mesh[] = []; private leute!: InstancedMesh; private ringe!: Mesh<PlaneGeometry, ShaderMaterial>;
  private klein!: Object3D; private gross: Object3D | null = null; private kielGross!: Kielwasser; private plakat!: Plakat;
  private schiffHub = new Feder(0, 0, 160, 14); private schiffGr = new Feder(1, 1, 220, 16); private schiffDreh = 0.9; private stelleSchiff: P = [...START];
  private blick = new Vector3(0.5, 0, 0); private blickZiel = new Vector3(0.5, 0, 0); private abstand = 5; private nah = new Feder(0, 0, 22, 9.4); private ruck = new Feder(0, 0, 500, 12); private sturz = 0; private sturzP = new Vector3();
  private modus: 'ruhe' | 'zeichnen' | 'fahrt' = 'ruhe'; private zieht = false; private wartet = false; private heim = false; private draussen = false; private flut = 0; private flutZiel = 0;
  private tasten = new Set<string>(); private tastRichtung: P = [0, 0]; private ab: (() => void)[] = [];
  private grenzPunkte: P[] = []; private o: KursAuftrag = { budget: 4 }; private rationJetzt: Ration | null = null; private fertig: ((e: KursErgebnis) => void) | null = null;
  private gegriffen = 0; private bewegt = false; private volleStunden = 0; private strichWeg = 0; private meldung = '';
  private ebene = new Plane(new Vector3(0, 1, 0), -0.012); private hand = new Vector3();
  /** Weg des Stifts, dem das Schiff nachfährt: Wer schnell zieht, schneidet keine Ecken übers Land */ private spur: P[] = []; private klemmt = 0; private warGesperrt = false; private ruhtBei: { x: number; y: number } | null = null;

  async bauen() {
    await schriftenLaden();
    const s = this.szene, seegang = this.jahr === 1985 ? 0.55 : this.jahr === 1978 ? 0.35 : 0.18;
    // Tisch: dunkle Platte mit geschnittener Maserung
    const tg = leinwand(2048, 1400, PETROL); tg.strokeStyle = PAPIER; let w = 1; const z = () => (w = (w * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 120; i++) { const y = z() * 1400, a = z() * 2048, e = a + 80 + z() * 620; tg.lineWidth = 0.8 + z() * 1.7; tg.beginPath(); for (let x = a; x < e; x += 16) tg.lineTo(x, y + Math.sin(x * 0.004 + y * 0.01) * 16); tg.stroke(); }
    for (let i = 1; i < 4; i++) { tg.lineWidth = 3; tg.beginPath(); tg.moveTo(0, i * 350); tg.lineTo(2048, i * 350); tg.stroke(); }
    const tisch = new Mesh(new PlaneGeometry(9, 6.2).rotateX(-Math.PI / 2), tintenMaterial({ karte: alsTextur(tg), linie: 0.05, schatten: 0 })); tisch.position.set(0.4, -0.03, -0.2); s.add(tisch);
    this.karte = new Karte(this.jahr, seegang); s.add(this.karte.gruppe);
    const li = new DirectionalLight(new Color(1, 0, 0), 2.6); li.position.set(-1.6, 3.2, -1.5); li.target.position.set(0.5, 0, 0); li.castShadow = true; li.shadow.mapSize.set(2048, 2048);
    Object.assign(li.shadow.camera, { left: -2.3, right: 2.3, top: 1.8, bottom: -1.8, near: 0.5, far: 7 }); li.shadow.bias = -0.0006; li.shadow.normalBias = 0.004; this.sonne = li; s.add(new AmbientLight(new Color(1, 0, 0), 1.5), li, li.target);

    // Kurslinie: weiße Deckfarbe mit Petrolrand, lesbar auf Petrol wie auf Butter; das frische Ende ist breiter und noch nass
    this.linie = new Band(1600, 0.034, YL + 0.002, `bool druck(float q,float s,out vec3 c){ float frisch=smoothstep(.16,0.,uLaenge-s); float w=.0068+.0016*vn(vec2(s*60.,1.))+.0010*vn(vec2(s*310.,q*300.))+.0032*frisch; q+=.0012*(vn(vec2(s*38.,7.))-.5); float a=abs(q);
      if(a>w+.0052) return false; c=a<w?vec3(0.):vec3(1.,0.,0.); if(frisch>0.&&abs(q-w*.35)<w*.16&&vn(vec2(s*90.-uZeit*2.,3.))>.62) c=vec3(1.,0.,0.); return true; }`);
    this.kanal = new Band(40, 0.03, YL, `bool druck(float q,float s,out vec3 c){ c=vec3(0.); return abs(q)<.0032&&fract(s*38.)<.55; }`); this.kanal.setze(teile(glaette(teile([...FAHRWASSER, START], 36), 4), 36));
    this.rot = new Band(NL, 0.034, YL - 0.0015, `bool druck(float q,float s,out vec3 c){ float a=abs(q)+.0014*(vn(vec2(s*70.,q*200.))-.5); if(a>.0145) return false; c=a<.0098&&fract(s*11.)<.8?vec3(0.,0.,1.):vec3(0.); if(vn(vec2(s*240.,q*420.))>.93) c=vec3(0.); return true; }`, {}, 0.55);
    this.alt = new Band(NL, 0.02, YL - 0.0025, `bool druck(float q,float s,out vec3 c){ c=vec3(0.); return abs(q)<.0036&&fract(s*26.)<.45; }`); this.alt.objekt.visible = false;
    s.add(this.linie.objekt, this.kanal.objekt, this.rot.objekt, this.alt.objekt);

    // Stundenkerben und Stundenmarken
    this.kerben = new InstancedMesh(new BoxGeometry(0.006, 0.004, 0.05), tintenMaterial({ farbe: tinte(1), linie: 0.5, leuchtet: true }), 40); this.kerben.count = 0; this.kerben.frustumCulled = false; s.add(this.kerben);
    for (let i = 1; i <= 12; i++) {
      const g = leinwand(96, 96, PETROL); g.fillStyle = PAPIER; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fill(); g.fillStyle = PETROL; g.font = `700 ${i > 9 ? 46 : 58}px "${SCHRIFT.text}"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i), 48, 52);
      const m = new Mesh(new PlaneGeometry(0.062, 0.062).rotateX(-Math.PI / 2), new ShaderMaterial({ uniforms: { t: { value: alsTextur(g) } }, vertexShader: nurUv, fragmentShader: 'varying vec2 vU; uniform sampler2D t; void main(){ if(length(vU-.5)>.49) discard; gl_FragColor=vec4(texture2D(t,vU).r,0.,0.,.72); }' })); m.visible = false; m.userData.f = new Feder(0, 0, 320, 17); s.add(m); this.zahlen.push(m);
    }
    // Schiff
    this.schiff = new Group(); const mo: Object3D = goldbutt(); mo.traverse((x) => { x.castShadow = true; }); this.schiff.add(mo); this.klein = mo; s.add(this.schiff); this.kiel = new Kielwasser(0.42, 0.085, YL + 0.001, 40); s.add(this.kiel.objekt);
    // Für die Fahrt auf Wellenhöhe: das große Schiff (36 m, Wasserlinie 1.75), eigenes Kielwasser, Himmel, Möwen
    if (hatModell('goldbutt')) { const g = (this.gross = modell('goldbutt')), k = 2 / 36; g.scale.setScalar(k); g.position.y = -1.75 * k - 0.006 / SCHIFF; g.visible = false; this.schiff.add(g); }
    this.kielGross = new Kielwasser(0.62, 0.10, YL + 0.0008, 110); this.kielGross.objekt.visible = false; s.add(this.kielGross.objekt);
    this.plakat = new Plakat(this.karte, seegang, this.jahr >= 1999 ? 1 : 4); s.add(this.plakat.gruppe);
    this.ringe = new Mesh(new PlaneGeometry(0.5, 0.5).rotateX(-Math.PI / 2), new ShaderMaterial({ uniforms: { uT: { value: 0 }, uAn: { value: 0 } }, vertexShader: nurUv, fragmentShader: 'varying vec2 vU; uniform float uT,uAn; void main(){ float r=length(vU*2.-1.), a=0.; for(int i=0;i<2;i++){ float f=fract(uT*.45+float(i)*.5); a=max(a,step(abs(r-.28-f*.6),.035*(1.-f)*uAn)); } if(a<.5) discard; gl_FragColor=vec4(0.,0.,0.,.5); }' })); this.ringe.position.y = YL + 0.004; s.add(this.ringe);
    this.leute = new InstancedMesh(new BoxGeometry(0.0065, 0.017, 0.0065).translate(0, 0.0085, 0), tintenMaterial({ farbe: tinte(1), linie: 0.9 }), 14); this.leute.count = 0; this.leute.frustumCulled = false; s.add(this.leute);

    this.tablett = new Tablett([]); this.tablett.gruppe.scale.setScalar(1.22); this.tablett.gruppe.position.set(2.08, -0.02, -0.40); this.tablett.gruppe.rotation.y = -0.045; s.add(this.tablett.gruppe);
    // Butter läuft vom Übertritt ins Tablett: ein Tropfen je Fach, das aufgeht
    this.tropfen = new InstancedMesh(new SphereGeometry(1, 12, 8).scale(1, 0.6, 1), tintenMaterial({ farbe: tinte(0, 1), linie: 0.75, leuchtet: true }), 10); this.tropfen.count = 0; this.tropfen.frustumCulled = false; s.add(this.tropfen);
    const folge = ['zigaretten', 'schokolade', 'parfuem', 'tee', 'butter', 'kaese', 'fleisch', 'kaffee', 'schnaps', 'wein'];
    this.tablett.beiKlapp = (auf, ware) => { const n = folge.indexOf(ware); void this.bew.warte(n * 0.012).then(() => this.welt.ton.spiel('einrasten', { tonhoehe: auf ? 0.9 + n * 0.06 : 0.62 + n * 0.03, laut: auf ? 0.55 : 0.35, seite: 0.5 })); };

    this.stift = new Stift(this.karte.feld, START, LIEGEPLATZ, { zoll: LINIE.zoll, hoheit: LINIE.hoheit, ddrSperre: this.jahr <= 1985 ? 0.115 : 0 }, STD_JE_EINHEIT, 4);
    const aussen = grenzen(this.jahr).rot === 'hoheitsgrenze'; this.linieLegen(aussen ? LINIE.hoheit : LINIE.zoll); if (aussen) this.alteLinie();
    this.eingabeVerbinden();
  }

  // ------------------------------------------------------------------ Linien des Rechts
  private linieLegen(wert: number) { this.grenzPunkte = this.karte.feld.grenze(wert, NL); this.rot.setze(this.grenzPunkte); this.karte.meer.u.uGrenze.value = wert; }
  private alteLinie() { this.alt.setze(this.karte.feld.grenze(LINIE.zoll, NL)); this.alt.objekt.visible = true; }
  private get wert(): number { return this.karte.meer.u.uGrenze.value; }
  /** 1985: Die maßgebliche Linie reißt sich vom Ufer los, wandert hinaus und wird neu aufgestempelt. */
  async linieVersetzen(von = LINIE.zoll, nach = LINIE.hoheit, datum = '1. Okt. 1985') {
    const ton = this.welt.ton, a = this.karte.feld.grenze(von, NL), b = this.karte.feld.grenze(nach, NL), vorher = this.modus, ruhig = this.welt.wenigerBewegung; this.modus = 'fahrt'; this.alt.objekt.visible = false;
    this.linieLegen(von); this.blickZiel.set(0.15, 0, 0.15); this.nah.ziel = 0.42; await this.bew.warte(1.0);
    await this.bew.tween(0.9, (v) => { if (!ruhig) this.rot.setze(a, (i) => Math.max(0, Math.sin(i * 0.9 + v * 60)) * 0.006 * v); }, K.linear);
    ton.spiel('reissen'); this.alteLinie();
    await this.bew.tween(1.15, (v) => this.rot.setze(a, (_i, t) => { const k = klemm((v * 1.5 - (1 - t)) / 0.5); return K.sanft(k) * 0.13 + Math.sin(k * 3.14) * 0.05; }), K.linear);
    ton.spiel('linie', { tonhoehe: 0.8 });
    await this.bew.tween(1.9, (v) => {
      this.rot.setze(a.map((p, i): P => { const t = i / (NL - 1), k = K.sanft(klemm(v * 1.35 - 0.7 * Math.abs(t - 0.45))); return [misch(p[0], b[i][0], k), misch(p[1], b[i][1], k)]; }), (_i, t) => 0.13 + (ruhig ? 0 : Math.sin(t * 17 + v * 9) * 0.014 * Math.sin(v * 3.14))); this.karte.meer.u.uGrenze.value = misch(von, nach, v);
    }, K.linear);
    await this.bew.tween(0.17, (v) => this.rot.setze(b, () => 0.13 * (1 - v)), K.rein); this.linieLegen(nach); this.schlag(1);
    const g = leinwand(900, 330); g.strokeStyle = g.fillStyle = ROT; g.lineWidth = 16; g.strokeRect(14, 14, 872, 302); g.lineWidth = 5; g.strokeRect(34, 34, 832, 262); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 74px "${SCHRIFT.amt}"`; g.fillText('In Kraft ab', 450, 112); g.font = `700 92px "${SCHRIFT.amt}"`; g.fillText(datum, 450, 216);
    const st = new Mesh(new PlaneGeometry(0.66, 0.242).rotateX(-Math.PI / 2), tintenMaterial({ karte: alsTextur(g), linie: 0.85, schatten: 0 })); st.position.set(0.92, YL + 0.004, 0.16); st.rotation.y = 0.16; st.visible = false; this.szene.add(st);
    await this.bew.warte(0.55); st.visible = true; await this.bew.tween(0.12, (v) => { st.scale.setScalar(1.7 - 0.7 * v); st.position.y = 0.4 * (1 - v) + YL + 0.004; }, K.rein); this.schlag(1.6); await this.bew.warte(1.5);
    this.nah.ziel = 0; this.modus = vorher;
  }
  private schlag(staerke: number) { this.welt.ton.spiel('stempel'); if (!this.welt.wenigerBewegung) this.ruck.stoss(-staerke); }

  // ------------------------------------------------------------------ Zeichnen
  private eingabeVerbinden() {
    const e = this.welt.eingabe, fang = new Mesh(new SphereGeometry(1.5, 10, 6), tintenMaterial()); fang.visible = false; this.schiff.add(fang);
    this.ab.push(e.greifbar({
      objekt: fang, name: 'Die Goldbutt: Kurs zeichnen mit den Pfeiltasten', cursor: 'greifen', aktiv: () => this.modus === 'zeichnen', drueber: (an) => { this.schiffGr.ziel = an ? 1.12 : 1; if (an) this.schiffHub.stoss(0.25); },
      start: (p) => { if (this.modus !== 'zeichnen') return false; this.hand.set(this.stift.spitze[0], p.y, this.stift.spitze[1]); this.zieht = true; this.spur = []; this.stift.anker = 0; this.ruhtBei = null; this.gegriffen = this.stift.messung().laenge; this.bewegt = false; this.schiffHub.ziel = 0.022; this.schiffGr.ziel = 1.18; this.welt.ton.spiel('greifen', { laut: 0.6 }); return true; },
      zug: (x) => { x.aufEbene(this.ebene, this.hand); if (!this.wartet && this.nah.wert < 0.04) this.spurDazu(); },
      ende: () => { this.zieht = false; this.schiffHub.ziel = 0; this.schiffGr.ziel = 1; this.welt.ton.spiel('ablegen', { laut: 0.4 }); },
      klick: () => { if (!this.bewegt) this.ablegen(); }, // ein geschlossener Kurs endet dort, wo er begann: kein Klick
    }));
    for (const m of this.karte.moewen) this.ab.push(e.greifbar({ objekt: m.ziel, cursor: 'klick', aktiv: () => m.flucht <= 0 && !this.zieht, klick: () => { this.karte.scheuche(m); this.welt.ton.spiel('papier', { tonhoehe: 1.8, laut: 0.5 }); } }));
    const loeschen = (c: string) => c === 'Escape' || c === 'Backspace';
    const runter = (k: KeyboardEvent) => { if (this.modus !== 'zeichnen' || e.gesperrt) return; if (k.code.startsWith('Arrow')) { this.tasten.add(k.code); k.preventDefault(); } else if (loeschen(k.code)) { this.tasten.add('weg'); k.preventDefault(); } else if (k.code === 'Enter' && !k.repeat) { if (this.stift.zu) this.ablegen(); else if (this.stift.messung().laenge > 0.32) this.heim = true; } };
    const rauf = (k: KeyboardEvent) => { this.tasten.delete(loeschen(k.code) ? 'weg' : k.code); }, weg = () => this.tasten.clear();
    addEventListener('keydown', runter); addEventListener('keyup', rauf); addEventListener('blur', weg); this.ab.push(() => { removeEventListener('keydown', runter); removeEventListener('keyup', rauf); removeEventListener('blur', weg); });
  }

  private spurDazu() { const h: P = [this.hand.x, this.hand.z], l = this.spur.at(-1); if (!l || Math.hypot(h[0] - l[0], h[1] - l[1]) > 0.012) this.spur.push(h); }
  /** nächster Punkt auf der Spur: ein kurzes Stück voraus, damit das Schiff flüssig fährt */
  private spurZiel(): P {
    const s = this.spur, p = this.stift.spitze; let nah = 0, d = 1e9, w = 0;
    for (let i = 0, l = 0; i < s.length && l < 0.3; i++) { if (i) l += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); const e = Math.hypot(s[i][0] - p[0], s[i][1] - p[1]); if (e < d) { d = e; nah = i; } }
    if (nah) s.splice(0, nah); let i = 0; while (i < s.length - 1 && w < 0.17) { w += Math.hypot(s[i + 1][0] - s[i][0], s[i + 1][1] - s[i][1]); i++; } return s[i];
  }
  spielen(o: KursAuftrag): Promise<KursErgebnis> {
    this.o = o; const acht = o.auftrag === 'acht', st = this.stift; st.budget = o.budget; st.jeEinheit = acht ? STD_JE_EINHEIT_SCHLEICH : STD_JE_EINHEIT; st.hafenStd = this.jahr === 1996 ? 2 : 0.1; st.sog = this.jahr === 1999 ? 0 : 0.24; st.neu();
    this.sturz = 0; this.sturzP.set(0, 0, 0); this.linie.setze([]); this.kerbenLegen(); this.kiel.leeren(); this.setzeSchiff(START, st.richtung);
    this.uhr?.gruppe.removeFromParent(); this.uhr?.entsorgen(); const uhr = (this.uhr = new Schattenuhr(o.budget, this.jahr === 1999 ? 13 : acht ? 9 : 10)); uhr.gruppe.scale.setScalar(1.2); uhr.gruppe.position.set(2.07, -0.024, 0.45); this.szene.add(uhr.gruppe);
    // Verlangt das Gesetz Stunden, liegen sie zum Abhaken da
    this.schein?.gruppe.removeFromParent(); this.schein?.entsorgen(); this.schein = null; this.spur = []; this.tropf = []; this.tablettPause = 0; this.offen.clear();
    const draussen = { text: 'draußen', std: 2, je: 0.25 }, zeilen = this.jahr === 1985 ? [draussen] : this.jahr === 1999 ? [draussen, { text: 'auf See', std: 8, je: 0.5 }] : [];
    if (zeilen.length) { const sch = (this.schein = new Stundenschein(zeilen)); sch.gruppe.scale.setScalar(1.2); const t = sch.tiefe * 1.2; sch.gruppe.position.set(2.07, -0.024, -0.052 + t / 2); uhr.gruppe.position.z = -0.03 + t + 0.336; this.szene.add(sch.gruppe); sch.gruppe.visible = !o.linieSpringt; }
    this.ab.push(this.welt.eingabe.greifbar({ objekt: uhr.schein, cursor: 'klick', name: 'Ablegen', aktiv: () => this.modus === 'zeichnen' && uhr.scheinDa, klick: () => this.ablegen() }));
    this.tablett.setzeFaecher([], false); this.welt.ton.musik('karte'); this.welt.ton.umgebung(this.jahr === 1985 ? 'sturm' : 'see');
    return new Promise((ok) => { this.fertig = ok; void (async () => { if (o.linieSpringt) { await this.linieVersetzen(); if (this.schein) { const g = this.schein.gruppe, x = g.position.x; g.visible = true; this.welt.ton.spiel('papier'); void this.bew.tween(0.55, (v) => { g.position.x = x + (1 - v) * 1.4; }, K.raus); } } this.meldung = ''; this.modus = 'zeichnen'; })(); });
  }
  private zeigeHilfe() {
    const h = this.o.hilfe ?? ['Die Goldbutt fassen und hinausziehen', 'Über die rote Linie', 'Zurück nach Travemünde, bevor der Tag um ist'], st = this.stift, m = st.messung(), jenseits = this.wert > LINIE.zoll ? m.hoheit : m.zoll; let t: string | null, ziel: Object3D | null = null;
    if (st.zu && !this.darfAblegen()) t = `${this.rationJetzt!.satz} [ziehen] Schiff auf der Linie zurück, das radiert sie.`;
    else if (st.zu && this.o.auftrag === 'lang' && this.jahr <= 1981 && this.rationJetzt?.stufe !== 'gross') t = 'Ohne Dänemark bleibt es bei der kleinen Ration. [ziehen] Auf der Linie zurück, oder so ablegen [Enter]';
    else if (st.zu) { t = '[klick] Ablegen  [Enter]'; ziel = this.uhr?.scheinRand ?? null; }
    else if (this.jahr === 1985 && !st.leer && jenseits > 0 && this.rationJetzt?.stufe === 'keine') t = 'Draußen bleiben, bis alle Kästchen voll sind.';
    else if (this.jahr === 1996 && !st.leer && m.laenge >= 0.05 && st.hafen === null) t = 'Nach Rødby. Heute steigen sie aus.';
    else if (st.leer) t = 'Der Tag ist um. [ziehen] Auf der eigenen Linie zurück, das radiert sie.'; else t = h[Math.min(m.laenge < 0.05 ? 0 : jenseits <= 0 ? 1 : 2, h.length - 1)] ?? null;
    if ((t ?? '-') !== this.meldung) { this.meldung = t ?? '-'; this.welt.ui.hinweis(t, ziel ? { ziel: { objekt: ziel, kamera: this.kamera, versatzY: 0 } } : {}); }
  }
  /** Fächer, die der Kurs eben freigezeichnet hat: Butter fließt hinüber, dann erst klappen sie auf */
  private tablettStellen(r: Ration, dt: number) {
    const jetzt = new Set(r.faecher.filter((f) => f.stueck > 0).map((f) => f.ware)); const neu = [...jetzt].filter((w) => !this.offen.has(w)); this.offen = jetzt;
    if (neu.length && !this.welt.wenigerBewegung) { const [x, z] = this.stelleSchiff; neu.forEach((w, i) => this.tropf.push({ a: new Vector3(x, 0.03, z), b: this.tablett.ort(w), t: -i * 0.035, gr: 0.022 + (i % 3) * 0.004 })); this.tropf = this.tropf.slice(-10); this.tablettPause = 0.5; }
    if (!jetzt.size) this.tablettPause = 0; this.tablettPause -= dt; if (this.tablettPause <= 0) this.tablett.setzeFaecher(r.faecher);
  }
  private tropfenTick(dt: number) {
    const mm = new Matrix4(), p = new Vector3(); let n = 0; for (const q of this.tropf) { q.t += dt; const v = klemm(q.t / 0.5); if (q.t < 0) continue; const k = K.sanft(v); p.lerpVectors(q.a, q.b, k); p.y += Math.sin(v * Math.PI) * 0.34; const g = q.gr * Math.min(1, v * 6) * (1 + Math.sin(v * Math.PI) * 0.5); mm.makeScale(g, g, g).setPosition(p); this.tropfen.setMatrixAt(n++, mm); }
    this.tropf = this.tropf.filter((q) => q.t < 0.5); this.tropfen.count = n; this.tropfen.visible = n > 0; this.tropfen.instanceMatrix.needsUpdate = true;
  }
  fahrtJetzt(): Fahrt { const m = this.stift.messung(); return { jahr: this.jahr, stundenAusserhalbZollgebiet: m.zoll, stundenAusserhalbHoheit: m.hoheit, auslandshafen: this.stift.hafen === null ? 'keiner' : this.jahr === 1996 ? 'landgang' : 'touch', dauer: m.dauer }; }
  private darfAblegen() { return this.o.auftrag === 'frei' || (this.rationJetzt?.stufe ?? 'keine') !== 'keine'; }

  private zeichneTick(dt: number) {
    const st = this.stift, v: P = [...st.spitze]; let was: ReturnType<Stift['fuehre']> = 'nichts';
    if (!this.wartet && this.nah.wert < 0.04) { // erst weiterzeichnen, wenn die Kamera wieder über der ganzen Karte steht
      const an = (c: string) => (this.tasten.has(c) ? 1 : 0), tx = an('ArrowRight') - an('ArrowLeft'), tz = an('ArrowDown') - an('ArrowUp'), r = this.tastRichtung;
      if (this.zieht || tx || tz || an('weg')) this.heim = false; if (tx || tz || an('weg')) this.spur = [];
      if (this.warGesperrt) { this.warGesperrt = false; this.spur = []; this.ruhtBei = this.zieht ? this.welt.eingabe.px.clone() : null; }
      if (this.ruhtBei && Math.hypot(this.welt.eingabe.px.x - this.ruhtBei.x, this.welt.eingabe.px.y - this.ruhtBei.y) > 10) this.ruhtBei = null; if (this.ruhtBei) this.spur = []; // nach dem Hafen erst weiter, wenn sich die Hand rührt
      if (this.spur.length && !st.leer) {
        was = st.fuehre(this.spurZiel(), dt); const rest = Math.hypot(this.spur.at(-1)![0] - st.spitze[0], this.spur.at(-1)![1] - st.spitze[1]);
        this.klemmt = was === 'nichts' ? this.klemmt + dt : 0; if (this.klemmt > 0.2 || st.zu || (!this.zieht && rest < 0.02)) { this.klemmt = 0; this.spur = this.zieht && !st.zu ? this.spur.slice(-1) : []; }
      } else if (this.zieht && !this.ruhtBei) { was = st.fuehre([this.hand.x, this.hand.z], dt); this.spur = []; }
      else if (an('weg')) { st.zurueck(dt * 0.9); was = 'radiert'; }
      else if (tx || tz) { const n = Math.hypot(tx, tz), k = 1 - Math.exp(-dt * 7); r[0] = misch(r[0], tx / n, k); r[1] = misch(r[1], tz / n, k); was = st.ziehe([st.spitze[0] + r[0] * 0.055, st.spitze[1] + r[1] * 0.055], dt); }
      else { r[0] = r[1] = 0; if (this.heim) { const d = Math.hypot(START[0] - v[0], START[1] - v[1]) || 1, k = Math.min(1, 0.06 / d); was = st.ziehe([misch(v[0], START[0], k), misch(v[1], START[1], k)], dt); if (st.zu || st.leer || was === 'nichts') this.heim = false; } }
    } else this.warGesperrt = true;
    if (was !== 'nichts') {
      const weg = Math.hypot(st.spitze[0] - v[0], st.spitze[1] - v[1]), rad = was === 'radiert'; this.strichWeg -= weg;
      if (this.strichWeg <= 0) { this.strichWeg = rad ? 0.11 : 0.085; const tempo = klemm(weg / Math.max(dt, 1e-3), 0, 2); this.welt.ton.spiel('stift', { tonhoehe: (rad ? 0.7 : 1) + tempo * 0.12, laut: 0.25 + 0.2 * tempo, seite: st.spitze[0] * 0.5 }); }
      if (was === 'schliesst') { this.welt.ton.spiel('einrasten'); this.schiffHub.stoss(-0.5); this.ruck.stoss(-0.25); }
      if (was === 'roedby') void this.festmachen();
      this.linie.setze(glaette(st.alle(), 4)); this.kerbenLegen();
    }
    if (this.zieht && Math.abs(st.messung().laenge - this.gegriffen) > 0.02) this.bewegt = true;
    const d = st.jenseits(st.spitze, this.wert); if (d !== this.draussen) this.uebertritt(st.spitze, d);
    const m = st.messung(), r = (this.rationJetzt = ration(this.fahrtJetzt())); this.tablettStellen(r, dt);
    if (this.schein) { const was = this.schein.setze(this.jahr === 1999 ? [m.hoheit, m.dauer] : [m.hoheit], st.hafen === null ? '' : this.jahr === 1999 ? 'Hafen!' : 'Hafen'); if (was === 'voll') this.schlag(0.5); else if (was) this.welt.ton.spiel('klick', { tonhoehe: 1.25, laut: 0.35, seite: 0.5 }); }
    this.uhr?.setze(m.dauer, m.dauer + st.heimweg(), st.leer, st.zu && this.darfAblegen());
    this.zeigeHilfe(); this.setzeSchiff(st.spitze, st.richtung);
  }
  /** Die Linie wird überquert: Butter läuft wie Farbe ins Papier, oder zieht sich zurück */
  private uebertritt(p: P, hinaus: boolean) {
    const ort = this.karte.meer.u.uFlutOrt.value; this.draussen = hinaus; this.welt.ton.spiel('linie', { tonhoehe: hinaus ? 1 : 0.75 }); if (!this.welt.wenigerBewegung) this.ruck.stoss(hinaus ? 0.3 : -0.15); this.schiffHub.stoss(0.3);
    if (hinaus) { if (this.flut < 0.05) ort.set(p[0], p[1]); } else { this.flut += Math.hypot(p[0] - ort.x, p[1] - ort.y); ort.set(p[0], p[1]); } this.flutZiel = hinaus ? 3.4 : 0;
  }
  private kerbenLegen() {
    const st = this.stift, l = st.punkte, h = st.stunden, mm = new Matrix4(), fein = st.jeEinheit > 1 ? 1 : 0.5; let n = 0, voll = 0, k = fein;
    for (let i = 1; i < l.length; i++) while (h[i] >= k && n < 40) {
      const t = (k - h[i - 1]) / (h[i] - h[i - 1] || 1), x = misch(l[i - 1][0], l[i][0], t), z = misch(l[i - 1][1], l[i][1], t), a = l[Math.max(0, i - 2)], b = l[Math.min(l.length - 1, i + 1)], w = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), ganz = Math.abs(k - Math.round(k)) < 0.01;
      mm.makeRotationY(w).scale(new Vector3(1, 1, ganz ? 1 : 0.62)).setPosition(x, YL + 0.004, z); this.kerben.setMatrixAt(n++, mm); if (ganz && voll < 12) { const q = this.zahlen[voll++]; q.position.set(x - Math.sin(w) * 0.055, YL + 0.007, z - Math.cos(w) * 0.055); (q.userData.f as Feder).ziel = 1; } k += fein;
    }
    this.kerben.count = n; this.kerben.instanceMatrix.needsUpdate = true; for (let i = voll; i < 12; i++) (this.zahlen[i].userData.f as Feder).ziel = 0; if (voll > this.volleStunden) this.welt.ton.spiel('klick', { tonhoehe: 1 + voll * 0.05, laut: 0.5 }); this.volleStunden = voll;
  }
  /** "Touch and go": zwei Leinen für Sekunden fest. 1996 bleibt das Schiff liegen, und Leute gehen wirklich an Land. */
  private async festmachen() {
    this.wartet = true; this.schiffHub.ziel = 0; const ton = this.welt.ton, r = LIEGEPLATZ, g = new Group(), mat = tintenMaterial({ farbe: tinte(1), linie: 0.9, leuchtet: true }); this.szene.add(g); ton.spiel('horn', { laut: 0.5 });
    const seil = (a: Vector3, b: Vector3, durch: number) => new TubeGeometry(new CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(new Vector3(0, durch, 0)), b]), 14, 0.0026, 5);
    const paare = [0.05, -0.05].map((x) => { const a = new Vector3(r[0] + x, 0.038, r[1] - 0.018), b = new Vector3(r[0] + (x > 0 ? 0.105 : -0.10), 0.03, r[1] - (x > 0 ? 0.052 : 0.082)), m = new Mesh(seil(a, b, 0), mat); m.visible = false; g.add(m); return { a, b, m }; });
    const dreh = this.stift.richtung, rund = Math.atan2(Math.sin(dreh), Math.cos(dreh)), quer = Math.abs(rund) > 1.571 ? Math.sign(rund) * Math.PI : 0; await this.bew.tween(0.3, (v) => { this.stift.richtung = misch(rund, quer, v); });
    for (const { a, b, m } of paare) { m.visible = true; await this.bew.tween(0.26, (v) => { m.geometry.dispose(); m.geometry = seil(a, a.clone().lerp(b, v).add(new Vector3(0, Math.sin(v * 3.14) * 0.04, 0)), 0.03 * (1 - v)); }, K.raus); ton.spiel('einrasten', { tonhoehe: 1.5, laut: 0.5 }); }
    if (this.jahr === 1996) await this.landgang(r); else await this.bew.warte(0.9);
    ton.spiel('greifen'); await this.bew.tween(0.28, (v) => { for (const { a, b, m } of paare) { m.geometry.dispose(); m.geometry = seil(a, b.clone().lerp(a, v), -0.03 * v); } }, K.rein); this.szene.remove(g); this.wartet = false;
  }
  private async landgang(r: P) {
    const n = 12, mm = new Matrix4(); this.leute.count = n;
    const wege = Array.from({ length: n }, (_, i) => { const a = (i * 0.618) % 1; return { x: (a - 0.5) * 0.17, z: -0.085 - ((i * 0.37) % 1) * 0.055, ab: i * 0.035 }; });
    await this.bew.tween(3.4, (v) => {
      wege.forEach((w, i) => { const hin = klemm((v - w.ab) / 0.3), zur = klemm((v - 0.98 + w.ab * 0.55 + 0.3 * 0.9) / 0.27), k = K.sanft(hin) * (1 - K.sanft(zur)); const x = r[0] + w.x * k, z = r[1] - 0.026 + w.z * k, y = Math.max(0.02, this.karte.hoehe(x, z)) + Math.abs(Math.sin(v * 70 + i)) * 0.004 * (k > 0.01 && k < 0.99 ? 1 : 0); const gr = k > 0.02 ? 1 : 0.001; mm.makeScale(gr, gr, gr).setPosition(x, y, z); this.leute.setMatrixAt(i, mm); }); this.leute.instanceMatrix.needsUpdate = true;
    }, K.linear); this.leute.count = 0;
  }
  private ablegen() {
    if (this.modus !== 'zeichnen' || !this.stift.zu || !this.darfAblegen()) return;
    this.modus = 'fahrt'; this.zieht = false; this.schiffHub.ziel = 0; this.schiffGr.ziel = 1; this.welt.ui.hinweis(null); this.welt.ton.spiel('horn'); const f = this.fahrtJetzt(), r = ration(f), punkte = this.stift.alle(); this.uhr?.setze(f.dauer, f.dauer, false, false);
    void (async () => {
      this.draussen = false; this.flutZiel = 0; await this.bew.warte(0.35); await this.abfahren(punkte, 6.2, true);
      this.fertig?.({ fahrt: f, ration: r, punkte: punkte.filter((_p, i) => i % 3 === 0 || i === punkte.length - 1), verkaufssekunden: Math.round(klemm(55 + f.stundenAusserhalbZollgebiet * 22, 60, 170)) }); this.fertig = null;
    })();
  }

  // ------------------------------------------------------------------ Fahrten
  /** Lässt die Goldbutt einen Kurs abfahren. `hinab`: Die Kamera taucht auf Wellenhöhe, die Fahrt endet kurz hinter der Linie. */
  async abfahren(punkte: P[], dauer: number, hinab = false) {
    this.modus = 'fahrt'; this.kiel.leeren(); this.kielGross.leeren(); if (!this.linie.laenge) this.linie.setze(punkte);
    let l = glaette(teile([...FAHRWASSER, ...punkte], 600), 5);
    if (hinab) { const i = l.findIndex((p) => this.stift.jenseits(p, this.wert)); if (i > 0) { let k = i, s = 0; while (k < l.length - 1 && s < 0.16) { s += Math.hypot(l[k + 1][0] - l[k][0], l[k + 1][1] - l[k][1]); k++; } l = l.slice(0, k + 1); } }
    l = teile(l, 400); const anfahrt = (t: number) => (t < 0.2 ? (t * t) / 0.36 : (t - 0.1) / 0.9);
    await this.bew.tween(dauer, (v) => { this.fahreAuf(l, v); if (hinab) this.sturz = klemm(v * 1.2 - 0.08); }, anfahrt);
  }
  private fahreAuf(l: P[], v: number) {
    const n = l.length - 1, x = klemm(v) * n, i = Math.min(n - 1, x | 0), f = x - i, p: P = [misch(l[i][0], l[i + 1][0], f), misch(l[i][1], l[i + 1][1], f)], a = l[Math.max(0, i - 3)], b = l[Math.min(n, i + 6)];
    this.setzeSchiff(p, Math.atan2(-(b[1] - a[1]), b[0] - a[0])); this.kiel.spur(p[0], p[1]); this.kielGross.spur(p[0], p[1]); const d = this.stift.jenseits(p, this.wert); if (d !== this.draussen) this.uebertritt(p, d); return p;
  }
  /** 1999: das letzte Überqueren, von draußen nach drinnen. Die Butterplatte läuft leer, stotternd wie eine Walze ohne Farbe.
   *  `punkte` = gezeichneter Kurs (KursErgebnis.punkte); ohne ihn fährt das Schiff einen eigenen Bogen heim. Danach bleibt uPlatteY auf 0. */
  async letzteLinie(punkte?: P[]) {
    this.modus = 'fahrt'; if (this.uhr) this.uhr.gruppe.visible = false; if (this.schein) this.schein.gruppe.visible = false; this.tablett.gruppe.visible = false; this.welt.ui.hinweis(null); this.linie.objekt.visible = this.kerben.visible = this.ringe.visible = false; for (const q of this.zahlen) (q.userData.f as Feder).ziel = 0; this.sturz = 0; this.kiel.leeren();
    let l: P[] = []; if (punkte && punkte.length > 8) { const v = teile(punkte, 600); let i = v.length - 1; while (i > 0 && !this.stift.jenseits(v[i], this.wert)) i--; if (i > 10) { let a = i, s = 0; while (a > 0 && s < 0.5 && this.stift.jenseits(v[a], this.wert)) { s += Math.hypot(v[a][0] - v[a - 1][0], v[a][1] - v[a - 1][1]); a--; } let b = i; s = 0; while (b < v.length - 1 && s < 0.34) { s += Math.hypot(v[b][0] - v[b + 1][0], v[b][1] - v[b + 1][1]); b++; } l = v.slice(a, b + 1); } }
    if (l.length < 12) { const g = this.grenzPunkte[Math.round(NL * 0.80)]; l = [[g[0] + 0.62, g[1] - 0.20], [g[0] + 0.30, g[1] - 0.14], g, [misch(g[0], START[0], 0.45), misch(g[1], START[1], 0.45)]]; }
    l = glaette(teile(l, 300), 25); const u = this.karte.meer.u; u.uFlutOrt.value.set(...l[0]); this.flut = this.flutZiel = 3.4; this.draussen = true; this.nah.wert = this.nah.ziel = 0.62; this.blick.set(l[0][0], 0, l[0][1]); this.blickZiel.copy(this.blick);
    let walze: Promise<void> | null = null;
    await this.bew.tween(9, (v) => { const vorher = this.draussen, p = this.fahreAuf(l, v); this.blickZiel.set(p[0], 0, p[1]); if (vorher && !this.draussen && !walze) { this.flut = this.flutZiel = 9; walze = this.walzeLeer(); } }, K.linear);
    await (walze ?? this.walzeLeer()); await this.bew.warte(1.2);
  }
  private async walzeLeer() {
    const u = this.welt.druck.u.uPlatteY; for (const [z, d] of [[0.72, 0.35], [0.95, 0.12], [0.5, 0.4], [0.78, 0.1], [0.3, 0.5], [0.55, 0.09], [0.16, 0.55], [0.34, 0.08], [0.07, 0.5], [0.16, 0.07], [0, 0.7]]) { const a = u.value as number; if (z < a) this.welt.ton.spiel('papier', { tonhoehe: 0.5 + a * 0.4, laut: 0.35 }); await this.bew.tween(d, (v) => { u.value = misch(a, z, v); }, z < a ? K.sanft : K.linear); }
    this.flut = this.flutZiel = 0; u.value = 0;
  }

  // ------------------------------------------------------------------ Bild
  private setzeSchiff(p: P, dreh = this.schiffDreh) { this.stelleSchiff = [p[0], p[1]]; this.schiffDreh = dreh; }
  /** Bildausschnitt: Kartenblatt, Tablett und Fahrplan passen immer ganz ins Bild, unten bleibt Platz für den Hinweisstreifen */
  groesse(b: number, h: number) {
    const k = this.kamera; k.aspect = b / h; k.near = 0.2; k.far = 20; k.updateProjectionMatrix(); const ecken = [[-1.46, -1.33], [1.46, -1.33], [-1.46, 1.32], [1.46, 1.32], [2.66, -0.76], [2.62, 0.98]].map(([x, z]) => new Vector3(x, 0, z)); this.mitte.set(0.5, 0, 0); let d = 6;
    for (let n = 0; n < 40; n++) { k.position.set(this.mitte.x, Math.sin(NEIGUNG) * d, this.mitte.z + Math.cos(NEIGUNG) * d); k.lookAt(this.mitte); k.updateMatrixWorld(); const p = ecken.map((e) => e.clone().project(k)), x0 = Math.min(...p.map((q) => q.x)), x1 = Math.max(...p.map((q) => q.x)), y0 = Math.min(...p.map((q) => q.y)), y1 = Math.max(...p.map((q) => q.y)); d *= misch(1, Math.max((x1 - x0) / 1.94, (y1 - y0) / 1.85), 0.7); this.mitte.x += ((x0 + x1) / 2) * 0.9; this.mitte.z -= ((y0 + y1) / 2 - 0.035) * 0.6; }
    this.abstand = d; if (this.modus === 'ruhe') { this.blick.copy(this.mitte); this.blickZiel.copy(this.mitte); }
  }
  private mitte = new Vector3(0.5, 0, 0);
  tick(dt: number, zeit: number) {
    this.karte.tick(dt, zeit); if (this.modus === 'zeichnen') this.zeichneTick(dt);
    this.flut += klemm(this.flutZiel - this.flut, -dt * (2.4 + this.flut * 1.2), dt * (0.55 + this.flut * 1.5)); this.karte.meer.u.uFlutR.value = this.flut <= 0 ? -1 : this.flut;
    this.linie.u.uZeit.value = zeit; this.tablett.tick(dt); this.uhr?.tick(dt); this.schein?.tick(dt); this.tropfenTick(dt);
    for (const q of this.zahlen) { const f = q.userData.f as Feder; f.tick(dt); q.visible = f.wert > 0.03; q.scale.setScalar(Math.max(0.01, f.wert)); }
    // Schiff auf den Wellen
    const [x, z] = this.stelleSchiff, m = this.karte.meer, hub = this.schiffHub.tick(dt), gr = this.schiffGr.tick(dt), c = Math.cos(this.schiffDreh), si = -Math.sin(this.schiffDreh), hv = m.hoehe(x + c * 0.06, z + si * 0.06), hh = m.hoehe(x - c * 0.06, z - si * 0.06);
    this.schiff.position.set(x, SEE_Y + 0.006 + (hv + hh) / 2 + Math.max(-0.004, hub), z); this.schiff.rotation.set(Math.sin(zeit * 1.35) * (0.03 + m.seegang * 0.1), this.schiffDreh, Math.atan2(hv - hh, 0.12) * 1.5 + hub * 2.2, 'YXZ'); this.schiff.scale.setScalar(SCHIFF * gr);
    const lockt = this.modus === 'zeichnen' && !this.zieht && !this.tasten.size && this.stift.messung().laenge < 0.05 ? 1 : 0, ru = this.ringe.material.uniforms; ru.uT.value = zeit; ru.uAn.value += (lockt - ru.uAn.value) * Math.min(1, dt * 5); this.ringe.visible = ru.uAn.value > 0.02; this.ringe.position.x = x; this.ringe.position.z = z;
    this.kameraTick(dt, zeit, x, z);
  }
  /** Kartenspiel oder Plakat: tauscht Modell, Kielwasser und Hintergrund, sobald die Kamera tief genug ist */
  private wellenhoehe(an: boolean) {
    if (this.plakat.gruppe.visible === an) return; const k = this.karte, s = k.meer.seegang, tief = an ? Math.min(0, SEE_Y + (0.05 + 1.15 * s * s + 0.25 * s) * 0.012 - 0.0115) : 0;
    this.plakat.gruppe.visible = this.kielGross.objekt.visible = an; this.kiel.objekt.visible = this.linie.objekt.visible = this.kanal.objekt.visible = this.kerben.visible = k.flagge.visible = !an; for (const q of this.zahlen) (q.userData.f as Feder).ziel = an ? 0 : (q.userData.f as Feder).ziel; for (const m of k.moewen) m.gr.visible = !an;
    if (this.gross) { this.gross.visible = an; this.klein.visible = !an; } for (const b of [this.rot.objekt, this.alt.objekt, this.kielGross.objekt]) b.position.y = tief;
    this.sonne.position.set(-1.6, an ? 2.4 : 3.2, an ? 2.6 : -1.5); // auf Wellenhöhe steht die Sonne hinter der Betrachterin: Das Schiff ist papierweiß
    if (!an) k.meer.koerper();
  }
  private kameraTick(dt: number, zeit: number, x: number, z: number) {
    if (this.modus === 'zeichnen' && this.wartet) { this.blickZiel.set(ORTE.roedby[0], 0, ORTE.roedby[1] + 0.1); this.nah.ziel = 1.15; }
    else if (this.modus === 'zeichnen') { const zi = this.zieht || this.tasten.size ? 1 : 0.4; this.blickZiel.set(this.mitte.x + (x - 0.2) * 0.045 * zi, 0, this.mitte.z + z * 0.045 * zi); this.nah.ziel = 0; }
    this.blick.lerp(this.blickZiel, 1 - Math.exp(-dt * (this.wartet || this.nah.wert > 0.04 ? 4 : 2.2))); const n = this.nah.tick(dt), ruck = this.ruck.tick(dt) * 0.02, d = this.abstand * misch(1, 0.42, n), nei = NEIGUNG - 0.28 * n, atem = this.welt.wenigerBewegung ? 0 : 0.012;
    const p = new Vector3(this.blick.x + Math.sin(zeit * 0.23) * atem * 2, Math.sin(nei) * d + Math.sin(zeit * 0.31) * atem, this.blick.z + Math.cos(nei) * d), zi = this.blick.clone();
    this.wellenhoehe(this.sturz > 0.42);
    if (this.sturz > 0) {
      const hin = new Vector3(Math.cos(this.schiffDreh), 0, -Math.sin(this.schiffDreh)), q = new Vector3(-hin.z, 0, hin.x); if (q.z < 0) q.negate(); const ort = new Vector3(x, 0.034, z), nahP = ort.clone().addScaledVector(hin, -0.33).addScaledVector(q, 0.30), s = K.sanft(this.sturz);
      this.sturzP.lerp(nahP, this.sturzP.lengthSq() ? 1 - Math.exp(-dt * 5) : 1); p.lerp(this.sturzP, s); ort.y = 0.056; zi.lerp(ort.addScaledVector(hin, 0.06), Math.min(1, s * 1.15));
      if (this.plakat.gruppe.visible) { this.karte.meer.koerper(x, z, 0.080, 0.019, this.schiffDreh); this.plakat.tick(zeit, p, this.schiff.position, hin, q); }
    }
    p.y += ruck; this.kamera.position.copy(p); this.kamera.lookAt(zi); this.kamera.near = this.sturz > 0.3 ? 0.01 : 0.2; this.kamera.far = 12; this.kamera.updateProjectionMatrix();
  }
  abbauen() { this.ab.forEach((f) => f()); this.welt.ui.hinweis(null); this.karte.entsorgen(); this.uhr?.entsorgen(); this.schein?.entsorgen(); this.tablett.entsorgen(); this.plakat.entsorgen(); super.abbauen(); }
}

/** Werkbank: ?szene=kurs&jahr=1976&auftrag=kurz&budget=1.5 | &springt=1 | &letzte=1 */
export async function probe(s: Szene, p: URLSearchParams) {
  const k = s as Kurs; if (p.get('letzte')) return k.letzteLinie();
  const auftrag = (p.get('auftrag') ?? (k.jahr >= 1999 ? 'acht' : 'kurz')) as NonNullable<KursAuftrag['auftrag']>, budget = Number(p.get('budget') ?? { kurz: 1.5, lang: 5, acht: 10, frei: 5 }[auftrag]);
  return k.spielen({ auftrag, budget, linieSpringt: !!p.get('springt') });
}
