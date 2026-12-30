import { AmbientLight, Color, CylinderGeometry, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, ShaderMaterial, SphereGeometry, SpotLight, TorusGeometry, Vector3 } from 'three';
import type { Jahr } from '../../daten/typen';
import { Feder, klemm, wuerfel } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { modell, hatModell } from '../../modelle/modelle';
import { Bau, Blatt, JOST, T, TITEL, type Stift, AMT } from './bau';

const W = tinte(0), D = tinte(0.96), RD = tinte(0.95, 0, 0.8), ROT = tinte(0, 0, 0.95), RB = tinte(0.9, 0, 0.95);

/** So sieht das Zwischendeck in jedem Jahr aus */
interface Stil { sockel: Color; leiste: Color; lampe: 'kugel' | 'roehre' | 'strahler'; boden: 'schach' | 'platten' | 'noppen'; platte: (c: Stift, b: number, h: number) => void; regal: 'holz' | 'blech' | 'draht'; plakate: ((c: Stift, b: number, h: number) => void)[] }

const wellen = (c: Stift, b: number, y0: number, h: number, n: number, farbe: string) => { c.strokeStyle = farbe; c.lineWidth = h / n / 2.4; for (let i = 0; i < n; i++) { c.beginPath(); for (let x = -20; x <= b + 20; x += 6) c.lineTo(x, y0 + (i + 0.5) * (h / n) + Math.sin(x / 26 + i) * h / n / 3); c.stroke(); } };
const schrift = (c: Stift, t: string, x: number, y: number, gr: number, farbe: string = T.petrol, art = TITEL, aus: CanvasTextAlign = 'center') => { c.font = art.startsWith('6') ? art : `${gr}px ${art}`; c.textAlign = aus; c.textBaseline = 'middle'; c.fillStyle = farbe; c.fillText(t, x, y); };
const P = {
  schiff: (c: Stift, b: number, h: number) => { c.fillStyle = T.rot; c.fillRect(0, 0, b, h * 0.52); c.fillStyle = T.papier; c.beginPath(); c.arc(b * 0.7, h * 0.24, b * 0.15, 0, 7); c.fill(); wellen(c, b, h * 0.52, h * 0.22, 4, T.petrol); c.fillStyle = T.petrol; c.beginPath(); c.moveTo(b * 0.12, h * 0.42); c.lineTo(b * 0.9, h * 0.42); c.lineTo(b * 0.8, h * 0.54); c.lineTo(b * 0.2, h * 0.54); c.fill(); c.fillStyle = T.papier; c.fillRect(b * 0.28, h * 0.33, b * 0.42, h * 0.09); schrift(c, 'Leinen los!', b / 2, h * 0.86, b * 0.15); },
  tanz: (c: Stift, b: number, h: number) => { c.fillStyle = T.petrol; c.fillRect(0, 0, b, h); c.lineWidth = b * 0.07; [T.rot, T.papier, T.rot, T.papier].forEach((f, i) => { c.strokeStyle = f; c.beginPath(); c.arc(b * 0.1, h * 0.8, b * (0.3 + i * 0.17), -1.6, 0.1); c.stroke(); }); schrift(c, 'Tanz', b * 0.62, h * 0.12, b * 0.22, T.papier); schrift(c, 'an Bord', b * 0.62, h * 0.24, b * 0.13, T.papier); },
  bingo: (c: Stift, b: number, h: number) => { schrift(c, 'Bingo', b / 2, h * 0.14, b * 0.25, T.rot); c.strokeStyle = T.petrol; c.lineWidth = 4; const z = wuerfel(4); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = b * (0.14 + i * 0.18), y = h * (0.3 + j * 0.14); c.strokeRect(x, y, b * 0.18, h * 0.14); schrift(c, String(1 + Math.floor(z() * 74)), x + b * 0.09, y + h * 0.075, b * 0.1, T.petrol, JOST); } },
  halten: (c: Stift, b: number, h: number) => { c.fillStyle = T.rot; c.fillRect(0, 0, b, h * 0.2); schrift(c, 'Bitte', b / 2, h * 0.36, b * 0.16, T.petrol, JOST); schrift(c, 'eine Hand', b / 2, h * 0.52, b * 0.16, T.petrol, JOST); schrift(c, 'für das Schiff', b / 2, h * 0.68, b * 0.14, T.petrol, JOST); c.fillStyle = T.petrol; c.fillRect(0, h * 0.86, b, h * 0.14); },
  kreise: (c: Stift, b: number, h: number) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? T.rot : T.petrol; c.beginPath(); c.arc(b * (i + 0.5) / 3, h * (j + 0.5) / 4, b * 0.14, 0, 7); c.fill(); c.fillStyle = T.papier; c.beginPath(); c.arc(b * (i + 0.5) / 3, h * (j + 0.5) / 4, b * 0.06, 0, 7); c.fill(); } },
  dreieck: (c: Stift, b: number, h: number) => { c.fillStyle = T.petrol; c.beginPath(); c.moveTo(0, 0); c.lineTo(b, 0); c.lineTo(0, h * 0.7); c.fill(); c.fillStyle = T.rot; c.beginPath(); c.moveTo(b, h); c.lineTo(b, h * 0.45); c.lineTo(b * 0.3, h); c.fill(); schrift(c, 'Tanztee', b * 0.36, h * 0.13, b * 0.17, T.papier, JOST); schrift(c, 'mittwochs', b * 0.3, h * 0.24, b * 0.1, T.papier, JOST); },
  // abgenommen: nur Klebstreifen und der helle Umriss bleiben
  weg: (c: Stift, b: number, h: number) => { c.strokeStyle = T.zart; c.lineWidth = 6; c.strokeRect(8, 8, b - 16, h - 16); c.fillStyle = T.petrol; for (const [x, y, r] of [[20, 20, -0.7], [b - 20, 20, 0.7], [20, h - 20, 0.7]] as const) { c.save(); c.translate(x, y); c.rotate(r); c.fillRect(-26, -8, 52, 16); c.restore(); } },
};
const M = {
  bumerang: (c: Stift, b: number, h: number) => { const z = wuerfel(9); c.lineCap = 'round'; for (let i = 0; i < 90; i++) { c.save(); c.translate(z() * b, z() * h); c.rotate(z() * 6.3); c.strokeStyle = i % 5 ? T.petrol : T.rot; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 13, 0.3, 2.4); c.stroke(); c.restore(); } },
  striche: (c: Stift, b: number, h: number) => { c.fillStyle = T.petrol; const z = wuerfel(3); for (let i = 0; i < 260; i++) c.fillRect(z() * b, z() * h, 14 + z() * 26, 2.5); },
  karo: (c: Stift, b: number, h: number) => { c.strokeStyle = T.petrol; c.lineWidth = 2.5; for (let x = 0; x < b; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(b, y); c.stroke(); } },
  sprenkel: (c: Stift, b: number, h: number) => { const z = wuerfel(7); for (let i = 0; i < 420; i++) { c.fillStyle = i % 6 ? T.petrol : T.rot; c.beginPath(); c.arc(z() * b, z() * h, 1.5 + z() * 2.6, 0, 7); c.fill(); } },
};
export const STIL: Record<Jahr, Stil> = {
  1976: { sockel: D, leiste: ROT, lampe: 'kugel', boden: 'schach', platte: M.bumerang, regal: 'holz', plakate: [P.schiff, P.kreise] },
  1978: { sockel: RB, leiste: W, lampe: 'kugel', boden: 'schach', platte: M.striche, regal: 'holz', plakate: [P.tanz, P.bingo] },
  1981: { sockel: D, leiste: W, lampe: 'roehre', boden: 'platten', platte: M.karo, regal: 'blech', plakate: [P.bingo, P.schiff] },
  1985: { sockel: D, leiste: D, lampe: 'roehre', boden: 'noppen', platte: M.karo, regal: 'blech', plakate: [P.halten, P.bingo] },
  1996: { sockel: tinte(0, 0, 0.95), leiste: D, lampe: 'strahler', boden: 'noppen', platte: M.sprenkel, regal: 'draht', plakate: [P.dreieck, P.tanz] },
  1999: { sockel: D, leiste: W, lampe: 'strahler', boden: 'noppen', platte: M.sprenkel, regal: 'draht', plakate: [P.weg, P.dreieck] },
};

/** Treppe: oben rechts herein, unten Mitte heraus. */
export const TREPPE = { oben: new Vector3(2.75, 2.0, -3.05), unten: new Vector3(0.95, 0, -3.05) };
export const DECKE = 2.2, WAND = -3.6, FRONT = -0.4;

/** Blick durchs Bullauge: schreibt direkt die Platten. Der Horizont bleibt waagerecht, das Schiff rollt. */
function aussicht(nacht: boolean) {
  return new ShaderMaterial({
    uniforms: { uZeit: { value: 0 }, uRoll: { value: 0 }, uHub: { value: 0 }, uFahrt: { value: 0 }, uSee: { value: 0.2 }, uNacht: { value: nacht ? 1 : 0 } },
    vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=uv; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec2 v; varying vec3 w; uniform float uZeit,uRoll,uHub,uFahrt,uSee,uNacht;
      void main(){ vec2 p=vec2(w.x,w.y-1.52); float s=sin(uRoll),k=cos(uRoll); p=mat2(k,s,-s,k)*p; p.y+=uHub;
        float x=p.x+uFahrt; float dn=sin(x*7.+uZeit*.9)*.012+sin(x*17.-uZeit*1.4)*.006; float h=p.y+dn*(1.+uSee*6.);
        float P=0.; if(h<0.){ P=1.; float t=-h; float b=1.-t*1.6; for(int i=1;i<6;i++){ float yy=.028*float(i)*float(i)*.7+.02; float wl=sin(x*(26.-float(i)*3.4)+float(i)*2.1+uZeit*(1.+float(i)*.35)); if(abs(t-yy-wl*.006*float(i))<.0035*float(i)*.8 && wl>-.1-uSee*.5) P=0.; } }
        else { P=uNacht>.5?.9:0.; float wo=sin(x*2.3+uZeit*.05)*.5+sin(x*5.1+1.7)*.25; if(uSee>.6 && h>.06 && h<.13+.05*wo) P=.96; if(uNacht<.5&&uSee<=.6&& abs(h-.16-.02*wo)<.006*wo) P=1.; }
        float r=length(v-.5); if(r>.485) P=1.; gl_FragColor=vec4(P,0.,0.,.5); }`,
  });
}

export class Raum {
  readonly wurzel = new Group();
  readonly sonne = new DirectionalLight(tinte(1), 2.2);
  readonly umlicht = new AmbientLight(tinte(1), 1);
  readonly butter = new SpotLight(tinte(0, 1, 0), 0, 0, 1.15, 0.8, 0.12);
  readonly lampen: { o: Object3D; x: Feder }[] = [];
  private augen: ShaderMaterial; private lamellen: InstancedMesh; private endleiste: Mesh; private griffe: Group;
  /** Rollladen: 0 = zu, 1 = offen */
  readonly laden = new Feder(0, 0, 60, 11);
  private zittern = 0; private letzteLage = -1; private kette: Group;
  readonly roll = { wert: 0, hub: 0 };
  readonly stil: Stil;
  private nLam = 27;

  constructor(readonly jahr: Jahr, nacht: boolean, private seegang: number) {
    const s = (this.stil = STIL[jahr]); const w = this.wurzel;
    // --- Kundenraum
    const b = new Bau();
    b.kasten(7, 1.0, 0.06, 0, 0.5, WAND + 0.02, s.sockel);
    b.kasten(7, 0.05, 0.1, 0, 1.02, WAND + 0.04, s.leiste, { fase: 0.015 });
    for (const x of [-2.25, -0.75, 0.75, 2.25]) { b.kasten(0.1, 1.24, 0.05, x, 1.64, WAND + 0.02, W); for (let i = 0; i < 7; i++) b.dazu(new SphereGeometry(0.013, 6, 4), D, x, 1.12 + i * 0.16, WAND + 0.05); }
    // Deckenspanten und Rohre
    for (const z of [-1.15, -1.95]) b.kasten(7, 0.12, 0.1, 0, DECKE - 0.05, z, W, { fase: 0.01 });
    b.rohr([[-3.4, 2.06, -3.42], [-0.2, 2.06, -3.42], [0.3, 2.06, -3.42], [0.36, 1.95, -3.42], [0.36, 0.2, -3.42]], 0.045, D);
    b.rohr([[-3.4, 1.96, -3.46], [0.12, 1.96, -3.46], [0.2, 1.88, -3.46], [0.2, 0.1, -3.46]], 0.028, RB);
    for (const x of [-2.6, -1.35, -0.1]) b.kasten(0.05, 0.2, 0.12, x, 2.03, -3.45, W);
    b.dazu(new TorusGeometry(0.085, 0.016, 8, 20), ROT, 0.36, 1.3, -3.34); b.rolle(0.014, 0.014, 0.1, 0.36, 1.3, -3.38, D, { rx: Math.PI / 2 }); b.kasten(0.15, 0.016, 0.016, 0.36, 1.3, -3.34, ROT); b.kasten(0.016, 0.15, 0.016, 0.36, 1.3, -3.34, ROT);
    // Treppe (Wangen, Stufen, Handlauf)
    const { oben: o, unten: u } = TREPPE, n = 9, L = Math.hypot(o.x - u.x, o.y), wi = Math.atan2(o.y, o.x - u.x);
    for (const z of [-3.42, -2.66]) b.kasten(L + 0.35, 0.2, 0.04, (o.x + u.x) / 2, o.y / 2 - 0.06, z, z > -3 ? RB : D, { rz: wi });
    for (let i = 0; i < n; i++) b.kasten(0.27, 0.035, 0.74, u.x + ((o.x - u.x) * (i + 0.6)) / n, (o.y * (i + 0.6)) / n - 0.05, -3.04, i % 2 ? W : W, { fase: 0.008 });
    b.rohr([[u.x - 0.15, 0.1, -2.62], [u.x - 0.15, 0.85, -2.62], [u.x, 0.98, -2.62], [o.x, 0.98 + o.y, -2.62]], 0.024, D);
    w.add(b.fertig({ linie: 0.22 }));
    // Wand (Papier) und Decke mit Treppenloch
    const g = new Bau();
    g.kasten(7, 2.4, 0.04, 0, 1.2, WAND - 0.02, W);
    g.kasten(4.6, 0.12, 3.4, -1.5, DECKE + 0.06, -1.9, W); g.kasten(2.9, 0.12, 2.2, 2.2, DECKE + 0.06, -1.3, W);
    for (const x of [-3.2, 3.6]) g.kasten(0.05, 2.4, 4, x, 1.2, -1.8, W);
    w.add(g.fertig({ linie: 0.6, wirft: false }));
    // Boden
    const bo = new Blatt(1024, 512).zeichne((c, B, H) => { c.fillStyle = T.petrol; c.fillRect(0, 0, B, H); c.fillStyle = s.boden === 'noppen' ? T.halb : T.papier; if (s.boden === 'schach') { for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) c.fillRect(i * 64, j * 64, 64, 64); } else if (s.boden === 'platten') { for (let i = 0; i < 9; i++) c.fillRect(i * 128, 0, 3, H); for (let i = 0; i < 5; i++) c.fillRect(0, i * 128, B, 3); } else for (let i = 0; i < 40; i++) for (let j = 0; j < 20; j++) { c.beginPath(); c.arc(i * 26 + 10, j * 26 + 10, 5, 0, 7); c.fill(); } });
    const bt = bo.tafel(7, 3.5, { schatten: 1, linie: 0.4 }); bt.rotation.x = -Math.PI / 2; bt.position.set(0, 0, -1.85); w.add(bt);
    // Bullaugen
    this.augen = aussicht(nacht); this.augen.uniforms.uSee.value = seegang;
    for (const x of [-1.86, -1.06, -0.26]) {
      const f = new Mesh(new CylinderGeometry(0.24, 0.24, 0.01, 40), this.augen); f.rotation.x = Math.PI / 2; f.geometry.dispose(); f.geometry = new PlaneGeometry(0.5, 0.5) as never; f.rotation.set(0, 0, 0); f.position.set(x, 1.52, WAND + 0.012); w.add(f);
      const m = modell('bullauge', [0.6, 0.6, 0.15]); if (hatModell('bullauge')) { m.position.set(x, 1.52 - (m.userData.mitte ? 0 : 0.3), WAND + 0.02); w.add(m); m.traverse((q) => { q.castShadow = false; }); }
      else { const r = new Bau(); r.dazu(new TorusGeometry(0.265, 0.04, 10, 36), W, x, 1.52, WAND + 0.03); for (let i = 0; i < 8; i++) r.dazu(new SphereGeometry(0.014, 6, 5), D, x + Math.cos(i * 0.785) * 0.265, 1.52 + Math.sin(i * 0.785) * 0.265, WAND + 0.075); w.add(r.fertig({ linie: 0.8 })); }
    }
    // Bank unter den Bullaugen
    const bank = modell('bank', [1.6, 0.9, 0.6]); bank.position.set(-1.45, 0, -3.2); w.add(bank);
    s.plakate.forEach((fn, i) => { const t = new Blatt(256, 360).zeichne(fn).tafel(0.36, 0.5, { schatten: 0.4 }); t.position.set(i ? 0.72 : -2.42, 1.52, WAND + 0.05); t.rotation.z = i ? 0.02 : -0.015; w.add(t); });

    // --- Der Laden selbst: Rahmen der Öffnung
    const k = new Bau();
    k.kasten(4.4, 0.34, 0.16, 0, 2.23, FRONT + 0.02, D, { fase: 0.02 });
    for (const x of [-1.62, 1.62]) k.kasten(0.7, 2.3, 0.14, x, 1.15, FRONT + 0.02, D, { fase: 0.02 });
    k.kasten(4.4, 0.95, 0.06, 0, 0.47, FRONT - 0.02, s.sockel === D ? RB : D);
    w.add(k.fertig({ linie: 0.33 }));
    // Schienen
    const sch = new Bau(); for (const x of [-1.28, 1.28]) sch.kasten(0.05, 1.3, 0.05, x, 1.5, FRONT + 0.1, W); w.add(sch.fertig({ linie: 0.71 }));
    // Rollladen: Lamellen instanziert
    this.lamellen = new InstancedMesh(new Bau().kasten(2.56, 0.036, 0.022, 0, 0.004, 0, W, { fase: 0.009, seg: 1 }).kasten(2.56, 0.012, 0.012, 0, -0.018, 0, D).fertig().geometry, tintenMaterial({ vertexfarben: true, linie: 0.52 }), this.nLam);
    this.lamellen.castShadow = true; this.lamellen.receiveShadow = true; this.lamellen.frustumCulled = false; w.add(this.lamellen);
    this.endleiste = new Bau().kasten(2.56, 0.07, 0.05, 0, 0, 0, RB, { fase: 0.012 }).kasten(0.22, 0.03, 0.05, 0, -0.01, 0.04, W, { fase: 0.01 }).fertig({ linie: 0.9 }); w.add(this.endleiste); this.griffe = new Group();
    // Girlande aus Etiketten (1981 mit den belegten Bordpreisen, Q-REG-04)
    this.kette = new Group(); w.add(this.kette); this.girlande();

    // --- Licht
    this.sonne.position.set(-1.6, 4.2, 3.2); this.sonne.target.position.set(0.2, 0.8, -1.2); this.sonne.castShadow = true;
    this.sonne.shadow.mapSize.set(2048, 2048); const c = this.sonne.shadow.camera; c.left = -2.8; c.right = 2.8; c.top = 2.4; c.bottom = -2.4; c.near = 0.5; c.far = 9; this.sonne.shadow.bias = -0.0006; this.sonne.shadow.normalBias = 0.02;
    this.butter.position.set(0, 2.05, 0.35); this.butter.target.position.set(0, 1.0, -2.6);
    w.add(this.sonne, this.sonne.target, this.umlicht, this.butter, this.butter.target);
    this.lampenBauen();
    this.tick(0.016, 0, 0);
  }
  private lampenBauen() {
    const art = this.stil.lampe;
    for (const [x, z] of [[-1.15, -2.3], [0.55, -2.3]] as const) {
      let o: Object3D;
      if (art === 'kugel') o = modell('lampe', [0.3, 0.25, 0.3]);
      else if (art === 'roehre') { o = new Group(); o.add(new Bau().kasten(0.9, 0.05, 0.14, 0, -0.12, 0, D, { fase: 0.015 }).rolle(0.022, 0.022, 0.86, 0, -0.17, 0, W, { rz: Math.PI / 2 }).rolle(0.006, 0.006, 0.12, -0.35, -0.05, 0, D).rolle(0.006, 0.006, 0.12, 0.35, -0.05, 0, D).fertig({ linie: 0.45, wirft: false, schatten: 0.3 })); }
      else { o = new Group(); o.add(new Bau().rolle(0.008, 0.008, 0.16, 0, -0.08, 0, D).rolle(0.05, 0.1, 0.16, 0, -0.22, 0, x < 0 ? ROT : D).rolle(0.085, 0.085, 0.01, 0, -0.302, 0, W).fertig({ linie: 0.45, wirft: false })); }
      o.position.set(x, DECKE - 0.02, z); this.wurzel.add(o); this.lampen.push({ o, x: new Feder(0, 0, 22, 1.1) });
    }
  }
  private girlande() {
    const texte: [string, string?][] = this.jahr === 1981
      ? [['Stange Zigaretten', '18 DM'], ['Weinbrand 1 Liter', '18 DM'], ['½ Pfund Kaffee', '3,75 DM'], ['2 Pfund Butter', '7,20 DM']]
      : this.jahr === 1999 ? [['Käse'], ['Tee']] : [['Butter'], ['Kaffee'], ['Schnaps'], ['Käse']];
    const n = texte.length, B = this.jahr === 1981 ? 0.29 : 0.24, H = this.jahr === 1981 ? 0.161 : 0.11, x0 = this.jahr === 1999 ? 0.05 : -0.27, spanne = this.jahr === 1999 ? 0.85 : this.jahr === 1981 ? 1.19 : 1.16;
    const seil: [number, number, number][] = []; for (let i = 0; i <= 24; i++) { const t = i / 24; seil.push([x0 + t * spanne, 2.09 - Math.sin(t * Math.PI) * 0.05, FRONT + 0.13]); }
    this.kette.add(new Bau().rohr(seil, 0.004, D, 48).fertig({ linie: 0.1, wirft: false }));
    texte.forEach(([a, p], i) => {
      const t = (i + 0.5) / n; const bl = new Blatt(360, Math.round(360 * H / B)).zeichne((c, b, h) => { c.strokeStyle = T.petrol; c.lineWidth = 5; c.strokeRect(9, 9, b - 18, h - 18); if (p) { schrift(c, a, b / 2, h * 0.27, 33, T.petrol, TITEL); schrift(c, p, b / 2, h * 0.66, 68, T.rot, TITEL); } else schrift(c, a, b / 2, h * 0.53, 74, i % 2 ? T.rot : T.petrol, TITEL); });
      const g = new Group(); g.position.set(x0 + t * spanne, 2.09 - Math.sin(t * Math.PI) * 0.05, FRONT + 0.14); const m = bl.tafel(B, H, { doppelt: true, schatten: 0.2 }); m.position.y = -H / 2; m.castShadow = true; g.add(m); g.rotation.z = (i % 2 ? 1 : -1) * 0.03; g.userData.ruhe = g.rotation.z; this.kette.add(g);
    });
  }
  /** Rollladenlage setzen (0 zu .. 1 offen) */
  ladenStoss(v: number) { this.zittern = Math.max(this.zittern, v); }
  tick(dt: number, zeit: number, roll: number) {
    this.roll.wert = roll; const u = this.augen.uniforms; u.uZeit.value = zeit; u.uRoll.value = -roll; u.uHub.value = Math.sin(zeit * 0.55) * (0.01 + this.seegang * 0.09); u.uFahrt.value += dt * 0.35;
    for (const l of this.lampen) { l.x.ziel = -roll * 1.6; l.x.tick(dt); l.o.rotation.z = l.x.wert; }
    this.kette.children.forEach((c, i) => { if (c.userData.ruhe !== undefined) { c.rotation.z = c.userData.ruhe - roll * 0.9 + Math.sin(zeit * 1.3 + i) * 0.015; } });
    this.laden.tick(dt); this.zittern *= Math.exp(-dt * 7);
    const lage = klemm(this.laden.wert, -0.02, 1.02) + this.zittern * 0.004 * Math.sin(zeit * 70);
    if (Math.abs(lage - this.letzteLage) > 1e-5) {
      this.letzteLage = lage; const unten = 0.985 + lage * 1.14, m = new Matrix4(); // hängt unten einen Spalt offen
      for (let i = 0; i < this.nLam; i++) { const y = unten + 0.06 + i * 0.0465; const oben = 2.13; if (y > oben) m.makeScale(0, 0, 0); else m.makeTranslation(0, y, FRONT + 0.1 + this.zittern * 0.006 * Math.sin(i * 1.7 + zeit * 60)); this.lamellen.setMatrixAt(i, m); }
      this.lamellen.instanceMatrix.needsUpdate = true; this.endleiste.position.set(0, unten + 0.015, FRONT + 0.1); this.endleiste.visible = lage < 0.985;
    }
  }
}

/** Kleiner Kursschreiber an der Wand: Papierstreifen, zwei rote Linien, Schiffchen, Restzeit. */
export class Kursschreiber {
  readonly objekt = new Group(); private blatt = new Blatt(512, 300); private spur: number[] = []; private naechste = 0; private letzte = -1;
  constructor() {
    if (hatModell('kursschreiber')) this.objekt.add(modell('kursschreiber', [0.5, 0.35, 0.12]));
    else { const b = new Bau(); b.kasten(0.5, 0.35, 0.1, 0, 0.175, 0, RD, { fase: 0.03, seg: 3 }); this.objekt.add(b.fertig({ linie: 0.15 })); }
    const t = this.blatt.tafel(0.41, 0.24, { schatten: 0.15, linie: 0.65 }); t.position.set(0, 0.185, 0.064); t.name = 'blatt'; this.objekt.add(t);
    this.male(-0.2, 0, 0, '');
  }
  /** fort: 0 = Linie hinaus, 1 = Linie zurück; davor negativ */
  tick(dt: number, fort: number, roll: number, zeit: number, rest: string) {
    this.naechste -= dt; if (this.naechste > 0) return; this.naechste = 0.12;
    if (fort !== this.letzte) { this.letzte = fort; } this.male(fort, roll, zeit, rest);
  }
  private male(fort: number, roll: number, zeit: number, rest: string) {
    const X = (f: number) => 96 + f * 320; const Y = (f: number) => 150 - Math.sin(klemm((f + 0.2) / 1.4) * Math.PI) * 58 + Math.sin(f * 31) * 4;
    this.blatt.zeichne((c, b, h) => {
      c.fillStyle = T.butter; c.globalAlpha = 0.9; c.fillRect(X(0), 0, X(1) - X(0), h - 62); c.globalAlpha = 1;
      c.strokeStyle = T.zart; c.lineWidth = 2; c.globalCompositeOperation = 'lighter'; for (let y = 24; y < h - 62; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(b, y); c.stroke(); } c.globalCompositeOperation = 'source-over';
      c.strokeStyle = T.rot; c.lineWidth = 8; for (const f of [0, 1]) { c.beginPath(); for (let y = 0; y <= h - 62; y += 8) c.lineTo(X(f) + Math.sin(y * 0.05 + f) * 3, y); c.stroke(); }
      c.strokeStyle = T.petrol; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (let f = -0.26; f <= fort; f += 0.01) c.lineTo(X(f), Y(f)); c.lineTo(X(fort), Y(fort)); c.stroke();
      c.setLineDash([3, 15]); c.lineWidth = 5; c.beginPath(); for (let f = fort; f <= 1.27; f += 0.02) c.lineTo(X(f), Y(f)); c.stroke(); c.setLineDash([]);
      // Schiffchen
      const x = X(fort), y = Y(fort); c.save(); c.translate(x, y); c.rotate(roll * 1.5 + Math.sin(zeit * 2) * 0.04); c.fillStyle = T.petrol; c.beginPath(); c.moveTo(-34, -4); c.lineTo(38, -4); c.lineTo(26, 16); c.lineTo(-28, 16); c.fill(); c.fillStyle = T.papier; c.strokeStyle = T.petrol; c.lineWidth = 4; c.fillRect(-24, -20, 38, 16); c.strokeRect(-24, -20, 38, 16); c.fillStyle = T.rot; c.fillRect(-10, -36, 11, 16); c.restore();
      c.fillStyle = T.petrol; c.fillRect(0, h - 62, b, 62); schrift(c, rest, b / 2, h - 29, 58, T.papier, `600 58px ${JOST}`);
    });
  }
}
