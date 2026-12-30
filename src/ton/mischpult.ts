import { raumImpuls } from './dsp';
import { UMGEBUNGEN, type Schicht } from './umgebungen';
import type { Alles } from './klaenge';
import type { Gerendert } from './stuecke';
import type { Umgebung } from './ton';

export function alsPuffer(g: Gerendert): AudioBuffer {
  const b = new AudioBuffer({ length: g.kanaele[0].length, numberOfChannels: g.kanaele.length, sampleRate: g.sr });
  g.kanaele.forEach((k, i) => b.copyToChannel(k as Float32Array<ArrayBuffer>, i)); return b;
}
const kennlinie = (f: (x: number) => number) => { const n = 4097, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = f(i / (n - 1) * 2 - 1); return c; };
export const GRUND = { klang: 0.9, umgebung: 0.62, stimme: 0.85, musik: 1.15 };

/** Alle Wege bis zum Ausgang. Läuft im Spiel und beim Prüfen (OfflineAudioContext) identisch. */
export class Mischpult {
  readonly klang: GainNode; readonly umgebung: GainNode; readonly stimme: GainNode; readonly musik: GainNode; readonly summe: GainNode;
  readonly klein: ConvolverNode; readonly gross: ConvolverNode; readonly sendeKlein: GainNode; readonly sendeGross: GainNode;
  constructor(readonly ctx: BaseAudioContext, ziel: AudioNode = ctx.destination) {
    const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
    this.klang = g(); this.umgebung = g(); this.stimme = g(); this.musik = g(); this.summe = g();
    const hall = (sek: number, hell: number, vor: number, saat: number) => { const c = ctx.createConvolver(); c.normalize = false; const sr = ctx.sampleRate; c.buffer = alsPuffer({ kanaele: raumImpuls(sr, sek, hell, vor, saat), sr }); c.connect(this.summe); return c; };
    this.klein = hall(0.42, 4200, 0.004, 5); this.gross = hall(1.9, 3400, 0.022, 9);
    this.sendeKlein = g(0.1); this.sendeGross = g(0.03); this.klang.connect(this.sendeKlein).connect(this.klein); this.klang.connect(this.sendeGross).connect(this.gross);
    for (const n of [this.klang, this.umgebung, this.stimme, this.musik]) n.connect(this.summe);
    // Begrenzer: Dynamikstufe gegen Dichte, Kennlinie gegen die letzten Spitzen (Decke 0,94)
    const d = ctx.createDynamicsCompressor(); d.threshold.value = -9; d.ratio.value = 10; d.knee.value = 6; d.attack.value = 0.003; d.release.value = 0.18;
    const nach = g(0.63), w = ctx.createWaveShaper(); w.curve = kennlinie((x) => { const a = Math.abs(x), k = 0.7; return Math.sign(x) * (a < k ? a : k + 0.24 * Math.tanh((a - k) / 0.24)); });
    this.summe.connect(d).connect(nach).connect(w).connect(ziel);
  }
  raum(u: Umgebung, sek = 0) { const [k, g] = UMGEBUNGEN[u].hall, t = this.ctx.currentTime; this.sendeKlein.gain.setTargetAtTime(k, t, sek / 3 + 0.001); this.sendeGross.gain.setTargetAtTime(g, t, sek / 3 + 0.001); }
  einmal(b: AudioBuffer, wann: number, o: { rate?: number; laut?: number; seite?: number; tief?: number; hall?: number; ziel?: AudioNode } = {}) {
    const c = this.ctx, q = c.createBufferSource(); q.buffer = b; q.playbackRate.value = o.rate ?? 1; const g = c.createGain(); g.gain.value = o.laut ?? 1; let n: AudioNode = q;
    if (o.tief) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.tief; f.Q.value = 0.5; n = n.connect(f); }
    n = n.connect(g); if (o.seite) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.seite)); n = n.connect(p); }
    n.connect(o.ziel ?? this.klang); if (o.hall) { const h = c.createGain(); h.gain.value = o.hall; n.connect(h).connect(this.gross); }
    q.start(wann); return q;
  }
  schleife(b: AudioBuffer, laut: number, tief: number | undefined, ziel: AudioNode, ab = 0) {
    const c = this.ctx, q = c.createBufferSource(); q.buffer = b; q.loop = true; const g = c.createGain(); g.gain.value = laut; let n: AudioNode = q;
    if (tief) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tief; f.Q.value = 0.5; n = n.connect(f); }
    n.connect(g).connect(ziel); q.start(c.currentTime, ab); return q;
  }
  musikstueck(g: Gerendert, b: AudioBuffer, hall: number) {
    const c = this.ctx, q = c.createBufferSource(); q.buffer = b; if (g.bis) { q.loop = true; q.loopStart = g.von!; q.loopEnd = g.bis; }
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = 18000; const v = c.createGain(), h = c.createGain(); h.gain.value = hall;
    q.connect(f).connect(v).connect(this.musik); v.connect(h); const s = c.createGain(); this.musikHall ??= (() => { const x = c.createGain(); x.connect(this.gross); return x; })(); h.connect(s).connect(this.musikHall);
    return { q, f, v };
  }
  musikHall?: GainNode;
  /** Trichterlautsprecher an der Decke: eng, übersteuert, ein zweiter Trichter antwortet weiter hinten */
  trichter(b: AudioBuffer, wann: number, laut = 1) {
    const c = this.ctx, q = c.createBufferSource(); q.buffer = b;
    const bq = (t: BiquadFilterType, f: number, Q: number, db = 0) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = Q; n.gain.value = db; return n; };
    const vor = c.createGain(); vor.gain.value = 3.2; const w = c.createWaveShaper(); w.curve = kennlinie((x) => Math.tanh(2.2 * x + 0.25) - Math.tanh(0.25));
    let n: AudioNode = q; for (const x of [bq('highpass', 420, 0.8), bq('highshelf', 1700, 0.7, 13), bq('peaking', 1250, 1.4, 4), vor, w, bq('highpass', 480, 0.9), bq('peaking', 1050, 3, 5), bq('peaking', 2350, 3.5, 5), bq('lowpass', 3300, 0.9), bq('lowpass', 3900, 0.7)]) n = n.connect(x);
    const g = c.createGain(); g.gain.value = 0.17 * laut; n.connect(g).connect(this.stimme);
    const e = c.createDelay(0.5), eg = c.createGain(), ef = bq('lowpass', 1700, 0.6); e.delayTime.value = 0.093; eg.gain.value = 0.36; n = g.connect(e).connect(ef).connect(eg); const p = c.createStereoPanner(); p.pan.value = 0.55; n.connect(p).connect(this.stimme);
    const h1 = c.createGain(), h2 = c.createGain(); h1.gain.value = 0.3; h2.gain.value = 0.2; g.connect(h1).connect(this.klein); g.connect(h2).connect(this.gross);
    q.start(wann); return q;
  }
}
export type { Alles, Schicht };
