import { type CanvasTexture, CylinderGeometry, Group, LatheGeometry, Mesh, type MeshLambertMaterial, type Object3D, Plane, PlaneGeometry, Vector2, Vector3 } from 'three';
import { Feder, K, klemm, misch, wuerfel } from '../../kern/bewegung';
import type { Szene } from '../../kern/szene';
import { tintenMaterial } from '../../kern/material';
import { modell } from '../../modelle/modelle';
import { kasten, leinwand, netz, platte, schriftenDa, tinte } from './helfer';

/** Die Butter mit ablaufbarer Gelbplatte: rest 1 = abgabenfrei gelb, 0 = ganz normales Papier */
export function verblassend(o: Object3D): { wert: number; setze(v: number): void } {
  const u = { value: 1.2 }; o.updateMatrixWorld(true);
  o.traverse((x) => {
    const m = x as Mesh; if (!m.isMesh) return; const mat = (m.material as MeshLambertMaterial).clone() as MeshLambertMaterial; const basis = tintenMaterial({ vertexfarben: true, doppelt: true, linie: 0.37 });
    m.material = basis; mat.dispose(); const alt = basis.onBeforeCompile;
    basis.onBeforeCompile = (s, r) => { alt.call(basis, s, r); s.uniforms.uRest = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLok;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLok=position;');
      s.fragmentShader = s.fragmentShader.replace('uniform float uSchatten', 'varying vec3 vLok; uniform float uRest; uniform float uSchatten').replace('vec3 druck = deckung;', 'vec3 druck = deckung; { float q=(vLok.x+.13)/.26*.72+(vLok.y/.12)*.18+.05*sin(vLok.z*70.+vLok.y*40.)+.04*sin(vLok.x*150.); druck.g*=step(q,uRest); }'); };
    basis.customProgramCacheKey = () => 'tinte-verblasst';
  });
  return { get wert() { return u.value; }, setze(v) { u.value = v * 1.3 - 0.1; } };
}

const B = 512, H = 716;
/** Der Handgriff am Zolltisch: Butter hinlegen, Rohwer rechnet, die Spielerin stempelt. Mitte der Tischplatte = Ursprung, +Z = Spielerin. */
export class Zolltisch {
  readonly gruppe = new Group(); private butter = new Group(); private rest: ReturnType<typeof verblassend>; private schein: Mesh; private bild: CanvasTexture; private g!: CanvasRenderingContext2D; private stift: Object3D; private stempel = new Group(); private unterlage: Mesh;
  private hub = new Feder(0, 0, 90, 13); private sx = new Feder(0.62, 0.62, 70, 14); private sz = new Feder(0.1, 0.1, 70, 14); private inHand = false; private frei = true;
  private butterOrt = new Vector3(-0.62, 0.1, 0.12);
  constructor(private s: Szene, readonly zier = false) {
    const g = this.gruppe;
    // Unterlage mit gestricheltem Platz
    this.unterlage = new Mesh(new PlaneGeometry(0.44, 0.34).rotateX(-Math.PI / 2), tintenMaterial({ farbe: tinte(1, 1, 1), linie: 0.33, karte: leinwand(440, 340, (c, b, h) => { c.strokeStyle = platte(1); c.lineWidth = 5; c.setLineDash([22, 14]); c.strokeRect(50, 44, b - 100, h - 88); }) })); this.unterlage.position.set(-0.17, 0.004, 0.16); this.unterlage.receiveShadow = true; g.add(this.unterlage);
    // Einkaufstasche
    const t = new Group(); const f = tinte(0, 0, 1); t.add(kasten(0.4, 0.2, 0.012, f, 0, 0, 0.12, { linie: 0.7 }), kasten(0.4, 0.27, 0.012, f, 0, 0, -0.12, { linie: 0.72 }), kasten(0.012, 0.2, 0.24, f, 0.2, 0, 0, { linie: 0.74 }), kasten(0.012, 0.2, 0.24, f, -0.2, 0, 0, { linie: 0.76 }), kasten(0.4, 0.01, 0.24, tinte(1), 0, 0, 0, { linie: 0.6 }));
    for (const z of [0.12, -0.12]) t.add(henkel(z)); t.position.set(-0.62, 0, 0.12); t.rotation.y = 0.12; g.add(t);
    const b = modell('butter', [0.22, 0.12, 0.16], tinte(0, 1)); this.rest = verblassend(b); this.butter.add(b); this.butter.position.copy(this.butterOrt); this.butter.scale.setScalar(1.12); g.add(this.butter);
    // Schein
    this.bild = leinwand(B, H, (c) => { this.g = c; }) as CanvasTexture; this.vordruck(); void schriftenDa().then(() => this.vordruck());
    this.schein = new Mesh(new PlaneGeometry(0.34, 0.475).rotateX(-Math.PI / 2), tintenMaterial({ farbe: tinte(1, 1, 1), karte: this.bild, linie: 0.12, schatten: 0.7 })); this.schein.position.set(0.24, 0.006, -0.14); this.schein.rotation.y = Math.PI - 0.1; this.schein.receiveShadow = true; g.add(this.schein);
    this.stift = new Group(); const st = netz(new CylinderGeometry(0.0055, 0.0055, 0.17, 6).translate(0, 0.115, 0), tinte(0, 0, 1), { linie: 0.8 }), sp = netz(new CylinderGeometry(0.0055, 0.0008, 0.03, 6).translate(0, 0.015, 0), tinte(0.9), { linie: 0.9 }); this.stift.add(st, sp); this.stift.position.set(0.42, 0.01, -0.3); this.stift.rotation.z = 1.5; g.add(this.stift);
    // Kissen und Stempel
    g.add(kasten(0.2, 0.022, 0.15, tinte(1), 0.62, 0, 0.1, { linie: 0.21 }), kasten(0.175, 0.004, 0.125, tinte(0, 0, 1), 0.62, 0.022, 0.1, { linie: 0.24 }));
    const profil = [[0.001, 0.05], [0.03, 0.05], [0.034, 0.062], [0.016, 0.08], [0.0135, 0.115], [0.022, 0.14], [0.031, 0.165], [0.027, 0.19], [0.001, 0.2]].map(([x, y]) => new Vector2(x, y));
    this.stempel.add(netz(new LatheGeometry(profil, 20), tinte(1, 0, 1), { linie: 0.55 }), kasten(0.15, 0.036, 0.09, tinte(0.08), 0, 0.016, 0, { linie: 0.45 }), kasten(0.142, 0.016, 0.082, tinte(0, 0, 1), 0, 0, 0, { linie: 0.4 })); g.add(this.stempel);
    if (zier) { this.butter.visible = t.visible = this.unterlage.visible = false; for (let i = 0; i < 4; i++) { const b = kasten(0.3, 0.004, 0.42, tinte(0), -0.55 + i * 0.012, i * 0.004, i * 0.01, { linie: 0.3 + i * 0.12 }); b.rotation.y = i * 0.07; g.add(b); } }
    this.tick(0);
  }
  private zeile(y: number, t: string, f: string, x = 40) { this.g.font = f; this.g.fillText(t, x, y); }
  private vordruck() {
    const c = this.g; c.globalCompositeOperation = 'source-over'; c.fillStyle = platte(0); c.fillRect(0, 0, B, H); c.fillStyle = c.strokeStyle = platte(1); c.lineWidth = 3; c.strokeRect(20, 20, B - 40, H - 40);
    this.zeile(74, 'Zollanmeldung', 'bold 42px "Courier Prime"'); this.zeile(106, 'für Waren im Reiseverkehr', '24px "Courier Prime"'); c.fillRect(20, 124, B - 40, 4);
    ['Name', 'Ware', 'Menge', 'Abgaben'].forEach((t, i) => { this.zeile(160 + i * 74, t, '21px "Courier Prime"'); c.fillRect(150, 178 + i * 74, B - 190, 2); }); c.fillRect(20, 440, B - 40, 3); this.zeile(470, 'Raum für amtliche Vermerke', '20px "Courier Prime"'); this.bild.needsUpdate = true;
  }
  private hand(i: number, anteil: number) { const c = this.g, t = ['Harms, W.', 'Butter', '1 kg', 'nach Tarif'][i]; c.save(); c.beginPath(); c.rect(148, 100 + i * 74, anteil * (B - 190), 78); c.clip(); c.fillStyle = platte(1); c.font = '31px "Playwrite DE Grund"'; c.clearRect(148, 124 + i * 74 + 8, B - 190, 0); c.fillText(t, 158, 168 + i * 74); c.restore(); this.bild.needsUpdate = true; }
  private abdruck(u: number, v: number, w: number) {
    const c = this.g, z = wuerfel(5); const t = document.createElement('canvas'); t.width = 330; t.height = 190; const d = t.getContext('2d')!; d.fillStyle = d.strokeStyle = platte(0, 0, 1); d.lineWidth = 9; d.strokeRect(8, 8, 314, 174); d.lineWidth = 3; d.strokeRect(20, 20, 290, 150); d.textAlign = 'center'; d.font = 'bold 50px "Courier Prime"'; d.fillText('VERZOLLT', 165, 78); d.fillRect(34, 93, 262, 4); d.font = 'bold 35px "Courier Prime"'; d.fillText('TRAVEMÜNDE', 165, 125); d.fillText('SEPT. 1999', 165, 159);
    d.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 150; i++) { d.beginPath(); d.arc(z() * 330, z() * 190, Math.pow(z(), 4) * 6 + 0.6, 0, 7); d.fill(); }
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(u * B, v * H); c.rotate(w); c.drawImage(t, -165, -95); c.restore(); this.bild.needsUpdate = true;
  }
  tick(dt: number) { const h = this.hub.tick(dt), x = this.sx.tick(dt), z = this.sz.tick(dt); if (this.frei) { this.stempel.position.set(x, 0.026 + Math.max(0, h), z); this.stempel.rotation.set(klemm(this.sz.tempo * 0.14, -0.4, 0.4), 0, klemm(-this.sx.tempo * 0.14, -0.4, 0.4)); } }

  /** Zeiger auf Höhe y über dem Tisch, in Tischkoordinaten */
  private zeiger(y: number, ziel: Vector3) { const w = this.gruppe.getWorldPosition(new Vector3()); const p = this.s.welt.eingabe.aufEbene(new Plane(new Vector3(0, 1, 0), -(w.y + y)), ziel); return p ? this.gruppe.worldToLocal(p) : null; }

  async butterHinlegen() {
    const { welt, bew } = this.s, e = welt.eingabe, p = new Vector3(), o = this.butter.position, ziel = new Vector3(-0.17, 0.004, 0.16); welt.ui.hinweis('Zieh die Butter aus der Tasche auf den Tisch.');
    await new Promise<void>((ok) => {
      let fertig = false, zieht = false; const schluss = () => { if (fertig) return; fertig = true; ab(); weg(); const a = o.clone(); welt.ton.spiel('ablegen'); void bew.tween(0.35, (v) => { o.lerpVectors(a, ziel, v); o.y = misch(a.y, ziel.y, v * v); }).then(ok); };
      const ab = e.greifbar({ objekt: this.butter, name: 'Ein Kilo Butter', cursor: 'greifen', drueber: (an) => { if (!zieht && !fertig) void bew.tween(0.16, (v) => { if (!zieht && !fertig) o.y = this.butterOrt.y + (an ? v : 1 - v) * 0.03; }); },
        start: () => { zieht = true; welt.ton.spiel('greifen'); }, zug: () => { const q = this.zeiger(0.2, p); if (q) { o.x += (klemm(q.x, -0.85, 0.8) - o.x) * 0.3; o.z += (klemm(q.z, -0.3, 0.42) - o.z) * 0.3; o.y += (0.26 - o.y) * 0.25; this.butter.rotation.z = (q.x - o.x) * -0.8; } },
        ende: () => { this.butter.rotation.z = 0; if (o.x > -0.4) schluss(); else { zieht = false; const a = o.clone(); void bew.tween(0.35, (v) => o.lerpVectors(a, this.butterOrt, v)); } } });
      const weg = e.taste((c) => { if (c === 'Space' || c === 'Enter') { const a = o.clone(); void bew.tween(0.4, (v) => { if (!fertig) { o.lerpVectors(a, new Vector3(-0.3, 0.26, 0.16), v); } }).then(schluss); } });
    });
    welt.ui.hinweis(null);
  }
  async rechnen() {
    const { bew, welt } = this.s, st = this.stift; await schriftenDa(); const a = st.position.clone(), aufs = (u: number, v: number, h: number) => { const q = new Vector3((u - 0.5) * 0.34, h, (v - 0.5) * 0.475).applyAxisAngle(new Vector3(0, 1, 0), this.schein.rotation.y); return q.add(this.schein.position); };
    await bew.tween(0.6, (v) => { st.position.lerpVectors(a, aufs(0.3, 0.22, 0.03), v); st.rotation.z = misch(1.5, 0.55, v); st.rotation.x = -0.5 * v; });
    for (let i = 0; i < 4; i++) { welt.ton.spiel('stift', { laut: 0.6 }); await bew.tween(0.75, (v) => { this.hand(i, v); const z = Math.sin(v * 38) * 0.008; st.position.copy(aufs(0.31 + v * 0.4 + z * 0.4, 0.225 + i * 0.103 + z, 0.004)); }, K.linear); if (i < 3) await bew.tween(0.2, (v) => { st.position.copy(aufs(0.71 - v * 0.4, 0.225 + (i + v) * 0.103, 0.004 + Math.sin(v * Math.PI) * 0.03)); }); }
    const e = st.position.clone(); await bew.tween(0.5, (v) => { st.position.lerpVectors(e, a, v); st.position.y += Math.sin(v * Math.PI) * 0.08; st.rotation.z = misch(0.55, 1.5, v); st.rotation.x = -0.5 * (1 - v); });
    welt.ton.spiel('papier'); const s = this.schein, von = s.position.clone(), w = s.rotation.y; await bew.tween(1, (v) => { s.position.lerpVectors(von, new Vector3(0.27, 0.006, 0.12), v); s.rotation.y = misch(w, 0.05, v); });
  }
  async stempeln(ruck: () => void) {
    const { welt, bew } = this.s, e = welt.eingabe, p = new Vector3(); welt.ui.hinweis('Nimm den Stempel. Über dem Schein loslassen.');
    await new Promise<void>((ok) => {
      let fertig = false; const ueber = () => Math.abs(this.sx.ziel - this.schein.position.x) < 0.17 && Math.abs(this.sz.ziel - this.schein.position.z) < 0.24;
      const schlag = () => { if (fertig) return; fertig = true; ab(); weg(); welt.ui.hinweis(null); this.frei = false; const o = this.stempel.position, y = o.y, r = this.stempel.rotation.clone();
        void bew.tween(0.22, (v) => { o.y = y + v * 0.07; }, K.raus).then(() => bew.tween(0.1, (v) => { o.y = misch(y + 0.07, 0.008, v); this.stempel.rotation.set(r.x * (1 - v), 0, r.z * (1 - v)); }, K.rein)).then(async () => {
          welt.ton.spiel('stempel'); ruck(); const q = this.schein.worldToLocal(this.gruppe.localToWorld(o.clone())); this.abdruck(q.x / 0.34 + 0.5, q.z / 0.475 + 0.5, this.schein.rotation.y); await bew.warte(0.42); await bew.tween(0.5, (v) => { o.y = 0.008 + v * 0.17; }); const a = o.clone(); await bew.tween(0.7, (v) => { o.lerpVectors(a, new Vector3(0.62, 0.026, 0.1), v); o.y += Math.sin(v * Math.PI) * 0.05; }); welt.ton.spiel('ablegen', { laut: 0.6 }); ok(); }); };
      const ab = e.greifbar({ objekt: this.stempel, name: 'Stempel', cursor: 'greifen', drueber: (an) => { if (!this.inHand) this.hub.ziel = an ? 0.015 : 0; }, start: () => { this.inHand = true; welt.ton.spiel('greifen'); this.hub.ziel = 0.15; }, zug: () => { const q = this.zeiger(0.2, p); if (q) { this.sx.ziel = klemm(q.x, -0.7, 0.8); this.sz.ziel = klemm(q.z, -0.3, 0.38); } }, ende: () => { this.inHand = false; if (ueber()) schlag(); else { this.hub.ziel = 0; this.sx.ziel = 0.62; this.sz.ziel = 0.1; } } });
      const weg = e.taste((c) => { if (c !== 'Space' && c !== 'Enter') return; if (!this.inHand) { this.inHand = true; this.hub.ziel = 0.15; this.sx.ziel = this.schein.position.x + 0.02; this.sz.ziel = this.schein.position.z + 0.12; welt.ton.spiel('greifen'); } else if (Math.abs(this.sx.wert - this.sx.ziel) < 0.05) schlag(); });
    });
  }
  /** Das Gelb läuft aus dem Papier */
  async entfaerben() { await this.s.bew.tween(this.s.welt.wenigerBewegung ? 1.2 : 3.6, (v) => this.rest.setze(1 - v)); }
}
function henkel(z: number) { const g = new Group(); let v: Vector3 | null = null; for (let i = 0; i <= 8; i++) { const w = (i / 8) * Math.PI, p = new Vector3(-Math.cos(w) * 0.1, 0.2 + Math.sin(w) * 0.13, z); if (v) { const d = p.clone().sub(v); const m = kasten(0.012, d.length() * 1.1, 0.012, tinte(0, 0, 1), v.x, v.y, z, { linie: 0.7 }); m.rotation.z = Math.atan2(-d.x, d.y); g.add(m); } v = p; } g.rotation.x = 0; return g; }
