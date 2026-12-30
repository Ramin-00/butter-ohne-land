/**
 * RECHT. Was eine Fahrt nach der Einreise-Freimengen-Verordnung (EF-VO) hergibt.
 * Rein: keine Szene, kein three. Grundlage ist der Wortlaut im Bundesgesetzblatt, nicht die Presse.
 *
 * Vereinfachungen (alle bewusst):
 * V1  Ein Fach ist ein Handgriff, keine Rechtsmenge. Was kein ganzes Stück ergibt (40 Zigaretten = zwei
 *     Schachteln), steht als `stueck: 1` mit wahrer `menge` und `hinweis` im Tablett.
 * V2  Butter, Käse, Fleisch, Schokolade hatten nur 1978 bis 1982 eigene Grenzen (je 1 kg; Schokolade nie).
 *     Sonst fielen sie unter „andere Waren“ bis zu einer Wertgrenze für alles zusammen. Die Stückzahl ist dann
 *     ein Spielmaß. 1976: 2 kg Butter und 3 kg Käse/Wurst zusammen, wie es die Presse als üblich nennt
 *     [Q-N-PR-08, Q-PRESSE-02]; im Verordnungstext steht diese Grenze nicht. Ab 1985: je 1.
 * V3  Spirituosen und Schaumwein sind Alternativen (1 l über 22 % ODER 2 l darunter). Das Spiel führt nur den Liter Schnaps.
 *     Der stille Wein (2 l) kommt nach dem Text hinzu.
 * V4  Kleine Ration 1976 bis 1981 ohne Wein: § 3 Abs. 5 Satz 2 schließt alkoholische Getränke, Kaffee und Tee aus;
 *     so auch die Bundesregierung vor dem EuGH [Q-EU-03]. Der SPIEGEL nennt 1985 rückblickend zusätzlich
 *     zwei Liter Sekt oder Wein [Q-PRESSE-01]. Wir folgen dem Text und nennen den Widerspruch in der Akte.
 * V5  1996 zählt Dänemark nur mit Landgang. So verlangt es der EuGH [Q-EU-02, Q-EU-03], so schildert es ein Kapitän der
 *     „Baltic Star“ [Q-N-PR-13]. Der Wortlaut der EF-VO spricht nur vom ausländischen Hafen.
 * V6  1999 unter acht Stunden: nichts. Die Oberfinanzdirektion verlangte 8 Stunden, davon 2 draußen, ohne Hafen
 *     [Q-REG-06]. Der bloße Text der EF-VO hätte nach zwei Stunden noch die kleine Menge zugelassen.
 * V7  Mindestalter (1974: 15 Jahre für Tabak, Alkohol, Kaffee), Wohnsitz und Häufigkeit der Reisen bleiben außer Betracht.
 */
import type { Fach, Fahrt, Jahr, Ration, Stufe, WarenId } from '../daten/typen';

const KLEIN = 1e-6; // Rechenstaub vom gezeichneten Kurs soll niemanden um seine Butter bringen
const mind = (wert: number, grenze: number) => wert >= grenze - KLEIN;

const fach = (ware: WarenId, stueck: number, menge: string, hinweis?: string): Fach =>
  hinweis ? { ware, stueck, menge, hinweis } : { ware, stueck, menge };

/** Wertgrenze für „andere Waren“ in DM, § 2 Abs. 1 EF-VO in der jeweiligen Fassung */
export const WERTGRENZE: Record<Jahr, number> = { 1976: 100, 1978: 100, 1981: 100, 1985: 115, 1996: 350, 1999: 350 };

/** Quellen der Mengen je Jahr */
const MENGENQUELLEN: Record<Jahr, string[]> = {
  1976: ['Q-ZOLL-02', 'Q-N-PR-08'],
  1978: ['Q-ZOLL-02', 'Q-N-ZA-02'],
  1981: ['Q-ZOLL-02', 'Q-N-ZA-02'],
  1985: ['Q-ZOLL-02', 'Q-N-ZA-08'],
  1996: ['Q-N-ZA-14', 'Q-N-ZA-15', 'Q-N-ZA-16'],
  1999: ['Q-N-ZA-14', 'Q-N-ZA-15', 'Q-N-ZA-16'],
};

function lebensmittel(jahr: Jahr): Fach[] {
  if (jahr === 1978 || jahr === 1981) {
    return [fach('butter', 1, '1 kg'), fach('kaese', 1, '1 kg'), fach('fleisch', 1, '1 kg')];
  }
  const wert = `zusammen bis ${WERTGRENZE[jahr]} DM`;
  return jahr === 1976
    ? [fach('butter', 2, '2 kg', wert), fach('kaese', 2, '2 kg', wert), fach('fleisch', 1, '1 kg', wert)]
    : [fach('butter', 1, '1 kg', wert), fach('kaese', 1, '1 kg', wert), fach('fleisch', 1, '1 kg', wert)];
}

function faecher(jahr: Jahr, stufe: Stufe): Fach[] {
  if (stufe === 'keine') return [];
  const wert = `zusammen bis ${WERTGRENZE[jahr]} DM`;
  const immer = [...lebensmittel(jahr), fach('schokolade', 1, 'nach Wert', wert), fach('parfuem', 1, '50 g')];
  if (stufe === 'klein') return [...immer, fach('zigaretten', 1, '40 Stück', 'zwei Schachteln, keine Stange')];
  return [
    ...immer,
    fach('zigaretten', 1, '200 Stück', 'eine Stange'),
    fach('schnaps', 1, '1 l'),
    fach('wein', 2, '2 l'),
    // 500 g Kaffee seit 1.1.1986 [Q-N-ZA-10]; die eigene Teegrenze fehlt in der Fassung von 1993 [Q-N-ZA-14]
    ...(jahr >= 1996 ? [fach('kaffee', 2, '500 g')] : [fach('kaffee', 1, '250 g'), fach('tee', 1, '100 g')]),
  ];
}

interface Befund { stufe: Stufe; satz: string; quellen: string[] }

/** 1976, 1978, 1981: § 3 Abs. 5 EF-VO 1974. Das Urteil vom 7.7.1981 änderte an Bord zunächst nichts. */
function bis1982(f: Fahrt): Befund {
  const hafen = f.auslandshafen !== 'keiner';
  if (hafen) {
    return {
      stufe: 'gross',
      satz: f.auslandshafen === 'touch'
        ? 'Zwei Leinen fest, zwei Leinen los. Fürs Gesetz kommt ihr aus dem Ausland.'
        : 'Ihr kommt aus einem ausländischen Hafen. Das gibt das große Tablett.',
      quellen: f.jahr === 1976 ? ['Q-EU-03'] : f.jahr === 1978 ? ['Q-EU-03', 'Q-EU-01'] : ['Q-REG-04', 'Q-N-ZA-24', 'Q-EU-01'],
    };
  }
  if (f.stundenAusserhalbZollgebiet <= KLEIN) {
    return { stufe: 'keine', satz: 'Die Linie nicht überquert: Für den Zoll wart ihr nie weg.', quellen: ['Q-EU-01'] };
  }
  // „von der Hohen See kommt“ UND acht Stunden außerhalb des Zollgebiets
  if (mind(f.stundenAusserhalbZollgebiet, 8) && f.stundenAusserhalbHoheit > KLEIN) {
    return { stufe: 'gross', satz: 'Acht Stunden jenseits der Linie. Das Gesetz hält euch für Reisende.', quellen: ['Q-EU-03'] };
  }
  return { stufe: 'klein', satz: 'Kurz über die Linie: Butter ja. Schnaps, Kaffee und Tee bleiben zu.', quellen: ['Q-EU-03', 'Q-EU-01'] };
}

/** ab 1.10.1985: § 3 Abs. 5 in der Fassung der 4. ÄndVO */
function ab1985(f: Fahrt): Befund {
  const quellen = ['Q-N-ZA-08', 'Q-PRESSE-01'];
  if (f.auslandshafen !== 'keiner') return { stufe: 'gross', satz: 'Aus einem dänischen Hafen zurück: Das große Tablett bleibt offen.', quellen };
  if (!mind(f.stundenAusserhalbHoheit, 2)) {
    return { stufe: 'keine', satz: 'Keine zwei Stunden draußen: Jetzt gibt es gar nichts mehr.', quellen };
  }
  // „mindestens sechs weitere Stunden außerhalb des Zollgebiets“
  if (mind(f.stundenAusserhalbZollgebiet, 8)) return { stufe: 'gross', satz: 'Zwei Stunden ganz draußen und sechs dazu. Alles ist offen.', quellen };
  return { stufe: 'klein', satz: 'Zwei Stunden ganz draußen: Butter ja. Schnaps und Kaffee erst nach acht.', quellen };
}

/** Binnenmarkt mit Übergangsfrist. Zwei Wege: Dänemark (Umsatzsteuergesetz) oder weiter die Stichfahrt (EF-VO). */
function von1996(f: Fahrt): Befund {
  if (f.auslandshafen === 'landgang') {
    return { stufe: 'gross', satz: 'In Dänemark an Land gewesen: Das große Tablett, bis zum 30. Juni 1999.', quellen: ['Q-ZOLL-06', 'Q-EU-06', 'Q-N-PR-13'] };
  }
  const quellen = ['Q-N-ZA-16', 'Q-N-ZA-23'];
  if (mind(f.stundenAusserhalbHoheit, 2)) {
    // seit 1.1.1995: „sechs weitere Stunden auf See“, also Fahrtdauer statt Zollgebiet
    return mind(f.dauer, 8)
      ? { stufe: 'gross', satz: 'Acht Stunden auf See, zwei davon ganz draußen. Auch das gilt noch.', quellen }
      : { stufe: 'klein', satz: 'Zwei Stunden ganz draußen: ein kleines Tablett, ohne Schnaps und Kaffee.', quellen };
  }
  return f.auslandshafen === 'touch'
    ? { stufe: 'keine', satz: 'Nur angetickt zählt nicht mehr. Wer nach Dänemark fährt, steigt aus.', quellen: ['Q-EU-02', 'Q-EU-03', 'Q-N-PR-13'] }
    : { stufe: 'keine', satz: 'Weder Dänemark noch zwei Stunden draußen: Das Tablett bleibt leer.', quellen };
}

/** ab 1.7.1999: nur noch die Fahrt ohne Hafen, wie die Oberfinanzdirektion sie beschrieb */
function ab1999(f: Fahrt): Befund {
  if (f.auslandshafen !== 'keiner') {
    return { stufe: 'keine', satz: 'Seit Juli ist Dänemark kein Ausland mehr. Ein Hafen verdirbt alles.', quellen: ['Q-KOM-01', 'Q-REG-06'] };
  }
  const quellen = ['Q-REG-06', 'Q-REG-05'];
  if (!mind(f.stundenAusserhalbHoheit, 2)) return { stufe: 'keine', satz: 'Zwei Stunden müssen ganz draußen liegen. Sonst zählt der Tag nicht.', quellen };
  if (!mind(f.dauer, 8)) return { stufe: 'keine', satz: 'Noch keine acht Stunden auf See. Das Tablett bleibt zu.', quellen };
  return { stufe: 'gross', satz: 'Acht Stunden Wasser, zwei davon draußen, kein Hafen. Ein letztes Mal alles.', quellen };
}

export function ration(f: Fahrt): Ration {
  const b = f.jahr <= 1981 ? bis1982(f) : f.jahr === 1985 ? ab1985(f) : f.jahr === 1996 ? von1996(f) : ab1999(f);
  const mengen = b.stufe === 'keine' ? [] : MENGENQUELLEN[f.jahr];
  const grund = f.jahr <= 1981 ? ['Q-ZOLL-02'] : [];
  return { stufe: b.stufe, faecher: faecher(f.jahr, b.stufe), satz: b.satz, quellen: [...new Set([...grund, ...b.quellen, ...mengen])] };
}

export type Linie = 'seezollgrenze' | 'hoheitsgrenze' | 'daenischer_hafen';
export interface Grenze {
  linie: Linie;
  /** ändert diese Linie in diesem Jahr etwas am Tablett? */ zaehlt: boolean;
  /** Stunden jenseits der Linie, ab denen sie wirkt; 0 = Überqueren oder Festmachen genügt */ stunden: number;
  hinweis: string;
}
export interface Grenzen {
  linien: Grenze[];
  /** die Linie, die auf der Karte rot gedruckt gehört */ rot: 'seezollgrenze' | 'hoheitsgrenze';
  hinweis: string;
  quellen: string[];
}

const ALT: Grenzen = {
  rot: 'seezollgrenze',
  linien: [
    { linie: 'seezollgrenze', zaehlt: true, stunden: 0, hinweis: 'Überqueren gibt das kleine Tablett, acht Stunden jenseits das große.' },
    { linie: 'hoheitsgrenze', zaehlt: false, stunden: 0, hinweis: 'Liegt weiter draußen. Für die kurze Fahrt ohne Bedeutung.' },
    { linie: 'daenischer_hafen', zaehlt: true, stunden: 0, hinweis: 'Festmachen genügt.' },
  ],
  hinweis: 'Die Zollgrenze liegt näher am Ufer als die Grenze des Staates.',
  quellen: ['Q-ZOLL-02', 'Q-EU-01', 'Q-EU-03'],
};

/** Welche Linien auf der Karte in diesem Jahr zählen. */
export function grenzen(jahr: Jahr): Grenzen {
  if (jahr <= 1981) return ALT;
  if (jahr === 1985) return {
    rot: 'hoheitsgrenze',
    linien: [
      { linie: 'seezollgrenze', zaehlt: true, stunden: 8, hinweis: 'Zählt nur noch für die sechs weiteren Stunden.' },
      { linie: 'hoheitsgrenze', zaehlt: true, stunden: 2, hinweis: 'Zwei Stunden jenseits, sonst bleibt alles zu.' },
      { linie: 'daenischer_hafen', zaehlt: true, stunden: 0, hinweis: 'Gibt weiter das große Tablett.' },
    ],
    hinweis: 'Die Linie, auf die es ankommt, ist hinausgesprungen: von der Zollgrenze zur Hoheitsgrenze.',
    quellen: ['Q-N-ZA-08', 'Q-PRESSE-01'],
  };
  // Das Küstenmeer wurde 1994 ausgeweitet. Für die Freimengen blieb es bei der alten Linie.
  const nach1994 = 'Der Staat reicht seit 1994 weiter hinaus. Für die Butter gilt die alte Linie.';
  return {
    rot: 'hoheitsgrenze',
    linien: [
      { linie: 'seezollgrenze', zaehlt: false, stunden: 0, hinweis: 'Kommt in der Regel nicht mehr vor. Gezählt werden Stunden auf See.' },
      { linie: 'hoheitsgrenze', zaehlt: true, stunden: 2, hinweis: 'Zwei Stunden jenseits, acht Stunden auf See insgesamt.' },
      jahr === 1996
        ? { linie: 'daenischer_hafen', zaehlt: true, stunden: 0, hinweis: 'Mit Landgang gibt es das große Tablett.' }
        : { linie: 'daenischer_hafen', zaehlt: true, stunden: 0, hinweis: 'Wer dort festmacht, bekommt nichts mehr.' },
    ],
    hinweis: nach1994,
    quellen: jahr === 1996 ? ['Q-N-ZA-16', 'Q-N-ZA-23', 'Q-ZOLL-06'] : ['Q-N-ZA-16', 'Q-REG-06', 'Q-KOM-01'],
  };
}
