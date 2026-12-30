// Prüft die Küche mit echten Mausbewegungen: node werkstatt/pruefen/kueche.mjs [anfang|streichen|alles]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { server } from './eigener-server.mjs';
const srv = await server(); const teil = process.argv[2] ?? 'alles', basis = `${srv.basis}?szene=kueche&jahr=1999`, ziel = 'werkstatt/bilder/kueche'; mkdirSync(ziel, { recursive: true });
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const s = await br.newPage({ viewport: { width: 1440, height: 810 } });
s.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[' + m.type() + ']', m.text().slice(0, 400))); s.on('pageerror', (e) => console.log('[fehler]', e.message, e.stack?.slice(0, 400)));
const bild = (n) => s.screenshot({ path: `${ziel}/${n}.png` });
const px = (x, y, z) => s.evaluate(([x, y, z]) => { const k = window.__szene.kamera; k.updateMatrixWorld(); const v = k.position.clone().set(x, y, z).project(k); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }, [x, y, z]);
const da = (name) => s.waitForFunction((n) => window.__welt.eingabe.dinge.some((d) => d.name === n && (!d.aktiv || d.aktiv())), name, { timeout: 60000, polling: 60 });
const spielzeit = (sek) => s.evaluate((sek) => window.__szene.bew.warte(sek), sek);
const zieh = async (a, b, n = 20, ms = 16) => { for (let i = 1; i <= n; i++) { await s.mouse.move(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); await s.waitForTimeout(ms); } };
await s.goto(basis + '&was=' + teil); await s.waitForFunction('window.__bereit', null, { timeout: 60000 }); await s.evaluate(() => { window.__welt.druck.palette('land', true); }); await s.waitForTimeout(900);
if (teil === 'anfang' || teil === 'tuer') { await spielzeit(teil === 'tuer' ? 2.2 : 0.8); await bild('k0-' + teil); }
if (teil === 'alles' || teil === 'auspacken') {
  await da('Schleife'); await spielzeit(0.3); await bild('k1-paket'); let a = await px(0, 0.825, 0.13); await s.mouse.move(...a); await spielzeit(0.1); await s.mouse.down(); await zieh(a, [a[0] + 260, a[1] + 60], 25); await s.mouse.up(); await spielzeit(0.4); await bild('k2-band');
  for (let i = 0; i < 3; i++) { await da('Papier'); await spielzeit(0.1); await s.mouse.move(...a); await spielzeit(0.05); await s.mouse.down(); await zieh(a, [a[0] + [200, 0, 0][i], a[1] + [20, 170, -170][i]], 18); await s.mouse.up(); await spielzeit(0.3); if (i === 1) await bild('k3-falten'); await spielzeit(0.4); }
  await bild('k4-offen');
}
if (teil === 'alles' || teil === 'streichen') {
  for (let r = 0; r < 3; r++) {
    await da('Messer'); await spielzeit(r ? 1.8 : 1.6); const Y = 0.79; const P = (x, z) => px(x, Y, z);
    if (!r) await bild('k5-vor-dem-strich');
    for (let zug = 0; zug < 7; zug++) {
      const bu = await px(0.265, 0.8, 0.12); await s.mouse.move(...bu); await spielzeit(0.15); await s.mouse.down(); await spielzeit(0.95); if (!r && !zug) await bild('k6-genommen');
      const z = 0.2 + (zug % 3) * 0.04; let a = await P(0.09, z); await s.mouse.up(); await zieh(bu, a, 10); await s.mouse.down(); for (const [x, zz] of [[-0.09, z - 0.01], [0.085, z + 0.012], [-0.08, z + 0.02]]) { const b = await P(x, zz); await zieh(a, b, 26, 14); a = b; if (!r && !zug && x === -0.09) await bild('k7-erster-zug'); } await s.mouse.up();
      const d = await s.evaluate((r) => window.__szene.scheiben[r].deckung, r); if (zug === 2) await bild(`k8-scheibe${r + 1}-halb`); if (d > 0.8) break;
    }
    console.log('Scheibe', r + 1, await s.evaluate((r) => { const b = window.__szene.scheiben[r]; return { deckung: b.deckung, mm: b.mittlereDicke * 1000 }; }, r));
    await s.mouse.move(...await P(0.2, 0.36)); await spielzeit(0.8); await bild(`k9-scheibe${r + 1}`);
    const t = await s.evaluate((r) => { const n = window.__szene, k = n.kamera; const v = n.teller[r].getWorldPosition(k.position.clone()); v.project(k); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }, r);
    console.log('reichen bei', t); if (process.argv[3] !== 'enter') await s.mouse.click(...t); else await s.keyboard.press('Enter');
  }
  await spielzeit(3.8); await bild('k10-alle');
}
if (teil === 'alles') { for (let i = 0; i < 6; i++) { await spielzeit(1.9); await bild('k11-essen' + i); } await s.waitForFunction('window.__ergebnis', null, { timeout: 60000 }); await spielzeit(1); await bild('k12-ende'); }
console.log('Aufrufe', await s.evaluate(() => { const i = window.__welt.druck.renderer.info; i.autoReset = false; i.reset(); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok({ calls: i.render.calls, tri: i.render.triangles })))); }));
await br.close(); await srv.zu(); process.exit(0);
