# Material für den Arbeitsbericht

Stichpunkte, kein Bericht. **Den Bericht schreibt die Gruppe selbst**, höchstens fünf Seiten, als PDF. Er ist ab Klasse 7 Pflicht und zählt in der Bewertung. Kennungen: `QUELLEN.md`. ✎ heißt: kann nur die Gruppe schreiben.

## Fragestellung

- Vorschlag, aus dem Spiel abgeleitet: Wie machte eine Linie auf dem Wasser Butter billig, und was geschah mit den Menschen auf beiden Seiten, als Gerichte und Verordnungen die Regeln änderten?
- Bezug zum Thema: Butter als Alltagsware, Preis, Steuer, Gewohnheit, Geselligkeit.
- Bezug zur Region: Travemünde als Abfahrtsort; ein Rewe-Markt in Niendorf unter den Klägern vor dem Europäischen Gerichtshof [Q-EU-02, Q-EU-08].
- ✎ Wie seid ihr auf das Thema gekommen? Welche anderen habt ihr verworfen, und warum? Ist das eure Frage, oder lautet sie anders?

## Vorgehen

- Quellenregister mit 428 Einträgen und Prüfstatus V, T, U. Das Spiel nutzt davon eine Auswahl, dazu vier ergänzte Quellen zu Orten.
- Erst Rechtsquellen (Bundesgesetzblatt, Urteile, Bundestag), dann Presse, dann Orte und Bilder.
- Regeln je Jahr als Programm mit Tests (`src/recht`). Jede Aussage der Akte unter „Was stimmt“ trägt eine Quelle, ein Test prüft das.
- Älteres Konzept am 30.12.2026 verworfen und neu begonnen.
- Der größte Teil der Ausführung lag bei KI-Agenten, siehe `KI-PROTOKOLL.md`.
- ✎ Was habt ihr selbst getan, gelesen, entschieden? Wart ihr in Archiven, am Hafen, bei Zeitzeugen? Was hat nicht geklappt?

## Quellenkritik

- **Recht gegen Presse:** Der Spiegel nennt 1985 zur kleinen Ration auch Sekt oder Wein, die Verordnung nicht [Q-PRESSE-01, Q-ZOLL-02]. Das Spiel folgt der Verordnung.
- **Zwei Kilo Butter vor 1978:** steht in der Zeit, nicht in der Verordnung [Q-N-PR-08, Q-ZOLL-02].
- **Zahlen mit Auftraggeber:** Steuerausfall 1981 zwischen 64 Millionen DM (Reeder) und mehr als einer halben Milliarde (Einzelhandel) [Q-REG-04]. Butter 1977: 14.000 Tonnen laut Kommission, 8.160 laut Schiffseignern, beides in einem Urteil [Q-EU-01].
- **Letzte Fahrt der „Baltic Star“:** Die Welt vom September 1999 gegen ein Rundfunkmanuskript von 2023, das den 30. Juni nennt [Q-REG-08, Q-N-PR-13]. Vorzug für die zeitnahe Quelle.
- **Wer fehlt:** Verkäuferinnen, Besatzung und Zollbeamte kommen kaum zu Wort. Wiebke füllt eine Lücke, sie ist kein Beleg.
- **Film nur als Text:** Von der NDR-Reportage 1996 kennen wir nur die Beschreibung der Produktionsfirma [Q-REG-16].
- ✎ Welche Quelle hat euch überrascht, welcher habt ihr misstraut?

## Ergebnisse

- Rechtlich zählte lange nicht die Reise, sondern das Überqueren einer Linie [Q-ZOLL-02, Q-EU-01].
- Die Urteile von 1981 und 1984 verboten keine Fahrten. Sie verlangten für die Befreiung einen wirklichen Landgang [Q-EU-01, Q-EU-02, Q-EU-03].
- Die Bundesrepublik passte ihre Regel erst zum 1. Oktober 1985 an [Q-N-ZA-08]. Die Fahrten gingen weiter, nur länger.
- Die Händler bekamen in Luxemburg Rückhalt, scheiterten aber vor dem Bundesfinanzhof an der Zulässigkeit ihrer Klagen [Q-ZOLL-03].
- In den Neunzigern berichtet die Reportage von Geselligkeit statt Butter [Q-REG-16].
- 1999 endete der steuerfreie Verkauf innerhalb der EU, im Oktober 2000 auch die Fahrt ohne Hafen [Q-KOM-01, Q-N-ZA-18, Q-REG-09].
- ✎ Was ist eure Antwort auf eure Frage? Wie hat sich euer Blick verändert?

## Wie die Mechanik Geschichte zeigt

| Im Spiel | Geschichte dahinter |
|---|---|
| Kurs zeichnen, Fächer im Tablett gehen auf und zu | Die Freimenge hing an Strecke, Stunden und Hafen, nicht an der Ware |
| Kurze Fahrt 1976 ohne Kaffee und Schnaps | kleine und große Ration [Q-ZOLL-02] |
| Zwei Leinen für Sekunden fest | „touch and go“ [Q-REG-04] |
| Teller mit Münzen 1978 | Reeder zahlten die Abgabe fürs zweite Kilo [Q-PRESSE-02]; der Teller ist erfunden |
| Wechsel in Vaters leeren Laden 1981 | die andere Seite desselben Preises |
| Die Linie springt 1985 hinaus | neue Bedingung: zwei Stunden außerhalb der Hoheitsgewässer [Q-N-ZA-08] |
| Plätze verteilen 1996 | Fahrt gegen das Alleinsein [Q-REG-16] |
| Acht Stunden ohne Hafen 1999 | das umstrittene Restmodell [Q-REG-05, Q-REG-06] |
| Akteneinsicht | trennt Belegtes, Erfundenes und Offenes |

- **Vereinfacht:** Lage der Linien schematisch, dänische Küste herangerückt, Küste von heute, nur wenige Waren. Das Spiel zeigt nicht, wie der Zoll wirklich kontrollierte: Das ist nicht belegt.
- ✎ Warum ein Spiel und kein Text oder Film? Was kann es nicht zeigen?

## Offene Fragen der Forschung

- Wann und an welchem Kai begannen die Fahrten in Travemünde?
- Wie viele Läden schlossen wegen der Butterfahrten?
- Wie lange zahlten die Reeder für das zweite Kilo?
- Was erlebten Verkäuferinnen und Zollbeamte? Zeitzeugen könnten helfen.

## Was noch fehlt

- [ ] ✎ Themenfindung, Motivation, Arbeitsteilung, Schwierigkeiten, Gelerntes
- [ ] ✎ KI: Warum nötig, Vor- und Nachteile, wichtigste Prompts (`KI-PROTOKOLL.md`)
- [ ] ✎ Hilfe durch Tutorin oder Tutor, nach Art und Umfang
- [ ] Entscheidung über die Lizenz des Spiels (`LIZENZEN.md`)
- [ ] Einreichweg klären: Das Portal nahm laut Recherche (29.12.2026) keine `.html`- oder `.zip`-Dateien an, höchstens fünf Dateien und einen Link. Also Spiel online stellen und verlinken, nach dem Einsendeschluss am 28. Februar 2027 nicht mehr ändern. Bei Zweifeln die Geschäftsstelle fragen
- [ ] Quellenverzeichnis als Anhang beilegen
