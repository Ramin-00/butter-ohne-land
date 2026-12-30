export type Jahr = 1976 | 1978 | 1981 | 1985 | 1996 | 1999;

/** Waren an Bord. Ein Stück im Spiel = eine Handhabungseinheit (butter = 1 kg, vier Pakete im Band). */
export type WarenId = 'butter' | 'kaese' | 'fleisch' | 'kaffee' | 'tee' | 'zigaretten' | 'schnaps' | 'wein' | 'parfuem' | 'schokolade';

/** Ein Fach im Freimengen-Tablett. */
export interface Fach { ware: WarenId; stueck: number; menge: string; hinweis?: string }

/** Was der gezeichnete Kurs rechtlich hergibt. */
export interface Fahrt {
  jahr: Jahr;
  /** Stunden jenseits der Seezollgrenze */ stundenAusserhalbZollgebiet: number;
  /** Stunden jenseits der Hoheitsgewässer */ stundenAusserhalbHoheit: number;
  /** zuletzt angelaufener ausländischer Hafen: touch = Leinen für Sekunden fest */ auslandshafen: 'keiner' | 'touch' | 'landgang';
  dauer: number;
}
export type Stufe = 'keine' | 'klein' | 'gross';
export interface Ration { stufe: Stufe; faecher: Fach[]; satz: string; quellen: string[] }

export interface Kunde {
  nummer: number; name?: string; figur: string;
  zettel: { ware: WarenId; stueck: number }[];
  /** statt Zettel: "Das Übliche" – der Spieler muss sich erinnern */ ueblich?: boolean;
  sprueche?: { kommt?: string; wartet?: string; voll?: string; fehlt?: string; geht?: string };
  /** steckt sich etwas unter den Mantel */ schmuggelt?: WarenId;
  gespraech?: string;
}
export interface VerkaufErgebnis { bedient: number; verpasst: number; verkauft: Partial<Record<WarenId, number>>; schmuggelGesehen: number[]; schmuggelLaufenlassen: number[]; muenzen?: number }
export interface KursErgebnis { fahrt: Fahrt; ration: Ration; punkte: [number, number][]; verkaufssekunden: number }
