// Prüft den Laden mit echten Mausbewegungen: node werkstatt/pruefen/laden.mjs <teil> [schnell]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { server } from './eigener-server.mjs';
const srv = await server();
const teil = process.argv[2] ?? 'bilder', basis = `${srv.basis}?szene=laden`, ziel = 'werkstatt/bilder/laden'; mkdirSync(ziel, { recursive: true });
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const s = await br.newPage({ viewport: { width: 1440, height: 810 } });
s.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log('[' + m.type() + ']', m.text().slice(0, 400))); s.on('pageerror', (e) => console.log('[fehler]', e.message, e.stack?.slice(0, 400)));
const bild = (n) => s.screenshot({ path: `${ziel}/${n}.png` });
const auf = async (q) => { await s.goto(basis + q); await s.waitForFunction('window.__bereit', null, { timeout: 60000 }); await s.waitForTimeout(700); };
/** Weltpunkt -> Pixel */
const px = (x, y, z) => s.evaluate(([x, y, z]) => { const k = window.__szene.kamera; const v = k.position.clone().set(x, y, z).project(k); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }, [x, y, z]);
/** wartet, bis ein Ding greifbar ist (Rechner sind verschieden schnell) */
const da = (name) => s.waitForFunction((n) => window.__welt.eingabe.dinge.some((d) => d.name === n && (!d.aktiv || d.aktiv())), name, { timeout: 60000, polling: 60 });
/** Spielzeit abwarten statt Wanduhr */
const spielzeit = (sek) => s.evaluate((sek) => window.__szene.bew.warte(sek), sek);
const zieh = async (a, b, n = 20, ms = 16) => { for (let i = 1; i <= n; i++) { await s.mouse.move(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n); await s.waitForTimeout(ms); } };
if (teil === 'bilder') {
  for (const [n, q] of [['1976', '&jahr=1976'], ['1978-abend', '&jahr=1978&zeit=abend'], ['1981', '&jahr=1981&zeit=leer'], ['1985-abend', '&jahr=1985&zeit=abend'], ['1976-stueck', '&jahr=1976&zeit=abend&was=stueck'], ['1978-fenster', '&jahr=1978&zeit=abend&was=fenster'], ['1985-tuer', '&jahr=1985&zeit=abend&blick=tuer'], ['1981-strasse', '&jahr=1981&zeit=leer&blick=strasse']]) { await auf(q); await s.waitForTimeout(1500); await bild('b-' + n); }
}
if (teil === 'schneiden') {
  const schnell = process.argv[3] === 'schnell';
  await auf('&jahr=1976&was=schneiden'); await da('Butterdraht'); await spielzeit(0.3);
  const lok = (t, y = 0.122) => s.evaluate(([t, y]) => { const n = window.__szene; const g = n.arbeit.children[0]; g.updateWorldMatrix(true, false); const v = g.localToWorld(n.kamera.position.clone().set(0.06 - t, y, -0.012)); const k = n.kamera; v.project(k); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }, [t, y]);
  const p = await lok(0.025); await zieh([p[0] - 90, p[1] - 60], p, 25); await spielzeit(0.6); await bild('s1-ansetzen');
  await s.mouse.down(); const q = await lok(0.025, 0.02), r = [p[0], p[1] + (q[1] - p[1]) * 1.75]; const m = [p[0], (p[1] + r[1]) / 2];
  await zieh(p, m, schnell ? 6 : 50, schnell ? 16 : 24); await spielzeit(0.1); await bild('s2-im-schnitt'); await zieh(m, r, schnell ? 6 : 50, schnell ? 16 : 24); await spielzeit(0.35); await bild('s3-durch'); await s.mouse.up();
  await spielzeit(0.9); await bild('s4-liegt'); await da('Butterstück'); await spielzeit(0.4); await bild('s5-waage');
  const st = await s.evaluate(() => { const e = window.__welt.eingabe, g = e.dinge.find((d) => d.name === 'Butterstück'), n = window.__szene, k = n.kamera; const f = (o, h = 0) => { const v = o.getWorldPosition(k.position.clone()); v.y += h; v.project(k); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }; return { a: f(g.objekt, 0.01), b: f(n.waage.links, 0.03) }; });
  await s.mouse.move(...st.a); await spielzeit(0.1); await s.mouse.down(); await zieh(st.a, st.b, 35, 16); await bild('s6-traegt'); await s.mouse.up();
  await spielzeit(0.7); await bild('s7-schwingt'); await spielzeit(1.4); await bild('s8-steht');
  for (let i = 0; i < 3; i++) {
    await da('Papierkante'); await spielzeit(i ? 0.1 : 0.9);
    const k = await s.evaluate(() => { const e = window.__welt.eingabe, g = e.dinge.find((x) => x.name === 'Papierkante'); const m = g.objekt.children[0], n = window.__szene, k = n.kamera; m.updateWorldMatrix(true, false); const f = (v) => { v.project(k); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }; const L = m.geometry.attributes.position.getX(9); return { a: f(m.localToWorld(k.position.clone().set(L, 0.005, 0))), b: f(m.localToWorld(k.position.clone().set(-0.03, 0.03, 0))) }; });
    if (!i) await bild('s9-papier'); await s.mouse.move(...k.a); await spielzeit(0.05); await s.mouse.down(); await zieh(k.a, k.b, 22, 16); if (i === 1) await bild('s10-falz'); await s.mouse.up(); await spielzeit(0.45);
  }
  await spielzeit(0.4); await bild('s11-paket'); await s.waitForFunction('window.__ergebnis', null, { timeout: 60000 }); await bild('s12-ende'); console.log('Gramm', await s.evaluate('window.__ergebnis'));
}
if (teil === 'tasten') { await auf('&jahr=1976&was=schneiden'); await s.waitForTimeout(1900); await s.keyboard.down('ArrowRight'); await s.waitForTimeout(1250); await s.keyboard.up('ArrowRight'); await s.keyboard.down('Space'); await s.waitForTimeout(3200); await s.keyboard.up('Space'); await s.waitForTimeout(3500); for (let i = 0; i < 30; i++) { await s.keyboard.press('Space'); await s.waitForTimeout(500); if (await s.evaluate('window.__ergebnis')) break; } await s.waitForTimeout(3000); console.log('Gramm', await s.evaluate('window.__ergebnis')); }
if (teil === 'leer') {
  await auf('&jahr=1981&zeit=leer&was=leer'); await s.waitForTimeout(1500); await bild('l1'); let a = await px(-0.32, 0.96, -0.05); await s.mouse.move(...a); await s.waitForTimeout(100); await s.mouse.down(); for (let i = 0; i < 6; i++) { const b = await px(i % 2 ? -0.4 : 0.5, 0.96, i % 2 ? -0.1 : 0.15); await zieh(a, b, 18, 16); a = b; } await bild('l2-wischen'); await s.mouse.up();
  await s.mouse.click(...await px(0.46, 1.05, 0.16)); await s.waitForTimeout(500); await s.mouse.click(...await px(-0.14, 1.93, 2.9)); await s.waitForTimeout(600); const fl = await s.evaluate(() => { const g = window.__welt.eingabe.dinge.find((d) => d.name === 'Fliege'), k = window.__szene.kamera, v = g.objekt.getWorldPosition(k.position.clone()).project(k); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }); await s.mouse.click(...fl); await s.waitForTimeout(2000); await bild('l3-fliege');
  for (let i = 4; i < 20; i++) { await s.waitForTimeout(4500); await bild('l' + i); if (await s.evaluate('window.__ergebnis')) break; if (i > 13) await s.keyboard.press('Space'); }
}
console.log('Aufrufe', await s.evaluate(() => { const i = window.__welt.druck.renderer.info; i.autoReset = false; i.reset(); return new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok({ calls: i.render.calls, tri: i.render.triangles })))); }));
await br.close(); await srv.zu(); process.exit(0);
