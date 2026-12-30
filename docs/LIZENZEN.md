# Lizenzen

Stand 30.12.2026, geprüft an `package.json` und den Lizenzdateien in `node_modules`. Was hier nicht steht, darf nicht ins Spiel.

## Im fertigen Spiel enthalten

| Was | Version | Urheberhinweis | Lizenz |
|---|---|---|---|
| Küstenlinie, `src/daten/kueste.ts` | Abfragen vom 29. und 30.12.2026 | © OpenStreetMap-Mitwirkende | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| three.js | 0.188.0 | Copyright © 2010-2026 three.js authors | MIT |
| Caprasimo (`@fontsource/caprasimo`) | 6.0.0 | Copyright 2023 The Caprasimo Project Authors (https://github.com/docrepair-fonts/caprasimo-fonts) | SIL OFL 1.1 |
| Jost (`@fontsource-variable/jost`) | 6.0.0 | Copyright 2020 The Jost Project Authors (https://github.com/indestructible-type) | SIL OFL 1.1 |
| Courier Prime (`@fontsource/courier-prime`) | 6.0.0 | Copyright 2015 The Courier Prime Project Authors (https://github.com/quoteunquoteapps/CourierPrime) | SIL OFL 1.1 |
| Playwrite DE Grund (`@fontsource/playwrite-de-grund`) | 6.0.0 | Copyright 2023 The Playwrite Project Authors (https://github.com/TypeTogether/Playwrite) | SIL OFL 1.1 |

**Pflichten und wo sie erfüllt sind**
- MIT und OFL: Urheberhinweis und Lizenztext müssen mitgeliefert werden. Beides liegt in der HTML-Datei selbst, sichtbar in der Akte unter „Dieses Spiel“ (`src/daten/ueber.ts`, Wortlaut in `src/daten/lizenzen/`).
- OFL: Schriften nicht einzeln verkaufen.
- ODbL: Hinweis mit Link in der Akte und auf der Karte. Die abgeleitete Datei `src/daten/kueste.ts` und die Rohdaten in `werkstatt/karte/roh/` bleiben unter ODbL, auch wenn das Spiel eine andere Lizenz bekommt. Das Skript dazu: `werkstatt/karte/kueste.mjs`.

Bei einer neuen Version eines Pakets: Hinweise hier und in `ueber.ts` abgleichen.

## Nur Werkzeug, nicht im Spiel

Vite, Vitest, vite-plugin-singlefile, @types/three, @types/node (MIT); TypeScript, Playwright (Apache 2.0). Blender hat die Modelle aus den Skripten in `werkstatt/blender` erzeugt.

## Im Projekt entstanden

Code, Modelle, Musik, Klänge, Texte und Bilder, zum größten Teil mit KI (siehe `KI-PROTOKOLL.md`). Es sind keine fremden Modelle, Klänge oder Fotos eingebaut.

**Offen, entscheidet die Projektleitung:** unter welcher Lizenz das Spiel selbst steht. Bis dahin gibt es keine `LICENSE`-Datei, und niemand darf das Spiel ohne Rückfrage weiterverwenden. Mitbedenken: Die Körber-Stiftung erhält laut Teilnahmebedingungen Nutzungsrechte an den Beiträgen, und Material unter ODbL und OFL behält seine Lizenz.

## Zitate

Kurzzitate aus Urteilen, der KOM-Mitteilung und dem Spiegel stehen mit Quelle im Spiel (`src/drehbuch/dokumente.ts`).

## Nicht übernehmen

Zeitungsartikel, Pressefotos, Rundfunkmanuskripte und Scans (`nur_recherche` im Quellenregister). Auch die freien Fotos auf Wikimedia Commons sind nur angesehen, nicht eingebaut. Wer eines verwendet oder Tonaufnahmen ergänzt, trägt hier Urheber, Lizenz und Link ein.
