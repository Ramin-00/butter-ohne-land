import { AmbientLight, BoxGeometry, CapsuleGeometry, DirectionalLight, Color, Group, Mesh, PerspectiveCamera, PlaneGeometry, SphereGeometry } from 'three';
import { Szene } from '../kern/szene';
import { tinte } from '../kern/farben';
import { tintenMaterial } from '../kern/material';
import type { Ui } from '../ui/ui';
import { Titel } from '../ui/titel';
import { Menue } from '../ui/menue';
import { Akte } from '../ui/akte';
import { DOKUMENTE } from '../drehbuch/dokumente';
import type { Buehne } from '../kern/szene';

/** Werkbank der UI: ?szene=uischau&teil=kapitel … Teile: siehe `TEILE` */
export default class Uischau extends Szene {
  kamera = new PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 80);
  leute: Group[] = [];
  async bauen() {
    const s = this.szene; const sonne = new DirectionalLight(new Color(1, 0, 0), 2.4); sonne.position.set(-4, 8, 6); sonne.castShadow = true; sonne.shadow.mapSize.set(1024, 1024);
    Object.assign(sonne.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6 }); s.add(sonne, new AmbientLight(new Color(1, 0, 0), 1.3));
    const boden = new Mesh(new PlaneGeometry(40, 14), tintenMaterial({ farbe: tinte(0.04) })); boden.rotation.x = -Math.PI / 2; boden.receiveShadow = true;
    const meer = new Mesh(new PlaneGeometry(90, 30), tintenMaterial({ farbe: tinte(1), schatten: 0 })); meer.position.set(0, 2, -9); s.add(boden, meer);
    const bande = new Mesh(new BoxGeometry(40, 0.9, 0.15), tintenMaterial({ farbe: tinte(0) })); bande.position.set(0, 0.45, -4); s.add(bande);
    for (const [x, z, f] of [[-2.6, -1, tinte(0, 0, 0.9)], [0.2, -1.8, tinte(0.95)], [2.9, -0.4, tinte(0.2)]] as const) {
      const g = new Group(); const k = new Mesh(new CapsuleGeometry(0.34, 0.75, 6, 18), tintenMaterial({ farbe: f })); k.position.y = 0.75; const kopf = new Mesh(new SphereGeometry(0.24, 20, 14), tintenMaterial({ farbe: tinte(0, 0, 0.12) })); kopf.name = 'kopf'; kopf.position.y = 1.62;
      k.castShadow = kopf.castShadow = true; g.add(k, kopf); g.position.set(x, 0, z); s.add(g); this.leute.push(g);
    }
    this.kamera.position.set(0, 1.9, 7.4); this.kamera.lookAt(0, 1.45, 0);
  }
  groesse(b: number, h: number) { this.kamera.aspect = b / h; this.kamera.updateProjectionMatrix(); }
  tick(_dt: number, t: number) { this.leute.forEach((g, i) => { g.rotation.z = this.welt.wenigerBewegung ? 0 : Math.sin(t * 1.3 + i) * 0.03; }); }
}

const LANG = 'Ein Kilo. Mehr nicht, sagt der Zoll. Und wer trägt mir das zweite, wenn mein Erwin nicht mitkommt?';
type Teil = (s: Uischau, ui: Ui, p: URLSearchParams) => Promise<unknown>;
/** Beispieltexte sind erfunden und dienen nur der Ansicht. */
export const TEILE: Record<string, Teil> = {
  sprich: async (s, ui) => { const z = (i: number) => ({ objekt: s.leute[i], kamera: s.kamera }); void ui.sprich('Rohwer', 'Bitte nicht drängeln.', z(2), { dauer: 6 }); await ui.sprich('Käthe Lindner', LANG, z(0)); await ui.sprich('Kapitän Thode', 'Na, min Deern.', z(1)); },
  erzaehl: async (_s, ui) => ui.sprich('', 'Mein Vater verkauft Butter. Ich auch. Nur fahre ich dafür aufs Meer hinaus.'),
  waehle: async (_s, ui) => ui.waehle(['Den Mantel habe ich nicht gesehen.', 'Frau Lindner, darf ich mal?', 'Schweigen und weiter abkassieren']),
  hinweis: async (s, ui, p) => { ui.hinweis(p.get('text') ?? 'Zieh die Goldbutt aus dem Hafen. [Esc] hält die Fahrt an', { ziel: { objekt: s.leute[1], kamera: s.kamera, versatzY: 1 } }); await s.bew.warte(60); },
  durchsage: async (_s, ui) => ui.durchsage('Nummer zehn, zum Einkauf bitte! Nummer zehn.'),
  kapitel: async (_s, ui, p) => { const n = +(p.get('nr') ?? 1) - 1; const k = KAPITEL_PROBE[n]; await ui.kapitel(k[0], k[1], k[2], { butter: n < 6 }); },
  urteil: async (_s, ui) => ui.dokument({ art: 'urteil', kopf: 'Muster eines Urteils', datum: '7. Juli 1981', text: 'Hier steht der Kern der Entscheidung in zwei, drei kurzen Sätzen.\nEin zweiter Absatz zeigt, wie das Blatt mit mehr Text aussieht und wo der Stempel sitzt.', quelle: 'Musterquelle, Aktenzeichen 0/00, Rn. 1' }),
  verordnung: async (_s, ui) => ui.dokument({ art: 'verordnung', kopf: 'Muster einer Verordnung über Einreise-Freimengen', datum: '1. Februar 1978', text: '§ 1 Hier steht der Wortlaut in gekürzter Form, gesetzt wie in einem Gesetzblatt.\n§ 2 Hier steht ein zweiter Absatz. Er ist etwas länger, damit man den Blocksatz und die Trennung beurteilen kann.', quelle: 'Musterquelle, Fundstelle S. 1' }),
  zeitung: async (_s, ui) => ui.dokument({ art: 'zeitung', kopf: 'Muster einer Schlagzeile über das Meer', datum: 'Juli 1981', text: 'Ein kurzer Text, wie er in der Zeitung stehen könnte. Mehr als ein paar Zeilen werden es nie, denn es ist nur ein Ausschnitt.', quelle: 'Musterzeitung, 1. Januar 1981, S. 1' }),
  radio: async (_s, ui) => ui.dokument({ art: 'radio', kopf: 'Nachrichten', datum: 'Mittags', text: 'Hier steht, was das Radio in der Szene meldet. Der Zeiger sucht erst den Sender, dann läuft der Text mit.', quelle: 'Nachgesprochen nach einer Musterquelle' }),
  brief: async (_s, ui) => ui.dokument({ art: 'brief', kopf: 'Liebe Wiebke,', datum: 'im Oktober', text: 'die Elf ist nun leer. Ich komme trotzdem wieder, wenn das Wetter hält.\nKäthe' }),
  bon: async (_s, ui) => ui.bon('MS Goldbutt', [{ text: 'Butter', wert: '1 kg' }, { text: 'Käse', wert: '1 kg' }, { text: 'Kaffee', wert: '250 g' }], 'Nummer zehn'),
  dokument: async (_s, ui, p) => ui.dokument(DOKUMENTE[p.get('id') ?? 'urteil-1981']),
  titel: async (s, _ui, p) => new Titel(s.welt).zeigen({ kannWeiter: p.get('weiter') !== '0' }),
  pause: async (s, _ui, p) => { s.welt.stand.d.abschnitt = +(p.get('stand') ?? 3); return new Menue(s.welt, buehne()).oeffnen('pause'); },
  einstellungen: async (s) => new Menue(s.welt, buehne()).oeffnen('einstellungen'),
  akte: async (s, _ui, p) => new Akte(s.welt).oeffnen(p.get('seite') ?? undefined),
};
const buehne = () => (window as unknown as { __buehne: Buehne }).__buehne;
const KAPITEL_PROBE = [['1976', 'Über die Linie', 'Travemünde, im Sommer'], ['1978', 'Ein Kilo', 'Im Februar'], ['1981', 'Nummer zehn', 'Im Juli'], ['1985', 'Zwei Stunden', 'Im Oktober'], ['1996', 'Balsam', 'Im Mai'], ['1999', 'Acht Stunden', 'Im September'], ['1999', 'Mit Land', 'Am selben Abend']];

export async function probe(s: Uischau, p: URLSearchParams) {
  const ui = s.welt.ui; ui.verbinde(s.welt); const teil = p.get('teil') ?? 'sprich';
  if (teil === 'alle') { for (const [k, f] of Object.entries(TEILE)) if (k !== 'hinweis') await f(s, ui, p); return 'alle'; }
  return (await TEILE[teil]?.(s, ui, p)) ?? null;
}
