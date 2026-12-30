import { type Camera, type Object3D, Plane, Raycaster, Vector2, Vector3 } from 'three';

export interface Greifbar {
  objekt: Object3D;
  /** 'zeiger' | 'greifen' | 'ziehen' ... */
  cursor?: string;
  drueber?: (an: boolean) => void;
  klick?: (punkt: Vector3) => void;
  /** Ziehen: start darf false liefern, um abzulehnen */
  start?: (punkt: Vector3) => boolean | void;
  zug?: (e: Eingabe) => void;
  ende?: (e: Eingabe) => void;
  /** Tastatur-/Screenreader-Name; Tab wandert durch alle Greifbaren mit Namen */
  name?: string;
  aktiv?: () => boolean;
}

/** Maus, Touch und Stift einheitlich; Raycasting auf angemeldete Objekte. Tastatur: siehe `taste`. */
export class Eingabe {
  readonly ndc = new Vector2(9, 9);
  readonly px = new Vector2();
  gedrueckt = false;
  gezogen: Greifbar | null = null;
  schwebt: Greifbar | null = null;
  private dinge: Greifbar[] = [];
  private strahl = new Raycaster();
  private kamera: Camera | null = null;
  private start = new Vector2();
  private hoerer: ((code: string, e: KeyboardEvent) => void)[] = [];
  private freiKlick: (() => void)[] = [];
  private letzterPunkt = new Vector3();
  gesperrt = false;
  private finger = -1;

  constructor(private canvas: HTMLCanvasElement) {
    const pos = (e: PointerEvent) => { this.px.set(e.clientX, e.clientY); this.ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); };
    canvas.addEventListener('pointerdown', (e) => {
      if (this.gesperrt || e.button !== 0 || this.gedrueckt) return; // ein zweiter Finger stört den ersten nicht
      this.finger = e.pointerId; pos(e); this.gedrueckt = true; this.start.copy(this.px); try { canvas.setPointerCapture(e.pointerId); } catch { /* Zeiger schon wieder weg */ }
      const t = this.treffer(); if (t) { this.letzterPunkt.copy(t.punkt); if (t.g.zug || t.g.start) { if (t.g.start?.(t.punkt) !== false) this.gezogen = t.g; } }
      this.zeiger();
    });
    canvas.addEventListener('pointermove', (e) => { if (!this.gedrueckt || e.pointerId === this.finger) pos(e); });
    const hoch = (e: PointerEvent) => {
      if (this.gedrueckt && e.pointerId !== this.finger) return;
      pos(e); if (!this.gedrueckt) return; this.gedrueckt = false;
      const kurz = this.px.distanceTo(this.start) < 8;
      const gz = this.gezogen; this.gezogen = null; gz?.ende?.(this);
      if (kurz && !this.gesperrt) { const t = this.treffer(); if (t?.g.klick) t.g.klick(t.punkt); else if (!gz) this.freiKlick.forEach((f) => f()); }
      this.zeiger();
    };
    canvas.addEventListener('pointerup', hoch); canvas.addEventListener('pointercancel', hoch);
    // Fenster verliert den Fokus: nichts an der Maus kleben lassen
    addEventListener('blur', () => { if (!this.gedrueckt) return; this.gedrueckt = false; const gz = this.gezogen; this.gezogen = null; gz?.ende?.(this); this.zeiger(); });
    addEventListener('keydown', (e) => { if (e.repeat || this.gesperrt) return; this.hoerer.slice().forEach((h) => h(e.code, e)); });
  }
  /** meldet ein Objekt an, Rückgabe = abmelden */
  greifbar(g: Greifbar): () => void { this.dinge.push(g); return () => { this.dinge = this.dinge.filter((x) => x !== g); if (this.schwebt === g) { this.schwebt = null; this.zeiger(); } if (this.gezogen === g) this.gezogen = null; }; }
  taste(h: (code: string, e: KeyboardEvent) => void): () => void { this.hoerer.push(h); return () => { this.hoerer = this.hoerer.filter((x) => x !== h); }; }
  klickIrgendwo(h: () => void): () => void { this.freiKlick.push(h); return () => { this.freiKlick = this.freiKlick.filter((x) => x !== h); }; }
  leeren() { this.dinge = []; this.hoerer = []; this.freiKlick = []; this.gezogen = this.schwebt = null; this.zeiger(); }

  /** Schnittpunkt des Zeigerstrahls mit einer Ebene (für Ziehen im Raum) */
  aufEbene(ebene: Plane, ziel = new Vector3()): Vector3 | null { if (!this.kamera) return null; this.strahl.setFromCamera(this.ndc, this.kamera); return this.strahl.ray.intersectPlane(ebene, ziel); }
  treffer(): { g: Greifbar; punkt: Vector3 } | null {
    if (!this.kamera) return null;
    this.strahl.setFromCamera(this.ndc, this.kamera);
    let best: { g: Greifbar; punkt: Vector3; d: number } | null = null;
    for (const g of this.dinge) { if (g.aktiv && !g.aktiv()) continue; const h = this.strahl.intersectObject(g.objekt, true)[0]; if (h && (!best || h.distance < best.d)) best = { g, punkt: h.point, d: h.distance }; }
    return best;
  }
  tick(kamera: Camera) {
    this.kamera = kamera;
    if (this.gezogen) { this.gezogen.zug?.(this); return; }
    const n = this.gesperrt || this.ndc.x > 1 ? null : this.treffer()?.g ?? null;
    if (n !== this.schwebt) { this.schwebt?.drueber?.(false); this.schwebt = n; n?.drueber?.(true); this.zeiger(); }
  }
  private zeiger() { this.canvas.dataset.zeiger = this.gezogen ? 'zieht' : this.schwebt ? this.schwebt.cursor ?? (this.schwebt.zug ? 'greifen' : 'klick') : ''; }
}
