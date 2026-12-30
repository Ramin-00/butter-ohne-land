import type { MusterName } from './figur';

/** Steckbriefe aller Menschen. Farben sind Plattendeckungen [P, Y, R]; Y bleibt immer 0 (Gelb gehört der Butter). */
export type SlotName = 'haut' | 'nase' | 'haar' | 'auge' | 'braue' | 'mantel' | 'besatz' | 'knopf' | 'hemd' | 'schlips' | 'hose' | 'schuh' | 'sohle' | 'hut' | 'band' | 'brille' | 'tasche' | 'tasche2' | 'metall' | 'aermel' | 'tuch' | 'strumpf' | 'papier' | 'dunkel';
type Ton = [number, number, number];
/** Einfarbig oder gemustert: m Muster, f Grund, f2 Zeichnung, g Größe */
export type Farbwert = Ton | { m: MusterName; f: Ton; f2: Ton; g?: number };
export type Ding = 'handtasche' | 'einkaufstasche' | 'kuehltasche' | 'drahtkorb' | 'aktentasche' | 'beutel' | 'stock' | 'klemmbrett' | 'zettel' | 'karten';
export interface FigurSpec {
  /** Maßstab (1 = 1,7 m) und Körperbau; 1 bzw. 0 ist neutral */
  groesse?: number; breite?: number; schultern?: number; bauch?: number; armdicke?: number; armweite?: number;
  /** Vorbeugung in rad; alt 0..1 macht langsamer und zittriger */ haltung?: number; alt?: number;
  kopfgroesse?: number; kopfbreite?: number; kopfhoehe?: number; backen?: number; spitz?: number; wangen?: number;
  auge?: number; augenabstand?: number; lid?: number; braue?: 'braue' | 'braue_buschig'; braueKipp?: number;
  nase: 'kugel' | 'stups' | 'knolle' | 'lang' | 'haken' | 'spitz'; nasengroesse?: number; ohrenVerdeckt?: boolean;
  /** Teile aus figuren.glb ohne Vorsilbe f_ */
  kopfteile: string[]; koerper: string; ueber?: string[]; arm?: string; hand?: 'hand' | 'handschuh';
  unten: 'strumpf' | 'rock' | 'hose' | 'schlag' | 'jeans'; schuh: 'schuh_herr' | 'schuh_dame' | 'schuh_turn' | 'stiefel';
  farben: Partial<Record<SlotName, Farbwert>>; links?: Ding; rechts?: Ding; arme?: 'verschraenkt' | 'tasche';
  tempo?: number; schritt?: number;
  begleitung?: { figur: string; ort: [number, number, number]; dreh?: number };
}
const PAPIER: Ton = [0, 0, 0], PETROL: Ton = [0.83, 0, 0], ROT: Ton = [0, 0, 1], DUNKEL: Ton = [1, 0, 0.95], BACK: Ton = [0.3, 0, 1], ROSA: Ton = [0, 0, 0.3], GRAU: Ton = [0.32, 0, 0], BRAUN: Ton = [0.62, 0, 1];
const m = (muster: MusterName, f: Ton, f2: Ton, g = 1): Farbwert => ({ m: muster, f, f2, g });

const kaethe: FigurSpec = {
  groesse: 0.94, breite: 1.06, bauch: 0.12, kopfbreite: 1.05, backen: 0.5, nase: 'kugel', nasengroesse: 1.08, wangen: 0.6, ohrenVerdeckt: true,
  kopfteile: ['kopftuch', 'haar_stirnlocken'], koerper: 'mantel', unten: 'strumpf', schuh: 'schuh_dame', links: 'einkaufstasche', schritt: 0.24, tempo: 0.8,
  farben: { tuch: m('punkte', ROT, PAPIER), haar: DUNKEL, mantel: PETROL, besatz: PAPIER, knopf: PAPIER, tasche: BRAUN, tasche2: PAPIER, schuh: DUNKEL },
};
const vater: FigurSpec = {
  groesse: 1.04, breite: 1, bauch: 0.22, kopfhoehe: 1.05, nase: 'lang', nasengroesse: 1.05, wangen: 0.35, braue: 'braue_buschig',
  kopfteile: ['haar_kranz', 'haar_strich', 'schnauzer', 'bleistift'], koerper: 'kittel', arm: 'arm_hemd', unten: 'hose', schuh: 'schuh_herr', schritt: 0.3, tempo: 0.75,
  farben: { haar: [0.92, 0, 0.3], mantel: PAPIER, hemd: m('streifen', PAPIER, PETROL, 0.5), schlips: PETROL, knopf: ROT, hose: [0.95, 0, 0] },
};
const rohwer: FigurSpec = {
  groesse: 1.06, breite: 0.86, schultern: 1.06, kopfbreite: 0.92, kopfhoehe: 1.08, nase: 'spitz', wangen: 0.55, braueKipp: -0.12,
  kopfteile: ['haar_kurz', 'dienstmuetze'], koerper: 'uniform', arm: 'arm_uniform', unten: 'hose', schuh: 'schuh_herr', links: 'klemmbrett', tempo: 1, schritt: 0.32,
  farben: { haar: BRAUN, mantel: PETROL, besatz: ROT, hut: PETROL, band: DUNKEL, hemd: PAPIER, schlips: DUNKEL, metall: PAPIER, tasche2: BRAUN, hose: PETROL },
};

export const FIGUREN: Record<string, FigurSpec> = {
  // ───── Laden
  vater,
  vater_alt: { ...vater, groesse: 1.01, bauch: 0.16, haltung: 0.12, alt: 0.5, backen: 0.35, kopfteile: ['haar_kranz', 'haar_strich', 'schnauzer', 'brille_schmal', 'falten_1'], koerper: 'strickjacke', arm: 'arm', farben: { haar: PAPIER, mantel: m('rippe', ROT, [0.35, 0, 1]), aermel: m('rippe', ROT, [0.35, 0, 1]), besatz: PETROL, hemd: m('fenster', PAPIER, PETROL, 0.6), knopf: PAPIER, hose: [0.95, 0, 0], schuh: BRAUN }, tempo: 0.6, schritt: 0.24 },
  vater_sehr_alt: { ...vater, groesse: 0.96, breite: 0.93, bauch: 0.05, haltung: 0.25, alt: 1, backen: 0.6, kopfhoehe: 1.03, nasengroesse: 1.18, lid: 0.85, kopfteile: ['haar_kranz_duenn', 'schnauzer', 'brille_schmal', 'falten_2'], koerper: 'strickjacke', arm: 'arm', farben: { haar: PAPIER, mantel: m('rippe', PETROL, [0.55, 0, 0]), aermel: m('rippe', PETROL, [0.55, 0, 0]), besatz: PETROL, hemd: m('fenster', PAPIER, PETROL, 0.6), knopf: PAPIER, hose: [0.95, 0, 0.3], schuh: BRAUN }, tempo: 0.4, schritt: 0.16, braueKipp: -0.14 },
  // ───── Käthe, Nummer zehn: wird älter, kleiner, grauer; das Tuch bleibt
  kaethe_1976: kaethe,
  kaethe_1981: { ...kaethe, groesse: 0.93, breite: 1.08, haltung: 0.04, alt: 0.2, backen: 0.6, kopfteile: ['kopftuch', 'haar_stirnlocken', 'falten_1'], farben: { ...kaethe.farben, haar: GRAU, mantel: m('fenster', PETROL, PAPIER), aermel: m('fenster', PETROL, PAPIER) }, tempo: 0.72 },
  kaethe_1985: { ...kaethe, groesse: 0.915, breite: 1.05, haltung: 0.1, alt: 0.4, backen: 0.65, wangen: 0.4, lid: 0.92, braueKipp: -0.16, kopfteile: ['kopftuch', 'haar_stirnlocken', 'falten_1'], koerper: 'mantel', arme: 'tasche', links: 'einkaufstasche', farben: { ...kaethe.farben, haar: [0.12, 0, 0], tuch: m('punkte', DUNKEL, PAPIER), mantel: DUNKEL, besatz: PETROL, knopf: PETROL }, tempo: 0.62 },
  kaethe_1996: { ...kaethe, groesse: 0.88, breite: 1.03, haltung: 0.17, alt: 0.7, backen: 0.8, kopfteile: ['kopftuch', 'haar_stirnlocken', 'brille_gross', 'falten_2'], ueber: ['kette'], links: 'handtasche', farben: { ...kaethe.farben, haar: PAPIER, tuch: m('blumen', ROT, PAPIER), mantel: m('fischgrat', PAPIER, PETROL), aermel: m('fischgrat', PAPIER, PETROL), besatz: PETROL, knopf: PETROL, brille: BRAUN, tasche: DUNKEL }, tempo: 0.5, schritt: 0.18 },
  kaethe_1999: { ...kaethe, groesse: 0.84, breite: 1, bauch: 0.05, haltung: 0.26, alt: 1, backen: 0.9, wangen: 0.5, lid: 0.85, nasengroesse: 1.18, braueKipp: -0.1, ohrenVerdeckt: false, kopfteile: ['haar_dutt', 'brille_gross', 'falten_2'], koerper: 'strickjacke', ueber: ['kette'], unten: 'rock', links: undefined, farben: { haar: PAPIER, mantel: m('rippe', ROT, [0.35, 0, 1]), aermel: m('rippe', ROT, [0.35, 0, 1]), besatz: ROT, knopf: PAPIER, hemd: m('blumen', PAPIER, PETROL, 0.7), hose: m('fenster', PETROL, PAPIER, 0.8), brille: BRAUN, schuh: BRAUN, strumpf: ROSA }, tempo: 0.36, schritt: 0.13 },
  erwin: { groesse: 1.0, breite: 0.95, bauch: 0.3, haltung: 0.08, alt: 0.45, kopfbreite: 1.04, backen: 0.7, nase: 'knolle', wangen: 0.75, braue: 'braue_buschig', kopfteile: ['haar_kranz', 'hut', 'falten_1'], koerper: 'herrenmantel', unten: 'hose', schuh: 'schuh_herr', farben: { haar: PAPIER, hut: BRAUN, band: PAPIER, mantel: m('fischgrat', PAPIER, BRAUN, 1.1), hemd: PAPIER, schlips: ROT, knopf: DUNKEL, hose: DUNKEL, schuh: DUNKEL }, tempo: 0.65, schritt: 0.24 },
  // ───── Schiff und Amt
  thode: { groesse: 1.08, breite: 1.12, schultern: 1.03, bauch: 0.3, kopfbreite: 1.08, nase: 'knolle', nasengroesse: 1.05, wangen: 0.7, braue: 'braue_buschig', kopfteile: ['haar_kurz', 'vollbart', 'kapitaensmuetze', 'pfeife'], koerper: 'zweireiher', arm: 'arm_kapitaen', armdicke: 1.08, unten: 'hose', schuh: 'schuh_herr', farben: { haar: PAPIER, mantel: PETROL, hut: PAPIER, band: DUNKEL, hemd: PAPIER, schlips: DUNKEL, metall: PAPIER, tasche: BRAUN, hose: PETROL }, tempo: 0.8, schritt: 0.32 },
  rohwer_1976: rohwer,
  rohwer_1999: { ...rohwer, breite: 1, bauch: 0.38, haltung: 0.13, alt: 0.45, backen: 0.6, kopfhoehe: 1.04, kopfbreite: 0.98, lid: 0.72, braueKipp: -0.3, wangen: 0.3, kopfteile: ['haar_kurz', 'dienstmuetze', 'brille_schmal', 'schnauzer', 'falten_2'], farben: { ...rohwer.farben, haar: [0.12, 0, 0] }, tempo: 0.65, schritt: 0.26 },
  gerda: { groesse: 0.92, breite: 1.14, bauch: 0.15, haltung: 0.08, alt: 0.5, kopfbreite: 1.1, backen: 0.6, nase: 'stups', nasengroesse: 1.15, wangen: 0.75, ohrenVerdeckt: true, kopfteile: ['haar_dauerwelle', 'brille_rund', 'ohrring', 'falten_1'], koerper: 'windjacke', arm: 'arm_manschette', unten: 'hose', schuh: 'schuh_turn', links: 'handtasche', farben: { haar: PAPIER, mantel: ROT, besatz: PETROL, hemd: PAPIER, aermel: ROT, brille: PETROL, metall: PAPIER, tasche: PETROL, hose: PETROL, schuh: PAPIER }, tempo: 0.7, schritt: 0.22 },

  // ───── Fahrgäste
  /** 1976: Rentnerin mit Topfhut und Kühltasche */
  gast_01: { groesse: 0.9, breite: 1.12, bauch: 0.2, haltung: 0.08, alt: 0.4, kopfbreite: 1.08, backen: 0.7, nase: 'stups', wangen: 0.7, ohrenVerdeckt: true, kopfteile: ['haar_kurzlocken', 'damenhut', 'brille_horn', 'falten_1'], koerper: 'mantel', hand: 'handschuh', unten: 'strumpf', schuh: 'schuh_dame', rechts: 'kuehltasche', farben: { haar: PAPIER, hut: BACK, band: PAPIER, knopf: ROT, mantel: BACK, besatz: PAPIER, brille: DUNKEL, tasche: m('karo', PAPIER, PETROL), tasche2: PETROL, schuh: DUNKEL }, tempo: 0.65, schritt: 0.2 },
  /** 1976: junger Mann mit Schlaghose */
  gast_02: { groesse: 1.07, breite: 0.82, schultern: 1.08, kopfbreite: 0.92, kopfhoehe: 1.06, nase: 'lang', nasengroesse: 0.9, wangen: 0.35, ohrenVerdeckt: true, kopfteile: ['haar_beatle', 'koteletten'], koerper: 'hemd', arm: 'arm_manschette', unten: 'schlag', schuh: 'schuh_herr', farben: { haar: BRAUN, mantel: m('blumen', PAPIER, ROT, 1.15), aermel: m('blumen', PAPIER, ROT, 1.15), besatz: PAPIER, hose: PETROL, knopf: ROT, schuh: BRAUN }, tempo: 1.1, schritt: 0.38 },
  /** Paar, sie: Pelzkragen und Tasche */
  gast_03: { groesse: 0.96, breite: 0.98, kopfbreite: 0.98, nase: 'spitz', nasengroesse: 0.9, wangen: 0.6, ohrenVerdeckt: true, kopfteile: ['haar_dauerwelle_gross', 'ohrring'], koerper: 'mantel_pelz', hand: 'handschuh', unten: 'strumpf', schuh: 'schuh_dame', arme: 'tasche', links: 'handtasche', farben: { haar: BACK, mantel: m('karo', PETROL, PAPIER, 1.2), aermel: m('karo', PETROL, PAPIER, 1.2), besatz: PAPIER, knopf: PAPIER, metall: PAPIER, tasche: DUNKEL, schuh: DUNKEL }, tempo: 0.85 },
  /** Paar, er: klein, rund, Schirmmütze */
  gast_04: { groesse: 0.92, breite: 1.18, bauch: 0.5, kopfbreite: 1.12, backen: 0.6, nase: 'kugel', nasengroesse: 1.15, wangen: 0.8, kopfteile: ['haar_kranz', 'schiebermuetze'], koerper: 'weste', arm: 'arm_hemd', unten: 'hose', schuh: 'schuh_herr', links: 'beutel', farben: { haar: DUNKEL, hut: m('fischgrat', PAPIER, DUNKEL, 0.7), mantel: m('raute', ROT, PAPIER, 0.9), besatz: ROT, hemd: PAPIER, aermel: PAPIER, schlips: PETROL, hose: BRAUN, tasche: m('ringel', PAPIER, PETROL, 0.6), schuh: DUNKEL }, tempo: 0.75, schritt: 0.24 },
  /** Skatbruder eins: Elbsegler, hager */
  gast_05: { groesse: 1.05, breite: 0.86, haltung: 0.1, alt: 0.3, kopfbreite: 0.9, kopfhoehe: 1.08, nase: 'haken', nasengroesse: 1.15, wangen: 0.4, braue: 'braue_buschig', kopfteile: ['haar_kurz', 'elbsegler', 'falten_2'], koerper: 'pullover', arm: 'arm_manschette', unten: 'hose', schuh: 'stiefel', rechts: 'karten', farben: { haar: PAPIER, hut: PETROL, band: DUNKEL, knopf: PAPIER, mantel: m('ringel', PAPIER, PETROL, 0.75), aermel: m('ringel', PAPIER, PETROL, 0.75), besatz: PETROL, hemd: PAPIER, hose: DUNKEL, schuh: PETROL }, tempo: 0.8 },
  /** Skatbruder zwei: breit, Glatze, Schnauzer */
  gast_06: { groesse: 1.0, breite: 1.2, bauch: 0.45, kopfbreite: 1.12, kopfhoehe: 0.96, backen: 0.8, nase: 'knolle', wangen: 0.9, braue: 'braue_buschig', kopfteile: ['haar_kranz', 'schnauzer'], koerper: 'hemd', arm: 'arm_kurz', armdicke: 1.2, unten: 'hose', schuh: 'schuh_herr', rechts: 'karten', farben: { haar: BRAUN, mantel: m('fenster', PAPIER, ROT, 0.9), aermel: m('fenster', PAPIER, ROT, 0.9), besatz: PAPIER, knopf: PETROL, hose: PETROL, schuh: DUNKEL }, tempo: 0.75, schritt: 0.26 },
  /** Skatbruder drei: Hornbrille, Baskenmütze */
  gast_07: { groesse: 0.97, breite: 0.96, bauch: 0.2, kopfbreite: 0.98, nase: 'lang', wangen: 0.5, kopfteile: ['haar_kurz', 'baskenmuetze', 'brille_horn'], koerper: 'strickjacke', unten: 'hose', schuh: 'schuh_herr', rechts: 'karten', farben: { haar: GRAU, hut: ROT, brille: DUNKEL, mantel: m('rippe', DUNKEL, [0.6, 0, 1]), aermel: m('rippe', DUNKEL, [0.6, 0, 1]), besatz: DUNKEL, hemd: PAPIER, knopf: PAPIER, hose: BRAUN, schuh: DUNKEL } },
  /** 1981: Mutter mit Kind */
  gast_08: { groesse: 1.0, breite: 0.88, kopfbreite: 0.95, nase: 'stups', wangen: 0.6, kopfteile: ['haar_lang', 'haarband'], ohrenVerdeckt: true, koerper: 'kleid', arm: 'arm_kurz', unten: 'strumpf', schuh: 'stiefel', links: 'beutel', farben: { haar: BRAUN, mantel: m('blumen', ROT, PAPIER), aermel: m('blumen', ROT, PAPIER), band: PAPIER, besatz: PAPIER, metall: PAPIER, tasche: m('streifen', PAPIER, PETROL), schuh: BRAUN, strumpf: [0, 0, 0.1] }, begleitung: { figur: 'kind', ort: [-0.52, 0, 0.1], dreh: 0.15 }, tempo: 0.85 },
  /** 1981/85: Blouson und Vokuhila */
  gast_09: { groesse: 1.08, breite: 0.94, schultern: 1.14, kopfbreite: 0.96, kopfhoehe: 1.04, nase: 'haken', wangen: 0.35, kopfteile: ['haar_vokuhila', 'schnauzer'], koerper: 'blouson', arm: 'arm_anorak', armdicke: 1.12, unten: 'jeans', schuh: 'schuh_turn', farben: { haar: DUNKEL, mantel: PAPIER, aermel: PAPIER, besatz: ROT, metall: PETROL, hose: PETROL, schuh: PAPIER, sohle: ROT }, tempo: 1.05, schritt: 0.36 },
  /** 1981: Kittelschürze unterm offenen Himmel, resolut */
  gast_10: { groesse: 0.95, breite: 1.22, bauch: 0.25, kopfbreite: 1.08, backen: 0.9, nase: 'knolle', nasengroesse: 0.9, wangen: 0.9, braueKipp: 0.16, kopfteile: ['haar_dutt'], koerper: 'kittelschuerze', arm: 'arm_manschette', armdicke: 1.15, unten: 'strumpf', schuh: 'schuh_dame', rechts: 'drahtkorb', farben: { haar: GRAU, mantel: m('blumen', PETROL, PAPIER), aermel: PAPIER, hemd: PAPIER, besatz: ROT, knopf: PAPIER, metall: PETROL, tasche2: ROT, schuh: BRAUN }, tempo: 0.8, schritt: 0.24 },
  /** 1985: Anorak, Pudelmütze */
  gast_11: { groesse: 1.0, breite: 1.08, kopfbreite: 1.02, nase: 'kugel', nasengroesse: 1.2, wangen: 1, kopfteile: ['haar_fransen', 'pudelmuetze', 'brille_gross'], koerper: 'anorak', arm: 'arm_anorak', armdicke: 1.1, hand: 'handschuh', unten: 'hose', schuh: 'stiefel', links: 'kuehltasche', farben: { haar: BRAUN, hut: m('ringel', ROT, PAPIER, 0.5), band: PAPIER, mantel: PETROL, aermel: PETROL, besatz: ROT, metall: PAPIER, brille: DUNKEL, tasche: ROT, tasche2: PAPIER, hose: DUNKEL, schuh: ROT }, tempo: 0.85 },
  /** 1985: Dame mit Schal, vom Wind gezeichnet */
  gast_12: { groesse: 0.97, breite: 0.92, haltung: 0.05, kopfhoehe: 1.05, nase: 'lang', nasengroesse: 0.95, wangen: 0.6, ohrenVerdeckt: true, kopfteile: ['haar_bob', 'haar_fransen', 'ohrring'], koerper: 'mantel', ueber: ['schal'], unten: 'strumpf', schuh: 'stiefel', rechts: 'einkaufstasche', farben: { haar: PAPIER, mantel: m('tweed', PETROL, PAPIER), aermel: m('tweed', PETROL, PAPIER), besatz: PETROL, knopf: ROT, tuch: m('streifen', ROT, PAPIER), tasche: ROT, tasche2: PAPIER, schuh: DUNKEL } },
  /** 1996: Windjacken-Rentner mit Schirmmütze */
  gast_13: { groesse: 1.0, breite: 1.04, bauch: 0.3, haltung: 0.1, alt: 0.55, backen: 0.6, nase: 'lang', nasengroesse: 1.1, wangen: 0.55, kopfteile: ['haar_kranz', 'schirmmuetze', 'brille_gross', 'falten_1'], koerper: 'windjacke', arm: 'arm_manschette', unten: 'hose', schuh: 'schuh_turn', links: 'beutel', farben: { haar: PAPIER, hut: PAPIER, band: PETROL, besatz: ROT, mantel: PAPIER, hemd: PETROL, aermel: PAPIER, metall: PETROL, brille: PETROL, hose: GRAU, schuh: PAPIER, tasche: PAPIER }, tempo: 0.65, schritt: 0.24 },
  /** 1996: gleiche Jacke wie der Mann, Dauerwelle */
  gast_14: { groesse: 0.93, breite: 1.08, bauch: 0.15, haltung: 0.08, alt: 0.5, backen: 0.7, nase: 'kugel', wangen: 0.75, ohrenVerdeckt: true, kopfteile: ['haar_kurzlocken', 'brille_rund', 'ohrring', 'falten_1'], koerper: 'windjacke', arm: 'arm_manschette', unten: 'hose', schuh: 'schuh_turn', rechts: 'handtasche', farben: { haar: BACK, besatz: ROT, mantel: PAPIER, hemd: PETROL, aermel: PAPIER, metall: PETROL, brille: ROT, hose: PETROL, schuh: PAPIER, tasche: PETROL }, tempo: 0.62, schritt: 0.2 },
  /** 1996/99: Norwegerpullover, Zopf */
  gast_15: { groesse: 1.02, breite: 0.92, kopfbreite: 0.96, nase: 'spitz', nasengroesse: 0.85, wangen: 0.6, kopfteile: ['haar_zopf', 'haar_fransen'], koerper: 'pullover', arm: 'arm_manschette', unten: 'jeans', schuh: 'stiefel', links: 'beutel', farben: { haar: BACK, band: PETROL, mantel: m('norweger', PETROL, PAPIER), aermel: PETROL, besatz: PAPIER, hemd: PAPIER, hose: m('tweed', GRAU, PAPIER), tasche: m('punkte', ROT, PAPIER), schuh: BRAUN }, tempo: 1 },
  /** 1999: sehr alter Mann mit Stock und Aktentasche */
  gast_16: { groesse: 0.95, breite: 0.9, haltung: 0.27, alt: 1, kopfbreite: 0.95, kopfhoehe: 1.06, backen: 0.5, nase: 'haken', nasengroesse: 1.25, wangen: 0.35, lid: 0.8, braue: 'braue_buschig', kopfteile: ['haar_kranz_duenn', 'schiebermuetze', 'brille_horn', 'falten_2'], koerper: 'herrenmantel', unten: 'hose', schuh: 'schuh_herr', rechts: 'stock', links: 'aktentasche', farben: { haar: PAPIER, hut: m('karo', PAPIER, PETROL, 0.6), mantel: PETROL, hemd: PAPIER, schlips: ROT, knopf: PAPIER, brille: BRAUN, tasche: BRAUN, tasche2: DUNKEL, hose: DUNKEL, schuh: DUNKEL }, tempo: 0.4, schritt: 0.15 },
  /** gehört zu gast_08, geht auch allein */
  kind: { groesse: 0.6, breite: 0.98, kopfgroesse: 1.35, kopfbreite: 1.06, backen: 0.4, nase: 'stups', nasengroesse: 0.9, wangen: 0.9, auge: 1.12, augenabstand: 0.08, kopfteile: ['haar_fransen', 'pudelmuetze'], koerper: 'anorak', arm: 'arm_anorak', unten: 'hose', schuh: 'stiefel', farben: { haar: BRAUN, hut: ROT, band: PAPIER, mantel: m('streifen', PAPIER, PETROL, 1.2), aermel: PETROL, besatz: ROT, metall: PAPIER, hose: PETROL, schuh: ROT }, tempo: 0.9, schritt: 0.24 },
};
