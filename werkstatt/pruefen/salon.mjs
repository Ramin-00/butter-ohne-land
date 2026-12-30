// Spielt den Salon mit der Maus durch: Plätze, drei Runden Knobeln (echtes Schütteln), Tanz. Bilder: werkstatt/bilder/salon_*.png
import { chromium } from 'playwright';
const PORT = process.env.PORT ?? 5199, br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const s = await br.newPage({ viewport: { width: 1440, height: 810 } }); const w = (t) => s.waitForTimeout(t), bild = (n) => s.screenshot({ path: `werkstatt/bilder/salon_${n}.png` });
s.on('pageerror', (e) => console.log('[pageerror]', e.message)); s.on('console', (m) => m.type() === 'error' && console.log('[error]', m.text().slice(0, 300)));
const auf = async (q) => { await s.goto(`http://localhost:${PORT}/?szene=salon&jahr=1996&${q}`); await s.waitForFunction('window.__bereit', null, { timeout: 40000 }); };
const px = (js) => s.evaluate((js) => { const k = window.__szene, o = eval(js), v = o.getWorldPosition(o.position.clone()); v.y += js.includes('figuren') ? 0.9 : 0.07; v.project(k.kamera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, js);
await auf('was=plaetze'); await w(5000); await bild('neue');
for (const [wer, x] of [['gerda', 640], ['gast_14', 930], ['gast_16', 450]]) { const a = await px(`k.figuren.get('${wer}').objekt`); await s.mouse.move(...a); await w(120); await s.mouse.down(); for (let i = 0; i <= 20; i++) { await s.mouse.move(a[0] + ((x - a[0]) * i) / 20, a[1] + ((440 - a[1]) * i) / 20); await w(25); } await w(300); if (wer === 'gerda') await bild('zieht'); await s.mouse.up(); await w(500); }
await s.waitForFunction('window.__ergebnis', null, { timeout: 20000 }); console.log('Plätze:', await s.evaluate('window.__ergebnis')); await bild('sitzen');
await auf('was=knobeln'); await w(2500);
for (let r = 0; r < 3; r++) {
  await s.waitForFunction(() => { const t = window.__szene.tisch.becher[0]; return document.body.innerText.includes('Becher') && t.position.y < 0.02; }, null, { timeout: 25000 }); await w(700); const a = await px('k.tisch.becher[0]'); await s.mouse.move(...a); await s.mouse.down(); for (let i = 0; i < 40; i++) { await s.mouse.move(a[0] - 130 + Math.sin(i * 1.3) * 110, a[1] - 90 + Math.cos(i * 1.3) * 40); await w(22); if (i === 25 && !r) await bild('schuettelt'); } await s.mouse.up(); await w(1500); if (!r) await bild('wurf');
}
await w(7600); await bild('schummelt'); await s.waitForFunction('window.__ergebnis === "fertig"', null, { timeout: 25000 }).then(() => console.log('Knobeln: fertig'));
await auf('was=tanz'); await w(4000); await bild('tanz'); await br.close();
