/**
 * DREHBUCH. Alles, was gesagt wird und in welcher Reihenfolge es geschieht.
 * Figuren, Laden und MS Goldbutt sind erfunden. Belegtes steht mit Quellen-ID im Kommentar.
 */
import type { Regie } from '../regie';
import type { Kunde } from '../daten/typen';

export interface Abschnitt { id: string; jahr: string; titel: string; spielen(r: Regie): Promise<void> }

const k = (nummer: number, figur: string, zettel: Kunde['zettel'], sprueche: Kunde['sprueche'] = {}, mehr: Partial<Kunde> = {}): Kunde => ({ nummer, figur, zettel, sprueche, ...mehr });

// ───────────────────────────── 1976 ─────────────────────────────
const kap1: Abschnitt = {
  id: '1976', jahr: '1976', titel: 'Über die Linie',
  async spielen(r) {
    await r.kapitel(1976, '1976', 'Über die Linie', 'Niendorf an der Ostsee, Viertel vor sechs');
    r.musik('vater'); r.umgebung('laden');
    let l = await r.laden(1976);
    await l.sag('vater', 'Du bist früh.');
    await l.sag('vater', 'Halbes Pfund für Frau Petersen. Vom Block. Nimm den Draht, nicht das Messer.');
    const g = await l.schneiden(250);
    const ab = Math.abs(g - 250);
    if (ab <= 6) await l.sag('vater', 'Zweihundertfünfzig. Das hast du von mir.', { geste: 'nicken' });
    else if (g > 250) await l.sag('vater', `${g - 250} Gramm zu viel. Lass liegen. Da freut sie sich.`);
    else await l.sag('vater', `${250 - g} Gramm zu wenig. Ich leg ihr was dazu.`);
    await l.sag('vater', 'Und heute fängst du nun an. Im Büro, hast du gesagt.');
    const w = await r.waehle(['„In Travemünde. Auf einem Schiff.“', '„Im Büro. Ja.“']);
    r.merke('ehrlich', w === 0);
    if (w === 0) {
      await l.sag('vater', 'Auf einem Schiff.', { geste: 'schultern' });
      await l.warte(0.8);
      await l.sag('vater', 'Und was macht man da?');
      await l.sag('wiebke', 'Verkaufen.');
      await l.sag('vater', 'Das kannst du hier auch.');
    } else {
      await l.sag('vater', 'Büro ist gut. Da sitzt man trocken.', { geste: 'nicken' });
    }
    await l.sag('vater', 'Nimm dir ein Brot mit.');

    r.umgebung('kai'); r.musik('karte');
    let kai = await r.kai(1976);
    await kai.ankunftBus();
    await kai.kommt('thode', 'gangway');
    await kai.sag('thode', 'Harms? Thode. Und das hier ist die Goldbutt.');
    await kai.sag('thode', 'Sag ihr Moin. Sie merkt sich, wer’s nicht tut.');
    await kai.schiffBegruessen();
    await kai.sag('thode', 'Na also. Komm hoch, ich zeig dir die Linie.', { geste: 'freuen' });

    // Seezollgrenze, kleine Mengen: Q-ZOLL-02 § 3 Abs. 5 (40 Zigaretten: Menge aus Abs. 4)
    const k1 = await r.kurs({ jahr: 1976, auftrag: 'kurz', budget: 2, hilfe: [
      'Fass das Schiff und zieh uns aus dem Hafen.',
      'Siehst du die rote Linie? Auf dem Wasser ist da nichts. Nur im Gesetz.',
      'Drüben bleibt der Zoll zu Hause. Und jetzt zurück, die Leute wollen Mittag essen.',
    ] });
    const v1 = await r.verkauf(k1, { seegang: 0.15, ohneZeitdruck: true, kunden: [
      k(8, 'gast_01', [{ ware: 'schokolade', stueck: 1 }], { kommt: 'Oh, eine Neue.', geht: 'Du machst das schon, Deern.' }),
      k(9, 'gast_02', [{ ware: 'butter', stueck: 1 }, { ware: 'kaffee', stueck: 1 }], { kommt: 'Butter. Deswegen heißt das ja so.', fehlt: 'Kaffee gibt’s nicht auf der kurzen? Und dafür fahr ich nun Schiff.', geht: 'Na, Butter ist Butter.' }),
      k(10, 'kaethe_1976', [{ ware: 'butter', stueck: 1 }, { ware: 'kaffee', stueck: 1 }, { ware: 'zigaretten', stueck: 1 }], { kommt: 'Zehn, das bin ich. Käthe Lindner. Die Zigaretten sind für Erwin.', fehlt: 'Kein Kaffee? Dann muss Erwin wohl mit nach Dänemark.', geht: 'Bis morgen, Kind.' }),
      k(11, 'erwin', [{ ware: 'schnaps', stueck: 1 }, { ware: 'schokolade', stueck: 1 }], { kommt: 'Und elf bin ich. Immer einen hinter ihr.', fehlt: 'Kein Schnaps auf der kurzen? Dann ist das ja eine Badefahrt.', geht: 'Die Schokolade sieht sie nicht, ja?' }),
    ] });
    r.zaehle(1976, v1);
    kai = await r.kai(1976);
    r.umgebung('kai');
    await kai.vonBord(9);
    await kai.kommt('rohwer', 'zoll');
    await kai.sag('rohwer', 'Zollassistent Rohwer. Haben die Herrschaften Waren anzumelden?');
    await kai.sag('erwin', 'Eine Tafel Schokolade, Herr Assistent. Zum Einreiben.', { geste: 'reichen' });
    await kai.sag('rohwer', 'Das ist … in der Menge zulässig.');
    await kai.sag('thode', 'Das war die kleine Ration. Dafür kommt auf Dauer keiner aus Hamburg.');
    await kai.sag('thode', 'Für die große müssen wir aus dem Ausland kommen. Oder acht Stunden schaukeln.');
    await kai.sag('thode', 'Ausland geht schneller. Eine Minute reicht. Zwei Leinen fest, zwei Leinen los.');

    // große Ration nach ausländischem Hafen: Q-ZOLL-02 § 3 Abs. 5; „touch and go“: Q-REG-04
    const k2 = await r.kurs({ jahr: 1976, auftrag: 'lang', budget: 6, hilfe: ['Rüber nach Dänemark. Nur anticken. Dann heim.'] });
    const v2 = await r.verkauf(k2, { seegang: 0.25, kunden: [
      k(7, 'gast_03', [{ ware: 'zigaretten', stueck: 1 }, { ware: 'schnaps', stueck: 1 }], { kommt: 'Waren wir das eben, Dänemark?', geht: 'Schön war’s in Dänemark.' }),
      k(8, 'gast_01', [{ ware: 'butter', stueck: 1 }, { ware: 'kaese', stueck: 1 }], { geht: 'Jetzt lohnt sich auch der Bus.' }),
      k(10, 'kaethe_1976', [{ ware: 'butter', stueck: 1 }, { ware: 'kaffee', stueck: 1 }, { ware: 'zigaretten', stueck: 1 }], { kommt: 'Das Übliche. So sagt man das doch, wenn man zweimal da war.', geht: 'Merken Sie sich das ruhig.' }),
      k(11, 'erwin', [{ ware: 'schnaps', stueck: 1 }, { ware: 'schokolade', stueck: 1 }], { kommt: 'Die Schokolade ist für Käthe. Psst.', geht: 'Sie haben nichts gesehen.' }),
      k(12, 'gast_04', [{ ware: 'parfuem', stueck: 1 }, { ware: 'wein', stueck: 1 }], { geht: 'Meine Frau denkt, ich angle.' }),
      k(13, 'gast_05', [{ ware: 'butter', stueck: 1 }, { ware: 'fleisch', stueck: 1 }], { geht: 'Morgen wieder.' }),
    ] });
    r.zaehle(1976, v2);
    await r.bon('MS GOLDBUTT · 1976', v2);

    r.umgebung('laden'); r.musik('vater');
    l = await r.laden(1976, 'abend');
    l.stueckZeigen(true);
    await l.blick('stueck', 2.2);
    await l.sag('vater', 'Frau Petersen war hier.');
    await l.sag('vater', 'Sie hat das Papier gar nicht erst aufgemacht. Sie hatte schon welche.');
    await l.warte(0.8);
    await l.sag('vater', r.war('ehrlich') ? 'Von euch.' : 'Von einem Schiff, sagt sie. Da bedient jetzt eine Neue. Die sei nett.', { blick: 'wiebke' });
    await r.waehle(['„Es ist nur Butter, Papa.“', '„Ich bring dir morgen welche mit.“']).then(async (i) => {
      if (i === 0) await l.sag('vater', 'Ja. Das sag ich auch immer.', { geste: 'nicken' });
      else await l.sag('vater', 'Ich hab doch welche, Wiebke. Das ist es ja.', { geste: 'schultern' });
    });
  },
};

// ───────────────────────────── 1978 ─────────────────────────────
const kap2: Abschnitt = {
  id: '1978', jahr: '1978', titel: 'Ein Kilo',
  async spielen(r) {
    await r.kapitel(1978, '1978', 'Ein Kilo', 'Februar, Travemünde');
    // 2. EF-VO-Änderung, in Kraft 1.2.1978: Q-N-ZA-02
    await r.dokument('ein-kilo');
    r.umgebung('kai');
    let kai = await r.kai(1978);
    await kai.kommt('thode', 'gangway');
    await kai.sag('thode', 'Ein Kilo Butter pro Nase. Da hat einer in Bonn lange dran gesessen.');
    await kai.sag('thode', 'Die Leute sind zwei gewohnt. Du kriegst von der Reederei einen Teller Kleingeld.');
    await kai.sag('wiebke', 'Wofür?');
    await kai.sag('thode', 'Fürs zweite Kilo. Die Abgabe zahlen jetzt wir. Butter, für die wir draufzahlen!', { geste: 'schuetteln' }); // Q-PRESSE-02
    const ks = await r.kurs({ jahr: 1978, auftrag: 'lang', budget: 6, hilfe: ['Rüber, anticken, heim. Und schau dir an, was sie aus unserem Tablett gemacht haben.'] });
    const v = await r.verkauf(ks, { seegang: 0.35, muenzen: 3, kunden: [
      k(8, 'gast_06', [{ ware: 'butter', stueck: 2 }], { kommt: 'Zwei Kilo, wie immer.', fehlt: 'Ein Kilo? Und wer sagt das?', geht: 'Dann schmier ich eben dünner.' }),
      k(9, 'gast_02', [{ ware: 'butter', stueck: 1 }, { ware: 'kaese', stueck: 1 }], { geht: 'Mir reicht eins. Ich bin ja bloß eine.' }),
      k(10, 'kaethe_1976', [{ ware: 'butter', stueck: 2 }, { ware: 'kaffee', stueck: 1 }, { ware: 'zigaretten', stueck: 1 }], { kommt: 'Zwei. Eins für uns, eins für die Frau im dritten Stock. Die schafft den Bus nicht mehr.', fehlt: 'Dann teilen wir. Erwin merkt das nicht.', geht: 'Die im dritten Stock wird sich freuen.' }),
      k(11, 'erwin', [{ ware: 'schnaps', stueck: 1 }], { kommt: 'Beim Schnaps haben sie nichts halbiert?', geht: 'Es gibt noch Vernunft in Bonn.' }),
      k(12, 'gast_07', [{ ware: 'butter', stueck: 2 }, { ware: 'fleisch', stueck: 1 }], { kommt: 'Ich hab Enkel. Fünf.', fehlt: 'Fünf Enkel, ein Kilo. Rechnen Sie mal.', geht: 'Danke. Von allen fünfen.' }),
      k(14, 'gast_08', [{ ware: 'butter', stueck: 2 }], { kommt: 'Mir steht das zweite auch zu, oder?', fehlt: 'Aha. Den anderen haben Sie’s gegeben.', geht: 'Man muss nur fragen.' }),
    ] });
    r.zaehle(1978, v);
    r.umgebung('laden'); r.musik('vater');
    const l = await r.laden(1978, 'abend');
    await l.sag('vater', 'Stimmt das, dass ihr draufzahlt? Fürs zweite Kilo?');
    const w = await r.waehle(['„Die Reederei. Nicht ich.“', '„Ich leg nur die Münze hin.“']);
    await l.sag('vater', w === 0 ? 'Die Reederei. Das ist jetzt also ein Mensch.' : 'Ja. So fängt das an.');
    await l.sag('vater', 'Ich kann nicht draufzahlen. Ich bin nur ein Laden.', { geste: 'schultern' });
    await l.blick('fenster', 2);
    await l.warte(1);
    await l.sag('vater', 'Man sieht euch von hier, weißt du das? Wenn ihr umdreht.');
  },
};

// ───────────────────────────── 1981 ─────────────────────────────
const kap3: Abschnitt = {
  id: '1981', jahr: '1981', titel: 'Nummer zehn',
  async spielen(r) {
    await r.kapitel(1981, '1981', 'Nummer zehn', 'Die erste Juliwoche');
    await r.dokument('spiegel-1981'); // Q-REG-04
    r.umgebung('see'); r.musik('alleinunterhalter');
    const ks = await r.kurs({ jahr: 1981, auftrag: 'lang', budget: 5.6, hilfe: ['Voll bis unters Dach. Mach’s kurz da drüben, die anderen wollen auch an die Pier.'] });
    const v = await r.verkauf(ks, { seegang: 0.3, kunden: [
      k(3, 'gast_09', [{ ware: 'zigaretten', stueck: 1 }, { ware: 'schnaps', stueck: 1 }], { kommt: 'Stange, Flasche, zack.', geht: 'Und tschüs.' }),
      k(4, 'gast_10', [{ ware: 'butter', stueck: 1 }, { ware: 'kaffee', stueck: 1 }], { geht: 'So billig ist die Butter ja nun auch nicht mehr.' }), // Q-REG-04
      k(5, 'gast_11', [{ ware: 'parfuem', stueck: 1 }], { kommt: 'Nur gucken. Und das Parfüm.', geht: 'Schönen Tag noch!' }, { schmuggelt: 'zigaretten' }),
      k(6, 'gast_03', [{ ware: 'schnaps', stueck: 1 }, { ware: 'zigaretten', stueck: 1 }, { ware: 'schokolade', stueck: 1 }], { geht: 'Meine Skatrunde wartet.' }),
      k(7, 'gast_07', [{ ware: 'butter', stueck: 1 }, { ware: 'kaese', stueck: 1 }, { ware: 'fleisch', stueck: 1 }], { geht: 'Der Älteste ist jetzt bei der Bundeswehr. Der isst!' }),
      k(10, 'kaethe_1981', [{ ware: 'butter', stueck: 1 }, { ware: 'kaffee', stueck: 1 }], { kommt: 'Keine Zigaretten mehr. Erwin soll nicht.', geht: 'Er tut so, als hätt er’s selbst beschlossen.' }),
      k(11, 'erwin', [{ ware: 'schokolade', stueck: 1 }], { kommt: 'Hat sie gesagt, ich hätt’s selbst beschlossen?', geht: 'Dann stimmt’s auch.' }),
      k(12, 'gast_12', [{ ware: 'butter', stueck: 1 }], { kommt: 'Geht das auch schneller?', geht: 'Endlich.' }, { schmuggelt: 'schnaps' }),
      k(13, 'gast_04', [{ ware: 'wein', stueck: 1 }, { ware: 'kaffee', stueck: 1 }], { geht: 'Sie glaubt immer noch, ich angle.' }),
      k(14, 'gast_05', [{ ware: 'butter', stueck: 1 }, { ware: 'tee', stueck: 1 }], { geht: 'Fünfmal die Woche. Ich bin öfter hier als zu Hause.' }), // Q-REG-04
    ] });
    r.zaehle(1981, v);
    await r.bon('MS GOLDBUTT · 1981', v);
    const kai = await r.kai(1981);
    r.umgebung('kai');
    await kai.vonBord(14);
    await kai.kommt('rohwer', 'zoll');
    if (v.schmuggelLaufenlassen.length) {
      await kai.sag('rohwer', 'Eine Ihrer Damen hatte einen sehr eckigen Mantel, Fräulein Harms.');
      const w = await r.waehle(['„Hab ich nicht gesehen.“', '„Hab ich gesehen.“']);
      await kai.sag('rohwer', w === 0 ? 'Nein. Ich fürs Protokoll auch nicht.' : 'Dann sind wir schon zwei. Schreiben muss ich’s trotzdem allein.');
    } else await kai.sag('rohwer', 'Bei Ihnen stimmt es immer, Fräulein Harms. Das macht mir fast Sorgen.');

    r.musik('keins', 3); r.umgebung('laden');
    const l = await r.laden(1981, 'leer');
    await r.tafel('Zur selben Stunde. Du bist Johann Harms.');
    await l.leereStunde();
    await l.kommt('gast_13', 'theke');
    await l.sag('gast_13', 'Moin. Können Sie wechseln? Für den Bus.');
    await l.sag('vater', 'Wo soll’s denn hingehen?');
    await l.sag('gast_13', 'Na, Travemünde. Aufs Schiff.');
    await l.geste('vater', 'nicken');
    await l.warte(0.8);
    await l.sag('vater', 'Dann brauchen Sie es klein.');
    await l.geht('gast_13');
    l.radio(true);
    await r.dokument('radio-1981'); // nachgestellte Meldung zu Q-EU-01
    await r.dokument('urteil-1981'); // wörtlich, Q-EU-01 Tenor 1
    l.radio(false);
    await l.warte(0.6);
    await l.sag('vater', 'Symbolisch.');
    await l.warte(1.2);
    await l.sag('vater', 'Das Wort muss man sich mal trauen.', { geste: 'schultern' });
    await l.blick('fenster', 2.5);
    await l.sag('vater', 'Sie fahren trotzdem.'); // an Bord änderte das Urteil zunächst nichts
  },
};

// ───────────────────────────── 1985 ─────────────────────────────
const kap4: Abschnitt = {
  id: '1985', jahr: '1985', titel: 'Zwei Stunden',
  async spielen(r) {
    await r.kapitel(1985, '1985', 'Zwei Stunden', 'Oktober. Vorher kam Post aus Luxemburg.');
    await r.dokument('urteil-1984'); // Q-EU-03 Tenor
    await r.dokument('brief-vater');
    await r.dokument('bfh-1984'); // Q-ZOLL-03
    await r.dokument('zwei-stunden'); // Q-N-ZA-08
    r.umgebung('sturm'); r.musik('karte');
    const ks = await r.kurs({ jahr: 1985, auftrag: 'lang', budget: 5, linieSpringt: true, hilfe: [
      'Da lag sie. Und jetzt liegt sie da hinten.',
      'Zwei Stunden, ganz draußen. Bei dem Wetter.',
      'Früher sind wir fünfmal am Tag los. Jetzt dreimal, wenn keinem schlecht wird.',
    ] });
    const v = await r.verkauf(ks, { seegang: 0.95, kunden: [
      k(8, 'gast_10', [{ ware: 'butter', stueck: 1 }, { ware: 'kaese', stueck: 1 }], { kommt: 'Halten Sie das fest!', geht: 'Nie wieder. Bis Donnerstag.' }),
      k(9, 'gast_14', [{ ware: 'schnaps', stueck: 1 }, { ware: 'butter', stueck: 1 }], { kommt: 'Mir ist nicht gut. Ein Schnaps vielleicht?', fehlt: 'Kein Schnaps? Bei diesem Wetter?', geht: 'Ich geh an die Luft.' }),
      k(10, 'kaethe_1985', [{ ware: 'butter', stueck: 1 }, { ware: 'kaffee', stueck: 1 }], { kommt: 'Butter und Kaffee.', fehlt: 'Dann nur Butter. Kaffee koch ich ja bloß noch für eine.', geht: 'Danke, Kind.' }),
      k(11, '', []),
      k(12, 'gast_07', [{ ware: 'butter', stueck: 1 }, { ware: 'fleisch', stueck: 1 }], { kommt: 'Haben Sie es nicht gehört? Im März. Das Herz.', geht: 'Sie hat seine Nummer noch in der Tasche.' }),
      k(13, 'gast_15', [{ ware: 'butter', stueck: 1 }], { geht: 'Zwei Stunden Seekrankheit für ein Kilo Butter.' }),
    ] });
    r.zaehle(1985, v);
    r.musik('keins', 2);
    const kai = await r.kai(1985);
    r.umgebung('kai');
    await kai.kommt('kaethe_1985', 'gangway');
    await kai.sag('kaethe_1985', 'Die Elf hab ich noch. Ich müsste sie wohl zurückgeben.', { geste: 'reichen' });
    const w = await r.waehle(['„Behalten Sie sie. Ich ruf sie nicht mehr auf.“', '„Soll ich sie weiter aufrufen?“']);
    r.merke('elfRufen', w === 1);
    if (w === 0) await kai.sag('kaethe_1985', 'Ja. Das ist wohl besser. Danke, Kind.', { geste: 'nicken' });
    else {
      await kai.warte(1.2);
      await kai.sag('kaethe_1985', 'Ja. Rufen Sie ruhig. Dann hört ihn mal wieder einer.');
    }
    await kai.geht('kaethe_1985', 'bus');
    r.umgebung('laden'); r.musik('vater');
    const l = await r.laden(1985, 'abend');
    await l.sag('vater', 'Ich hab das Urteil ins Fenster gehängt. Frau Petersen hat es gelesen.');
    await l.sag('vater', 'Dann hat sie gefragt, wann euer Bus fährt.', { geste: 'schultern' });
    await l.warte(0.8);
    await l.sag('vater', 'Recht haben ist eine Sache. Kundschaft ist eine andere.');
    await l.sag('vater', 'Zum Monatsende mach ich zu. Den Block brauch ich nicht mehr. Aber der Draht ist gut.');
    await l.drahtNehmen();
    await l.schildUmdrehen();
  },
};

// ───────────────────────────── 1996 ─────────────────────────────
const kap5: Abschnitt = {
  id: '1996', jahr: '1996', titel: 'Balsam',
  async spielen(r) {
    await r.kapitel(1996, '1996', 'Balsam', 'Mai, Travemünde. Der Binnenmarkt ist da. Für die Butterschiffe gilt noch eine Übergangsfrist.');
    r.umgebung('kai'); r.musik('karte');
    const kai = await r.kai(1996);
    await kai.kommt('vater_alt', 'bank');
    await kai.sag('vater_alt', 'Lass dich nicht stören. Ich guck nur.');
    await kai.sag('wiebke', 'Nach den Preisen?');
    await kai.sag('vater_alt', 'Nach dir.');
    await kai.warte(0.6);
    await kai.kommt('thode', 'gangway');
    await kai.sag('thode', 'Heute richtig Dänemark. Mit Aussteigen. Das haben die Richter so gewollt.');
    const ks = await r.kurs({ jahr: 1996, auftrag: 'lang', budget: 9 });
    r.umgebung('salon'); r.musik('alleinunterhalter');
    const s = await r.salon(1996);
    await s.sag('kaethe_1996', 'Da ist sie ja. Setz dich, Kind. Ach nein, du arbeitest.');
    await s.sag('kaethe_1996', 'Sind wieder Neue da. Allein, wie wir alle. Such denen mal einen Platz.');
    const p = await s.plaetze(['gerda', 'gast_14', 'gast_16']);
    r.merke('nachbar', p.nebenKaethe);
    await s.sag('kaethe_1996', 'Da saß mein Erwin.');
    await s.warte(1);
    await s.sag(p.nebenKaethe, 'Soll ich …?', { geste: 'schuetteln' });
    await s.sag('kaethe_1996', 'Sitzen bleiben. Können Sie knobeln?', { geste: 'winken' });
    await s.knobeln(3);
    await s.sag('kaethe_1996', 'Früher sind wir wegen der Butter gefahren.');
    s.tanz(true);
    await s.sag('kaethe_1996', 'Weißt du, wie still so eine Wohnung ist? Freitags bleib ich zu Hause. Den Freitag kann ich nicht leiden.');
    await s.warte(1);
    const elf = r.war('elfRufen');
    const v = await r.verkauf(ks, { seegang: 0.12, ohneZeitdruck: true, kunden: [
      k(8, 'gast_16', [{ ware: 'zigaretten', stueck: 1 }], { kommt: 'Für den Schwiegersohn. Der raucht mir die Rente weg.', geht: 'Bis Mittwoch!' }),
      k(9, 'gast_14', [{ ware: 'parfuem', stueck: 1 }], { kommt: 'Man will ja gut riechen beim Tanzen.', geht: 'Riechen Sie mal.' }),
      k(10, 'kaethe_1996', [{ ware: 'butter', stueck: 1 }, { ware: 'kaffee', stueck: 1 }], { kommt: 'Das Übliche.', geht: 'Siehst du. Du weißt es noch.' }, { ueblich: true }),
      ...(elf ? [k(11, '', [])] : []),
      k(24, 'gerda', [{ ware: 'schokolade', stueck: 1 }], { kommt: 'Ich brauch eigentlich gar nichts.', geht: 'Fahren Sie morgen auch?' }),
    ] });
    r.zaehle(1996, v);
  },
};

// ───────────────────────────── 1999 ─────────────────────────────
const kap6: Abschnitt = {
  id: '1999', jahr: '1999', titel: 'Acht Stunden',
  async spielen(r) {
    await r.kapitel(1999, '1999', 'Acht Stunden', 'September. Die letzte Fahrt der Goldbutt.');
    await r.dokument('kom-1999'); // Q-KOM-01
    r.umgebung('kai'); r.musik('karte');
    const kai = await r.kai(1999);
    await kai.kommt('thode', 'gangway');
    await kai.sag('thode', 'Seit Juli ist Dänemark kein Ausland mehr. Jedenfalls nicht für Schnaps.');
    await kai.sag('thode', 'Bleibt das hier: acht Stunden Wasser, zwei davon ganz draußen, und kein Hafen.'); // Q-REG-06
    await kai.sag('thode', 'Die einen sagen, das ist erlaubt. Die anderen sagen, noch.', { geste: 'schultern' }); // Q-REG-05
    await kai.sag('wiebke', 'Und morgen?');
    await kai.sag('thode', 'Morgen liegt sie fest.');
    const ks = await r.kurs({ jahr: 1999, auftrag: 'acht', budget: 10, hilfe: ['Kein Hafen. Zeichne einfach, so lang der Tag ist.'] });
    r.umgebung('unterdeck'); r.musik('abschied');
    const nachbar = String(r.lies('nachbar') ?? 'gerda');
    const v = await r.verkauf(ks, { seegang: 0.18, regalLeere: 0.6, letzteFahrt: true, ohneZeitdruck: true, kunden: [
      k(7, 'gast_05', [{ ware: 'zigaretten', stueck: 1 }], { kommt: 'Was mach ich denn jetzt montags?', geht: 'Und dienstags.' }),
      k(8, 'gast_16', [{ ware: 'schnaps', stueck: 1 }], { kommt: 'Den trink ich nicht. Den heb ich auf.', geht: 'Mach’s gut, Deern.' }),
      k(9, 'gast_14', [{ ware: 'schokolade', stueck: 1 }], { geht: 'Dreiundzwanzig Jahre. Und nie einmal gebadet.' }),
      k(10, '', []),
      k(24, nachbar, [{ ware: 'butter', stueck: 1 }], { kommt: 'Käthe ist gestürzt. Die Hüfte. Sie sitzt zu Hause und hört Seewetterbericht.', geht: 'Einmal das Übliche, hat sie gesagt. Bringst du’s ihr? Sie wohnt gleich hinter der Kirche.' }),
    ] });
    r.zaehle(1999, v);
    r.musik('keins', 4);
    await r.letzteLinie(ks); // die gelbe Platte läuft leer
    r.umgebung('kai');
    r.gelb(1); // das Kilo in der Tasche ist jetzt das letzte Gelbe im Bild
    const nacht = await r.kai(1999, 'nacht');
    await nacht.kommt('rohwer', 'zoll');
    await nacht.sag('rohwer', 'Frau Harms.');
    await nacht.sag('rohwer', 'Dreiundzwanzig Jahre frag ich das jetzt. Haben Sie etwas anzumelden?');
    const w = await r.waehle(['„Ein Kilo Butter.“', '„Nichts, Herr Rohwer.“']);
    if (w === 0) await nacht.sag('rohwer', 'Für Sie?');
    else await nacht.sag('rohwer', 'Ihre Tasche ist sehr eckig, Frau Harms.', { geste: 'nicken' });
    await nacht.sag('wiebke', 'Für Nummer zehn. Und ich will sie verzollen.');
    await nacht.warte(0.8);
    await nacht.sag('rohwer', 'Das hat noch nie jemand gewollt.');
    await nacht.verzollen();
    await nacht.sag('rohwer', 'So. Jetzt ist es ganz normale Butter.');
  },
};

const kap7: Abschnitt = {
  id: 'land', jahr: '1999', titel: 'Mit Land',
  async spielen(r) {
    await r.kapitel('land', '1999', 'Mit Land', 'Derselbe Abend. Hinter der Kirche.');
    r.umgebung('kueche'); r.musik('keins');
    const u = await r.kueche();
    await u.sag('kaethe_1999', 'Du bist über Land gekommen. Das ist ja mal was Neues.');
    await u.kommt('vater_sehr_alt', 'tuer');
    await u.sag('kaethe_1999', 'Und wer ist der Herr?');
    await u.sag('wiebke', 'Mein Vater. Er hatte einen Laden in Niendorf.');
    await u.sag('kaethe_1999', 'Harms? Da hab ich früher immer gekauft. Bevor …');
    await u.warte(0.9);
    await u.sag('vater_sehr_alt', 'Bevor meine Tochter Ihnen die Butter verkauft hat.', { geste: 'nicken' });
    await u.sag('kaethe_1999', 'Setzen Sie sich, Herr Harms. Der Stuhl ist frei.', { geste: 'winken' });
    await u.kommt('vater_sehr_alt', 'stuhl');
    await u.auspacken();
    await u.sag('vater_sehr_alt', 'Was hat sie gekostet?');
    await u.sag('wiebke', 'Mit Steuer?');
    await u.sag('vater_sehr_alt', 'Mit.');
    r.musik('abendbrot', 6);
    await u.streichen();
    await u.sag('kaethe_1999', 'Nicht so dünn. Wir sind nicht auf See.', { dauer: 4 });
    await u.essen(7);
    await u.sag('wiebke', 'Nummer zehn?');
    await u.sag('kaethe_1999', 'Hier.');
    if (r.war('elfRufen')) {
      await u.warte(0.8);
      await u.sag('kaethe_1999', 'Ruf die andere auch. Du hast sie immer gerufen.');
      await u.sag('wiebke', 'Nummer elf?');
      await u.warte(1.6);
      await u.sag('vater_sehr_alt', 'Hier.');
    }
    await u.essen(5);
    await r.schluss();
  },
};

export const ABSCHNITTE: Abschnitt[] = [kap1, kap2, kap3, kap4, kap5, kap6, kap7];
