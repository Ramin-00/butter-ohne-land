import { DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector2, type Texture } from 'three';
import { Feder } from '../../kern/bewegung';
import { tinte } from '../../kern/farben';
import { tintenMaterial } from '../../kern/material';
import { alsTextur, leinwand, PAPIER, PETROL, ROT, SCHRIFT } from './drucksachen';
import { abzug, Bau, D, W } from './formen';

const B = 0.86, T = 0.56, MX = 0, MZ = 0.165, R = 0.33; // Zettel und Mittelpunkt des Zifferblatts

/**
 * Der Fahrplanzettel mit Schattenzeiger: Ein Bleistiftstummel steht im halben Zifferblatt, sein Schatten wandert mit dem Kurs.
 * Verbrauchte Stunden werden schraffiert, die gestrichelte Hand zeigt, wann man zu Hause wäre.
 */
export class Schattenuhr {
  readonly gruppe = new Group(); readonly schein = new Group(); /** linke Kante, Ziel des Hinweispfeils */ readonly scheinRand = new Group();
  private locken = 0; private mat: ShaderMaterial; private tex: Texture[] = []; private f = new Feder(0, 0, 120, 15); private h = new Feder(0, 0, 90, 14); private schluss: Mesh; private schlussF = new Feder(0, 0, 420, 22); private scheinF = new Feder(0, 0, 130, 15); private wackel = new Feder(0, 0, 300, 9);
  readonly spanne: number;
  constructor(readonly budget: number, abfahrt: number) {
    this.spanne = Math.ceil(budget + 0.6); const m = 1400, g = leinwand(B * m, T * m); g.setTransform(m, 0, 0, m, (B / 2) * m, (T / 2) * m);
    const pt = (std: number, r: number): [number, number] => { const w = Math.PI - (std / this.spanne) * Math.PI; return [MX + Math.cos(w) * r, MZ - Math.sin(w) * r]; };
    const schreib = (t: string, x: number, z: number, gr: number, font: string, farbe = PETROL, wo: CanvasTextAlign = 'center') => { g.save(); g.setTransform(1, 0, 0, 1, (x + B / 2) * m, (z + T / 2) * m); g.font = font.replace('$', `${gr * m}px`); g.fillStyle = farbe; g.textAlign = wo; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
    g.strokeStyle = PETROL; g.lineWidth = 0.003; g.strokeRect(-B / 2 + 0.018, -T / 2 + 0.018, B - 0.036, T - 0.036);
    schreib('Fahrplan', -B / 2 + 0.045, -T / 2 + 0.058, 0.052, `400 $ "${SCHRIFT.titel}"`, PETROL, 'left'); schreib('M.S. Goldbutt', B / 2 - 0.045, -T / 2 + 0.050, 0.024, `400 $ "${SCHRIFT.amt}"`, PETROL, 'right');
    g.lineWidth = 0.0035; g.beginPath(); g.arc(MX, MZ, R, Math.PI, 0); g.moveTo(MX - R - 0.02, MZ); g.lineTo(MX + R + 0.02, MZ); g.stroke(); g.lineWidth = 0.002; g.beginPath(); g.arc(MX, MZ, R - 0.045, Math.PI, 0); g.stroke();
    for (let i = 0; i <= this.spanne * 4; i++) { const s = i / 4, voll = i % 4 === 0, a = pt(s, R), b = pt(s, R - (voll ? 0.045 : i % 2 ? 0.014 : 0.024)); g.lineWidth = voll ? 0.0045 : 0.002; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); if (voll && s !== 0 && s !== this.spanne) { const q = pt(s, R + 0.034); schreib(String((abfahrt + s) % 24 || 24), q[0], q[1], 0.036, `600 $ "${SCHRIFT.text}"`); } }
    schreib(`ab ${abfahrt} Uhr`, MX - R - 0.02, MZ + 0.050, 0.034, `700 $ "${SCHRIFT.amt}"`, PETROL, 'left');
    // Heimkehr: rote Marke
    g.strokeStyle = ROT; g.lineWidth = 0.010; g.beginPath(); g.moveTo(...pt(budget, R + 0.012)); g.lineTo(...pt(budget, R - 0.085)); g.stroke(); const min = Math.round((abfahrt + budget) * 12) * 5; schreib(`fest um ${Math.floor(min / 60) % 24}${min % 60 ? '.' + String(min % 60).padStart(2, '0') : ''} Uhr`, MX + R + 0.02, MZ + 0.050, 0.034, `700 $ "${SCHRIFT.amt}"`, ROT, 'right');
    const t = alsTextur(g); this.tex.push(t);
    this.mat = new ShaderMaterial({ side: DoubleSide, uniforms: { t: { value: t }, uW: { value: 0 }, uH: { value: 0 }, uM: { value: new Vector2(MX, MZ) }, uG: { value: new Vector2(B, T) }, uR: { value: R }, uZeig: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 vU; uniform sampler2D t; uniform float uW,uH,uR,uZeig; uniform vec2 uM,uG;
        void main(){ vec3 c=texture2D(t,vU).rgb; vec2 p=vec2((vU.x-.5)*uG.x-uM.x,(vU.y-.5)*uG.y+uM.y); float r=length(p), a=3.14159265-atan(p.y,p.x);
          if(p.y>0.){ if(a<uW&&r<uR-.002&&r>uR-.043) c.r=max(c.r,step(.5,fract((p.x+p.y)*85.)));
            float d=abs(r*sin(a-uW)), l=r*cos(a-uW); if(l>0.&&l<uR-.052) c.r=max(c.r,step(d,.0135*(1.-.45*l/uR)));
            float e=abs(r*sin(a-uH)), k=r*cos(a-uH); if(uZeig>.5&&k>.03&&k<uR-.052&&uH>uW+.01) c.r=max(c.r,step(e,.0024)*step(.45,fract(k*42.))); }
          gl_FragColor=vec4(c,.15); }` });
    const blatt = new Mesh(new PlaneGeometry(B, T).rotateX(-Math.PI / 2), this.mat); blatt.position.y = 0.0055; this.gruppe.add(new Bau().kasten(B, 0.004, T, 0, 0, 0, W).mesh(0.15), blatt);
    // Bleistiftstummel als Zeiger
    this.gruppe.add(new Bau().rohr(0.013, 0.013, 0.085, MX, 0.004, MZ, D, 6).rohr(0.0128, 0.004, 0.026, MX, 0.089, MZ, W, 6).rohr(0.004, 0.001, 0.009, MX, 0.115, MZ, D, 6).rohr(0.024, 0.021, 0.010, MX, 0.004, MZ, W, 16).mesh(0.8));
    const s = leinwand(700, 200); s.strokeStyle = s.fillStyle = ROT; s.lineWidth = 12; s.strokeRect(12, 12, 676, 176); s.font = `700 78px "${SCHRIFT.amt}"`; s.textAlign = 'center'; s.textBaseline = 'middle'; s.fillText('Der Tag ist um', 350, 106); const st = alsTextur(s); this.tex.push(st); this.schluss = abzug(st, 0.46, 0.131, 0.15); this.schluss.position.set(0.02, 0.009, 0.04); this.schluss.rotation.y = 0.14; this.gruppe.add(this.schluss);
    // Fahrschein zum Ablegen, schiebt sich unter dem Zettel hervor
    const f = leinwand(720, 240, PAPIER); f.fillStyle = PETROL; for (let i = 0; i < 12; i++) for (const x of [0, 720]) { f.beginPath(); f.arc(x, 10 + i * 20, 6, 0, 7); f.fill(); } f.strokeStyle = PETROL; f.lineWidth = 6; f.strokeRect(26, 18, 668, 204); f.font = `400 104px "${SCHRIFT.titel}"`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('Ablegen', 360, 122); const ft = alsTextur(f); this.tex.push(ft);
    this.schein.add(new Mesh(new PlaneGeometry(0.44, 0.147).rotateX(-Math.PI / 2), tintenMaterial({ karte: ft, linie: 0.6, leuchtet: true, farbe: tinte(1, 1, 1) }))); this.gruppe.add(this.schein); this.scheinRand.position.set(-0.235, 0, 0); this.schein.add(this.scheinRand);
    this.tick(0);
  }
  /** Stunden seit Abfahrt, geschätzte Heimkehr, Zeit verbraucht?, bereit zum Ablegen? */
  setze(zeit: number, heim: number, leer: boolean, bereit: boolean) { const k = Math.PI / this.spanne; this.f.ziel = Math.min(zeit, this.spanne) * k; this.h.ziel = Math.min(heim, this.spanne) * k; this.mat.uniforms.uZeig.value = bereit ? 0 : 1; if (leer && this.schlussF.ziel === 0) this.wackel.stoss(1.2); this.schlussF.ziel = leer ? 1 : 0; this.scheinF.ziel = bereit ? 1 : 0; }
  get scheinDa() { return this.scheinF.ziel > 0.5; }
  tick(dt: number) { this.mat.uniforms.uW.value = this.f.tick(dt); this.mat.uniforms.uH.value = this.h.tick(dt); const s = this.schlussF.tick(dt); this.schluss.visible = s > 0.35; this.schluss.scale.setScalar(1 + (1 - Math.min(1, s)) * 0.8); this.gruppe.rotation.y = -0.035 + this.wackel.tick(dt) * 0.05; const v = this.scheinF.tick(dt); this.schein.visible = v > 0.02; this.schein.position.set(0.12, 0.002, T / 2 - 0.085 + v * 0.155); this.schein.rotation.y = 0.03 * v;
    // Liegt der Schein eine Weile unbeachtet, ruckt er kurz
    this.locken = this.scheinDa ? this.locken + dt : 0; if (this.locken > 2.6) { this.locken = 0; this.scheinF.stoss(2.4); } }
  entsorgen() { this.tex.forEach((t) => t.dispose()); this.mat.dispose(); }
}
