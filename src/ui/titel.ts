import './titel.css';
import type { Welt } from '../kern/szene';
import { K, wuerfel } from '../kern/bewegung';
import { blatt, el } from './papier';
import { strich } from './zeichen';

export type TitelWahl = 'neu' | 'weiter' | 'akte' | 'einstellungen';
/** Titelbild: Drucksatz und Fahrkarten über einer 3D-Szene. Nach „akte“ und „einstellungen“ einfach wieder zeigen(). */
export class Titel {
  constructor(private welt: Welt) { welt.ui.verbinde(welt); }
  async zeigen(o: { kannWeiter: boolean }): Promise<TitelWahl> {
    const ui = this.welt.ui, ruhig = ui.ruhig; await ui.schriften();
    const schicht = el('div', 'schicht titelbild');
    const zeichen = el('h1', 'schriftzug'); zeichen.setAttribute('aria-label', 'Butter ohne Land'); zeichen.innerHTML = satz(); schicht.append(zeichen);
    const unter = el('p', 'titel-zeile', 'Butterfahrten in der Lübecker Bucht, 1976 bis 1999'); schicht.append(unter);
    const reihe = el('nav', 'fahrkarten'); reihe.setAttribute('aria-label', 'Hauptmenü'); schicht.append(reihe);
    const karten: [TitelWahl, string][] = [...(o.kannWeiter ? [['weiter', 'Weiterfahren'] as [TitelWahl, string]] : []), ['neu', 'Neue Fahrt'], ['akte', 'Akteneinsicht'], ['einstellungen', 'Einstellungen']];
    const z = wuerfel(1999); const knoepfe = karten.map(([id, text], i) => {
      const k = blatt('fahrkarte' + (i === 0 ? ' erste' : ''), { b: 226, h: 118, saat: 40 + i * 7, links: 'perforation' }, 'button');
      k.inhalt.append(el('span', 'fk-kopf', [el('span', '', 'MS Goldbutt'), el('span', '', String(3047 + i))]), el('span', 'fk-name', text)); (k.inhalt.querySelector('.fk-kopf') as HTMLElement).setAttribute('aria-hidden', 'true');
      k.wurzel.style.setProperty('--w', `${((z() - 0.5) * 5).toFixed(2)}deg`); k.wurzel.style.setProperty('--y', `${((z() - 0.5) * 16).toFixed(0)}px`); reihe.append(k.wurzel); return k.wurzel as HTMLButtonElement;
    });
    ui.wurzel.append(schicht);

    // Der Passer folgt der Maus: Gelb voraus, Rot hinterher, Petrol steht
    const Y = zeichen.querySelector<SVGGElement>('.s-y')!, R = zeichen.querySelector<SVGGElement>('.s-r')!, P = zeichen.querySelector<SVGGElement>('.s-p')!;
    let mx = 0.35, my = -0.3, x = 5, y = -4, laeuft = true; const mausweg = (e: PointerEvent) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }; if (!ruhig) addEventListener('pointermove', mausweg);
    const folge = () => { if (!laeuft) return; x += (mx - x) * 0.07; y += (my - y) * 0.07; Y.setAttribute('transform', `translate(${(x * 8).toFixed(2)} ${(y * 6 + 2).toFixed(2)})`); R.setAttribute('transform', `translate(${(-x * 5).toFixed(2)} ${(-y * 5).toFixed(2)})`); requestAnimationFrame(folge); }; folge();

    const bew = ui.bew; if (!ruhig) {
      knoepfe.forEach((k) => { k.style.translate = '0 60vh'; }); [Y, R, P].forEach((g) => { g.style.clipPath = 'inset(0 100% 0 0)'; }); unter.style.visibility = 'hidden';
      void (async () => {
        await bew.tween(0.45, (t) => { zeichen.style.translate = `${(t - 1) * 110}% 0`; }, K.raus);
        for (const g of [Y, R, P]) { ui.klang('stempel', 0.35); await bew.tween(0.26, (t) => { g.style.clipPath = `inset(-10% ${(1 - t) * 110 - 10}% -10% -10%)`; }, K.sanft); }
        unter.style.visibility = '';
      })();
      knoepfe.forEach((k, i) => void bew.warte(0.75 + i * 0.09).then(() => bew.tween(0.5, (t) => { k.style.translate = `0 ${(1 - t) * 60}vh`; }, K.federnd)).then(() => { k.style.translate = ''; }));
    }
    const wahl = await new Promise<number>((ok) => {
      // Ein angefangener Spielstand geht nicht mit einem Klick verloren: Die Karte fragt einmal nach
      let gefragt = !o.kannWeiter;
      knoepfe.forEach((k, i) => k.addEventListener('click', () => {
        if (karten[i][0] === 'neu' && !gefragt) { gefragt = true; k.querySelector('.fk-name')!.textContent = 'Von vorn? Ja'; k.setAttribute('aria-label', 'Von vorn anfangen und den Spielstand löschen? Noch einmal drücken'); ui.klang('papier'); return; }
        ok(i);
      }));
      reihe.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code]; if (!d) return; e.preventDefault(); knoepfe[(knoepfe.indexOf(document.activeElement as HTMLButtonElement) + d + knoepfe.length) % knoepfe.length].focus(); });
    });
    // Zange: Loch in die Karte, dann räumt das Papier das Bild
    schicht.classList.add('gewaehlt'); knoepfe[wahl].classList.add('gelocht'); ui.klang('klick'); (document.activeElement as HTMLElement | null)?.blur?.();
    await bew.warte(ruhig ? 0.2 : 0.38); ui.klang('papier');
    if (!ruhig) await bew.tween(0.42, (t) => { zeichen.style.translate = `${-t * 115}% 0`; unter.style.translate = `${-t * 160}% 0`; knoepfe.forEach((k, i) => { const v = Math.max(0, Math.min(1, t * 1.6 - (i === wahl ? 0.6 : 0))); k.style.translate = `0 ${v * 60}vh`; }); }, K.rein);
    laeuft = false; removeEventListener('pointermove', mausweg); schicht.remove(); return karten[wahl][0];
  }
}

/** Drucksatz: ausgeschnittenes Papier, darauf Gelb (Butter), Rot (die Linie), Petrol (Kontur, Land) */
function satz(): string {
  const butter = '<text x="24" y="232" font-size="292">Butter</text>', ohne = '<text x="96" y="392" font-size="104">ohne</text>', land = '<text x="378" y="466" font-size="268">Land</text>';
  const linie = strich([[10, 292], [170, 276], [330, 298], [520, 272], [700, 294], [880, 270], [1062, 284]], 6, 2);
  return `<svg viewBox="0 0 1080 510" aria-hidden="true"><defs><pattern id="tr" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(26)"><circle cx="4.5" cy="4.5" r="2.7" class="pkt"/></pattern></defs>
    <g transform="translate(13 15)" class="s-schatten">${butter}${ohne}${land}<path d="${linie}"/></g>
    <g class="s-kante">${butter}${ohne}${land}<path d="${linie}"/></g><g class="s-papier">${butter}${ohne}${land}<path d="${linie}"/></g>
    <g class="s-druck"><g class="s-y">${butter}</g><g class="s-r"><path d="${linie}"/></g><g class="s-p"><g class="kontur">${butter}</g>${ohne}${land}</g></g></svg>`;
}
