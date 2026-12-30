import { rendereKlang, type Alles } from './klaenge';
import { rendereDurchsage } from './sprache';
import { rendereStueck, type Gerendert, type StueckName } from './stuecke';
import { rendereSchicht, type Schicht } from './umgebungen';

export type Auftrag = { art: 'klang'; name: Alles; abwandlung: number } | { art: 'schicht'; name: Schicht } | { art: 'stueck'; name: StueckName } | { art: 'durchsage'; text: string };
export function rendern(a: Auftrag): Gerendert {
  if (a.art === 'klang') return rendereKlang(a.name, a.abwandlung);
  if (a.art === 'schicht') return rendereSchicht(a.name);
  if (a.art === 'stueck') return rendereStueck(a.name);
  return rendereDurchsage(a.text);
}
