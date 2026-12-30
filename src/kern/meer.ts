import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4, type Texture } from 'three';

/**
 * DAS MEER als Linolschnitt: eine satte Petrolfläche, in die wandernde weiße Wellenstriche geschnitten sind.
 * Jenseits der Linie wird die Platte umgekehrt gedruckt: Butter, mit Petrolstrichen.
 * Fragment-Ausgabe = (P, Y, R, LinienID) für die Druck-Pipeline.
 */
export interface MeerKarte {
  /** r = Abstand zum nächsten Ufer (Land negativ), g = Abstand zum Ufer der Bundesrepublik, b = Abstand zum DDR-Ufer */
  feld: Texture;
  /** r = Schrift: im Wasser ausgespart, auf Papier gedruckt; g = Hof, in dem keine Wellen geschnitten sind */
  schrift: Texture;
  /** x0, z0, breite, tiefe */
  rahmen: [number, number, number, number];
  /** Papierriss zwischen z = a (Süd) und z = b (Nord) */
  riss: [number, number];
}
export interface MeerOptionen {
  groesse: number | [number, number];
  /** 0 = spiegelglatt, 1 = Sturm */
  seegang?: number;
  segmente?: number;
  /** Größe einer Welle in Welteinheiten je Meter. 1 = Natur, Karte ca. 0.02 */
  massstab?: number;
  /** Abstand der Schnittreihen in Welteinheiten */
  reihe?: number;
  linie?: number;
  karte?: MeerKarte;
}

const WELLE = /* glsl */ `
float welle(vec2 p,float t,float s,float m){ p/=m; float a=(.05+1.15*s*s+.25*s)*m;
  return a*(.5*sin(p.x*.35+p.y*.12+t*1.1)+.3*sin(-p.x*.2+p.y*.5+t*1.45+1.3)+.2*sin(p.x*.9+p.y*.8+t*2.1)); }`;

/** gezackter Papierriss; dieselbe Formel in GLSL (unten) */
export const rissZacke = (x: number) => 0.011 * Math.sin(x * 23) + 0.008 * Math.sin(x * 61 + 1) + 0.005 * Math.sin(x * 137);

const VERT = /* glsl */ `
uniform float uZeit,uSeegang,uMass; varying vec2 vO; varying float vH; ${WELLE}
void main(){ vec4 w=modelMatrix*vec4(position,1.); vO=w.xz; float h=welle(w.xz,uZeit,uSeegang,uMass);
  vH=h/((.05+1.15*uSeegang*uSeegang+.25*uSeegang)*uMass); w.y+=h; gl_Position=projectionMatrix*viewMatrix*w; }`;

const FRAG = /* glsl */ `
precision highp float;
uniform float uZeit,uSeegang,uReihe,uLinie,uGelb,uGrenze,uFlutR,uFade; uniform vec2 uFlutOrt; uniform vec4 uKoerper; uniform vec2 uKoerperD;
varying vec2 vO; varying float vH;
#ifdef KARTE
uniform sampler2D tFeld,tSchrift; uniform vec4 uRahmen; uniform vec2 uRiss;
#endif
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
/* Ein Schnitt mit dem Geißfuß: linsenförmig, leicht gebogen, lebt und vergeht */
float schnitt(vec2 p,float t,float fuelle,float w){
  p.y+=.45*sin(p.x*.23+t*.22)+.25*sin(p.x*.61-t*.3+p.y*.4);
  float n=vn(p*vec2(.09,.22)+vec2(t*.05,0.));
  float r=floor(p.y), f=fract(p.y)-.5, hr=h11(r+17.);
  float x=p.x/3.4+hr*9.+t*(.05+.07*hr); float c=floor(x), u=fract(x)*2.-1., z=h21(vec2(c,r));
  float an=smoothstep(1.02-fuelle,1.32-fuelle,z*.55+n*.75);
  float leben=.62+.38*sin(t*(.6+z)+z*40.);
  float b=.20*(cos(u*2.6)-.55)*(z>.5?1.:.6);
  float d=(1.-u*u)*(1.-.35*u)*.25*an*leben-.012;
  return smoothstep(w,-w,abs(f-b)-d);
}
float striche(vec2 p,float t,float fuelle){
  vec2 q=p/uReihe; float px=max(length(dFdx(q)),length(dFdy(q)));
  float l=max(0.,log2(px*8.)), l0=floor(l), m=smoothstep(.35,.65,l-l0);
  float s0=exp2(l0), s1=s0*2.;
  return mix(schnitt(q/s0,t,fuelle,px/s0*.7),schnitt(q/s1+l0*3.1,t,fuelle,px/s1*.7),m);
}
void main(){
  vec2 p=vO; float t=uZeit;
  float fuelle=.42+.30*uSeegang+vH*(.10+.22*uSeegang);
  float weiss=striche(p,t,fuelle);
  float gelb=uGelb, linie=uLinie;
  // Gischt um einen Körper (Kaikante, Schiffsrumpf)
  if(uKoerper.z>0.){ vec2 q=p-uKoerper.xy; q=vec2(q.x*uKoerperD.x+q.y*uKoerperD.y,-q.x*uKoerperD.y+q.y*uKoerperD.x);
    vec2 a=abs(q)-uKoerper.zw; float d=length(max(a,0.)); float g=vn(p/uReihe*.55+t*.4)*uReihe*3.;
    weiss=max(weiss,1.-smoothstep(.0,.15*uReihe,d-g*(.35+uSeegang))); weiss=max(weiss,(1.-smoothstep(.10,.2,abs(d/uReihe-2.6-sin(t*.9)*.4-g/uReihe*.4)))*step(.4,vn(p/uReihe*.3))); }
#ifdef KARTE
  vec2 uv=(p-uRahmen.xy)/uRahmen.zw; vec4 fe=texture2D(tFeld,uv); vec2 sg=texture2D(tSchrift,vec2(uv.x,1.-uv.y)).rg; float sch=sg.r;
  float za=.011*sin(p.x*23.)+.008*sin(p.x*61.+1.)+.005*sin(p.x*137.), zb=.010*sin(p.x*19.+2.)+.008*sin(p.x*53.)+.005*sin(p.x*149.);
  float s1=p.y-(uRiss.x+za), s2=(uRiss.y+zb)-p.y; float imWasser=max(s1,s2);
  // Wasserlinien des Kupferstechers: laufen parallel zum Ufer und werden seewärts dünner
  float d=fe.r+ (vn(p*26.)-.5)*.010; float atem=.004*sin(t*.8+p.x*5.);
  float px=fwidth(p.x)+fwidth(p.y);
  float ufer=0.; for(int i=0;i<4;i++){ float fi=float(i); float r=.013+fi*.0165+fi*fi*.0022+atem*(1.+fi*.4); float br=.0052-fi*.0011; float luecke=step(.10+fi*.13,vn(p*vec2(17.,17.)+fi*9.+t*.12)); ufer=max(ufer,smoothstep(px*.6,-px*.6,abs(d-r)-br*.5)*luecke); }
  weiss*=smoothstep(.06,.10,fe.r)*(1.-step(.3,sg.g)); weiss=max(weiss,ufer);
  // Butterplatte: läuft vom Übertritt aus ins Papier
  float rand=(vn(p*7.)-.5)*.20+(vn(p*23.)-.5)*.08+(vn(p*70.)-.5)*.025;
  float jens=step(uGrenze,fe.g); if(s1<0.) jens=1.;
  float flut=step(length(p-uFlutOrt)+rand,uFlutR);
  gelb=max(gelb,jens*flut);
  float saum=jens*flut*step(uFlutR,length(p-uFlutOrt)+rand+.012);   // feuchter Farbrand
  // Hoheitsgebiet der DDR: Schraffur
  // Falz: abgeriebene Farbe
  float fz=min(min(abs(p.x+.46),abs(p.x-.46)),min(abs(p.y-.42),abs(p.y+.20))); float falz=step(fz,.0012+.0030*vn(p*31.))*step(.62,vn(p*vec2(47.,43.)));
  weiss=max(weiss*(1.-sch),max(sch,falz));
#endif
  float P=mix(1.-weiss,weiss,gelb); float Y=gelb;
#ifdef KARTE
  P=max(P,saum);
  if(imWasser<0.){ // Papierriss: blankes Papier, faserige Kante
    float k=min(-s1,-s2); float faser=step(k,.007+.006*vn(p*vec2(90.,40.)));
    P=sch*.95; Y=0.; P=max(P,(1.-faser)*step(vn(p*vec2(160.,60.)),.16)*.35); P=max(P,step(k,.0022)); 
    P=max(P,(1.-smoothstep(.0,.03,-s2))*.45*(1.-faser)); linie=uLinie+.2; }
#endif
  gl_FragColor=vec4(P*uFade,Y,0.,linie);
}`;

export class Meer {
  readonly objekt: Mesh<PlaneGeometry, ShaderMaterial>;
  private zeit = 0;
  private mass: number;
  constructor(o: MeerOptionen) {
    const [b, t] = typeof o.groesse === 'number' ? [o.groesse, o.groesse] : o.groesse;
    const seg = o.segmente ?? 96;
    const g = new PlaneGeometry(b, t, seg, Math.max(2, Math.round((seg * t) / b))); g.rotateX(-Math.PI / 2);
    this.mass = o.massstab ?? 1;
    this.objekt = new Mesh(g, new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, defines: o.karte ? { KARTE: 1 } : {},
      uniforms: {
        uZeit: { value: 0 }, uSeegang: { value: o.seegang ?? 0.2 }, uMass: { value: this.mass }, uReihe: { value: o.reihe ?? 0.55 * this.mass }, uLinie: { value: o.linie ?? 0.5 },
        /** 1 = ganze Fläche mit Butter gedruckt */ uGelb: { value: 0 }, uFade: { value: 1 },
        uGrenze: { value: 9 }, uFlutR: { value: 0 }, uFlutOrt: { value: new Vector2() },
        uKoerper: { value: new Vector4() }, uKoerperD: { value: new Vector2(1, 0) },
        tFeld: { value: o.karte?.feld ?? null }, tSchrift: { value: o.karte?.schrift ?? null }, uRahmen: { value: new Vector4(...(o.karte?.rahmen ?? [0, 0, 1, 1])) }, uRiss: { value: new Vector2(...(o.karte?.riss ?? [0, 0])) },
      },
    }));
    this.objekt.frustumCulled = false; this.objekt.name = 'meer';
  }
  get u() { return this.objekt.material.uniforms; }
  get seegang(): number { return this.u.uSeegang.value; }
  set seegang(v: number) { this.u.uSeegang.value = v; }
  tick(zeit: number) { this.zeit = zeit; this.u.uZeit.value = zeit; }
  /** Wellenhöhe an der Stelle (x,z), relativ zur Meeresebene */
  hoehe(x: number, z: number, zeit = this.zeit) {
    const s = this.seegang, m = this.mass, a = (0.05 + 1.15 * s * s + 0.25 * s) * m; x /= m; z /= m;
    return a * (0.5 * Math.sin(x * 0.35 + z * 0.12 + zeit * 1.1) + 0.3 * Math.sin(-x * 0.2 + z * 0.5 + zeit * 1.45 + 1.3) + 0.2 * Math.sin(x * 0.9 + z * 0.8 + zeit * 2.1));
  }
  /** Gischtsaum um einen Rumpf oder eine Kaimauer (halbe Maße, Drehung um Y). Ohne Argumente: aus. */
  koerper(x = 0, z = 0, halbeLaenge = 0, halbeBreite = 0, drehung = 0) { this.u.uKoerper.value.set(x, z, halbeLaenge, halbeBreite); this.u.uKoerperD.value.set(Math.cos(drehung), -Math.sin(drehung)); }
  entsorgen() { this.objekt.geometry.dispose(); this.objekt.material.dispose(); }
}

/** Kielwasser: weiße Schnitte, die hinter einem Schiff auseinanderlaufen. Je Bild `spur(x, z)` aufrufen. */
export class Kielwasser {
  readonly objekt: Mesh<BufferGeometry, ShaderMaterial>;
  private pos: Float32Array; private art: Float32Array;
  private punkte: { x: number; z: number; s: number }[] = [];
  private s = 0;
  constructor(readonly laenge: number, readonly breite: number, private y = 0.004, private n = 48) {
    const g = new BufferGeometry(); this.pos = new Float32Array(n * 6); this.art = new Float32Array(n * 6);
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('art', new BufferAttribute(this.art, 3).setUsage(DynamicDrawUsage));
    const idx: number[] = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    this.objekt = new Mesh(g, new ShaderMaterial({
      side: DoubleSide, uniforms: { uGelb: { value: 0 }, uLinie: { value: 0.5 } },
      vertexShader: 'attribute vec3 art; varying vec3 vA; void main(){ vA=art; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vA; uniform float uGelb,uLinie; float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        void main(){ float q=abs(vA.x), l=vA.y; float r=h(vec2(floor(vA.z),floor(vA.x*3.)));
          float arm=step(abs(q-.80),.17*(1.-l)+.02)*step(l,.35+.65*r); float mitte=step(q,.34*(1.-l))*step(.32+l*.6,h(vec2(floor(vA.z*2.3),3.)));
          float quer=step(abs(fract(vA.z*.5+q*.6)-.5),.13*(1.-l))*step(q,.8)*step(l,.8);
          if(max(arm,max(mitte,quer))<.5) discard; gl_FragColor=vec4(uGelb,uGelb,0.,uLinie); }`,
    }));
    this.objekt.frustumCulled = false; g.setDrawRange(0, 0);
  }
  leeren() { this.punkte = []; this.objekt.geometry.setDrawRange(0, 0); }
  spur(x: number, z: number) {
    const v = this.punkte[0]; const d = v ? Math.hypot(x - v.x, z - v.z) : 1;
    if (d > this.laenge / (this.n - 4)) { this.s += v ? d : 0; this.punkte.unshift({ x, z, s: this.s }); if (this.punkte.length > this.n - 1) this.punkte.pop(); }
    const p = this.punkte, L = this.s + (d < 1 ? d : 0); const m = p.length; if (m < 3) { this.objekt.geometry.setDrawRange(0, 0); return; }
    let k = 0;
    const setz = (px: number, pz: number, s: number, i: number) => {
      const a = i === 0 ? { x, z } : p[Math.max(0, i - 2)], b = p[Math.min(m - 1, i)]; let tx = a.x - b.x, tz = a.z - b.z; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
      const alt = Math.min(1, (L - s) / this.laenge), w = this.breite * (0.25 + 0.75 * Math.sqrt(alt)) * 0.5;
      for (const v of [-1, 1]) { this.pos.set([px - tz * w * v, this.y, pz + tx * w * v], k * 3); this.art.set([v, alt, (s / this.breite) * 3], k * 3); k++; }
    };
    setz(x, z, L, 0); for (let i = 0; i < m; i++) setz(p[i].x, p[i].z, p[i].s, i + 1);
    const g = this.objekt.geometry; g.attributes.position.needsUpdate = g.attributes.art.needsUpdate = true; g.setDrawRange(0, (m) * 6);
  }
}
