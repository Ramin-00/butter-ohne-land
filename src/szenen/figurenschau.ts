import { AmbientLight, BoxGeometry, Color, DirectionalLight, Group, Mesh, PerspectiveCamera, PlaneGeometry, PointLight, Vector3 } from 'three';
import { tinte } from '../kern/farben';
import { tintenMaterial } from '../kern/material';
import { Szene } from '../kern/szene';
import { Figur, FIGUREN, type Geste } from '../modelle/figur';
import { modell } from '../modelle/modelle';

/**
 * Musterbogen: ?szene=figurenschau · &f=kaethe_1976 (Brustbild; &ganz=1 ganze Figur; mehrere mit Komma)
 * &g=winken (Geste) · &sitz=1 · &geh=1 · &rede=1 · &beule=1 · &dreh=0.6 · &m=waage (Modell, &gr=0.5 Bildhöhe, &von=0.6 Blickwinkel)
 */
export default class Figurenschau extends Szene {
  kamera = new PerspectiveCamera(24, 16 / 9, 0.1, 80);
  figuren: Figur[] = [];
  private drehteller: Group | null = null;
  private q = new URLSearchParams(location.search);
  async bauen() {
    const q = this.q; const s = this.szene;
    const sonne = new DirectionalLight(new Color(1, 0, 0), 2.6); sonne.position.set(-3.2, 5, 5); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.02;
    const c = sonne.shadow.camera; c.left = -6; c.right = 6; c.top = 5; c.bottom = -3; s.add(sonne, new AmbientLight(new Color(1, 0, 0), 1.35));
    const wand = q.get('wand'); const boden = new Mesh(new PlaneGeometry(60, 30), tintenMaterial({ farbe: tinte(0) })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true; s.add(boden);
    if (wand) { const w = new Mesh(new PlaneGeometry(40, 20), tintenMaterial({ farbe: tinte(Number(wand)) })); w.position.z = -1.6; w.receiveShadow = true; s.add(w); }
    const m = q.get('m');
    if (m) {
      const gr = Number(q.get('gr') ?? 1), von = Number(q.get('von') ?? 0.5), hoch = Number(q.get('hoch') ?? 0.45); const g = (this.drehteller = new Group());
      m.split(',').forEach((n, i, a) => { const o = modell(n, [gr / 2, gr / 2, gr / 2]); o.position.x = (i - (a.length - 1) / 2) * Number(q.get('abstand') ?? gr); g.add(o); }); s.add(g);
      const d = gr / 2 / Math.tan((12 * Math.PI) / 180) * 1.25; const mitte = Number(q.get('mitte') ?? gr * 0.42); this.kamera.position.set(Math.sin(von) * Math.cos(hoch) * d, mitte + Math.sin(hoch) * d, Math.cos(von) * Math.cos(hoch) * d); this.kamera.lookAt(0, mitte, 0); this.kamera.near = d * 0.1; this.kamera.updateProjectionMatrix();
      if (q.get('butter')) { const p = new PointLight(new Color(0, 1, 0), 3); p.position.set(0, gr, gr * 0.6); s.add(p); }
      return;
    }
    const f = q.get('f'); const namen = f ? f.split(',') : Object.keys(FIGUREN).filter((n) => n !== 'kind'); const proReihe = f ? namen.length : 10;
    // Aufstellung wie beim Gruppenbild: hinten auf der Bank
    if (!f) for (let r = 0; r < 2; r++) { const st = new Mesh(new BoxGeometry(12, 0.75 * (2 - r), 1.4), tintenMaterial({ farbe: tinte(0) })); st.position.set(0, 0.375 * (2 - r), -2.8 + r * 1.4); st.receiveShadow = st.castShadow = true; s.add(st); }
    namen.forEach((n, i) => {
      const fig = new Figur(FIGUREN[n]); const reihe = Math.floor(i / proReihe), sp = i % proReihe, anz = Math.min(proReihe, namen.length - reihe * proReihe);
      fig.objekt.position.set((sp - (anz - 1) / 2) * (f ? 0.95 : 1.08), f ? 0 : 0.75 * (2 - reihe), f ? 0 : -2.7 + reihe * 1.4); fig.objekt.rotation.y = Number(q.get('dreh') ?? 0); s.add(fig.objekt); this.figuren.push(fig);
      if (q.get('sitz')) { fig.setz(true); fig.sofort(); const b = modell('bank', [0.7, 0.45, 0.4]); if (b.userData.platzhalter) { b.position.set(fig.objekt.position.x, 0, -0.06); s.add(b); } }
      if (q.get('rede')) fig.sprich(true); if (q.get('beule')) fig.beule(true);
      if (q.get('geh')) { const hin = async () => { for (;;) { await fig.gehe(new Vector3(fig.objekt.position.x + 1.2, 0, 0.8)); await fig.gehe(new Vector3(fig.objekt.position.x - 1.2, 0, 0)); } }; void hin(); }
      const g = q.get('g'); if (g) { const los = async () => { for (;;) { await this.bew.warte(0.3); await fig.geste(g as Geste); fig.beule(false); } }; void los(); }
    });
    if (!f) { this.kamera.position.set(0, 2.6, 15); this.kamera.lookAt(0, 1.62, -1); this.kamera.fov = 23; }
    else if (q.get('ganz')) { const w = Math.max(2.1, namen.length * 0.95 * 0.62); this.kamera.position.set(0.3, 1.5, (w / 2 / Math.tan((12 * Math.PI) / 180)) * 1.05); this.kamera.lookAt(0, 0.86, 0); }
    else { const w = Math.max(1.02, namen.length * 0.95 * 0.6); this.kamera.position.set(0.12, 1.5, (w / 2 / Math.tan((12 * Math.PI) / 180)) * 1.05); this.kamera.lookAt(0, 1.32, 0); if (!q.get('g')) this.figuren.forEach((x) => x.blick(this.kamera.position)); }
    this.kamera.updateProjectionMatrix();
  }
  tick(dt: number, zeit: number) { for (const f of this.figuren) f.tick(dt, zeit); if (this.drehteller && this.q.get('teller')) this.drehteller.rotation.y += dt * 0.4; }
  groesse(b: number, h: number) { this.kamera.aspect = b / h; this.kamera.updateProjectionMatrix(); }
}
