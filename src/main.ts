import './stil.css';
import { Druckwerk } from './kern/druck';
import { Eingabe } from './kern/eingabe';
import { Stand } from './kern/stand';
import { Buehne, type Szene, type Welt } from './kern/szene';
import { modelleLaden } from './modelle/modelle';
import { Ton } from './ton/ton';
import { Ui } from './ui/ui';
import { Taktwaechter } from './kern/guete';
import { meldung } from './ui/meldung';
import type { Jahr } from './daten/typen';

const canvas = document.getElementById('buehne') as HTMLCanvasElement;
const stand = new Stand();
let druck: Druckwerk;
try { druck = new Druckwerk(canvas); } catch (e) {
  meldung('Hier fehlt die Druckmaschine', 'Das Spiel zeichnet mit WebGL 2, und dieser Browser stellt es nicht bereit. Meist hilft: den Browser aktualisieren, in seinen Einstellungen die Hardwarebeschleunigung einschalten oder einen anderen Browser nehmen (Chrome, Edge, Firefox oder Safari).');
  throw e;
}
const welt: Welt = {
  druck, eingabe: new Eingabe(canvas), stand,
  ton: new Ton(() => stand.d.einstellungen), ui: new Ui(document.getElementById('ui')!),
  get wenigerBewegung() { return stand.d.einstellungen.wenigerBewegung || matchMedia('(prefers-reduced-motion: reduce)').matches; },
} as Welt;
welt.ui.verbinde(welt);
const buehne = new Buehne(welt);
welt.druck.start();
// Ton braucht eine Geste. Welche zählt, ist je Browser und bei Touch verschieden; start() darf beliebig oft kommen.
for (const g of ['pointerdown', 'pointerup', 'keydown']) addEventListener(g, () => welt.ton.start(), true);
const takt = new Taktwaechter(welt.druck); buehne.beiWechsel = () => takt.schonen(); addEventListener('resize', () => takt.schonen());
canvas.addEventListener('webglcontextlost', () => meldung('Die Grafik ist ausgefallen', 'Der Browser hat dem Spiel die Grafikkarte entzogen. Kommt das Bild nicht von selbst zurück, bitte neu laden: Der Spielstand bleibt bis zum letzten beendeten Kapitel erhalten.', true));
canvas.addEventListener('webglcontextrestored', () => { meldung(null); takt.schonen(); });

/** Werkbank: ?eile=4 lässt Spiel und UI für Prüfläufe vierfach schnell laufen */
const eile = Math.max(1, Math.min(8, Number(new URLSearchParams(location.search).get('eile')) || 1));
let vorher = performance.now();
// Hochformat und sehr schmale Fenster: Karte und Laden passen nicht hinein. Das Spiel wartet, bis Platz ist.
const zuSchmal = matchMedia('(max-aspect-ratio: 1/1), (max-width: 640px)');
const quer = document.createElement('div'); quer.id = 'quer'; quer.setAttribute('role', 'status'); quer.innerHTML = '<h1>Bitte quer</h1><p>Die Lübecker Bucht ist breiter als hoch. Dreh das Gerät oder zieh das Fenster breiter, dann geht es hier weiter.</p>';
const breitePruefen = () => { if (zuSchmal.matches) document.body.append(quer); else quer.remove(); }; zuSchmal.addEventListener('change', breitePruefen); breitePruefen();
const schleife = (t: number) => {
  requestAnimationFrame(schleife); // zuerst: Ein Fehler in einem Bild hält das Spiel nicht an
  takt.bild(t - vorher);
  const dt = Math.min(0.05, Math.max(0, (t - vorher) / 1000)); vorher = t;
  if (zuSchmal.matches) return;
  for (let i = 0; i < eile; i++) { buehne.tick(dt); welt.ui.tick(dt); }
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
    Object.assign(window, { __szene: s, __welt: welt, __buehne: buehne, __takt: takt, __bereit: true });
    const erg = await mod.probe?.(s, q); Object.assign(window, { __ergebnis: erg }); if (erg !== undefined) console.log('Ergebnis', JSON.stringify(erg));
    return;
  }
  Object.assign(window, { __welt: welt, __buehne: buehne, __takt: takt, __bereit: true });
  const { ablauf } = await import('./ablauf');
  await ablauf(buehne);
})().catch((e) => { console.error(e); meldung('Das Spiel startet nicht', 'Ein Teil der Spieldatei ließ sich nicht lesen. Bitte neu laden oder die Datei noch einmal vollständig herunterladen.', true); });
