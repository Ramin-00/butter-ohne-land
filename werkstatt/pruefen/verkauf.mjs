// Spielt eine ganze Schicht mit echten Mausbewegungen.
// node werkstatt/pruefen/verkauf.mjs [jahr=1976] [b=1440] [h=810] [zusatz=""] [tastatur]
import { chromium } from 'playwright';
const [, , jahr = '1976', b = '1440', h = '810', zusatz = '', art = 'maus'] = process.argv;
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const s = await br.newPage({ viewport: { width: +b, height: +h } }); const fehler = [];
s.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text().slice(0, 300)); }); s.on('pageerror', (e) => fehler.push(e.message + ' ' + (e.stack ?? '').slice(0, 400)));
await s.addInitScript(() => { new MutationObserver(() => document.querySelector('vite-error-overlay')?.remove()).observe(document, { childList: true, subtree: true }); });
await s.routeWebSocket(/.*/, () => {}); // fremde Teams speichern: kein Neuladen mitten in der Schicht
let n = 0; const bild = async (name) => { await s.screenshot({ path: `werkstatt/bilder/verkauf-${jahr}${b === '1440' ? '' : '-' + b}-${String(++n).padStart(2, '0')}-${name}.png` }); };
const P = () => s.evaluate(() => window.__szene?.tablett && window.__szene.o ? window.__szene.pruef() : null);
const bis = async (fn, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const p = await P(); if (p && fn(p)) return p; await s.waitForTimeout(80); } console.log('ZEIT ABGELAUFEN', fn.toString()); return P(); };
const zieh = async (von, nach, unterwegs) => { await s.mouse.move(...von, { steps: 6 }); await s.waitForTimeout(90); await s.mouse.down(); await s.mouse.move((von[0] + nach[0]) / 2, Math.min(von[1], nach[1]) - 40, { steps: 9 }); if (unterwegs) await bild(unterwegs); await s.mouse.move(...nach, { steps: 9 }); await s.waitForTimeout(60); await s.mouse.up(); };
await s.goto(`http://localhost:5199/?szene=verkauf&jahr=${jahr}${zusatz}`);
await s.waitForFunction(() => window.__szene?.o, null, { timeout: 30000 }); await s.waitForTimeout(1500); await bild('zu');
await s.waitForFunction(() => window.__szene.raum.laden.wert > 0.35); await bild('rolladen'); await bis((p) => p.offen); await s.waitForTimeout(500); await bild('offen');
const taste = art === 'tastatur'; let runde = 0, wegGesehen = false;
const TASTE = { butter: '1', kaese: '2', fleisch: '3', kaffee: '4', tee: '5', zigaretten: '6', schnaps: '7', wein: '8', parfuem: '9', schokolade: '0' };
const rufen = async (p) => { if (taste) { await s.keyboard.press('Space'); } else { await s.mouse.move(...p.mikro, { steps: 6 }); await s.mouse.down(); await s.waitForTimeout(120); await s.mouse.up(); } };
for (let t = 0; t < 60; t++) {
  let p = await P(); if (p.fertig) break;
  if (p.stille > 0) { await s.waitForTimeout(2600); await bild('leer'); await rufen(await P()); await s.waitForTimeout(1500); await bild('leer-nochmal'); await bis((q) => q.stille === 0 || q.fertig); continue; }
  if (p.uebrig && p.schlange < (runde ? 3 : 1)) { await rufen(p); if (runde === 0) { await s.waitForTimeout(1300); await bild('treppe'); } await s.waitForTimeout(400); p = await bis((q) => q.vorn || q.stille > 0 || q.fertig || q.ruft === 0); if (!p.vorn && !(p.schlange >= 1 && !p.uebrig)) continue; }
  p = await bis((q) => q.fertig || q.stille > 0 || (q.vorn && !q.kassiert) || (!q.schlange && q.uebrig > 0) || (!q.schlange && !q.uebrig), 9000); if (!p.vorn) { if (!p.schlange && !p.uebrig) await bis((q) => q.fertig); continue; }
  await s.waitForTimeout(700); runde++; await bild(`gast${p.vorn.nr}`);
  if (runde === 1 && !taste) { await zieh(p.ware.tee, p.tablett); await s.waitForTimeout(420); await bild('passt-nicht'); await s.waitForTimeout(700); }
  const liste = p.vorn.fehlt; let erste = true;
  for (const w of liste) { p = await P(); if (!p.vorn) break; if (p.rutscht.length) { await bild('rutscht'); await s.mouse.move(...p.rutscht[0]); await s.mouse.down(); await s.mouse.move(...p.tablett, { steps: 6 }); await s.mouse.up(); await s.waitForTimeout(300); } if (w === 'butter' && p.vorn.fehlt.filter((x) => x === w).length === 1 && liste.filter((x) => x === w).length === 2 && p.muenzen) { await zieh(p.teller, p.tablett); await s.waitForTimeout(450); await bild('muenze'); } if (taste) { await s.keyboard.press(TASTE[w]); await s.waitForTimeout(330); } else await zieh(p.ware[w], p.tablett, erste && runde <= 2 ? 'hand' : null); erste = false; await s.waitForTimeout(260); }
  if (+jahr === 1981) { p = await bis((q) => q.vorn?.beule !== 'bald', 5000); if (p.vorn?.beule === 'versteckt' && !wegGesehen) { wegGesehen = true; await bild('beule'); await s.mouse.click(...p.vorn.kopf); await s.waitForTimeout(900); await bild('ertappt'); await s.waitForTimeout(700); } }
  if (+jahr === 1985) { p = await bis((q) => q.rutscht.length > 0, 12000); if (p.rutscht.length) { await bild('rutscht'); p = await P(); if (p.rutscht.length) { await s.mouse.move(...p.rutscht[0]); await s.mouse.down(); await s.mouse.move(...p.tablett, { steps: 6 }); await s.mouse.up(); await s.waitForTimeout(600); } } }
  await s.waitForTimeout(250); await bild('voll'); p = await P(); if (p.fertig) break;
  if (taste) await s.keyboard.press('Enter'); else { await s.mouse.move(...p.kasse, { steps: 5 }); await s.mouse.down(); await s.mouse.move(p.kasse[0], p.kasse[1] + 90, { steps: 8 }); await s.mouse.up(); }
  await s.waitForTimeout(330); await bild('kasse'); await s.waitForTimeout(900); if (runde <= 2) await bild('geht');
}
await bis((q) => q.fertig, 60000); await s.waitForTimeout(700); await bild('rolladen-zu'); await s.waitForFunction(() => window.__ergebnis, null, { timeout: 20000 }).catch(() => fehler.push('kein Ergebnis'));
const last = await s.evaluate(() => new Promise((r) => { const i = window.__welt.druck.renderer.info; i.autoReset = false; i.reset(); requestAnimationFrame(() => requestAnimationFrame(() => { i.reset(); requestAnimationFrame(() => { r([i.render.calls, i.render.triangles]); i.autoReset = true; }); })); })); console.log('Aufrufe, Dreiecke je Bild', last);
const fps = await s.evaluate(() => new Promise((r) => { let k = 0; const t = performance.now(); const f = () => { k++; performance.now() - t < 1000 ? requestAnimationFrame(f) : r(k); }; f(); }));
console.log('Ergebnis', JSON.stringify(await s.evaluate(() => window.__ergebnis)), 'fps', fps, 'Bilder', n, '\nFehler', [...new Set(fehler)].join('\n') || 'keine'); await br.close();
