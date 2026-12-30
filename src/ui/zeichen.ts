import { wuerfel } from '../kern/bewegung';
/** Handgezeichnete Zeichen. Jede Linie wird aus Punkten mit ruhiger Hand gezogen. */
type P = [number, number];
export function strich(p: P[], saat = 1, zittern = 0.7): string {
  const z = wuerfel(saat); const q = p.map(([x, y]) => [x + (z() - 0.5) * 2 * zittern, y + (z() - 0.5) * 2 * zittern] as P);
  let d = `M${q[0][0].toFixed(1)} ${q[0][1].toFixed(1)}`;
  for (let i = 0; i < q.length - 1; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], e = q[Math.min(q.length - 1, i + 2)];
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; }
  return d;
}
/** Kreide: heller Strich auf dunkler Kontur, damit er auf jedem Grund steht */
const kreide = (d: string, w = 2.6) => `<path d="${d}" class="kr-grund" stroke-width="${w + 4}"/><path d="${d}" class="kr" stroke-width="${w}"/>`;

export function maus(art: 'klick' | 'ziehen' | 'maus'): string {
  const k = strich([[14, 24], [14, 12], [24, 5], [34, 12], [34, 24], [34, 38], [24, 46], [14, 38], [14, 23]], 4, 0.5);
  const teil = strich([[14, 22], [24, 23.5], [34, 22]], 5, 0.4) + strich([[24, 6], [24, 23]], 6, 0.3);
  const taste = art === 'maus' ? '' : `<path class="kr-voll" d="M15.5 21 C15 12 18 8 22.6 7 L22.6 21.6Z"/>`;
  const extra = art === 'ziehen' ? kreide(strich([[43, 27], [54, 25], [68, 27]], 9) + strich([[61, 20], [69, 27], [61, 34]], 10)) : art === 'klick' ? kreide(strich([[8, 12], [3, 8]], 7, 0.3) + strich([[11, 5], [8, -1]], 8, 0.3) + strich([[7, 20], [1, 20]], 9, 0.3), 2.2) : '';
  const b = art === 'ziehen' ? 74 : 40;
  return `<svg class="zeichen" viewBox="-3 -4 ${b + 3} 54" style="width:${((b + 3) / 54 * 1.9).toFixed(2)}em;height:1.9em" aria-hidden="true">${kreide(k)}${taste}${kreide(teil, 2)}${extra}</svg>`;
}
export function taste(name: string): string {
  const b = Math.max(34, name.length * 11 + 20);
  const k = strich([[5, 6], [b / 2, 4], [b - 5, 6], [b - 3, 20], [b - 5, 35], [b / 2, 36.5], [5, 35], [3.5, 20], [5, 5]], name.length + 3, 0.5) + strich([[8, 42], [b / 2, 43], [b - 7, 41]], 8, 0.5);
  return `<svg class="zeichen" viewBox="0 0 ${b} 47" style="width:${(b / 47 * 1.65).toFixed(2)}em;height:1.65em" aria-hidden="true">${kreide(k, 2.2)}<text x="${b / 2}" y="26" text-anchor="middle" class="kr-text">${name}</text></svg>`;
}
/** Bogenpfeil von a nach b in Bildschirmkoordinaten */
export function pfeil(a: P, b: P): string {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, h = Math.min(70, l * 0.2) * (dx > 0 ? 1 : -1);
  const m = (t: number, k: number): P => [a[0] + dx * t + nx * h * k, a[1] + dy * t + ny * h * k];
  const w = Math.atan2(b[1] - m(0.75, 0.75)[1], b[0] - m(0.75, 0.75)[0]);
  const s = (g: number): P => [b[0] - Math.cos(w + g) * 17, b[1] - Math.sin(w + g) * 17];
  return kreide(strich([a, m(0.25, 0.75), m(0.5, 1), m(0.75, 0.75), b], 3, 1.5), 3) + kreide(strich([s(0.55), b, s(-0.5)], 5, 0.6), 3);
}
/** Bleistiftkringel um ein Rechteck, etwas mehr als eine Umdrehung */
export function kringel(b: number, h: number): string {
  const p: P[] = []; const n = 17, z = wuerfel(12);
  for (let i = 0; i <= n; i++) { const w = -2.5 + (i / n) * 6.75, r = 1 + (i / n) * 0.035; const e = 0.62;
    const c = Math.cos(w), s = Math.sin(w); p.push([b / 2 + Math.sign(c) * Math.pow(Math.abs(c), e) * (b / 2 - 5) * r + (z() - 0.5) * 3, h / 2 + Math.sign(s) * Math.pow(Math.abs(s), e) * (h / 2 - 5) * r + (z() - 0.5) * 2]); }
  return strich(p, 2, 0.5);
}
export const lautsprecher = `<svg viewBox="0 0 54 46" class="lautsprecher" aria-hidden="true"><path d="M4 17 L15 16 L35 4 L36 42 L15 30 L5 30Z" fill="currentColor"/><path d="${strich([[41, 15], [44, 23], [41, 31]], 3, 0.4)}${strich([[47, 9], [52, 23], [47, 37]], 4, 0.4)}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
