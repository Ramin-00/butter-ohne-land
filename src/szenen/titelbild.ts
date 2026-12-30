import { AmbientLight, Box3, BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, Mesh, type MeshLambertMaterial, type Object3D, PerspectiveCamera, Vector3 } from 'three';
import { klemm, wuerfel } from '../kern/bewegung';
import { tintenMaterial } from '../kern/material';
import { Meer } from '../kern/meer';
import { Szene } from '../kern/szene';
import { modell } from '../modelle/modelle';
import { flaeche, leinwand, netz, platte, tinte } from './kai/helfer';
import { himmel, Moewen, Rauch } from './kai/kulisse';

/** Fensterglas, das jenseits der Linie (Welt-x > uGrenze) butterhell wird */
function fensterglas(u: { value: number }): MeshLambertMaterial {
  const m = tintenMaterial({ vertexfarben: true, doppelt: true, linie: 0.52, leuchtet: true }), alt = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.uniforms.uGrenze = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWx=(modelMatrix*vec4(position,1.)).x;');
    s.fragmentShader = s.fragmentShader.replace('uniform float uSchatten', 'varying float vWx; uniform float uGrenze; uniform float uSchatten').replace('vec3 druck = deckung;', 'vec3 druck = deckung; { float h=step(uGrenze,vWx); druck=mix(druck,vec3(.0,1.,0.),h*step(.5,druck.r)); }'); };
  m.customProgramCacheKey = () => 'tinte-fenster'; return m;
}

/**
 * TITELBILD: Die Goldbutt am Morgen, kurz vor der Linie. Sie holt sie ein, die Fenster werden hell,
 * dann rückt die Linie wieder hinaus. Endlos. Links oben bleibt Platz für den Schriftzug.
 */
export default class Titelbild extends Szene {
  kamera = new PerspectiveCamera(30, 16 / 9, 0.5, 2600);
  private see!: Meer; private butterSee!: Meer; private schiff = new Group(); private x = 0; private grenze = { value: 40 }; private linie!: Mesh; private bug!: Mesh; private moewen!: Moewen; private rauch!: Rauch; private schornstein = new Vector3(-2.9, 11, 0); private fern = new Group(); private paff = 0; private zeigerX = 0; private zeigerY = 0; private mitte = new Vector3(); private licht = new Group();

  async bauen() {
    const s = this.szene; this.welt.druck.u.uPlatteY.value = 1;
    s.add(this.fern); this.fern.add(himmelMorgen());
    const kueste = (z: number, h: number, x0: number, x1: number, saat: number, p: number) => { const w = wuerfel(saat), l = x1 - x0, n = 60, pt: [number, number][] = [[0, -3]]; let v = 0.5; for (let i = 0; i <= n; i++) { v = v * 0.7 + w() * 0.3; const t = i / n; pt.push([t * l, h * (0.25 + v) * Math.min(1, t * 5, (1 - t) * 2.2)]); } pt.push([l, -3]); const m = netz(flaeche(pt, 1), tinte(p), { leuchtet: true, linie: 0.3 }); m.castShadow = false; m.position.set(x0, 0, z); this.fern.add(m); };
    kueste(-1250, 30, -1500, -260, 4, 0.92);
    const so = new DirectionalLight(new Color(1, 0, 0), 2.7); so.position.set(46, 26, 50); so.castShadow = true; so.shadow.mapSize.set(2048, 2048); so.shadow.bias = -0.0005; so.shadow.normalBias = 0.05; Object.assign(so.shadow.camera, { left: -24, right: 24, top: 18, bottom: -14, near: 10, far: 140 }); this.licht.add(so, so.target); s.add(this.licht, new AmbientLight(new Color(1, 0, 0), 1.35));
    this.see = new Meer({ groesse: [1600, 1900], segmente: 200, seegang: 0.3, reihe: 0.8 }); this.butterSee = new Meer({ groesse: [900, 1900], segmente: 150, seegang: 0.3, reihe: 0.8, linie: 0.56 }); this.butterSee.u.uGelb.value = 1; s.add(this.see.objekt, this.butterSee.objekt);
    const b = modell('goldbutt', [36, 10, 9], tinte(0)); b.position.y = -1.75; this.schiff.add(b); s.add(this.schiff); b.updateMatrixWorld(true);
    const glas = fensterglas(this.grenze); b.traverse((o) => { if (o.name.startsWith('fenster')) o.traverse((m) => { if ((m as Mesh).isMesh) (m as Mesh).material = glas; }); });
    const sch = b.getObjectByName('schornstein'); if (sch) { const k = new Box3().setFromObject(sch); this.schornstein.set((k.min.x + k.max.x) / 2, k.max.y, 0); }
    this.linie = band(90); this.bug = bugwelle(); s.add(this.linie, this.bug);
    this.mitte.set(-9, 15, -9); this.moewen = new Moewen(11, this.mitte, 15, [], 12); s.add(this.moewen.gruppe); this.rauch = new Rauch(24, tinte(0.05)); s.add(this.rauch.netz);
    this.tick(0, 0); for (let i = 0; i < 240; i++) this.moewen.tick(0.05, i * 0.05);
  }
  groesse(b: number, h: number) { const a = (this.kamera.aspect = b / h); this.kamera.fov = a < 1.5 ? 30 * Math.min(1.7, 1.5 / a) : 30; this.kamera.updateProjectionMatrix(); }
  tick(dt: number, zeit: number) {
    const ruhig = this.welt.wenigerBewegung, v = ruhig ? 0.8 : 2.1; this.x += dt * v; const x = this.x, n = this.welt.eingabe.ndc;
    // Die Linie: das Schiff holt sie ein, dann weicht sie wieder aus
    const g = x + 9.5 + 13 * Math.cos((zeit / 58) * Math.PI * 2 + 0.55); this.grenze.value = g;
    this.see.objekt.position.set(g - 800, 0, -760); this.butterSee.objekt.position.set(g + 449.5, 0, -760); this.see.tick(zeit); this.butterSee.tick(zeit);
    const m = this.see, d = ruhig ? 0.4 : 1, hb = m.hoehe(x + 11, 0), hh = m.hoehe(x - 11, 0), hs = m.hoehe(x, 3.5), hp = m.hoehe(x, -3.5);
    this.schiff.position.set(x, (hb + hh) * 0.4 * d, 0); this.schiff.rotation.z = Math.atan2(hb - hh, 22) * 1.5 * d; this.schiff.rotation.x = Math.atan2(hp - hs, 7) * 0.45 * d + Math.sin(zeit * 0.6) * 0.012 * d;
    this.fern.position.x = x; this.licht.position.x = x; this.mitte.set(x - 9, 15, -9);
    // rote Linie auf den Wellen
    const p = this.linie.geometry.attributes.position; for (let i = 0; i < p.count / 2; i++) { const z = linienZ(i / (p.count / 2 - 1)), w = 0.5 + Math.max(0, -z) * 0.004; for (const q of [0, 1]) { const xx = g + (q ? w : -w); p.setXYZ(i * 2 + q, xx, m.hoehe(xx, z) + 0.2 + Math.max(0, -z) * 0.0012, z); } } p.needsUpdate = true;
    this.bug.position.set(x, 0.05, 0); const wp = 1 + Math.sin(zeit * 1.7) * 0.05 + (hb - hh) * 0.12; this.bug.scale.set(1, 1, wp);
    this.moewen.tick(dt, zeit); this.paff -= dt; if (this.paff < 0) { this.paff = 0.34; this.schiff.updateMatrixWorld(); this.rauch.paff(this.schiff.localToWorld(this.schornstein.clone()), 0.95 + Math.sin(zeit * 13) * 0.4, new Vector3(0.7 + Math.sin(zeit * 5) * 0.25, 1.15 + Math.sin(zeit * 9) * 0.4, Math.sin(zeit * 11) * 0.4), 6); } this.rauch.tick(dt, 0);
    this.zeigerX += (klemm(n.x, -1, 1) * (Math.abs(n.x) > 1 ? 0 : 1) - this.zeigerX) * 0.03; this.zeigerY += (klemm(n.y, -1, 1) * (Math.abs(n.y) > 1 ? 0 : 1) - this.zeigerY) * 0.03;
    const a = ruhig ? 0 : 1; this.kamera.position.set(x + 29 + a * (Math.sin(zeit * 0.07) * 1.2 + this.zeigerX * 0.9), 3.4 + a * (Math.sin(zeit * 0.45) * 0.14 + this.zeigerY * 0.4), 45); this.kamera.lookAt(x - 11.5, 10.6, -8);
  }
}
const linienZ = (t: number) => 34 - Math.pow(t, 2.6) * 1500;
function band(n: number): Mesh { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 6).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const i: number[] = []; for (let k = 0; k < n - 1; k++) i.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); g.setIndex(i); const m = new Mesh(g, tintenMaterial({ farbe: tinte(0, 0, 1), leuchtet: true, doppelt: true, linie: 0.8 })); m.frustumCulled = false; return m; }
/** Schaum am Bug und längs der Bordwand */
function bugwelle(): Mesh {
  const z = wuerfel(3), oben: [number, number][] = [], unten: [number, number][] = []; const n = 34; for (let i = 0; i <= n; i++) { const t = i / n, x = 16.6 - t * 36, rumpf = 4.3 * Math.min(1, Math.pow(t * 3.1, 0.62)); const w = 0.25 + Math.sin(Math.min(1, t * 5) * 1.57) * 1.1 * (1 - t * 0.62) * (0.5 + z() * 0.8) * (i % 2 ? 1 : 0.55); oben.push([x, -(rumpf + w)]); unten.push([x, rumpf + w]); }
  const g = flaeche([...oben, ...unten.reverse()], 0.01).rotateX(-Math.PI / 2); return netz(g, tinte(0), { leuchtet: true, linie: 0.6 });
}
function himmelMorgen(): Object3D {
  const m = himmel('mai'); const z = wuerfel(31); (m.material as MeshLambertMaterial).map = leinwand(4096, 1024, (g, b, h) => {
    for (const [y, p] of [[0, 0.13], [0.36, 0.09], [0.6, 0.05], [0.78, 0]]) { g.fillStyle = platte(p); g.fillRect(0, y * h, b, h); }
    for (let i = 0; i < 34; i++) { const y = h * (0.62 + z() * 0.33), w = 220 + z() * 700, x = z() * b; g.fillStyle = platte(i % 3 === 0 ? 0 : 0.12); g.beginPath(); g.roundRect(x, y, w, 4 + z() * 13, 8); g.fill(); g.beginPath(); g.roundRect(x + w * 0.2, y - 9, w * 0.45, 14, 8); g.fill(); }
  }); return m;
}
