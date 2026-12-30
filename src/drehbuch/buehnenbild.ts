/** Verträge zwischen Drehbuch und Land-Szenen. Team LAND implementiert sie in src/szenen/{kai,laden,salon,kueche}.ts */
import type { Szene } from '../kern/szene';

export interface SprechSzene extends Szene {
  /** lässt eine Figur sprechen (Streifen am Kopf, Figur bewegt sich, schaut ihr Gegenüber an). 'wiebke' = Streifen ohne Kopf, von vorn unten */
  sag(wer: string, text: string, o?: { dauer?: number; geste?: string; blick?: string }): Promise<void>;
  /** Figur tritt auf/ab. Orte sind Namen, die die Szene kennt */
  kommt(wer: string, ort?: string): Promise<void>;
  geht(wer: string, wohin?: string): Promise<void>;
  geste(wer: string, g: string): void;
  /** Kamera auf einen benannten Ausschnitt fahren */
  blick(ausschnitt: string, sek?: number): Promise<void>;
  warte(sek: number): Promise<void>;
}
export interface LadenBild extends SprechSzene {
  /** Butter vom Block: Draht ansetzen, ziehen, auf die Waage legen, Gewicht sehen. Liefert Gramm. */
  schneiden(ziel: number): Promise<number>;
  /** 1981: Du bist der Vater. Eine leere Stunde: Dinge im Laden berühren (Uhr, Schild, Radio, Theke wischen, aus dem Fenster sehen), bis `genug` Handlungen getan sind. */
  leereStunde(): Promise<void>;
  /** das am Morgen geschnittene, eingeschlagene Stück liegt auf der Theke / wird hingelegt */
  stueckZeigen(an: boolean): void;
  /** Türschild umdrehen (geschlossen) – durch die Spielerin */
  schildUmdrehen(): Promise<void>;
  /** Vater reicht den Butterdraht herüber; Klick nimmt ihn an */
  drahtNehmen(): Promise<void>;
  radio(an: boolean): void;
}
export interface KaiBild extends SprechSzene {
  /** Bus fährt vor, Leute strömen über die Gangway (Hintergrund) */
  ankunftBus(): Promise<void>;
  /** Fahrgäste gehen mit Taschen von Bord, vorbei am Zoll */
  vonBord(anzahl: number): Promise<void>;
  /** Klick aufs Schiff: es tutet. Wartet auf den Klick */
  schiffBegruessen(): Promise<void>;
  /** Rohwer stempelt einen Schein; Spielerin legt das Kilo Butter auf den Zolltisch (ziehen) */
  verzollen(): Promise<void>;
}
export interface SalonBild extends SprechSzene {
  /** Leute auf freie Plätze setzen (Figur anfassen, zu einem Platz ziehen). Fertig, wenn alle sitzen. Liefert, wer neben Käthe auf Platz 11 sitzt */
  plaetze(leute: string[]): Promise<{ nebenKaethe: string }>;
  /** Würfelbecher: schütteln, umstülpen; drei Runden mit Käthe */
  knobeln(runden: number): Promise<void>;
  tanz(an: boolean): void;
}
export interface KuecheBild extends SprechSzene {
  /** Kilo auspacken (Band lösen, Papier falten), auf den Teller */
  auspacken(): Promise<void>;
  /** Das Brot streichen: Butter mit dem Messer nehmen, in echten Zügen verteilen; Gelb druckt unter dem Messer zurück. */
  streichen(): Promise<void>;
  /** drei Leute essen; niemand redet */
  essen(sek: number): Promise<void>;
}
