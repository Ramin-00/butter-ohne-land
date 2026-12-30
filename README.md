# Butter ohne Land

Ein Spiel über die Butterfahrten in der Lübecker Bucht, 1976 bis 1999. Beitrag zum Geschichtswettbewerb des Bundespräsidenten 2026/27, „Über den Tellerrand. Essen und Trinken in der Geschichte“.

Du bist Wiebke Harms und verkaufst auf der MS Goldbutt die Butter, die dein Vater in seinem Laden in Niendorf nicht mehr loswird. Du zeichnest den Kurs in die Bucht. Hinter der roten Linie ist Butter abgabenfrei, und mit den Jahren verschieben Gerichte und Verordnungen, was diese Linie bedeutet.

Figuren, Schiff und Laden sind erfunden. Rechtslage und Daten folgen den Quellen. In der **Akteneinsicht** im Spiel steht, was stimmt, was erfunden ist und was offen bleibt.

## Spielen

Das fertige Spiel ist eine einzige Datei: `dist/index.html`. **Doppelklick genügt**, sie öffnet sich im Browser. Keine Installation, kein Internet nötig (nur die Links zu den Quellen brauchen eines). Maus, Trackpad oder Tastatur, etwa 25 bis 35 Minuten.

`dist/` liegt nicht im Repository. Wer den Quelltext hat, baut die Datei selbst (siehe unten).

## Entwickeln

Benötigt Node.js.

```sh
npm install
npm run dev      # Entwicklungsserver
npm run typ      # Typprüfung
npm test         # Tests für Rechtslogik und Quellen
npm run build    # erzeugt dist/index.html
```

Einzelne Kapitel: `?kapitel=3`. Einzelne Szenen: `?szene=laden&jahr=1981`.

| Ordner | Inhalt |
|---|---|
| `src/drehbuch` | Dialoge, Ablauf, Dokumente |
| `src/recht` | Freimengen und Grenzen je Jahr, mit Tests |
| `src/daten` | Quellen, Akte, Karte, Lizenztexte |
| `src/szenen`, `src/ui`, `src/ton`, `src/modelle`, `src/kern` | Szenen, Oberfläche, Klang, Modelle, Darstellung |
| `werkstatt` | Skripte für Modelle, Karte und Prüfung |

## Quellen und Unterlagen

- [Quellenverzeichnis](docs/QUELLEN.md) und [historischer Rahmen](docs/HISTORISCHER-RAHMEN.md)
- [KI-Protokoll](docs/KI-PROTOKOLL.md): Das Spiel ist zum größten Teil mit KI-Agenten (Claude) nach Auftrag der Gruppe entstanden.
- [Lizenzen](docs/LIZENZEN.md) des verwendeten Materials. Karte: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende (ODbL).
- [Material für den Arbeitsbericht](docs/ARBEITSBERICHT-MATERIAL.md)

Unter welcher Lizenz das Spiel selbst steht, ist noch nicht entschieden.
