/**
 * Erzeugt src/daten/kueste.ts aus OpenStreetMap-Daten (© OpenStreetMap-Mitwirkende, ODbL 1.0).
 *   node werkstatt/karte/kueste.mjs <luebecker_bucht_kueste.geojson>
 * roh/trave.json, roh/dk.json: Overpass-Abfragen vom 30.12.2026
 *   (way/relation natural=water 53.88,10.78,53.975,10.99) und (way natural=coastline 54.55,11.0,54.80,11.75), out geom.
 * OSM zeigt den heutigen Stand; für eine Karte in diesem Maßstab ist das unerheblich.
 * Bewusste Verzerrungen: (1) Lupe über Travemünde, damit die Trave breit genug zum Zeichnen ist.
 * (2) Lolland ist hinter dem Papierriss gedreht und herangerückt (in Wahrheit gut 75 km von Travemünde).
 */
import { readFileSync, writeFileSync } from 'node:fs';
const geo = process.argv[2] ?? process.env.HOME + '/Documents/Geschichtswettbewerb/recherche/03-karten-orte-schiffe/dateien/luebecker_bucht_kueste.geojson';
const roh = (n) => JSON.parse(readFileSync(new URL('./roh/' + n, import.meta.url)));
const KM = 12.5, LON0 = 10.71, LAT0 = 53.925, X0 = -1.385, Z0 = 1.255;
const KARTE = { x0: -1.385, x1: 1.385, z0: -0.705, z1: 1.255 };   // Hauptblatt
const DK = { x0: -1.385, x1: 1.385, z0: -1.255, z1: -0.835 };     // Streifen hinter dem Riss
const km = ([lon, lat]) => [(lon - LON0) * 65.45, (lat - LAT0) * 111.3];
const MUND = km([10.8850, 53.9606]), R = 7, D = 2.1;
const lupe = ([x, y]) => { const dx = x - MUND[0], dy = y - MUND[1], r = Math.hypot(dx, dy); if (r > R || r === 0) return [x, y]; const t = r / R, f = ((D + 1) / (D * t + 1)); return [MUND[0] + dx * f, MUND[1] + dy * f]; };
const welt = (p) => { const [x, y] = lupe(km(p)); return [X0 + x / KM, Z0 - y / KM]; };

// --- Ketten aus Kanten: gemeinsame Kanten (Trave/Bucht/Wiek) heben sich auf
const kanten = new Map(); const s = (p) => p[0].toFixed(7) + ',' + p[1].toFixed(7);
const dazu = (l) => { for (let i = 1; i < l.length; i++) { const a = s(l[i - 1]), b = s(l[i]); if (a === b) continue; const k = a < b ? a + '|' + b : b + '|' + a; kanten.has(k) ? kanten.delete(k) : kanten.set(k, [a, b]); } };
const k = JSON.parse(readFileSync(geo));
for (const f of k.features) {
  if (f.properties.osm_id === 1988915) for (const l of f.geometry.coordinates) if (l.length > 3) dazu(l);
  if (f.properties.natural === 'coastline' && f.geometry.type === 'LineString' && Math.max(...f.geometry.coordinates.map((p) => p[0])) > 11.2) dazu(f.geometry.coordinates);
}
for (const e of roh('trave.json').elements) if ([9345768, 10765056, 282732].includes(e.id)) for (const m of e.members) if (m.role === 'outer') dazu(m.geometry.map((p) => [p.lon, p.lat]));
const ketten = (kn) => {
  const n = new Map(); for (const [a, b] of kn) { (n.get(a) ?? n.set(a, []).get(a)).push(b); (n.get(b) ?? n.set(b, []).get(b)).push(a); }
  const alle = []; const weg = new Set();
  const lauf = (a) => { const l = [a]; weg.add(a); for (;;) { const w = n.get(a).find((x) => !weg.has(x)); if (!w) break; l.push(w); weg.add(w); a = w; } return l.map((q) => q.split(',').map(Number)); };
  for (const [a, v] of n) if (v.length === 1 && !weg.has(a)) alle.push(lauf(a));
  for (const a of n.keys()) if (!weg.has(a)) alle.push(lauf(a));
  return alle.sort((a, b) => b.length - a.length);
};
let kueste = ketten(kanten.values())[0]; if (kueste[0][1] < 54.1) kueste.reverse();
const grenze = kueste.reduce((b, p, i) => { const d = Math.hypot(p[0] - 10.9035998, p[1] - 53.956994); return d < b[1] ? [i, d] : b; }, [0, 9])[0];

// Douglas-Peucker
const dp = (p, tol) => { if (p.length < 3) return p; let m = 0, j = 0; const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  for (let i = 1; i < p.length - 1; i++) { const t = Math.max(0, Math.min(1, ((p[i][0] - a[0]) * (b[0] - a[0]) + (p[i][1] - a[1]) * (b[1] - a[1])) / L / L)); const d = Math.hypot(p[i][0] - a[0] - t * (b[0] - a[0]), p[i][1] - a[1] - t * (b[1] - a[1])); if (d > m) { m = d; j = i; } }
  return m > tol ? [...dp(p.slice(0, j + 1), tol).slice(0, -1), ...dp(p.slice(j), tol)] : [a, b]; };
const west = dp(kueste.slice(0, grenze + 1).map(welt), 0.0035), ost = dp(kueste.slice(grenze).map(welt), 0.0035);
// Sutherland-Hodgman am Kartenrand
const schneide = (poly, r) => { const seiten = [[0, r.x0, 1], [0, r.x1, -1], [1, r.z0, 1], [1, r.z1, -1]];
  for (const [ax, w, v] of seiten) { const aus = []; poly.forEach((q, i) => { const p = poly[(i + poly.length - 1) % poly.length]; const dq = (q[ax] - w) * v, dp_ = (p[ax] - w) * v; if (dq >= 0 !== dp_ >= 0) { const t = dp_ / (dp_ - dq); aus.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } if (dq >= 0) aus.push(q); }); poly = aus; } return poly; };
const land = schneide([...west, ...ost.slice(1), [3, ost.at(-1)[1]], [3, 3], [-3, 3], [-3, -3], [west[0][0], -3]], KARTE);

// --- Lolland: Kette bilden, um Rødbyhavn drehen, heranrücken
const dkK = new Map(); kanten.clear(); for (const e of roh('dk.json').elements) dazu(e.geometry.map((p) => [p.lon, p.lat]));
const lolland = ketten(kanten.values()).filter((l) => l.length > 300).map((l) => l);
const ROEDBY = km([11.3475, 54.6512]), W = (24 * Math.PI) / 180;
const dk = ([lon, lat]) => { const [x, y] = km([lon, lat]); const dx = x - ROEDBY[0], dy = y - ROEDBY[1]; return [0.36 + (dx * Math.cos(W) - dy * Math.sin(W)) / KM, -1.015 - (dx * Math.sin(W) + dy * Math.cos(W)) / KM]; };
console.log('Ketten DK', lolland.map((l) => [l.length, l[0], l.at(-1)].join(' ')).slice(0, 4));
let l0 = lolland[0]; if (l0[0][0] > l0.at(-1)[0]) l0 = l0.slice().reverse();
const dkP = dp(l0.map(dk), 0.004);
const daenemark = schneide([...dkP, [3, dkP.at(-1)[1]], [3, -3], [-3, -3], [-3, dkP[0][1]]], DK);

const orte = { travemuende: [10.8715, 53.9640], leuchtturm: [10.8812, 53.9622], anleger: [10.8790, 53.9594], passat: [10.8845, 53.9572], priwall: [10.8930, 53.9520], maritim: [10.8800, 53.9627], niendorf: [10.8130, 53.9905], niendorfHafen: [10.8105, 53.9935], timmendorf: [10.7800, 53.9930], scharbeutz: [10.7430, 54.0250], neustadt: [10.8130, 54.1080], pelzerhaken: [10.8720, 54.0900], groemitz: [10.9500, 54.1480], hermannshoehe: [10.8640, 53.9880], boltenhagen: [11.2050, 53.9870], poetenitz: [10.9500, 53.9450], brodten: [10.8560, 53.9780], muendung: [10.8905, 53.9650], fahrwasser1: [10.8822, 53.9594], fahrwasser2: [10.8860, 53.9615], steilA: [10.8400, 53.9925], steilB: [10.8870, 53.9760], haffkrug: [10.7480, 54.0500], sierksdorf: [10.7650, 54.0700] };
const r3 = (p) => '[' + p.map((v) => +v.toFixed(4)).join(',') + ']';
const ts = `// ERZEUGT von werkstatt/karte/kueste.mjs. Nicht von Hand ändern.
// Küstenlinie © OpenStreetMap-Mitwirkende, Open Database License (ODbL) 1.0, https://www.openstreetmap.org/copyright
// Maßstab 1 Einheit = ${KM} km. Travemünde ist unter einer Lupe vergrößert; Lolland liegt gedreht hinter dem Papierriss (stilisiert).
type P = [number, number];
export const EINHEIT_KM = ${KM};
export const KARTE = ${JSON.stringify(KARTE)};
export const DK_BLATT = ${JSON.stringify(DK)};
/** Ufer der Bundesrepublik (Nord nach Süd, mit Trave) und der DDR (ab Priwall ostwärts) */
export const UFER_WEST: P[] = [${west.map(r3)}];
export const UFER_OST: P[] = [${ost.map(r3)}];
/** geschlossenes Landpolygon, am Kartenrand beschnitten */
export const LAND: P[] = [${land.map(r3)}];
export const LOLLAND: P[] = [${daenemark.map(r3)}];
export const LOLLAND_UFER: P[] = [${dkP.filter((p) => p[0] > -1.6 && p[0] < 1.6).map(r3)}];
export const ORTE = {
${Object.entries(orte).map(([n, p]) => `  ${n}: ${r3(welt(p))} as P,`).join('\n')}
  roedby: ${r3(dk([11.3475, 54.6512]))} as P,
};
`;
writeFileSync(new URL('../../src/daten/kueste.ts', import.meta.url), ts);
console.log({ west: west.length, ost: ost.length, land: land.length, dk: daenemark.length, bytes: ts.length });
// Kontrollbild
const pfad = (p) => p.map((q) => q.map((v) => v.toFixed(4)).join(',')).join(' ');
writeFileSync(process.env.SVG ?? '/dev/null', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.5 -1.35 3 2.7" width="1400"><rect x="-1.385" y="-1.255" width="2.77" height="2.51" fill="#9cc"/><g fill="#eed" stroke="#033" stroke-width=".003"><polygon points="${pfad(land)}"/><polygon points="${pfad(daenemark)}"/></g>${Object.entries(orte).map(([n, p]) => { const q = welt(p); return `<circle cx="${q[0]}" cy="${q[1]}" r=".006" fill="red"/><text x="${q[0]}" y="${q[1]}" font-size=".03">${n}</text>`; }).join('')}</svg>`);
