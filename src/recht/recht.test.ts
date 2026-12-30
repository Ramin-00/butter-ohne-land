import { describe, expect, it } from 'vitest';
import type { Fahrt, Jahr, Ration, WarenId } from '../daten/typen';
import { grenzen, ration } from './recht';

const JAHRE: Jahr[] = [1976, 1978, 1981, 1985, 1996, 1999];
const f = (jahr: Jahr, zoll: number, hoheit: number, auslandshafen: Fahrt['auslandshafen'] = 'keiner', dauer = zoll + 0.5): Fahrt =>
  ({ jahr, stundenAusserhalbZollgebiet: zoll, stundenAusserhalbHoheit: hoheit, auslandshafen, dauer });
const fach = (r: Ration, w: WarenId) => r.faecher.find((x) => x.ware === w);
const hat = (r: Ration, w: WarenId) => !!fach(r, w);
const EPS = 0.001;

describe('1976 bis 1981: Seezollgrenze', () => {
  for (const jahr of [1976, 1978, 1981] as Jahr[]) {
    it(`${jahr}: ohne Überquerung nichts`, () => {
      expect(ration(f(jahr, 0, 0, 'keiner', 9)).stufe).toBe('keine');
      expect(ration(f(jahr, 0, 0, 'keiner', 9)).faecher).toEqual([]);
    });
    it(`${jahr}: kurz hinüber gibt klein, ohne Alkohol, Kaffee, Tee`, () => {
      const r = ration(f(jahr, 0.1, 0));
      expect(r.stufe).toBe('klein');
      for (const w of ['schnaps', 'wein', 'kaffee', 'tee'] as WarenId[]) expect(hat(r, w)).toBe(false);
      expect(fach(r, 'zigaretten')).toMatchObject({ stueck: 1, menge: '40 Stück' });
      expect(hat(r, 'butter')).toBe(true);
    });
    it(`${jahr}: acht Stunden sind die Kante`, () => {
      expect(ration(f(jahr, 8 - EPS, 5)).stufe).toBe('klein');
      expect(ration(f(jahr, 8, 5)).stufe).toBe('gross');
      expect(ration(f(jahr, 8 - 1e-9, 5)).stufe).toBe('gross'); // Rechenstaub
    });
    it(`${jahr}: acht Stunden nur im Zollfreigebiet reichen nicht (Hohe See)`, () => {
      expect(ration(f(jahr, 9, 0)).stufe).toBe('klein');
    });
    it(`${jahr}: „touch and go“ genügt`, () => {
      const r = ration(f(jahr, 3, 2, 'touch'));
      expect(r.stufe).toBe('gross');
      expect(fach(r, 'zigaretten')?.menge).toBe('200 Stück');
      expect(fach(r, 'schnaps')?.menge).toBe('1 l');
      expect(fach(r, 'wein')).toMatchObject({ stueck: 2 });
      expect(fach(r, 'kaffee')).toMatchObject({ stueck: 1, menge: '250 g' });
      expect(hat(r, 'tee')).toBe(true);
      expect(ration(f(jahr, 3, 2, 'landgang')).faecher).toEqual(r.faecher);
    });
  }
  it('Butter: 1976 zwei, 1978 und 1981 ein Kilo, klein wie groß', () => {
    for (const h of ['keiner', 'touch'] as const) {
      expect(fach(ration(f(1976, 1, 1, h)), 'butter')?.stueck).toBe(2);
      for (const j of [1978, 1981] as Jahr[]) for (const w of ['butter', 'kaese', 'fleisch'] as WarenId[]) {
        expect(fach(ration(f(j, 1, 1, h)), w)).toMatchObject({ stueck: 1, menge: '1 kg' });
      }
    }
  });
});

describe('1985: zwei Stunden außerhalb der Hoheitsgewässer', () => {
  it('die alte Linie allein gibt nichts mehr', () => expect(ration(f(1985, 5, 0)).stufe).toBe('keine'));
  it('Kante bei zwei Stunden', () => {
    expect(ration(f(1985, 3, 2 - EPS)).stufe).toBe('keine');
    const r = ration(f(1985, 3, 2));
    expect(r.stufe).toBe('klein');
    for (const w of ['schnaps', 'wein', 'kaffee', 'tee'] as WarenId[]) expect(hat(r, w)).toBe(false);
  });
  it('sechs weitere Stunden außerhalb des Zollgebiets', () => {
    expect(ration(f(1985, 8 - EPS, 2)).stufe).toBe('klein');
    expect(ration(f(1985, 8, 2)).stufe).toBe('gross');
    expect(ration(f(1985, 9, 1.9)).stufe).toBe('keine'); // die zwei Stunden bleiben Bedingung
    expect(ration(f(1985, 7.5, 7.5, 'keiner', 9)).stufe).toBe('klein'); // Fahrtdauer zählt 1985 nicht
  });
  it('dänischer Hafen gibt die große, Kaffee noch 250 g, 115 DM', () => {
    const r = ration(f(1985, 1, 0.5, 'touch'));
    expect(r.stufe).toBe('gross');
    expect(fach(r, 'kaffee')).toMatchObject({ stueck: 1, menge: '250 g' });
    expect(fach(r, 'butter')?.hinweis).toContain('115 DM');
  });
});

describe('1996: zwei Wege', () => {
  it('Dänemark nur mit Landgang', () => {
    expect(ration(f(1996, 4, 1.5, 'landgang')).stufe).toBe('gross');
    expect(ration(f(1996, 4, 1.5, 'touch')).stufe).toBe('keine');
  });
  it('Stichfahrt bleibt möglich, Stunden auf See statt Zollgebiet', () => {
    expect(ration(f(1996, 4, 2 - EPS)).stufe).toBe('keine');
    expect(ration(f(1996, 4, 2)).stufe).toBe('klein');
    expect(ration(f(1996, 7, 2, 'keiner', 8 - EPS)).stufe).toBe('klein');
    expect(ration(f(1996, 7, 2, 'keiner', 8)).stufe).toBe('gross');
  });
  it('500 g Kaffee, kein Teefach, 350 DM', () => {
    const r = ration(f(1996, 4, 1, 'landgang'));
    expect(fach(r, 'kaffee')).toMatchObject({ stueck: 2, menge: '500 g' });
    expect(hat(r, 'tee')).toBe(false);
    expect(fach(r, 'butter')?.hinweis).toContain('350 DM');
  });
});

describe('1999: acht Stunden, zwei draußen, kein Hafen', () => {
  it('beide Kanten', () => {
    expect(ration(f(1999, 7, 2, 'keiner', 8)).stufe).toBe('gross');
    expect(ration(f(1999, 7, 2, 'keiner', 8 - EPS)).stufe).toBe('keine');
    expect(ration(f(1999, 7, 2 - EPS, 'keiner', 9)).stufe).toBe('keine');
  });
  it('jeder Hafen verdirbt es', () => {
    for (const h of ['touch', 'landgang'] as const) expect(ration(f(1999, 9, 5, h, 10)).stufe).toBe('keine');
  });
});

describe('überall', () => {
  const alle: Fahrt[] = [];
  for (const j of JAHRE) for (const h of ['keiner', 'touch', 'landgang'] as const)
    for (const z of [0, 0.5, 2, 5, 8, 10]) for (const ho of [0, 1, 2, 6]) for (const d of [1, 8, 12]) alle.push(f(j, z, Math.min(z, ho), h, Math.max(z, d)));

  it('Sätze sind kurz, Quellen stehen dabei, leer heißt leer', () => {
    for (const x of alle) {
      const r = ration(x);
      expect(r.satz.length, r.satz).toBeLessThanOrEqual(90);
      expect(r.satz.length).toBeGreaterThan(20);
      expect(r.quellen.length).toBeGreaterThan(0);
      expect(new Set(r.quellen).size).toBe(r.quellen.length);
      expect(r.faecher.length === 0).toBe(r.stufe === 'keine');
      expect(new Set(r.faecher.map((y) => y.ware)).size).toBe(r.faecher.length);
      for (const y of r.faecher) { expect(y.stueck).toBeGreaterThanOrEqual(1); expect(Number.isInteger(y.stueck)).toBe(true); expect(y.menge).not.toBe(''); }
    }
  });
  it('mehr Stunden nehmen einem ohne Hafen nie etwas weg', () => {
    const rang = { keine: 0, klein: 1, gross: 2 };
    for (const j of JAHRE) {
      let vorher = 0;
      for (let t = 0; t <= 12; t += 0.25) {
        const s = rang[ration(f(j, t, Math.max(0, t - 0.75), 'keiner', t + 0.5)).stufe];
        expect(s).toBeGreaterThanOrEqual(vorher);
        vorher = s;
      }
      expect(vorher).toBe(2);
    }
  });
  it('die rote Linie springt 1985 hinaus', () => {
    expect(JAHRE.map((j) => grenzen(j).rot)).toEqual(['seezollgrenze', 'seezollgrenze', 'seezollgrenze', 'hoheitsgrenze', 'hoheitsgrenze', 'hoheitsgrenze']);
    for (const j of JAHRE) {
      const g = grenzen(j);
      expect(g.linien.find((l) => l.linie === g.rot)?.zaehlt).toBe(true);
      expect(g.quellen.length).toBeGreaterThan(0);
    }
  });
});
