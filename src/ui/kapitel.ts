import './kapitel.css';
import { K, wuerfel } from '../kern/bewegung';
import { el, setzen, umriss } from './papier';
import { strich } from './zeichen';
import type { Ui } from './ui';

export interface KapitelOptionen {
  /** false: die Butterplatte bleibt aus (Kapitel 7) */ butter?: boolean;
  /** Lage der roten Linie, 0 = Ufer, 1 = weit draußen. Ohne Angabe aus dem Jahr */ linie?: number;
  /** läuft, während die Tafel das ganze Bild verdeckt */ waehrend?: () => Promise<unknown>;
}
/** Die Linie rückt mit den Jahren hinaus, die gelbe See wird schmaler. Bild, keine Messung. */
const LINIE: Record<string, number> = { 1976: 0.27, 1978: 0.36, 1981: 0.45, 1985: 0.66, 1996: 0.74, 1999: 0.86 };

let messer: CanvasRenderingContext2D | null = null;
const breite = (t: string) => { messer ??= document.createElement('canvas').getContext('2d')!; messer.font = '100px Caprasimo'; return messer.measureText(t).width / 100; };

export async function kapitelTafel(ui: Ui, jahr: string, titel: string, zeile: string, o: KapitelOptionen) {
  await document.fonts.load('100px Caprasimo');
  titel = setzen(titel); zeile = setzen(zeile); ui.vorlesen(`${jahr}. ${titel}. ${zeile}`);
  const W = innerWidth, H = innerHeight, ruhig = ui.ruhig;
  const tafel = el('div', 'schicht kapitel'); tafel.setAttribute('aria-hidden', 'true');
  const bogen = el('div', 'kapitel-bogen'); bogen.style.clipPath = umriss({ b: W, h: H, unten: 'riss', saat: 9, tief: 16, oben: 'glatt', links: 'glatt', rechts: 'glatt' }); tafel.append(bogen);
  // Jahreszahl: läuft links und oben aus dem Bogen
  const gz = Math.min((W * 1.09) / breite(jahr), H * 1.02), zx = -W * 0.022, zy = Math.min(H * 0.655, gz * 0.7);
  const gt = Math.min((W * 0.62) / breite(titel), H * 0.165), ty = H * 0.885;
  const ziffern = (extra = '') => `<text x="${zx}" y="${zy}" font-size="${gz}" class="kt" ${extra}>${jahr}</text>`;
  const schrift = (extra = '') => `<text x="${W * 0.045}" y="${ty}" font-size="${gt}" class="kt" ${extra}>${titel}</text>`;
  const l = (o.linie ?? LINIE[jahr] ?? 0.5) * W; const z = wuerfel(Number(jahr) || 7); const lp: [number, number][] = [];
  for (let i = 0; i <= 7; i++) lp.push([l + (i / 7 - 0.5) * -W * 0.13 + (z() - 0.5) * W * 0.035, -90 + (i / 7) * (H + 180)]);
  const linie = strich(lp, 3, 0); const id = 'k' + Math.floor(performance.now());
  const platte = (k: string, code: string) => { const d = el('div', 'platte ' + k); d.innerHTML = `<svg viewBox="-60 -60 ${W + 120} ${H + 120}" preserveAspectRatio="xMidYMid slice">${code}</svg>`; bogen.append(d); return d; };
  const flaeche = `${linie}L${W + 90} ${H + 90}L${W + 90} -90Z`;
  const mitButter = o.butter !== false;
  // Aussparungen: Ziffern und Titel sind aus Gelb herausgestellt, darum blitzt Papier, solange der Passer nicht stimmt
  const Y = mitButter ? platte('p-butter', `<mask id="${id}" maskUnits="userSpaceOnUse" x="-90" y="-90" width="${W + 180}" height="${H + 180}"><rect x="-90" y="-90" width="${W + 180}" height="${H + 180}" fill="#fff"/>${ziffern('fill="#000"')}${schrift('fill="#000"')}</mask><path d="${flaeche}" mask="url(#${id})"/>`) : null;
  const Rp = platte('p-rot', `<path d="${linie}" fill="none" stroke-width="${H * 0.017}" class="linie"/>`);
  const P = platte('p-petrol', `<g class="voll">${ziffern()}${schrift()}</g>
    <text x="${W * 0.048}" y="${ty + H * 0.062}" font-size="${Math.max(19, H * 0.031)}" class="kz">${zeile}</text>`);
  ui.wurzel.append(tafel); const platten = [Y, Rp, P].filter((x): x is HTMLDivElement => !!x);
  const versatz: Record<string, [number, number, number]> = { 'p-butter': [-19, 13, -0.5], 'p-rot': [15, -9, 0.55], 'p-petrol': [0, 0, 0] };
  const lage = (d: HTMLElement, t: number) => { const [x, y, w] = versatz[d.classList[1]]; const r = 0.1; const k = 1 - t * (1 - r); d.style.transform = `translate(${x * k * (H / 810)}px,${y * k * (H / 810)}px) rotate(${w * (1 - t)}deg)`; };
  platten.forEach((d) => { lage(d, ruhig ? 1 : 0); d.style.clipPath = 'inset(-10% -10% 105% -10%)'; });

  if (ruhig) bogen.style.transform = ''; else { ui.klang('papier'); await ui.bew.tween(0.5, (t) => { bogen.style.transform = `translateY(${(1 - t) * -104}%)`; }, K.raus); }
  const arbeit = o.waehrend?.();
  let eilig = false, weiter!: () => void; const klick = new Promise<void>((ok) => { weiter = ok; }); const frei = ui.sperre({ weiter: () => { eilig = true; weiter(); } });
  for (const d of platten) {
    if (eilig) { d.style.clipPath = ''; continue; }
    ui.klang('stempel', 0.6);
    await ui.bew.tween(ruhig ? 0.05 : 0.36, (t) => { d.style.clipPath = `inset(-10% -10% ${105 - t * 115}% -10%)`; }, K.sanft); d.style.clipPath = '';
    await ui.bew.warte(ruhig ? 0.35 : 0.2);
  }
  if (!ruhig) await ui.bew.tween(eilig ? 0.2 : 0.75, (t) => platten.forEach((d) => lage(d, t)), K.sanft);
  await Promise.all([arbeit, Promise.race([klick, ui.bew.warte(3.1)])]); frei();
  ui.klang('papier');
  await ui.bew.tween(ruhig ? 0.01 : 0.55, (t) => { bogen.style.transform = `translateY(${-t * 104}%) rotate(${-t * 1.6}deg)`; }, K.rein); tafel.remove();
}
