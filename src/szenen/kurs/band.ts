import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial, type IUniform } from 'three';
import type { P } from './feld';

/** Ein auf die Karte gedrucktes Band entlang einer Linie. `farbe` ist GLSL und setzt vec3 c (Plattendeckung) oder verwirft das Fragment. */
export class Band {
  readonly objekt: Mesh<BufferGeometry, ShaderMaterial>;
  laenge = 0;
  private pos: Float32Array; private art: Float32Array;
  constructor(private max: number, public breite: number, private y: number, farbe: string, uniforms: Record<string, IUniform> = {}, linie = 0.5) {
    const g = new BufferGeometry(); this.pos = new Float32Array(max * 6); this.art = new Float32Array(max * 4);
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('art', new BufferAttribute(this.art, 2).setUsage(DynamicDrawUsage));
    const idx: number[] = []; for (let i = 0; i < max - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx); g.setDrawRange(0, 0);
    this.objekt = new Mesh(g, new ShaderMaterial({
      side: DoubleSide, uniforms: { uLaenge: { value: 0 }, uZeit: { value: 0 }, uLinie: { value: linie }, uBreite: { value: breite }, ...uniforms },
      vertexShader: 'attribute vec2 art; varying vec2 vA; varying vec2 vO; void main(){ vA=art; vO=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `precision highp float; varying vec2 vA,vO; uniform float uLaenge,uZeit,uLinie,uBreite;
        float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
        ${farbe}
        void main(){ vec3 c=vec3(0.); float q=vA.x*uBreite*.5, s=vA.y; if(!druck(q,s,c)) discard; gl_FragColor=vec4(c,uLinie); }`,
    }));
    this.objekt.frustumCulled = false;
  }
  get u() { return this.objekt.material.uniforms; }
  setze(l: P[], hoehe?: (i: number, t: number) => number) {
    const n = Math.min(l.length, this.max); let s = 0;
    for (let i = 0; i < n; i++) {
      const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const m = Math.hypot(tx, tz) || 1; tx /= m; tz /= m;
      if (i) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]);
      const y = this.y + (hoehe?.(i, i / (n - 1)) ?? 0), w = this.breite / 2;
      this.pos.set([l[i][0] - tz * -w, y, l[i][1] + tx * -w, l[i][0] - tz * w, y, l[i][1] + tx * w], i * 6); this.art.set([-1, s, 1, s], i * 4);
    }
    this.laenge = s; this.u.uLaenge.value = s; const g = this.objekt.geometry; g.attributes.position.needsUpdate = g.attributes.art.needsUpdate = true; g.setDrawRange(0, Math.max(0, n - 1) * 6);
  }
}
