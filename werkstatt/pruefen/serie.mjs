// Mehrere Bilder in einem Browser: node serie.mjs praefix "name|query|ms|js" ...
import { chromium } from 'playwright';
const [, , pr, ...l] = process.argv;
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const s = await br.newPage({ viewport: { width: 1366, height: 768 } });
s.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1])); s.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[' + m.type() + ']', m.text().slice(0, 300)));
for (const x of l) { const [n, q, ms, js] = x.split('|'); await s.goto('http://localhost:5199/?' + q); await s.waitForFunction('window.__bereit', null, { timeout: 30000 }); await s.waitForTimeout(+(ms || 1500)); if (js) await s.evaluate(js); await s.screenshot({ path: `werkstatt/bilder/${pr}_${n}.png` }); }
await br.close();
