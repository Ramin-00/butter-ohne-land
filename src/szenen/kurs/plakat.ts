import { BackSide, Group, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';
import type { Karte } from './karte';

/** Himmel wie ein Linolschnitt: Schnittlinien, die nach oben dichter drucken, davor ausgesparte Haufenwolken. Nur auf Wellenhöhe zu sehen. */
const HIMMEL = /* glsl */ `
precision highp float; varying vec3 vR; uniform float uZeit,uWetter;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
/* Abstand zu einer Reihe Wolken: Kuppeln auf flachem Boden. y = Bodenhöhe, w = Zellbreite */
float wolken(vec2 p,float y,float w,float saat){ float c=floor(p.x/w), d=9.;
  for(int k=-1;k<=1;k++){ float z=c+float(k), r=h11(z*7.3+saat); if(r>.62+.3*uWetter) continue; vec2 m=vec2((z+.5+(r-.4)*.5)*w,y+(h11(z*3.1+saat)-.5)*w*.12); float g=w*(.30+.22*r);
    for(int i=0;i<6;i++){ float f=float(i)/5., a=h11(z*13.+float(i)*5.7+saat); vec2 q=m+vec2((f-.5)*g*2.,g*.06); d=min(d,length((p-q)*vec2(1.,1.12))-g*(.17+.30*a)*(.55+.9*sin(f*3.14))); }
    d=max(d,min(9.,m.y-p.y-.0)*1.); }
  return d; }
void main(){ vec3 r=normalize(vR); float e=asin(r.y); if(e<.0){ gl_FragColor=vec4(1.,0.,0.,.5); return; }
  vec2 p=vec2(atan(r.z,r.x)+uZeit*.0016,e); float px=length(vec2(dFdx(e),dFdy(e)));
  // Himmelslinien: unten Haarlinien, oben kräftige Schnitte
  float t=.0068, y=e+.0011*sin(p.x*31.)+.0008*sin(p.x*83.+e*60.), n=floor(y/t), f=abs(fract(y/t)-.5);
  float dicke=clamp(.05+(e-.02)*(1.5+uWetter*1.6),.0,.36)*(.72+.56*vn(vec2(p.x*24.+h11(n)*50.,n)));
  float P=smoothstep(px/t,-px/t,f-dicke)*step(.13,vn(vec2(p.x*9.+h11(n+3.)*90.,n*1.7)));
  if(e<.012) P=0.;
  float a=wolken(p,.030,.17,11.), b=wolken(p+vec2(uZeit*.0008,0.),.088,.31,29.), ran=(vn(p*220.)-.5)*.0016; float id=.02;
  for(int i=0;i<2;i++){ float d=(i==0?b:a)+ran, k=i==0?1.:.6; if(d<.0){ P=0.;
      // Schattenschraffur am Bauch: kurze Bogenschnitte
      float boden=i==0?.088:.030, u=(p.y-boden)/(.055*k); float s=abs(fract(p.y/(.0052*k)+.35*sin(p.x*40.))-.5); if(u<.55) P=step(s,.20*(1.-u/.55))*step(.38,vn(vec2(p.x*38.,floor(p.y/(.0052*k)))));
      if(d>-.0021*k) P=1.; id=i==0?.04:.06; }
    else if(d<.0030*k) P=0.; }
  gl_FragColor=vec4(P,0.,0.,id); }`;

export class Plakat {
  readonly gruppe = new Group(); private himmel: Mesh<SphereGeometry, ShaderMaterial>; private voegel: { gr: Group; fl: Mesh[]; ort: Vector3; phase: number }[] = [];
  constructor(karte: Karte, seegang: number, zahl: number) {
    this.himmel = new Mesh(new SphereGeometry(9, 32, 16), new ShaderMaterial({ side: BackSide, uniforms: { uZeit: { value: 0 }, uWetter: { value: Math.min(1, seegang * 1.6) } }, vertexShader: 'varying vec3 vR; void main(){ vR=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: HIMMEL }));
    this.himmel.frustumCulled = false; this.gruppe.add(this.himmel); const v = karte.moewen[0].gr;
    // Orte relativ zum Schiff: voraus, hoch, zur Kamera
    for (const [i, ort] of [[0.17, 0.082, 0.03], [0.25, 0.060, -0.05], [-0.10, 0.088, 0.055], [0.05, 0.105, -0.06]].slice(0, zahl).entries()) { const gr = v.clone(true); gr.scale.setScalar([0.24, 0.17, 0.27, 0.15][i]); this.gruppe.add(gr); this.voegel.push({ gr, fl: [gr.children[0], gr.children[1]] as Mesh[], ort: new Vector3(...ort), phase: i * 1.9 }); }
    this.gruppe.visible = false;
  }
  tick(zeit: number, auge: Vector3, schiff: Vector3, hin: Vector3, quer: Vector3) {
    this.himmel.material.uniforms.uZeit.value = zeit; this.himmel.position.copy(auge);
    for (const v of this.voegel) { const t = zeit * 0.7 + v.phase, p = v.gr.position; p.copy(schiff).addScaledVector(hin, v.ort.x + Math.sin(t * 0.6) * 0.016).addScaledVector(quer, v.ort.z + Math.sin(t * 0.43) * 0.012); p.y = v.ort.y + Math.sin(t) * 0.004; v.gr.rotation.set(Math.sin(t * 0.8) * 0.22, Math.atan2(-hin.z, hin.x) + Math.sin(t * 0.43) * 0.3, 0.06);
      const f = 0.12 + Math.sin(zeit * 9 + v.phase * 3) * 0.55 * Math.max(0, Math.sin(t * 0.9)); v.fl[0].rotation.x = -f; v.fl[1].rotation.x = f; }
  }
  entsorgen() { this.himmel.geometry.dispose(); this.himmel.material.dispose(); }
}
