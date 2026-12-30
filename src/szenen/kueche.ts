/**
 * KÄTHES KÜCHE, derselbe Abend. Die gelbe Platte ist leer. Unter dem Messer druckt sie zurück:
 * erste Scheibe nur auf dem Brot, zweite die Lampe, dritte das ganze Zimmer.
 */
import { AmbientLight, BoxGeometry, type Bone, CircleGeometry, Color, DirectionalLight, Group, type Mesh, type MeshLambertMaterial, type Object3D, Plane, PlaneGeometry, PointLight, SphereGeometry, SpotLight, Vector3 } from 'three';
import type { KuecheBild } from '../drehbuch/buehnenbild';
import type { Szene } from '../kern/szene';
import { Feder, K, klemm, misch, wuerfel } from '../kern/bewegung';
import { tinte } from '../kern/farben';
import { hatModell, modell } from '../modelle/modelle';
import { BREIT, Brotscheibe, DICK, FAECHER, KLINGE, TIEF } from './land/brot';
import { band, deck, Halter, kasten, leinwand, netz, Papier, rolle, schleife, schnur, schriften } from './land/kram';
import { SprechSzeneBasis } from './land/sprechszene';

const TISCH = 0.75, v3 = new Vector3(), w3 = new Vector3();
const VOLL = 2.7e-7; // m³ je Klingenfach bei vollem Messer
const farbe = (o: Object3D) => ((o as Mesh).material as MeshLambertMaterial).color;

export default class Kueche extends SprechSzeneBasis implements KuecheBild {
  private tasten = new Halter(); private laeuft: ((dt: number, zeit: number) => void)[] = [];
  private lampe = new Group(); private birne!: Mesh; private weiss!: PointLight; private gelb!: PointLight; private gelbVorn!: DirectionalLight; private pendel = new Feder(0, 0, 9, 0.5);
  private gelbZiel = 0; private gelbFest = 0;
  private butter = new Group(); private butterNetz!: Mesh; private messer = new Group(); private klecks!: Mesh; private paket = new Group(); private brett!: Object3D;
  private scheiben: Brotscheibe[] = []; private teller: Object3D[] = []; private esser: { wer: string; hand: number; ziel: number; kaut: number }[] = [];
  private ruheMesser = new Vector3(0.27, TISCH + 0.02, 0.33); private tuerAuf = 0; private tuerG = new Group(); private gestrichen = false;

  async bauen() {
    await schriften(); this.welt.druck.u.uPlatteY.value = 0;
    this.zimmer(); this.gedeck(); this.licht();
    this.orte = { kaethe: { p: [-1.1, 0, -0.24], dreh: 8, sitzt: true }, draussen: { p: [1.36, 0, -2.6], dreh: 0 }, tuer: { p: [1.3, 0, -1.12], dreh: -18 }, stuhl: { p: [0.52, 0, -0.7], dreh: -8, sitzt: true } };
    this.eingang = 'draussen'; this.wege = { 'tuer>stuhl': [[0.95, 0, -0.98]] };
    this.ausschnitte = {
      tisch: { p: [0.02, 1.36, 2.3], z: [-0.12, 0.93, -0.4], fov: 38 },
      paket: { p: [0.0, 1.3, 0.78], z: [0, 0.84, 0.0], fov: 44 },
      brot1: { p: [0.03, 1.2, 0.72], z: [0.03, 0.78, 0.2], fov: 38 },
      brot2: { p: [-0.03, 1.2, 0.84], z: [-0.08, 0.97, 0.0], fov: 54 },
      brot3: { p: [-0.05, 1.18, 0.96], z: [-0.17, 0.99, -0.1], fov: 58 },
      alle: { p: [-0.02, 1.27, 2.2], z: [-0.12, 0.95, -0.4], fov: 38 },
    };
    this.schnitt('tisch'); this.stelle('kaethe_1999', 'kaethe'); this.esser.push({ wer: 'kaethe_1999', hand: 0, ziel: 0, kaut: 0 });
  }

  // ───────────────────────── Zimmer ─────────────────────────
  private zimmer() {
    const s = this.szene, H = 2.5, papier = tinte(0);
    const tapete = leinwand(256, 256, (g) => { g.fillStyle = deck(1); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 64 + (y % 2) * 32 + 16, Y = y * 64 + 32; g.beginPath(); for (let k = 0; k < 5; k++) { const w = (k / 5) * 6.283; g.moveTo(X + Math.cos(w) * 7 + 4, Y + Math.sin(w) * 7); g.arc(X + Math.cos(w) * 7, Y + Math.sin(w) * 7, 3.6, 0, 7); } g.fill(); g.fillRect(X - 1, Y + 12, 2, 12); } }, true);
    const wand = (b: number, h: number, x: number, y: number, z: number, dreh = 0) => { const t = tapete.clone(); t.repeat.set(b / 0.62, h / 0.62); t.offset.set(x / 0.62, y / 0.62); const m = netz(new PlaneGeometry(b, h), { karte: t, linie: 0.2 }, [x, y, z]); m.rotation.y = dreh; m.castShadow = false; s.add(m); return m; };
    // Rückwand z=-1.6 mit Fenster (-.62..  .3) und Türöffnung (.78..1.55)
    const F = [-0.67, 0.45, 1.04, 2.2], T = [0.98, 1.72, 2.04];
    wand(F[0] + 2.2, H, (F[0] - 2.2) / 2, H / 2, -1.6); wand(F[1] - F[0], F[2], (F[0] + F[1]) / 2, F[2] / 2, -1.6); wand(F[1] - F[0], H - F[3], (F[0] + F[1]) / 2, (H + F[3]) / 2, -1.6); wand(T[0] - F[1], H, (T[0] + F[1]) / 2, H / 2, -1.6); wand(T[1] - T[0], H - T[2], (T[0] + T[1]) / 2, (H + T[2]) / 2, -1.6); wand(2.2 - T[1], H, (2.2 + T[1]) / 2, H / 2, -1.6);
    wand(4, H, -2.2, H / 2, 0.4, Math.PI / 2); wand(4, H, 2.2, H / 2, 0.4, -Math.PI / 2);
    s.add(kasten(4.4, 0.03, 0.02, { farbe: tinte(1), linie: 0.3 }, [0, 0, -1.59]));
    const decke = netz(new PlaneGeometry(4.6, 4.2), { farbe: papier, linie: 0.12 }, [0, H, 0.4]); decke.rotation.x = Math.PI / 2; decke.castShadow = false; s.add(decke);
    const lino = leinwand(256, 256, (g) => { g.fillStyle = deck(1); g.fillRect(0, 0, 256, 256); g.fillStyle = deck(0); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.save(); g.translate(x * 128 + 64, y * 128 + 64); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); } }, true); lino.repeat.set(9, 8);
    const boden = netz(new PlaneGeometry(4.6, 4.2), { karte: lino, linie: 0.46 }, [0, 0, 0.4]); boden.rotation.x = -Math.PI / 2; s.add(boden);
    // Fenster zur Nacht: Kirchturm, Mond, ein erleuchtetes Fenster
    const nacht = netz(new PlaneGeometry(3.6, 2.7), { karte: leinwand(1024, 768, (g) => {
      g.fillStyle = deck(1); g.fillRect(0, 0, 1024, 768); g.fillStyle = deck(0); g.beginPath(); g.arc(605, 205, 36, 0, 7); g.fill(); g.fillStyle = deck(1); g.beginPath(); g.arc(590, 197, 33, 0, 7); g.fill();
      g.fillStyle = deck(0); for (const [x, y] of [[470, 190], [520, 290], [660, 300], [410, 270], [560, 130], [380, 170]]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
      g.strokeStyle = deck(0); g.lineWidth = 4; g.beginPath(); g.moveTo(430, 520); g.lineTo(430, 330); g.lineTo(455, 215); g.lineTo(480, 330); g.lineTo(480, 520); g.moveTo(480, 420); g.lineTo(560, 385); g.lineTo(640, 420); g.lineTo(640, 520); g.moveTo(455, 215); g.lineTo(455, 190); g.moveTo(446, 199); g.lineTo(464, 199); g.stroke(); g.fillRect(448, 350, 14, 24); g.fillRect(590, 450, 15, 20);
    }), leuchtet: true, linie: 0.05 }, [-0.1, 1.55, -2.6], false); s.add(nacht);
    const fe = modell('kuechenfenster', [0.9, 0.9, 0.1]); if (fe.userData.platzhalter) { fe.clear(); const b = F[1] - F[0], h = F[3] - F[2]; for (const [bb, hh, x, y] of [[b + 0.1, 0.05, 0, -0.02], [b + 0.1, 0.05, 0, h - 0.02], [0.05, h, -b / 2, 0], [0.05, h, b / 2, 0], [0.035, h, 0, 0], [b, 0.028, 0, h * 0.66]]) fe.add(kasten(bb, hh, 0.06, { farbe: papier, linie: 0.55 }, [x, y, 0])); fe.add(kasten(b + 0.2, 0.03, 0.18, { farbe: papier, linie: 0.57 }, [0, -0.05, 0.06])); }
    fe.position.set((F[0] + F[1]) / 2, fe.userData.platzhalter ? F[2] : F[2] - 0.04, -1.56); s.add(fe);
    // Tür
    this.tuerG.position.set(T[0], 0, -1.6); const tb = T[1] - T[0]; this.tuerG.add(kasten(tb, T[2], 0.04, { farbe: tinte(1), linie: 0.35 }, [tb / 2, 0, 0]), kasten(tb - 0.24, 0.62, 0.012, { farbe: tinte(1), linie: 0.6 }, [tb / 2, 1.2, 0.022]), kasten(tb - 0.24, 0.72, 0.012, { farbe: tinte(1), linie: 0.6 }, [tb / 2, 0.24, 0.022]), rolle(0.018, 0.05, papier, [tb - 0.07, 1.02, 0.03])); s.add(this.tuerG);
    for (const x of T.slice(0, 2)) s.add(kasten(0.07, T[2] + 0.05, 0.05, { farbe: papier, linie: 0.58 }, [x, 0, -1.58])); s.add(kasten(tb + 0.07, 0.07, 0.05, { farbe: papier, linie: 0.58 }, [(T[0] + T[1]) / 2, T[2], -1.58]));
    // Haken: Erwins Hut hängt noch da. Daneben, angepinnt, zwei Nummern.
    const hut = new Group(); hut.add(rolle(0.13, 0.012, tinte(1), [0, 0, 0], 0.13), rolle(0.082, 0.1, tinte(1), [0, 0.01, 0], 0.07), rolle(0.0835, 0.022, tinte(0), [0, 0.012, 0], 0.082)); hut.rotation.x = Math.PI / 2 - 0.25; hut.position.set(1.95, 1.62, -1.52); s.add(hut); s.add(kasten(0.02, 0.05, 0.05, tinte(1), [1.95, 1.64, -1.58]));
    for (const [n, x, d] of [['10', 0.735, 0.05], ['11', 0.855, -0.07]] as const) { const k = netz(new PlaneGeometry(0.1, 0.13), { karte: leinwand(200, 260, (g) => { g.fillStyle = deck(1); g.textAlign = 'center'; g.font = '120px Caprasimo'; g.fillText(n, 100, 165); g.font = '500 22px "Jost Variable"'; g.fillText('MS GOLDBUTT', 100, 50); g.fillRect(20, 200, 160, 4); g.beginPath(); g.arc(100, 14, 7, 0, 7); g.fill(); }), linie: 0.83 }, [x, 1.38, -1.585], false); k.rotation.z = d; s.add(k); }
    // Büfett links mit Tellern
    const bu = new Group(); bu.position.set(-1.5, 0, -1.36); bu.add(kasten(1.05, 0.88, 0.42, { farbe: tinte(1), linie: 0.27 }), kasten(1.1, 0.035, 0.46, { farbe: papier, linie: 0.16 }, [0, 0.88, 0]), kasten(1.0, 0.03, 0.2, { farbe: papier, linie: 0.16 }, [0, 1.36, -0.1])); for (let i = 0; i < 4; i++) { const t = rolle(0.095, 0.012, { farbe: papier, linie: 0.2 + i * 0.13 }, [-0.36 + i * 0.235, 1.48, -0.12], 0.1); t.rotation.x = Math.PI / 2 - 0.18; bu.add(t); const r = rolle(0.06, 0.014, { farbe: tinte(0.95), linie: 0.7 }, [-0.36 + i * 0.235, 1.48, -0.119], 0.062); r.rotation.x = Math.PI / 2 - 0.18; bu.add(r); const m = rolle(0.053, 0.016, { farbe: papier, linie: 0.6 }, [-0.36 + i * 0.235, 1.48, -0.118]); m.rotation.x = Math.PI / 2 - 0.18; bu.add(m); }
    const radio = modell('radio', [0.45, 0.28, 0.2], tinte(0)); radio.position.set(0.18, 0.915, 0.02); radio.scale.setScalar(0.85); bu.add(radio); s.add(bu);
    const dazu = (n: string, x: number, y: number, z: number, d = 0) => { if (!hatModell(n)) return null; const o = modell(n); o.position.set(x, y, z); o.rotation.y = d; s.add(o); return o; };
    if (dazu('kuechenbuffet', -1.52, 0, -1.36)) { bu.removeFromParent(); const ra = dazu('radio', -1.5, 0.92, -1.3, 0.2); ra?.scale.setScalar(0.8); }
    dazu('foto', 0.79, 1.62, -1.585); const uhr = dazu('kuechenuhr', 1.35, 2.13, -1.57); if (uhr) { const st = uhr.getObjectByName('stundenzeiger'), mi = uhr.getObjectByName('minutenzeiger'); if (st && mi) { st.rotation.z = -(8.7 / 12) * Math.PI * 2; mi.rotation.z = -(42 / 60) * Math.PI * 2; } } if (dazu('herd', 1.85, 0, 0.1, -Math.PI / 2)) dazu('kessel', 1.85, 0.9, 0.0, 0.6);
    // Krücke am Büfett
    const kr = new Group(); kr.position.set(-0.86, 0, -1.1); kr.rotation.z = 0.12; kr.rotation.x = -0.1; kr.add(rolle(0.011, 0.95, papier), rolle(0.015, 0.03, tinte(1)), kasten(0.03, 0.03, 0.13, tinte(1), [0, 0.95, 0.04]), kasten(0.025, 0.2, 0.012, papier, [0, 0.97, -0.02])); s.add(kr);
  }

  private gedeck() {
    const s = this.szene, papier = tinte(0);
    const tisch = modell('tisch', [1.6, 0.75, 0.9]); if (tisch.userData.platzhalter) { tisch.clear(); tisch.add(kasten(1.6, 0.04, 0.9, { farbe: papier, linie: 0.24 }, [0, 0.71, 0])); for (const x of [-0.72, 0.72]) for (const z of [-0.37, 0.37]) tisch.add(kasten(0.06, 0.71, 0.06, tinte(1), [x, 0, z])); } s.add(tisch);
    // Wachstuch mit Karo: gibt der hellen Butter einen dunklen Grund
    const tuch = leinwand(128, 128, (g) => { g.fillStyle = deck(1); g.fillRect(0, 0, 128, 128); g.fillStyle = deck(0); g.fillRect(0, 60, 128, 5); g.fillRect(60, 0, 5, 128); }, true); tuch.repeat.set(12, 6.75);
    if (!hatModell('tisch')) {
    const decke = netz(new PlaneGeometry(1.62, 0.92), { karte: tuch, linie: 0.24, schatten: 0.4 }, [0, TISCH + 0.0015, 0]); decke.rotation.x = -Math.PI / 2; decke.castShadow = false; s.add(decke);
    for (const [b, x, z, d] of [[1.62, 0, 0.46, 0], [0.92, -0.81, 0, -Math.PI / 2], [0.92, 0.81, 0, Math.PI / 2]] as const) { const t = tuch.clone(); t.repeat.set(b / 0.135, 1.2); const k = netz(new PlaneGeometry(b, 0.16), { karte: t, linie: 0.24, doppelt: true, schatten: 0.4 }, [x, TISCH - 0.078, z]); k.rotation.y = d; s.add(k); }
    }
    const st = (x: number, z: number, d: number) => { const g = modell('stuhl', [0.44, 0.9, 0.44], tinte(1)); if (g.userData.platzhalter) { g.clear(); g.add(kasten(0.42, 0.035, 0.42, { farbe: tinte(1), linie: 0.4 }, [0, 0.42, 0])); for (const X of [-0.18, 0.18]) for (const Z of [-0.18, 0.18]) g.add(kasten(0.035, Z < 0 ? 0.92 : 0.42, 0.035, { farbe: tinte(1), linie: 0.4 }, [X, 0, Z])); for (const y of [0.6, 0.72, 0.84]) g.add(kasten(0.4, 0.06, 0.02, { farbe: tinte(1), linie: 0.4 }, [0, y, -0.18])); } g.position.set(x, 0, z); g.rotation.y = d; s.add(g); return g; };
    st(-1.1, -0.27, 0.14); st(0.52, -0.72, -0.14);
    const hocker = new Group(); hocker.position.set(-0.98, 0, 0.42); hocker.rotation.y = 0.14; hocker.add(kasten(0.34, 0.04, 0.3, { farbe: tinte(1), linie: 0.4 }, [0, 0.34, 0]), kasten(0.3, 0.07, 0.26, { karte: leinwand(64, 64, (g) => { g.fillStyle = deck(1); for (let i = 0; i < 4; i++) g.fillRect(i * 16, 0, 7, 64); }), linie: 0.7 }, [0, 0.38, 0], 0.03)); for (const x of [-0.13, 0.13]) for (const z of [-0.11, 0.11]) hocker.add(rolle(0.015, 0.34, tinte(1), [x, 0, z])); s.add(hocker);
    // Teller, Tassen, Kanne, Brotlaib
    for (const [x, z] of [[-0.56, -0.06], [0.44, -0.24], [-0.36, 0.24]]) { const t = modell('teller', [0.22, 0.02, 0.22], papier); if (t.userData.platzhalter) { t.clear(); t.add(rolle(0.075, 0.012, { farbe: papier, linie: 0.5 }, [0, 0, 0], 0.12, 40), rolle(0.112, 0.001, { farbe: tinte(1), linie: 0.9 }, [0, 0.0122, 0], 0.112, 40), rolle(0.107, 0.0012, { farbe: papier, linie: 0.5 }, [0, 0.0124, 0], 0.107, 40)); } t.position.set(x, TISCH + 0.002, z); s.add(t); this.teller.push(t); }
    for (const [x, z, d] of [[-0.34, -0.2, 2.4], [0.24, -0.34, 0.4], [-0.58, 0.32, 1]]) { const t = modell('tasse', [0.09, 0.08, 0.09], papier); if (t.userData.platzhalter) { t.clear(); t.add(rolle(0.03, 0.075, { farbe: papier, linie: 0.36 }, [0, 0, 0], 0.042)); } t.position.set(x, TISCH + 0.002, z); t.rotation.y = d; s.add(t); }
    const kanne = modell('kanne', [0.24, 0.24, 0.15], tinte(1)); kanne.position.set(-0.08, TISCH + 0.002, -0.27); kanne.rotation.y = 0.5; s.add(kanne);
    const laib = modell('brot', [0.28, 0.13, 0.15], tinte(0.4, 0, 0.9)); laib.position.set(0.62, TISCH + 0.002, 0.08); laib.rotation.y = -0.7; s.add(laib);
    // Brett in der Mitte vorn: hier wird gestrichen
    this.brett = new Group(); if (hatModell('brett')) this.brett.add(modell('brett')); else this.brett.add(kasten(0.27, 0.016, 0.2, { karte: leinwand(512, 380, (g) => { g.strokeStyle = deck(0.5); g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 16 + i * 32); g.bezierCurveTo(170, i * 32, 340, 34 + i * 31, 512, 14 + i * 32); g.stroke(); } }), linie: 0.31 }, [0, 0, 0], 0.006)); this.brett.position.set(0, TISCH + 0.002, 0.24); this.brett.rotation.y = 0.0; s.add(this.brett);
    // Messer: Klinge Richtung -Z, hier mit eigener Hülle, Ursprung = Klingenmitte
    const me = modell('messer', [0.02, 0.015, 0.22], tinte(0.1)); if (me.userData.platzhalter) { me.clear(); me.add(kasten(0.02, 0.0022, 0.115, { farbe: papier, linie: 0.48 }, [0, 0, -0.125], 0.001), rolle(0.0095, 0.004, tinte(1))); const g = kasten(0.017, 0.013, 0.1, { farbe: tinte(1), linie: 0.52 }, [0, -0.005, -0.012], 0.006); me.add(g); me.position.z = 0.12; } else me.position.z = 0.125;
    const kipp = new Group(); kipp.name = 'kipp'; kipp.add(me); this.messer.add(kipp);
    this.klecks = netz(new SphereGeometry(1, 20, 12), { farbe: papier, linie: 0.78 }); this.klecks.scale.setScalar(0.0001); kipp.add(this.klecks);
    this.messer.position.copy(this.ruheMesser); this.messer.rotation.y = 0.5; s.add(this.messer);
    // Lampe über dem Tisch
    const la = modell('kuechenlampe', [0.42, 0.26, 0.42], tinte(1)); if (la.userData.platzhalter) { la.clear(); const sch = rolle(0.21, 0.17, { farbe: tinte(1), linie: 0.44, doppelt: true }, [0, -0.24, 0], 0.07, 36); la.add(sch, rolle(0.03, 0.08, papier, [0, -0.08, 0], 0.02)); }
    this.lampe.position.set(0.02, 2.5, -0.12); this.lampe.add(schnur([0, 0, 0, 0, -0.3, 0, 0, -0.52, 0], 0.004, tinte(1))); la.position.y = la.userData.platzhalter ? -0.6 : -0.52; this.lampe.add(la);
    this.birne = netz(new CircleGeometry(0.17, 32), { farbe: papier, leuchtet: true, doppelt: true, linie: 0.66 }, [0, hatModell('kuechenlampe') ? -0.52 - 0.5 : -0.845, 0], false); this.birne.rotation.x = Math.PI / 2; this.lampe.add(this.birne); s.add(this.lampe);
  }
  private licht() {
    const s = this.szene; this.weiss = new PointLight(new Color(1, 0, 0), 2.6, 7, 1.1); this.weiss.position.set(0.02, 1.42, -0.12);
    const kegel = new SpotLight(new Color(1, 0, 0), 4.2, 6, 1.3, 0.35, 1.3); kegel.position.set(0.02, 1.44, -0.12); kegel.target.position.set(0.02, 0, -0.12); kegel.castShadow = true; kegel.shadow.mapSize.set(2048, 2048); kegel.shadow.bias = -0.0008; kegel.shadow.normalBias = 0.01; kegel.shadow.camera.near = 0.1; s.add(kegel, kegel.target); this.lampe.traverse((o) => { o.castShadow = false; });
    this.gelb = new PointLight(new Color(0, 1, 0), 0, 8, 1.1); this.gelb.position.set(0.02, 1.42, 0.0);
    this.gelbVorn = new DirectionalLight(new Color(0, 1, 0), 0); this.gelbVorn.position.set(0.1, 1.9, 2.5); s.add(this.gelbVorn);
    const vorn = new DirectionalLight(new Color(1, 0, 0), 0.75); vorn.position.set(0.4, 1.6, 3); s.add(this.weiss, this.gelb, vorn, new AmbientLight(new Color(1, 0, 0), 0.62));
  }

  tick(dt: number, zeit: number) {
    super.tick(dt, zeit); for (const f of [...this.laeuft]) f(dt, zeit);
    const ruhig = this.welt.wenigerBewegung; this.lampe.rotation.z = ruhig ? 0 : this.pendel.tick(dt) + Math.sin(zeit * 0.9) * 0.004;
    this.gelb.intensity += (this.gelbZiel - this.gelb.intensity) * (1 - Math.exp(-dt * 1.6)); this.gelbVorn.intensity = klemm((this.gelb.intensity - 0.9) / 2) * 0.75; farbe(this.birne).g = klemm(this.gelb.intensity / 0.5);
    this.tuerG.rotation.y = -this.tuerAuf * 1.35;
    // Käthes Bein liegt hoch; Hände führen das Brot zum Mund
    const kn = (o: Object3D, n: string) => o.getObjectByName(n) as Bone | undefined;
    const kae = this.figuren.get('kaethe_1999'); if (kae) { const b = kn(kae.objekt, 'beinL'), sch = kn(kae.objekt, 'schienL'), f = kn(kae.objekt, 'fussL'); if (b && sch) { b.rotation.x = -1.42; sch.rotation.x = 0.12; if (f) f.rotation.x = -0.35; } }
    for (const e of this.esser) { const f = this.figuren.get(e.wer); if (!f) continue; e.hand += (e.ziel - e.hand) * (1 - Math.exp(-dt * 4.2)); e.kaut = Math.max(0, e.kaut - dt); const q = klemm(e.hand); if (q > 0.002) { const a = kn(f.objekt, 'armR'), u = kn(f.objekt, 'unterR'); if (a && u) { a.rotation.x = misch(a.rotation.x, -0.95, q); a.rotation.z = misch(a.rotation.z, 0.12, q); u.rotation.x = misch(u.rotation.x, -1.55, q); u.rotation.z = misch(u.rotation.z, 0.5, q); } f.kopf.rotation.x += q * 0.1; } const k = e.kaut > 0 && !ruhig ? Math.sin(zeit * 9.5) * Math.min(1, e.kaut) : 0; f.kopf.scale.y = 1 + k * 0.013; f.kopf.scale.x *= 1 - k * 0.009; }
  }
  async kommt(wer: string, ort = 'tuer', tempo?: number) {
    const neu = !this.figuren.has(wer) && !this.ich.has(wer);
    if (neu) { this.welt.ton.spiel('klick', { tonhoehe: 0.7, laut: 0.5 }); void this.bew.tween(0.8, (v) => { this.tuerAuf = v; }, K.raus).then(() => this.bew.warte(1.6)).then(() => this.bew.tween(1.1, (v) => { this.tuerAuf = 1 - v; })); this.schau('kaethe_1999', new Vector3(1.15, 1.3, -1.4)); await this.bew.warte(0.35); }
    await super.kommt(wer, ort, tempo ?? 0.6); if (neu) { this.schau(wer, 'kaethe_1999'); this.esser.push({ wer, hand: 0, ziel: 0, kaut: 0 }); }
  }

  // ───────────────────────── Auspacken ─────────────────────────
  async auspacken(): Promise<void> {
    const { ton, ui, eingabe: e } = this.welt, s = this.szene, B = 0.15, H = 0.066, T = 0.1; await this.blick('paket', 1.8);
    const pap = new Papier(B, H, T, leinwand(512, 512, (g) => { g.fillStyle = deck(1); for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { g.save(); g.translate(x * 86 + (y % 2) * 43 + 20, y * 86 + 40); g.beginPath(); g.moveTo(-18, 4); g.lineTo(18, 4); g.lineTo(12, 13); g.lineTo(-12, 13); g.fill(); g.fillRect(-7, -5, 14, 7); g.restore(); } })).zu(1);
    const bd = band(B + 0.006, H + 0.004, T + 0.006), sl = schleife(); sl.position.y = H + 0.006; sl.scale.setScalar(1.5); this.paket.add(pap.gruppe, bd, sl); s.add(this.paket);
    this.butterNetz = kasten(B - 0.006, H - 0.003, T - 0.006, { farbe: tinte(0), linie: 0.78 }, [0, 0.0015, 0], 0.006); this.butter.add(this.butterNetz); for (let i = 1; i < 4; i++) this.butter.add(kasten(0.0012, 0.0006, T - 0.02, { farbe: tinte(0.8), linie: 0.8 }, [-B / 2 + (i * B) / 4, H - 0.0018, 0], 0.0002)); this.paket.add(this.butter);
    const von = new Vector3(0.12, TISCH + 0.05, 0.85), nach = new Vector3(0, TISCH + 0.003, 0.13); ton.spiel('papier', { laut: 0.6 }); void this.bew.tween(0.8, (v) => { this.brett.position.x = -v * 0.0; this.brett.visible = false; }); this.brett.visible = false;
    await this.bew.tween(0.95, (v) => { this.paket.position.lerpVectors(von, nach, v); this.paket.rotation.y = 0.5 - v * 0.32; }, K.raus); ton.spiel('ablegen', { tonhoehe: 0.8 }); for (const w of this.figuren.keys()) this.schau(w, nach.clone());
    // Band: am losen Ende ziehen, die Schleife gibt nach
    ui.hinweis('Zieh die Schleife auf'); const eb = new Plane(new Vector3(0, 1, 0), -(TISCH + H)); let z = 0, ziel = 0;
    await new Promise<void>((ok) => {
      const st = new Vector3(); let ende = false; const griff = netz(new BoxGeometry(B + 0.03, 0.05, T + 0.03), tinte(0), [0, H + 0.01, 0]); griff.visible = false; this.paket.add(griff);
      const fertig = () => { if (ende) return; ende = true; ab(); weg(); this.paket.remove(griff); ziel = 1; ok(); };
      const ab = e.greifbar({ objekt: griff, name: 'Schleife', cursor: 'greifen', start: (p) => { st.copy(p); ton.spiel('greifen', { laut: 0.5 }); }, zug: () => { const p = e.aufEbene(eb, v3); if (p) { ziel = klemm(p.distanceTo(st) / 0.17); if (ziel > 0.92) { fertig(); } } }, ende: () => { if (ziel > 0.55) fertig(); else ziel = 0; }, klick: fertig });
      const weg = e.taste((c) => { if (c === 'Space' || c === 'Enter') fertig(); });
      const f = (dt: number) => { z += (ziel - z) * (1 - Math.exp(-dt * 10)); sl.scale.set(1.5 * (1 - z * 0.85), 1.5, 1.5 * (1 + z * 0.5)); sl.rotation.y = z * 0.8; if (z > 0.97) this.laeuft = this.laeuft.filter((x) => x !== f); }; this.laeuft.push(f);
    });
    e.gezogen = null; ton.spiel('streichen', { laut: 0.3, tonhoehe: 1.8 }); await this.bew.warte(0.15);
    await this.bew.tween(0.55, (v) => { bd.position.set(v * 0.3, Math.sin(v * Math.PI) * 0.05 - v * H * 0.4, v * 0.12); bd.scale.set(1 + v * 0.2, 1 - v * 0.86, 1 + v * 0.2); bd.rotation.y = v * 1.1; sl.position.set(bd.position.x, H + 0.006 - v * H, bd.position.z); sl.scale.set(0.3 * (1 - v) + 0.001, 1.5 * (1 - v) + 0.001, 0.8 * (1 - v) + 0.001); }, K.raus);
    void this.bew.warte(0.3).then(() => this.bew.tween(0.5, (v) => { bd.position.x = 0.3 + v * 0.7; }, K.rein)).then(() => { bd.visible = false; });
    // Papier auffalten
    ui.hinweis('Falt das Papier auf'); for (const [w, r] of [[[3, 2], 0], [[1], 1], [[0], 2]] as const) await this.auffalten(pap, [...w], r); ui.hinweis(null);
    await this.bew.warte(0.5); for (const w of this.figuren.keys()) this.schau(w, this.paket.position.clone());
    await this.bew.warte(0.7);
    // Papier samt Butter nach rechts, dort bleibt sie liegen; das Brett kommt
    const p0 = this.paket.position.clone(), p1 = new Vector3(0.265, TISCH + 0.003, 0.12), w0 = this.paket.rotation.y; void this.blick('tisch', 1.9);
    await this.bew.tween(1.1, (v) => { this.paket.position.lerpVectors(p0, p1, v); this.paket.rotation.y = misch(w0, -0.32, v); }); this.brett.visible = true; await this.bew.tween(0.5, (v) => { this.brett.position.z = 0.75 - v * 0.51; }, K.raus); ton.spiel('ablegen', { laut: 0.6 });
  }
  private auffalten(p: Papier, welche: number[], runde: number): Promise<void> {
    const e = this.welt.eingabe, ton = this.welt.ton, eb = new Plane(new Vector3(0, 1, 0), -(TISCH + p.h)); let a = 1, ziel = 1, fertig = false; const st = new Vector3();
    return new Promise((ok) => {
      const griff = netz(new BoxGeometry(p.b + 0.05, 0.03, p.t + 0.05), tinte(0), [0, p.h, 0]); griff.visible = false; p.gruppe.add(griff);
      const auf = () => { if (fertig) return; fertig = true; ab(); weg(); p.gruppe.remove(griff); ton.spiel('papier'); const a0 = a; void this.bew.tween(0.5, (v) => welche.forEach((i) => p.falz(i, misch(a0, 0.03 + runde * 0.01, v))), K.raus).then(() => { this.laeuft = this.laeuft.filter((x) => x !== f); ok(); }); };
      const ab = e.greifbar({ objekt: griff, name: 'Papier', cursor: 'greifen', drueber: (an) => { if (!e.gezogen) ziel = an ? 0.93 : 1; }, start: (q) => { st.copy(q); ton.spiel('papier', { laut: 0.3 }); }, zug: () => { const q = e.aufEbene(eb, v3); if (q) ziel = 0.95 - klemm(q.distanceTo(st) / 0.14) * 0.95; if (ziel < 0.12) { e.gezogen = null; auf(); } }, ende: () => { if (ziel < 0.6) auf(); else ziel = 1; }, klick: auf });
      const weg = e.taste((c) => { if (c === 'Space' || c === 'Enter') auf(); });
      const f = (dt: number, zeit: number) => { if (fertig) return; const w = this.welt.wenigerBewegung ? 0 : Math.max(0, Math.sin(zeit * 2.4)) * 0.03; a += (Math.min(ziel, 1 - w) - a) * (1 - Math.exp(-dt * 14)); welche.forEach((i) => p.falz(i, a)); }; this.laeuft.push(f);
    });
  }

  // ───────────────────────── Streichen ─────────────────────────
  async streichen(): Promise<void> {
    if (!this.paket.parent) this.paketFertig(); const { ton, ui, druck, eingabe: e } = this.welt; druck.u.uPlatteY.value = 1; // ab hier kann Gelb drucken, noch tut es nichts
    this.esser.forEach((x) => { x.ziel = 0; }); const wem = ['kaethe_1999', 'vater_sehr_alt', 'wiebke'], bild = ['brot1', 'brot2', 'brot3'];
    const texte = ['Nimm Butter und streich', 'Und eins für den Herrn', 'Und eins für dich'], gib = ['So dick du magst. Dann [klick] auf Käthes Teller', 'Dann [klick] auf Vaters Teller', 'Dann [klick] auf deinen Teller'];
    const profil = new Float32Array(FAECHER), zuf = wuerfel(1999), vorrat = new Float32Array(FAECHER); const riefen = () => { const a = zuf() * 6, b = zuf() * 6; for (let i = 0; i < FAECHER; i++) { const u = i / (FAECHER - 1); profil[i] = klemm(0.5 + 0.33 * Math.sin(u * 27 + a) + 0.22 * Math.sin(u * 11 + b) + (zuf() - 0.5) * 0.25); } }; riefen();
    const brettO = TISCH + (hatModell('brett') ? 0.0225 : 0.018), ebene = new Plane(new Vector3(0, 1, 0), -(brettO + DICK)); const kipp = this.messer.getObjectByName('kipp')!; const ort = new Vector3(0.12, 0, 0.3), soll = ort.clone(), alt = ort.clone(); let hoehe = 0.03, winkel = 0.5, neig = 0, holt = false, zug = false, klang = 0, runde = 0, maus = true, hinw = '', tacho = 0; const lz = e.px.clone();
    const hinweis = (t: string | null) => { const u = t ?? ''; if (u !== hinw) { hinw = u; ui.hinweis(t); } };
    const menge = () => vorrat.reduce((a, b) => a + b, 0) / FAECHER / VOLL;
    let b!: Brotscheibe; let offen = false; let blockHoehe = 1;
    const holen = async () => {
      if (holt) return; holt = true; const zurueck = soll.clone(), bp = this.butter.getWorldPosition(new Vector3()); const oben = TISCH + 0.066 * blockHoehe + 0.006;
      const a = this.messer.position.clone(), w0 = winkel; await this.bew.tween(0.26, (v) => { this.messer.position.lerpVectors(a, w3.set(bp.x + 0.055, oben + 0.012, bp.z + 0.01), v); this.messer.position.y += Math.sin(v * Math.PI) * 0.03; winkel = misch(w0, 0.15, v); });
      ton.spiel('streichen', { laut: 0.5, tonhoehe: 0.8 }); const v0 = Float32Array.from(vorrat); blockHoehe = Math.max(0.45, blockHoehe - 0.035);
      await this.bew.tween(0.42, (v) => { this.messer.position.set(bp.x + 0.055 - v * 0.11, oben - 0.002, bp.z + 0.01); neig = 0.55 * Math.sin(v * Math.PI); for (let i = 0; i < FAECHER; i++) { const u = i / (FAECHER - 1); vorrat[i] = misch(v0[i], VOLL * (0.75 + 0.45 * Math.sin(u * Math.PI)), v); } this.butter.scale.y = misch(this.butter.scale.y, blockHoehe, v); });
      riefen(); const c = this.messer.position.clone(); await this.bew.tween(0.24, (v) => { this.messer.position.lerpVectors(c, w3.set(maus ? c.x - 0.03 : zurueck.x, brettO + DICK + 0.03, maus ? c.z : zurueck.z), v); neig *= 1 - v; });
      ort.copy(this.messer.position); if (!maus) soll.copy(zurueck); hoehe = 0.03; holt = false;
    };
    const schritt = (dt: number, zeit: number) => {
      const bp = this.butter.getWorldPosition(w3);
      if (e.px.distanceToSquared(lz) > 4) { lz.copy(e.px); maus = true; }
      const tx = this.tasten.x, ty = this.tasten.y; if (tx || ty) maus = false;
      if (maus) { const p = Math.abs(e.ndc.x) <= 1 ? e.aufEbene(ebene, v3) : null; if (p) soll.set(klemm(p.x, -0.3, 0.42), 0, klemm(p.z, 0.02, 0.42)); } else { soll.x = klemm(soll.x + tx * dt * 0.2, -0.13, 0.13); soll.z = klemm(soll.z - ty * dt * 0.17, 0.16, 0.33); }
      const presst = offen && !holt && ((maus && zug) || this.tasten.druck);
      if (!holt) {
        const ueberButter = Math.abs(soll.x - bp.x) < 0.085 && Math.abs(soll.z - bp.z) < 0.065; if (ueberButter && presst && menge() < 0.9) { void holen(); return; }
        if (!maus && presst && menge() < 0.06) { void holen(); return; }
        alt.copy(ort); ort.lerp(soll, 1 - Math.exp(-dt * (presst ? 15 : 20))); const vx = ort.x - alt.x, vz = ort.z - alt.z, weg = Math.hypot(vx, vz); tacho = misch(tacho, weg / Math.max(dt, 1e-3), 0.3);
        // Klinge stellt sich quer zum Zug, bleibt aber in der Hand
        if (weg > 0.0004) { let q = Math.atan2(vx, vz) + Math.PI / 2; const mitte = 0.55; while (q > mitte + Math.PI / 2) q -= Math.PI; while (q < mitte - Math.PI / 2) q += Math.PI; winkel += (klemm(q, mitte - 0.95, mitte + 0.95) - winkel) * (1 - Math.exp(-dt * (presst ? 9 : 4))); }
        const bg = b.gruppe.position; const auf = Math.abs(ort.x - bg.x) < BREIT / 2 + 0.02 && Math.abs(ort.z - bg.z) < TIEF / 2 + 0.02; hoehe += ((presst ? (auf ? 0.0024 : -0.0005) : 0.022 + (this.welt.wenigerBewegung ? 0 : Math.sin(zeit * 1.9) * 0.0015)) - hoehe) * (1 - Math.exp(-dt * 18));
        const seit = vx * Math.cos(winkel) - vz * Math.sin(winkel); neig += ((presst ? klemm(-seit * 90, -0.5, 0.5) : -0.12) - neig) * (1 - Math.exp(-dt * 12));
        let bewegt = 0;
        if (presst && auf && hoehe < 0.006) { const n = Math.max(1, Math.ceil(weg / 0.0011)), kx = -Math.sin(winkel), kz = -Math.cos(winkel); if (weg > 0.0002) for (let i = 1; i <= n; i++) bewegt += b.zug(misch(alt.x, ort.x, i / n) - bg.x, misch(alt.z, ort.z, i / n) - bg.z, kx, kz, vorrat, profil, VOLL); for (let i = 1; i < FAECHER - 1; i++) vorrat[i] += ((vorrat[i - 1] + vorrat[i + 1]) / 2 - vorrat[i]) * Math.min(0.5, dt * 2.5); }
        klang -= dt; if (bewegt > 0 && klang <= 0 && tacho > 0.03) { klang = 0.2; ton.spiel('streichen', { laut: klemm(0.14 + tacho * 0.7, 0, 0.6), tonhoehe: 0.85 + tacho * 0.5 }); }
        this.messer.position.set(ort.x, brettO + DICK + hoehe, ort.z);
        if (bewegt) { b.zeichnen(); const d = klemm(b.deckung / 0.75); if (runde === 1) this.gelbZiel = misch(0, 0.9, d); if (runde === 2) this.gelbZiel = misch(0.9, 2.9, d * d); }
      }
      this.messer.rotation.y = winkel; kipp.rotation.z = neig;
      const m = klemm(menge(), 0, 1.3); this.klecks.position.set(neig < 0 ? 0.004 : -0.004, 0.0035 + 0.0012 * m, 0); this.klecks.scale.set(0.0001 + 0.0095 * Math.sqrt(m), 0.0001 + 0.0062 * Math.sqrt(m), 0.0001 + (KLINGE / 2) * 0.92 * Math.min(1, Math.sqrt(m) * 1.3));
      if (offen && !holt) { const d = b.deckung; if (d > 0.62) hinweis(gib[runde]); else if (menge() < 0.05 && d < 0.05) hinweis(texte[runde]); else if (menge() < 0.05) hinweis('Mehr Butter'); else hinweis(runde ? null : 'Streich in langen Zügen übers Brot'); }
    };
    for (runde = 0; runde < 3; runde++) {
      b = new Brotscheibe(runde + 3); this.scheiben.push(b); this.szene.add(b.gruppe); const ziel = new Vector3(0, brettO, 0.24), her = new Vector3(0.55, TISCH + 0.13, 0.12), dr = (runde - 1) * 0.05;
      void this.blick(bild[runde], runde ? 2.4 : 2); for (const w of this.figuren.keys()) this.schau(w, ziel.clone());
      await this.bew.tween(0.8, (v) => { b.gruppe.position.lerpVectors(her, ziel, v); b.gruppe.position.y += Math.sin(v * Math.PI) * 0.06; b.gruppe.rotation.y = 0; b.gruppe.rotation.z = (1 - v) * -0.5; }); ton.spiel('ablegen', { laut: 0.5, tonhoehe: 1.1 }); void dr; b.gruppe.rotation.y = 0;
      if (!runde) { this.laeuft.push(schritt); ort.copy(this.messer.position); soll.copy(ort); await this.bew.warte(0.5); }
      const r = runde; offen = true;
      await new Promise<void>((ok) => {
        const flaeche = netz(new BoxGeometry(1.2, 0.01, 0.52), tinte(0), [0.05, brettO + 0.006, 0.27]); flaeche.visible = false; this.szene.add(flaeche); const abs: (() => void)[] = [];
        const reich = () => { if (!offen || holt || b.deckung < 0.45) return; offen = false; zug = false; abs.forEach((f) => f()); this.szene.remove(flaeche); ok(); };
        abs.push(e.greifbar({ objekt: flaeche, name: 'Messer', cursor: 'messer', start: () => { zug = true; ton.spiel('greifen', { laut: 0.25 }); }, zug: () => {}, ende: () => { zug = false; }, klick: (p) => { const t = this.teller[r].position; if (Math.hypot(p.x - t.x, p.z - t.z) < 0.14) reich(); } }));
        const f = this.figuren.get(wem[r]); if (f) abs.push(e.greifbar({ objekt: f.objekt, name: 'Brot reichen', aktiv: () => b.deckung >= 0.45, klick: reich })); abs.push(e.greifbar({ objekt: this.teller[r], name: 'Teller', aktiv: () => b.deckung >= 0.45, klick: reich })); abs.push(e.taste((c) => { if (c === 'Enter' && b.deckung >= 0.62) reich(); }));
      });
      e.gezogen = null; hinweis(null); // Messer beiseite, Brot hinüber
      const tp = this.teller[r].getWorldPosition(new Vector3()); tp.y += 0.014; const a = b.gruppe.position.clone(), z = b; holt = true; const mp = this.messer.position.clone(); void this.bew.tween(0.6, (v) => { this.messer.position.lerpVectors(mp, this.ruheMesser, v); this.messer.position.y += Math.sin(v * Math.PI) * 0.03; }).then(() => { ort.copy(this.ruheMesser); soll.copy(ort); maus = false; });
      if (r === 0) { const g = [this.butterNetz, this.klecks]; void this.bew.tween(2.2, (v) => g.forEach((x) => { farbe(x).g = v; })); }
      if (r === 1) this.gelbZiel = 0.9; if (r === 2) this.gelbZiel = 2.9;
      await this.bew.tween(0.9, (v) => { z.gruppe.position.lerpVectors(a, tp, v); z.gruppe.position.y += Math.sin(v * Math.PI) * 0.09; z.gruppe.rotation.y = v * [0.5, 2.9, -0.3][r]; }); ton.spiel('ablegen', { laut: 0.5, tonhoehe: 1.4 });
      if (wem[r] !== 'wiebke') { this.schau(wem[r], 'wiebke'); this.geste(wem[r], 'nicken'); } await this.bew.warte(0.3); holt = r === 2;
    }
    this.laeuft = this.laeuft.filter((x) => x !== schritt); this.gestrichen = true; if (!this.welt.wenigerBewegung) this.pendel.stoss(0.05); await this.blick('alle', 3.4);
  }
  /** Falls streichen() ohne auspacken() beginnt (Werkbank) */
  private paketFertig() { const pap = new Papier(0.15, 0.066, 0.1).zu(0.03); this.butterNetz = kasten(0.144, 0.063, 0.094, { farbe: tinte(0), linie: 0.78 }, [0, 0.0015, 0], 0.006); this.butter.add(this.butterNetz); this.paket.add(pap.gruppe, this.butter); this.paket.position.set(0.265, TISCH + 0.003, 0.12); this.paket.rotation.y = -0.32; this.szene.add(this.paket); }

  // ───────────────────────── Essen ─────────────────────────
  private happen = 0;
  async essen(sek: number): Promise<void> {
    const runden = Math.max(1, Math.round(sek / 3.4)); const ton = this.welt.ton; if (!this.gestrichen) { await this.bew.warte(sek); return; }
    for (const [n, z] of [['kaethe_1999', this.teller[0]], ['vater_sehr_alt', this.teller[1]]] as const) this.schau(n, z.getWorldPosition(new Vector3()));
    const beissen = async (r: number, warten: number) => {
      await this.bew.warte(warten); const b = this.scheiben[r]; if (!b) return; const e = this.esser[r], f = e ? this.figuren.get(e.wer) : null; const tp = this.teller[r].getWorldPosition(new Vector3()); tp.y += 0.014; const g = b.gruppe, d0 = g.rotation.y; const x = this.happen % 2 ? 0.03 : -0.028;
      const mund = () => { if (!f) return v3.copy(this.kamera.position).add(w3.set(-0.1, -0.42, -0.55)); f.kopf.updateWorldMatrix(true, false); return f.kopf.localToWorld(v3.set(-0.01, 0.1, 0.3)); };
      if (e) e.ziel = 1; const dz = f ? f.objekt.rotation.y : Math.PI; const q = Math.atan2(Math.sin(dz - d0), Math.cos(dz - d0));
      await this.bew.tween(0.95, (v) => { g.position.lerpVectors(tp, mund(), v); g.rotation.set(f ? 0 : 0.35 * v, d0 + q * v, 0); }); await this.bew.warte(0.15);
      b.beiss(x, -TIEF / 2 + 0.004 + Math.floor(this.happen / 2) * 0.03, 0.027); ton.spiel('greifen', { laut: 0.25, tonhoehe: 0.6 }); if (e) e.kaut = 2.6; if (f) f.geste('nicken'); await this.bew.warte(0.35);
      if (e) e.ziel = 0; const p1 = g.position.clone(); await this.bew.tween(1.0, (v) => { g.position.lerpVectors(p1, tp, v); g.rotation.set(f ? 0 : 0.35 * (1 - v), d0 + q * (1 - v), 0); });
    };
    let rest = sek; for (let i = 0; i < runden; i++) { const t = sek / runden; await Promise.all([beissen(0, 0), beissen(1, 0.7), beissen(2, 1.3), this.bew.warte(t)]); this.happen++; rest -= t;
      if (i === 0) { this.schau('vater_sehr_alt', 'kaethe_1999'); await this.bew.warte(0.5); this.schau('kaethe_1999', 'vater_sehr_alt'); } }
    void rest; await this.bew.warte(0.9); this.schau('kaethe_1999', 'wiebke'); await this.bew.warte(0.5); this.schau('vater_sehr_alt', 'wiebke');
  }

  abbauen() { this.tasten.ab(); this.welt.druck.u.uPlatteY.value = 1; super.abbauen(); }
}
void hatModell;

/** Werkbank: ?szene=kueche[&was=anfang|auspacken|streichen|alles|gelb] */
export async function probe(s: Szene, p: URLSearchParams) {
  const u = s as Kueche, was = p.get('was') ?? 'anfang'; if (p.get('blick')) u.schnitt(p.get('blick')!);
  if (was === 'anfang') return;
  if (was === 'tuer') { await u.kommt('vater_sehr_alt', 'tuer'); return 'da'; }
  u.stelle('vater_sehr_alt', 'stuhl'); (u as unknown as { esser: unknown[] }).esser.push({ wer: 'vater_sehr_alt', hand: 0, ziel: 0, kaut: 0 });
  if (was !== 'streichen') await u.auspacken(); if (was === 'auspacken') return 'ausgepackt';
  await u.streichen(); if (was === 'streichen') return 'gestrichen';
  await u.sag('kaethe_1999', 'Nicht so dünn. Wir sind nicht auf See.', { dauer: 2 }); await u.essen(7); await u.essen(5); return 'satt';
}
