import type { Buehne, Szene } from './kern/szene';
import { Regie } from './regie';
import { ABSCHNITTE } from './drehbuch/kapitel';
import { Titel } from './ui/titel';
import { Menue } from './ui/menue';
import { Akte } from './ui/akte';

/** Äußerer Rahmen: Titel, Kapitel nacheinander, Pause, Akteneinsicht. */
export async function ablauf(b: Buehne) {
  const w = b.welt, d = () => w.stand.d;
  const akte = new Akte(w), titel = new Titel(w);
  const menue = new Menue(w, b, ABSCHNITTE.map((a) => ({ jahr: a.jahr, titel: a.titel })));
  let regie: Regie | null = null;

  const aufraeumen = () => { regie?.abbrechen(); regie = null; w.ui.leeren(); b.pause = false; w.druck.u.uPlatteY.value = 1; w.eingabe.gesperrt = false; };
  const fahren = async (ab: number) => {
    aufraeumen();
    const r = (regie = new Regie(b));
    for (let i = ab; i < ABSCHNITTE.length; i++) { await r.abschnitt(i); if (r.tot) return; }
    regie = null;
    await akte.oeffnen('land');
    void anLand();
  };
  const anLand = async () => {
    aufraeumen();
    const { default: Bild } = await import('./szenen/titelbild');
    w.druck.palette(1976); w.ton.musik('titel', 3); w.ton.umgebung('see', 3);
    await b.wechsel(new (Bild as unknown as new (...a: ConstructorParameters<typeof Szene>) => Szene)(w, 1976));
    for (;;) {
      const n = d().abschnitt;
      const wahl = await titel.zeigen({ kannWeiter: n > 0 && n < ABSCHNITTE.length });
      if (wahl === 'neu') { w.stand.neu(); return void fahren(0); }
      if (wahl === 'weiter') return void fahren(n);
      if (wahl === 'akte') await akte.oeffnen();
      else { const e = await menue.oeffnen('einstellungen'); if (e.art === 'kapitel') return void fahren(e.abschnitt); }
    }
  };
  menue.binden((e) => { if (e.art === 'land') void anLand(); else if (e.art === 'kapitel') void fahren(e.abschnitt); }, () => regie !== null);

  const kap = Number(new URLSearchParams(location.search).get('kapitel')); // Werkbank: ?kapitel=3
  if (kap) void fahren(kap - 1); else await anLand();
}
