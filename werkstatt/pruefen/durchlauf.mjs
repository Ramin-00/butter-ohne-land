// Spielt Kapitel am Stück, wie ein Mensch, nur schneller.
// node werkstatt/pruefen/durchlauf.mjs <ab> <bis> [eile=4] [wahl=1] [basis]
// MENSCH=1 (mit eile=1): liest jeden Text (45 ms je Zeichen), überlegt je Ware; misst so die Spielzeit
import { chromium } from 'playwright'; import { mkdirSync, rmSync } from 'node:fs';
const [, , ab = '1', bis = '7', eile = '4', wahl = '1', basis = 'http://localhost:5199/'] = process.argv;
const MENSCH = !!process.env.MENSCH; const ziel = `werkstatt/bilder/lauf_k${ab}`; rmSync(ziel, { recursive: true, force: true }); mkdirSync(ziel, { recursive: true });
const br = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const s = await br.newPage({ viewport: { width: 1366, height: 768 } }); const t0 = Date.now(), zeit = () => ((Date.now() - t0) / 1000).toFixed(0).padStart(4) + 's';
await s.routeWebSocket(/.*/, () => {}); const log = (...a) => console.log(zeit(), ...a);
s.on('pageerror', (e) => log('[FEHLER]', e.message, e.stack?.split('\n').slice(1, 4).join(' | '))); s.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|favicon/.test(m.text()) && log('[' + m.type() + ']', m.text().slice(0, 300)));
let n = 0; const bild = (x) => s.screenshot({ path: `${ziel}/${String(++n).padStart(3, '0')}_${x}.png` }); const w = (ms) => s.waitForTimeout(ms / Math.sqrt(+eile));
await s.goto(`${basis}?kapitel=${ab}&eile=${eile}`); await s.waitForFunction('window.__bereit', null, { timeout: 60000 });
const lage = () => s.evaluate(() => {
  const x = window.__buehne.aktiv, w = window.__welt; const txt = [...document.querySelectorAll('#ui .schicht')].map((e) => e.innerText?.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ‖ ').slice(0, 260);
  const art = !x ? '-' : (x.constructor.name.replace(/^_/, '') || '?').toLowerCase().replace('titelbild', 'titel');
  return { art, jahr: x?.jahr, txt, abschnitt: w.stand.d.abschnitt, modus: x?.modus, dinge: w.eingabe.dinge.filter((d) => d.name && (!d.aktiv || d.aktiv())).map((d) => d.name), wahl: document.querySelectorAll('#ui button.zettel, #ui .wahl button, #ui .abriss button').length, v: art === 'verkauf' && x.o && x.tablett ? x.pruef() : null, sz: x?.uuid ?? x?.szene.uuid };
});
const px = (x, y, z) => s.evaluate(([x, y, z]) => { const k = window.__buehne.aktiv.kamera; k.updateMatrixWorld(); const v = k.position.clone().set(x, y, z).project(k); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [x, y, z]);
const zieh = async (a, b, k = 14) => { for (let i = 1; i <= k; i++) { await s.mouse.move(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k); await s.waitForTimeout(8); } };
const START = [-0.405, 0.9]; const WEGE = { kurz: [[-0.25, .68], [0, .42], [-.12, .33], [-.34, .7]], lang: [[0, .4], [.3, -.4], [.36, -1], 'halt', [.27, -.45], [-.03, .4], [-.25, .68]], acht: [[.1, .45], [.6, .1], [.9, -.3], [.6, -.6], [.2, -.4], [.4, 0], [.75, -.1], [.5, .2], [0, .3], [-.25, .65]], weit: [[-.05, .45], [.35, .1], [.9, -.2], [1.1, -.5], [.85, -.55], [1.1, -.15], [.85, -.1], [.3, .2], [-.28, .65]] };
let kursNr = 0; const TASTE = { butter: '1', kaese: '2', fleisch: '3', kaffee: '4', tee: '5', zigaretten: '6', schnaps: '7', wein: '8', parfuem: '9', schokolade: '0' };
const kurs = async (jahr) => { const weg = jahr === 1999 ? WEGE.acht : jahr === 1985 ? WEGE.weit : jahr === 1976 && kursNr++ === 0 ? WEGE.kurz : WEGE.lang; let ort = START; await w(1200); await s.mouse.move(...await px(ort[0], .012, ort[1])); await w(200); await s.mouse.down(); await w(100);
  for (const p of [...weg, START]) { if (p === 'halt') { await s.waitForTimeout(6500 / +eile + 800); continue; } const k = Math.ceil(Math.hypot(p[0] - ort[0], p[1] - ort[1]) * 38); for (let i = 1; i <= k; i++) { await s.mouse.move(...await px(ort[0] + (p[0] - ort[0]) * i / k, .012, ort[1] + (p[1] - ort[1]) * i / k)); await s.waitForTimeout(14); } ort = p; }
  await w(500); await s.mouse.up(); await bild('kurs'); log('Kurs', jahr, await s.evaluate(() => { const k = window.__buehne.aktiv; return JSON.stringify({ ...k.stift?.messung(), zu: k.stift?.zu, stufe: k.rationJetzt?.stufe }); })); await w(400); await s.keyboard.press('Enter'); };
let gelesen = '', alt = '', altArt = '', gleich = 0, letzterText = '', kursVersuch = 0;
for (let i = 0; i < 6000; i++) {
  if (Date.now() - t0 > (MENSCH ? 900000 : 560000)) { log('ZEIT AUS'); break; }
  const l = await lage(); if (l.abschnitt >= +bis || (l.art === 'titel' && i > 20)) { log('ZIEL erreicht, Abschnitt', l.abschnitt); await w(1500); await bild('ende'); break; }
  const sig = l.sz + l.txt + l.modus + JSON.stringify(l.v ?? l.dinge); if (sig === alt) gleich++; else gleich = 0; alt = sig;
  if (l.art + l.jahr !== altArt) { altArt = l.art + l.jahr; log('===', l.art, l.jahr); kursVersuch = 0; setTimeout(() => {}, 0); }
  if (l.txt && l.txt !== letzterText) { if (l.txt.length > letzterText.length || !letzterText.startsWith(l.txt.slice(0, 12))) { log('  ', l.txt); await bild(l.art); } letzterText = l.txt; }
  if (gleich === 90) { log('HÄNGT?', l.art, l.modus, l.txt, l.dinge.join(',')); await bild('haengt'); } if (gleich > 260) { log('ABBRUCH: hängt'); break; }
  if (l.wahl) { await w(MENSCH ? 3000 : 500); await s.keyboard.press(wahl); await w(400); continue; }
  if (l.v && !l.v.fertig) { const p = l.v; if (p.stille > 0) { await s.waitForTimeout(700); await bild('leer'); await s.keyboard.press('Space'); await s.waitForTimeout(400); }
    else if (p.vorn && !p.kassiert) { await w(500); for (const x of p.vorn.fehlt) { if (MENSCH) await w(900); await s.keyboard.press(TASTE[x]); await w(420); } await bild('gast' + p.vorn.nr); await s.keyboard.press('Enter'); await w(900); }
    else if (p.offen && p.uebrig && !p.schlange && !p.ruft) { await s.keyboard.press('Space'); await w(500); } else await s.waitForTimeout(150); continue; }
  if (l.art === 'kurs' && l.modus === 'zeichnen') { if (kursVersuch++ > 2) { log('KURS scheitert'); break; } await kurs(l.jahr); await w(1500); continue; }
  if (l.dinge.includes('Butterdraht')) { await w(1200); await s.keyboard.down('ArrowRight'); await s.waitForTimeout(1250 / +eile); await s.keyboard.up('ArrowRight'); await s.keyboard.down('Space'); await s.waitForTimeout(3600 / +eile); await s.keyboard.up('Space'); await w(800); await bild('schnitt'); continue; }
  if (l.dinge.includes('Messer')) { const r = await s.evaluate(() => { const k = window.__buehne.aktiv; return [k.scheiben.length - 1, k.scheiben.at(-1).deckung]; }); if (r[1] > 0.8) { await bild('brot'); await s.keyboard.press('Enter'); await w(2500); continue; } const Y = .79, bu = await px(.265, .8, .12); await s.mouse.move(...bu); await w(200); await s.mouse.down(); await w(900); await s.mouse.up(); const z = .2 + (i % 3) * .04; let a = await px(.09, Y, z); await zieh(bu, a); await s.mouse.down(); for (const [x, zz] of [[-.09, z - .01], [.085, z + .012], [-.08, z + .02]]) { const b = await px(x, Y, zz); await zieh(a, b, 22); a = b; } await s.mouse.up(); continue; }
  if (l.art === 'salon' && l.dinge.length && !l.txt) { await s.keyboard.press('ArrowDown'); await w(200); await s.keyboard.press('Space'); await w(600); continue; }
  if (MENSCH && l.txt) { let a = l.txt, b = ''; while (a !== b) { b = a; await s.waitForTimeout(350); a = (await lage()).txt; } if (a !== gelesen) { gelesen = a; await s.waitForTimeout(Math.max(300, a.length * 45 - 700)); } }
  await s.keyboard.press('Space'); await s.waitForTimeout(220);
}
log('Bilder:', n); await br.close();
