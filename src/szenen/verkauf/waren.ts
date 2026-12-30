import type { Fach, WarenId } from '../../daten/typen';
import { Box3, Vector3, type Object3D } from 'three';
import { hatModell, modell } from '../../modelle/modelle';
import { tinte } from '../../kern/farben';

/** Reihenfolge = Zifferntasten 1 bis 9, 0 */
export const ORDNUNG: WarenId[] = ['butter', 'kaese', 'fleisch', 'kaffee', 'tee', 'zigaretten', 'schnaps', 'wein', 'parfuem', 'schokolade'];
export const NAME: Record<WarenId, string> = { butter: 'Butter', kaese: 'Käse', fleisch: 'Fleisch', kaffee: 'Kaffee', tee: 'Tee', zigaretten: 'Zigaretten', schnaps: 'Schnaps', wein: 'Wein', parfuem: 'Parfüm', schokolade: 'Schokolade' };
export const MASS: Record<WarenId, [number, number, number]> = { butter: [0.22, 0.12, 0.16], kaese: [0.2, 0.13, 0.2], fleisch: [0.24, 0.1, 0.14], kaffee: [0.12, 0.2, 0.09], tee: [0.12, 0.12, 0.09], zigaretten: [0.3, 0.09, 0.09], schnaps: [0.1, 0.32, 0.1], wein: [0.09, 0.34, 0.09], parfuem: [0.09, 0.12, 0.06], schokolade: [0.18, 0.03, 0.09] };
const ERSATZ: Partial<Record<WarenId, [number, number, number]>> = { butter: [0, 1, 0], kaffee: [0.95, 0, 0.8], zigaretten: [0, 0, 0.95], schnaps: [0.95, 0, 0], wein: [0.95, 0, 0.6], tee: [0.95, 0, 0], parfuem: [0, 0, 0.6] };

/** Kleine Handhabungseinheit (Kleinstmengen der kurzen Fahrt)? */
export const KLEIN_FAKTOR = 0.68;
export function wareBauen(w: WarenId, klein = false): Object3D {
  const n = klein && hatModell(w + '_klein') ? w + '_klein' : w;
  const o = modell(n, MASS[w], tinte(...(ERSATZ[w] ?? [0, 0, 0])));
  if (klein && n === w) { const h = o; h.scale.setScalar(KLEIN_FAKTOR); }
  return o;
}
const gemessen = new Map<string, [number, number, number]>();
/** Tatsächliche Größe des Modells (Breite, Höhe, Tiefe), damit Stapel nicht schweben */
export function mass(w: WarenId, klein = false): [number, number, number] {
  const k = w + (klein ? '_k' : ''); let m = gemessen.get(k); if (m) return m;
  const g = new Box3().setFromObject(wareBauen(w, klein)).getSize(new Vector3()); m = [g.x, g.y, g.z]; gemessen.set(k, m); return m;
}
export type { Fach };
