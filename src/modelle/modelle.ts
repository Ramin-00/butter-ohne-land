import { BoxGeometry, Color, Group, Mesh, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { tintenMaterial } from '../kern/material';
import { bytes } from '../kern/bytes';

/**
 * Modellregister. Blender-Skripte in werkstatt/blender schreiben src/modelle/<datei>.glb.
 * Jeder Knoten der obersten Ebene einer GLB ist ein Modell und heißt wie hier abgerufen.
 * Vertexfarbe (COLOR_0, linear) = Plattendeckung (P,Y,R). Ursprung unten mittig, Meter, +Z zeigt nach vorn (zur Kamera), Y oben.
 * Fehlt ein Modell, erscheint ein Platzhalterquader, damit Szenen unabhängig von der Kunst entstehen können.
 */
const dateien = import.meta.glob('./*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const lager = new Map<string, Object3D>();
let geladen: Promise<void> | null = null;

export function modelleLaden(fortschritt?: (v: number) => void): Promise<void> {
  return (geladen ??= (async () => {
    const lader = new GLTFLoader(); const alle = Object.entries(dateien); let n = 0;
    for (const [, url] of alle) {
      const puffer = await bytes(url);
      const g = await lader.parseAsync(puffer, '');
      for (const k of [...g.scene.children]) { einfaerben(k); lager.set(k.name, k); }
      fortschritt?.(++n / alle.length);
    }
  })());
}
function einfaerben(o: Object3D) {
  o.traverse((x) => { const m = x as Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; m.geometry.userData.geteilt = true; m.material = tintenMaterial({ vertexfarben: true, doppelt: true }); });
}
/** Liefert eine Kopie des Modells. platzhalter = [breite, höhe, tiefe] */
export function modell(name: string, platzhalter: [number, number, number] = [1, 1, 1], farbe = new Color(0.25, 0, 0)): Object3D {
  const v = lager.get(name); if (v) { const k = v.clone(true); k.position.set(0, 0, 0); return k; }
  const g = new Group(); g.name = name; const m = new Mesh(new BoxGeometry(...platzhalter), tintenMaterial({ farbe })); m.position.y = platzhalter[1] / 2; m.castShadow = m.receiveShadow = true; g.add(m); g.userData.platzhalter = true; return g;
}
export const hatModell = (name: string) => lager.has(name);
