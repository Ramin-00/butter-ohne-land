/** „Über dieses Spiel“ in der Akteneinsicht. Lizenzpflichten: docs/LIZENZEN.md. KI-Angaben: docs/KI-PROTOKOLL.md. Keine Personennamen. */
import mit from './lizenzen/three-MIT.txt?raw';
import ofl from './lizenzen/OFL-1.1.txt?raw';

export interface UeberAbschnitt { titel: string; absaetze: string[]; links?: { text: string; url: string }[] }

/** Lizenztexte im Wortlaut: MIT und OFL verlangen, dass sie mit in der einen HTML-Datei liegen. */
const wortlaut = (t: string) => t.trim().split(/\r?\n\s*\r?\n/).map((a) => a.replace(/\s*\r?\n\s*/g, ' '));

export const UEBER: UeberAbschnitt[] = [
  { titel: 'Worum es geht', absaetze: [
    'Butter ohne Land erzählt von den Butterfahrten in der Lübecker Bucht zwischen 1976 und 1999. Es ist ein Beitrag zum Geschichtswettbewerb des Bundespräsidenten 2026/27, „Über den Tellerrand. Essen und Trinken in der Geschichte“.',
    'Rechtslage und Daten folgen den Quellen. Die Menschen, die MS Goldbutt und der Laden in Niendorf sind erfunden. Was wir nicht wissen, steht in der Akte dabei.',
  ] },
  { titel: 'Einsatz von KI', absaetze: [
    'Dieses Spiel ist zum größten Teil mit KI entstanden. KI-Agenten (Claude von Anthropic) haben nach Auftrag der Gruppe den Programmcode, die 3D-Modelle, Bilder, Musik und Klänge, die Dialoge und die Texte der Akte erstellt. Auch ein großer Teil der Recherche stammt von ihnen.',
    'Die 3D-Modelle, Klänge und die Lautsprecherstimme sind nicht aufgenommen oder eingekauft, sondern von Programmen berechnet, die die KI geschrieben hat.',
    'KI erfindet auch Falsches, das richtig klingt. Darum hat ein weiterer KI-Agent die historischen Aussagen mit den Quellen verglichen und Fehler berichtigt. Auch diese Prüfung kann etwas übersehen haben. Die Quellen sind verlinkt, damit man nachsehen kann.',
  ] },
  { titel: 'Karte', absaetze: [
    'Küstenlinie: © OpenStreetMap-Mitwirkende, Open Database License (ODbL). Sie zeigt den heutigen Stand.',
    'Für das Spiel ist die Karte verzerrt: Travemünde ist vergrößert, die dänische Küste herangerückt. Die Lage der Grenzen auf dem Wasser ist schematisch.',
  ], links: [
    { text: 'openstreetmap.org/copyright', url: 'https://www.openstreetmap.org/copyright' },
    { text: 'Open Database License 1.0', url: 'https://opendatacommons.org/licenses/odbl/1-0/' },
  ] },
  { titel: 'Schriften und Bibliothek', absaetze: [
    'Caprasimo: Copyright 2023 The Caprasimo Project Authors (https://github.com/docrepair-fonts/caprasimo-fonts)',
    'Jost: Copyright 2020 The Jost Project Authors (https://github.com/indestructible-type)',
    'Courier Prime: Copyright 2015 The Courier Prime Project Authors (https://github.com/quoteunquoteapps/CourierPrime)',
    'Playwrite DE Grund: Copyright 2023 The Playwrite Project Authors (https://github.com/TypeTogether/Playwrite)',
    'Alle vier Schriften stehen unter der SIL Open Font License 1.1. Das Bild zeichnet three.js, Copyright © 2010-2026 three.js authors, MIT-Lizenz. Beide Lizenzen folgen im Wortlaut.',
  ] },
  { titel: 'MIT-Lizenz (three.js)', absaetze: wortlaut(mit) },
  { titel: 'SIL Open Font License 1.1 (Schriften)', absaetze: wortlaut(ofl) },
];
