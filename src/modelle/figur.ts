import { Bone, Box3, BufferAttribute, BufferGeometry, Euler, Group, type Intersection, Matrix4, type Mesh, type MeshLambertMaterial, type Object3D, Quaternion, type Raycaster, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three';
import { Bewegung, Feder, klemm, misch, wuerfel } from '../kern/bewegung';
import { tintenMaterial } from '../kern/material';
import { modell } from './modelle';
import { FIGUREN, type FigurSpec, type Farbwert, type SlotName } from './figurenliste';
export { FIGUREN, type FigurSpec } from './figurenliste';

/**
 * FIGUREN. Gedrechselte Holzmenschen aus dem Baukasten figuren.glb (werkstatt/blender/figuren.py).
 * Alle Teile einer Figur werden zu EINEM SkinnedMesh verschmolzen: ein Zeichenaufruf (plus Schatten) je Figur.
 * Ursprung zwischen den Füßen, Blick nach +Z, etwa 1,7 m hoch. "rechts" ist die rechte Hand der Figur (−X).
 */
const SLOTS: SlotName[] = ['haut', 'nase', 'haar', 'auge', 'braue', 'mantel', 'besatz', 'knopf', 'hemd', 'schlips', 'hose', 'schuh', 'sohle', 'hut', 'band', 'brille', 'tasche', 'tasche2', 'metall', 'aermel', 'tuch', 'strumpf', 'papier', 'dunkel'];
const GRUND: Record<SlotName, Farbwert> = {
  haut: [0, 0, 0.08], nase: [0, 0, 0.42], haar: [0, 0, 0], auge: [1, 0, 0.6], braue: [0, 0, 0], mantel: [1, 0, 0], besatz: [0, 0, 0], knopf: [0, 0, 0], hemd: [0, 0, 0], schlips: [0, 0, 1],
  hose: [0.95, 0, 0], schuh: [1, 0, 0.9], sohle: [0.95, 0, 0], hut: [1, 0, 0], band: [0, 0, 1], brille: [1, 0, 0.5], tasche: [1, 0, 0.9], tasche2: [0, 0, 0], metall: [0, 0, 0], aermel: [1, 0, 0], tuch: [0, 0, 1], strumpf: [0, 0, 0.3], papier: [0, 0, 0], dunkel: [0.95, 0, 0],
};
const MUSTER = { keins: 0, karo: 1, streifen: 2, punkte: 3, blumen: 4, rippe: 5, fischgrat: 6, ringel: 7, norweger: 8, fenster: 9, raute: 10, tweed: 11 } as const;
export type MusterName = keyof typeof MUSTER;

// ───────── Material: Druckplatten + Stoffmuster + Linien-ID je Ecke
let stoff: MeshLambertMaterial | null = null;
function stoffMaterial(): MeshLambertMaterial {
  if (stoff) return stoff;
  const m = tintenMaterial({ vertexfarben: true, doppelt: true }); const vorher = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    vorher.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFarbe2; attribute vec4 aStoff; varying vec4 vFarbe2; varying vec3 vStoff; flat varying float vMuster;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFarbe2=aFarbe2; vStoff=vec3(aStoff.xy,aStoff.w); vMuster=aStoff.z;');
    const ersetze = (a: string, b: string) => { if (!s.fragmentShader.includes(a)) console.warn('figur.ts: Kernmaterial geändert, fehlt:', a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    ersetze('#include <common>', `#include <common>
      varying vec4 vFarbe2; varying vec3 vStoff; flat varying float vMuster;
      float fh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float st(float x,float w){ float a=min(fwidth(x),.5); return 1.-smoothstep(w*.5-a,w*.5+a,abs(fract(x)-.5)); }
      float muster(vec2 q,float m){
        if(m<.5) return 0.;
        if(m<1.5) return (st(q.x/.075,.5)+st(q.y/.075,.5))*.5;
        if(m<2.5) return st(q.x/.05,.36);
        if(m<3.5){ vec2 g=q/.052; g.x+=.5*mod(floor(g.y),2.); float a=length(fwidth(q/.052)); return 1.-smoothstep(.27-a,.27+a,length(fract(g)-.5)); }
        if(m<4.5){ vec2 g=q/.088; g.x+=.5*mod(floor(g.y),2.); vec2 z=floor(g); vec2 f=fract(g)-.5-(vec2(fh(z),fh(z+7.))-.5)*.22; float a=length(fwidth(q/.088)); float w=atan(f.y,f.x)+fh(z+3.)*6.; float l=length(f); float r=.24+.085*cos(5.*w); return (1.-smoothstep(r-a,r+a,l))*smoothstep(.07-a,.07+a,l); }
        if(m<5.5) return st(q.x/.024,.3);
        if(m<6.5) return st(q.y/.036+abs(fract(q.x/.08)-.5)*2.,.42);
        if(m<7.5) return st(q.y/.075,.5);
        if(m<8.5){ float y=(q.y-.93)/.2; if(y<0.||y>1.) return st(q.y/.05,.1)*step(q.y,.9)*0.; float z=abs(fract(q.x/.088)-.5)*2.; float a=.06; return max(max(1.-smoothstep(.1,.1+a,abs(y-.28-z*.2)),1.-smoothstep(.1,.1+a,abs(y-.86+z*.2))),max(1.-smoothstep(.02,.05,abs(y-.05)),1.-smoothstep(.02,.05,abs(y-.96)))); }
        if(m<9.5) return max(st(q.x/.11,.09),st(q.y/.11,.09));
        if(m<10.5){ vec2 g=vec2(q.x/.11+q.y/.17,q.x/.11-q.y/.17); return (st(g.x,.5)+st(g.y,.5))*.5; }
        vec2 z=floor(q/.011); return step(.74,fh(z));
      }`);
    ersetze('vec3 deckung = diffuseColor.rgb;', 'vec3 deckung = mix(diffuseColor.rgb, vFarbe2.rgb, muster(vStoff.xy, vMuster));');
    ersetze('(1.0 - hell) * uSchatten', '(1.0 - hell) * vFarbe2.a');
    ersetze('vec4(druck, uLinie)', 'vec4(druck, vStoff.z)');
  };
  m.customProgramCacheKey = () => 'tinte-figur';
  return (stoff = m);
}

// ───────── Skelett in Ruhelage (Einheitsfigur)
const HALS = 1.235, HUEFTE = 0.52, KNIE = 0.3, SCHULTER_X = 0.215, SCHULTER_Y = 1.125;
const KNOCHEN = ['becken', 'saum', 'brust', 'beule', 'kopf', 'augeL', 'augeR', 'braueL', 'braueR', 'armL', 'unterL', 'handL', 'dingL', 'armR', 'unterR', 'handR', 'dingR', 'beinL', 'schienL', 'fussL', 'beinR', 'schienR', 'fussR'] as const;
type Knochen = (typeof KNOCHEN)[number];
const NR = Object.fromEntries(KNOCHEN.map((k, i) => [k, i])) as Record<Knochen, number>;
type Gewicht = [number, number][];
const stufe = (a: number, b: number, x: number) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Gesichtsfläche wie in figuren.py: z an (x,y) */
function gesichtZ(x: number, y: number) { const c = klemm((y - 0.23) / 0.23, -1, 1); const rx = 0.205 * Math.pow(Math.sqrt(1 - c * c), 0.86); return 0.198 / 0.205 * Math.sqrt(Math.max(0, rx * rx - x * x)); }

interface Guss { pos: number[]; nor: number[]; far: number[]; far2: number[]; sto: number[]; si: number[]; sw: number[]; idx: number[] }
type Warp = (v: Vector3) => void;

function giesse(g: Guss, name: string, spec: FigurSpec, gewicht: (v: Vector3) => Gewicht, warp: Warp, vor: Matrix4 | null = null, farben: Partial<Record<SlotName, Farbwert>> = spec.farben) {
  const o = modell('f_' + name, [0.01, 0.01, 0.01]); o.updateMatrixWorld(true);
  if (o.userData.platzhalter) { console.warn('Figurenteil fehlt:', name); return; }
  const v = new Vector3(), n = new Vector3(), w = new Vector3(), e = 1e-3; const spiegel = vor !== null && vor.determinant() < 0;
  o.traverse((x) => {
    const m = x as Mesh; if (!m.isMesh) return; const G = m.geometry; const P = G.attributes.position, N = G.attributes.normal, C = G.attributes.color, U = G.attributes.uv; const ab = g.pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      const s = klemm(Math.floor(C.getX(i) * 32), 0, 23); const vari = C.getY(i) > 0.5 ? 1 : 0; const ohneMuster = C.getZ(i) > 0.5;
      const slot = SLOTS[s]; const fw = farben[slot] ?? (slot === 'aermel' ? farben.mantel : slot === 'braue' ? farben.haar : undefined) ?? GRUND[slot]; const einfach = Array.isArray(fw); const f = einfach ? fw : fw.f;
      v.fromBufferAttribute(P, i).multiplyScalar(m.scale.x); n.fromBufferAttribute(N, i);
      if (vor) { v.applyMatrix4(vor); n.transformDirection(vor); }
      // Normale durch die Verformung mitnehmen (Tangentenprobe)
      const t1 = new Vector3(Math.abs(n.x) < 0.9 ? 1 : 0, Math.abs(n.x) < 0.9 ? 0 : 1, 0).cross(n).normalize(), t2 = n.clone().cross(t1);
      const a = v.clone().addScaledVector(t1, e), b = v.clone().addScaledVector(t2, e); const roh = v.clone();
      warp(v); warp(a); warp(b); n.crossVectors(a.sub(v), b.sub(v)).normalize();
      let r = f[2];
      if (slot === 'haut' && name === 'kopf') { // Wangenrot, etwas Rot am Kinn
        const d = Math.hypot(Math.abs(roh.x) - 0.118, (roh.y - 0.178) * 1.1); if (roh.z > 0) r += (spec.wangen ?? 0.5) * Math.exp(-Math.pow(d / 0.043, 4));
      }
      g.pos.push(v.x, v.y, v.z); g.nor.push(n.x, n.y, n.z); g.far.push(f[0], f[1], Math.min(1, r));
      const mu = einfach || ohneMuster ? 0 : MUSTER[fw.m]; const f2 = einfach ? f : fw.f2; const gr = einfach ? 1 : fw.g ?? 1;
      g.far2.push(f2[0], f2[1], f2[2], slot === 'haut' || slot === 'nase' ? 0.52 : slot === 'auge' ? 0 : 1);
      g.sto.push(U ? (U.getX(i) * 4) / gr : 0, U ? (1 - U.getY(i) * 4) / gr : 0, mu, 0.02 + ((s * 11 + vari * 23) % 48) * 0.02);
      const gw = gewicht(w.copy(v)).filter((q) => q[1] > 0.001).sort((p, q) => q[1] - p[1]).slice(0, 4); const su = gw.reduce((p, q) => p + q[1], 0);
      for (let k = 0; k < 4; k++) { g.si.push(gw[k]?.[0] ?? 0); g.sw.push(gw[k] ? gw[k][1] / su : 0); }
    }
    const I = G.index; const n3 = I ? I.count : P.count;
    for (let i = 0; i < n3; i += 3) { const q = [0, 1, 2].map((k) => ab + (I ? I.getX(i + k) : i + k)); if (spiegel) q.reverse(); g.idx.push(...q); }
  });
}

export type Geste = 'nicken' | 'schuetteln' | 'reichen' | 'winken' | 'freuen' | 'schultern' | 'seufzen' | 'verstecken';
/** Alle Haltungswerte sind Federn: Gesten setzen nur Ziele, die Trägheit macht den Rest. */
const KANAELE = ['kopfX', 'kopfY', 'kopfZ', 'brustX', 'brustY', 'brustZ', 'hoch', 'armLx', 'armLz', 'ellL', 'armRx', 'armRz', 'ellR', 'schulter', 'braue', 'braueKipp', 'augen'] as const;
type Kanal = (typeof KANAELE)[number];

export class Figur {
  readonly objekt = new Group();
  readonly kopf: Object3D;
  /** Handknochen: Dinge mit `add` anhängen (y zeigt vom Ellbogen weg nach oben) */
  readonly haende: { links: Object3D; rechts: Object3D };
  readonly begleitung: Figur | null = null;
  readonly netz: SkinnedMesh;
  /** Scheitelhöhe samt Hut in Metern, für Sprechstreifen */
  readonly hoehe: number;
  private k = {} as Record<Knochen, Bone>;
  private ruhe = {} as Record<Knochen, Vector3>;
  private f = Object.fromEntries(KANAELE.map((n) => [n, new Feder(0, 0, 95, 13)])) as Record<Kanal, Feder>;
  private bew = new Bewegung();
  private zufall: () => number;
  private phase: number;
  private blinzeln = 1; private blinzelt = 0;
  private ziel: Vector3 | null = null; private augX = new Feder(0, 0, 260, 26);
  private umher = 2; private wander: [number, number] = [0, 0];
  private spricht = false; private sprung = new Feder(0, 0, 420, 20); private sprechTakt = 0;
  private sitz = new Feder(0, 0, 110, 15); private beulenFeder = new Feder(0, 0, 200, 11); private hatBeule = false;
  private saum = new Feder(0, 0, 60, 6); private saumX = new Feder(0, 0, 60, 6); private pendelL = new Feder(0, 0, 45, 4); private pendelR = new Feder(0, 0, 45, 4);
  private weg: { zu: Vector3; tempo: number; fertig: () => void; dreh?: number } | null = null;
  private schritt = 0; private geht = new Feder(0, 0, 90, 16); private altX = new Vector3(); private altDreh = 0; private erst = true;
  private last = new Feder(0, 0, 14, 5); private lastWechsel = 0;
  private gesteNr = 0;

  constructor(readonly spec: FigurSpec) {
    let saat = 7; for (const c of JSON.stringify(spec)) saat = (saat * 31 + c.charCodeAt(0)) | 0;
    this.zufall = wuerfel(saat); this.phase = this.zufall() * 10; this.lastWechsel = this.zufall() * 4;
    const br = spec.breite ?? 1, bauch = spec.bauch ?? 0, kg = spec.kopfgroesse ?? 1, kb = spec.kopfbreite ?? 1, kh = spec.kopfhoehe ?? 1, backen = spec.backen ?? 0, schul = spec.schultern ?? 1;
    // Verformungen
    const rumpf: Warp = (v) => { const s = br * misch(1, schul, stufe(0.8, 1.1, v.y)) * misch(1, 1 / br, stufe(1.17, 1.24, v.y)); v.x *= s; v.z *= s * (v.z > 0 ? 1 + bauch * Math.exp(-Math.pow((v.y - 0.8) / 0.2, 2)) : 1); };
    const schaedel: Warp = (v) => {
      const u = stufe(0.3, 0.06, v.y), o = stufe(0.24, 0.46, v.y); const b = 1 + backen * u * 0.24 - (spec.spitz ?? 0) * o * 0.18;
      v.x *= kb * b; v.z *= (1 + (kb - 1) * 0.5) * (1 + backen * u * 0.1); v.y *= kh; v.multiplyScalar(kg);
    };
    const kopf: Warp = (v) => { schaedel(v); v.y += HALS; };
    const sx = SCHULTER_X * br * schul;
    // Knochen
    const w = (n: Knochen, x: number, y: number, z: number, e?: Knochen) => { const b = (this.k[n] = new Bone()); b.name = n; const p = e ? weltRuhe[e] : new Vector3(); b.position.set(x - p.x, y - p.y, z - p.z); this.ruhe[n] = b.position.clone(); weltRuhe[n] = new Vector3(x, y, z); if (e) this.k[e].add(b); };
    const weltRuhe = {} as Record<Knochen, Vector3>;
    w('becken', 0, 0.62, 0); w('saum', 0, 0.7, 0, 'becken'); w('brust', 0, 0.82, 0, 'becken'); w('beule', -0.1 * br, 0.97, 0.19 * br, 'brust'); w('kopf', 0, HALS, 0, 'brust');
    const auge = new Vector3(spec.augenabstand ?? 0.075, 0.262, 0); auge.z = gesichtZ(auge.x, auge.y) + 0.002;
    const brau = new Vector3(auge.x + 0.004, 0.318, 0); brau.z = gesichtZ(brau.x, brau.y) + 0.004;
    for (const [s, q] of [[1, 'L'], [-1, 'R']] as const) {
      const a = auge.clone(); a.x *= s; kopf(a); w(`auge${q}`, a.x, a.y, a.z, 'kopf'); const b = brau.clone(); b.x *= s; kopf(b); w(`braue${q}`, b.x, b.y, b.z, 'kopf');
      w(`arm${q}`, sx * s, SCHULTER_Y, 0, 'brust'); w(`unter${q}`, sx * s, SCHULTER_Y - 0.19, 0, `arm${q}`); w(`hand${q}`, sx * s, SCHULTER_Y - 0.37, 0, `unter${q}`); w(`ding${q}`, sx * s, SCHULTER_Y - 0.425, 0.01, `hand${q}`);
      w(`bein${q}`, 0.108 * s, HUEFTE, 0, 'becken'); w(`schien${q}`, 0.108 * s, KNIE, 0, `bein${q}`); w(`fuss${q}`, 0.108 * s, 0.09, 0, `schien${q}`);
    }
    // Teile
    const g: Guss = { pos: [], nor: [], far: [], far2: [], sto: [], si: [], sw: [], idx: [] };
    const fest = (b: Knochen) => () => [[NR[b], 1]] as Gewicht;
    const bl = this.ruhe.beule; const bx = bl.x, by = 0.97;
    const koerper = (v: Vector3): Gewicht => {
      const o = stufe(0.66, 0.98, v.y), u = 1 - stufe(0.42, 0.72, v.y);
      const beu = v.z > 0 ? 0.95 * Math.exp(-Math.pow(Math.hypot((v.x - bx) / 0.09, (v.y - by) / 0.075), 6)) : 0;
      return [[NR.brust, o * (1 - beu)], [NR.saum, u * (1 - o)], [NR.becken, (1 - o) * (1 - u) * (1 - beu)], [NR.beule, beu]];
    };
    giesse(g, 'hals', spec, fest('brust'), (v) => { v.y += HALS - 0.01; });
    for (const t of [spec.koerper, ...(spec.ueber ?? [])]) giesse(g, t, spec, koerper, rumpf);
    const hosig = spec.unten !== 'strumpf';
    if (spec.unten === 'rock') giesse(g, 'rock', spec, koerper, rumpf); else if (hosig) giesse(g, 'becken', spec, fest('becken'), rumpf);
    const rein = new Matrix4().makeTranslation(0, 0.212, gesichtZ(0, 0.212)); giesse(g, 'nase_' + spec.nase, spec, fest('kopf'), kopf, rein.scale(new Vector3().setScalar(spec.nasengroesse ?? 1)));
    const tuch = spec.kopfteile.includes('kopftuch');
    const hut = spec.kopfteile.some((t) => /hut|muetze|elbsegler/.test(t));
    // Haar unterm Hut plattdrücken
    const platt: Warp = (v) => { const e = Math.hypot(v.x / 0.205, (v.y - 0.23) / 0.23, v.z / 0.198), u = stufe(0.3, 0.345, v.y); if (e > 1 && u > 0) { const q = misch(1, 1 / e, u); v.x *= q; v.z *= q; v.y = 0.23 + (v.y - 0.23) * q; } kopf(v); };
    const schaedelHut: Warp = (v) => { const u = stufe(0.35, 0.375, v.y); v.x *= 1 - u * 0.1; v.z *= 1 - u * 0.1; v.y -= u * 0.012; kopf(v); };
    // Bügel liegen am Kopf an, unterm Tuch verschwinden sie
    const buegel: Warp = (v) => { const u = stufe(0.13, 0.17, Math.abs(v.x)), e = Math.hypot(v.x / 0.205, (v.y - 0.23) / 0.23, v.z / 0.198); const q = misch(1, (tuch ? 0.94 : 1.055) / e, u); v.x *= q; v.z *= q; kopf(v); };
    giesse(g, 'kopf', spec, fest('kopf'), hut ? schaedelHut : kopf);
    for (const t of spec.kopfteile) giesse(g, t, spec, fest('kopf'), t.startsWith('brille') ? buegel : hut && t.startsWith('haar_') ? platt : kopf);
    const verschoben = (x: number, y: number, z: number): Warp => (v) => { v.x += x; v.y += y; v.z += z; };
    for (const [s, q] of [[1, 'L'], [-1, 'R']] as const) {
      const sp = new Matrix4().makeScale(s, 1, 1); const p = weltRuhe;
      giesse(g, 'auge', spec, fest(`auge${q}`), verschoben(p[`auge${q}`].x, p[`auge${q}`].y, p[`auge${q}`].z), new Matrix4().makeRotationY(s * 0.36).multiply(new Matrix4().makeScale((spec.auge ?? 1) * 0.9, (spec.auge ?? 1) * 0.9, 1)));
      giesse(g, spec.braue ?? 'braue', spec, fest(`braue${q}`), verschoben(p[`braue${q}`].x, p[`braue${q}`].y, p[`braue${q}`].z), new Matrix4().makeRotationY(s * 0.4).multiply(sp));
      if (!spec.ohrenVerdeckt) giesse(g, 'ohr', spec, fest('kopf'), kopf, new Matrix4().makeScale(s, 1, 1).multiply(new Matrix4().makeTranslation(0.207, 0.222, 0)));
      const A = p[`arm${q}`]; const armG = (v: Vector3): Gewicht => { const y = v.y - A.y; const e = 1 - stufe(-0.24, -0.14, y); return [[NR[`arm${q}`], 1 - e], [NR[`unter${q}`], e]]; };
      const dick = spec.armdicke ?? 1; const armW: Warp = (v) => { v.x = v.x * dick + A.x; v.z = v.z * dick + A.z; v.y += A.y; };
      giesse(g, spec.arm ?? 'arm', spec, armG, armW, sp); giesse(g, spec.hand ?? 'hand', spec, fest(`hand${q}`), verschoben(A.x, A.y, A.z), sp);
      const D = p[`ding${q}`]; const d = q === 'L' ? spec.links : spec.rechts; if (d) giesse(g, 'ding_' + d, spec, fest(`ding${q}`), verschoben(D.x, D.y, D.z), sp);
      const bw: Warp = (v) => { v.x += p[`bein${q}`].x; };
      const beinG = (v: Vector3): Gewicht => { const a = 1 - stufe(0.24, 0.36, v.y), c = 1 - stufe(0.08, 0.22, v.y); return [[NR[`bein${q}`], 1 - a], [NR[`schien${q}`], a * (1 - c)], [NR[`fuss${q}`], a * c]]; };
      giesse(g, spec.unten === 'strumpf' || spec.unten === 'rock' ? 'bein_strumpf' : 'bein_' + spec.unten, spec, beinG, bw, sp);
      giesse(g, spec.schuh, spec, (v) => (v.y > 0.16 ? beinG(v) : [[NR[`fuss${q}`], 1]]), bw, new Matrix4().makeRotationY(s * 0.2).multiply(sp));
    }
    const G = new BufferGeometry();
    const setz = (n: string, a: number[], b: number) => G.setAttribute(n, new BufferAttribute(new Float32Array(a), b));
    setz('position', g.pos, 3); setz('normal', g.nor, 3); setz('color', g.far, 3); setz('aFarbe2', g.far2, 4); setz('aStoff', g.sto, 4); setz('skinWeight', g.sw, 4);
    G.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(g.si), 4)); G.setIndex(g.idx);
    G.computeBoundingBox(); const kasten = G.boundingBox!; G.boundingSphere = new Sphere(new Vector3(0, 0.85, 0), 1.5);
    const netz = (this.netz = new SkinnedMesh(G, stoffMaterial())); netz.castShadow = netz.receiveShadow = true; netz.name = 'figur';
    netz.add(this.k.becken); netz.updateMatrixWorld(true); netz.bind(new Skeleton(KNOCHEN.map((n) => this.k[n])), new Matrix4());
    netz.boundingSphere = new Sphere(new Vector3(0, 0.85, 0), 1.5);
    // Billiger Treffertest: Kasten statt Haut
    const kiste = new Box3(new Vector3(-0.36 * br, 0, -0.3), new Vector3(0.36 * br, kasten.max.y, 0.36)); const inv = new Matrix4(), pkt = new Vector3();
    netz.raycast = (r: Raycaster, treffer: Intersection[]) => { const st = r.ray.clone().applyMatrix4(inv.copy(netz.matrixWorld).invert()); if (!st.intersectBox(kiste, pkt)) return; pkt.applyMatrix4(netz.matrixWorld); const distance = r.ray.origin.distanceTo(pkt); if (distance >= r.near && distance <= r.far) treffer.push({ distance, point: pkt.clone(), object: netz }); };
    const gr = spec.groesse ?? 1; netz.scale.setScalar(gr); this.objekt.add(netz); this.hoehe = kasten.max.y * gr;
    this.kopf = this.k.kopf; this.haende = { links: this.k.handL, rechts: this.k.handR };
    this.f.armLz.haerte = this.f.armRz.haerte = 70;
    if (spec.begleitung) { const b = (this.begleitung = new Figur(FIGUREN[spec.begleitung.figur])); b.objekt.position.set(...spec.begleitung.ort); b.objekt.rotation.y = spec.begleitung.dreh ?? 0; this.objekt.add(b.objekt); }
    this.pose(0, 0);
  }

  /** Kopf und Augen folgen dem Weltpunkt; null = in die Gegend schauen */
  blick(ziel: Vector3 | null) { this.ziel = ziel ? ziel.clone() : null; }
  sprich(an: boolean) { this.spricht = an; this.sprechTakt = 0; }
  setz(an: boolean) { this.sitz.ziel = an ? 1 : 0; }
  /** sofort in Position, ohne Übergang (Szenenaufbau) */
  sofort() { for (const f of [...Object.values(this.f), this.sitz, this.beulenFeder]) { f.wert = f.ziel; f.tempo = 0; } this.begleitung?.sofort(); }
  /** Etwas unterm Mantel: Beule, und ein Arm hält es fest */
  beule(an: boolean) { this.hatBeule = an; this.beulenFeder.ziel = an ? 1 : 0; }

  /** Geht im Koordinatensystem des Elternobjekts zu `zu`. blickrichtung: Drehung (rad), die am Ziel eingenommen wird. */
  gehe(zu: Vector3, tempo = this.spec.tempo ?? 0.9, blickrichtung?: number): Promise<void> {
    this.weg?.fertig(); return new Promise((fertig) => { this.weg = { zu: zu.clone().setY(this.objekt.position.y), tempo, fertig, dreh: blickrichtung }; });
  }
  drehe(rad: number, dauer = 0.5): Promise<void> { const a = this.objekt.rotation.y; const d = Math.atan2(Math.sin(rad - a), Math.cos(rad - a)); return this.bew.tween(dauer, (v) => { this.objekt.rotation.y = a + d * v; }); }

  async geste(art: Geste): Promise<void> {
    const nr = ++this.gesteNr; const w = (s: number) => this.bew.warte(s); const z = (o: Partial<Record<Kanal, number>>) => { if (nr === this.gesteNr) for (const [k, v] of Object.entries(o)) this.f[k as Kanal].ziel = v; };
    const ruhe = () => z(Object.fromEntries(KANAELE.map((k) => [k, 0])) as Record<Kanal, number>);
    ruhe(); const alt = this.spec.alt ?? 0; const t = 1 + alt * 0.35;
    switch (art) {
      case 'nicken': for (let i = 0; i < 2; i++) { z({ kopfX: 0.34, braue: 0.2 }); await w(0.17 * t); z({ kopfX: -0.08 }); await w(0.17 * t); } break;
      case 'schuetteln': z({ braueKipp: 0.25 }); for (let i = 0; i < 2; i++) { z({ kopfY: 0.42, kopfX: 0.08 }); await w(0.18 * t); z({ kopfY: -0.42 }); await w(0.2 * t); } break;
      case 'reichen': z({ armRx: -1.25, ellR: -0.35, armRz: 0.05, brustX: 0.16, brustY: 0.14, kopfX: 0.12, braue: 0.3 }); await w(1.15); break;
      case 'winken': z({ armRx: -0.35, armRz: -2.15, ellR: -0.35, brustZ: 0.07, braue: 0.7, kopfZ: 0.1 }); await w(0.3); for (let i = 0; i < 3; i++) { z({ armRz: -2.5 }); await w(0.17 * t); z({ armRz: -1.95 }); await w(0.17 * t); } break;
      case 'freuen': z({ braue: 1, augen: 1, armLx: -0.9, armRx: -0.9, ellL: -1.1, ellR: -1.1, armLz: -0.1, armRz: 0.1, kopfZ: 0.12, kopfX: -0.08 }); for (let i = 0; i < 3; i++) { this.f.hoch.stoss(0.75 / t); if (i === 1) z({ kopfZ: -0.12 }); await w(0.26 * t); } await w(0.25); break;
      case 'schultern': z({ schulter: 1, armLz: 0.35, armRz: -0.35, ellL: -1, ellR: -1, kopfZ: 0.16, braue: 0.9 }); await w(0.75); break;
      case 'seufzen': z({ brustX: -0.07, schulter: 0.55, kopfX: -0.14, braue: 0.35, braueKipp: -0.4 }); await w(0.75 * t); z({ brustX: 0.12, schulter: -0.45, kopfX: 0.3, braue: -0.1, braueKipp: -0.5 }); await w(1.2 * t); break;
      case 'verstecken': z({ brustX: 0.16, brustY: 0.3, armLx: -0.75, ellL: -1.6, armLz: -0.55, kopfY: -0.5, schulter: 0.4, braue: 0.5 }); await w(0.45); this.beule(true); z({ kopfY: 0.55 }); await w(0.5); z({ kopfY: -0.35 }); await w(0.4); break;
    }
    if (nr === this.gesteNr) { ruhe(); await w(0.3); }
  }

  tick(dt: number, zeit: number) { this.bew.tick(dt); this.laufen(dt); this.pose(dt, zeit); this.begleitung?.tick(dt, zeit + 1.7); }

  private laufen(dt: number) {
    const o = this.objekt; const w = this.weg; this.geht.ziel = w ? 1 : 0; this.geht.tick(dt); if (!w || !dt) return;
    const dx = w.zu.x - o.position.x, dz = w.zu.z - o.position.z, d = Math.hypot(dx, dz); const soll = d > 0.04 ? Math.atan2(dx, dz) : w.dreh ?? o.rotation.y; const ab = Math.atan2(Math.sin(soll - o.rotation.y), Math.cos(soll - o.rotation.y));
    o.rotation.y += ab * Math.min(1, dt * 7);
    if (d > 0.012) { const v = Math.min(d, w.tempo * dt * klemm(1.15 - Math.abs(ab) / 1.6, 0.05) * misch(0.45, 1, klemm(d / 0.25))); o.position.x += (dx / d) * v; o.position.z += (dz / d) * v; this.schritt += (v / ((this.spec.schritt ?? 0.3) * (this.spec.groesse ?? 1))) * Math.PI; }
    else if (w.dreh === undefined || Math.abs(ab) < 0.05) { this.weg = null; w.fertig(); }
  }

  private pose(dt: number, zeit: number) {
    const { k, f, ruhe, spec } = this; const t = zeit + this.phase; const alt = spec.alt ?? 0; const gr = spec.groesse ?? 1;
    for (const x of Object.values(f)) x.tick(dt); const geh = this.geht.wert; const sitz = this.sitz.tick(dt), beu = this.beulenFeder.tick(dt);
    // Schwung aus der eigenen Bewegung: Saum und Taschen pendeln nach
    const o = this.objekt; if (this.erst) { this.altX.copy(o.position); this.altDreh = o.rotation.y; this.erst = false; }
    const vx = dt ? (o.position.x - this.altX.x) / dt : 0, vz = dt ? (o.position.z - this.altX.z) / dt : 0; const cy = Math.cos(o.rotation.y), sy = Math.sin(o.rotation.y); const vor = klemm(vx * sy + vz * cy, -2, 2); const dr = klemm(dt ? (o.rotation.y - this.altDreh) / dt : 0, -4, 4); this.altX.copy(o.position); this.altDreh = o.rotation.y;
    const s = Math.sin(this.schritt), c = Math.cos(this.schritt);
    // Gewicht von einem Bein aufs andere
    this.lastWechsel -= dt; if (this.lastWechsel < 0) { this.lastWechsel = 3 + this.zufall() * 5; this.last.ziel = (this.zufall() - 0.5) * 2; } const last = this.last.tick(dt) * (1 - geh) * (1 - sitz);
    const atem = Math.sin(t * (1.45 + alt * 0.35)); const zitter = alt > 0.8 ? Math.sin(t * 13) * 0.006 : 0;
    // Umherschauen
    this.umher -= dt; if (this.umher < 0) { this.umher = 1.8 + this.zufall() * 3.5; this.wander = this.zufall() < 0.45 ? [0, 0] : [(this.zufall() - 0.5) * 0.9, (this.zufall() - 0.5) * 0.22]; }
    let gier = this.wander[0], nick = this.wander[1];
    if (this.ziel) { const p = netzPunkt.copy(this.ziel); this.netz.updateWorldMatrix(true, false); p.applyMatrix4(invers.copy(this.netz.matrixWorld).invert()); p.y -= HALS + 0.26; const wx = Math.atan2(p.x, p.z), wy = Math.atan2(-p.y, Math.hypot(p.x, p.z)); const hinten = Math.abs(wx) > 2.2; gier = hinten ? 0 : klemm(wx, -1.25, 1.25) + this.wander[0] * 0.08; nick = klemm(wy, -0.5, 0.55) + this.wander[1] * 0.1; }
    if (geh > 0.3 && !this.ziel) gier *= 0.3;
    const gy = (this.blickF[0].ziel = gier, this.blickF[0].tick(dt)), gx = (this.blickF[1].ziel = nick, this.blickF[1].tick(dt)); this.augX.ziel = klemm((gier - gy) * 1.6 + gier * 0.35, -1, 1); const ax = this.augX.tick(dt);
    // Sprechen: kleine Hüpfer im Silbentakt
    if (this.spricht) { this.sprechTakt -= dt; if (this.sprechTakt < 0) { this.sprechTakt = 0.13 + this.zufall() * 0.17; this.sprung.stoss(0.35 + this.zufall() * 0.45); if (this.zufall() < 0.3) { this.f.kopfZ.stoss((this.zufall() - 0.5) * 2.2); this.f.braue.stoss(3); } } } const hops = this.sprung.tick(dt);
    // Becken
    const hoch = Math.abs(s) * 0.028 * geh; const saumUnten = spec.unten === 'strumpf' || spec.unten === 'rock' ? 0.415 : 0.485; const sitzY = 0.45 / gr - saumUnten;
    k.becken.position.set(ruhe.becken.x + last * 0.022 + s * 0.02 * geh, ruhe.becken.y + hoch + f.hoch.wert * 0.09 + sitzY * sitz, ruhe.becken.z);
    k.becken.rotation.set(0.05 * geh, c * 0.1 * geh, last * -0.03 - s * 0.085 * geh);
    this.saum.ziel = -k.becken.rotation.z * 0.7 + dr * 0.02; this.saumX.ziel = klemm(vor * 0.09, -0.15, 0.15) + s * s * 0.05 * geh; k.saum.rotation.set(this.saumX.tick(dt), -k.becken.rotation.y * 0.5, this.saum.tick(dt) * (1 - sitz));
    // Brust, Atem
    const buckel = spec.haltung ?? 0; k.brust.rotation.set(buckel + atem * 0.012 + f.brustX.wert, gy * 0.24 + f.brustY.wert - c * 0.12 * geh, last * 0.045 + s * 0.05 * geh + f.brustZ.wert); const at = 1 + atem * 0.008; k.brust.scale.set(at, 1 + atem * 0.004, at + atem * 0.006); k.brust.position.y = ruhe.brust.y + atem * 0.002;
    // Kopf
    k.kopf.position.set(ruhe.kopf.x, ruhe.kopf.y + hops * 0.6 + atem * 0.0025, ruhe.kopf.z + buckel * 0.06); k.kopf.scale.set(1 / at, 1, 1 / at);
    k.kopf.rotation.set(-buckel * 0.85 + gx + f.kopfX.wert + hops * 0.9 + zitter, gy * 0.76 + f.kopfY.wert + zitter, -last * 0.05 + s * 0.035 * geh + f.kopfZ.wert + gy * -0.06, 'YXZ');
    // Augen
    this.blinzeln -= dt; if (this.blinzeln < 0) { this.blinzelt = 0.15; this.blinzeln = this.zufall() < 0.18 ? 0.28 : 1.8 + this.zufall() * 4; } this.blinzelt = Math.max(0, this.blinzelt - dt);
    const zu = Math.sin(klemm(this.blinzelt / 0.15) * Math.PI); const lid = misch(1, 0.1, zu) * (1 - klemm(f.augen.wert) * 0.55) * (spec.lid ?? 1);
    for (const [q, r] of [['L', 1], ['R', -1]] as const) {
      const a = k[`auge${q}`], ra = ruhe[`auge${q}`]; a.scale.set(1 + zu * 0.18, lid, 1); a.position.set(ra.x + ax * 0.009, ra.y + gx * -0.008 - (1 - lid) * 0.004, ra.z);
      const b = k[`braue${q}`], rb = ruhe[`braue${q}`]; b.position.set(rb.x, rb.y + f.braue.wert * 0.02 - zu * 0.005, rb.z); b.rotation.z = r * ((spec.braueKipp ?? 0) - 0.16 + f.braueKipp.wert * -0.7);
    }
    // Arme
    const weit = 0.25 + ((spec.breite ?? 1) - 1) * 0.45 + (spec.armweite ?? 0); const hz = f.schulter.wert * 0.035; const halten = klemm(beu, 0, 1);
    const vb = spec.arme === 'verschraenkt' ? 1 : 0, vt = spec.arme === 'tasche' ? 1 : 0;
    k.armL.position.y = ruhe.armL.y + hz + atem * 0.003; k.armR.position.y = ruhe.armR.y + hz + atem * 0.003;
    const freiL = 1 - klemm(Math.abs(f.armLx.wert) + Math.abs(f.armLz.wert)), freiR = 1 - klemm(Math.abs(f.armRx.wert) + Math.abs(f.armRz.wert));
    // Ruhehaltungen: vorm Bauch gefaltete Hände (verschraenkt), Tasche mit beiden Händen (tasche), Stock
    const vorL = -0.68 * Math.max(vb, vt) * freiL, vorR = -0.68 * Math.max(vb, vt) * freiR; const li = vb || vt;
    k.armL.rotation.set((-0.1 - s * 0.42 * geh) * (1 - li) + vorL + f.armLx.wert - sitz * 0.18 - halten * 0.42, 0, misch(weit, 0.12, li * freiL) + f.armLz.wert - halten * 0.22 - last * 0.03, 'ZXY');
    k.unterL.rotation.set((-0.22 - 0.2 * geh) - li * freiL * 0.5 + f.ellL.wert - sitz * 0.3 - halten * 0.62, 0, -li * freiL * 0.72 - halten * 0.75 - sitz * 0.1);
    const stock = spec.rechts === 'stock' ? 1 : 0;
    k.armR.rotation.set((-0.1 + s * 0.42 * geh * (stock ? 0.5 : 1)) * (1 - li) + vorR + f.armRx.wert - sitz * 0.18 - stock * 0.42 * freiR, 0, -misch(weit, 0.12, li * freiR) + f.armRz.wert - last * 0.03, 'ZXY');
    k.unterR.rotation.set((-0.22 - 0.2 * geh) - li * freiR * 0.5 + f.ellR.wert - sitz * 0.3 - stock * 0.5 * freiR, 0, li * freiR * 0.72 + sitz * 0.1);
    // Dinge hängen lotrecht und pendeln
    this.pendelL.ziel = -vor * 0.1 - s * 0.12 * geh; this.pendelR.ziel = -vor * 0.1 + s * 0.12 * geh; const pl = this.pendelL.tick(dt), pr = this.pendelR.tick(dt);
    for (const [q, p, d] of [['L', pl, spec.links], ['R', pr, spec.rechts]] as const) {
      if (!d) continue; const D = k[`ding${q}`]; if (HAELT.has(d)) { D.rotation.set(d === 'zettel' || d === 'karten' || d === 'klemmbrett' ? -(k[`arm${q}`].rotation.x + k[`unter${q}`].rotation.x) : 0, 0, 0); continue; }
      D.quaternion.copy(k.becken.quaternion).multiply(k.brust.quaternion).multiply(k[`arm${q}`].quaternion).multiply(k[`unter${q}`].quaternion).multiply(k[`hand${q}`].quaternion).invert().multiply(pendel.setFromEuler(pendelE.set(p, 0, 0)));
      if (d === 'stock') D.position.y = ruhe[`ding${q}`].y; if (sitz > 0.01) D.position.set(0, ruhe[`ding${q}`].y + 0, ruhe[`ding${q}`].z);
    }
    // Beule
    k.beule.position.set(ruhe.beule.x, ruhe.beule.y + Math.sin(t * 5) * 0.003 * beu, ruhe.beule.z + beu * 0.13); k.beule.scale.set(1 + beu * 0.3, 1 + beu * 0.28, 1);
    // Beine
    const rockig = spec.unten === 'strumpf' || spec.unten === 'rock'; const h0 = klemm(sitz); const vorn = rockig ? 0.17 : 0.06;
    for (const [q, r] of [['L', 1], ['R', -1]] as const) {
      const sw = r * s; const heb = Math.max(0, r * c); const b = k[`bein${q}`], sch = k[`schien${q}`], fu = k[`fuss${q}`];
      b.position.set(ruhe[`bein${q}`].x, ruhe[`bein${q}`].y + h0 * (rockig ? 0 : 0.03), ruhe[`bein${q}`].z + vorn * h0);
      b.rotation.set(-sw * 0.5 * geh * (1 - h0) - h0 * 1.5 - k.becken.rotation.x, 0, -k.becken.rotation.z * (1 - h0));
      sch.rotation.x = heb * 0.55 * geh * (1 - h0) + h0 * 1.5; fu.rotation.x = sw * 0.25 * geh * (1 - h0);
      // im Sitzen reichen die Unterschenkel bis zum Boden
      const knieY = k.becken.position.y - ruhe.becken.y + HUEFTE + (rockig ? 0 : 0.03) * h0; fu.position.y = misch(ruhe[`fuss${q}`].y, -(knieY - 0.09), h0);
    }
  }
  private blickF = [new Feder(0, 0, 48, 11), new Feder(0, 0, 48, 11)];
  entsorgen() { this.netz.geometry.dispose(); this.netz.skeleton.dispose(); this.begleitung?.entsorgen(); }
}
const HAELT = new Set(['zettel', 'karten', 'klemmbrett']);
const pendel = new Quaternion(), pendelE = new Euler(); const netzPunkt = new Vector3(), invers = new Matrix4();
