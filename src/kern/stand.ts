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
  constructor() { let g: Partial<Daten> = {}; try { g = JSON.parse(localStorage.getItem(ORT) ?? '{}'); } catch { /* privater Modus */ } this.d = structuredClone({ ...LEER, ...g, einstellungen: { ...LEER.einstellungen, ...g.einstellungen } }); }
  sichern() { try { localStorage.setItem(ORT, JSON.stringify(this.d)); } catch { /* egal */ } }
  neu() { this.d = structuredClone({ ...LEER, einstellungen: this.d.einstellungen }); this.sichern(); }
  merke(k: string, v: string | number | boolean) { this.d.merker[k] = v; }
}
