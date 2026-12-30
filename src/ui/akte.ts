import './akte.css';
import type { Welt } from '../kern/szene';
import { AKTE, AKTE_UEBERSCHRIFTEN, AKTE_VORWORT, type AkteEintrag, WARUM, ZAHLEN } from '../daten/akte';
import { type Quelle, QUELLEN, quelle } from '../daten/quellen';
import { UEBER } from '../daten/ueber';
import { blatt, el, setzen } from './papier';

interface Seite { reiter: string; name: string; gruppe: 'kapitel' | 'thema' | 'anhang'; inhalt: () => (Node | string)[] }
const datum = (d: string) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d); return m ? `${+m[3]}.${+m[2]}.${m[1]}` : d; };
const p = (t: string, k = '') => el('p', k, setzen(t));

/** Aktenordner zum Blättern: Kapitel, Themen, Quellen, Über dieses Spiel */
export class Akte {
  private jetzt = 0; private seiten: Seite[] = [];
  constructor(private welt: Welt) { welt.ui.verbinde(welt); }

  /** start: Abschnitt-ID ('1981', 'land') oder 'ueber' */
  async oeffnen(start?: string): Promise<void> {
    const ui = this.welt.ui; this.seiten = this.bauen();
    const schicht = el('div', 'schicht akte'); schicht.tabIndex = -1; schicht.setAttribute('role', 'dialog'); schicht.setAttribute('aria-modal', 'true'); schicht.setAttribute('aria-label', 'Akteneinsicht');
    const raster = el('i', 'rasterschleier'); const ordner = el('div', 'ordner'); const deckel = blatt('ordner-deckel', { b: 1100, h: 700, saat: 31, unten: 'glatt' }); deckel.wurzel.setAttribute('aria-hidden', 'true');
    const reiter = el('div', 'akte-reiter'); reiter.setAttribute('role', 'tablist'); reiter.setAttribute('aria-orientation', 'vertical'); reiter.setAttribute('aria-label', 'Register');
    const platz = el('div', 'akte-platz'); const zu = el('button', 'akte-zu', 'Akte schließen'); zu.type = 'button';
    const mechanik = el('i', 'akte-mechanik'); mechanik.innerHTML = '<svg viewBox="0 0 60 400" aria-hidden="true"><circle cx="49" cy="102" r="8"/><circle cx="49" cy="302" r="8"/><path class="b-grund" d="M50 103C40 84 8 84 3 100M50 303C40 284 8 284 3 300"/><path class="buegel" d="M50 103C40 84 8 84 3 100M50 303C40 284 8 284 3 300"/></svg>';
    ordner.append(deckel.wurzel, reiter, platz, mechanik); schicht.append(raster, ordner, zu); ui.wurzel.append(schicht);
    const aufheben = ui.vorn(schicht); ui.klang('papier');

    const knoepfe = this.seiten.map((s, i) => { const k = el('button', `reiter ${s.gruppe}`, s.reiter); k.type = 'button'; k.id = 'akte-r' + i; k.setAttribute('role', 'tab'); k.setAttribute('aria-controls', 'akte-blatt'); k.addEventListener('click', () => zeig(i)); reiter.append(k); return k; });
    const zeig = (i: number, still = false) => {
      const vor = i >= this.jetzt; const alt = platz.lastElementChild as HTMLElement | null; if (alt && i === this.jetzt && !still) return; this.jetzt = i; const s = this.seiten[i];
      knoepfe.forEach((k, j) => { k.setAttribute('aria-selected', String(j === i)); k.tabIndex = j === i ? 0 : -1; });
      const b = blatt('akte-blatt ' + s.gruppe, { b: 900, h: 700, saat: 70 + i, unten: 'glatt' }); const rolle = el('div', 'akte-rolle'); rolle.tabIndex = 0; rolle.id = 'akte-blatt'; rolle.setAttribute('role', 'tabpanel'); rolle.setAttribute('aria-labelledby', 'akte-r' + i);
      if (alt) alt.querySelector('.akte-rolle')?.removeAttribute('id');
      rolle.append(...s.inhalt()); b.inhalt.append(rolle); const w = b.wurzel; if (!still) ui.klang('papier', 0.7);
      if (ui.ruhig || !alt) { alt?.remove(); platz.append(w); return; }
      // Blättern um die Heftung links: vorwärts klappt das alte Blatt weg, rückwärts kommt das neue zurück
      if (vor) { platz.prepend(w); void alt.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(-100deg)' }], { duration: 330, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' }).finished.then(() => alt.remove()); alt.setAttribute('inert', ''); }
      else { platz.append(w); void w.animate([{ transform: 'rotateY(-100deg)' }, { transform: 'rotateY(0)' }], { duration: 330, easing: 'cubic-bezier(.2,.5,.4,1)' }).finished.then(() => alt.remove()); alt.setAttribute('inert', ''); }
    };
    const i0 = Math.max(0, this.seiten.findIndex((s) => s.name === start)); this.jetzt = i0; zeig(i0, true);
    reiter.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; if (!d) return; e.preventDefault(); const n = (this.jetzt + d + knoepfe.length) % knoepfe.length; zeig(n); knoepfe[n].focus(); });
    if (!ui.ruhig) { ordner.animate([{ transform: 'translateY(105%) rotate(5deg)' }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.15,.85,.3,1)' }); raster.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0)' }], { duration: 420 }); }
    knoepfe[i0].focus({ preventScroll: true });

    await new Promise<void>((ok) => { zu.addEventListener('click', () => ok()); schicht.addEventListener('keydown', (e) => { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); ok(); } }); });
    const d = this.welt.stand.d; if (!d.gelesen.includes('akte')) { d.gelesen.push('akte'); this.welt.stand.sichern(); }
    ui.klang('papier'); if (!ui.ruhig) { raster.style.visibility = 'hidden'; await ordner.animate([{ transform: 'none' }, { transform: 'translateY(108%) rotate(3deg)' }], { duration: 300, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }).finished; }
    schicht.remove(); aufheben();
  }

  private bauen(): Seite[] {
    const kapitel = AKTE.map((k, i): Seite => ({ reiter: k.id === 'land' ? 'Mit Land' : k.jahr, name: k.id, gruppe: 'kapitel', inhalt: () => [
      ...(i === 0 ? [p(AKTE_VORWORT, 'vorwort')] : []), this.kopf(k.titel, k.jahr),
      ...(['stimmt', 'erfunden', 'offen'] as const).map((art) => { const s = el('section', 'fund ' + art, [el('h3', '', AKTE_UEBERSCHRIFTEN[art])]); const l = el('ul'); k[art].forEach((e) => l.append(this.eintrag(e))); s.append(l); return s; }),
    ] }));
    return [...kapitel,
      { reiter: 'Warum?', name: 'warum', gruppe: 'thema', inhalt: () => [this.kopf(WARUM.titel), p(WARUM.einleitung, 'vorwort'), ...WARUM.stimmen.map((s) => el('section', 'stimme', [el('h3', '', setzen(s.wer)), p(s.satz, 'stimme-satz'), this.eintrag(s, 'div')])), p(WARUM.schluss, 'schluss')] },
      { reiter: 'Zahlen', name: 'zahlen', gruppe: 'thema', inhalt: () => [this.kopf(ZAHLEN.titel), p(ZAHLEN.einleitung, 'vorwort'), ...ZAHLEN.fragen.map((f) => { const s = el('section', 'streit', [el('h3', '', setzen(f.frage))]);
        for (const a of f.angaben) { const z = el('div', 'angabe', [el('b', '', setzen(a.zahl)), el('span', '', setzen(a.wer))]); this.belege([a.quelle], z); s.append(z); } const ids = [...f.anmerkung.matchAll(/\[(Q-[^\]]+)\]/g)].map((m) => m[1]); s.append(this.eintrag({ text: f.anmerkung.replace(/\s*\[Q-[^\]]+\]/g, ''), quellen: ids }, 'div')); return s; })] },
      { reiter: 'Quellen', name: 'quellen', gruppe: 'anhang', inhalt: () => [this.kopf('Quellen'), p('Jede Karte nennt, was die Quelle belegt und was nicht.', 'vorwort'), el('div', 'kartei', QUELLEN.map((q) => this.karte(q)))] },
      { reiter: 'Dieses Spiel', name: 'ueber', gruppe: 'anhang', inhalt: () => [this.kopf('Über dieses Spiel'), ...UEBER.map((u) => el('section', 'ueber', [el('h3', '', u.titel), ...u.absaetze.map((t) => p(t)), ...(u.links ?? []).map((l) => el('p', '', [this.verweis(l.text, l.url)]))]))] },
    ];
  }
  private kopf(t: string, jahr = '') { const h = el('h2', '', setzen(t)); return jahr ? el('header', 'akte-kopf', [h, el('span', '', jahr)]) : el('header', 'akte-kopf', [h]); }
  private verweis(text: string, url: string) { const a = el('a', 'verweis', text); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  private eintrag(e: AkteEintrag, tag: 'li' | 'div' = 'li') { const li = el(tag, 'eintrag'); const t = p(e.text); li.append(t); this.belege(e.quellen, li, t); return li; }
  /** Quellenmarken; ein Klick klappt die Karteikarte auf */
  private belege(ids: string[], wirt: HTMLElement, neben: HTMLElement = wirt) {
    if (!ids.length) return; const reihe = el('span', 'marken'); let offen: { id: string; k: HTMLElement; m: HTMLElement } | null = null;
    for (const id of ids) { const q = quelle(id); if (!q) continue; const m = el('button', 'marke', id.replace(/^Q-/, '')); m.type = 'button'; m.title = q.titel; m.setAttribute('aria-label', `Quelle ${q.urheber}, ${q.titel}`); m.setAttribute('aria-expanded', 'false');
      m.addEventListener('click', () => { const vorher = offen; if (offen) { offen.k.remove(); offen.m.setAttribute('aria-expanded', 'false'); offen = null; } if (vorher?.id === id) return; const k = this.karte(q); wirt.append(k); m.setAttribute('aria-expanded', 'true'); offen = { id, k, m }; this.welt.ui.klang('papier', 0.4);
        if (!this.welt.ui.ruhig) k.animate([{ transform: 'rotateX(-88deg)' }, { transform: 'none' }], { duration: 210, easing: 'cubic-bezier(.2,.8,.4,1.2)' }); k.scrollIntoView({ block: 'nearest', behavior: this.welt.ui.ruhig ? 'auto' : 'smooth' }); });
      reihe.append(m); }
    neben.append(' ', reihe);
  }
  private karte(q: Quelle) {
    const k = blatt('karteikarte', { b: 520, h: 150, saat: q.id.length * 7 + q.id.charCodeAt(q.id.length - 1) });
    k.inhalt.append(el('p', 'kk-kopf', [el('span', '', setzen(q.urheber)), el('span', '', datum(q.datum))]), p(q.titel, 'kk-titel'), p(q.belegt));
    if (q.grenze) k.inhalt.append(el('p', 'kk-grenze', [el('b', '', 'Belegt nicht: '), setzen(q.grenze)]));
    let wo = ''; try { wo = new URL(q.url).hostname.replace(/^www\./, ''); } catch { /* ohne Adresse */ }
    k.inhalt.append(el('p', 'kk-fuss', [...(wo ? [this.verweis(`Quelle öffnen (${wo})`, q.url)] : []), el('span', '', `${q.id}, ${q.status === 'V' ? 'am Original geprüft' : 'teilweise geprüft'}`)])); return k.wurzel;
  }
}
