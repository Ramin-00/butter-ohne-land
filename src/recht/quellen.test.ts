import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { AKTE, WARUM, ZAHLEN } from '../daten/akte';
import { QUELLEN, quelle } from '../daten/quellen';
import type { Jahr } from '../daten/typen';
import { grenzen, ration } from './recht';

const fehlend = (ids: string[]) => ids.filter((id) => !quelle(id));
const KENNUNG = /Q-[A-Z]+(?:-[A-Z]+)?-\d+/g;

describe('Quellen', () => {
  it('Kennungen eindeutig, Links vollständig', () => {
    expect(new Set(QUELLEN.map((q) => q.id)).size).toBe(QUELLEN.length);
    for (const q of QUELLEN) { expect(q.url).toMatch(/^https?:\/\/\S+$/); expect(q.belegt.length).toBeGreaterThan(20); }
  });
  it('die Akte nennt nur vorhandene Quellen', () => {
    const e = AKTE.flatMap((k) => [...k.stimmt, ...k.erfunden, ...k.offen]);
    expect(fehlend(e.flatMap((x) => x.quellen))).toEqual([]);
    expect(fehlend([...WARUM.stimmen.flatMap((s) => s.quellen), ...ZAHLEN.fragen.flatMap((z) => z.angaben.map((a) => a.quelle))])).toEqual([]);
    for (const k of AKTE) for (const s of k.stimmt) expect(s.quellen.length, s.text).toBeGreaterThan(0);
  });
  it('Recht und Grenzen auch', () => {
    for (const jahr of [1976, 1978, 1981, 1985, 1996, 1999] as Jahr[]) {
      expect(fehlend(grenzen(jahr).quellen)).toEqual([]);
      for (const auslandshafen of ['keiner', 'touch', 'landgang'] as const) for (const t of [0, 1, 3, 9])
        expect(fehlend(ration({ jahr, stundenAusserhalbZollgebiet: t, stundenAusserhalbHoheit: t / 1.2, auslandshafen, dauer: t }).quellen)).toEqual([]);
    }
  });
  it('das Drehbuch auch', () => {
    const ordner = new URL('../drehbuch/', import.meta.url);
    const ids = readdirSync(ordner).filter((d) => d.endsWith('.ts')).flatMap((d) => readFileSync(new URL(d, ordner), 'utf8').match(KENNUNG) ?? []);
    expect(fehlend([...new Set(ids)])).toEqual([]);
  });
});
