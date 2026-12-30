import { AmbientLight, Box3, Color, DirectionalLight, Group, Mesh, PerspectiveCamera, PlaneGeometry, PointLight, Vector3 } from 'three';
import { Szene } from '../kern/szene';
import { tinte } from '../kern/farben';
import { tintenMaterial } from '../kern/material';
import { hatModell, modell } from '../modelle/modelle';

/**
 * WERKBANK, keine Spielszene. Zeigt Modelle im echten Drucklook.
 *   ?szene=modellschau&m=goldbutt           ein Modell (dreht sich nicht, w/n bestimmen den Blick)
 *   ?szene=modellschau&m=butter,kaese       mehrere nebeneinander in wahrer Größe
 *   ?szene=modellschau&datei=waren          alle aus einer Datei, wahre Größe
 *   ?szene=modellschau                      Übersicht: alles auf gleiche Größe gebracht
 * w = Drehwinkel (Grad, 35) · n = Neigung (18) · d = Abstandsfaktor (1) · x,y = Ziel verschieben (Anteil der Größe) · grund = petrol|papier
 * butterlicht=1 schaltet Butterlicht dazu · dreh=1 lässt drehen
 */
const DATEIEN: Record<string, string[]> = {
  schiff: ['goldbutt', 'goldbutt_klein'],
  waren: ['butter', 'kaese', 'fleisch', 'kaffee', 'tee', 'zigaretten', 'schnaps', 'wein', 'parfuem', 'schokolade', 'zigaretten_klein', 'schnaps_klein', 'kaffee_klein', 'tee_klein'],
  deck: ['tresen', 'kasse', 'mikrofon', 'regal', 'bullauge', 'lampe', 'drahtkorb', 'bank', 'automat', 'muenzteller', 'muenze', 'kursschreiber'],
  stadt: ['haus_a', 'haus_b', 'haus_c', 'haus_d', 'haus_e', 'haus_f', 'leuchtturm_alt', 'maritim', 'passat', 'molenfeuer', 'bus', 'auto_a', 'auto_b', 'gangway', 'poller', 'laterne', 'zollbude', 'baum', 'moewe', 'kutter', 'strandkorb'],
  laden: ['ladentheke', 'ladenregal', 'waage', 'gewicht_50', 'gewicht_100', 'gewicht_250', 'butterblock', 'draht', 'ladentuer', 'radio', 'zeitung', 'stuhl'],
  kueche: ['tisch', 'brot', 'brotscheibe', 'brett', 'messer', 'butterdose', 'teller', 'tasse', 'kanne', 'kuechenlampe', 'kuechenfenster'],
};

export default class Modellschau extends Szene {
  kamera = new PerspectiveCamera(28, 16 / 9, 0.1, 1000);
  private q = new URLSearchParams(location.search);
  private buehne = new Group();
  private ziel = new Vector3();
  private masse = new Vector3(1, 1, 1);
  private zahl(k: string, v: number) { return Number(this.q.get(k) ?? v); }

  async bauen() {
    const m = this.q.get('m')?.split(','), datei = this.q.get('datei');
    const namen = m ?? (datei ? DATEIEN[datei] : Object.values(DATEIEN).flat().filter(hatModell));
    const uebersicht = !m && !datei;
    const kaesten = namen.map((n) => { const o = modell(n); const b = new Box3().setFromObject(o); return { o, b, g: b.getSize(new Vector3()) }; });
    if (uebersicht) {
      const spalten = Math.ceil(Math.sqrt(namen.length * 2.1));
      kaesten.forEach(({ o, b, g }, i) => {
        const s = 1 / Math.max(g.x, g.y, g.z), h = new Group(); const mitte = b.getCenter(new Vector3());
        o.position.set(-mitte.x, -b.min.y, -mitte.z); h.add(o); h.scale.setScalar(s); h.rotation.y = -0.5;
        h.position.set((i % spalten) * 1.35, 0, Math.floor(i / spalten) * 1.7); this.buehne.add(h);
      });
    } else {
      let x = 0; const luft = Math.max(...kaesten.map((k) => k.g.x)) * 0.18;
      const w = kaesten.length > 1 ? (-this.zahl('w', 28) * Math.PI) / 180 : 0;
      for (const { o, b, g } of kaesten) {
        const h = new Group(), breite = Math.abs(Math.cos(w)) * g.x + Math.abs(Math.sin(w)) * g.z; // jedes Modell dreht sich an seinem Platz
        o.position.y = -b.min.y; h.add(o); h.rotation.y = w; h.position.x = x + breite / 2; x += breite + luft; this.buehne.add(h);
      }
    }
    this.szene.add(this.buehne);
    const k = new Box3().setFromObject(this.buehne); k.getCenter(this.ziel); k.getSize(this.masse);
    const r = this.masse.length() / 2;

    const boden = new Mesh(new PlaneGeometry(r * 60, r * 60), tintenMaterial({ farbe: this.q.get('grund') === 'petrol' ? tinte(1) : tinte(0), schatten: 0.8 }));
    boden.rotation.x = -Math.PI / 2; boden.position.set(this.ziel.x, -r * 0.0005, this.ziel.z); boden.receiveShadow = true; this.szene.add(boden);
    const sonne = new DirectionalLight(new Color(1, 0, 0), 2.7);
    sonne.position.copy(this.ziel).add(new Vector3(-0.55, 1, 0.75).multiplyScalar(r * 3)); sonne.target.position.copy(this.ziel);
    sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = r * 0.0015;
    Object.assign(sonne.shadow.camera, { left: -r * 1.3, right: r * 1.3, top: r * 1.3, bottom: -r * 1.3, near: r * 0.5, far: r * 7 });
    this.szene.add(sonne, sonne.target, new AmbientLight(new Color(1, 0, 0), 1.25));
    if (this.q.has('butterlicht')) { const p = new PointLight(new Color(0, 1, 0), 5 * r * r, r * 4); p.position.copy(this.ziel).add(new Vector3(-r * 0.4, r * 0.7, r * 0.8)); this.szene.add(p); }
    this.blick();
  }
  private blick() {
    const w = ((this.buehne.children.length > 1 ? 0 : this.zahl('w', 35)) * Math.PI) / 180, n = (this.zahl('n', this.buehne.children.length > 12 ? 32 : 18) * Math.PI) / 180;
    const richtung = new Vector3(Math.sin(w) * Math.cos(n), Math.sin(n), Math.cos(w) * Math.cos(n));
    const breit = Math.abs(Math.cos(w)) * this.masse.x + Math.abs(Math.sin(w)) * this.masse.z;
    const hoch = Math.cos(n) * this.masse.y + Math.sin(n) * (Math.abs(Math.sin(w)) * this.masse.x + Math.abs(Math.cos(w)) * this.masse.z);
    const tan = Math.tan((this.kamera.fov * Math.PI) / 360), r = this.masse.length() / 2;
    const e = (Math.max(hoch, breit / this.kamera.aspect) * 0.56 / tan + r * 0.5) * this.zahl('d', this.buehne.children.length > 20 ? 0.8 : 1);
    const z = this.ziel.clone().add(new Vector3(this.zahl('x', 0) * this.masse.x, this.zahl('y', 0) * this.masse.y, 0));
    this.kamera.position.copy(z).addScaledVector(richtung, e); this.kamera.lookAt(z);
    this.kamera.near = Math.max(e - r * 2.2, e * 0.05); this.kamera.far = e + r * 12; this.kamera.updateProjectionMatrix();
  }
  groesse(b: number, h: number) { this.kamera.aspect = b / h; this.blick(); }
  tick(dt: number) { if (this.q.has('dreh')) this.buehne.children.forEach((o) => (o.rotation.y += dt * 0.5)); }
}
