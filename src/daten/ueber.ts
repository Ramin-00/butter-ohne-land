/** „Über dieses Spiel“ in der Akteneinsicht. PLATZHALTER, von der Leitung zu prüfen und zu ergänzen. Keine Personennamen. */
export interface UeberAbschnitt { titel: string; absaetze: string[]; links?: { text: string; url: string }[] }
export const UEBER: UeberAbschnitt[] = [
  { titel: 'Worum es geht', absaetze: ['Butter ohne Land erzählt von den Butterfahrten in der Lübecker Bucht zwischen 1976 und 1999. Orte, Daten und Rechtslage sind belegt. Die Menschen, die MS Goldbutt und der Laden in Niendorf sind erfunden.'] },
  { titel: 'Einsatz von KI', absaetze: ['Bei Recherche, Programmierung, Modellen, Ton und Text wurden KI-Werkzeuge eingesetzt. Eine genaue Aufstellung folgt an dieser Stelle.'] },
  { titel: 'Karte', absaetze: ['Karte: © OpenStreetMap-Mitwirkende (ODbL)'], links: [{ text: 'openstreetmap.org/copyright', url: 'https://www.openstreetmap.org/copyright' }] },
  { titel: 'Schriften und Bibliotheken', absaetze: ['Caprasimo, Jost, Courier Prime und Playwrite DE Grund stehen unter der SIL Open Font License. Die Darstellung nutzt three.js (MIT-Lizenz).', 'Weitere Lizenzen folgen an dieser Stelle.'] },
];
