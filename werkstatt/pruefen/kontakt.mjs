// Kontaktbogen: node kontakt.mjs ziel.png spalten bild1 bild2 ...
import { chromium } from 'playwright'; import { pathToFileURL } from 'node:url'; import { resolve, dirname } from 'node:path'; import { writeFileSync, rmSync } from 'node:fs';
const [, , ziel, sp, ...b] = process.argv; const h = resolve(dirname(ziel), `_k${process.pid}.html`);
writeFileSync(h, `<body style="margin:0;display:grid;grid-template-columns:repeat(${sp},1fr);gap:4px;font:11px sans-serif">` + b.map((x) => `<div><img style="width:100%;display:block" src="${pathToFileURL(resolve(x))}">${x}</div>`).join(''));
const br = await chromium.launch(); const s = await br.newPage({ viewport: { width: 1800, height: 1000 } }); await s.goto(pathToFileURL(h).href); await s.waitForTimeout(400); await s.screenshot({ path: ziel, fullPage: true }); await br.close(); rmSync(h);
