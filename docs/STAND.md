# Arbeitsstand (Zwischenstopp 30.12.2026, ca. 14:40)

Weiterarbeiten erst auf Zuruf. Konzept: `SPIELBIBEL.md`. Entwicklung: `npx vite --port 5199 --strictPort`, Einzelszenen `?szene=<name>&jahr=1981`, Kapitel `?kapitel=3`.

## Fertig (erste Fassung, vom jeweiligen Team geprüft)
- Kern und Drucklook (`src/kern`), Recht mit Tests (`src/recht`), Quellen und Akte (`src/daten`), Ton (`src/ton`, nie von Menschen gehört), Oberfläche (`src/ui`), alle Modelle und Figuren (`src/modelle`, Skripte in `werkstatt/blender`), Drehbuch (`src/drehbuch`), Regie und Ablauf (`src/regie.ts`, `src/ablauf.ts`).

## Mitten in der Arbeit angehalten (Typprüfung sauber, Ergebnis ungeprüft)
- **Verkauf** (`szenen/verkauf.ts`): spielbar; letzte Bildkritik lief.
- **Laden und Küche**: Auftrag offen: Boden vor Fenster/Tür, Meer mit Goldbutt aus dem Laden sichtbar, `butterdose`/`brotscheibe` einbauen, Lampenschatten in der Küche weg.
- **Kai, Salon, Titelbild**: Umbau am Kai abgebrochen; Leuchtfeuer gehört aufs Maritim, der Alte Leuchtturm bleibt dunkel.
- **Kurs**: Hauptarbeit fertig; Nachrunde offen: Tiefenzahlen weg, großes Schiffsmodell in der Überfahrt, Heckflagge von `goldbutt_klein`, 1978/1985 nach dem Sprung, Klick auf „Ablegen“, Touch, kleine Ortsnamen, Hinweisstreifen bei 1366x768.

## Danach
1. Die vier Szenen fertigstellen und abnehmen.
2. Alle 7 Kapitel am Stück durchspielen (noch nie geschehen), Fehler beheben, Übergänge und Tempo schleifen. Achtung: `uPlatteY` nach `letzteLinie` (Regie setzt vor der Nachtszene auf 1).
3. Unabhängige Prüfteams: Fehlersuche, Spieltest, Faktenprüfung. Safari/Firefox, schwächere Laptops, Start per Doppelklick.
4. `src/daten/ueber.ts` (KI-Angaben, Lizenzen), `LIZENZEN.md`, Lizenz des Spiels entscheiden (Projektleitung), README, Material für den Arbeitsbericht (max. 5 Seiten).
5. Erster Push nach GitHub und Hosting.
