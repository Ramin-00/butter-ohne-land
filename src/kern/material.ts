import { Color, DoubleSide, FrontSide, MeshLambertMaterial, type Texture } from 'three';

export interface TintenOptionen {
  /** Plattendeckung (siehe farben.ts: tinte(p,y,r)) */
  farbe?: Color;
  /** Vertexfarben der GLB-Modelle sind ebenfalls Plattendeckungen */
  vertexfarben?: boolean;
  /** 0 = kein Schatten (flach gedruckt), 1 = voll */
  schatten?: number;
  /** Linien-ID: Nachbarflächen mit verschiedener ID bekommen eine Trennlinie. 0..1 */
  linie?: number;
  karte?: Texture;
  doppelt?: boolean;
  /** selbstleuchtend: ignoriert Licht */
  leuchtet?: boolean;
  /** Ausfransung bei alphaTest-Karten */
  ausschnitt?: boolean;
}
let naechsteLinie = 0;

/**
 * Lambert-Material, das statt RGB die Deckung der drei Druckplatten schreibt.
 * Lichtkanäle: Licht mit Farbe (1,0,0) = Tageslicht, (0,1,0) = Butterlicht (druckt Gelb), (0,0,1) = Rotlicht.
 */
export function tintenMaterial(o: TintenOptionen = {}): MeshLambertMaterial {
  const m = new MeshLambertMaterial({
    color: o.farbe ?? new Color(1, 1, 1),
    vertexColors: o.vertexfarben ?? false,
    map: o.karte ?? null,
    side: o.doppelt ? DoubleSide : FrontSide,
    alphaTest: o.ausschnitt ? 0.5 : 0,
  });
  const u = {
    uSchatten: { value: o.schatten ?? 1 },
    uLinie: { value: o.linie ?? ((naechsteLinie = (naechsteLinie + 0.381966) % 1) * 0.8 + 0.1) },
    uLeuchtet: { value: o.leuchtet ? 1 : 0 },
  };
  m.userData.u = u;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSchatten,uLinie,uLeuchtet;')
      .replace('#include <lights_lambert_fragment>', 'vec3 deckung = diffuseColor.rgb; diffuseColor.rgb = vec3(1.0);\n#include <lights_lambert_fragment>')
      .replace('#include <opaque_fragment>', `
        vec3 licht = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        float hell = clamp(licht.r + licht.g + licht.b, 0.0, 1.0);
        hell = mix(hell, 1.0, uLeuchtet);
        float dunkel = (1.0 - hell) * uSchatten;
        vec3 druck = deckung;
        druck.r = 1.0 - (1.0 - druck.r) * (1.0 - dunkel * 0.78);
        druck.g = max(druck.g, clamp(licht.g * 1.1 - deckung.r * 0.25, 0.0, 1.0) * (1.0 - uLeuchtet));
        druck.b = max(druck.b, clamp(licht.b, 0.0, 1.0) * (1.0 - uLeuchtet));
        gl_FragColor = vec4(druck, uLinie);
      `)
      .replace('#include <tonemapping_fragment>', '')
      .replace('#include <colorspace_fragment>', '')
      .replace('#include <fog_fragment>', '')
      .replace('#include <dithering_fragment>', '');
  };
  m.customProgramCacheKey = () => 'tinte';
  return m;
}
