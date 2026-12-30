/** Rendert alles durch das echte Mischpult (OfflineAudioContext). Aufruf aus pruefen.mjs. */
import { ABWANDLUNGEN, KLANGNAMEN, rendereKlang, rendereSilbe, type Alles } from '../../src/ton/klaenge';
import { GRUND, Mischpult, alsPuffer } from '../../src/ton/mischpult';
import * as I from '../../src/ton/instrumente';
import { mix, zufall } from '../../src/ton/dsp';
import { rendereDurchsage, sprich } from '../../src/ton/sprache';
import { STUECKE, rendereStueck, type StueckName } from '../../src/ton/stuecke';
import { UMGEBUNGEN, rendereSchicht, type Schicht } from '../../src/ton/umgebungen';
import * as N from '../../src/ton/noten';
import * as S from '../../src/ton/stuecke';
import type { Umgebung } from '../../src/ton/ton';

const SR = 44100;
const pult = (sek: number) => { const c = new OfflineAudioContext(2, Math.ceil(sek * SR), SR), p = new Mischpult(c); p.klang.gain.value = GRUND.klang * 0.8; p.umgebung.gain.value = GRUND.umgebung * 0.8; p.stimme.gain.value = GRUND.stimme * 0.8; p.musik.gain.value = GRUND.musik * 0.61; return { c, p }; };
const paket = (k: Float32Array[], sr: number, mehr: object = {}) => { const n = k[0].length, a = new Uint8Array(new Float32Array(n * k.length).buffer), f = new Float32Array(a.buffer); k.forEach((x, i) => f.set(x, i * n)); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return { b64: btoa(s), kan: k.length, sr, ...mehr }; };
const fertig = async (c: OfflineAudioContext, mehr = {}) => { const b = await c.startRendering(); return paket([b.getChannelData(0), b.getChannelData(1)], SR, mehr); };
const lager = new Map<string, AudioBuffer>();
const schicht = (s: Schicht) => { let b = lager.get(s); if (!b) lager.set(s, b = alsPuffer(rendereSchicht(s))); return b; };

const probe = {
  liste: () => ({ klaenge: KLANGNAMEN, abwandlungen: ABWANDLUNGEN, stuecke: STUECKE, umgebungen: Object.keys(UMGEBUNGEN) }),
  roh: (k: Alles, i: number) => { const g = rendereKlang(k, i); return paket(g.kanaele, g.sr); },
  async klang(k: Alles, raum: Umgebung = 'unterdeck') { const b = [0, 1].map((i) => alsPuffer(rendereKlang(k, i))), { c, p } = pult(b[0].duration + b[1].duration + 1.2); p.raum(raum); p.einmal(b[0], 0.05); p.einmal(b[1], b[0].duration + 0.4); return fertig(c); },
  async umgebung(u: Umgebung, sek = 30) { const { c, p } = pult(sek), z = zufall(9), r = UMGEBUNGEN[u]; p.raum(u); for (const [n, l, t] of r.schichten) p.schleife(schicht(n), l, t, p.umgebung, z() * 5); for (const [k, a, b, l, t, h] of r.ereignisse) for (let s = 1 + z() * b * 0.6; s < sek - 1; s += a + z() * (b - a)) p.einmal(alsPuffer(rendereKlang(k, z() * 4 | 0)), s, { laut: l * (0.7 + 0.6 * z()), seite: z() * 1.6 - 0.8, tief: t, hall: h, ziel: p.umgebung }); return fertig(c); },
  schicht: (s: Schicht) => { const g = rendereSchicht(s); return paket(g.kanaele, g.sr); },
  async stueck(s: StueckName, mehr = 6) { const t0 = performance.now(), g = rendereStueck(s), ms = performance.now() - t0, { c, p } = pult(g.bis! + mehr); const n = p.musikstueck(g, alsPuffer(g), 0.18); p.musikHall!.gain.value = p.musik.gain.value; n.q.start(0.02); return fertig(c, { von: g.von, bis: g.bis, ms }); },
  stueckRoh: (s: StueckName) => { const g = rendereStueck(s); return paket(g.kanaele, g.sr, { von: g.von, bis: g.bis }); },
  async durchsage(t: string) { const t0 = performance.now(), b = alsPuffer(rendereDurchsage(t)), ms = performance.now() - t0, { c, p } = pult(b.duration + 1.5); p.trichter(b, 0.02); return fertig(c, { ms }); },
  async silben(s: string, alter = 0) { const { c, p } = pult(2.2), z = zufall(4); let t = 0.05; for (let i = 0; i < 9; i++) { const b = alsPuffer(rendereSilbe(s, z() * 7 | 0, alter)); p.einmal(b, t, { laut: 0.85 }); t += b.duration + 0.02; } return fertig(c); },
  vokal: (t: string) => paket([sprich(t, 24000)], 24000),
  silbeRoh: (s: string, i: number, a = 0) => { const g = rendereSilbe(s, i, a); return paket(g.kanaele, g.sr); },
  ton: (i: keyof typeof I, m: number, v = 0.7) => { const x = mix(1.4, 32000); (I[i] as I.Instrument)(x, 0.02, m, 1.2, v, 0, zufall(3)); return paket([x.l, x.r], 32000); },
  /** das Lauteste, was zugleich passieren kann */
  async gedraenge() { const { c, p } = pult(6); p.raum('sturm'); for (const [n, l, t] of UMGEBUNGEN.sturm.schichten) p.schleife(schicht(n), l, t, p.umgebung); (['kasse', 'rolladenZu', 'stempel', 'horn', 'einrasten', 'ladenglocke', 'reissen'] as Alles[]).forEach((k, i) => p.einmal(alsPuffer(rendereKlang(k, 0)), 1 + i * 0.05)); p.trichter(alsPuffer(rendereDurchsage('Nummer elf, zum Einkauf bitte!')), 0.4); return fertig(c); },
};
Object.assign(window, { probe, N, S });
export type Probe = typeof probe;
