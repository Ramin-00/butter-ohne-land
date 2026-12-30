// Modellschau ohne Ui/Ton/Regie: /werkstatt/pruefen/schau.html?m=goldbutt (Parameter wie in src/szenen/modellschau.ts)
import { Druckwerk } from '../../src/kern/druck';
import type { Welt } from '../../src/kern/szene';
import { modelleLaden } from '../../src/modelle/modelle';
import Modellschau from '../../src/szenen/modellschau';

const druck = new Druckwerk(document.getElementById('buehne') as HTMLCanvasElement);
await modelleLaden();
druck.palette(Number(new URLSearchParams(location.search).get('jahr') ?? 1976) as never, true); druck.start();
const s = new Modellschau({ druck } as Welt, 1976);
await s.bauen(); s.groesse(innerWidth, innerHeight);
let t0 = performance.now();
const f = (t: number) => { const dt = Math.min(0.05, (t - t0) / 1000); t0 = t; s.tick(dt); druck.zeichne(s.szene, s.kamera, t / 1000, dt); requestAnimationFrame(f); };
requestAnimationFrame(f);
