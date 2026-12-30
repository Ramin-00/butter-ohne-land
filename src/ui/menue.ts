import './menue.css';
import type { Buehne, Welt } from '../kern/szene';
import { blatt, el, setzen } from './papier';
import { strich } from './zeichen';
import { Akte } from './akte';

export interface KapitelEintrag { jahr: string; titel: string }
export type MenueErgebnis = { art: 'weiter' } | { art: 'land' } | { art: 'kapitel'; abschnitt: number };
/** Reihenfolge wie ABSCHNITTE im Drehbuch */
const KAPITEL: KapitelEintrag[] = [{ jahr: '1976', titel: 'Über die Linie' }, { jahr: '1978', titel: 'Ein Kilo' }, { jahr: '1981', titel: 'Nummer zehn' }, { jahr: '1985', titel: 'Zwei Stunden' }, { jahr: '1996', titel: 'Balsam' }, { jahr: '1999', titel: 'Acht Stunden' }, { jahr: '1999', titel: 'Mit Land' }];

export class Menue {
  private offen = false;
  constructor(private welt: Welt, private buehne: Buehne, private kapitel: KapitelEintrag[] = KAPITEL) { welt.ui.verbinde(welt); }
  /** Esc öffnet das Pausenmenü. `erlaubt` verhindert es z. B. auf dem Titel. Rückgabe = lösen */
  binden(ergebnis: (e: MenueErgebnis) => void, erlaubt: () => boolean = () => true): () => void {
    const h = (e: KeyboardEvent) => { if (e.code !== 'Escape' || e.repeat || this.offen || this.welt.ui.angehalten || !erlaubt()) return; e.preventDefault(); void this.oeffnen('pause').then((r) => { if (r.art !== 'weiter') ergebnis(r); }); };
    addEventListener('keydown', h); return () => removeEventListener('keydown', h);
  }
  async oeffnen(art: 'pause' | 'einstellungen'): Promise<MenueErgebnis> {
    if (this.offen) return { art: 'weiter' }; this.offen = true;
    const { ui, stand, ton } = this.welt; const e = stand.d.einstellungen; const pauseVorher = this.buehne.pause; const titel = art === 'pause' ? 'Pause' : 'Einstellungen';
    const schicht = el('div', 'schicht menue'); schicht.setAttribute('role', 'dialog'); schicht.setAttribute('aria-modal', 'true'); schicht.setAttribute('aria-label', titel); schicht.tabIndex = -1; // Klick aufs Papier behält den Fokus, sonst hört Esc nicht mehr
    const b = blatt('menue-bogen ' + art, { b: 900, h: innerHeight, saat: 21, links: 'glatt', oben: 'glatt', unten: 'glatt', rechts: 'riss', tief: 17 }); const raster = el('i', 'rasterschleier'); schicht.append(raster, b.wurzel); ui.wurzel.append(schicht);
    const aufheben = ui.vorn(schicht); if (art === 'pause') { this.buehne.pause = true; ton.pause(true); } ui.klang('papier');
    const sichern = () => { stand.sichern(); ui.lesegroesse(); };

    let loesen = () => {};
    const erg = await new Promise<MenueErgebnis>((ok) => {
      const knopf = (t: string, f: () => void, k = 'menue-knopf') => { const x = el('button', k, t); x.type = 'button'; x.addEventListener('click', f); return x; };
      const wege = el('div', 'menue-wege', art === 'pause' ? [
        knopf('Weiterfahren', () => ok({ art: 'weiter' })),
        knopf('Akteneinsicht', () => { void new Akte(this.welt).oeffnen(); }),
        knopf('Zurück an Land', () => ok({ art: 'land' })),
      ] : [knopf('Fertig', () => ok({ art: 'weiter' }))]);
      if (art === 'pause') wege.append(el('p', 'menue-klein', 'An Land wartet das Titelbild. Gespeichert ist bis zum letzten beendeten Kapitel.'));

      const regler = (name: string, feld: 'ton' | 'musik') => {
        const i = el('input', 'schieber'); Object.assign(i, { type: 'range', min: '0', max: '10', step: '1', value: String(Math.round(e[feld] * 10)) }); i.setAttribute('aria-label', name);
        i.addEventListener('input', () => { e[feld] = +i.value / 10; sichern(); }); if (feld === 'ton') i.addEventListener('change', () => { ui.klang('klick'); });
        let s = ''; for (let n = 0; n <= 10; n++) s += `<path d="M${10 + n * 28} 0V${n % 5 ? 9 : 16}"/>${n % 5 ? '' : `<text x="${10 + n * 28}" y="33">${n}</text>`}`;
        const skala = el('div', 'schieber-skala'); skala.innerHTML = `<svg viewBox="0 0 300 36" aria-hidden="true"><path d="M10 1H290"/>${s}</svg>`; skala.prepend(i);
        return el('div', 'menue-zeile', [el('span', '', name), skala]);
      };
      const haken = (name: string, klein: string, an: () => boolean, setze: (v: boolean) => void) => {
        const i = el('input', 'haken'); i.type = 'checkbox'; i.checked = an(); i.addEventListener('change', () => { setze(i.checked); ui.klang('stift', 0.5); }); const k = el('span', 'haken-bild');
        k.innerHTML = `<svg viewBox="-4 -8 40 40" aria-hidden="true"><path d="${strich([[2, 4], [24, 2], [25, 25], [3, 26], [2, 3]], 3, 0.6)}"/><path class="hk" d="${strich([[5, 13], [12, 22], [33, -5]], 5, 0.4)}"/></svg>`;
        return { zeile: el('label', 'menue-haken', [i, k, el('span', '', [el('span', '', name), el('small', '', klein)])]), i };
      };
      const groessen = el('div', 'groessen'); groessen.setAttribute('role', 'radiogroup'); groessen.setAttribute('aria-label', 'Textgröße');
      for (const [n, g] of [['Klein', 0.9], ['Normal', 1], ['Groß', 1.2], ['Sehr groß', 1.4]] as const) { const i = el('input'); i.type = 'radio'; i.name = 'groesse'; i.checked = Math.abs(e.textgroesse - g) < 0.05; i.setAttribute('aria-label', n); i.addEventListener('change', () => { e.textgroesse = g; sichern(); }); const a = el('span', '', 'Aa'); a.style.fontSize = `${g * 21}px`; groessen.append(el('label', '', [i, a])); }
      const voll = haken('Vollbild', 'Das Schiff braucht Platz.', () => !!document.fullscreenElement, (v) => { void (v ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => { voll.i.checked = !!document.fullscreenElement; }); });
      const werte = el('div', 'menue-werte', [regler('Geräusche', 'ton'), regler('Musik', 'musik'), el('div', 'menue-zeile', [el('span', '', 'Textgröße'), groessen]),
        haken('Mehr Zeit beim Verkauf', 'Der Rollladen fällt erst, wenn alle bedient sind.', () => e.geduld, (v) => { e.geduld = v; sichern(); }).zeile,
        haken('Weniger Bewegung', 'Papier erscheint, statt zu fliegen.', () => e.wenigerBewegung, (v) => { e.wenigerBewegung = v; sichern(); }).zeile, voll.zeile]);

      b.inhalt.append(el('h2', '', titel), el('div', 'menue-spalten', [wege, werte]));
      if (art === 'pause' || stand.d.abschnitt > 0) {
        const reihe = el('div', 'abschnitte'); this.kapitel.forEach((k, i) => { const frei = i <= stand.d.abschnitt; const x = blatt('abschnitt-karte' + (frei ? '' : ' zu'), { b: 110, h: 80, saat: i + 60 }, 'button'); x.inhalt.append(el('b', '', k.jahr), el('span', '', frei ? setzen(k.titel) : 'noch nicht gefahren')); (x.wurzel as HTMLButtonElement).disabled = !frei; x.wurzel.addEventListener('click', () => ok({ art: 'kapitel', abschnitt: i })); reihe.append(x.wurzel); });
        b.inhalt.append(el('h3', '', 'Eine Fahrt noch einmal fahren'), reihe);
      }
      const passe = () => { b.wurzel.style.setProperty('--zu', '1'); const zu = Math.min(1, innerHeight / b.inhalt.scrollHeight); b.wurzel.style.setProperty('--zu', String(zu)); }; passe(); groessen.addEventListener('change', passe); addEventListener('resize', passe); loesen = () => removeEventListener('resize', passe);
      schicht.addEventListener('keydown', (x) => { if (x.code === 'Escape') { x.preventDefault(); x.stopPropagation(); ok({ art: 'weiter' }); } });
      raster.addEventListener('pointerdown', () => ok({ art: 'weiter' }));
      wege.querySelector('button')!.focus({ preventScroll: true });
      if (!ui.ruhig) { b.wurzel.animate([{ transform: 'translateX(-104%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.15,.85,.3,1)' }); raster.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration: 380 }); }
    });
    loesen(); ui.klang('papier'); if (!ui.ruhig) { raster.style.visibility = 'hidden'; await b.wurzel.animate([{ transform: 'none' }, { transform: 'translateX(-104%)' }], { duration: 260, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }).finished; }
    schicht.remove(); aufheben(); this.buehne.pause = pauseVorher; ton.pause(false); this.offen = false; return erg;
  }
}
