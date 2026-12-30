/**
 * AKTENEINSICHT. Was am Ende auf dem Tisch liegt: was stimmt, was erfunden ist, was offen bleibt.
 * Jede Kennung in `quellen` steht in quellen.ts (geprüft in src/recht/quellen.test.ts).
 * Wörtliches steht in Anführungszeichen und nennt seine Quelle.
 */
export interface AkteEintrag { text: string; quellen: string[] }
export interface AkteKapitel {
  /** wie Abschnitt.id im Drehbuch; Kapitel 7 heißt dort 'land' */ id: string;
  jahr: string; titel: string;
  stimmt: AkteEintrag[]; erfunden: AkteEintrag[]; offen: AkteEintrag[];
}
export interface Perspektive { wer: string; satz: string; text: string; quellen: string[] }
export interface Schaetzung { zahl: string; wer: string; quelle: string }
export interface Zahlenstreit { frage: string; angaben: Schaetzung[]; anmerkung: string }

export const AKTE_UEBERSCHRIFTEN = { stimmt: 'Was stimmt', erfunden: 'Was erfunden ist', offen: 'Was wir nicht wissen' } as const;

export const AKTE_VORWORT =
  'Die Goldbutt hat es nie gegeben, Wiebke auch nicht. Die Linie auf dem Wasser schon. Hier liegt offen, worauf sich dieses Spiel stützt und wo es rät.';

export const AKTE: AkteKapitel[] = [
  {
    id: '1976', jahr: '1976', titel: 'Über die Linie',
    stimmt: [
      { text: 'Wer mit dem Schiff über die Seezollgrenze fuhr, durfte auf dem Rückweg kleine Mengen abgabenfrei mitbringen. Ein fremdes Land musste niemand sehen.', quellen: ['Q-ZOLL-02', 'Q-EU-01'] },
      { text: 'Schnaps, Kaffee und Tee gab es auf der kurzen Fahrt nicht. Dafür musste das Schiff aus einem ausländischen Hafen kommen oder acht Stunden draußen bleiben.', quellen: ['Q-ZOLL-02', 'Q-EU-03'] },
      { text: 'Die Busse kamen vor dem Morgengrauen, auch im Winter. An Bord wurde Skat gespielt, getrunken und eingekauft.', quellen: ['Q-REG-20', 'Q-N-PR-01'] },
      { text: 'Butter war auf dem Schiff ungefähr halb so teuer wie an Land.', quellen: ['Q-REG-20'] },
    ],
    erfunden: [
      { text: 'Wiebke, ihr Vater, Käthe und Erwin, Kapitän Thode, der Zollbeamte Rohwer. Auch die Goldbutt und der Laden in Niendorf.', quellen: [] },
      { text: 'Alle Gespräche. Nur der Aufruf am Mikrofon, „Nummer zehn, zum Einkauf bitte“, stand so 1981 im Spiegel.', quellen: ['Q-REG-04'] },
    ],
    offen: [
      { text: 'Wann die erste Butterfahrt ablegte. Für Travemünde ist das Jahr 1966 genannt, in einem späten Jubiläumstext. Oft liest man 1953, ohne Beleg.', quellen: ['Q-REG-14', 'Q-N-PR-13'] },
      { text: 'Von welchem Steg die Butterschiffe fuhren. Ein Foto von 1974 zeigt zwei von ihnen am Kai vor der Vorderreihe. Mehr sagt es nicht.', quellen: ['Q-N-KO-75'] },
      { text: 'Wie viel Butter vor 1978 erlaubt war. Die Zeitung schreibt zwei Kilo. In der Verordnung haben wir diese Zahl nicht gefunden.', quellen: ['Q-N-PR-08', 'Q-ZOLL-02'] },
    ],
  },
  {
    id: '1978', jahr: '1978', titel: 'Ein Kilo',
    stimmt: [
      { text: 'Seit dem 1. Februar 1978 waren je ein Kilogramm Butter, Käse und Fleisch frei. Mehr nicht.', quellen: ['Q-N-ZA-02'] },
      { text: 'Die Reeder sprachen sich mit dem Zoll ab und zahlten die Abgaben für das zweite Kilo selbst.', quellen: ['Q-PRESSE-02'] },
      { text: 'Die EG drohte 1977 mit einer Klage gegen die Butterfahrten. Der Bundeskanzler verteidigte sie im Kabinett, auch wegen der Rentner.', quellen: ['Q-N-PR-02'] },
    ],
    erfunden: [
      { text: 'Der Teller mit den Münzen. Dass gezahlt wurde, ist belegt. Wie es an der Kasse aussah, haben wir uns ausgedacht.', quellen: ['Q-PRESSE-02'] },
      { text: 'Die Frau im dritten Stock.', quellen: [] },
    ],
    offen: [
      { text: 'Wie lange die Reeder das zweite Kilo bezahlten und wie viel es sie kostete.', quellen: ['Q-PRESSE-02'] },
      { text: 'Was der Zoll am Kai wirklich kontrollierte. Einen Bericht darüber haben wir für Travemünde nicht gefunden.', quellen: [] },
    ],
  },
  {
    id: '1981', jahr: '1981', titel: 'Nummer zehn',
    stimmt: [
      { text: 'Die Fahrgäste wurden nach Nummern zum Einkauf gerufen. Der Spiegel machte daraus im Juli 1981 eine Überschrift.', quellen: ['Q-REG-04', 'Q-N-PR-10'] },
      { text: 'Schiffe legten im Ausland nur für Sekunden an. Das hieß „touch and go“.', quellen: ['Q-REG-04'] },
      { text: 'Am 7. Juli 1981 entschied der Europäische Gerichtshof: Wer nur symbolisch an Land geht, kommt nicht aus einem anderen Land zurück.', quellen: ['Q-EU-01'] },
      { text: 'An Bord änderte das zunächst nichts. Im Oktober wurde im Bundestag noch gefragt, wann das Urteil umgesetzt wird.', quellen: ['Q-N-RE-29', 'Q-N-ZA-24'] },
    ],
    erfunden: [
      { text: 'Die Radiomeldung. Wir haben sie nach dem Urteil geschrieben.', quellen: ['Q-EU-01'] },
      { text: 'Ladendiebe auf der Goldbutt. Einen Beleg für Diebstahl an Bord haben wir nicht.', quellen: [] },
      { text: 'Die leere Stunde im Laden. Dass Händler an der Küste klagten, ist belegt.', quellen: ['Q-N-PR-01'] },
    ],
    offen: [
      { text: 'Wie viele Läden wegen der Butterfahrten schließen mussten. Der Einzelhandel sprach von Hunderten, das Gutachten der Reeder widersprach.', quellen: ['Q-N-PR-08'] },
      { text: 'Was die Verkäuferinnen verdienten und wie lange ihr Tag war. In unseren Quellen kommen sie kaum zu Wort.', quellen: [] },
    ],
  },
  {
    id: '1985', jahr: '1985', titel: 'Zwei Stunden',
    stimmt: [
      { text: '1984 stellte der Gerichtshof fest, dass die Bundesrepublik gegen den EWG-Vertrag verstoßen hatte. Er verlangte einen wirklichen Landgang.', quellen: ['Q-EU-03', 'Q-EU-02'] },
      { text: 'Im selben Jahr wies der Bundesfinanzhof Klagen von Händlern als unzulässig ab. Recht in Luxemburg half ihnen in München nicht.', quellen: ['Q-ZOLL-03'] },
      { text: 'Seit dem 1. Oktober 1985 zählte ohne Auslandshafen eine andere Linie: zwei Stunden außerhalb der Hoheitsgewässer.', quellen: ['Q-N-ZA-08'] },
      { text: 'Ein Kapitän in Travemünde rechnete damals mit nur noch drei statt fünf Fahrten am Tag. Wer Dänemark anlief, bekam weiter die große Ration.', quellen: ['Q-PRESSE-01'] },
    ],
    erfunden: [
      { text: 'Der Brief des Vaters und das Urteil in seinem Fenster.', quellen: [] },
      { text: 'Der Sturm an diesem Tag. Eine Fahrt bei Windstärke sechs bis sieben ist für 1981 beschrieben, vor Fehmarn.', quellen: ['Q-N-PR-10'] },
      { text: 'Johann Harms hat nicht selbst geklagt. Geklagt haben die Rewe-Handelsgesellschaft Nord und einzelne Märkte, einer davon in Niendorf.', quellen: ['Q-EU-02', 'Q-EU-08'] },
    ],
    offen: [
      { text: 'Wie viele Läden nach 1985 wieder Kundschaft fanden. Dazu haben wir keine Zahl.', quellen: [] },
      { text: 'Ob zwei Stunden genau die gemessenen zwei Stunden waren. Wer das prüfte und wie, steht in keiner unserer Quellen.', quellen: [] },
    ],
  },
  {
    id: '1996', jahr: '1996', titel: 'Balsam',
    stimmt: [
      { text: 'Eine Reportage des NDR begleitete 1996 Stammgäste der „Baltic Star“: Sammelbus nach Travemünde, Knobeln, Bingo, Tanzen.', quellen: ['Q-REG-16'] },
      { text: 'Um Butter ging es vielen nicht mehr. Es ging darum, nicht allein zu Hause zu sitzen.', quellen: ['Q-REG-16'] },
      { text: 'Der Binnenmarkt war seit 1993 da, der steuerfreie Verkauf auf dem Weg nach Dänemark blieb. Die Frist lief bis zum 30. Juni 1999.', quellen: ['Q-EU-06', 'Q-ZOLL-06'] },
      { text: 'Auch die Fahrt ganz ohne Hafen gab es weiter.', quellen: ['Q-N-ZA-23', 'Q-N-ZA-16'] },
    ],
    erfunden: [
      { text: 'Käthe, Gerda und alle, die im Salon sitzen. Die Frauen der Reportage sind andere, und sie gehören sich selbst.', quellen: ['Q-REG-16'] },
      { text: 'Zwei Kleinigkeiten haben wir uns aus dem Text zur Reportage geliehen: die Zigaretten für den Schwiegersohn und den Freitag zu Hause. Dort ist freitags Waschtag.', quellen: ['Q-REG-16'] },
    ],
    offen: [
      { text: 'Den Film selbst haben wir nicht gesehen, nur den Text der Produktionsfirma.', quellen: ['Q-REG-16'] },
      { text: 'Was die Waren in den Neunzigerjahren an Bord kosteten. Belegte Bordpreise haben wir nur aus den Jahren davor.', quellen: [] },
    ],
  },
  {
    id: '1999', jahr: '1999', titel: 'Acht Stunden',
    stimmt: [
      { text: 'Am 30. Juni 1999 endete der steuerfreie Verkauf auf Reisen innerhalb der EU.', quellen: ['Q-KOM-01', 'Q-EU-06'] },
      { text: 'Übrig blieb eine Fahrt nach nirgendwo: acht Stunden auf See, zwei davon außerhalb der Hoheitsgewässer, kein Hafen.', quellen: ['Q-REG-06', 'Q-REG-07'] },
      { text: 'Ob das erlaubt war, darüber stritten Reeder und Oberfinanzdirektion noch Ende Juni.', quellen: ['Q-REG-05'] },
      { text: 'Anfang September 1999 fuhr die „Baltic Star“ ihre letzten acht Stunden ab Travemünde, mit 700 Gästen.', quellen: ['Q-REG-08'] },
    ],
    erfunden: [
      { text: 'Die letzte Fahrt der Goldbutt. Sie leiht sich den Monat von der „Baltic Star“.', quellen: ['Q-REG-08'] },
      { text: 'Die leeren Regale im September. Halb leere sind für den 30. Juni beschrieben, auf einem Schiff ab Damp.', quellen: ['Q-N-PR-12'] },
      { text: 'Das verzollte Kilo Butter.', quellen: [] },
    ],
    offen: [
      { text: 'Welches die allerletzte Fahrt ab Travemünde war. Ein Rundfunkmanuskript nennt den 30. Juni, die Zeitung von damals den September.', quellen: ['Q-N-PR-13', 'Q-REG-08'] },
      { text: 'Was aus den Stammgästen wurde.', quellen: [] },
    ],
  },
  {
    id: 'land', jahr: '1999', titel: 'Mit Land',
    stimmt: [
      { text: 'Butterfahrten ohne Hafen endeten in Schleswig-Holstein im Oktober 2000, mit der „Dania“ ab Flensburg.', quellen: ['Q-N-ZA-18', 'Q-REG-09'] },
      { text: 'Kurze Ausflüge ab Travemünde gab es weiter. An Bord war dann alles versteuert.', quellen: ['Q-REG-30'] },
    ],
    erfunden: [
      { text: 'Die Küche, das Brot und dass die drei je an einem Tisch saßen.', quellen: [] },
    ],
    offen: [
      { text: 'Ob sich Menschen wie Käthe und Johann je versöhnt haben. Oder ob sie es gar nicht mussten.', quellen: [] },
    ],
  },
];

/** Warum das alles? Fünf Stimmen, keine hat allein recht. */
export const WARUM: { titel: string; einleitung: string; stimmen: Perspektive[]; schluss: string } = {
  titel: 'Warum das alles?',
  einleitung: 'Niemand hier war böse. Alle hatten einen Grund. Der erste Satz ist jeweils unserer, kein Zitat.',
  stimmen: [
    { wer: 'Die Fahrgäste', satz: 'Es war billig, und es war ein Tag am Meer.',
      text: 'Viele waren Rentnerinnen und Rentner. Sie sparten bei Butter, Kaffee und Zigaretten. Später kamen manche mehrmals in der Woche, gegen das Alleinsein.', quellen: ['Q-REG-20', 'Q-REG-04', 'Q-REG-16'] },
    { wer: 'Der Einzelhandel', satz: 'Wir zahlen Steuern, die Schiffe nicht.',
      text: 'Kaufleute an der Küste verloren Kundschaft an eine Konkurrenz, mit der sie nicht mithalten konnten. Verbände rechneten hohe Verluste vor. Eine Klage der Rewe-Handelsgesellschaft Nord kam bis nach Luxemburg.', quellen: ['Q-N-PR-01', 'Q-N-PR-08', 'Q-EU-01'] },
    { wer: 'Die Reeder', satz: 'Ohne den Laden fährt das Schiff nicht.',
      text: 'Der Verkauf bezahlte die Reise, die Fahrkarte kostete fast nichts. Daran hingen Arbeitsplätze auf See und an Land. Wie viele, kommt darauf an, wen man fragt.', quellen: ['Q-PRESSE-02', 'Q-REG-10', 'Q-REG-08'] },
    { wer: 'Zoll und Staat', satz: 'Erlaubt, aber nicht gewollt. Oder umgekehrt.',
      text: 'Dem Staat entgingen Steuern, und doch zögerte er. Der Bundeskanzler selbst nahm die Butterfahrt der Rentner in Schutz. So änderte Bonn die Regeln in kleinen Schritten, oft erst nach einem Urteil.', quellen: ['Q-N-PR-02', 'Q-REG-04', 'Q-N-RE-29', 'Q-N-ZA-08'] },
    { wer: 'Die EG-Kommission', satz: 'Eine Zollunion kennt keine Rundfahrt.',
      text: 'Freimengen waren für Reisende gedacht, die wirklich woanders gewesen sind. Ein Land, das sie auch an Umkehrer vergab, bekam einen Vorteil, den die anderen nicht hatten.', quellen: ['Q-EU-01', 'Q-EU-03', 'Q-PRESSE-01'] },
  ],
  schluss: 'Das Gesetz hat eine Linie gezogen. Auf welcher Seite man stand, hing davon ab, ob man Butter kaufte oder verkaufte.',
};

/** Zahlen und wer sie nennt. Fast alle Schätzungen kommen von jemandem, dem sie nützen. */
export const ZAHLEN: { titel: string; einleitung: string; fragen: Zahlenstreit[] } = {
  titel: 'Zahlen und wer sie nennt',
  einleitung: 'Dieselben Schiffe, dieselben Jahre, ganz verschiedene Zahlen. Lies zuerst, wer zählt.',
  fragen: [
    { frage: 'Wie viele fuhren mit?',
      angaben: [
        { zahl: 'über 5 Millionen', wer: 'Die Zeit, für 1975, Flensburg bis Travemünde', quelle: 'Q-REG-20' },
        { zahl: 'fast 3 Millionen', wer: 'Gutachten für die Reeder, für 1976, nur Ausflugsschiffe', quelle: 'Q-N-PR-08' },
        { zahl: '9,88 Millionen', wer: 'Oberfinanzdirektion Kiel, geschätzt und gezählt, laut Spiegel, für 1980', quelle: 'Q-REG-04' },
        { zahl: '10,6 Millionen', wer: 'Gutachten für die Reeder, für 1979, davon rund 70 Prozent auf Fähren', quelle: 'Q-N-RE-33' },
      ],
      anmerkung: 'Mal sind die großen Fähren dabei, mal nicht. Und gezählt werden Fahrten, nicht Menschen. Wer fünfmal in der Woche fuhr, zählt fünfmal.' },
    { frage: 'Wie viel Steuer entging dem Staat im Jahr?',
      angaben: [
        { zahl: 'rund 500 Millionen DM', wer: 'der Einzelhandel, 1976; 1981 noch etwas mehr', quelle: 'Q-N-PR-01' },
        { zahl: '300 Millionen DM', wer: 'Finanzminister Matthöfer, 1981', quelle: 'Q-REG-04' },
        { zahl: '64 Millionen DM', wer: 'die Reeder', quelle: 'Q-REG-04' },
      ],
      anmerkung: 'Ein Gutachten, das die Reeder bestellt hatten, kam schon 1977 auf höchstens 63,8 Millionen [Q-N-PR-08].' },
    { frage: 'Wie viel Butter ging 1977 über den Bordtresen?',
      angaben: [
        { zahl: '14.000 Tonnen', wer: 'die EG-Kommission', quelle: 'Q-EU-01' },
        { zahl: '8.160 Tonnen', wer: 'die Schiffseigner', quelle: 'Q-EU-01' },
      ],
      anmerkung: 'Beide Zahlen stehen im selben Urteil, Seite an Seite.' },
    { frage: 'Wie viele Arbeitsplätze hingen daran?',
      angaben: [
        { zahl: 'rund 1.000', wer: 'Gutachten für die Reeder, 1977, nur Reedereien', quelle: 'Q-N-PR-08' },
        { zahl: 'etwa 2.000', wer: 'Die Zeit, 1978', quelle: 'Q-PRESSE-02' },
        { zahl: '3.000 bis 5.000', wer: 'Reeder und Zulieferer, laut Spiegel 1985', quelle: 'Q-PRESSE-01' },
        { zahl: '10.000', wer: 'der Duty-Free-Verband, 1999, ganz Deutschland', quelle: 'Q-REG-10' },
        { zahl: '11.500', wer: 'ein Londoner Institut, 1999, ganz Deutschland', quelle: 'Q-N-ZA-31' },
      ],
      anmerkung: 'Die Zahlen von 1999 meinen den ganzen zollfreien Verkauf, nicht nur die Butterschiffe. Belegt sind einzelne Kündigungen: rund 80 in Damp und Travemünde im September 1999 [Q-REG-08].' },
  ],
};
