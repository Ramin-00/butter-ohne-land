import { Color } from 'three';

/**
 * DRUCKFARBEN. Das ganze Spiel wird mit drei Platten gedruckt:
 *   P = Petrol (Meer, Schatten, Linien) · Y = Butter (nur Abgabenfreies!) · R = Stempelrot (Recht, Grenze, Amt)
 * Eine "Farbe" im Szenencode ist deshalb KEIN RGB, sondern die Deckung der drei Platten (0..1).
 * Mischungen entstehen durch Überdruck: P+R = fast schwarz, P+Y = Grün, Y+R = Orange.
 */
export const tinte = (p: number, y = 0, r = 0) => new Color().setRGB(p, y, r);

export interface Palette { papier: string; p: string; y: string; r: string }

/** Jedes Kapitel wird mit etwas anderen Farbdosen gedruckt. */
export const PALETTEN = {
  1976: { papier: '#eef0e4', p: '#0f5f73', y: '#ffc81f', r: '#ee4b32' },
  1978: { papier: '#eceee6', p: '#1a5a7d', y: '#ffc526', r: '#e8472f' },
  1981: { papier: '#f1ede1', p: '#0d5560', y: '#ffbe12', r: '#f0502c' },
  1985: { papier: '#e3e8e6', p: '#25496a', y: '#f7c33a', r: '#d8403c' },
  1996: { papier: '#f0ebe4', p: '#3a4f7a', y: '#ffc940', r: '#ea5a45' },
  1999: { papier: '#e9e6e6', p: '#2b3f66', y: '#f6bf3c', r: '#d94a3d' },
  land: { papier: '#f2efe6', p: '#33525c', y: '#ffc926', r: '#dd4c38' },
} satisfies Record<string, Palette>;
export type PalettenName = keyof typeof PALETTEN;
