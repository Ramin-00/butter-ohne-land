import {
  Camera, Color, DepthTexture, HalfFloatType, Mesh, NearestFilter, OrthographicCamera, PCFShadowMap,
  PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { PALETTEN, type Palette, type PalettenName } from './farben';

/**
 * DRUCKWERK. Rendert die Szene als drei Druckplatten und druckt sie mit Raster, Passerversatz,
 * Korn und Überdruck auf Papier.
 */
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tPlatten, tTiefe;
uniform vec2 uGroesse; uniform float uZeit, uNah, uFern, uPunkt, uOrtho, uVersatz, uPlatteY, uSchleier, uRiss, uLinienkraft;
uniform vec3 uPapier, uP, uY, uR;
varying vec2 vUv;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float tiefe(vec2 uv){ float z=texture2D(tTiefe,uv).x;
  float persp=(uNah*uFern)/(uFern-z*(uFern-uNah)); float ort=uNah+z*(uFern-uNah); return mix(persp,ort,uOrtho); }
float raster(vec2 px, float w, float c){
  float s=sin(w), k=cos(w); vec2 q=mat2(k,-s,s,k)*px/uPunkt;
  vec2 g=fract(q)-.5; float d=length(g);
  float r=sqrt(clamp(c,0.,1.))*.735; // Punkt wächst bis zur Volltonfläche
  float weich=.75/uPunkt*1.6;
  return smoothstep(r+weich,r-weich,d);
}
void main(){
  vec2 px=vUv*uGroesse;
  vec2 e=1./uGroesse;
  // Handzittern der Linie, an Papier gebunden, wechselt wie Trickfilm auf "2er"
  float takt=floor(uZeit*6.);
  vec2 zit=(vec2(vn(px*.035+takt*7.1),vn(px*.035+31.+takt*3.7))-.5)*1.6;
  vec2 vR=vec2(1.7,-1.1)*uVersatz, vY=vec2(-1.5,1.9)*uVersatz;
  // Plattenschub bei Szenenwechsel
  vec2 schub=vec2(uRiss*.12,0.);
  vec4 sP=texture2D(tPlatten,vUv+schub*.3);
  float cP=sP.r;
  float cY=texture2D(tPlatten,vUv+vY*e-schub).g*uPlatteY;
  float cR=texture2D(tPlatten,vUv+vR*e+schub*1.4).b;
  // Farbauftrag: Korn und Fehlstellen
  float korn=vn(px*.9)*.6+vn(px*.31+9.)*.4;
  float loch=smoothstep(.80,.97,vn(px*.42+50.))*.55;
  cP=clamp(cP+(korn-.5)*.10*step(.02,cP),0.,1.); cR=clamp(cR+(korn-.5)*.12*step(.02,cR),0.,1.); cY=clamp(cY+(korn-.5)*.08*step(.02,cY),0.,1.);
  float dP=raster(px,.26,cP), dY=raster(px,1.31,cY), dR=raster(px,.785,cR);
  // Volltonflächen bleiben satt
  dP=mix(dP,cP,smoothstep(.86,.97,cP)); dP*=step(.015,cP);
  dY=mix(dY,1.,smoothstep(.75,.95,cY)); dY*=step(.03,cY);
  dR=mix(dR,1.,smoothstep(.80,.95,cR)); dR*=step(.03,cR);
  // Konturen: Tiefe und Linien-ID
  vec2 uvL=vUv+zit*e; float w=max(1.,uGroesse.y/1000.);
  float z=tiefe(uvL);
  float a=tiefe(uvL+vec2(w,0.)*e), b=tiefe(uvL-vec2(w,0.)*e), c=tiefe(uvL+vec2(0.,w)*e), d=tiefe(uvL-vec2(0.,w)*e);
  float lap=abs(a+b-2.*z)+abs(c+d-2.*z);
  float kante=smoothstep(.006,.022,lap/z);
  float i0=texture2D(tPlatten,uvL).a;
  float idk=max(abs(texture2D(tPlatten,uvL+vec2(w,0.)*e).a-i0),abs(texture2D(tPlatten,uvL+vec2(0.,w)*e).a-i0));
  kante=max(kante,smoothstep(.01,.03,idk)*.85);
  kante*=uLinienkraft*(.72+.5*vn(px*.05+3.));
  dP=max(dP*(1.-loch*.5),clamp(kante,0.,1.));
  dR*=1.-loch; dY*=1.-loch*.6;
  // Papier
  float faser=vn(px*vec2(.07,.6))*.5+vn(px*vec2(.8,.09)+7.)*.5;
  vec3 col=uPapier*(1.-.045*(faser-.3)-.03*h21(floor(px)));
  col*=mix(vec3(1.),uY,clamp(dY,0.,1.)*.98);
  col*=mix(vec3(1.),uR,clamp(dR,0.,1.)*.95);
  col*=mix(vec3(1.),uP,clamp(dP,0.,1.)*.96);
  // Schleier: Blende auf Papier, in Rasterpunkten
  float sch=raster(px*.35,.4,clamp(uSchleier*1.25,0.,1.)); if(uSchleier>.78) sch=max(sch,smoothstep(.78,.98,uSchleier));
  col=mix(col,uPapier,sch*step(.001,uSchleier));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`;

const lin = (hex: string) => new Color(hex); // Color wandelt sRGB -> linear

export class Druckwerk {
  readonly renderer: WebGLRenderer;
  private ziel: WebGLRenderTarget;
  private quad: Mesh<PlaneGeometry, ShaderMaterial>;
  private quadSzene = new Scene();
  private quadKamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private von: Palette = PALETTEN[1976];
  private nach: Palette = PALETTEN[1976];
  private mischung = 1;
  /** Renderauflösung relativ zu CSS-Pixeln; wird bei niedriger Bildrate automatisch gesenkt (kern/guete.ts) */
  guete = 1;
  private faktor = 1;
  breite = 1; hoehe = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setClearColor(new Color(0, 0, 0), 0);
    this.ziel = new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples: 4 });
    this.ziel.depthTexture = new DepthTexture(2, 2, UnsignedIntType);
    this.ziel.depthTexture.minFilter = this.ziel.depthTexture.magFilter = NearestFilter;
    const p = PALETTEN[1976];
    this.quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tPlatten: { value: this.ziel.texture }, tTiefe: { value: this.ziel.depthTexture },
        uGroesse: { value: new Vector2(1, 1) }, uZeit: { value: 0 }, uNah: { value: 0.1 }, uFern: { value: 100 },
        uPunkt: { value: 5 }, uOrtho: { value: 0 }, uVersatz: { value: 1 }, uPlatteY: { value: 1 },
        uSchleier: { value: 0 }, uRiss: { value: 0 }, uLinienkraft: { value: 1 },
        uPapier: { value: lin(p.papier) }, uP: { value: lin(p.p) }, uY: { value: lin(p.y) }, uR: { value: lin(p.r) },
      },
    }));
    this.quad.frustumCulled = false;
    this.quadSzene.add(this.quad);
    this.groesse();
    addEventListener('resize', () => this.groesse());
  }
  get u() { return this.quad.material.uniforms; }

  groesse() {
    const b = innerWidth, h = innerHeight;
    this.breite = b; this.hoehe = h; if (!b || !h) return;
    // Höchstens 6 Millionen Bildpunkte: Auf 4K- und 5K-Schirmen reicht das für Druckraster und spart über 1 GB Grafikspeicher
    this.guete = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6e6 / (b * h))) * this.faktor;
    this.renderer.setPixelRatio(this.guete);
    this.renderer.setSize(b, h, false);
    const B = Math.floor(b * this.guete), H = Math.floor(h * this.guete);
    this.ziel.setSize(B, H);
    this.u.uGroesse.value.set(B, H);
    this.u.uPunkt.value = Math.max(3.2, (H / 1080) * 4.6);
    this.u.uVersatz.value = H / 1080;
  }
  /** Auflösung (Anteil der vollen) und Kantenglättung setzen */
  stufe(faktor: number, glaettung: number) {
    this.faktor = faktor;
    if (this.ziel.samples !== glaettung) { this.ziel.dispose(); this.ziel.samples = glaettung; }
    this.groesse();
  }
  /** Farbdosen wechseln; dauer in Sekunden */
  palette(name: PalettenName, sofort = false) {
    if (this.nach === PALETTEN[name]) return;
    this.von = this.nach; this.nach = PALETTEN[name]; this.mischung = sofort ? 1 : 0;
    this.farbenSetzen();
  }
  get paletteJetzt(): Palette { return this.nach; }
  private farbenSetzen() {
    const t = this.mischung;
    for (const [k, un] of [['papier', 'uPapier'], ['p', 'uP'], ['y', 'uY'], ['r', 'uR']] as const)
      (this.u[un].value as Color).copy(lin(this.von[k])).lerp(lin(this.nach[k]), t);
    const s = document.documentElement.style;
    for (const [k, v] of [['papier', 'uPapier'], ['petrol', 'uP'], ['butter', 'uY'], ['rot', 'uR']] as const)
      s.setProperty('--' + k, '#' + (this.u[v].value as Color).getHexString());
  }
  zeichne(szene: Scene, kamera: Camera & { near: number; far: number }, zeit: number, dt: number) {
    if (this.mischung < 1) { this.mischung = Math.min(1, this.mischung + dt / 1.5); this.farbenSetzen(); }
    this.u.uZeit.value = zeit;
    this.u.uNah.value = kamera.near; this.u.uFern.value = kamera.far;
    this.u.uOrtho.value = (kamera as unknown as OrthographicCamera).isOrthographicCamera ? 1 : 0;
    this.renderer.setRenderTarget(this.ziel);
    this.renderer.clear();
    this.renderer.render(szene, kamera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadSzene, this.quadKamera);
  }
  /** Leeres Papier, solange keine Szene steht (sonst bliebe die Fläche schwarz) */
  leer() { const u = this.u, s = u.uSchleier.value; u.uSchleier.value = 1; this.renderer.setRenderTarget(null); this.renderer.render(this.quadSzene, this.quadKamera); u.uSchleier.value = s; }
  start() { this.farbenSetzen(); }
}
