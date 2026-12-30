// Prüfbilder Kai/Salon/Titelbild in EINEM Browser.
// node werkstatt/pruefen/kai.mjs "<name>|<query>|<ms>[|js im Browser oder @js mit s = Seite, bild(name)]" ...   -> werkstatt/bilder/<name>.png
import { chromium } from 'playwright';
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const s = await br.newPage({ viewport: { width: +(process.env.B ?? 1440), height: +(process.env.H ?? 810) } });
s.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|favicon/.test(m.text()) && console.log('  [' + m.type() + ']', m.text().slice(0, 500)));
s.on('pageerror', (e) => console.log('  [pageerror]', e.message, e.stack?.slice(0, 400)));
for (const a of process.argv.slice(2)) {
  const [name, q, ms = 2500, js] = a.split('|');
  await s.goto(`http://localhost:${process.env.PORT ?? 5199}/?${q}`); await s.waitForFunction('window.__bereit', null, { timeout: 40000 }).catch(() => console.log('  nicht bereit'));
  await s.waitForTimeout(+ms); if (js?.startsWith('@')) await new (Object.getPrototypeOf(async () => {}).constructor)('s', 'bild', js.slice(1))(s, (n) => s.screenshot({ path: `werkstatt/bilder/${n}.png` })); else if (js) console.log('  js', JSON.stringify(await s.evaluate(js)));
  const m = await s.evaluate(async () => { const r = window.__welt.druck.renderer; r.info.autoReset = false; r.info.reset(); let n = 0; const t = performance.now(); while (performance.now() - t < 1000) { await new Promise((k) => requestAnimationFrame(k)); n++; } const c = r.info.render; r.info.autoReset = true; return `${Math.round(c.calls / n)} Aufrufe, ${Math.round(c.triangles / n / 1000)}k Dreiecke, ${n} B/s`; });
  await s.screenshot({ path: `werkstatt/bilder/${name}.png` }); console.log(name, m);
}
await br.close();
