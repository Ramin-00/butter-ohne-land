import { describe, expect, it } from 'vitest';
import { ORTE } from '../../daten/kueste';
import { holeFeld, type P } from './feld';
import { STD_JE_EINHEIT, Stift } from './pfad';

const START: P = [-0.405, 0.9];
const neu = (budget = 9) => new Stift(holeFeld(), START, ORTE.roedby, { zoll: 0.34, hoheit: 0.6, ddrSperre: 0.115 }, STD_JE_EINHEIT, budget);
/** führt die Hand gleichmäßig über Wegpunkte und lässt den Stift aufholen */
const zeichne = (s: Stift, wege: P[]) => { const was = new Set<string>(); let a: P = [...s.spitze]; for (const b of wege) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.015); for (let i = 1; i <= n; i++) was.add(s.fuehre([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], 1 / 60)); for (let i = 0; i < 40; i++) was.add(s.fuehre(b, 1 / 60)); a = b; } return was; };

describe('Stift', () => {
  it('fährt über die Linie und rastet zu Hause ein', () => { const s = neu(); expect(zeichne(s, [[-0.1, 0.5], [0, 0.4], [-0.2, 0.42], START]).has('schliesst')).toBe(true); expect(s.zu).toBe(true); const m = s.messung(); expect(m.zoll).toBeGreaterThan(0); expect(m.hoheit).toBe(0); expect(m.dauer).toBeLessThan(1.4); });
  it('radiert beim Zurückfahren über die eigene Linie', () => { const s = neu(); zeichne(s, [[-0.1, 0.5]]); const l = s.messung().laenge; expect(zeichne(s, [[-0.25, 0.697]]).has('radiert')).toBe(true); expect(s.messung().laenge).toBeLessThan(l * 0.7); });
  it('läuft nie über Land', () => { const s = neu(); zeichne(s, [[-0.62, 0.75], [-0.9, 0.62], [-1.2, 0.2]]); for (const p of s.punkte.slice(3)) expect(s.frei(...p)).toBeGreaterThan(-0.008); });
  it('hält an, wenn der Tag um ist', () => { const s = neu(0.5); zeichne(s, [[0.3, 0.1], [0.9, -0.3]]); expect(s.leer).toBe(true); expect(s.messung().dauer).toBeLessThan(0.52); });
  it('macht in Rødby fest, und Radieren löst die Leinen', () => { const s = neu(); expect(zeichne(s, [[0.3, -0.3], [ORTE.roedby[0], ORTE.roedby[1]]]).has('roedby')).toBe(true); expect(s.hafen).not.toBeNull(); expect(s.messung().dauer).toBeGreaterThan(1.5); s.zurueck(0.1); expect(s.hafen).toBeNull(); });
});
