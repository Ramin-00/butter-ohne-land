import type { Jahr } from '../daten/typen';
/** Spielstand. Bewusst klein; wird nach jedem Abschnitt gesichert. */
export interface Daten {
  version: 1; abschnitt: number; merker: Record<string, string | number | boolean>;
  verkauftJeJahr: Partial<Record<Jahr, number>>; gelesen: string[];
  einstellungen: { ton: number; musik: number; wenigerBewegung: boolean; geduld: boolean; textgroesse: number };
}
const LEER: Daten = { version: 1, abschnitt: 0, merker: {}, verkauftJeJahr: {}, gelesen: [], einstellungen: { ton: 0.8, musik: 0.7, wenigerBewegung: false, geduld: false, textgroesse: 1 } };
const ORT = 'butter-ohne-land:1';
export class Stand {
  d: Daten;
  constructor() {
    let g: Partial<Daten> = {}; try { g = JSON.parse(localStorage.getItem(ORT) ?? '{}'); } catch { /* privater Modus oder kaputt */ }
    // Nur übernehmen, was die erwartete Form hat: Ein beschädigter Stand darf den Start nicht verhindern
    const passt = <T extends object>(leer: T, roh: unknown): T => { const o = structuredClone(leer); if (roh && typeof roh === 'object') for (const k of Object.keys(leer) as (keyof T)[]) { const v = (roh as T)[k]; if (v != null && typeof v === typeof leer[k] && Array.isArray(v) === Array.isArray(leer[k]) && !Number.isNaN(v)) o[k] = v; } return o; };
    this.d = passt(LEER, g); this.d.einstellungen = passt(LEER.einstellungen, this.d.einstellungen); this.d.abschnitt = Math.min(7, Math.max(0, Math.floor(this.d.abschnitt)));
  }
  sichern() { try { localStorage.setItem(ORT, JSON.stringify(this.d)); } catch { /* egal */ } }
  neu() { this.d = structuredClone({ ...LEER, einstellungen: this.d.einstellungen }); this.sichern(); }
  merke(k: string, v: string | number | boolean) { this.d.merker[k] = v; }
}
