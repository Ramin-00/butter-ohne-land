import { CanvasTexture, LinearMipmapLinearFilter, NoColorSpace } from 'three';
import type { Jahr, WarenId } from '../../daten/typen';
import { LAND, LOLLAND, ORTE, UFER_WEST } from '../../daten/kueste';
import { wuerfel } from '../../kern/bewegung';
import { X0, X1, Z0, Z1, RISS, holeFeld, type P } from './feld';

/** Auf diesen Leinwänden gilt: rgb = Deckung der Platten P,Y,R. Schwarz ist also blankes Papier. */
export const deck = (p: number, y = 0, r = 0) => `rgb(${Math.round(p * 255)},${Math.round(y * 255)},${Math.round(r * 255)})`;
const HOF = deck(0, 1, 0);
export const PAPIER = deck(0), PETROL = deck(1), ROT = deck(0, 0, 1), GELB = deck(0, 1, 0);
export const SCHRIFT = { titel: 'Caprasimo', text: 'Jost Variable', amt: 'Courier Prime', hand: 'Playwrite DE Grund' };
export const schriftenLaden = () => Promise.all([`40px "${SCHRIFT.titel}"`, `500 40px "${SCHRIFT.text}"`, `italic 500 40px "${SCHRIFT.text}"`, `40px "${SCHRIFT.amt}"`, `700 40px "${SCHRIFT.amt}"`, `40px "${SCHRIFT.hand}"`].map((f) => document.fonts.load(f, 'ÄÖÜäöüßø0123'))).then(() => undefined).catch(() => undefined);

export function leinwand(b: number, h: number, grund = PAPIER): CanvasRenderingContext2D { const c = document.createElement('canvas'); c.width = b; c.height = h; const g = c.getContext('2d')!; g.fillStyle = grund; g.fillRect(0, 0, b, h); return g; }
export function alsTextur(g: CanvasRenderingContext2D) { const t = new CanvasTexture(g.canvas); t.colorSpace = NoColorSpace; t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; return t; }

const B = 2800, H = Math.round((B * (Z1 - Z0)) / (X1 - X0)), M = B / (X1 - X0);
const zu = (g: CanvasRenderingContext2D) => { g.setTransform(M, 0, 0, M, -X0 * M, -Z0 * M); };
export function text(g: CanvasRenderingContext2D, t: string, x: number, z: number, o: { gr: number; art?: keyof typeof SCHRIFT; schraeg?: boolean; dreh?: number; sperr?: number; mitte?: boolean; farbe?: string; hof?: string; dick?: number }) {
  // Schriftgrößen in Welteinheiten sind zu klein für die Canvas; darum in Pixeln setzen
  const tr = g.getTransform(), m = tr.a; g.save(); g.setTransform(1, 0, 0, 1, x * m + tr.e, z * m + tr.f); g.rotate(o.dreh ?? 0);
  g.font = `${o.schraeg ? 'italic ' : ''}${o.art && o.art !== 'text' ? (o.dick ?? 400) : (o.dick ?? 500)} ${o.gr * m}px "${SCHRIFT[o.art ?? 'text']}"`; g.letterSpacing = `${(o.sperr ?? 0) * o.gr * m}px`; g.textAlign = o.mitte ? 'center' : 'left'; g.textBaseline = 'middle';
  if (o.hof) { g.strokeStyle = o.hof; g.lineWidth = o.gr * m * 0.36; g.lineJoin = 'round'; g.strokeText(t, 0, 0); }
  g.fillStyle = o.farbe ?? PETROL; g.fillText(t, 0, 0); g.restore();
}
/** Text entlang eines Bogens (Meeresnamen) */
function bogentext(g: CanvasRenderingContext2D, t: string, pts: P[], gr: number, sperr: number, farbe: string) {
  const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const m = g.getTransform().a; g.save(); g.font = `italic 600 ${gr * m}px "${SCHRIFT.text}"`; const br = [...t].map((c) => g.measureText(c).width / m + sperr * gr); g.restore();
  let x = (s[s.length - 1] - br.reduce((a, b) => a + b, 0)) / 2;
  [...t].forEach((c, i) => { const z = x + br[i] / 2; let k = 0; while (k < s.length - 2 && s[k + 1] < z) k++; const f = (z - s[k]) / (s[k + 1] - s[k]); const a = pts[k], b = pts[k + 1]; text(g, c, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, { gr, schraeg: true, mitte: true, farbe, hof: HOF, dick: 600, dreh: Math.atan2(b[1] - a[1], b[0] - a[0]) }); x += br[i]; });
}
const pfad = (g: CanvasRenderingContext2D, p: P[], zu_ = true) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); if (zu_) g.closePath(); };
const kurve = (a: P, b: P, h: number, n = 24): P[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), w = Math.sin(t * Math.PI) * h, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / l) * w, a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / l) * w]; });

/** Schrift im Wasser: rot-Kanal = ausgespart. Jahr entscheidet über DDR/Mecklenburg. */
export function schriftSee(jahr: Jahr) {
  const g = leinwand(B, H); zu(g); const w = PETROL;
  bogentext(g, 'LÜBECKER BUCHT', kurve([jahr >= 1985 ? 0.09 : -0.02, 0.25], [1.27, -0.22], -0.05), 0.092, 0.42, w);
  bogentext(g, 'Neustädter Bucht', kurve([-0.90, 0.03], [-0.36, -0.13], 0.03), 0.054, 0.05, w);
  if (jahr <= 1985) bogentext(g, 'Küstengewässer der DDR', kurve([0.10, 0.425], [1.00, 0.335], 0.0), 0.048, 0.10, w);
  // Papierriss
  const m = (RISS[0] + RISS[1]) / 2; text(g, 'hier fehlt ein Stück Meer', 0.80, m, { gr: 0.052, art: 'hand', mitte: true, dreh: -0.012 });
  return alsTextur(g);
}
/** Land von oben: Schraffen quer zum Ufer, Felder, Wälder, Orte */
export function landDruck(jahr: Jahr) {
  const g = leinwand(B, H); zu(g); const z = wuerfel(11), f = holeFeld(); g.lineCap = 'round';
  const innen = (x: number, y: number) => -f.lies(f.ufer, x, y);
  const ddr = (x: number, y: number) => y > RISS[0] && f.lies(f.ddr, x, y) < f.lies(f.west, x, y) && x > -0.36;
  // Lehmann'sche Schraffen: kurze Striche den Hang hinab, dicht am Ufer
  g.strokeStyle = PETROL;
  for (let i = 0; i < 9000; i++) { const x = X0 + z() * (X1 - X0), y = Z0 + z() * (Z1 - Z0), d = innen(x, y); if (d < 0.004 || d > 0.05) continue; const e = 0.012; const gx = innen(x + e, y) - innen(x - e, y), gy = innen(x, y + e) - innen(x, y - e), n = Math.hypot(gx, gy) || 1; const l = 0.018 * (1 - d / 0.07); g.lineWidth = 0.0026 * (1 - d / 0.06); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (gx / n) * l, y + (gy / n) * l); g.stroke(); }
  // Felder: kleine Gruppen paralleler Furchen
  for (let i = 0; i < 150; i++) { const x = X0 + z() * (X1 - X0), y = Z0 + z() * (Z1 - Z0); if (innen(x, y) < 0.10) continue; const a = z() * 3.14, n = 3 + ((z() * 4) | 0), l = 0.02 + z() * 0.022, ost = ddr(x, y); g.lineWidth = 0.0019; for (let k = 0; k < n; k++) { const o = (k - n / 2) * 0.0085, cx = x - Math.sin(a) * o, cy = y + Math.cos(a) * o; if (ost && k % 2) continue; g.beginPath(); g.moveTo(cx - Math.cos(a) * l, cy - Math.sin(a) * l); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); g.stroke(); } }
  // Wald: Laubbaumsignaturen
  for (let i = 0; i < 26; i++) { const x = X0 + z() * (X1 - X0), y = Z0 + z() * (Z1 - Z0); if (innen(x, y) < 0.13) continue; for (let k = 0; k < 7; k++) { const px = x + (z() - 0.5) * 0.10, py = y + (z() - 0.5) * 0.06; g.fillStyle = PAPIER; g.beginPath(); g.arc(px, py, 0.0085, 0, 7); g.fill(); g.lineWidth = 0.0022; g.stroke(); g.fillStyle = PETROL; g.beginPath(); g.arc(px + 0.002, py + 0.001, 0.0065, -0.9, 2.2); g.fill(); } }
  // Straßen
  const weg = (p: P[]) => { pfad(g, p, false); g.lineJoin = 'round'; g.lineWidth = 0.011; g.strokeStyle = PETROL; g.stroke(); pfad(g, p, false); g.lineWidth = 0.0065; g.strokeStyle = PAPIER; g.stroke(); };
  weg([[-0.62, 0.92], [-0.74, 0.76], [-0.86, 0.70], [-0.95, 0.72], [-1.10, 0.55], [-1.17, 0.35], [-1.19, 0.12], [-1.10, -0.10], [-0.98, -0.24], [-0.90, -0.37], [-0.78, -0.45], [-0.5, -0.60], [-0.44, -0.72]]); weg([[-0.62, 0.92], [-0.78, 1.06], [-0.92, 1.27]]); weg([[-1.17, 0.35], [-1.40, 0.42]]);
  // Innerdeutsche Grenze auf dem Priwall
  const gr = UFER_WEST[UFER_WEST.length - 1]; if (jahr <= 1985) { g.strokeStyle = ROT; g.lineWidth = 0.007; g.setLineDash([0.022, 0.012, 0.004, 0.012]); pfad(g, [[gr[0], gr[1]], [gr[0] - 0.015, gr[1] + 0.06], [gr[0] + 0.05, gr[1] + 0.13]], false); g.stroke(); g.setLineDash([]); }
  // Uferkontur
  g.strokeStyle = PETROL; g.lineWidth = 0.004; pfad(g, LAND); g.stroke(); pfad(g, LOLLAND); g.stroke();
  // Orte
  const ort = (n: string, p: P, dx: number, dz: number, gr_ = 0.036, art: 'text' | 'titel' = 'text', dreh = 0) => { text(g, n, p[0] + dx, p[1] + dz, { gr: gr_, art, hof: PAPIER, dreh, dick: art === 'text' ? 700 : 400 }); };
  ort('Travemünde', ORTE.travemuende, -0.655, 0.02, 0.080, 'titel'); ort('Niendorf', ORTE.niendorf, -0.15, 0.105, 0.060, 'titel');
  ort('Priwall', ORTE.priwall, 0.125, -0.02, 0.056);
  ort('Neustadt', ORTE.neustadt, -0.14, -0.115, 0.060);
  if (jahr <= 1985) text(g, 'DDR', 0.55, 0.76, { gr: 0.17, art: 'text', dick: 700, sperr: 0.45, mitte: true, dreh: -0.10, hof: PAPIER }); else text(g, 'MECKLENBURG', 0.60, 0.74, { gr: 0.075, dick: 600, sperr: 0.35, mitte: true, dreh: -0.10, hof: PAPIER });
  text(g, 'BUNDESREPUBLIK', -1.33, 1.10, { gr: 0.046, sperr: 0.16, dick: 600, hof: PAPIER }); text(g, 'DEUTSCHLAND', -1.33, 1.165, { gr: 0.046, sperr: 0.16, dick: 600, hof: PAPIER });
  text(g, 'Rødby', ORTE.roedby[0] + 0.10, ORTE.roedby[1] - 0.085, { gr: 0.066, art: 'titel', hof: PAPIER }); text(g, 'DÄNEMARK · Lolland', 0.44, -1.200, { gr: 0.048, sperr: 0.08, dick: 600, hof: PAPIER });
  // Kartusche
  g.save(); g.fillStyle = PAPIER; g.strokeStyle = PETROL; g.lineWidth = 0.005; const kx = 0.53, kz = 0.93, kb = 0.82, kh = 0.295; g.fillRect(kx, kz, kb, kh); g.strokeRect(kx, kz, kb, kh); g.lineWidth = 0.0018; g.strokeRect(kx + 0.011, kz + 0.011, kb - 0.022, kh - 0.022); g.restore();
  text(g, 'Lübecker Bucht', kx + kb / 2, kz + 0.070, { gr: 0.088, art: 'titel', mitte: true }); text(g, `Kurskarte M.S. Goldbutt · ${jahr}`, kx + kb / 2, kz + 0.138, { gr: 0.042, dick: 600, mitte: true });
  // Maßstabsbalken: 5 km = 0.4 Einheiten
  const l = 0.8 / 2; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? PAPIER : PETROL; g.strokeStyle = PETROL; g.lineWidth = 0.002; g.fillRect(kx + 0.14 + (i * l) / 4, kz + 0.180, l / 4, 0.012); g.strokeRect(kx + 0.14 + (i * l) / 4, kz + 0.180, l / 4, 0.012); } text(g, '5 km', kx + 0.57, kz + 0.186, { gr: 0.036, dick: 600 }); text(g, 'Karte: © OpenStreetMap-Mitwirkende (ODbL)', kx + kb / 2, kz + 0.240, { gr: 0.034, dick: 600, mitte: true });
  // Kaffeering
  g.save(); g.translate(-1.12, -0.44); for (let i = 0; i < 260; i++) { const a = (i / 260) * 6.283; if (z() < 0.16) continue; g.strokeStyle = PETROL; g.lineWidth = 0.0018 + z() * 0.003; const r = 0.104 + z() * 0.006; g.beginPath(); g.arc(0, 0, r, a, a + 0.03); g.stroke(); } g.restore();
  return alsTextur(g);
}
/** Kartenrand mit Gradteilung */
export function bogenDruck(rand: number) {
  const b = X1 - X0 + rand * 2, h = Z1 - Z0 + rand * 2, m = 1024 / b * 2, g = leinwand(2048, Math.round(h * m)); g.setTransform(m, 0, 0, m, -(X0 - rand) * m, -(Z0 - rand) * m);
  const a = 0.016, c = 0.020; g.strokeStyle = PETROL; g.lineWidth = 0.004; g.strokeRect(X0 - a - c, Z0 - a - c, X1 - X0 + 2 * (a + c), Z1 - Z0 + 2 * (a + c)); g.strokeRect(X0 - a, Z0 - a, X1 - X0 + 2 * a, Z1 - Z0 + 2 * a);
  g.fillStyle = PETROL; const s = 0.115; for (let i = 0; X0 + i * s < X1; i += 2) { const w = Math.min(s, X1 - X0 - i * s); g.fillRect(X0 + i * s, Z0 - a - c, w, c); g.fillRect(X0 + i * s, Z1 + a, w, c); } for (let i = 0; Z0 + i * s < Z1; i += 2) { const w = Math.min(s, Z1 - Z0 - i * s); g.fillRect(X0 - a - c, Z0 + i * s, c, w); g.fillRect(X1 + a, Z0 + i * s, c, w); }
  text(g, 'Lage der Grenzen schematisch · Travemünde vergrößert, Lolland herangerückt', X0, Z0 - a - c - 0.026, { gr: 0.032 });
  return alsTextur(g);
}

// ---------- Warensilhouetten ----------
type Z = (g: CanvasRenderingContext2D) => void;
const R = (x: number, y: number, b: number, h: number): Z => (g) => g.fillRect(x, y, b, h);
/** gezeichnet in einem Kasten von -1..1 (y nach unten), Füllfarbe = Körper, Strich = Aussparung */
export const SILHOUETTE: Record<WarenId, Z> = {
  butter: (g) => { g.beginPath(); g.moveTo(-0.95, -0.12); g.lineTo(-0.55, -0.5); g.lineTo(0.95, -0.5); g.lineTo(0.95, 0.18); g.lineTo(0.6, 0.55); g.lineTo(-0.95, 0.55); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-0.95, -0.12); g.lineTo(0.6, -0.12); g.lineTo(0.95, -0.5); g.moveTo(0.6, -0.12); g.lineTo(0.6, 0.55); g.moveTo(-0.18, -0.12); g.lineTo(-0.18, 0.55); g.stroke(); },
  kaese: (g) => { g.beginPath(); g.moveTo(-0.95, 0.1); g.lineTo(0.7, -0.6); g.quadraticCurveTo(1, -0.35, 0.95, 0); g.lineTo(0.95, 0.55); g.lineTo(-0.95, 0.55); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-0.95, 0.1); g.lineTo(0.95, 0.0); g.stroke(); for (const [x, y, r] of [[-0.35, 0.33, 0.11], [0.2, 0.24, 0.09], [0.6, 0.36, 0.12]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } },
  fleisch: (g) => { g.beginPath(); g.ellipse(-0.1, 0, 0.72, 0.42, -0.25, 0, 7); g.fill(); g.fillRect(0.5, -0.32, 0.36, 0.14); g.beginPath(); g.arc(0.9, -0.33, 0.11, 0, 7); g.arc(0.88, -0.17, 0.11, 0, 7); g.fill(); g.beginPath(); g.ellipse(-0.35, 0.06, 0.2, 0.26, -0.25, 0, 7); g.stroke(); },
  kaffee: (g) => { g.beginPath(); g.moveTo(-0.5, -0.6); g.lineTo(0.5, -0.6); g.lineTo(0.58, 0.85); g.lineTo(-0.58, 0.85); g.closePath(); g.fill(); g.fillRect(-0.42, -0.9, 0.84, 0.2); g.beginPath(); g.ellipse(0, 0.15, 0.22, 0.32, 0.5, 0, 7); g.moveTo(-0.13, 0.42); g.quadraticCurveTo(0.1, 0.15, 0.13, -0.12); g.stroke(); },
  tee: (g) => { R(-0.55, -0.35, 1.1, 1.1)(g); g.fillRect(-0.4, -0.65, 0.8, 0.24); g.beginPath(); g.moveTo(0, 0.55); g.quadraticCurveTo(-0.38, 0.2, 0, -0.18); g.quadraticCurveTo(0.38, 0.2, 0, 0.55); g.lineTo(0, 0.05); g.stroke(); },
  zigaretten: (g) => { R(-0.98, -0.32, 1.96, 0.64)(g); g.beginPath(); for (let i = 1; i < 5; i++) { g.moveTo(-0.98 + i * 0.392, -0.32); g.lineTo(-0.98 + i * 0.392, 0.32); } g.moveTo(-0.98, -0.1); g.lineTo(0.98, -0.1); g.stroke(); },
  schnaps: (g) => { g.fillRect(-0.14, -0.98, 0.28, 0.5); g.beginPath(); g.moveTo(-0.14, -0.55); g.quadraticCurveTo(-0.42, -0.42, -0.42, -0.1); g.lineTo(-0.42, 0.95); g.lineTo(0.42, 0.95); g.lineTo(0.42, -0.1); g.quadraticCurveTo(0.42, -0.42, 0.14, -0.55); g.fill(); g.strokeRect(-0.28, 0.12, 0.56, 0.46); },
  wein: (g) => { g.fillRect(-0.12, -0.98, 0.24, 0.7); g.beginPath(); g.moveTo(-0.12, -0.45); g.quadraticCurveTo(-0.34, -0.2, -0.34, 0.1); g.lineTo(-0.34, 0.95); g.lineTo(0.34, 0.95); g.lineTo(0.34, 0.1); g.quadraticCurveTo(0.34, -0.2, 0.12, -0.45); g.fill(); g.beginPath(); g.moveTo(-0.34, 0.3); g.lineTo(0.34, 0.3); g.moveTo(-0.34, 0.68); g.lineTo(0.34, 0.68); g.stroke(); },
  parfuem: (g) => { R(-0.55, -0.15, 1.1, 0.95)(g); g.fillRect(-0.16, -0.4, 0.32, 0.3); g.beginPath(); g.arc(0, -0.58, 0.26, 0, 7); g.fill(); g.strokeRect(-0.3, 0.12, 0.6, 0.4); },
  schokolade: (g) => { R(-0.95, -0.42, 1.9, 0.84)(g); g.beginPath(); for (let i = 1; i < 5; i++) { g.moveTo(-0.95 + i * 0.38, -0.42); g.lineTo(-0.95 + i * 0.38, 0.42); } g.moveTo(-0.95, 0); g.lineTo(0.95, 0); g.stroke(); },
};
/** Boden eines offenen Fachs: Butterfläche, Silhouette, Menge */
export function fachDruck(ware: WarenId, menge: string, stueck: number, b: number, t: number) {
  const m = 1100, g = leinwand(Math.round(b * m), Math.round(t * m), GELB), w = g.canvas.width, h = g.canvas.height; const zeile = Math.min(h * 0.35, 64), platz = h - zeile * 1.55; // unten bleibt Luft: Vom Tresen aus verdeckt die Fachkante den Rand
   const n = Math.min(stueck, 3), s = Math.min((w / (1 + (n - 1) * 0.55)) * 0.46, platz * 0.46);
  for (let i = 0; i < n; i++) { g.save(); g.translate(w / 2 + (i - (n - 1) / 2) * s * 1.1, platz * 0.53); g.scale(s, s); g.fillStyle = PETROL; g.strokeStyle = GELB; g.lineWidth = 0.075; if (n > 1) { g.save(); g.lineWidth = 0.16; g.restore(); } SILHOUETTE[ware](g); g.restore(); }
  g.fillStyle = PETROL; g.textAlign = 'center'; g.textBaseline = 'middle'; let gr = zeile; do { g.font = `700 ${gr}px "${SCHRIFT.text}"`; gr -= 1; } while (g.measureText(menge).width > w * 0.84 && gr > 12); g.fillText(menge, w / 2, h - zeile * 1.06);
  return alsTextur(g);
}
