# KI-Protokoll

Stand 30.12.2026. Zusammengestellt von einem KI-Agenten aus dem Repository und den Unterlagen im Rechercheordner. Was sich dort nicht belegen ließ, steht unter „Von der Gruppe zu ergänzen“.

Die Teilnahmebedingungen verlangen, KI-Werkzeuge anzugeben und ihre Nutzung kurz zu reflektieren. Wer sie verheimlicht, kann ausgeschlossen werden. Die Tabelle folgt den Spalten des Leitfadens „Geschichte erforschen“ 2026.

## Kurzfassung

Spiel, Code, 3D-Modelle, Ton, Texte und ein großer Teil der Recherche entstanden mit KI-Agenten (Claude von Anthropic) nach Auftrag der Gruppe. Die KI war hier nicht nur Hilfsmittel für einzelne Schritte, sondern hat den größten Teil ausgeführt.

## Übersicht

| Arbeitsschritt | Werkzeug | Teil des Beitrags | Was dabei herauskam, was verworfen wurde |
|---|---|---|---|
| Themenvergleich und Recherche (Unterlagen vom 28. bis 30.12.2026) | KI-Agenten; Version in den Unterlagen nicht vermerkt | Rechercheordner, Quellenregister mit 428 Quellen: 253 geprüft (V), 165 teilweise geprüft (T), 10 unbelegt (U) | U-Quellen werden im Spiel nicht als Fakt verwendet. Verbreitete Behauptungen wurden verworfen, etwa „Beginn 1953“ oder „1984 verboten“ |
| Prüfung der ersten Recherche (29.12.2026) | KI-Agent als Kritiker | Prüfberichte im Rechercheordner | Fehler gefunden und nachgebessert; das damalige Spielkonzept ist verworfen |
| Neues Spielkonzept (30.12.2026) | Claude | `docs/SPIELBIBEL.md` | ersetzt einen älteren Entwurf und dessen Programmgerüst |
| Programm, Oberfläche, Szenen | Claude Opus 5.6 (laut Commit-Vermerk), mehrere Agenten nach Bereichen | `src/` | zwei Zwischenstände im Repository |
| 3D-Modelle und Figuren | Claude; Blender führt die geschriebenen Skripte aus | `werkstatt/blender`, `src/modelle` | keine fremden Modelle |
| Musik, Geräusche, Lautsprecherstimme | Claude; der Klang wird im Browser berechnet | `src/ton` | keine Aufnahmen. Laut `STAND.md` hatte beim Zwischenstopp noch kein Mensch den Ton gehört |
| Dialoge, Dokumente, Texte der Akte | Claude | `src/drehbuch`, `src/daten` | Gespräche sind erfunden, Wortlautzitate gekennzeichnet |
| Karte | Claude; Daten von OpenStreetMap | `werkstatt/karte`, `src/daten/kueste.ts` | Küste von heute, für das Spiel verzerrt |
| Faktenprüfung (30.12.2026) | Claude Opus 5.6, eigener Prüfauftrag | `src/drehbuch`, `src/daten`, `docs` | siehe nächster Abschnitt |
| Diese Unterlagen | Claude Opus 5.6 | `README.md`, `docs/` | Den Arbeitsbericht schreibt die Gruppe selbst |

## Was die KI falsch hatte

Beispiele aus der Faktenprüfung. Verglichen wurde mit den gespeicherten Originalen, nicht mit Zusammenfassungen.

| Vorher | Quelle | Jetzt |
|---|---|---|
| Verordnung von 1978 unter falschem Titel | Bundesgesetzblatt 1978 I S. 159 [Q-N-ZA-02] | amtlicher Titel |
| Erfundene Überschrift über dem Spiegel-Zitat | Der Spiegel 28/1981 [Q-REG-04] | echte Überschrift |
| Urteilszitate stillschweigend in neuer Rechtschreibung | Urteil 325/82, KOM(1999) 65 [Q-EU-03, Q-KOM-01] | „daß“ wie im Original |
| Der Kanzler habe 1977 „gegen die Kürzung“ gestanden | Der Spiegel 17/1977 [Q-N-PR-02] | Er verteidigte die Fahrten gegen die Klagedrohung der EG |
| „Drei statt fünf Fahrten“ als Tatsache | Der Spiegel 41/1985 [Q-PRESSE-01] | als Rechnung eines Kapitäns benannt |
| Kundschaft fuhr, „weil an Bord jemand ihren Namen kannte“ | kein Beleg | gestrichen |
| Fahrkartenautomat in Niendorf 1981 | kein Beleg | gestrichen |
| „Im Namen des Rechts“ auf dem Urteil im Ladenfenster | erfundene Formel | neutrale Aufschrift |

## Grenzen

- Auch die Faktenprüfung hat eine KI gemacht. Sie ersetzt keine Prüfung durch Menschen.
- Geprüft wurde gegen die Unterlagen im Rechercheordner. Vier ergänzte Ortsquellen (Q-S-01 bis Q-S-04) sind nur teilweise geprüft (T) und wurden nicht erneut aufgerufen.
- Der Status V heißt: am Original gelesen, durch KI. Er heißt nicht, dass die Gruppe die Quelle gelesen hat.

## Von der Gruppe zu ergänzen

Nichts davon lässt sich aus den Dateien ablesen, darum steht hier keine Vermutung:

- [ ] Was die Gruppe selbst gemacht, entschieden, geprüft oder geändert hat, und wer wofür zuständig war (ohne Namen im öffentlichen Repository)
- [ ] Welche Quellen die Gruppe selbst gelesen hat
- [ ] Werkzeug und Version für die Recherche, dazu alle weiteren KI-Werkzeuge
- [ ] Die wichtigsten Prompts im Wortlaut und ausgewählte Antworten als Anhang
- [ ] Reflexion: Warum KI? Was hat sie gebracht, wo war sie falsch, was wurde verworfen?
- [ ] Hilfe durch Tutorin oder Tutor und andere
