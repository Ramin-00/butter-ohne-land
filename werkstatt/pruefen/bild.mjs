// Bildschirmfoto: node werkstatt/pruefen/bild.mjs <url> <ziel.png> [breite hoehe] [wartenMs] [jsVorher]
import { chromium } from 'playwright';
const [, , url, ziel, b = 1440, h = 810, warten = 1500, js] = process.argv;
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const s = await br.newPage({ viewport: { width: +b, height: +h } });
s.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[' + m.type() + ']', m.text().slice(0, 600)));
s.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.slice(0, 500)));
await s.goto(url); await s.waitForTimeout(+warten);
if (js) { console.log(JSON.stringify(await s.evaluate(js))); await s.waitForTimeout(800); }
await s.screenshot({ path: ziel }); await br.close();
