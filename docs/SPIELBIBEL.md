# BUTTER OHNE LAND · Spielbibel

Verbindlich für alle, die an diesem Spiel arbeiten. Wer davon abweichen will, begründet es im Abschlussbericht.

## 1. Der Satz
**Das Gesetz ist ein Ort auf dem Wasser.** Du zeichnest einen Kurs in die Lübecker Bucht. Sobald er die rote Linie überquert, wird Butter billig. Mit jedem Jahr verschieben Gerichte die Linie, und mit ihr die Menschen an Bord.

23 Jahre auf einem Butterschiff (1976 bis 1999). Du bist **Wiebke Harms**. Du verkaufst auf der **MS Goldbutt** die Butter, die dein Vater in seinem Laden in Niendorf nicht mehr loswird. Spieldauer 25 bis 35 Minuten. Sprache Deutsch.

## 2. Was dieses Spiel nicht ist
Kein Quiz, keine Punkte, keine Prozent, keine Sterne, kein "Falsch!". Kein Lehrtext mitten im Spiel: Wer eine Regel lernen soll, muss sie in der Hand spüren. Keine Karten-UI, keine abgerundeten Kästen, keine Verläufe, keine Emojis, keine Icons aus Bibliotheken, kein Glas, kein Neon.

## 3. Bild: Drei Platten
Alles ist mit drei Druckplatten auf Papier gedruckt (Offset-Prospekt der 70er, leicht aus dem Passer). Siehe `src/kern/druck.ts`, `farben.ts`, `material.ts`.
- **P Petrol**: Meer, Schatten, Kontur, Text.
- **Y Butter**: NUR was abgabenfrei ist. Butter, das Licht aus dem offenen Bordladen, die Fläche jenseits der Linie. Nichts anderes ist gelb. Kein gelber Regenmantel, keine gelbe Sonne. In Vaters Laden ist sogar die Butter papierweiß, bis zur allerletzten Szene.
- **R Stempelrot**: Recht, Staat, Grenze, dazu Schornstein, Backstein und Schiffsboden (gedeckter als P+R).
- Papier ist Weiß: Schiff, Gischt, Haar, Möwen, Schrift auf Dunkel.
Farben sind Plattendeckungen: `tinte(p,y,r)`. Satte Flächen (0, 1) plus Schattenraster wirken am besten; mittlere Deckungen (0.3 bis 0.7) großflächig meiden, weil sie als Punktraster flimmern. Dunkle Flächen P>=0.9.
Form: klare, leicht spielzeughafte Volumen mit gefasten Kanten, richtigen Proportionen und ein, zwei liebevollen Details je Ding. Nicht "Low-Poly-Asset-Paket".
Licht: DirectionalLight mit Farbe `new Color(1,0,0)` (Kanal r = Tageslicht), AmbientLight ebenso; Butterlicht `new Color(0,1,0)`; Rotlicht `(0,0,1)`.
Schriften (lokal): Titel Caprasimo · Text Jost · Amt/Kasse Courier Prime · Handschrift Playwrite DE Grund.
UI ist Papier und Tinte: Papierstreifen, Abrisszettel mit Perforation, Kassenbon, Stempel. `mix-blend-mode: multiply` für Tinte auf Szene. Nichts blendet einfach ein: Papier wird geschoben, gerissen, gestempelt, gedruckt.

## 4. Die drei Handgriffe
### 4.1 KURS (`src/szenen/kurs.ts`)
Die Bucht liegt als gedruckte Seekarte da, die lebt: echte Küstenlinie (OSM), Travemünde mit Leuchtturm, Molen, die Passat, Priwall, Niendorf, Brodtener Ufer; oben, hinter einem ehrlich gezeichneten Papierriss ("hier fehlt ein Stück Meer"), die dänische Küste mit Rødby. Im Osten "DDR" (nur bis 1985). Der Alte Leuchtturm ist seit 1972 dunkel, das Leuchtfeuer brennt auf dem Maritim-Hochhaus.
Man fasst die Goldbutt am Anleger und **zieht einen Kurs** aus dem Hafen und wieder zurück. Hinter dem Stift entsteht die Kurslinie mit Stundenmarken. Eine **rote Linie** (Seezollgrenze) ist auf das Wasser gedruckt; jenseits wird die Karte beim Überqueren gelb unterdruckt. Neben der Karte liegt das **Freimengen-Tablett**: Während man zeichnet, klappen Fächer auf und zu, live, je nachdem, was der Kurs rechtlich hergibt (`src/recht/recht.ts`). *Man zeichnet, und das Gesetz schnitzt das Tablett.* Das ist der wichtigste Moment des Spiels.
Randbedingung: der Tag (Zeitbudget, eine Uhr am Rand, Fahrplanzettel). Ist der Kurs zu lang, reicht der Tag nicht; zu kurz, bleibt das Tablett leer. Berührt der Kurs die dänische Küste, macht das Schiff "touch and go": zwei Leinen für Sekunden fest.
Danach fährt das Schiff den Kurs ab (Übergang zum Verkauf).
### 4.2 VERKAUF (`src/szenen/verkauf.ts`)
Zwischendeck, Blick der Verkäuferin über den Tresen: vorn das Tablett mit genau den Fächern der Fahrt, links und rechts Regale mit greifbarer Ware, rechts die Registrierkasse, links das Bordmikrofon, gegenüber die Kundschaft, dahinter Bullaugen mit Meer. Das ganze Bild rollt mit dem Schiff, Lampen pendeln, Ware klirrt. An der Wand ein kleiner Kursschreiber, der zeigt, wo das Schiff ist.
Ablauf: Schiff überquert die Linie, der **Rollladen rasselt hoch, gelbes Licht flutet den Raum**. Mikrofon drücken: „Nummer zehn, zum Einkauf bitte!“ Die Nummer kommt, legt einen handgeschriebenen Einkaufszettel hin. Ware aus dem Regal aufs Tablett ziehen: passt ins Fach, rastet satt ein; gibt es kein Fach, passt es nicht (kippelt, rutscht zurück). Kasse ziehen, Glocke, Bon, die Person geht mit einem Satz. Man bestimmt das Tempo über das Mikrofon. Läuft das Schiff wieder über die Linie, fällt der Rollladen. Wer noch steht, geht leer aus.
Würze: „Das Übliche“ (man muss sich erinnern) · 1978 der Münzteller: die Reederei zahlt die Abgabe fürs zweite Kilo · jemand lässt etwas unter dem Mantel verschwinden (antippen oder wegsehen) · 1985 Seegang, Ware rutscht vom Tresen, auffangen · 1999 leere Regale.
### 4.3 LAND (`src/szenen/kai.ts`, `laden.ts`, `kueche.ts`)
Kai: Bus, Gangway, Zollbeamter Rohwer, der Alltag der Rückkehr. Laden: Vater Harms, Butter vom Block mit dem Draht schneiden und auf der Waage mit Gewichten abwiegen, langsam, genau, das Gegenteil des Bordverkaufs. Küche: die letzte Szene, Butter auf Brot streichen.

## 5. Menschen (alle erfunden)
- **Wiebke Harms** (du), 19 im Jahr 1976. Trocken, schnell, loyal nach zwei Seiten. Man sieht nur ihre Hände/Ware, nie das Gesicht.
- **Johann Harms**, Vater, Kaufmann in Niendorf. Kittel, Bleistift hinterm Ohr. Sagt wenig, meint viel.
- **Käthe Lindner, Nummer zehn.** Kopftuch, große Tasche. 1976 mit Mann Erwin. Ihr Einkauf erzählt ihr Leben.
- **Erwin Lindner, Nummer elf.** Hut, sitzt auf der Bank und winkt. Ab 1985 ist elf leer. Das Mikrofon bietet die Elf trotzdem an.
- **Kapitän Thode**, Bart, Pfeife, redet mit dem Schiff.
- **Zollassistent Rohwer** (später Zollobersekretär), jung und steif 1976, grau und müde 1999.
- Fahrgäste mit Nummern. Keine echten Namen aus Quellen als Figuren. Die Goldbutt und der Laden sind erfunden; Travemünde, Niendorf, Rechtslage und Daten nicht.

## 6. Kapitel
| # | Jahr | Titel | Recht | Handgriff neu | Kern |
|---|---|---|---|---|---|
| 1 | 1976, Sommer | Über die Linie | EF-VO 1974: jenseits der Seezollgrenze kleine Mengen; große Ration nur nach ausländischem Hafen oder 8 Stunden | Laden (Butter schneiden), Kurs, Verkauf | Erster Tag. Kurze Fahrt, kleines Tablett. Dann die lange mit "touch and go". Abends weiß Vater, wo sie arbeitet. |
| 2 | 1978, Februar | Ein Kilo | 1.2.1978: nur noch 1 kg Butter, Käse, Fleisch | Münzteller | Leute sind zwei Kilo gewohnt; die Reederei zahlt fürs zweite. |
| 3 | 1981, Juli | Nummer zehn | EuGH 7.7.1981: symbolisch an Land zählt nicht | Tempo, Schmuggel | Hochbetrieb, "Aldi-Flair". Schnitt: du bist Vater in seinem Laden, eine Stunde, niemand kommt. Radio. |
| 4 | 1985, Oktober | Zwei Stunden | EuGH 14.2.1984, BFH 18.9.1984, 4. ÄndVO ab 1.10.1985 | Linie springt hinaus, Sturm | Vater hat recht bekommen und trotzdem keine Kunden. Du rufst die Elf auf. Niemand kommt. |
| 5 | 1996, Mai | Balsam | Binnenmarkt; Duty-free zwischen Mitgliedstaaten als Übergang bis 30.6.1999 | Erinnern, Plätze | Es geht nicht mehr um Butter. Du setzt jemanden neben Käthe. |
| 6 | 1999, September | Acht Stunden | nach dem 30.6.1999 nur noch die umstrittene 8-Stunden-Fahrt | der lange Kurs in die Nacht | Letzte Fahrt. Nummer zehn ist nicht gekommen. Beim letzten Überqueren fällt die gelbe Platte aus. |
| 7 | am selben Abend | Mit Land | versteuert | Brot | Du bringst Käthe die Butter, über Land. Vater sitzt am Tisch. „Mit Steuer?“ – „Mit.“ Du streichst das Brot. Gelb kommt zurück. |
Nachspiel: **Akteneinsicht** (was stimmt, was erfunden ist, Quellen, was wir nicht wissen).

## 7. Historische Regeln für alle
Quellen: `~/Documents/Geschichtswettbewerb/recherche` (README dort zuerst). Jede historische Aussage im Spiel trägt intern eine Quellen-ID. Nur Status V oder T. Nichts erfinden: keine Preise, Zitate, Zahlen. Wo etwas nicht belegt ist, zeigen wir es ohne Behauptung oder benennen die Lücke. Klarstellungen G1 bis G17 in `08-synthese/fakten-und-chronologie.md` gelten. Quellen mit `nur_recherche` nur als Kurzzitat mit Angabe; keine Dateien daraus ins Repo (das Repo ist öffentlich).

## 8. Technik
Vite, TypeScript strict, three. Ergebnis ist EINE HTML-Datei, die per Doppelklick ohne Netz startet: keine Laufzeit-Downloads, alles importiert. Ziel 60 fps auf einem normalen Laptop mit integrierter Grafik: unter 300 Zeichenaufrufe je Szene (instanzieren, zusammenfassen), eine Schattenlampe, höchstens zwei Punktlichter.
- Szenen erben von `Szene` (`src/kern/szene.ts`), Bewegung über `this.bew` und `Feder`, Eingabe über `welt.eingabe`. Kein setTimeout für Spielabläufe.
- Modelle über `modell(name, [b,h,t])`. Platzhalter erscheinen, bis die GLB da ist.
- Alles muss mit Maus/Trackpad UND Tastatur gehen. `wenigerBewegung` beachten.
- Werkbank: `http://localhost:5199/?szene=<name>&jahr=1981` (Server läuft schon). Bildschirmfoto: `node werkstatt/pruefen/bild.mjs "<url>" werkstatt/bilder/<name>.png [b h] [ms] ["js"]`. Immer die eigenen Bilder ansehen und nachbessern.
- Dateien außerhalb des eigenen Bereichs nicht ändern; Wünsche an den Kern im Abschlussbericht nennen (kleine, offensichtliche Fehlerkorrekturen im Kern sind erlaubt, bitte melden).
- Nicht committen, nicht pushen, keine fremden Prozesse beenden. Rechner hat 16 GB: höchstens ein Browser und ein Blender je Team gleichzeitig, danach schließen.
- Deutsche Bezeichner, knappe Kommentare.

## 9. Modellliste (Name · Breite, Höhe, Tiefe in m)
`schiff.glb`: goldbutt (36 lang in X, Bug +X, 9 breit; Knoten `schornstein`, `fenster_*`), goldbutt_klein (Kartenmodell, 2 lang, stark vereinfacht)
`waren.glb`: butter 0.22,0.12,0.16 · kaese 0.20,0.13,0.20 · fleisch 0.24,0.10,0.14 · kaffee 0.12,0.20,0.09 · tee 0.12,0.12,0.09 · zigaretten 0.30,0.09,0.09 · schnaps 0.10,0.32,0.10 · wein 0.09,0.34,0.09 · parfuem 0.09,0.12,0.06 · schokolade 0.18,0.03,0.09
`deck.glb`: tresen 3.2,0.95,0.7 · kasse 0.5,0.45,0.45 (Knoten `kurbel`, `lade`) · mikrofon 0.16,0.42,0.16 · regal 1.3,1.9,0.4 · bullauge 0.6,0.6,0.15 · lampe 0.3,0.25,0.3 (Ursprung oben) · drahtkorb 0.4,0.25,0.3 · bank 1.6,0.9,0.6 · automat 0.6,1.7,0.5 · muenzteller 0.2,0.04,0.2 · muenze 0.03,0.004,0.03 · kursschreiber 0.5,0.35,0.12
`stadt.glb`: haus_a … haus_f (Vorderreihe, je ca. 7,9,8) · leuchtturm_alt 8,31,8 · maritim 25,119,18 · passat 115 lang · molenfeuer 2,12,2 · bus 11,3,2.5 · auto_a, auto_b · gangway 1.2,1,5 · poller · laterne · zollbude 3,2.8,2.5 · baum · moewe · kutter · strandkorb
`laden.glb`: ladentheke 2.6,0.95,0.7 · ladenregal 2.2,2.2,0.4 · waage 0.5,0.4,0.3 (Knoten `schale_links`, `schale_rechts`, `balken`) · gewicht_50, gewicht_100, gewicht_250 · butterblock 0.4,0.25,0.25 · draht 0.35,0.05,0.05 · ladentuer (Knoten `fluegel`, `glocke`) · radio 0.45,0.28,0.2 · zeitung · stuhl
`kueche.glb`: tisch 1.6,0.75,0.9 · brot · brotscheibe 0.14,0.015,0.11 · brett · messer (Klinge Richtung -Z, Ursprung am Griff) · butterdose · teller · tasse · kanne · kuechenlampe (Ursprung oben) · kuechenfenster
Figuren: `figuren.glb` + `src/modelle/figur.ts` (Baukasten, siehe Team Figuren).
