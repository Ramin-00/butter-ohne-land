import './stil.css';
import { Druckwerk } from './kern/druck';
import { Eingabe } from './kern/eingabe';
import { Stand } from './kern/stand';
import { Buehne, type Szene, type Welt } from './kern/szene';
import { modelleLaden } from './modelle/modelle';
import { Ton } from './ton/ton';
import { Ui } from './ui/ui';
import type { Jahr } from './daten/typen';

const canvas = document.getElementById('buehne') as HTMLCanvasElement;
const stand = new Stand();
const welt: Welt = {
  druck: new Druckwerk(canvas), eingabe: new Eingabe(canvas), stand,
  ton: new Ton(() => stand.d.einstellungen), ui: new Ui(document.getElementById('ui')!),
  get wenigerBewegung() { return stand.d.einstellungen.wenigerBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches; },
} as Welt;
welt.ui.verbinde(welt);
const buehne = new Buehne(welt);
welt.druck.start();
addEventListener('pointerdown', () => welt.ton.start(), { once: true });
addEventListener('keydown', () => welt.ton.start(), { once: true });

/** Werkbank: ?eile=4 lässt Spiel und UI für Prüfläufe vierfach schnell laufen */
const eile = Math.max(1, Math.min(8, Number(new URLSearchParams(location.search).get('eile')) || 1));
let vorher = performance.now();
const schleife = (t: number) => {
  const dt = Math.min(0.05, Math.max(0, (t - vorher) / 1000)); vorher = t;
  for (let i = 0; i < eile; i++) { buehne.tick(dt); welt.ui.tick(dt); }
  requestAnimationFrame(schleife);
};

/**
 * Werkbank: ?szene=<datei in src/szenen>&jahr=1981 startet eine Szene einzeln.
 * Jede Szenendatei exportiert `default` (die Klasse) und optional `probe(szene, params)`, das sie mit Beispieldaten spielt.
 */
const werkbank = import.meta.glob('./szenen/*.ts');
const q = new URLSearchParams(location.search);
(async () => {
  await modelleLaden();
  requestAnimationFrame(schleife);
  const name = q.get('szene');
  if (name) {
    const mod = (await werkbank[`./szenen/${name}.ts`]()) as { default: new (w: Welt, j: Jahr) => Szene; probe?: (s: Szene, p: URLSearchParams) => Promise<unknown> };
    const jahr = Number(q.get('jahr') ?? 1976) as Jahr;
    welt.druck.palette(jahr as never, true);
    const s = await buehne.wechsel(new mod.default(welt, jahr), 'hart');
    Object.assign(window, { __szene: s, __welt: welt, __buehne: buehne, __bereit: true });
    const erg = await mod.probe?.(s, q); Object.assign(window, { __ergebnis: erg }); if (erg !== undefined) console.log('Ergebnis', JSON.stringify(erg));
    return;
  }
  Object.assign(window, { __welt: welt, __buehne: buehne, __bereit: true });
  const { ablauf } = await import('./ablauf');
  await ablauf(buehne);
})();
