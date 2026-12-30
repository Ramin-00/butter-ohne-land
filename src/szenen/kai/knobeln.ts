import { Plane, type Camera, CylinderGeometry, Group, LatheGeometry, Mesh, type CanvasTexture, Quaternion, Vector2, Vector3, Euler } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Feder, K, klemm, misch, wuerfel } from '../../kern/bewegung';
import type { Szene } from '../../kern/szene';
import { tintenMaterial } from '../../kern/material';
import type { FigurArt } from '../land/sprechszene';
import { leinwand, netz, platte, tinte } from './helfer';

const KANTE = 0.052;
/** Drehung, bei der die Augenzahl oben liegt. Reihenfolge der Materialien: +x 3, -x 4, +y 1, -y 6, +z 2, -z 5 */
const OBEN: Record<number, [number, number]> = { 1: [0, 0], 6: [Math.PI, 0], 2: [-Math.PI / 2, 0], 5: [Math.PI / 2, 0], 3: [0, Math.PI / 2], 4: [0, -Math.PI / 2] };
const lage = (n: number, gier: number) => new Quaternion().setFromEuler(new Euler(0, gier, 0)).multiply(new Quaternion().setFromEuler(new Euler(OBEN[n][0], 0, OBEN[n][1])));
function augen(n: number) { return leinwand(96, 96, (g) => { g.fillStyle = n === 1 ? platte(0, 0, 1) : platte(1); const a = 25, m = 48, b = 71; const p: Record<number, [number, number][]> = { 1: [[m, m]], 2: [[a, a], [b, b]], 3: [[a, a], [m, m], [b, b]], 4: [[a, a], [b, a], [a, b], [b, b]], 5: [[a, a], [b, a], [m, m], [a, b], [b, b]], 6: [[a, a], [b, a], [a, m], [b, m], [a, b], [b, b]] }; for (const [x, y] of p[n]) { g.beginPath(); g.arc(x, y, n === 1 ? 15 : 10.5, 0, 7); g.fill(); } }); }

/** Knobeln: zwei Becher, sechs Würfel, ein Bierdeckel. Ursprung = Tischplatte, +Z = Spielerin. */
export class Knobeltisch {
  readonly gruppe = new Group(); private becher: Group[] = []; private wuerfel: Mesh[][] = []; private deckel: CanvasTexture; private dg!: CanvasRenderingContext2D; private z = wuerfel(Date.now() & 0xffff); private stand = [0, 0];
  constructor(private s: Szene) {
    const mat = [3, 4, 1, 6, 2, 5].map((n) => tintenMaterial({ farbe: tinte(1, 1, 1), karte: augen(n), linie: 0.2 + n * 0.09 })); const g = new RoundedBoxGeometry(KANTE, KANTE, KANTE, 3, 0.009);
    const profil = [[0.001, 0.004], [0.043, 0.004], [0.047, 0.012], [0.056, 0.135], [0.06, 0.142], [0.056, 0.148], [0.051, 0.14], [0.043, 0.02], [0.001, 0.016]].map(([x, y]) => new Vector2(x, y));
    for (let i = 0; i < 2; i++) { const b = new Group(); b.add(netz(new LatheGeometry(profil, 24), i ? tinte(1) : tinte(0, 0, 1), { doppelt: true, linie: 0.5 })); for (const [y, r] of [[0.035, 0.0505], [0.115, 0.0562]]) b.add(netz(new CylinderGeometry(r, r - 0.0008, 0.007, 24, 1, true), tinte(i ? 0 : 1), { doppelt: true, linie: 0.7 })); b.userData.heim = new Vector3(i ? 0.4 : 0.32, 0, i ? -0.16 : 0.2); b.position.copy(b.userData.heim); this.gruppe.add(b); this.becher.push(b); const w: Mesh[] = []; for (let k = 0; k < 3; k++) { const m = new Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.position.set((i ? 0.14 : -0.08) + k * 0.08, KANTE / 2, i ? -0.2 : 0.2); m.quaternion.copy(lage(k + 1 + i * 2, k)); this.gruppe.add(m); w.push(m); } this.wuerfel.push(w); }
    this.deckel = leinwand(256, 256, (c) => { this.dg = c; }) as CanvasTexture; this.zettel(); const d = new Mesh(new CylinderGeometry(0.075, 0.075, 0.006, 28), [tintenMaterial({ farbe: tinte(0.2), linie: 0.6 }), tintenMaterial({ farbe: tinte(1, 1, 1), karte: this.deckel, linie: 0.65 }), tintenMaterial({ farbe: tinte(0) })]); d.rotation.y = Math.PI / 2; d.position.set(-0.55, 0.004, 0.14); d.castShadow = d.receiveShadow = true; this.gruppe.add(d);
  }
  private zettel() { const c = this.dg; c.fillStyle = platte(0); c.fillRect(0, 0, 256, 256); c.strokeStyle = platte(0, 0, 1); c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 116, 0, 7); c.stroke(); c.fillStyle = c.strokeStyle = platte(1); c.font = '27px "Playwrite DE Grund"'; c.textAlign = 'center'; c.fillText('Käthe', 84, 88); c.fillText('Du', 180, 88); c.lineWidth = 3; c.beginPath(); c.moveTo(134, 58); c.lineTo(132, 214); c.stroke(); c.lineWidth = 6; c.lineCap = 'round'; this.stand.forEach((n, i) => { for (let k = 0; k < n; k++) { const x = (i ? 58 : 158) + k * 19; c.beginPath(); c.moveTo(x + 3, 118); c.lineTo(x - 2, 176); c.stroke(); } }); this.deckel.needsUpdate = true; }

  private einsammeln(i: number) { const b = this.becher[i], von = this.wuerfel[i].map((m) => m.position.clone()); return this.s.bew.tween(0.45, (v) => this.wuerfel[i].forEach((m, k) => { m.position.lerpVectors(von[k], new Vector3(b.position.x + (k - 1) * 0.012, 0.05 + k * 0.012, b.position.z), v); m.position.y += Math.sin(v * Math.PI) * 0.2; m.rotation.x += 0.2; if (v > 0.95) m.visible = false; })); }
  /** umstülpen, aufknallen, heben, Würfel kullern heraus */
  private async wurf(i: number, augenZahl: number[], ort: Vector3) {
    const { bew, welt } = this.s, b = this.becher[i], a = b.position.clone(), r = b.rotation.clone(); await bew.tween(0.26, (v) => { b.position.lerpVectors(a, ort.clone().setY(0.24), v); b.rotation.set(misch(r.x, 0, v), 0, misch(r.z, Math.PI * (i ? 1 : -1), v)); }); await bew.tween(0.09, (v) => { b.position.y = misch(0.24, 0.15, v); }, K.rein); welt.ton.spiel('wuerfelbecher', { tonhoehe: 0.7 }); welt.ton.spiel('ablegen'); await bew.warte(0.5);
    const w = this.wuerfel[i], ziele = w.map((_, k) => new Vector3(ort.x + (k - 1) * 0.105 + (this.z() - 0.5) * 0.03, KANTE / 2, ort.z + (this.z() - 0.5) * 0.09)), enden = augenZahl.map((n) => lage(n, (this.z() - 0.5) * 1.4)); const heim = b.userData.heim as Vector3; const start = w.map((_, k) => new Vector3(ort.x + (k - 1) * 0.022, KANTE / 2, ort.z + (k % 2) * 0.03));
    w.forEach((m) => { m.visible = true; }); const o = b.position.clone();
    void bew.tween(0.75, (v) => { b.position.lerpVectors(o, heim, v); b.position.y = misch(0.15, 0, v) + Math.sin(v * Math.PI) * 0.17; b.rotation.z = Math.PI * (i ? 1 : -1) * (1 - K.sanft(klemm(v * 1.4 - 0.4))); }, K.linear);
    const achse = w.map(() => new Vector3(this.z() - 0.5, this.z() - 0.5, this.z() - 0.5).normalize()), q = new Quaternion(); await bew.tween(0.62, (v) => w.forEach((m, k) => { m.position.lerpVectors(start[k], ziele[k], v); m.position.y = KANTE / 2 + Math.abs(Math.sin(v * Math.PI * 2.5)) * 0.035 * (1 - v); m.quaternion.copy(q.setFromAxisAngle(achse[k], (1 - v) * 7)).multiply(enden[k]); }), K.raus);
  }
  private spielerWurf(kamera: Camera): Promise<void> {
    const { welt, bew } = this.s, e = welt.eingabe, b = this.becher[0]; void kamera; welt.ui.hinweis('Fass den Becher und schüttel ihn. Dann loslassen.');
    return new Promise((ok) => {
      let kraft = 0, fertig = false, hand = false; const p = new Vector3(), letzte = new Vector3(), tempo = new Vector3(), alt = new Vector3(); const kipp = new Feder(0, 0, 140, 9); const rot = { v: 0 };
      const schluss = () => { if (fertig) return; fertig = true; ab(); weg(); welt.ui.hinweis(null); ok(); };
      const ab = e.greifbar({ objekt: b, name: 'Würfelbecher', cursor: 'greifen', drueber: (an) => { if (!hand && !fertig) b.position.y = an ? 0.012 : 0; }, start: () => { hand = true; welt.ton.spiel('greifen'); letzte.copy(b.position); },
        zug: () => { const w = this.gruppe.getWorldPosition(new Vector3()); const q = e.aufEbene(EBENE(w.z + 0.12), p); if (!q) return; const x = klemm(q.x - w.x, -0.55, 0.55), y = klemm(q.y - w.y - 0.07, 0.03, 0.42); b.position.x += (x - b.position.x) * 0.55; b.position.y += (y - b.position.y) * 0.55; b.position.z += (0.12 - b.position.z) * 0.2; tempo.subVectors(b.position, letzte); letzte.copy(b.position); if (tempo.dot(alt) < -0.00001 && tempo.length() + alt.length() > 0.022) { kraft += klemm((tempo.length() + alt.length()) * 6, 0.1, 0.5); welt.ton.spiel('wuerfelbecher', { laut: klemm(0.4 + tempo.length() * 8, 0.4, 1), tonhoehe: 0.9 + this.z() * 0.25 }); } if (tempo.lengthSq() > 1e-7) alt.copy(tempo); kipp.ziel = klemm(tempo.x * -9, -0.7, 0.7); b.rotation.z = kipp.tick(0.016); },
        ende: () => { hand = false; if (kraft >= 1) schluss(); else { welt.ui.hinweis(kraft > 0.3 ? 'Kräftiger. Käthe guckt schon.' : 'Fass den Becher und schüttel ihn. Dann loslassen.'); const a = b.position.clone(), r = b.rotation.z; void bew.tween(0.3, (v) => { if (hand || fertig) return; b.position.lerpVectors(a, b.userData.heim as Vector3, v); b.rotation.z = r * (1 - v); }); } } });
      const weg = e.taste((c) => { if (hand || fertig || (c !== 'Space' && c !== 'Enter')) return; kraft += 0.27; b.position.y = 0.16; welt.ton.spiel('wuerfelbecher'); const nr = ++rot.v; void bew.tween(0.22, (v) => { if (nr === rot.v && !fertig) { b.position.x = (b.userData.heim as Vector3).x + Math.sin(v * Math.PI * 3) * 0.06; b.rotation.z = Math.sin(v * Math.PI * 3) * 0.3; } }).then(() => { if (kraft >= 1) schluss(); }); });
    });
  }
  async spielen(runden: number, kaethe: FigurArt, kamera: Camera, nachbar: FigurArt | null) {
    const { bew, welt } = this.s, mitte = this.gruppe.getWorldPosition(new Vector3()); this.stand = [0, 0]; this.zettel(); const wuerfeln = () => [0, 1, 2].map(() => 1 + Math.floor(this.z() * 6)), summe = (a: number[]) => a.reduce((x, y) => x + y, 0);
    for (let r = 0; r < runden; r++) {
      const letzte = r === runden - 1; kaethe.blick(mitte.clone().setZ(mitte.z + 0.2)); nachbar?.blick(mitte); await this.einsammeln(0); await this.spielerWurf(kamera); let ich = wuerfeln(); if (letzte) { while (summe(ich) < 9 || summe(ich) > 13) ich = wuerfeln(); } await this.wurf(0, ich, new Vector3(-0.08, 0, 0.18)); await bew.warte(0.7);
      // Käthe
      await this.einsammeln(1); const b = this.becher[1], h = b.userData.heim as Vector3; kaethe.geste('reichen'); await bew.tween(1, (v) => { const k = Math.sin(v * Math.PI); b.position.set(h.x - 0.2 * v + Math.sin(v * 44) * 0.035 * k, 0.16 * Math.min(1, v * 5) + Math.cos(v * 37) * 0.02 * k, h.z); b.rotation.z = Math.sin(v * 44) * 0.3 * k; if (Math.floor(v * 7) !== Math.floor((v - 0.017) * 7)) welt.ton.spiel('wuerfelbecher', { tonhoehe: 1.1 }); }, K.linear);
      let sie = wuerfeln(); if (letzte) sie = [2, 4, 1]; else while (summe(sie) === summe(ich)) sie = wuerfeln(); await this.wurf(1, sie, new Vector3(0.12, 0, -0.17)); await bew.warte(0.8);
      if (letzte) { // Sie guckt unschuldig aus dem Fenster, und derweil kippt ein Würfel nach dem anderen auf die Sechs
        kaethe.geste('seufzen'); await bew.warte(0.6); kaethe.blick(new Vector3(mitte.x + 3.5, mitte.y + 1.4, mitte.z + 0.4)); nachbar?.blick(new Vector3(mitte.x + 3.5, mitte.y + 1.4, mitte.z + 0.4)); await bew.warte(0.8); kaethe.geste('reichen'); await bew.warte(0.4);
        for (const k of [2, 0, 1]) { const m = this.wuerfel[1][k], a = m.quaternion.clone(), e = lage(6, 0.2), o = m.position.clone(); welt.ton.spiel('klick', { tonhoehe: 1.3 }); await bew.tween(0.34, (v) => { m.quaternion.slerpQuaternions(a, e, v); m.position.y = o.y + Math.sin(v * Math.PI) * 0.018; m.position.x = o.x + v * 0.012; }); await bew.warte(0.28); }
        sie = [6, 6, 6]; nachbar?.blick(this.wuerfel[1][1].getWorldPosition(new Vector3())); await bew.warte(0.5); nachbar?.geste('schuetteln'); kaethe.blick(kamera.position.clone()); kaethe.geste('freuen'); await bew.warte(0.9);
      } else { kaethe.blick(kamera.position.clone()); kaethe.geste(summe(sie) > summe(ich) ? 'freuen' : 'schultern'); }
      this.stand[summe(sie) > summe(ich) ? 0 : 1]++; welt.ton.spiel('stift'); this.zettel(); await bew.warte(1.2);
    }
  }
}
const EBENE = (z: number) => new Plane(new Vector3(0, 0, 1), -z);
