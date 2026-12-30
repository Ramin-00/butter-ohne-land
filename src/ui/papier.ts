import { wuerfel } from '../kern/bewegung';

/** Papier: Umrisse, Schatten, Korn. Alles entsteht deterministisch aus einer Saat. */
export type Kante = 'schnitt' | 'riss' | 'perforation' | 'zacken' | 'glatt';
export interface BlattForm { oben?: Kante; rechts?: Kante; unten?: Kante; links?: Kante; saat?: number; /** ungefähre Größe in px, bestimmt die Dichte */ b?: number; h?: number; tief?: number }

export const saatAus = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; };

/** Punkte einer Kante: Lauf 0..1 und Einzug in px */
function kante(art: Kante, laenge: number, saat: number, tief: number): [number, number][] {
  const z = wuerfel(saat); const p: [number, number][] = [];
  if (art === 'glatt') return [[0, 0], [1, 0]];
  if (art === 'schnitt') { const n = Math.max(2, Math.round(laenge / 190)); for (let i = 0; i <= n; i++) p.push([i / n, z() * 2.4]); return p; }
  if (art === 'riss') {
    const n = Math.max(10, Math.round(laenge / 7)); let lang = z(), ziel = z();
    for (let i = 0; i <= n; i++) { if (i % 7 === 0) ziel = z(); lang += (ziel - lang) * 0.3; const biss = z() > 0.94 ? z() * tief * 0.5 : 0; p.push([Math.min(1, Math.max(0, (i + (z() - 0.5) * 0.7) / n)), lang * tief + z() * tief * 0.28 + biss]); }
    p[0][0] = 0; p[n][0] = 1; return p;
  }
  if (art === 'zacken') { const n = Math.max(6, Math.round(laenge / 9)); for (let i = 0; i <= n; i++) { p.push([i / n, 0]); if (i < n) p.push([(i + 0.5) / n, 6 + z()]); } return p; }
  // Perforation: Stege und halbrunde Löcher
  const n = Math.max(4, Math.round(laenge / 13)); p.push([0, 0]);
  for (let i = 0; i < n; i++) { const a = i / n, w = 1 / n; for (const [t, d] of [[0.24, 0.6 * z()], [0.28, 2.6], [0.4, 4.6], [0.6, 4.6], [0.72, 2.6], [0.76, 0.6 * z()]]) p.push([a + w * t, d]); }
  p.push([1, 0]); return p;
}
const f = (x: number) => x.toFixed(2);
/** CSS polygon(), das mit dem Element mitwächst */
export function umriss(o: BlattForm = {}): string {
  const s = o.saat ?? 1, b = o.b ?? 400, h = o.h ?? 300, t = o.tief ?? 9;
  const O = kante(o.oben ?? 'schnitt', b, s + 11, t), R = kante(o.rechts ?? 'schnitt', h, s + 23, t), U = kante(o.unten ?? 'schnitt', b, s + 37, t), L = kante(o.links ?? 'schnitt', h, s + 51, t);
  return `polygon(${[
    ...O.map(([l, d]) => `${f(l * 100)}% ${f(d)}px`),
    ...R.map(([l, d]) => `calc(100% - ${f(d)}px) ${f(l * 100)}%`),
    ...U.reverse().map(([l, d]) => `${f(l * 100)}% calc(100% - ${f(d)}px)`),
    ...L.reverse().map(([l, d]) => `${f(d)}px ${f(l * 100)}%`),
  ].join(',')})`;
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, klasse = '', inhalt: string | Node | (Node | string)[] = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (klasse) e.className = klasse;
  if (Array.isArray(inhalt)) e.append(...inhalt); else if (inhalt !== '') e.append(inhalt);
  return e;
}
export function svg(code: string): SVGSVGElement { const d = document.createElement('div'); d.innerHTML = code.trim(); return d.firstElementChild as SVGSVGElement; }

export interface Blatt { wurzel: HTMLElement; inhalt: HTMLElement; form(o: BlattForm): void }
/** Ein Stück Papier: Rasterschatten, helle Risslippe, Fläche, Inhalt */
export function blatt(klasse: string, o: BlattForm = {}, tag: 'div' | 'button' | 'section' = 'div'): Blatt {
  const wurzel = el(tag, 'blatt ' + klasse); if (tag === 'button') (wurzel as HTMLButtonElement).type = 'button';
  const s = el('i', 'b-schatten'), k = el('i', 'b-kontur'), l = el('i', 'b-lippe'), p = el('i', 'b-papier'), inhalt = el(tag === 'button' ? 'span' : 'div', 'b-inhalt');
  for (const x of [s, k, l, p]) x.setAttribute('aria-hidden', 'true');
  wurzel.append(s, k, l, p, inhalt);
  const form = (g: BlattForm) => {
    const u = umriss(g); s.style.clipPath = k.style.clipPath = p.style.clipPath = u;
    const gerissen = [g.oben, g.rechts, g.unten, g.links].includes('riss');
    l.style.display = gerissen ? '' : 'none'; if (gerissen) l.style.clipPath = umriss({ ...g, tief: (g.tief ?? 9) * 0.62 });
  };
  form(o); return { wurzel, inhalt, form };
}

/** Korn und Abrieb einmal erzeugen und als CSS-Variablen bereitstellen */
let fertig = false;
export function werkstoffe() {
  if (fertig) return; fertig = true;
  const z = wuerfel(1976); const N = 256; const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!;
  // Papierfasern
  g.strokeStyle = 'rgba(20,60,70,.075)'; g.lineWidth = 0.6;
  for (let i = 0; i < 170; i++) { const x = z() * N, y = z() * N, w = (z() - 0.5) * 1.1, r = 2 + z() * 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(w) * r, y + Math.sin(w) * r, x + Math.cos(w + 0.15) * r * 1.6, y + Math.sin(w + 0.15) * r * 1.6); g.stroke(); }
  g.fillStyle = 'rgba(20,60,70,.09)'; for (let i = 0; i < 900; i++) g.fillRect(z() * N, z() * N, 1, 1);
  const s = document.documentElement.style; s.setProperty('--korn', `url(${c.toDataURL()})`);
  // Abrieb: Maske mit Fehlstellen im Farbauftrag
  g.clearRect(0, 0, N, N); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 520; i++) { const r = Math.pow(z(), 5) * 1.9 + 0.35; g.globalAlpha = 0.35 + z() * 0.6; g.beginPath(); g.ellipse(z() * N, z() * N, r, r * (0.5 + z() * 0.5), z() * 3, 0, 7); g.fill(); }
  s.setProperty('--abrieb', `url(${c.toDataURL()})`);
  // Raster, 26 Grad gedreht wäre nicht kachelbar: 45-Grad-Raster, dafür zwei Dichten
  const punkt = (r: number, k: number) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${k}' height='${k}'><g><circle cx='${k / 4}' cy='${k / 4}' r='${r}'/><circle cx='${k * 0.75}' cy='${k * 0.75}' r='${r}'/></g></svg>`)}")`;
  s.setProperty('--raster', punkt(1.32, 5)); s.setProperty('--raster-hell', punkt(0.8, 5)); s.setProperty('--raster-grob', punkt(3.85, 10));
}

/** Deutscher Satz: Anführungen, Gedankenstriche, geschützte Leerzeichen */
export function setzen(t: string): string {
  return t.replace(/(^|[\s(\[–])"/g, '$1„').replace(/"/g, '“').replace(/ - /g, ' – ').replace(/\.\.\./g, '…').replace(/'/g, '’')
    .replace(/ – /g, '\u00a0– ').replace(/(§§?|MS|Nr\.|Art\.|Abs\.|Rs\.|S\.|z\.|u\.|d\.|Nummer|Kapitän)\s(?=\S)/g, '$1\u00a0')
    .replace(/(\d)\s(?=(kg|g|km|Uhr|Stunden?|Pfund|Mark|DM|Pf|Prozent|Jahre?|sm|Liter|Stück|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b)/g, '$1\u00a0')
    .replace(/(\d\.)\s(?=(\d|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember))/g, '$1\u00a0');
}
