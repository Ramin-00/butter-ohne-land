/**
 * SPRECHSZENE: gemeinsame Basis aller Land-Szenen (Laden, Küche, Kai, Salon).
 *
 * So benutzt man sie:
 *   class Kai extends SprechSzeneBasis {
 *     async bauen() {
 *       this.orte = { gangway: { p: [1, 0, 0], dreh: -30 }, bank: { p: [2, 0, 1], sitzt: true }, draussen: { p: [9, 0, 0] } };
 *       this.eingang = 'draussen';                       // von hier kommen Figuren, die noch nicht da sind
 *       this.wege = { 'draussen>bank': [[4, 0, 2]] };     // optionale Zwischenpunkte (gelten auch rückwärts)
 *       this.ausschnitte = { ganz: { p: [0, 1.6, 6], z: [0, 1, 0], fov: 30 }, fenster: {...} };
 *       this.schnitt('ganz');                            // Kamera sofort setzen
 *       this.stelle('thode', 'gangway');                 // Figur ohne Auftritt hinstellen
 *     }
 *     tick(dt, zeit) { super.tick(dt, zeit); ... }
 *   }
 * dreh in Grad um Y, 0 = schaut nach +Z.
 */
import { Group, MathUtils, Mesh, type Object3D, PerspectiveCamera, SphereGeometry, CylinderGeometry, Vector3, BoxGeometry } from 'three';
import { K, klemm, misch } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { Szene, type Welt } from '../../kern/szene';
import type { Jahr } from '../../daten/typen';
import type { SprechSzene } from '../../drehbuch/buehnenbild';

export type P3 = [number, number, number];
export interface Ort { p: P3; dreh?: number; sitzt?: boolean }
/** p = Kamerastandort, z = Blickziel */
export interface Ausschnitt { p: P3; z: P3; fov?: number }

/** Was die Szenen von src/modelle/figur.ts brauchen */
export interface FigurArt {
  objekt: Object3D; kopf: Object3D;
  tick(dt: number, zeit: number): void;
  blick(v: Vector3 | null): void;
  geste(name: string): unknown;
  gehe(v: Vector3, tempo?: number): Promise<void> | void;
  setz(b: boolean): unknown;
  sprich(b: boolean): unknown;
  /** Haltung ohne Übergang einnehmen */ sofort?(): void;
  entsorgen?(): void;
}
/** Augenhöhe über dem Drehpunkt des Kopfes (Halsansatz) */
const AUGEN = 0.26;
const figurDatei = import.meta.glob('../../modelle/figur.ts', { eager: true }) as Record<string, { Figur?: new (b: never) => FigurArt; FIGUREN?: Record<string, unknown> }>;

/** Baut eine Figur aus dem Baukasten; solange es sie nicht gibt, eine Attrappe. */
export function neueFigur(name: string, jahr = 1976): FigurArt {
  const m = Object.values(figurDatei)[0], alle = m?.FIGUREN ?? {};
  // 'rohwer' meint je nach Jahr rohwer_1976 oder rohwer_1999
  const fassung = Object.keys(alle).filter((k) => new RegExp(`^${name}_\\d+$`).test(k) && Number(k.slice(-4)) <= jahr).sort().at(-1);
  const b = alle[name] ?? alle[fassung ?? ''];
  if (m?.Figur && b) return new m.Figur(b as never);
  if (m?.FIGUREN) console.warn('Figur fehlt:', name);
  return new Attrappe();
}

class Attrappe implements FigurArt {
  objekt = new Group(); kopf = new Group(); private rumpf = new Group(); private ziel: Vector3 | null = null; private redet = false; private lauf: { v: Vector3; t: number; ok: () => void } | null = null; private sitzt = 0; private soll = 0; private nick = 0;
  constructor() {
    const netz = (g: ConstructorParameters<typeof Mesh>[0], f: ReturnType<typeof tinte>, y: number, z = 0) => { const n = new Mesh(g, tintenMaterial({ farbe: f })); n.position.set(0, y, z); n.castShadow = n.receiveShadow = true; return n; };
    this.rumpf.add(netz(new CylinderGeometry(0.17, 0.25, 0.95, 20), tinte(0.08), 0.95), netz(new BoxGeometry(0.26, 0.5, 0.2), tinte(0.95), 0.25));
    this.kopf.name = 'kopf'; this.kopf.position.y = 1.4; this.kopf.add(netz(new SphereGeometry(0.13, 24, 16), tinte(0, 0, 0.2), 0.15), netz(new SphereGeometry(0.03, 8, 8), tinte(0, 0, 0.4), 0.14, 0.13));
    this.rumpf.add(this.kopf); this.objekt.add(this.rumpf);
  }
  tick(dt: number, zeit: number) {
    this.sitzt = misch(this.sitzt, this.soll, 1 - Math.exp(-dt * 6)); this.rumpf.position.y = -0.42 * this.sitzt;
    if (this.lauf) { const d = this.lauf.v.clone().sub(this.objekt.position); d.y = 0; const w = d.length(), s = this.lauf.t * dt; if (w <= s) { this.objekt.position.copy(this.lauf.v); const l = this.lauf; this.lauf = null; l.ok(); } else { this.objekt.position.addScaledVector(d, s / w); this.objekt.rotation.y = Math.atan2(d.x, d.z); this.rumpf.position.y += Math.abs(Math.sin(zeit * 8)) * 0.03; } }
    let g = 0, n = 0;
    if (this.ziel) { const l = this.objekt.worldToLocal(this.ziel.clone()).sub(this.kopf.position); g = klemm(Math.atan2(l.x, l.z), -1.2, 1.2); n = klemm(-Math.atan2(l.y + 0.42 * this.sitzt, Math.hypot(l.x, l.z)), -0.6, 0.6); }
    this.nick = Math.max(0, this.nick - dt); const f = 1 - Math.exp(-dt * 6);
    this.kopf.rotation.y += (g - this.kopf.rotation.y) * f; this.kopf.rotation.x += (n + (this.redet ? Math.sin(zeit * 17) * 0.05 : 0) + Math.sin(this.nick * 9) * 0.25 * this.nick - this.kopf.rotation.x) * f;
  }
  blick(v: Vector3 | null) { this.ziel = v ? v.clone() : null; }
  geste() { this.nick = 1; }
  gehe(v: Vector3, tempo = 1.1) { return new Promise<void>((ok) => { this.lauf = { v: v.clone(), t: tempo, ok }; }); }
  setz(b: boolean) { this.soll = b ? 1 : 0; }
  sprich(b: boolean) { this.redet = b; }
}

/** Anzeigename auf dem Sprechstreifen */
const RUFNAME: [RegExp, string][] = [[/^vater/, 'Vater'], [/^kaethe/, 'Käthe'], [/^erwin/, 'Erwin'], [/^thode/, 'Thode'], [/^rohwer/, 'Rohwer'], [/^gerda/, 'Gerda'], [/^wiebke/, 'Wiebke']];
export const rufname = (id: string) => RUFNAME.find(([r]) => r.test(id))?.[1] ?? 'Fahrgast';

export abstract class SprechSzeneBasis extends Szene implements SprechSzene {
  kamera = new PerspectiveCamera(32, 16 / 9, 0.05, 600);
  /** aktive Figuren */
  readonly figuren = new Map<string, FigurArt>();
  protected orte: Record<string, Ort> = {};
  protected wege: Record<string, P3[]> = {};
  protected ausschnitte: Record<string, Ausschnitt> = {};
  protected eingang = 'draussen';
  /** wo Figuren hingehen, wenn geht() keinen Ort nennt; sonst eingang */
  protected ausgang?: string;
  /** Wer hier steht, ist die Spielerin selbst: Streifen von unten, keine Figur. 1981 ist das der Vater. */
  protected ich = new Set(['wiebke']);
  /** 0..1, wie stark die Kamera atmet und dem Zeiger folgt */
  protected atem = 1;
  private stehtBei = new Map<string, string>();
  private zuletzt: string | null = null;
  private kp = new Vector3(0, 1.6, 5); private kz = new Vector3(0, 1, 0); private kf = 32;
  private zeigerX = 0; private zeigerY = 0; private fahrt = 0; private z2 = new Vector3();
  /** Zusatzbewegung der Kamera (Nicken, Seegang), wird je Bild addiert */
  readonly kameraZusatz = { neig: 0, roll: 0, hoch: 0 };

  constructor(welt: Welt, jahr: Jahr) { super(welt, jahr); }

  // ───────── Figuren ─────────
  /** Bild abbauen: Figuren geben ihre Netze frei */
  abbauen() { for (const f of this.figuren.values()) f.entsorgen?.(); super.abbauen(); }
  /** ohne Auftritt hinstellen (oder versetzen) */
  stelle(wer: string, ort: string): FigurArt {
    const o = this.ort(ort); let f = this.figuren.get(wer);
    if (!f) { f = neueFigur(wer, this.jahr); this.figuren.set(wer, f); this.szene.add(f.objekt); }
    f.objekt.position.set(...o.p); f.objekt.rotation.y = MathUtils.degToRad(o.dreh ?? 0); f.setz(!!o.sitzt); f.sofort?.();
    this.stehtBei.set(wer, ort); return f;
  }
  entferne(wer: string) { const f = this.figuren.get(wer); if (!f) return; this.szene.remove(f.objekt); f.entsorgen?.(); this.figuren.delete(wer); this.schaut.delete(wer); this.stehtBei.delete(wer); if (this.zuletzt === wer) this.zuletzt = null; }
  protected ort(name: string): Ort { const o = this.orte[name]; if (!o) { console.warn('Ort fehlt:', name); return Object.values(this.orte)[0] ?? { p: [0, 0, 0] }; } return o; }
  protected wo(wer: string) { return this.stehtBei.get(wer); }
  /** Weltposition des Kopfes; für die Spielerin selbst die Kamera */
  kopfVon(wer: string, ziel = new Vector3()): Vector3 { const f = this.figuren.get(wer); if (!f) return ziel.copy(this.kamera.position); f.kopf.getWorldPosition(ziel); ziel.y += AUGEN; return ziel; }

  /** Figur schaut dauerhaft auf eine andere Figur, auf 'wiebke' (Kamera), auf einen Weltpunkt oder (null) in die Gegend */
  schau(wer: string, ziel: string | Vector3 | null) { const f = this.figuren.get(wer); if (!f) return; if (typeof ziel === 'string') { this.schaut.set(wer, ziel); f.blick(this.kopfVon(ziel)); } else { this.schaut.delete(wer); f.blick(ziel); } }
  private schaut = new Map<string, string>();

  private async gang(wer: string, nach: string, tempo?: number) {
    const f = this.figuren.get(wer)!, von = this.stehtBei.get(wer) ?? '', o = this.ort(nach);
    if (this.orte[von]?.sitzt) { f.setz(false); await this.bew.warte(0.5); }
    const zwischen = this.wege[`${von}>${nach}`] ?? this.wege[`${nach}>${von}`]?.slice().reverse() ?? [];
    this.stehtBei.set(wer, nach); this.schau(wer, null);
    for (const p of [...zwischen, o.p]) await f.gehe(new Vector3(...p), tempo);
    const a = f.objekt.rotation.y; let d = MathUtils.degToRad(o.dreh ?? 0) - a; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) > 0.02) await this.bew.tween(0.25 + Math.abs(d) * 0.16, (v) => { f.objekt.rotation.y = a + d * v; });
    if (o.sitzt) { f.setz(true); await this.bew.warte(0.6); }
  }
  async kommt(wer: string, ort?: string, tempo?: number): Promise<void> {
    if (this.ich.has(wer)) return;
    const ziel = ort ?? Object.keys(this.orte).find((k) => k !== this.eingang) ?? this.eingang;
    if (!this.figuren.has(wer)) this.stelle(wer, this.eingang);
    if (this.stehtBei.get(wer) === ziel) return;
    await this.gang(wer, ziel, tempo);
  }
  async geht(wer: string, wohin?: string, tempo?: number): Promise<void> {
    if (!this.figuren.has(wer)) return;
    const aus = this.ausgang ?? this.eingang, ziel = wohin ?? aus;
    await this.gang(wer, ziel, tempo);
    if (ziel === aus || !this.orte[ziel]) this.entferne(wer);
  }
  geste(wer: string, g: string): void {
    if (this.ich.has(wer)) { this.eigeneGeste(g); return; }
    this.figuren.get(wer)?.geste(g);
  }
  /** Die Spielerin selbst nickt/zuckt: das macht die Kamera */
  protected eigeneGeste(g: string) {
    if (this.welt.wenigerBewegung) return;
    const k = this.kameraZusatz;
    if (g === 'nicken') void this.bew.tween(0.9, (v) => { k.neig = -Math.sin(v * Math.PI * 2) * 0.035 * (1 - v * 0.5); }, K.linear).then(() => { k.neig = 0; });
    else if (g === 'schuetteln') void this.bew.tween(0.9, (v) => { k.roll = Math.sin(v * Math.PI * 4) * 0.012 * (1 - v); }, K.linear).then(() => { k.roll = 0; });
    else void this.bew.tween(1.1, (v) => { k.hoch = Math.sin(v * Math.PI) * 0.03; }, K.linear).then(() => { k.hoch = 0; });
  }
  /** Eine sprechende Figur, die noch nicht auf der Bühne ist. Überschreibbar. */
  protected ruf(wer: string) { const frei = Object.entries(this.orte).find(([n]) => n !== this.eingang && n !== this.ausgang && ![...this.stehtBei.values()].includes(n)); this.stelle(wer, frei?.[0] ?? this.eingang); }

  // ───────── Sprechen ─────────
  async sag(wer: string, text: string, o: { dauer?: number; geste?: string; blick?: string } = {}): Promise<void> {
    const selbst = this.ich.has(wer);
    if (!selbst && !this.figuren.has(wer)) this.ruf(wer);
    const f = this.figuren.get(wer);
    // Gegenüber: genannt, sonst wer zuletzt sprach, sonst die Spielerin
    const gegen = o.blick ?? (this.zuletzt && this.zuletzt !== wer ? this.zuletzt : 'wiebke');
    this.schau(wer, gegen);
    if (o.geste) this.geste(wer, o.geste);
    let i = 0;
    for (const n of this.figuren.keys()) if (n !== wer) void this.bew.warte(0.12 + 0.17 * i++).then(() => this.schau(n, wer));
    this.zuletzt = wer;
    f?.sprich(true);
    let still = false; const ruhe = () => { if (!still) { still = true; f?.sprich(false); } };
    void this.bew.warte(0.35 + text.length * 0.034).then(ruhe);
    await this.welt.ui.sprich(rufname(wer), text, f ? { objekt: f.objekt, kamera: this.kamera } : undefined, { dauer: o.dauer, stimme: wer });
    ruhe();
    await this.bew.warte(0.12);
  }
  warte(sek: number) { return this.bew.warte(sek); }

  // ───────── Kamera ─────────
  /** sofort auf einen Ausschnitt springen */
  schnitt(name: string) { const a = this.ausschnitte[name]; if (!a) { console.warn('Ausschnitt fehlt:', name); return; } this.fahrt++; this.kp.set(...a.p); this.kz.set(...a.z); this.kf = a.fov ?? 32; this.linse(); }
  async blick(name: string, sek = 1.8): Promise<void> {
    const a = this.ausschnitte[name]; if (!a) { console.warn('Ausschnitt fehlt:', name); return; }
    if (this.welt.wenigerBewegung) { this.schnitt(name); return this.bew.warte(0.4); }
    const nr = ++this.fahrt, p0 = this.kp.clone(), z0 = this.kz.clone(), f0 = this.kf, p1 = new Vector3(...a.p), z1 = new Vector3(...a.z);
    await this.bew.tween(sek, (v) => { if (nr !== this.fahrt) return; this.kp.lerpVectors(p0, p1, v); this.kz.lerpVectors(z0, z1, v); this.kf = misch(f0, a.fov ?? 32, v); this.linse(); }, (t) => t * t * t * (t * (t * 6 - 15) + 10));
  }
  private linse() {
    // schmale Fenster: Bildbreite von 16:10 halten
    const a = this.kamera.aspect, soll = 1.6; const h = Math.tan(MathUtils.degToRad(this.kf) / 2) * (a < soll ? soll / a : 1);
    this.kamera.fov = MathUtils.radToDeg(Math.atan(h)) * 2; this.kamera.updateProjectionMatrix();
  }
  groesse(b: number, h: number) { this.kamera.aspect = b / h; this.linse(); }

  tick(dt: number, zeit: number): void {
    for (const [w, z] of this.schaut) this.figuren.get(w)?.blick(this.kopfVon(z, this.z2));
    for (const f of this.figuren.values()) f.tick(dt, zeit);
    const ruhig = this.welt.wenigerBewegung, n = this.welt.eingabe.ndc, f = 1 - Math.exp(-dt * 2.2);
    this.zeigerX += ((Math.abs(n.x) > 1 ? 0 : n.x) - this.zeigerX) * f; this.zeigerY += ((Math.abs(n.y) > 1 ? 0 : n.y) - this.zeigerY) * f;
    const a = ruhig ? 0 : this.atem, w = this.kp.distanceTo(this.kz), k = this.kameraZusatz;
    this.kamera.position.copy(this.kp);
    this.kamera.position.x += a * w * (Math.sin(zeit * 0.37) * 0.0022 + this.zeigerX * 0.011);
    this.kamera.position.y += a * w * (Math.sin(zeit * 0.83) * 0.0022 + this.zeigerY * 0.006) + k.hoch;
    this.kamera.lookAt(this.z2.copy(this.kz));
    this.kamera.rotateX(k.neig); this.kamera.rotateZ(k.roll);
  }

  // ───────── Helfer für Handgriffe ─────────
  /** Wartet, bis die Spielerin ein Ding anklickt (oder Leertaste/Eingabe drückt). */
  klickAuf(objekt: Object3D, name: string, o: { hinweis?: string; drueber?: (an: boolean) => void; cursor?: string } = {}): Promise<void> {
    const e = this.welt.eingabe; if (o.hinweis) this.welt.ui.hinweis(o.hinweis);
    return new Promise((ok) => {
      const fertig = () => { ab(); weg(); if (o.hinweis) this.welt.ui.hinweis(null); o.drueber?.(false); ok(); };
      const ab = e.greifbar({ objekt, name, cursor: o.cursor ?? 'klick', drueber: o.drueber, klick: fertig });
      const weg = e.taste((c) => { if (c === 'Space' || c === 'Enter') fertig(); });
    });
  }
}
