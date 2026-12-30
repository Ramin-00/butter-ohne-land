import './stuecke.css';
import { K, wuerfel } from '../kern/bewegung';
import { blatt, el, saatAus, setzen, umriss } from './papier';
import type { BonPosten, Ui } from './ui';

/** Kennungen weg; „Quelle:“ nur, wo der Text nicht schon sagt, dass er nacherzählt */
const herkunft = (q: string) => { const t = setzen(q.replace(/\s*\[Q-[^\]]+\]/g, '')); return /^(Sinngemäß|Nachgestellt|Quelle)/.test(t) ? t : 'Quelle: ' + t; };

export interface DokumentAngaben {
  art: 'urteil' | 'verordnung' | 'zeitung' | 'radio' | 'brief'; kopf: string; text: string; quelle?: string; datum?: string;
  /** Aufschrift des Stempels beim Urteil; ohne Angabe „Entschieden“ und Datum */ stempel?: string;
}
const absaetze = (t: string) => setzen(t).split(/\n+/).map((x) => el('p', '', x));

export async function dokumentZeigen(ui: Ui, o: DokumentAngaben) {
  const kopf = setzen(o.kopf), datum = o.datum ? setzen(o.datum) : ''; const ruhig = ui.ruhig, saat = saatAus(o.kopf + o.text);
  ui.vorlesen([kopf, datum, setzen(o.text), o.quelle ? herkunft(o.quelle) : ''].filter(Boolean).join('. '));
  const schicht = el('div', 'schicht dokument ' + o.art); schicht.setAttribute('aria-hidden', 'true'); const raster = el('i', 'rasterschleier'); const halt = el('div', 'dok-halt'); schicht.append(raster, halt);
  let stempel: HTMLElement | null = null, zeiger: HTMLElement | null = null, worte: HTMLElement[] = [];

  if (o.art === 'urteil') {
    const deckel = blatt('deckel', { b: 700, h: 520, saat: 3 }); deckel.inhalt.append(el('span', 'deckel-reiter', datum || 'Akte'));
    const b = blatt('schreibblatt', { b: 600, h: 520, saat }); b.inhalt.append(el('h2', '', kopf)); if (datum) b.inhalt.append(el('p', 'dok-datum', datum)); b.inhalt.append(...absaetze(o.text));
    stempel = el('div', 'stempel'); for (const z of (o.stempel ?? ['Entschieden', datum].filter(Boolean).join('\n')).split('\n')) stempel.append(el('span', '', setzen(z)));
    b.inhalt.append(stempel); halt.append(deckel.wurzel, b.wurzel);
  } else if (o.art === 'verordnung') {
    const b = blatt('gesetzblatt', { b: 620, h: 620, saat }); const leiste = el('div', 'gb-leiste', [el('span', '', 'Verordnung'), el('span', '', datum)]);
    b.inhalt.append(leiste, el('h2', '', kopf), el('div', 'gb-satz', absaetze(o.text))); halt.append(b.wurzel);
  } else if (o.art === 'zeitung') {
    const b = blatt('ausschnitt', { b: 640, h: 420, saat, oben: 'riss', rechts: 'riss', unten: 'riss', links: 'schnitt', tief: 15 }); const z = wuerfel(saat);
    // Nachbarspalte: angeschnittener Blindtext, beim Ausreißen mitgegangen
    const nachbar = el('div', 'nachbar'); for (let i = 0; i < 40; i++) { const s = el('p'); if (i % 8 === 0) s.className = 'absatz'; for (let x = 0; x < 150;) { const w = 9 + z() * 38; const k = el('i'); k.style.width = `${w}px`; s.append(k); x += w; } nachbar.append(s); }
    const satz = el('div', 'zt-satz', absaetze(o.text)); if (o.text.length < 260) satz.classList.add('einspaltig');
    b.inhalt.append(el('div', 'zt-haupt', [...(datum ? [el('p', 'zt-datum', datum)] : []), el('h2', '', kopf), satz]), nachbar); halt.append(b.wurzel);
  } else if (o.art === 'radio') {
    const b = blatt('skala', { b: 900, h: 190, saat }); const leiter = el('div', 'skala-leiter');
    for (let i = 0; i <= 80; i++) { const s = el('i', i % 10 === 0 ? 'lang' : i % 5 === 0 ? 'mittel' : ''); s.style.left = `${4 + (i / 80) * 92}%`; if (i % 10 === 0) s.append(el('b', '', String(88 + (i / 10) * 2))); leiter.append(s); }
    zeiger = el('i', 'skala-zeiger'); leiter.append(zeiger); const satz = el('div', 'radio-satz');
    for (const p of setzen(o.text).split(/\n+/)) { const q = el('p'); p.split(' ').forEach((w, i) => { const s = el('span', 'wort', w); worte.push(s); q.append(i ? ' ' : '', s); }); satz.append(q); }
    const zettel = blatt('radio-zettel', { b: 760, h: 200, saat: saat + 1, oben: 'glatt', unten: 'riss' }); zettel.inhalt.append(el('h2', '', kopf), ...(datum ? [el('p', 'dok-datum', datum)] : []), satz);
    b.inhalt.append(el('span', 'skala-band', 'UKW'), leiter, el('span', 'skala-band', 'MHz')); halt.append(b.wurzel, zettel.wurzel);
  } else {
    const b = blatt('briefbogen', { b: 520, h: 560, saat, oben: 'riss', tief: 4 }); b.inhalt.append(...(datum ? [el('p', 'dok-datum', datum)] : []), el('p', 'brief-anrede', kopf), ...absaetze(o.text.replace(/([.!?])\s+(\p{Lu}\p{L}+)$/u, '$1\n$2'))); halt.append(b.wurzel);
  }
  if (o.quelle) { const q = el('p', 'dok-quelle', herkunft(o.quelle)); q.style.clipPath = umriss({ b: 400, h: 28, saat: 8 }); halt.append(q); }
  halt.append(el('i', 'weiter-zeichen dok-weiter')); ui.wurzel.append(schicht);
  // Reicht die Höhe nicht, wird das Blatt verkleinert statt gescrollt
  const messen = () => Math.min(1.25, (innerHeight - 92) / halt.offsetHeight, (innerWidth - 80) / halt.offsetWidth); let passt = messen(); const dreh = { urteil: -1.6, verordnung: 0.7, zeitung: -2.4, radio: 0, brief: 1.8 }[o.art];

  let eilig = false; let los!: () => void; const klick = new Promise<void>((ok) => { los = ok; }); let fertig = false;
  const frei = ui.sperre({ weiter: () => { if (fertig) los(); else eilig = true; } });
  ui.klang('papier'); const lage = (t: number) => { halt.style.transform = `translate(${(1 - t) * 30}px,${(1 - t) * 105}vh) rotate(${dreh + (1 - t) * 9}deg) scale(${passt})`; raster.style.clipPath = `inset(${(1 - t) * 100}% 0 0 0)`; };
  const neuMessen = () => { if (!schicht.isConnected) { removeEventListener('resize', neuMessen); return; } passt = messen(); lage(1); }; addEventListener('resize', neuMessen);
  await ui.bew.tween(ruhig ? 0.01 : 0.55, lage, K.raus);
  if (stempel) {
    if (!eilig) await ui.bew.warte(0.75); const s = stempel; s.classList.add('da'); ui.klang('stempel');
    if (!ruhig) { await ui.bew.tween(0.13, (t) => { s.style.transform = `rotate(${-7 - (1 - t) * 6}deg) scale(${2.1 - t * 1.1})`; }, K.rein);
      await ui.bew.tween(0.22, (t) => { const w = Math.sin(t * 19) * (1 - t) * 5; halt.style.transform = `translate(${w}px,${-w}px) rotate(${dreh + w * 0.08}deg) scale(${passt})`; }, K.linear); }
  }
  if (zeiger) {
    const zg = zeiger; const stand = (saat >>> 0) % 40 + 30;
    if (!ruhig) await ui.bew.tween(1.1, (t) => { zg.style.left = `${8 + (stand - 8) * t + Math.sin(t * 16) * 5 * (1 - t)}%`; }, K.sanft); zg.style.left = `${stand}%`;
    for (const w of worte) { w.classList.add('da'); if (!eilig) await ui.bew.warte(0.04 + w.textContent!.length * 0.018); }
  }
  if (!eilig && !stempel && !zeiger) await ui.bew.warte(0.35);
  fertig = true; schicht.classList.add('fertig'); await klick; frei(); ui.klang('papier', 0.6);
  await ui.bew.tween(ruhig ? 0.01 : 0.34, (t) => { halt.style.transform = `translate(${-t * 40}px,${-t * 110}vh) rotate(${dreh - t * 8}deg) scale(${passt})`; raster.style.clipPath = `inset(0 0 ${t * 100}% 0)`; }, K.rein); schicht.remove(); removeEventListener('resize', neuMessen);
}

export async function bonDrucken(ui: Ui, kopf: string, posten: BonPosten[], fuss?: string) {
  ui.vorlesen(`Bon. ${kopf}. ${posten.map((p) => `${p.text} ${p.wert}`).join(', ')}. ${fuss ?? ''}`);
  const schicht = el('div', 'schicht bon'); schicht.setAttribute('aria-hidden', 'true');
  const b = blatt('bon-streifen', { b: 270, h: 300, oben: 'zacken', unten: 'glatt', links: 'glatt', rechts: 'glatt', saat: 4 });
  const zeilen: HTMLElement[] = [el('p', 'bon-kopf', setzen(kopf))];
  for (const p of posten) zeilen.push(el('p', 'bon-posten', [el('span', '', setzen(p.text)), el('i'), el('span', '', p.wert)]));
  if (fuss) zeilen.push(el('p', 'bon-fuss', setzen(fuss)));
  b.inhalt.append(...zeilen); schicht.append(b.wurzel); ui.wurzel.append(schicht); const w = b.wurzel, h = w.offsetHeight, ruhig = ui.ruhig;
  let y = h; const setz = () => { w.style.transform = `translateY(${y.toFixed(1)}px)`; }; setz();
  // Druckwerk der Kasse: Zeile vor, kurzer Halt, Zeile vor
  const stufen = zeilen.map((z) => h - (z.offsetTop + z.offsetHeight + 16)); stufen.push(0);
  for (const s of stufen) { const a = y; ui.klang('klick', 0.5); await ui.bew.tween(ruhig ? 0.01 : 0.055, (t) => { y = a + (s - a) * t; setz(); }, K.linear); await ui.bew.warte(0.075); }
  await ui.bew.warte(0.12); ui.klang('reissen', 0.7); b.form({ b: 270, h, oben: 'zacken', unten: 'zacken', links: 'glatt', rechts: 'glatt', saat: 4 });
  if (!ruhig) await ui.bew.tween(0.2, (t) => { w.style.transform = `translate(${-14 * t}px,${-34 * t}px) rotate(${-3.2 * t}deg)`; }, K.federnd);
  await ui.bew.warte(0.9 + posten.length * 0.18);
  void ui.bew.tween(ruhig ? 0.01 : 0.3, (t) => { w.style.transform = `translate(${-14 + 380 * t}px,${-34 - 60 * t}px) rotate(${-3.2 + 14 * t}deg)`; }, K.rein).then(() => schicht.remove());
}
